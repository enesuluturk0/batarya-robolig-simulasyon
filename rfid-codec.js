(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.RfidCodec = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TURKISH_CITIES = [
    '',
    'Adana',
    'Adıyaman',
    'Afyonkarahisar',
    'Ağrı',
    'Amasya',
    'Ankara',
    'Antalya',
    'Artvin',
    'Aydın',
    'Balıkesir',
    'Bilecik',
    'Bingöl',
    'Bitlis',
    'Bolu',
    'Burdur',
    'Bursa',
    'Çanakkale',
    'Çankırı',
    'Çorum',
    'Denizli',
    'Diyarbakır',
    'Edirne',
    'Elazığ',
    'Erzincan',
    'Erzurum',
    'Eskişehir',
    'Gaziantep',
    'Giresun',
    'Gümüşhane',
    'Hakkari',
    'Hatay',
    'Isparta',
    'Mersin',
    'İstanbul',
    'İzmir',
    'Kars',
    'Kastamonu',
    'Kayseri',
    'Kırklareli',
    'Kırşehir',
    'Kocaeli',
    'Konya',
    'Kütahya',
    'Malatya',
    'Manisa',
    'Kahramanmaraş',
    'Mardin',
    'Muğla',
    'Muş',
    'Nevşehir',
    'Niğde',
    'Ordu',
    'Rize',
    'Sakarya',
    'Samsun',
    'Siirt',
    'Sinop',
    'Sivas',
    'Tekirdağ',
    'Tokat',
    'Trabzon',
    'Tunceli',
    'Şanlıurfa',
    'Uşak',
    'Van',
    'Yozgat',
    'Zonguldak',
    'Aksaray',
    'Bayburt',
    'Karaman',
    'Kırıkkale',
    'Batman',
    'Şırnak',
    'Bartın',
    'Ardahan',
    'Iğdır',
    'Yalova',
    'Karabük',
    'Kilis',
    'Osmaniye',
    'Düzce'
  ];

  var MODE_B_HEADER = 0xE2;
  var MODE_A_XOR_KEY = 0x5A;
  var MODE_A_INT_OFFSET = 0xA3;
  var MODE_A_CHK_KEY = 0xC5;
  var MODE_B_LEN_KEY = 0x3C;
  var MODE_B_KEY_OFFSET = 0x5A;
  var MODE_B_CHK_INIT = 0xA5;
  var MODE_B_MAX_BYTES = 32;

  function toHex(b) {
    return (b & 0xFF).toString(16).toUpperCase().padStart(2, '0');
  }

  function formatHexBytes(bytes, sep) {
    if (sep === undefined) sep = '-';
    var out = [];
    for (var i = 0; i < bytes.length; i++) {
      out.push(toHex(bytes[i]));
    }
    return out.join(sep);
  }

  function padPlate(n) {
    return String(n).padStart(2, '0');
  }

  function normalizeSalt(salt) {
    if (salt === undefined || salt === null || salt === '') {
      return Math.floor(Math.random() * 256) & 0xFF;
    }
    var n = typeof salt === 'number' ? salt : Number(salt);
    if (!Number.isInteger(n) || n < 0 || n > 255) {
      return null;
    }
    return n & 0xFF;
  }

  function computeModeBChecksum(bytes, length) {
    var chk = MODE_B_CHK_INIT;
    for (var i = 0; i < length; i++) {
      chk = (((chk ^ (bytes[i] & 0xFF)) * 33) + 7) & 0xFF;
    }
    return chk;
  }

  function utf8Encode(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    if (typeof Buffer !== 'undefined') {
      return Array.from(Buffer.from(str, 'utf8'));
    }
    throw new Error('UTF-8 kodlayıcı bulunamadı.');
  }

  function utf8DecodeStrict(bytes) {
    var arr = new Uint8Array(bytes);
    if (typeof TextDecoder !== 'undefined') {
      var decoder = new TextDecoder('utf-8', { fatal: true });
      return decoder.decode(arr);
    }
    if (typeof Buffer !== 'undefined') {
      var str = Buffer.from(arr).toString('utf8');
      if (!Buffer.from(str, 'utf8').equals(Buffer.from(arr))) {
        throw new Error('Geçersiz UTF-8 bayt dizisi.');
      }
      return str;
    }
    throw new Error('UTF-8 çözücü bulunamadı.');
  }

  function isPrintableCityString(str) {
    if (!str || str.length === 0) return false;
    for (var i = 0; i < str.length; i++) {
      var cp = str.charCodeAt(i);
      if (cp < 0x20 || cp === 0x7F) {
        return false;
      }
    }
    return true;
  }

  function parseHexBytes(input) {
    if (typeof input !== 'string') {
      return { ok: false, bytes: [], error: 'Giriş metin olmalıdır.' };
    }
    var trimmed = input.trim();
    if (!trimmed) {
      return { ok: false, bytes: [], error: 'Boş ID girilemez.' };
    }

    var bytes = [];
    // If separated by delimiters, parse token by token
    if (/[\s\-:,]+/.test(trimmed)) {
      var parts = trimmed.split(/[\s\-:,]+/).filter(Boolean);
      for (var i = 0; i < parts.length; i++) {
        var token = parts[i].replace(/^0[xX]/, '');
        if (!/^[0-9a-fA-F]{1,2}$/.test(token)) {
          return {
            ok: false,
            bytes: [],
            error: 'Geçersiz hex bayt: "' + parts[i] + '".'
          };
        }
        bytes.push(parseInt(token, 16) & 0xFF);
      }
      return { ok: true, bytes: bytes, error: null };
    }

    // Continuous hex string (with optional leading 0x)
    var compact = trimmed.replace(/^0[xX]/, '');
    if (!/^[0-9a-fA-F]+$/.test(compact)) {
      return {
        ok: false,
        bytes: [],
        error: 'ID yalnızca 0-9 ve A-F hex karakterlerini içermelidir.'
      };
    }
    if (compact.length % 2 !== 0) {
      return {
        ok: false,
        bytes: [],
        error: 'Hex uzunluğu çift olmalıdır (her bayt 2 hex karakter).'
      };
    }
    for (var j = 0; j < compact.length; j += 2) {
      bytes.push(parseInt(compact.slice(j, j + 2), 16) & 0xFF);
    }
    return { ok: true, bytes: bytes, error: null };
  }

  function getCityByPlate(plate) {
    if (!Number.isInteger(plate) || plate < 1 || plate > 81) return null;
    return TURKISH_CITIES[plate];
  }

  function buildModeARoles() {
    return [
      { key: 'salt', label: 'Salt (Rastgele)' },
      { key: 'payload', label: 'Gizli Plaka (XOR)' },
      { key: 'integrity', label: 'Bütünlük Kodu' },
      { key: 'checksum', label: 'BCC Checksum' }
    ];
  }

  function buildModeBRoles(payloadLen) {
    var roles = [
      { key: 'header', label: 'Başlık (0xE2)' },
      { key: 'salt', label: 'Salt (Rastgele)' },
      { key: 'length', label: 'Şifreli Uzunluk' }
    ];
    for (var i = 0; i < payloadLen; i++) {
      roles.push({ key: 'payload', label: 'Veri[' + i + '] (XOR)' });
    }
    roles.push({ key: 'checksum', label: 'Doğrulama (CHK)' });
    return roles;
  }

  function encodePlateUid(plateCode, saltInput) {
    var plate = Number(plateCode);
    if (!Number.isInteger(plate) || plate < 1 || plate > 81) {
      return { ok: false, error: 'Plaka kodu 01 ile 81 arasında bir tam sayı olmalıdır.' };
    }
    var salt = normalizeSalt(saltInput);
    if (salt === null) {
      return { ok: false, error: 'Salt değeri 0 ile 255 (0x00 - 0xFF) arasında olmalıdır.' };
    }

    var b0 = salt;
    var b1 = (plate ^ salt ^ MODE_A_XOR_KEY) & 0xFF;
    var b2 = (plate * 7 + salt * 3 + MODE_A_INT_OFFSET) & 0xFF;
    var b3 = (b0 ^ b1 ^ b2 ^ MODE_A_CHK_KEY) & 0xFF;
    var bytes = [b0, b1, b2, b3];
    var city = TURKISH_CITIES[plate];

    var steps = [
      {
        title: '1. Salt (Karıştırıcı) Seçimi',
        detail: 'B0 = 0x' + toHex(b0) + ' (' + b0 + ') — Aynı şehir farklı kartlarda farklı UID üretir.'
      },
      {
        title: '2. Plaka Kodunu XOR ile Gizleme',
        detail: 'B1 = ' + padPlate(plate) + ' (0x' + toHex(plate) + ') ^ 0x' + toHex(salt) + ' ^ 0x5A = 0x' + toHex(b1)
      },
      {
        title: '3. Bütünlük Baytı Hesaplama',
        detail: 'B2 = (' + plate + ' × 7 + ' + salt + ' × 3 + 0xA3) mod 256 = 0x' + toHex(b2)
      },
      {
        title: '4. BCC Checksum Oluşturma',
        detail: 'B3 = 0x' + toHex(b0) + ' ^ 0x' + toHex(b1) + ' ^ 0x' + toHex(b2) + ' ^ 0xC5 = 0x' + toHex(b3)
      }
    ];

    return {
      ok: true,
      mode: 'A',
      modeName: 'Mod A · 4-Byte UID (81 İl Plaka)',
      hex: formatHexBytes(bytes, '-'),
      bytes: bytes,
      plate: plate,
      plateFormatted: padPlate(plate),
      city: city,
      salt: salt,
      byteLength: 4,
      roles: buildModeARoles(),
      steps: steps
    };
  }

  function encodeEmptyUid(saltInput) {
    var salt = normalizeSalt(saltInput);
    if (salt === null) {
      return { ok: false, error: 'Salt değeri 0 ile 255 (0x00 - 0xFF) arasında olmalıdır.' };
    }
    var b0 = salt;
    var b1 = (0 ^ salt ^ MODE_A_XOR_KEY) & 0xFF;
    var b2 = (0 * 7 + salt * 3 + MODE_A_INT_OFFSET) & 0xFF;
    var b3 = (b0 ^ b1 ^ b2 ^ MODE_A_CHK_KEY) & 0xFF;
    var bytes = [b0, b1, b2, b3];
    return {
      ok: true,
      mode: 'EMPTY',
      isEmptyChip: true,
      hex: formatHexBytes(bytes, '-'),
      bytes: bytes,
      salt: salt
    };
  }

  function encodeCityName(cityName, saltInput) {
    if (typeof cityName !== 'string') {
      return { ok: false, error: 'Şehir adı metin olmalıdır.' };
    }
    var clean = cityName.trim();
    if (!clean) {
      return { ok: false, error: 'Şehir adı boş olamaz.' };
    }
    if (!isPrintableCityString(clean)) {
      return { ok: false, error: 'Şehir adı yazdırılamayan kontrol karakteri içeremez.' };
    }
    var salt = normalizeSalt(saltInput);
    if (salt === null) {
      return { ok: false, error: 'Salt değeri 0 ile 255 (0x00 - 0xFF) arasında olmalıdır.' };
    }

    var utf8Bytes = utf8Encode(clean);
    if (utf8Bytes.length < 1 || utf8Bytes.length > MODE_B_MAX_BYTES) {
      return {
        ok: false,
        error: 'Şehir adı UTF-8 olarak en fazla ' + MODE_B_MAX_BYTES + ' bayt olabilir (şu an: ' + utf8Bytes.length + ' bayt).'
      };
    }

    var lenEnc = (utf8Bytes.length ^ salt ^ MODE_B_LEN_KEY) & 0xFF;
    var body = [MODE_B_HEADER, salt, lenEnc];
    var previewPairs = [];
    for (var i = 0; i < utf8Bytes.length; i++) {
      var k = (salt + i * 17 + MODE_B_KEY_OFFSET) & 0xFF;
      var p = (utf8Bytes[i] ^ k) & 0xFF;
      body.push(p);
      if (i < 4) {
        previewPairs.push('0x' + toHex(utf8Bytes[i]) + '^0x' + toHex(k) + '=0x' + toHex(p));
      }
    }
    var chk = computeModeBChecksum(body, body.length);
    var bytes = body.concat([chk]);

    var steps = [
      {
        title: '1. Mod B Başlığı ve Salt',
        detail: 'M0 = 0xE2 (Tam şehir adı modu), Salt S = 0x' + toHex(salt) + ' (' + salt + ').'
      },
      {
        title: '2. UTF-8 Uzunluk Kodlama',
        detail: '"' + clean + '" = ' + utf8Bytes.length + ' bayt → L_enc = ' + utf8Bytes.length + ' ^ 0x' + toHex(salt) + ' ^ 0x3C = 0x' + toHex(lenEnc)
      },
      {
        title: '3. Dinamik Anahtarlı XOR Şifreleme',
        detail: 'K_i = (S + i×17 + 0x5A) mod 256 · ' + previewPairs.join(', ') + (utf8Bytes.length > 4 ? ' ...' : '')
      },
      {
        title: '4. Yuvarlanan Checksum (CHK)',
        detail: 'chk = (((chk ^ b) × 33) + 7) mod 256 (başlangıç 0xA5) → 0x' + toHex(chk)
      }
    ];

    return {
      ok: true,
      mode: 'B',
      modeName: 'Mod B · Genişletilmiş Blok (UTF-8 Şehir)',
      hex: formatHexBytes(bytes, '-'),
      bytes: bytes,
      plate: null,
      plateFormatted: null,
      city: clean,
      salt: salt,
      byteLength: utf8Bytes.length,
      roles: buildModeBRoles(utf8Bytes.length),
      steps: steps
    };
  }

  function decodeModeA(bytes) {
    var b0 = bytes[0];
    var b1 = bytes[1];
    var b2 = bytes[2];
    var b3 = bytes[3];
    var hex = formatHexBytes(bytes, '-');
    var roles = buildModeARoles();
    var steps = [];

    var expectedB3 = (b0 ^ b1 ^ b2 ^ MODE_A_CHK_KEY) & 0xFF;
    steps.push({
      title: '1. BCC Checksum Kontrolü',
      detail: '0x' + toHex(b0) + ' ^ 0x' + toHex(b1) + ' ^ 0x' + toHex(b2) + ' ^ 0xC5 = 0x' + toHex(expectedB3) + ' (Okunan: 0x' + toHex(b3) + ')',
      ok: expectedB3 === b3
    });

    if (expectedB3 !== b3) {
      return {
        ok: false,
        mode: 'A',
        modeName: 'Mod A · 4-Byte UID',
        hex: hex,
        bytes: bytes,
        city: null,
        plate: null,
        plateFormatted: null,
        salt: b0,
        roles: roles,
        steps: steps,
        errorCode: 'CHECKSUM_MISMATCH',
        error: 'Mod A checksum doğrulaması başarısız! Kart değiştirilmiş veya tanımsız.'
      };
    }

    var salt = b0;
    var plate = (b1 ^ salt ^ MODE_A_XOR_KEY) & 0xFF;
    var expectedB2 = (plate * 7 + salt * 3 + MODE_A_INT_OFFSET) & 0xFF;

    // Valid-checksum empty chip (plate = 00)
    if (plate === 0 && expectedB2 === b2) {
      steps.push({
        title: '2. Gizli Plaka Çözümleme (XOR)',
        detail: 'plaka = 0x' + toHex(b1) + ' ^ 0x' + toHex(salt) + ' ^ 0x5A = 00 (Kayıtlı şehir yok — BOŞ ÇİP)',
        ok: false
      });
      steps.push({
        title: '3. Bütünlük Baytı Doğrulama',
        detail: '(0 × 7 + ' + salt + ' × 3 + 0xA3) mod 256 = 0x' + toHex(expectedB2) + ' (Çip sağlam, içi boş)',
        ok: true
      });
      return {
        ok: false,
        isEmptyChip: true,
        mode: 'A',
        modeName: 'Boş RFID Çipi (Veri Yok)',
        hex: hex,
        bytes: bytes,
        city: null,
        plate: 0,
        plateFormatted: '00',
        salt: salt,
        roles: roles,
        steps: steps,
        errorCode: 'EMPTY_CHIP',
        error: 'BOŞ KÜP! RFID çipi sağlam okundu ancak içinde kayıtlı şehir yok (Plaka: 00).'
      };
    }

    var plateValid = plate >= 1 && plate <= 81;
    steps.push({
      title: '2. Gizli Plaka Çözümleme (XOR)',
      detail: 'plaka = 0x' + toHex(b1) + ' ^ 0x' + toHex(salt) + ' ^ 0x5A = ' + plate + (plateValid ? ' (Geçerli 01-81 aralığında)' : ' (Aralık dışı!)'),
      ok: plateValid
    });

    if (!plateValid) {
      return {
        ok: false,
        mode: 'A',
        modeName: 'Mod A · 4-Byte UID',
        hex: hex,
        bytes: bytes,
        city: null,
        plate: plate,
        plateFormatted: null,
        salt: salt,
        roles: roles,
        steps: steps,
        errorCode: 'INVALID_PLATE',
        error: 'Çözülen plaka kodu (' + plate + ') geçerli 01-81 aralığında değil.'
      };
    }

    steps.push({
      title: '3. Bütünlük Baytı Doğrulama',
      detail: '(' + plate + ' × 7 + ' + salt + ' × 3 + 0xA3) mod 256 = 0x' + toHex(expectedB2) + ' (Okunan: 0x' + toHex(b2) + ')',
      ok: expectedB2 === b2
    });

    if (expectedB2 !== b2) {
      return {
        ok: false,
        mode: 'A',
        modeName: 'Mod A · 4-Byte UID',
        hex: hex,
        bytes: bytes,
        city: null,
        plate: plate,
        plateFormatted: padPlate(plate),
        salt: salt,
        roles: roles,
        steps: steps,
        errorCode: 'INTEGRITY_MISMATCH',
        error: 'Bütünlük baytı uyuşmuyor! Sahte veya bozulmuş UID.'
      };
    }

    var city = TURKISH_CITIES[plate];
    steps.push({
      title: '4. 81 İl Tablosundan Eşleştirme',
      detail: 'Plaka ' + padPlate(plate) + ' → "' + city + '"',
      ok: true
    });

    return {
      ok: true,
      mode: 'A',
      modeName: 'Mod A · 4-Byte UID (81 İl Plaka)',
      hex: hex,
      bytes: bytes,
      city: city,
      plate: plate,
      plateFormatted: padPlate(plate),
      salt: salt,
      byteLength: 4,
      roles: roles,
      steps: steps,
      errorCode: null,
      error: null
    };
  }

  function decodeModeB(bytes) {
    var hex = formatHexBytes(bytes, '-');
    var n = bytes.length;
    var salt = bytes[1];
    var lenEnc = bytes[2];
    var steps = [];
    var expectedRoles = buildModeBRoles(Math.max(0, n - 4));

    var expectedChk = computeModeBChecksum(bytes, n - 1);
    var actualChk = bytes[n - 1];
    steps.push({
      title: '1. Yuvarlanan Checksum Kontrolü',
      detail: 'Hesaplanan CHK = 0x' + toHex(expectedChk) + ' (Okunan: 0x' + toHex(actualChk) + ')',
      ok: expectedChk === actualChk
    });

    if (expectedChk !== actualChk) {
      return {
        ok: false,
        mode: 'B',
        modeName: 'Mod B · Genişletilmiş Blok',
        hex: hex,
        bytes: bytes,
        city: null,
        plate: null,
        plateFormatted: null,
        salt: salt,
        roles: expectedRoles,
        steps: steps,
        errorCode: 'CHECKSUM_MISMATCH',
        error: 'Mod B checksum hatası! Veri bloğunda bozulma tespit edildi.'
      };
    }

    var len = (lenEnc ^ salt ^ MODE_B_LEN_KEY) & 0xFF;
    var lenOk = len >= 1 && len <= MODE_B_MAX_BYTES && n === len + 4;
    steps.push({
      title: '2. Gizli Uzunluk Çözümleme',
      detail: 'L = 0x' + toHex(lenEnc) + ' ^ 0x' + toHex(salt) + ' ^ 0x3C = ' + len + ' bayt (Paket: ' + n + ' bayt, beklenen: ' + (len + 4) + ')',
      ok: lenOk
    });

    if (!lenOk) {
      return {
        ok: false,
        mode: 'B',
        modeName: 'Mod B · Genişletilmiş Blok',
        hex: hex,
        bytes: bytes,
        city: null,
        plate: null,
        plateFormatted: null,
        salt: salt,
        roles: expectedRoles,
        steps: steps,
        errorCode: 'INVALID_LENGTH',
        error: 'Şifreli veri uzunluğu (' + len + ') paket boyutu (' + n + ') ile uyuşmuyor.'
      };
    }

    var plain = [];
    var preview = [];
    for (var i = 0; i < len; i++) {
      var k = (salt + i * 17 + MODE_B_KEY_OFFSET) & 0xFF;
      var val = (bytes[3 + i] ^ k) & 0xFF;
      plain.push(val);
      if (i < 4) {
        preview.push('0x' + toHex(bytes[3 + i]) + '^0x' + toHex(k) + '=0x' + toHex(val));
      }
    }

    steps.push({
      title: '3. Dinamik XOR ile Bayt Çözme',
      detail: 'K_i = (0x' + toHex(salt) + ' + i×17 + 0x5A) mod 256 · ' + preview.join(', ') + (len > 4 ? ' ...' : ''),
      ok: true
    });

    var city;
    try {
      city = utf8DecodeStrict(plain);
    } catch (e) {
      steps.push({
        title: '4. UTF-8 Metin Çözümleme',
        detail: 'Geçersiz UTF-8 bayt dizisi tespit edildi.',
        ok: false
      });
      return {
        ok: false,
        mode: 'B',
        modeName: 'Mod B · Genişletilmiş Blok',
        hex: hex,
        bytes: bytes,
        city: null,
        plate: null,
        plateFormatted: null,
        salt: salt,
        roles: buildModeBRoles(len),
        steps: steps,
        errorCode: 'INVALID_UTF8',
        error: 'Çözülen baytlar geçerli bir UTF-8 şehir adı değil.'
      };
    }

    if (!isPrintableCityString(city)) {
      steps.push({
        title: '4. UTF-8 Metin Doğrulama',
        detail: 'Yazdırılamayan kontrol karakteri bulundu.',
        ok: false
      });
      return {
        ok: false,
        mode: 'B',
        modeName: 'Mod B · Genişletilmiş Blok',
        hex: hex,
        bytes: bytes,
        city: null,
        plate: null,
        plateFormatted: null,
        salt: salt,
        roles: buildModeBRoles(len),
        steps: steps,
        errorCode: 'NON_PRINTABLE',
        error: 'Çözülen metin yazdırılamayan karakterler içeriyor.'
      };
    }

    steps.push({
      title: '4. UTF-8 Şehir Adı Ortaya Çıktı',
      detail: '[' + plain.map(toHex).join(' ') + '] → "' + city + '"',
      ok: true
    });

    return {
      ok: true,
      mode: 'B',
      modeName: 'Mod B · Genişletilmiş Blok (UTF-8 Şehir)',
      hex: hex,
      bytes: bytes,
      city: city,
      plate: null,
      plateFormatted: null,
      salt: salt,
      byteLength: len,
      roles: buildModeBRoles(len),
      steps: steps,
      errorCode: null,
      error: null
    };
  }

  function decodeRfidId(input) {
    var parsed = parseHexBytes(input);
    if (!parsed.ok) {
      return {
        ok: false,
        mode: null,
        modeName: 'Bilinmeyen Format',
        hex: typeof input === 'string' ? input.trim().toUpperCase() : '',
        bytes: [],
        city: null,
        plate: null,
        plateFormatted: null,
        salt: null,
        roles: [],
        steps: [
          { title: '1. Hex Ayrıştırma Hatası', detail: parsed.error, ok: false }
        ],
        errorCode: 'INVALID_HEX',
        error: parsed.error
      };
    }

    var bytes = parsed.bytes;
    var allZero = bytes.length > 0 && bytes.every(function (b) { return b === 0x00; });
    var allFF = bytes.length > 0 && bytes.every(function (b) { return b === 0xFF; });
    if (allZero || allFF) {
      return {
        ok: false,
        isEmptyChip: true,
        mode: bytes.length === 4 ? 'A' : null,
        modeName: 'Boş RFID Çipi (Veri Yok)',
        hex: formatHexBytes(bytes, '-'),
        bytes: bytes,
        city: null,
        plate: null,
        plateFormatted: null,
        salt: null,
        roles: bytes.length === 4 ? buildModeARoles() : bytes.map(function () { return { key: 'unknown', label: 'Boş' }; }),
        steps: [
          {
            title: '1. Boş Çip Kontrolü',
            detail: 'Tüm baytlar ' + (allZero ? '0x00' : '0xFF') + ' — bu RFID çipinde kayıtlı şehir verisi yok.',
            ok: false
          }
        ],
        errorCode: 'EMPTY_CHIP',
        error: 'BOŞ KÜP! Bu RFID çipinde kayıtlı şehir verisi bulunmuyor.'
      };
    }
    if (bytes.length === 4) {
      return decodeModeA(bytes);
    }
    if (bytes.length >= 5 && bytes[0] === MODE_B_HEADER) {
      return decodeModeB(bytes);
    }

    var hex = formatHexBytes(bytes, '-');
    return {
      ok: false,
      mode: null,
      modeName: 'Tanımsız Protokol',
      hex: hex,
      bytes: bytes,
      city: null,
      plate: null,
      plateFormatted: null,
      salt: null,
      roles: bytes.map(function () {
        return { key: 'unknown', label: 'Tanımsız' };
      }),
      steps: [
        {
          title: '1. Protokol Başlığı Kontrolü',
          detail: bytes.length + ' bayt alındı. Mod A için tam 4 bayt, Mod B için 0xE2 ile başlayan en az 5 bayt gerekir.',
          ok: false
        }
      ],
      errorCode: 'UNKNOWN_FORMAT',
      error: 'Desteklenmeyen RFID ID formatı (' + bytes.length + ' bayt).'
    };
  }

  return {
    TURKISH_CITIES: TURKISH_CITIES,
    MODE_B_HEADER: MODE_B_HEADER,
    MODE_B_MAX_BYTES: MODE_B_MAX_BYTES,
    parseHexBytes: parseHexBytes,
    formatHexBytes: formatHexBytes,
    getCityByPlate: getCityByPlate,
    encodePlateUid: encodePlateUid,
    encodeEmptyUid: encodeEmptyUid,
    encodeCityName: encodeCityName,
    decodeRfidId: decodeRfidId,
    padPlate: padPlate,
    toHex: toHex
  };
});
