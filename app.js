(function () {
  'use strict';

  var Codec = window.RfidCodec;

  var state = {
    spoilerHidden: true,
    soundEnabled: true,
    encodeMode: 'A',
    autoDemoRunning: false,
    autoDemoTimer: null,
    lastScannedId: null,
    revealedIds: {},
    cards: [],
    audioCtx: null
  };

  function el(id) {
    return document.getElementById(id);
  }

  function nowTime() {
    var d = new Date();
    return [d.getHours(), d.getMinutes(), d.getSeconds()]
      .map(function (v) { return String(v).padStart(2, '0'); })
      .join(':');
  }

  function logSerial(msg, level) {
    var container = el('serial-log');
    var line = document.createElement('div');
    line.className = 'log-line';

    var timeSpan = document.createElement('span');
    timeSpan.className = 'log-time';
    timeSpan.textContent = '[' + nowTime() + '] ';

    var msgSpan = document.createElement('span');
    msgSpan.className = 'log-' + (level || 'info');
    msgSpan.textContent = msg;

    line.appendChild(timeSpan);
    line.appendChild(msgSpan);
    container.appendChild(line);
    container.scrollTop = container.scrollHeight;
  }

  function ensureAudio() {
    if (!state.soundEnabled) return null;
    try {
      if (!state.audioCtx) {
        var AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (AudioCtor) state.audioCtx = new AudioCtor();
      }
      if (state.audioCtx && state.audioCtx.state === 'suspended') {
        state.audioCtx.resume();
      }
      return state.audioCtx;
    } catch (e) {
      return null;
    }
  }

  function playTone(freq, durationSec, startOffset, type) {
    var ctx = ensureAudio();
    if (!ctx) return;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    var now = ctx.currentTime + (startOffset || 0);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  function playSuccessBeep() {
    playTone(1320, 0.09, 0, 'sine');
    playTone(1760, 0.14, 0.095, 'sine');
  }

  function playErrorBuzz() {
    playTone(220, 0.14, 0, 'sawtooth');
    playTone(165, 0.22, 0.16, 'sawtooth');
  }

  function padLcd(text) {
    var str = String(text || '');
    if (str.length > 20) return str.slice(0, 20);
    return str + ' '.repeat(20 - str.length);
  }

  function setLcd(lines, isError) {
    var screen = el('lcd-screen');
    screen.classList.toggle('error', Boolean(isError));
    for (var i = 0; i < 4; i++) {
      el('lcd-line-' + i).textContent = padLcd(lines[i] || '');
    }
  }

  function shuffleArray(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function generateScenario() {
    if (state.autoDemoRunning) {
      stopAutoDemo();
    }

    var allPlates = [];
    for (var p = 1; p <= 81; p++) {
      allPlates.push(p);
    }
    shuffleArray(allPlates);
    var chosenPlates = allPlates.slice(0, 5);

    var modeChoice = el('random-mode-select').value;
    var modes;
    if (modeChoice === 'A') {
      modes = ['A', 'A', 'A', 'A', 'A'];
    } else if (modeChoice === 'B') {
      modes = ['B', 'B', 'B', 'B', 'B'];
    } else {
      modes = shuffleArray(['A', 'A', 'A', 'B', 'B']);
    }

    var stamp = Date.now();
    var deck = chosenPlates.map(function (plate, idx) {
      var salt = Math.floor(Math.random() * 256);
      var mode = modes[idx];
      var res = mode === 'A'
        ? Codec.encodePlateUid(plate, salt)
        : Codec.encodeCityName(Codec.TURKISH_CITIES[plate], salt);
      return {
        id: 'card-city-' + stamp + '-' + idx,
        mode: res.mode,
        hex: res.hex,
        label: res.mode === 'A' ? res.city + ' (' + res.plateFormatted + ')' : res.city,
        invalid: false,
        isEmpty: false,
        sourcePlate: plate,
        sourceCity: res.city
      };
    });

    // Add 2 stealth EMPTY RFID cubes (valid 4-byte checksum with plate 00 so they look real until scanned!)
    for (var e = 0; e < 2; e++) {
      var emptySalt = Math.floor(Math.random() * 256);
      var emptyRes = Codec.encodeEmptyUid(emptySalt);
      deck.push({
        id: 'card-empty-' + stamp + '-' + e,
        mode: 'A',
        hex: emptyRes.hex,
        label: 'BOŞ KÜP (Şehir Yok)',
        invalid: false,
        isEmpty: true,
        sourcePlate: null,
        sourceCity: null
      });
    }

    shuffleArray(deck);

    state.cards = deck;
    state.revealedIds = {};
    state.lastScannedId = null;
    renderDeck();

    if (window.RobotArena && window.RobotArena.isReady()) {
      window.RobotArena.syncDeckCities(state.cards);
    }

    logSerial('Senaryo hazır: 7 küp (5 gizli şehir + 2 boş çip) ve 5 şehir istasyonu oluşturuldu.', 'sys');
  }

  function clearDeck() {
    if (state.autoDemoRunning) {
      stopAutoDemo();
    }
    state.cards = [];
    state.revealedIds = {};
    state.lastScannedId = null;
    renderDeck();

    if (window.RobotArena && window.RobotArena.isReady()) {
      window.RobotArena.clearQueue();
      window.RobotArena.syncDeckCities([]);
    }

    logSerial('Küp destesi temizlendi.', 'sys');
  }

  function renderDeck() {
    var container = el('card-deck');
    container.innerHTML = '';

    var total = state.cards.length;
    var cityTotal = 0;
    var cityFound = 0;
    var emptyTotal = 0;
    var emptyFound = 0;
    state.cards.forEach(function (card) {
      if (card.isEmpty) {
        emptyTotal += 1;
        if (state.revealedIds[card.id]) emptyFound += 1;
      } else if (!card.invalid) {
        cityTotal += 1;
        if (state.revealedIds[card.id]) cityFound += 1;
      }
    });

    var progressEl = el('deck-progress');
    if (total === 0) {
      progressEl.textContent = 'Küp yok';
      progressEl.classList.remove('complete');
    } else {
      progressEl.textContent = emptyTotal > 0
        ? ('Şehir: ' + cityFound + ' / ' + cityTotal + ' · Boş: ' + emptyFound + ' / ' + emptyTotal)
        : ('Bulunan: ' + cityFound + ' / ' + cityTotal);
      progressEl.classList.toggle('complete', cityTotal > 0 && cityFound === cityTotal);
    }

    el('btn-clear-cards').disabled = total === 0;

    if (total === 0) {
      var empty = document.createElement('div');
      empty.className = 'deck-empty';

      var icon = document.createElement('div');
      icon.className = 'deck-empty-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = '🧊';

      var text = document.createElement('p');
      text.textContent = 'Şu anda tanımlı küp yok. "Yeni Senaryo (7 Küp / 5 Şehir)" butonuna basın; sistem 3D platforma 5 gizli şehir ve 2 boş RFID çipli küp yerleştirsin.';

      var cta = document.createElement('button');
      cta.type = 'button';
      cta.className = 'btn btn-primary';
      cta.textContent = '🎲 Yeni Senaryo (7 Küp / 5 Şehir)';
      cta.addEventListener('click', generateScenario);

      empty.appendChild(icon);
      empty.appendChild(text);
      empty.appendChild(cta);
      container.appendChild(empty);

      el('deck-hint').textContent = 'Senaryo temizlendi. "Yeni Senaryo (7 Küp / 5 Şehir)" butonuna basarak yeniden başlatın.';
      return;
    }

    state.cards.forEach(function (card, index) {
      var node = document.createElement('article');
      node.className = 'rfid-card';
      var revealed = Boolean(state.revealedIds[card.id]);
      if (card.mode === 'B' && !(card.isEmpty && revealed)) node.classList.add('card-mode-b');
      if (card.invalid || (card.isEmpty && revealed)) node.classList.add('card-invalid');
      if (state.lastScannedId === card.id) node.classList.add('last-scanned');
      if (revealed && !card.isEmpty && !card.invalid) node.classList.add('revealed');
      node.setAttribute('draggable', 'true');
      node.dataset.cardId = card.id;

      var top = document.createElement('div');
      top.className = 'card-top';

      var chip = document.createElement('div');
      chip.className = 'card-chip';

      var badge = document.createElement('span');
      badge.className = 'card-mode-badge';
      if (card.isEmpty && revealed) badge.textContent = 'BOŞ KÜP';
      else if (card.mode === 'A') badge.textContent = 'MOD A · 4-Byte';
      else if (card.mode === 'B') badge.textContent = 'MOD B · UTF-8';
      else badge.textContent = 'TEST · HATALI';

      top.appendChild(chip);
      top.appendChild(badge);

      var title = document.createElement('div');
      title.className = 'card-title';
      if (state.spoilerHidden && !revealed) {
        title.classList.add('masked');
        title.textContent = 'Gizli Küp #' + (index + 1) + ' (Okutulmadı)';
      } else {
        title.textContent = card.label;
      }

      var uid = document.createElement('div');
      uid.className = 'card-uid';
      uid.textContent = card.hex;

      var footer = document.createElement('div');
      footer.className = 'card-footer';

      var hint = document.createElement('span');
      if (revealed && card.isEmpty) {
        hint.className = 'drag-hint';
        hint.style.color = '#fca5a5';
        hint.textContent = '✖ Boş Çip';
      } else if (revealed) {
        hint.className = 'card-status-tag';
        hint.textContent = '✓ Eşleşti';
      } else {
        hint.className = 'drag-hint';
        hint.textContent = 'Küpe tıkla veya →';
      }

      var scanBtn = document.createElement('button');
      scanBtn.type = 'button';
      scanBtn.className = 'btn btn-mini';
      scanBtn.textContent = 'Okut';
      scanBtn.addEventListener('click', function () {
        triggerCardScan(card);
      });

      footer.appendChild(hint);
      footer.appendChild(scanBtn);

      node.appendChild(top);
      node.appendChild(title);
      node.appendChild(uid);
      node.appendChild(footer);

      node.addEventListener('dragstart', function (ev) {
        ev.dataTransfer.setData('text/plain', card.id);
        ev.dataTransfer.effectAllowed = 'copy';
      });

      container.appendChild(node);
    });

    el('deck-hint').textContent = state.spoilerHidden
      ? 'Sunum Gizleme Modu açık: kart isimleri okutana kadar gizli kalır.'
      : 'Tüm kartların şehir isimleri açık gösteriliyor.';
  }

  function renderDecodeDetails(result) {
    el('decoder-mode-tag').textContent = result.modeName || 'Bilinmeyen Protokol';

    var chipsEl = el('byte-chips');
    chipsEl.innerHTML = '';

    result.bytes.forEach(function (b, idx) {
      var role = result.roles && result.roles[idx]
        ? result.roles[idx]
        : { key: 'unknown', label: 'Veri' };

      var chip = document.createElement('div');
      chip.className = 'byte-chip role-' + role.key;

      var val = document.createElement('span');
      val.className = 'byte-val';
      val.textContent = Codec.toHex(b);

      var roleLabel = document.createElement('span');
      roleLabel.className = 'byte-role';
      roleLabel.textContent = role.label;

      chip.appendChild(val);
      chip.appendChild(roleLabel);
      chipsEl.appendChild(chip);
    });

    var stepsEl = el('decode-steps');
    stepsEl.innerHTML = '';
    (result.steps || []).forEach(function (step) {
      var li = document.createElement('li');
      li.className = 'decode-step' + (step.ok === false ? ' fail' : '');

      var stTitle = document.createElement('strong');
      stTitle.textContent = (step.ok === false ? '✖ ' : '✔ ') + step.title;

      var stDetail = document.createElement('span');
      stDetail.textContent = step.detail;

      li.appendChild(stTitle);
      li.appendChild(stDetail);
      stepsEl.appendChild(li);
    });
  }

  function runTapAnimation(hexText) {
    var pcb = el('rfid-reader');
    var ghost = el('tap-ghost');
    el('tap-ghost-uid').textContent = hexText;
    pcb.classList.add('scanning');
    ghost.classList.remove('active');
    void ghost.offsetWidth;
    ghost.classList.add('active');
    el('drop-caption').textContent = 'RF Sinyali Okunuyor...';
  }

  function applyScanResultTo2D(result, rawHex, cardRef) {
    var pcb = el('rfid-reader');
    var ledStatus = el('led-status');
    var banner = el('result-banner');

    pcb.classList.remove('scanning', 'scan-ok', 'scan-err');
    ledStatus.classList.remove('ok', 'err');
    banner.classList.remove('state-idle', 'state-ok', 'state-err');
    el('drop-caption').textContent = 'Kartı Buraya Yaklaştırın';

    if (cardRef) {
      state.lastScannedId = cardRef.id;
      state.revealedIds[cardRef.id] = true;
    }

    if (result.ok) {
      pcb.classList.add('scan-ok');
      ledStatus.classList.add('ok');
      banner.classList.add('state-ok');
      el('result-badge').textContent = 'DOĞRULANDI';
      el('result-city').textContent = result.plateFormatted
        ? result.city + ' (' + result.plateFormatted + ')'
        : result.city;
      el('result-sub').textContent = result.modeName + ' · Salt: 0x' + Codec.toHex(result.salt) + ' · ID: ' + result.hex;

      setLcd([
        'KART DOGRULANDI! [OK]',
        'Sehir: ' + result.city,
        result.plateFormatted
          ? 'Mod A | Plaka: ' + result.plateFormatted
          : 'Mod B | ' + result.byteLength + 'B UTF-8',
        'UID:' + result.hex.slice(0, 16)
      ], false);

      logSerial('ÇÖZÜLDÜ [' + (result.mode === 'A' ? 'Mod A' : 'Mod B') + '] -> ' + el('result-city').textContent, 'ok');
      logSerial('[ÇİP EŞLEŞTİ] Küp çipi <-> ' + result.city + ' istasyon çipi doğrulandı (Yeşil Mod).', 'ok');
      playSuccessBeep();
    } else if (result.isEmptyChip) {
      pcb.classList.add('scan-err');
      ledStatus.classList.add('err');
      banner.classList.add('state-err');
      el('result-badge').textContent = 'BOŞ KÜP';
      el('result-city').textContent = 'Boş RFID Çipi (Şehir Yok)';
      el('result-sub').textContent = result.error;

      setLcd([
        'BOS KUP TESPIT EDILDI',
        'Sehir verisi yok!',
        'Platform: KIRMIZI',
        'UID:' + (result.hex || rawHex).slice(0, 16)
      ], true);

      logSerial('BOŞ KÜP [EMPTY_CHIP] -> Kayıtlı şehir yok! Platform ve robot alt LED kırmızı.', 'err');
      playErrorBuzz();
    } else {
      pcb.classList.add('scan-err');
      ledStatus.classList.add('err');
      banner.classList.add('state-err');
      el('result-badge').textContent = 'REDDEDİLDİ';
      el('result-city').textContent = 'Geçersiz veya Bozulmuş Kart';
      el('result-sub').textContent = result.error;

      setLcd([
        'HATA: GECERSIZ KART!',
        result.errorCode || 'UNKNOWN_FORMAT',
        'Dogrulama basarisiz',
        'UID:' + (result.hex || rawHex).slice(0, 16)
      ], true);

      logSerial('HATA [' + (result.errorCode || 'ERR') + '] -> ' + result.error, 'err');
      playErrorBuzz();
    }

    renderDecodeDetails(result);
    renderDeck();

    window.setTimeout(function () {
      pcb.classList.remove('scan-ok', 'scan-err');
    }, 1200);
  }

  function processScan(rawHex, cardRef, onComplete) {
    var pcb = el('rfid-reader');
    var ledStatus = el('led-status');
    var banner = el('result-banner');

    pcb.classList.remove('scan-ok', 'scan-err');
    ledStatus.classList.remove('ok', 'err');
    banner.classList.remove('state-idle', 'state-ok', 'state-err');

    var result = Codec.decodeRfidId(rawHex);
    runTapAnimation(rawHex);
    logSerial('RF-> Okunan ID: ' + rawHex, 'info');

    if (window.RobotArena && window.RobotArena.isReady()) {
      window.RobotArena.enqueueScan({
        rawHex: rawHex,
        cardRef: cardRef,
        decodeResult: result,
        onScanRevealed: function (revealedResult) {
          applyScanResultTo2D(revealedResult, rawHex, cardRef);
        },
        onMissionComplete: function (delivered, bayIndex, allDone, stage) {
          if (stage === 'loaded') {
            var count = window.RobotArena && window.RobotArena.getChimneyCount ? window.RobotArena.getChimneyCount() : 0;
            logSerial('[ASANSÖR·LIFO] "' + result.city + '" küpü iki DC motorlu makaralarla sıkıştırılıp KAT 1\'e itildi (' + count + '/5; önceki kutular yüz yüze yukarı itildi).', 'ok');
          } else if (stage === 'rejected') {
            var rejRobot = window.RobotArena && window.RobotArena.getActiveRobot ? window.RobotArena.getActiveRobot() : 'elevator';
            if (rejRobot === 'arm') {
              logSerial('[KOLLU İKA] Boş/geçersiz küp tespit edildi: mekanik kol küpü almadan geri çekildi.', 'err');
            } else {
              logSerial('[ASANSÖR] Boş/geçersiz küp: iki DC motor ters dönerek küpü altı açık girişten yere bıraktı.', 'err');
            }
          } else if (delivered) {
            var delRobot = window.RobotArena && window.RobotArena.getActiveRobot ? window.RobotArena.getActiveRobot() : 'elevator';
            if (allDone) {
              logSerial((delRobot === 'arm' ? '[KOLLU İKA]' : '[İKA]') + ' Tüm şehirler teslim edildi! Kalan boş küpler okunmadan yol ağından başlangıca dönülüyor.', 'ok');
            } else {
              logSerial((delRobot === 'arm' ? '[KOLLU İKA]' : '[İKA]') + ' Küp "' + result.city + '" istasyonuna (' + (bayIndex + 1) + ') bırakıldı.', 'ok');
            }
          }
          if (typeof onComplete === 'function') {
            onComplete(delivered, allDone);
          }
        }
      });
      return;
    }

    window.setTimeout(function () {
      applyScanResultTo2D(result, rawHex, cardRef);
      if (typeof onComplete === 'function') {
        onComplete(result.ok);
      }
    }, 340);
  }

  function triggerCardScan(card, onComplete) {
    if (window.RobotArena && window.RobotArena.isScenarioComplete && window.RobotArena.isScenarioComplete() && card && card.isEmpty) {
      logSerial('5/5 şehir teslim edildi; kalan boş küpler okunmadan başlangıçta bekleniyor.', 'sys');
      if (typeof onComplete === 'function') {
        onComplete(false, true);
      }
      return;
    }
    processScan(card.hex, card, onComplete);
  }

  function setupReaderDropZone() {
    var pcb = el('rfid-reader');
    pcb.addEventListener('dragover', function (ev) {
      ev.preventDefault();
      pcb.classList.add('drag-over');
    });
    pcb.addEventListener('dragleave', function () {
      pcb.classList.remove('drag-over');
    });
    pcb.addEventListener('drop', function (ev) {
      ev.preventDefault();
      pcb.classList.remove('drag-over');
      var cardId = ev.dataTransfer.getData('text/plain');
      var card = state.cards.find(function (c) { return c.id === cardId; });
      if (card) triggerCardScan(card);
    });
  }

  function populatePlateSelect(filterText) {
    var select = el('enc-plate-select');
    var q = (filterText || '').trim().toLowerCase();
    var currentVal = select.value || '34';
    select.innerHTML = '';

    for (var i = 1; i <= 81; i++) {
      var city = Codec.TURKISH_CITIES[i];
      var plateStr = Codec.padPlate(i);
      var label = plateStr + ' — ' + city;
      if (q && label.toLowerCase().indexOf(q) === -1) continue;
      var opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = label;
      select.appendChild(opt);
    }

    if (select.options.length > 0) {
      var hasCurrent = Array.from(select.options).some(function (o) { return o.value === currentVal; });
      select.value = hasCurrent ? currentVal : select.options[0].value;
    }
  }

  function parseSaltInput() {
    var raw = el('enc-salt-input').value.trim().replace(/^0[xX]/, '');
    if (!raw) return 0x4E;
    if (!/^[0-9a-fA-F]{1,2}$/.test(raw)) return null;
    return parseInt(raw, 16) & 0xFF;
  }

  function getCurrentEncoded() {
    var salt = parseSaltInput();
    if (salt === null) {
      return { ok: false, error: 'Salt değeri 00 ile FF arasında 2 haneli hex olmalıdır.' };
    }
    if (state.encodeMode === 'A') {
      var plate = Number(el('enc-plate-select').value);
      return Codec.encodePlateUid(plate, salt);
    }
    return Codec.encodeCityName(el('enc-city-input').value, salt);
  }

  function updateUtf8Count() {
    var val = el('enc-city-input').value;
    var len = typeof TextEncoder !== 'undefined'
      ? new TextEncoder().encode(val.trim()).length
      : val.trim().length;
    var meta = el('enc-utf8-count');
    meta.textContent = len + ' / ' + Codec.MODE_B_MAX_BYTES + ' UTF-8 bayt';
    meta.style.color = len > Codec.MODE_B_MAX_BYTES ? '#fca5a5' : '';
  }

  function updateEncoderPreview() {
    updateUtf8Count();
    var res = getCurrentEncoded();
    var hexBox = el('enc-preview-hex');
    var noteBox = el('enc-preview-note');

    if (res.ok) {
      hexBox.textContent = res.hex;
      noteBox.textContent = res.mode === 'A'
        ? res.plateFormatted + ' - ' + res.city + ' · Salt 0x' + Codec.toHex(res.salt) + ' · 4 bayt UID'
        : '"' + res.city + '" · Salt 0x' + Codec.toHex(res.salt) + ' · ' + res.bytes.length + ' bayt toplam';
    } else {
      hexBox.textContent = '--';
      noteBox.textContent = res.error;
    }
  }

  function setupTabs() {
    var btns = document.querySelectorAll('.tab-btn');
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.dataset.tab;
        btns.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        document.querySelectorAll('.tab-content').forEach(function (panel) {
          panel.classList.toggle('hidden', panel.id !== 'tab-' + target);
        });
      });
    });
  }

  function stopAutoDemo() {
    state.autoDemoRunning = false;
    if (state.autoDemoTimer) {
      window.clearTimeout(state.autoDemoTimer);
      state.autoDemoTimer = null;
    }
    el('auto-demo-label').textContent = 'Otomatik Demo';
  }

  function startAutoDemo() {
    if (state.autoDemoRunning) {
      stopAutoDemo();
      logSerial('Otomatik demo durduruldu.', 'sys');
      return;
    }

    if (state.cards.length === 0) {
      generateScenario();
    }

    if (window.RobotArena && window.RobotArena.getControlMode && window.RobotArena.getControlMode() === 'manual') {
      var curRobot = window.RobotArena.getActiveRobot ? window.RobotArena.getActiveRobot() : 'elevator';
      if (window.RobotArena.setRobotMode) {
        window.RobotArena.setRobotMode(curRobot, 'auto');
      } else {
        window.RobotArena.setControlMode('auto');
      }
      logSerial('Otomatik demo için aktif robot sürüş modu Otonom olarak değiştirildi.', 'sys');
    }

    state.autoDemoRunning = true;
    el('auto-demo-label').textContent = 'Demoyu Durdur';
    logSerial('Otomatik sunum demosu başlatıldı...', 'sys');

    var sequence = state.cards.slice();

    var idx = 0;
    function next() {
      if (!state.autoDemoRunning || idx >= sequence.length) {
        stopAutoDemo();
        logSerial('Otomatik demo tamamlandı.', 'sys');
        return;
      }
      if (window.RobotArena && ((window.RobotArena.isBatchDelivering && window.RobotArena.isBatchDelivering()) || (window.RobotArena.isScenarioComplete && window.RobotArena.isScenarioComplete()))) {
        stopAutoDemo();
        logSerial('Otomatik demo: 5/5 şehir bacaya alındı, sırayla dağıtım başlatıldı (kalan boş küpler atlandı).', 'sys');
        return;
      }
      var currentCard = sequence[idx];
      idx += 1;
      triggerCardScan(currentCard, function (delivered, allDone) {
        if (!state.autoDemoRunning) return;
        if (allDone || (window.RobotArena && window.RobotArena.isBatchDelivering && window.RobotArena.isBatchDelivering())) {
          stopAutoDemo();
          logSerial('Otomatik demo: bacadaki küpler sırayla şehir istasyonlarına dağıtılıyor.', 'sys');
          return;
        }
        state.autoDemoTimer = window.setTimeout(next, 320);
      });
    }
    next();
  }

  function bindEvents() {
    el('toggle-spoiler').addEventListener('change', function (ev) {
      state.spoilerHidden = ev.target.checked;
      renderDeck();
    });

    el('btn-sound').addEventListener('click', function () {
      state.soundEnabled = !state.soundEnabled;
      el('btn-sound').setAttribute('aria-pressed', String(state.soundEnabled));
      el('sound-icon').textContent = state.soundEnabled ? '🔊' : '🔇';
      el('sound-label').textContent = state.soundEnabled ? 'Ses Açık' : 'Ses Kapalı';
    });

    el('btn-auto-demo').addEventListener('click', startAutoDemo);

    el('btn-spawn-cubes-3d').addEventListener('click', generateScenario);
    var btnRace = el('btn-race-both');
    if (btnRace) {
      btnRace.addEventListener('click', function () {
        if (!window.RobotArena || !window.RobotArena.isReady()) return;
        if (window.RobotArena.isRaceActive && window.RobotArena.isRaceActive()) {
          window.RobotArena.stopSimultaneousRace();
          logSerial('[YARIŞ] Eş zamanlı otonom yarış durduruldu.', 'sys');
          return;
        }
        if (state.autoDemoRunning) stopAutoDemo();
        generateScenario();
        window.RobotArena.startSimultaneousRace(state.cards, {
          onScanRevealed: function (robotType, revealedResult, rawHex, cardRef) {
            if (robotType === 'elevator') {
              applyScanResultTo2D(revealedResult, rawHex, cardRef);
            }
            var tag = robotType === 'arm' ? '[YARIŞ·KOLLU]' : '[YARIŞ·ASANSÖR]';
            if (revealedResult && revealedResult.ok) {
              logSerial(tag + ' "' + revealedResult.city + '" çözüldü -> teslim ediliyor.', 'ok');
            } else {
              logSerial(tag + ' Boş/geçersiz küp atlandı.', 'err');
            }
          },
          onComplete: function (summary) {
            var isVs = window.RobotArena && window.RobotArena.getArenaMode && window.RobotArena.getArenaMode() === 'versus';
            var winTxt = summary.winner === 'elevator' ? 'Asansörlü İKA' : (summary.winner === 'arm' ? 'Robotik Kollu İKA' : 'Berabere');
            logSerial(
              (isVs ? '[1v1 KAPIŞMA BİTTİ] ' : '[YARIŞ BİTTİ] ') + 'Kazanan: ' + winTxt +
              ' | Asansör: ' + summary.elevatorTime.toFixed(2) + ' sn' +
              ' | Kollu: ' + summary.armTime.toFixed(2) + ' sn' +
              ' | Fark (Δt): ' + summary.diff.toFixed(2) + ' sn',
              'ok'
            );
          }
        });
        var startVs = window.RobotArena.getArenaMode && window.RobotArena.getArenaMode() === 'versus';
        logSerial(
          startVs
            ? '[1v1 KAPIŞMA] Asansörlü (A) ve Kollu (B) aynı Üniversite Sahasında 5 şehir için kapışıyor!'
            : '[YARIŞ] Her iki platformda 7 küp / 5 şehir eş zamanlı otonom olarak başlatıldı!',
          'sys'
        );
      });
    }
    el('btn-random-cards').addEventListener('click', generateScenario);
    el('btn-clear-cards').addEventListener('click', clearDeck);

    // Encoder controls
    el('enc-mode-a').addEventListener('click', function () {
      state.encodeMode = 'A';
      el('enc-mode-a').classList.add('active');
      el('enc-mode-b').classList.remove('active');
      el('enc-panel-a').classList.remove('hidden');
      el('enc-panel-b').classList.add('hidden');
      updateEncoderPreview();
    });

    el('enc-mode-b').addEventListener('click', function () {
      state.encodeMode = 'B';
      el('enc-mode-b').classList.add('active');
      el('enc-mode-a').classList.remove('active');
      el('enc-panel-b').classList.remove('hidden');
      el('enc-panel-a').classList.add('hidden');
      updateEncoderPreview();
    });

    el('enc-plate-search').addEventListener('input', function (ev) {
      populatePlateSelect(ev.target.value);
      updateEncoderPreview();
    });
    el('enc-plate-select').addEventListener('change', updateEncoderPreview);
    el('enc-city-input').addEventListener('input', updateEncoderPreview);
    el('enc-salt-input').addEventListener('input', updateEncoderPreview);

    el('btn-rand-salt').addEventListener('click', function () {
      el('enc-salt-input').value = Codec.toHex(Math.floor(Math.random() * 256));
      updateEncoderPreview();
    });

    el('btn-add-card').addEventListener('click', function () {
      var res = getCurrentEncoded();
      if (!res.ok) {
        logSerial('Kart üretilemedi: ' + res.error, 'err');
        return;
      }
      var cityCount = state.cards.filter(function (c) { return !c.isEmpty && !c.invalid; }).length;
      if (cityCount >= 5) {
        logSerial('En fazla 5 şehir küpü eklenebilir (5 istasyon).', 'err');
        return;
      }
      if (state.cards.length >= 7) {
        logSerial('3D platformda en fazla 7 küp yuvası var. Yeni eklemek için önce Temizle yapın.', 'err');
        return;
      }
      var newCard = {
        id: 'card-custom-' + Date.now(),
        mode: res.mode,
        hex: res.hex,
        label: res.mode === 'A' ? res.city + ' (' + res.plateFormatted + ')' : res.city,
        invalid: false,
        isEmpty: false,
        sourcePlate: res.plate,
        sourceCity: res.city
      };
      state.cards.push(newCard);
      renderDeck();
      if (window.RobotArena && window.RobotArena.isReady()) {
        window.RobotArena.syncDeckCities(state.cards);
      }
      logSerial('Yeni küp desteye eklendi: ' + res.hex + ' [' + newCard.label + ']', 'sys');
    });

    el('btn-add-empty-cubes').addEventListener('click', function () {
      var existingEmpty = state.cards.filter(function (c) { return c.isEmpty; }).length;
      if (existingEmpty >= 2) {
        logSerial('Senaryoda zaten 2 boş kutu var.', 'sys');
        return;
      }
      var toAdd = Math.min(2 - existingEmpty, 7 - state.cards.length);
      if (toAdd <= 0) {
        logSerial('3D platformda boş küp yuvası kalmadı (maks. 7 küp).', 'err');
        return;
      }
      var stamp = Date.now();
      for (var e = 0; e < toAdd; e++) {
        var emptySalt = Math.floor(Math.random() * 256);
        var emptyRes = Codec.encodeEmptyUid(emptySalt);
        state.cards.push({
          id: 'card-empty-manual-' + stamp + '-' + e,
          mode: 'A',
          hex: emptyRes.hex,
          label: 'BOŞ KÜP (Şehir Yok)',
          invalid: false,
          isEmpty: true,
          sourcePlate: null,
          sourceCity: null
        });
      }
      shuffleArray(state.cards);
      state.revealedIds = {};
      state.lastScannedId = null;
      renderDeck();
      if (window.RobotArena && window.RobotArena.isReady()) {
        window.RobotArena.syncDeckCities(state.cards);
      }
      logSerial(toAdd + ' adet boş kutu manuel senaryoya eklendi ve karıştırıldı.', 'sys');
    });

    el('btn-shuffle-custom').addEventListener('click', function () {
      if (state.cards.length < 2) {
        return;
      }
      shuffleArray(state.cards);
      state.revealedIds = {};
      state.lastScannedId = null;
      renderDeck();
      if (window.RobotArena && window.RobotArena.isReady()) {
        window.RobotArena.syncDeckCities(state.cards);
      }
      logSerial('Küp sırası karıştırıldı.', 'sys');
    });

    el('btn-encode-scan').addEventListener('click', function () {
      var res = getCurrentEncoded();
      if (!res.ok) {
        logSerial('Okutulamadı: ' + res.error, 'err');
        return;
      }
      processScan(res.hex, null);
    });

    // Manual ID tab
    document.querySelectorAll('.quick-samples .chip-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        el('manual-id-input').value = btn.dataset.sample || '';
      });
    });

    el('btn-corrupt-manual').addEventListener('click', function () {
      var parsed = Codec.parseHexBytes(el('manual-id-input').value);
      if (!parsed.ok || parsed.bytes.length === 0) {
        logSerial('Bozulacak geçerli hex ID bulunamadı.', 'err');
        return;
      }
      var b = parsed.bytes.slice();
      var idx = b.length > 4 ? 3 : 1;
      b[idx] = (b[idx] ^ 0x01) & 0xFF;
      el('manual-id-input').value = Codec.formatHexBytes(b, '-');
      logSerial('Bayt[' + idx + '] kasıtlı olarak bozuldu (Checksum testi).', 'sys');
    });

    el('btn-manual-scan').addEventListener('click', function () {
      var raw = el('manual-id-input').value.trim();
      if (!raw) {
        logSerial('Lütfen test etmek için bir hex ID girin.', 'err');
        return;
      }
      processScan(raw, null);
    });

    // Code copy buttons
    document.querySelectorAll('[data-copy-target]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = el(btn.dataset.copyTarget);
        if (!target || !navigator.clipboard) return;
        navigator.clipboard.writeText(target.textContent).then(function () {
          var prev = btn.textContent;
          btn.textContent = 'Kopyalandı';
          window.setTimeout(function () { btn.textContent = prev; }, 1200);
        });
      });
    });

    // Serial monitor buttons
    el('btn-clear-log').addEventListener('click', function () {
      el('serial-log').innerHTML = '';
      logSerial('Seri monitör temizlendi.', 'sys');
    });

    el('btn-copy-log').addEventListener('click', function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(el('serial-log').innerText).then(function () {
        logSerial('Log panoya kopyalandı.', 'sys');
      });
    });
  }

  function init() {
    el('enc-salt-input').value = '4E';
    populatePlateSelect('');
    updateEncoderPreview();
    state.cards = [];
    renderDeck();
    setupReaderDropZone();
    setupTabs();
    bindEvents();

    if (window.RobotArena && typeof window.RobotArena.init === 'function') {
      var ok3d = window.RobotArena.init({
        onCardDropped: function (cardId) {
          var card = state.cards.find(function (c) { return c.id === cardId; });
          if (card) triggerCardScan(card);
        },
        onCubeClicked: function (cardId) {
          var card = state.cards.find(function (c) { return c.id === cardId; });
          if (card) {
            var isManual = window.RobotArena && window.RobotArena.getControlMode && window.RobotArena.getControlMode() === 'manual';
            logSerial(
              isManual
                ? 'Manuel kumanda: Dış baca küpün üstüne uzanıp okutuyor...'
                : '3D sahnede küp seçildi -> Robot yoldan küp hizasına gidip dış bacayı uzatıyor...',
              'sys'
            );
            triggerCardScan(card);
          }
        },
        onBatchDelivered: function (city, bayIndex, allDone) {
          logSerial('[BACA·LIFO→TESLİM] Son alınan küp "' + city + '" istasyonuna (' + (bayIndex + 1) + ') indirildi!', 'ok');
          if (allDone) {
            if (state.autoDemoRunning) {
              stopAutoDemo();
            }
            logSerial('[İKA] Tüm şehirler teslim edildi! Kalan boş küpler okunmadan başlangıçta bekleniyor.', 'ok');
          }
        }
      });
      if (ok3d) {
        logSerial('3D İKA Robot (Çift DC Motorlu Sıkıştırmalı Asansör + En Alt Kat Ön Duvar RFID) başlatıldı.', 'sys');
      }
    }

    // Automatically load a fresh 7-cube / 5-city (2 empty) scenario on every page load!
    generateScenario();

    logSerial('Sanal MFRC522 RFID Okuyucu başlatıldı (13.56 MHz).', 'sys');
    logSerial('Mod A: 4-Byte UID (81 il plaka) | Mod B: 0xE2 UTF-8 Blok | Boş Çip Algılama Aktif', 'info');
  }

  init();
})();
