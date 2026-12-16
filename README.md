# Mànmàn lái · 慢慢来

Mandarin-Lern-App für Sprechen und Hörverstehen (A1–A2). Pinyin mit Tonzeichen, Wiederholungsplanung mit FSRS, vier Kokoro-KI-Stimmen, Audiomodus, Sprechtraining, Tutor-Aufträge für ChatGPT.

Nachfolger der ChatGPT-Site (Version 27 vom 14.12.2026). Läuft als statische Seite auf GitHub Pages. Der Lernstand liegt im Browser und wird auf Wunsch über ein **privates** GitHub-Repository zwischen den Geräten abgeglichen.

- [Einrichtung und Bedienung](Dokumentation/Einrichtung.md)
- [Technik](Dokumentation/Technik.md)
- [Versionshistorie](Dokumentation/Versionshistorie.md) · [Ideen](Dokumentation/Ideen.md)

## Aufbau

| Ordner | Inhalt |
|---|---|
| `app/` | Quellcode (Vanilla JS, keine Abhängigkeiten). `node app/build.cjs` baut `app/dist/`. |
| `Tests/` | `node Tests/start.cjs` baut die App in einem temporären Ordner und führt alle Prüfungen aus (Node 22+). |
| `daten-vorlage/` | Inhalt für das private Daten-Repository: GitHub-Action, die mit Kokoro KI-Aufnahmen erzeugt. |
| `Werkzeuge/` | Bisheriger Weg: KI-Audio lokal unter Windows erzeugen. |
| `.github/workflows/pages.yml` | Bei jedem Push auf `main`: Tests, Build, Veröffentlichung auf GitHub Pages. |

Lizenzen: FSRS (ts-fsrs, MIT) und fflate (MIT) liegen in `app/`. Die Wörterbuch-Ergänzung stammt aus jieba (MIT) und pypinyin (MIT). Kokoro-Modell: Apache 2.0.
