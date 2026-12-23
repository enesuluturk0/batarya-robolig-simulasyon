'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Codec = require('../rfid-codec.js');

const EXPECTED_VECTORS = {
  modeA: [
    { plate: 34, salt: 0x4E, hex: '4E-36-7B-C6', city: 'İstanbul' },
    { plate: 6, salt: 0xA1, hex: 'A1-FD-B0-29', city: 'Ankara' },
    { plate: 81, salt: 0xFF, hex: 'FF-F4-D7-19', city: 'Düzce' }
  ],
  modeB: [
    { city: 'İstanbul', salt: 0x2A, hex: 'E2-2A-1F-40-25-D5-C3-A9-B7-88-8E-60-29' },
    { city: 'Şanlıurfa', salt: 0x77, hex: 'E2-77-40-14-7C-92-6A-79-E2-86-3D-2B-0C-1A-21' },
    { city: 'Tokyo', salt: 0x05, hex: 'E2-05-3C-0B-1F-EA-EB-CC-D3' }
  ]
};

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
}

// 1. Turkish city table sanity
check('81 il tablosu tam ve benzersiz', () => {
  assert.strictEqual(Codec.TURKISH_CITIES.length, 82);
  const names = Codec.TURKISH_CITIES.slice(1);
  assert.strictEqual(new Set(names).size, 81);
  assert.strictEqual(Codec.getCityByPlate(1), 'Adana');
  assert.strictEqual(Codec.getCityByPlate(6), 'Ankara');
  assert.strictEqual(Codec.getCityByPlate(34), 'İstanbul');
  assert.strictEqual(Codec.getCityByPlate(35), 'İzmir');
  assert.strictEqual(Codec.getCityByPlate(81), 'Düzce');
  assert.strictEqual(Codec.getCityByPlate(0), null);
  assert.strictEqual(Codec.getCityByPlate(82), null);
});

// 2. Deterministic cross-language vectors
check('Deterministik Mod A vektörleri', () => {
  for (const v of EXPECTED_VECTORS.modeA) {
    const enc = Codec.encodePlateUid(v.plate, v.salt);
    assert.strictEqual(enc.ok, true);
    assert.strictEqual(enc.hex, v.hex);
    const dec = Codec.decodeRfidId(v.hex);
    assert.strictEqual(dec.ok, true);
    assert.strictEqual(dec.mode, 'A');
    assert.strictEqual(dec.plate, v.plate);
    assert.strictEqual(dec.city, v.city);
  }
});

check('Deterministik Mod B vektörleri', () => {
  for (const v of EXPECTED_VECTORS.modeB) {
    const enc = Codec.encodeCityName(v.city, v.salt);
    assert.strictEqual(enc.ok, true);
    assert.strictEqual(enc.hex, v.hex);
    const dec = Codec.decodeRfidId(v.hex);
    assert.strictEqual(dec.ok, true);
    assert.strictEqual(dec.mode, 'B');
    assert.strictEqual(dec.city, v.city);
  }
});

// 3. Roundtrip all 81 Turkish provinces across multiple salts
check('Mod A: 81 il x 5 farklı salt roundtrip', () => {
  const salts = [0x00, 0x19, 0x4E, 0xA1, 0xFF];
  for (let plate = 1; plate <= 81; plate += 1) {
    for (const salt of salts) {
      const enc = Codec.encodePlateUid(plate, salt);
      assert.strictEqual(enc.ok, true);
      assert.strictEqual(enc.bytes.length, 4);
      const dec = Codec.decodeRfidId(enc.hex);
      assert.strictEqual(dec.ok, true);
      assert.strictEqual(dec.plate, plate);
      assert.strictEqual(dec.city, Codec.TURKISH_CITIES[plate]);
    }
  }
});

// 4. Mode B UTF-8 roundtrips
check('Mod B: Türkçe ve uluslararası UTF-8 şehir roundtrip', () => {
  const samples = ['Eskişehir', 'Şanlıurfa', 'Çanakkale', 'Ağrı', 'Gümüşhane', 'Kahramanmaraş', 'Düzce', 'Tokyo', 'München', 'Zürich'];
  for (let i = 0; i < samples.length; i += 1) {
    const city = samples[i];
    const salt = (i * 29 + 7) & 0xFF;
    const enc = Codec.encodeCityName(city, salt);
    assert.strictEqual(enc.ok, true);
    const dec = Codec.decodeRfidId(enc.hex);
    assert.strictEqual(dec.ok, true);
    assert.strictEqual(dec.mode, 'B');
    assert.strictEqual(dec.city, city);
  }
});

// 5. Separator flexibility
check('Ayırıcı ve büyük/küçük harf esnekliği', () => {
  const base = '4E-36-7B-C6';
  const variants = [
    base,
    '4e:36:7b:c6',
    '4e 36 7b c6',
    '0x4e 0x36 0x7b 0xc6',
    '4e367bc6',
    '0x4E367BC6'
  ];
  for (const input of variants) {
    const dec = Codec.decodeRfidId(input);
    assert.strictEqual(dec.ok, true, `Failed on variant: ${input}`);
    assert.strictEqual(dec.city, 'İstanbul');
  }
});

