#!/usr/bin/env python3
"""
Sanal RFID Okuyucu ve Gizli Şehir Çözücü (Python 3 - Sıfır Bağımlılık)

Mod A: 4-Byte UID içinde gizli Türkiye plaka kodu (01-81)
Mod B: 0xE2 başlıklı genişletilmiş blok içinde XOR şifreli UTF-8 tam şehir adı

Kullanım:
  python rfid_sehir_simulator.py         # İnteraktif simülatör
  python rfid_sehir_simulator.py --test  # Otomatik doğrulama testi
"""

import random
import re
import sys

TURKISH_CITIES = [
    "",
    "Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Amasya", "Ankara",
    "Antalya", "Artvin", "Aydın", "Balıkesir", "Bilecik", "Bingöl",
    "Bitlis", "Bolu", "Burdur", "Bursa", "Çanakkale", "Çankırı",
    "Çorum", "Denizli", "Diyarbakır", "Edirne", "Elazığ", "Erzincan",
    "Erzurum", "Eskişehir", "Gaziantep", "Giresun", "Gümüşhane", "Hakkari",
    "Hatay", "Isparta", "Mersin", "İstanbul", "İzmir", "Kars",
    "Kastamonu", "Kayseri", "Kırklareli", "Kırşehir", "Kocaeli", "Konya",
    "Kütahya", "Malatya", "Manisa", "Kahramanmaraş", "Mardin", "Muğla",
    "Muş", "Nevşehir", "Niğde", "Ordu", "Rize", "Sakarya",
    "Samsun", "Siirt", "Sinop", "Sivas", "Tekirdağ", "Tokat",
    "Trabzon", "Tunceli", "Şanlıurfa", "Uşak", "Van", "Yozgat",
    "Zonguldak", "Aksaray", "Bayburt", "Karaman", "Kırıkkale", "Batman",
    "Şırnak", "Bartın", "Ardahan", "Iğdır", "Yalova", "Karabük",
    "Kilis", "Osmaniye", "Düzce",
]

MODE_B_HEADER = 0xE2
MODE_A_XOR_KEY = 0x5A
MODE_A_INT_OFFSET = 0xA3
MODE_A_CHK_KEY = 0xC5
MODE_B_LEN_KEY = 0x3C
MODE_B_KEY_OFFSET = 0x5A
MODE_B_CHK_INIT = 0xA5
MODE_B_MAX_BYTES = 32


def format_hex(data, sep="-"):
    return sep.join(f"{b & 0xFF:02X}" for b in data)


def parse_hex_bytes(text):
    if not isinstance(text, str):
        raise ValueError("Giriş metin olmalıdır.")
    s = text.strip()
    if not s:
        raise ValueError("Boş ID girilemez.")

    if re.search(r"[\s\-:,]+", s):
        parts = [p for p in re.split(r"[\s\-:,]+", s) if p]
        out = []
        for p in parts:
            tok = re.sub(r"^0[xX]", "", p)
            if not re.fullmatch(r"[0-9a-fA-F]{1,2}", tok):
                raise ValueError(f"Geçersiz hex bayt: {p!r}")
            out.append(int(tok, 16) & 0xFF)
        return out

    compact = re.sub(r"^0[xX]", "", s)
    if not re.fullmatch(r"[0-9a-fA-F]+", compact):
        raise ValueError("ID yalnızca 0-9 ve A-F karakterlerini içermelidir.")
    if len(compact) % 2 != 0:
        raise ValueError("Hex uzunluğu çift olmalıdır.")
    return [int(compact[i:i + 2], 16) & 0xFF for i in range(0, len(compact), 2)]


def compute_mode_b_checksum(data):
    chk = MODE_B_CHK_INIT
    for b in data:
        chk = (((chk ^ (b & 0xFF)) * 33) + 7) & 0xFF
    return chk


def encode_plate_uid(plate, salt=None):
    if not isinstance(plate, int) or not (1 <= plate <= 81):
        raise ValueError("Plaka kodu 01 ile 81 arasında olmalıdır.")
    s = random.randint(0, 255) if salt is None else (salt & 0xFF)
    b0 = s
    b1 = (plate ^ s ^ MODE_A_XOR_KEY) & 0xFF
    b2 = (plate * 7 + s * 3 + MODE_A_INT_OFFSET) & 0xFF
    b3 = (b0 ^ b1 ^ b2 ^ MODE_A_CHK_KEY) & 0xFF
    raw = [b0, b1, b2, b3]
    return {
        "mode": "A",
        "hex": format_hex(raw),
        "bytes": raw,
        "plate": plate,
        "city": TURKISH_CITIES[plate],
        "salt": s,
    }


