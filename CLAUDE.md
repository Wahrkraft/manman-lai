# Mànmàn lái · Projektanweisungen

Kommunikation auf Deutsch.

## Lernauftrag
Die App ist für A1 bis A2 und dient dem Sprechen und Hörverstehen auf Mandarin. Sichtbare chinesische Lerninhalte immer in Hanyu Pinyin mit Tonzeichen, ohne Hanzi und Tonzahlen. Interne Sprechtexte (Feld `a`, Hanzi) erhalten. Deutsch dient der Bedienung und Übersetzung. Die sechs Unterrichtsregeln des Tutors beibehalten. Tutor-Aufträge sind vorerst für ChatGPT formuliert. Schwerpunkte sind iPhone, iPad und Windows-PC.

## Entwicklung
- Quellcode in `app/`. Module werden von `app/build.cjs` in fester Reihenfolge zu einer `index.html` zusammengefügt; neue Module dort eintragen.
- Vor jedem Commit `node Tests/start.cjs` ausführen. Neue Funktionen mit Tests in `Tests/pruefung.mjs` absichern (nur fiktive Testdaten).
- Erhalten: lokale Speicherung (`localStorage` Schlüssel `pinyinTalk1`), Datenformat des Lernstands (JSON-Export muss importierbar bleiben), Zusammenführung (`merge`), Epochen-Logik bei Wiederherstellung, Import, Audio, Unterrichtsprofile, Wiederholungstermine.
- Abgleich: `app/github.js` spricht die GitHub-Contents-API an (Datei `lernstand.json` im privaten Daten-Repo, optimistische Sperre über den Blob-SHA). Keine Zugangsdaten, echten Lerndaten oder persönlichen Aufnahmen ins App-Repository.
- Veröffentlichung: Push auf `main` → GitHub Action testet, baut und veröffentlicht auf Pages. Änderungen über Pull Requests.
- Jochen hat am 16.12.2026 erlaubt: Claude darf seine eigenen Pull Requests in manman-lai selbst mergen (Squash), sobald die Tests grün sind. Danach prüfen, ob die Seite online ist.
- Nach jeder Veröffentlichung `Dokumentation/Versionshistorie.md` ergänzen (Datum, Änderung, Testumfang, offene Punkte) und erledigte Ideen in `Dokumentation/Ideen.md` kennzeichnen. Bei Bedienungsänderungen `Dokumentation/Einrichtung.md`, bei technischen `Dokumentation/Technik.md` aktualisieren.
