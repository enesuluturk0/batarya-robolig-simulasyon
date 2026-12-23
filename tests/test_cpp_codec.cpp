#include <cassert>
#include <cstring>
#include <iostream>
#include "../arduino/rfid_codec.h"

int main() {
  using namespace RfidCodec;

  // 1. Deterministic cross-language Mode A vectors (must match JS & Python byte-for-byte)
  {
    struct VecA { uint8_t plate; uint8_t salt; const char* hex; const char* city; };
    const VecA vectors[] = {
      { 34, 0x4E, "4E-36-7B-C6", "\xC4\xB0stanbul" },
      {  6, 0xA1, "A1-FD-B0-29", "Ankara" },
      { 81, 0xFF, "FF-F4-D7-19", "D\xC3\xBCzce" }
    };

    for (const auto& v : vectors) {
      uint8_t uid[4];
      assert(encodePlateUid(v.plate, v.salt, uid));
      char hex[20];
      formatHexBytes(uid, 4, hex, sizeof(hex), '-');
      assert(strcmp(hex, v.hex) == 0);

      DecodeResult dec = decodeHexString(v.hex);
      assert(dec.ok);
      assert(dec.mode == 'A');
      assert(dec.plate == v.plate);
      assert(strcmp(dec.city, v.city) == 0);
    }
  }

  // 2. Deterministic cross-language Mode B vectors (must match JS & Python byte-for-byte)
  {
    struct VecB { const char* city; uint8_t salt; const char* hex; };
    const VecB vectors[] = {
      { "\xC4\xB0stanbul", 0x2A, "E2-2A-1F-40-25-D5-C3-A9-B7-88-8E-60-29" },
      { "\xC5\x9E""anl\xC4\xB1urfa", 0x77, "E2-77-40-14-7C-92-6A-79-E2-86-3D-2B-0C-1A-21" },
      { "Tokyo", 0x05, "E2-05-3C-0B-1F-EA-EB-CC-D3" }
    };

    for (const auto& v : vectors) {
      uint8_t packet[MAX_PACKET_BYTES];
      size_t len = 0;
      assert(encodeCityName(v.city, v.salt, packet, sizeof(packet), len));
      char hex[120];
      formatHexBytes(packet, len, hex, sizeof(hex), '-');
      assert(strcmp(hex, v.hex) == 0);

      DecodeResult dec = decodeHexString(v.hex);
      assert(dec.ok);
      assert(dec.mode == 'B');
      assert(strcmp(dec.city, v.city) == 0);

      // Every single byte tamper must fail
      for (size_t i = 0; i < len; ++i) {
        uint8_t bad[MAX_PACKET_BYTES];
        memcpy(bad, packet, len);
        bad[i] ^= 0x01;
        DecodeResult badDec = decodeBytes(bad, len);
        assert(!badDec.ok);
      }
    }
  }

  // 3. All 81 Turkish cities roundtrip across salts
  {
    const uint8_t salts[] = { 0x00, 0x19, 0x4E, 0xA1, 0xFF };
    for (uint8_t plate = 1; plate <= 81; ++plate) {
      for (uint8_t salt : salts) {
        uint8_t uid[4];
        assert(encodePlateUid(plate, salt, uid));
        DecodeResult dec = decodeBytes(uid, 4);
        assert(dec.ok);
        assert(dec.plate == plate);
        assert(strcmp(dec.city, getCityByPlate(plate)) == 0);
      }
    }
  }

  // 4. Invalid inputs
  assert(!decodeHexString("DE-AD-BE-EF").ok);
  assert(!decodeHexString("00-00-00-00").ok);
  assert(!decodeHexString("").ok);
  assert(!decodeHexString("ZZ-11-22-33").ok);

  // 5. LCD ASCII transliteration
  {
    char out[32];
    toLcdAscii("\xC5\x9E""anl\xC4\xB1urfa", out, sizeof(out));
    assert(strcmp(out, "SANLIURFA") == 0);
    toLcdAscii("Eski\xC5\x9F""ehir", out, sizeof(out));
    assert(strcmp(out, "ESKISEHIR") == 0);
    toLcdAscii("\xC4\xB0stanbul", out, sizeof(out));
    assert(strcmp(out, "ISTANBUL") == 0);
    toLcdAscii("\xC3\x87""anakkale", out, sizeof(out));
    assert(strcmp(out, "CANAKKALE") == 0);
    toLcdAscii("A\xC4\x9Fr\xC4\xB1", out, sizeof(out));
    assert(strcmp(out, "AGRI") == 0);
    toLcdAscii("D\xC3\xBCzce", out, sizeof(out));
    assert(strcmp(out, "DUZCE") == 0);
  }

  std::cout << "PASS: C++/Arduino RFID codec testleri JS vektorleriyle birebir eslesti.\n";
  return 0;
}