def encode_city_name(city_name, salt=None):
    clean = (city_name or "").strip()
    if not clean:
        raise ValueError("Şehir adı boş olamaz.")
    if any(ord(ch) < 0x20 or ord(ch) == 0x7F for ch in clean):
        raise ValueError("Yazdırılamayan kontrol karakteri kullanılamaz.")
    utf8 = list(clean.encode("utf-8"))
    if not (1 <= len(utf8) <= MODE_B_MAX_BYTES):
        raise ValueError(f"Şehir adı en fazla {MODE_B_MAX_BYTES} UTF-8 bayt olabilir.")
    s = random.randint(0, 255) if salt is None else (salt & 0xFF)
    len_enc = (len(utf8) ^ s ^ MODE_B_LEN_KEY) & 0xFF
    body = [MODE_B_HEADER, s, len_enc]
    for i, b in enumerate(utf8):
        k = (s + i * 17 + MODE_B_KEY_OFFSET) & 0xFF
        body.append((b ^ k) & 0xFF)
    body.append(compute_mode_b_checksum(body))
    return {
        "mode": "B",
        "hex": format_hex(body),
        "bytes": body,
        "city": clean,
        "salt": s,
        "byte_length": len(utf8),
    }


def decode_rfid_id(hex_input):
    try:
        raw = parse_hex_bytes(hex_input)
    except ValueError as exc:
        return {"ok": False, "error_code": "INVALID_HEX", "error": str(exc)}

    n = len(raw)
    if n == 4:
        b0, b1, b2, b3 = raw
        if ((b0 ^ b1 ^ b2 ^ MODE_A_CHK_KEY) & 0xFF) != b3:
            return {"ok": False, "mode": "A", "error_code": "CHECKSUM_MISMATCH", "error": "Mod A checksum hatası!"}
        plate = (b1 ^ b0 ^ MODE_A_XOR_KEY) & 0xFF
        if not (1 <= plate <= 81):
            return {"ok": False, "mode": "A", "error_code": "INVALID_PLATE", "error": f"Geçersiz plaka: {plate}"}
        if ((plate * 7 + b0 * 3 + MODE_A_INT_OFFSET) & 0xFF) != b2:
            return {"ok": False, "mode": "A", "error_code": "INTEGRITY_MISMATCH", "error": "Bütünlük baytı uyuşmuyor!"}
        return {
            "ok": True,
            "mode": "A",
            "hex": format_hex(raw),
            "plate": plate,
            "city": TURKISH_CITIES[plate],
            "salt": b0,
        }

    if n >= 5 and raw[0] == MODE_B_HEADER:
        salt = raw[1]
        len_enc = raw[2]
        if compute_mode_b_checksum(raw[:-1]) != raw[-1]:
            return {"ok": False, "mode": "B", "error_code": "CHECKSUM_MISMATCH", "error": "Mod B checksum hatası!"}
        payload_len = (len_enc ^ salt ^ MODE_B_LEN_KEY) & 0xFF
        if not (1 <= payload_len <= MODE_B_MAX_BYTES) or n != payload_len + 4:
            return {"ok": False, "mode": "B", "error_code": "INVALID_LENGTH", "error": "Uzunluk uyuşmazlığı!"}
        plain = bytes((raw[3 + i] ^ ((salt + i * 17 + MODE_B_KEY_OFFSET) & 0xFF)) for i in range(payload_len))
        try:
            city = plain.decode("utf-8", errors="strict")
        except UnicodeDecodeError:
            return {"ok": False, "mode": "B", "error_code": "INVALID_UTF8", "error": "Geçersiz UTF-8 bayt dizisi!"}
        if any(ord(ch) < 0x20 or ord(ch) == 0x7F for ch in city):
            return {"ok": False, "mode": "B", "error_code": "NON_PRINTABLE", "error": "Yazdırılamayan karakter tespit edildi!"}
        return {
            "ok": True,
            "mode": "B",
            "hex": format_hex(raw),
            "city": city,
            "salt": salt,
            "byte_length": payload_len,
        }

    return {"ok": False, "error_code": "UNKNOWN_FORMAT", "error": f"Tanımsız RFID formatı ({n} bayt)."}


