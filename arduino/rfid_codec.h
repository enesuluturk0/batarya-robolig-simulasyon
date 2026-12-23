#ifndef RFID_CODEC_H
#define RFID_CODEC_H

#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include <stdio.h>

namespace RfidCodec {

static const uint8_t MODE_B_HEADER     = 0xE2;
static const uint8_t MODE_A_XOR_KEY    = 0x5A;
static const uint8_t MODE_A_INT_OFFSET = 0xA3;
static const uint8_t MODE_A_CHK_KEY    = 0xC5;
static const uint8_t MODE_B_LEN_KEY    = 0x3C;
static const uint8_t MODE_B_KEY_OFFSET = 0x5A;
static const uint8_t MODE_B_CHK_INIT   = 0xA5;
static const size_t  MODE_B_MAX_BYTES  = 32;
static const size_t  MAX_PACKET_BYTES  = 36;

// Index 0 = plate 01 (Adana), ..., index 80 = plate 81 (Düzce)
static const char* const TURKISH_CITIES[81] = {
  "Adana",
  "Ad\xC4\xB1yaman",
  "Afyonkarahisar",
  "A\xC4\x9Fr\xC4\xB1",
  "Amasya",
  "Ankara",
  "Antalya",
  "Artvin",
  "Ayd\xC4\xB1n",
  "Bal\xC4\xB1kesir",
  "Bilecik",
  "Bing\xC3\xB6l",
  "Bitlis",
  "Bolu",
  "Burdur",
  "Bursa",
  "\xC3\x87" "anakkale",
  "\xC3\x87" "ank\xC4\xB1r\xC4\xB1",
  "\xC3\x87orum",
  "Denizli",
  "Diyarbak\xC4\xB1r",
  "Edirne",
  "Elaz\xC4\xB1\xC4\x9F",
  "Erzincan",
  "Erzurum",
  "Eski\xC5\x9F" "ehir",
  "Gaziantep",
  "Giresun",
  "G\xC3\xBCm\xC3\xBC\xC5\x9Fhane",
  "Hakkari",
  "Hatay",
  "Isparta",
  "Mersin",
  "\xC4\xB0stanbul",
  "\xC4\xB0zmir",
  "Kars",
  "Kastamonu",
  "Kayseri",
  "K\xC4\xB1rklareli",
  "K\xC4\xB1r\xC5\x9F" "ehir",
  "Kocaeli",
  "Konya",
  "K\xC3\xBCtahya",
  "Malatya",
  "Manisa",
  "Kahramanmara\xC5\x9F",
  "Mardin",
  "Mu\xC4\x9Fla",
  "Mu\xC5\x9F",
  "Nev\xC5\x9F" "ehir",
  "Ni\xC4\x9F" "de",
  "Ordu",
  "Rize",
  "Sakarya",
  "Samsun",
  "Siirt",
  "Sinop",
  "Sivas",
  "Tekirda\xC4\x9F",
  "Tokat",
  "Trabzon",
  "Tunceli",
  "\xC5\x9E" "anl\xC4\xB1urfa",
  "U\xC5\x9F" "ak",
  "Van",
  "Yozgat",
  "Zonguldak",
  "Aksaray",
  "Bayburt",
  "Karaman",
  "K\xC4\xB1r\xC4\xB1kkale",
  "Batman",
  "\xC5\x9E\xC4\xB1rnak",
  "Bart\xC4\xB1n",
  "Ardahan",
  "I\xC4\x9F" "d\xC4\xB1r",
  "Yalova",
  "Karab\xC3\xBCk",
  "Kilis",
  "Osmaniye",
  "D\xC3\xBCzce"
};

struct DecodeResult {
  bool ok;
  char mode; // 'A', 'B', or '?'
  uint8_t plate;
  uint8_t salt;
  uint8_t payloadLen;
  char city[MODE_B_MAX_BYTES + 1];
  const char* errorCode;
  const char* errorMsg;
};

inline uint8_t computeModeBChecksum(const uint8_t* bytes, size_t len) {
  uint8_t chk = MODE_B_CHK_INIT;
  for (size_t i = 0; i < len; ++i) {
    chk = static_cast<uint8_t>((((chk ^ bytes[i]) * 33u) + 7u) & 0xFFu);
  }
  return chk;
}

inline int hexDigitValue(char c) {
  if (c >= '0' && c <= '9') return c - '0';
  if (c >= 'a' && c <= 'f') return c - 'a' + 10;
  if (c >= 'A' && c <= 'F') return c - 'A' + 10;
  return -1;
}

inline bool isSeparator(char c) {
  return c == ' ' || c == '\t' || c == '\r' || c == '\n' || c == '-' || c == ':' || c == ',';
}

inline bool parseHexBytes(const char* input, uint8_t* out, size_t maxBytes, size_t& outLen) {
  outLen = 0;
  if (!input) return false;

  bool hasSep = false;
  const char* p = input;
  while (*p) {
    if (isSeparator(*p)) {
      hasSep = true;
      break;
    }
    ++p;
  }

  p = input;
  if (hasSep) {
    while (*p) {
      while (*p && isSeparator(*p)) ++p;
      if (!*p) break;

      if (p[0] == '0' && (p[1] == 'x' || p[1] == 'X')) p += 2;
      int hi = hexDigitValue(*p);
      if (hi < 0) return false;
      ++p;

      uint8_t val = static_cast<uint8_t>(hi);
      if (*p && !isSeparator(*p)) {
        int lo = hexDigitValue(*p);
        if (lo < 0) return false;
        val = static_cast<uint8_t>((hi << 4) | lo);
        ++p;
        if (*p && !isSeparator(*p)) return false;
      }

      if (outLen >= maxBytes) return false;
      out[outLen++] = val;
    }
    return outLen > 0;
  }

  // Compact hex string
  while (*p == ' ' || *p == '\t') ++p;
  if (p[0] == '0' && (p[1] == 'x' || p[1] == 'X')) p += 2;
  size_t charLen = strlen(p);
  if (charLen == 0 || (charLen % 2) != 0) return false;

  for (size_t i = 0; i < charLen; i += 2) {
    int hi = hexDigitValue(p[i]);
    int lo = hexDigitValue(p[i + 1]);
    if (hi < 0 || lo < 0 || outLen >= maxBytes) return false;
    out[outLen++] = static_cast<uint8_t>((hi << 4) | lo);
  }
  return outLen > 0;
}

inline void formatHexBytes(const uint8_t* bytes, size_t len, char* out, size_t outMax, char sep = '-') {
  if (!out || outMax == 0) return;
  size_t pos = 0;
  for (size_t i = 0; i < len; ++i) {
    if (i > 0 && pos + 1 < outMax) {
      out[pos++] = sep;
    }
    if (pos + 2 >= outMax) break;
    static const char HEX[] = "0123456789ABCDEF";
    out[pos++] = HEX[(bytes[i] >> 4) & 0x0F];
    out[pos++] = HEX[bytes[i] & 0x0F];
  }
  out[pos] = '\0';
}

inline const char* getCityByPlate(uint8_t plate) {
  if (plate < 1 || plate > 81) return nullptr;
  return TURKISH_CITIES[plate - 1];
}

inline bool encodePlateUid(uint8_t plate, uint8_t salt, uint8_t out[4]) {
  if (plate < 1 || plate > 81 || !out) return false;
  uint8_t b0 = salt;
  uint8_t b1 = static_cast<uint8_t>((plate ^ salt ^ MODE_A_XOR_KEY) & 0xFFu);
  uint8_t b2 = static_cast<uint8_t>((plate * 7u + salt * 3u + MODE_A_INT_OFFSET) & 0xFFu);
  uint8_t b3 = static_cast<uint8_t>((b0 ^ b1 ^ b2 ^ MODE_A_CHK_KEY) & 0xFFu);
  out[0] = b0;
  out[1] = b1;
  out[2] = b2;
  out[3] = b3;
  return true;
}

inline bool isPrintableUtf8(const uint8_t* bytes, size_t len) {
  if (len == 0) return false;
  size_t i = 0;
  while (i < len) {
    uint8_t b0 = bytes[i];
    if (b0 < 0x80) {
      if (b0 < 0x20 || b0 == 0x7F) return false;
      ++i;
    } else if ((b0 & 0xE0) == 0xC0) {
      if (i + 1 >= len) return false;
      uint8_t b1 = bytes[i + 1];
      if ((b1 & 0xC0) != 0x80) return false;
      uint32_t cp = ((uint32_t)(b0 & 0x1F) << 6) | (b1 & 0x3F);
      if (cp < 0x80) return false;
      i += 2;
    } else if ((b0 & 0xF0) == 0xE0) {
      if (i + 2 >= len) return false;
      uint8_t b1 = bytes[i + 1];
      uint8_t b2 = bytes[i + 2];
      if ((b1 & 0xC0) != 0x80 || (b2 & 0xC0) != 0x80) return false;
      uint32_t cp = ((uint32_t)(b0 & 0x0F) << 12) | ((uint32_t)(b1 & 0x3F) << 6) | (b2 & 0x3F);
      if (cp < 0x800 || (cp >= 0xD800 && cp <= 0xDFFF)) return false;
      i += 3;
    } else if ((b0 & 0xF8) == 0xF0) {
      if (i + 3 >= len) return false;
      uint8_t b1 = bytes[i + 1];
      uint8_t b2 = bytes[i + 2];
      uint8_t b3 = bytes[i + 3];
      if ((b1 & 0xC0) != 0x80 || (b2 & 0xC0) != 0x80 || (b3 & 0xC0) != 0x80) return false;
      uint32_t cp = ((uint32_t)(b0 & 0x07) << 18) | ((uint32_t)(b1 & 0x3F) << 12) | ((uint32_t)(b2 & 0x3F) << 6) | (b3 & 0x3F);
      if (cp < 0x10000 || cp > 0x10FFFF) return false;
      i += 4;
    } else {
      return false;
    }
  }
  return true;
}

inline bool encodeCityName(const char* cityUtf8, uint8_t salt, uint8_t* out, size_t maxOut, size_t& outLen) {
  outLen = 0;
  if (!cityUtf8 || !out) return false;
  size_t len = strlen(cityUtf8);
  if (len == 0 || len > MODE_B_MAX_BYTES || maxOut < len + 4) return false;

  const uint8_t* raw = reinterpret_cast<const uint8_t*>(cityUtf8);
  if (!isPrintableUtf8(raw, len)) return false;

  out[0] = MODE_B_HEADER;
  out[1] = salt;
  out[2] = static_cast<uint8_t>((len ^ salt ^ MODE_B_LEN_KEY) & 0xFFu);

  for (size_t i = 0; i < len; ++i) {
    uint8_t k = static_cast<uint8_t>((salt + i * 17u + MODE_B_KEY_OFFSET) & 0xFFu);
    out[3 + i] = static_cast<uint8_t>((raw[i] ^ k) & 0xFFu);
  }

  out[3 + len] = computeModeBChecksum(out, 3 + len);
  outLen = len + 4;
  return true;
}

inline DecodeResult decodeBytes(const uint8_t* bytes, size_t len) {
  DecodeResult res;
  res.ok = false;
  res.mode = '?';
  res.plate = 0;
  res.salt = 0;
  res.payloadLen = 0;
  res.city[0] = '\0';
  res.errorCode = "UNKNOWN_FORMAT";
  res.errorMsg = "Desteklenmeyen RFID ID formati";

  if (!bytes) return res;

  // Mode A: Exact 4-byte UID
  if (len == 4) {
    res.mode = 'A';
    uint8_t b0 = bytes[0];
    uint8_t b1 = bytes[1];
    uint8_t b2 = bytes[2];
    uint8_t b3 = bytes[3];
    res.salt = b0;

    uint8_t expectedB3 = static_cast<uint8_t>((b0 ^ b1 ^ b2 ^ MODE_A_CHK_KEY) & 0xFFu);
    if (expectedB3 != b3) {
      res.errorCode = "CHECKSUM_MISMATCH";
      res.errorMsg = "Mod A checksum hatasi";
      return res;
    }

    uint8_t plate = static_cast<uint8_t>((b1 ^ b0 ^ MODE_A_XOR_KEY) & 0xFFu);
    res.plate = plate;
    if (plate < 1 || plate > 81) {
      res.errorCode = "INVALID_PLATE";
      res.errorMsg = "Plaka kodu 01-81 araliginda degil";
      return res;
    }

    uint8_t expectedB2 = static_cast<uint8_t>((plate * 7u + b0 * 3u + MODE_A_INT_OFFSET) & 0xFFu);
    if (expectedB2 != b2) {
      res.errorCode = "INTEGRITY_MISMATCH";
      res.errorMsg = "Butunluk bayti uyusmuyor";
      return res;
    }

    const char* city = getCityByPlate(plate);
    strncpy(res.city, city, sizeof(res.city) - 1);
    res.city[sizeof(res.city) - 1] = '\0';
    res.payloadLen = 1;
    res.ok = true;
    res.errorCode = nullptr;
    res.errorMsg = nullptr;
    return res;
  }

  // Mode B: Extended UTF-8 City Block
  if (len >= 5 && bytes[0] == MODE_B_HEADER) {
    res.mode = 'B';
    uint8_t salt = bytes[1];
    uint8_t lenEnc = bytes[2];
    res.salt = salt;

    uint8_t expectedChk = computeModeBChecksum(bytes, len - 1);
    if (expectedChk != bytes[len - 1]) {
      res.errorCode = "CHECKSUM_MISMATCH";
      res.errorMsg = "Mod B checksum hatasi";
      return res;
    }

    uint8_t payloadLen = static_cast<uint8_t>((lenEnc ^ salt ^ MODE_B_LEN_KEY) & 0xFFu);
    if (payloadLen < 1 || payloadLen > MODE_B_MAX_BYTES || len != static_cast<size_t>(payloadLen) + 4) {
      res.errorCode = "INVALID_LENGTH";
      res.errorMsg = "Sifreli uzunluk paket boyutu ile uyusmuyor";
      return res;
    }

    uint8_t plain[MODE_B_MAX_BYTES + 1];
    for (size_t i = 0; i < payloadLen; ++i) {
      uint8_t k = static_cast<uint8_t>((salt + i * 17u + MODE_B_KEY_OFFSET) & 0xFFu);
      plain[i] = static_cast<uint8_t>((bytes[3 + i] ^ k) & 0xFFu);
    }

    if (!isPrintableUtf8(plain, payloadLen)) {
      res.errorCode = "INVALID_UTF8";
      res.errorMsg = "Gecersiz UTF-8 sehir adi";
      return res;
    }

    memcpy(res.city, plain, payloadLen);
    res.city[payloadLen] = '\0';
    res.payloadLen = payloadLen;
    res.ok = true;
    res.errorCode = nullptr;
    res.errorMsg = nullptr;
    return res;
  }

  return res;
}

inline DecodeResult decodeHexString(const char* hexStr) {
  uint8_t buf[MAX_PACKET_BYTES];
  size_t len = 0;
  if (!parseHexBytes(hexStr, buf, MAX_PACKET_BYTES, len)) {
    DecodeResult res;
    res.ok = false;
    res.mode = '?';
    res.plate = 0;
    res.salt = 0;
    res.payloadLen = 0;
    res.city[0] = '\0';
    res.errorCode = "INVALID_HEX";
    res.errorMsg = "Gecersiz hex ID formati";
    return res;
  }
  return decodeBytes(buf, len);
}

// Convert UTF-8 Turkish letters to clean uppercase ASCII for 16x2 HD44780 LCDs
inline void toLcdAscii(const char* utf8, char* out, size_t maxLen) {
  if (!utf8 || !out || maxLen == 0) return;
  size_t i = 0;
  size_t o = 0;
  while (utf8[i] && o + 1 < maxLen) {
    uint8_t b0 = static_cast<uint8_t>(utf8[i]);
    if (b0 < 0x80) {
      char c = static_cast<char>(b0);
      if (c >= 'a' && c <= 'z') c = static_cast<char>(c - ('a' - 'A'));
      out[o++] = c;
      ++i;
      continue;
    }

    uint8_t b1 = static_cast<uint8_t>(utf8[i + 1]);
    char mapped = '?';
    if (b0 == 0xC3) {
      if (b1 == 0x87 || b1 == 0xA7) mapped = 'C';      // Ç ç
      else if (b1 == 0x96 || b1 == 0xB6) mapped = 'O'; // Ö ö
      else if (b1 == 0x9C || b1 == 0xBC) mapped = 'U'; // Ü ü
      i += 2;
    } else if (b0 == 0xC4) {
      if (b1 == 0x9E || b1 == 0x9F) mapped = 'G';      // Ğ ğ
      else if (b1 == 0xB0 || b1 == 0xB1) mapped = 'I'; // İ ı
      i += 2;
    } else if (b0 == 0xC5) {
      if (b1 == 0x9E || b1 == 0x9F) mapped = 'S';      // Ş ş
      i += 2;
    } else if ((b0 & 0xE0) == 0xC0) {
      i += 2;
    } else if ((b0 & 0xF0) == 0xE0) {
      i += (utf8[i + 1] && utf8[i + 2]) ? 3 : 1;
    } else {
      i += 1;
    }
    out[o++] = mapped;
  }
  out[o] = '\0';
}

} // namespace RfidCodec

#endif // RFID_CODEC_H
