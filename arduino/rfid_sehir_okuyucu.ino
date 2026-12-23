/*
 * Sanal RFID Okuyucu - Gizli Sehir Cozucu (Arduino / Wokwi)
 *
 * Varsayilan olarak VIRTUAL_SIMULATION_MODE = 1 ile calisir:
 * - Fiziksel MFRC522 gerekmez; Serial Monitor uzerinden hex ID gonderebilirsiniz.
 * - Komutlar:
 *     4E-36-7B-C6        -> Mod A UID cozer (34 - Istanbul)
 *     E2-2A-...          -> Mod B UTF-8 blok cozer
 *     ENCODE A 35        -> Izmir icin Mod A 4-byte UID uretir
 *     ENCODE B Van       -> Van icin Mod B blok uretir
 *
 * Gercek donanim kullanmak icin USE_MFRC522 tanimini acip SPI pinlerini baglayabilirsiniz.
 */

#define VIRTUAL_SIMULATION_MODE 1
// #define USE_MFRC522

#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include "rfid_codec.h"

#ifdef USE_MFRC522
  #include <SPI.h>
  #include <MFRC522.h>
  #define SS_PIN  10
  #define RST_PIN 9
  MFRC522 mfrc522(SS_PIN, RST_PIN);
#endif

static const uint8_t PIN_LED_GREEN = 6;
static const uint8_t PIN_LED_RED   = 7;
static const uint8_t PIN_BUZZER    = 8;

LiquidCrystal_I2C lcd(0x27, 16, 2);

void showLcd(const char* line1, const char* line2) {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(line1);
  lcd.setCursor(0, 1);
  lcd.print(line2);
}

void signalSuccess() {
  digitalWrite(PIN_LED_GREEN, HIGH);
  digitalWrite(PIN_LED_RED, LOW);
  tone(PIN_BUZZER, 1320, 90);
  delay(100);
  tone(PIN_BUZZER, 1760, 130);
  delay(600);
  digitalWrite(PIN_LED_GREEN, LOW);
}

void signalError() {
  digitalWrite(PIN_LED_GREEN, LOW);
  digitalWrite(PIN_LED_RED, HIGH);
  tone(PIN_BUZZER, 220, 140);
  delay(160);
  tone(PIN_BUZZER, 165, 220);
  delay(600);
  digitalWrite(PIN_LED_RED, LOW);
}

void handleRfidHex(const String& hexInput) {
  Serial.print(F("[RF] Okunan ID: "));
  Serial.println(hexInput);

  RfidCodec::DecodeResult res = RfidCodec::decodeHexString(hexInput.c_str());

  if (res.ok) {
    char lcdCity[17];
    char line1[17];
    char line2[17];
    RfidCodec::toLcdAscii(res.city, lcdCity, sizeof(lcdCity));

    if (res.mode == 'A') {
      snprintf(line1, sizeof(line1), "MOD A PLAKA:%02u", res.plate);
      snprintf(line2, sizeof(line2), "%s", lcdCity);
      Serial.print(F("[OK] Mod A -> "));
      if (res.plate < 10) Serial.print('0');
      Serial.print(res.plate);
      Serial.print(F(" - "));
      Serial.println(res.city);
    } else {
      snprintf(line1, sizeof(line1), "MOD B (%uB OK)", res.payloadLen);
      snprintf(line2, sizeof(line2), "%s", lcdCity);
      Serial.print(F("[OK] Mod B -> "));
      Serial.println(res.city);
    }

    showLcd(line1, line2);
    signalSuccess();
  } else {
    char line2[17];
    snprintf(line2, sizeof(line2), "%.16s", res.errorCode ? res.errorCode : "HATA");
    Serial.print(F("[HATA] "));
    Serial.print(res.errorCode ? res.errorCode : "ERR");
    Serial.print(F(" - "));
    Serial.println(res.errorMsg ? res.errorMsg : "Gecersiz kart");

    showLcd("GECERSIZ KART!", line2);
    signalError();
  }
}

void handleEncodeCommand(const String& cmd) {
  if (cmd.startsWith("ENCODE A ") || cmd.startsWith("encode a ")) {
    int plate = cmd.substring(9).toInt();
    uint8_t salt = static_cast<uint8_t>(millis() & 0xFF);
    uint8_t uid[4];
    if (RfidCodec::encodePlateUid(static_cast<uint8_t>(plate), salt, uid)) {
      char hex[20];
      RfidCodec::formatHexBytes(uid, 4, hex, sizeof(hex), '-');
      Serial.print(F("[URETILDI Mod A] "));
      Serial.print(RfidCodec::getCityByPlate(static_cast<uint8_t>(plate)));
      Serial.print(F(" -> "));
      Serial.println(hex);
    } else {
      Serial.println(F("[HATA] Plaka 1 ile 81 arasinda olmalidir."));
    }
    return;
  }

  if (cmd.startsWith("ENCODE B ") || cmd.startsWith("encode b ")) {
    String city = cmd.substring(9);
    city.trim();
    uint8_t salt = static_cast<uint8_t>(millis() & 0xFF);
    uint8_t packet[RfidCodec::MAX_PACKET_BYTES];
    size_t len = 0;
    if (RfidCodec::encodeCityName(city.c_str(), salt, packet, sizeof(packet), len)) {
      char hex[120];
      RfidCodec::formatHexBytes(packet, len, hex, sizeof(hex), '-');
      Serial.print(F("[URETILDI Mod B] "));
      Serial.print(city);
      Serial.print(F(" -> "));
      Serial.println(hex);
    } else {
      Serial.println(F("[HATA] Sehir adi bos veya 32 UTF-8 bayttan uzun."));
    }
  }
}

void setup() {
  Serial.begin(9600);
  pinMode(PIN_LED_GREEN, OUTPUT);
  pinMode(PIN_LED_RED, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);

  lcd.init();
  lcd.backlight();
  showLcd("Sanal RFID Okuy.", "Kart Bekleniyor");

#ifdef USE_MFRC522
  SPI.begin();
  mfrc522.PCD_Init();
#endif

  Serial.println(F("=========================================="));
  Serial.println(F("Sanal RFID Okuyucu - Gizli Sehir Cozucu"));
  Serial.println(F("Ornek Mod A: 4E-36-7B-C6 (Istanbul)"));
  Serial.println(F("Ornek Uret : ENCODE A 35 | ENCODE B Van"));
  Serial.println(F("=========================================="));
}

void loop() {
#if VIRTUAL_SIMULATION_MODE
  if (Serial.available()) {
    String line = Serial.readStringUntil('\n');
    line.trim();
    if (line.length() == 0) return;

    if (line.startsWith("ENCODE ") || line.startsWith("encode ")) {
      handleEncodeCommand(line);
    } else {
      handleRfidHex(line);
    }
  }
#endif

#ifdef USE_MFRC522
  if (mfrc522.PICC_IsNewCardPresent() && mfrc522.PICC_ReadCardSerial()) {
    char uidHex[32];
    RfidCodec::formatHexBytes(mfrc522.uid.uidByte, mfrc522.uid.size, uidHex, sizeof(uidHex), '-');
    handleRfidHex(String(uidHex));
    mfrc522.PICC_HaltA();
  }
#endif
}