def run_self_test():
    # Mode A: all 81 Turkish provinces across multiple salts
    for plate in range(1, 82):
        for salt in (0x00, 0x4E, 0xA1, 0xFF):
            enc = encode_plate_uid(plate, salt)
            dec = decode_rfid_id(enc["hex"])
            assert dec["ok"] and dec["mode"] == "A"
            assert dec["plate"] == plate
            assert dec["city"] == TURKISH_CITIES[plate]

    # Mode B: UTF-8 Turkish & international city names
    for city, salt in [("İstanbul", 0x2A), ("Şanlıurfa", 0x77), ("Eskişehir", 0x31), ("Tokyo", 0x05)]:
        enc = encode_city_name(city, salt)
        dec = decode_rfid_id(enc["hex"])
        assert dec["ok"] and dec["mode"] == "B" and dec["city"] == city
        # Tamper detection on every byte
        for i in range(len(enc["bytes"])):
            bad = list(enc["bytes"])
            bad[i] ^= 0x01
            assert not decode_rfid_id(format_hex(bad))["ok"]

    # Deterministic check
    assert encode_plate_uid(34, 0x4E)["hex"] == "4E-36-7B-C6"
    assert encode_city_name("İstanbul", 0x2A)["hex"] == "E2-2A-1F-40-25-D5-C3-A9-B7-88-8E-60-29"
    assert encode_city_name("Şanlıurfa", 0x77)["hex"] == "E2-77-40-14-7C-92-6A-79-E2-86-3D-2B-0C-1A-21"
    assert encode_city_name("Tokyo", 0x05)["hex"] == "E2-05-3C-0B-1F-EA-EB-CC-D3"
    assert not decode_rfid_id("DE-AD-BE-EF")["ok"]
    print("OK: Tüm Python RFID testleri başarıyla geçti (81 il + Mod B UTF-8 + tamper koruması).")


def run_interactive():
    cards = [
        encode_plate_uid(34, 0x4E)["hex"],
        encode_plate_uid(6, 0xA1)["hex"],
        encode_city_name("Eskişehir", 0x31)["hex"],
        encode_city_name("Şanlıurfa", 0x77)["hex"],
        "DE-AD-BE-EF",
    ]
    print("=== Sanal RFID Okuyucu · Gizli Şehir Çözücü ===")
    print("Hazır sanal kartlar:")
    for idx, hx in enumerate(cards, 1):
        print(f"  [{idx}] {hx}")
    print("\nKomutlar:")
    print("  1-5              -> Hazır kartı okut")
    print("  <HEX ID>         -> Manuel hex ID okut (örn: 4E-36-7B-C6)")
    print("  encode a <plaka> -> Mod A kart üret (01-81)")
    print("  encode b <şehir> -> Mod B kart üret (UTF-8)")
    print("  q                -> Çıkış\n")

    while True:
        try:
            cmd = input("RFID> ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nÇıkılıyor...")
            break
        if not cmd:
            continue
        if cmd.lower() == "q":
            break
        if cmd.isdigit() and 1 <= int(cmd) <= len(cards):
            hx = cards[int(cmd) - 1]
            res = decode_rfid_id(hx)
        elif cmd.lower().startswith("encode a "):
            try:
                plate = int(cmd[9:].strip())
                enc = encode_plate_uid(plate)
                print(f"  [ÜRETİLDİ Mod A] {plate:02d} - {enc['city']} -> {enc['hex']}")
            except ValueError as exc:
                print(f"  [HATA] {exc}")
            continue
        elif cmd.lower().startswith("encode b "):
            try:
                enc = encode_city_name(cmd[9:].strip())
                print(f"  [ÜRETİLDİ Mod B] {enc['city']} -> {enc['hex']}")
            except ValueError as exc:
                print(f"  [HATA] {exc}")
            continue
        else:
            res = decode_rfid_id(cmd)

        if res["ok"]:
            if res["mode"] == "A":
                print(f"  [OK · Mod A] {res['plate']:02d} - {res['city']} (Salt: 0x{res['salt']:02X})")
            else:
                print(f"  [OK · Mod B] {res['city']} ({res['byte_length']}B UTF-8, Salt: 0x{res['salt']:02X})")
        else:
            print(f"  [REDDEDİLDİ] {res['error_code']}: {res['error']}")


if __name__ == "__main__":
    if "--test" in sys.argv:
        run_self_test()
    else:
        run_interactive()