// 6. Tamper detection on EVERY byte position for Mode A and Mode B
check('Mod A: Her bayt pozisyonunda bozulma tespiti', () => {
  const enc = Codec.encodePlateUid(34, 0x4E);
  for (let i = 0; i < enc.bytes.length; i += 1) {
    const bad = enc.bytes.slice();
    bad[i] = (bad[i] ^ 0x01) & 0xFF;
    const dec = Codec.decodeRfidId(Codec.formatHexBytes(bad, '-'));
    assert.strictEqual(dec.ok, false, `Mode A tamper missed at byte ${i}`);
  }
});

check('Mod B: Her bayt pozisyonunda bozulma tespiti', () => {
  const enc = Codec.encodeCityName('Şanlıurfa', 0x77);
  for (let i = 0; i < enc.bytes.length; i += 1) {
    const bad = enc.bytes.slice();
    bad[i] = (bad[i] ^ 0x01) & 0xFF;
    const dec = Codec.decodeRfidId(Codec.formatHexBytes(bad, '-'));
    assert.strictEqual(dec.ok, false, `Mode B tamper missed at byte ${i}`);
  }
});

// 7. Invalid inputs
check('Geçersiz giriş ve sınır reddi', () => {
  assert.strictEqual(Codec.decodeRfidId('DE-AD-BE-EF').ok, false);
  assert.strictEqual(Codec.decodeRfidId('00-00-00-00').ok, false);
  assert.strictEqual(Codec.decodeRfidId('').ok, false);
  assert.strictEqual(Codec.decodeRfidId('123').ok, false);
  assert.strictEqual(Codec.decodeRfidId('ZZ-11-22-33').ok, false);
  assert.strictEqual(Codec.decodeRfidId('AA-BB').ok, false);
  assert.strictEqual(Codec.encodePlateUid(0, 10).ok, false);
  assert.strictEqual(Codec.encodePlateUid(82, 10).ok, false);
  assert.strictEqual(Codec.encodeCityName('', 10).ok, false);
  // 17 Turkish 'Ş' characters = 34 UTF-8 bytes (> 32 byte limit)
  assert.strictEqual(Codec.encodeCityName('Ş'.repeat(17), 10).ok, false);
});

check('Boş RFID çipi kodlama ve EMPTY_CHIP algılama', () => {
  for (const salt of [0x00, 0x2F, 0x7A, 0xFF]) {
    const emptyEnc = Codec.encodeEmptyUid(salt);
    assert.strictEqual(emptyEnc.ok, true);
    assert.strictEqual(emptyEnc.isEmptyChip, true);
    assert.strictEqual(emptyEnc.bytes.length, 4);
    const dec = Codec.decodeRfidId(emptyEnc.hex);
    assert.strictEqual(dec.ok, false);
    assert.strictEqual(dec.isEmptyChip, true);
    assert.strictEqual(dec.errorCode, 'EMPTY_CHIP');
  }
  const zeroDec = Codec.decodeRfidId('00-00-00-00');
  assert.strictEqual(zeroDec.ok, false);
  assert.strictEqual(zeroDec.isEmptyChip, true);
  assert.strictEqual(zeroDec.errorCode, 'EMPTY_CHIP');
  const ffDec = Codec.decodeRfidId('FF-FF-FF-FF');
  assert.strictEqual(ffDec.ok, false);
  assert.strictEqual(ffDec.isEmptyChip, true);
});

// 8. Static DOM integrity check (every getElementById / el('...') in app.js and robot-3d.js exists in index.html)
check('HTML / JS DOM ID bütünlük kontrolü (app.js + robot-3d.js)', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const appJs = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const robotJs = fs.readFileSync(path.join(__dirname, '..', 'robot-3d.js'), 'utf8');

  const htmlIds = new Set();
  for (const m of html.matchAll(/id="([^"]+)"/g)) {
    htmlIds.add(m[1]);
  }

  for (const [label, source] of [['app.js', appJs], ['robot-3d.js', robotJs]]) {
    const jsIds = new Set();
    for (const m of source.matchAll(/\b(?:el|getElementById)\('([^']+)'\)/g)) {
      jsIds.add(m[1]);
    }
    // Exclude dynamic prefix 'lcd-line-' and 'tab-' concatenated with variables
    for (const id of jsIds) {
      if (id.endsWith('-')) continue;
      assert.strictEqual(htmlIds.has(id), true, `Missing DOM id in index.html (from ${label}): ${id}`);
    }
  }
  // Verify vendor/three.min.js is bundled locally for offline file:// use
  const threePath = path.join(__dirname, '..', 'vendor', 'three.min.js');
  assert.strictEqual(fs.existsSync(threePath), true, 'Missing local vendor/three.min.js');
  assert.strictEqual(fs.statSync(threePath).size > 400000, true, 'vendor/three.min.js seems incomplete');
  // Verify lcd-line-0..3 exist
  for (let i = 0; i < 4; i += 1) {
    assert.strictEqual(htmlIds.has(`lcd-line-${i}`), true, `Missing lcd-line-${i}`);
  }
});

console.log(`PASS: ${passed} test grubu başarıyla geçti.`);
