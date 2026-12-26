# Mànmàn lái · Versionshistorie

Bis Version 27 als ChatGPT-Site (Projekt-ID appgprj_6b1d755cad408191af3582150fd3e393), ab Version 28 auf GitHub.

Stand 26.12.2026, aktuelle App-Version 61. Bis Version 27 stammen die Versionsnummern aus Sites, die Kurzbeschreibungen sind aus den Änderungen und dem Entwicklungsverlauf zusammengefasst. Ab Version 28 ist jede Änderung als Commit im Repository nachvollziehbar.

## Version 61 · Markierung an jeder Stelle des Textes · 26.12.2026

- Wörter aus Wendungen und Sätzen der Lektion sind im ganzen Text unterstrichen, nicht mehr nur innerhalb der Wendung. Die Linie ist dafür feiner.
- Wörter mit angehängtem -le, -guo, -zhe oder -men werden ebenfalls erkannt (qùle enthält qù).
- Zeilen mit „ǹg“ oder lateinischen Wörtern ordnen gleich klingende Wörter jetzt stellengenau zu.
- node Tests/start.cjs bestanden, Tests ergänzt (fiktive Daten). Browserprüfung mit Chromium in iPhone-Breite (hell und dunkel) und PC-Breite.
- Offen: Gerätetest auf iPhone, iPad und Windows.

## Version 60 · Wörter der Lektion im Text markiert · 26.12.2026

- Beim Lesen eines Textes sind Wörter hellblau hinterlegt, die schon als eigene Karte in einer Lektion dieses Textes stehen. Kommt ein Wort nur in einer Wendung oder einem Satz der Lektion vor, ist es blau unterstrichen. Über dem Text steht eine kurze Erklärung.
- Gibt es zu einem Text mehrere Lektionen, zählen alle. Ohne Lektion bleibt der Text unmarkiert.
- Gleich klingende Wörter unterscheidet die App über den Sprechtext. Datenformat und Lernstand sind unverändert.
- node Tests/start.cjs bestanden, Test für Markierung, Wendungen und gleich klingende Wörter ergänzt (fiktive Daten). Browserprüfung mit Chromium in iPhone- und PC-Breite, hell und dunkel.
- Offen: Gerätetest auf iPhone, iPad und Windows.

## Version 59 · Dunkle Ansicht · 26.12.2026

- Neu unter „Einstellungen“ → „Anzeige“ → „Ansicht“: Hell, Dunkel oder Wie das Gerät. Voreinstellung bleibt Hell, die Auswahl gilt je Gerät.
- Die dunkle Ansicht umfasst alle Seiten, Übungen, Menüs und Diagramme. Das Startbild wird zur Nachtansicht mit Mond.
- Technik: Beim Bauen berechnet `farben.cjs` zu jeder Farbe der Stylesheets den dunklen Wert, Ausnahmen stehen in `dunkel.css`. Die hellen Farben sind unverändert, das Datenformat ebenfalls.
- Im Lernjahr steht jetzt „Kräftiger = mehr Karten“ statt „Dunkler“, weil dort in der dunklen Ansicht helle Felder mehr Karten bedeuten.
- node Tests/start.cjs bestanden, Test für Auswahl, Farbwerte und Lesbarkeit ergänzt. Browserprüfung von 24 Ansichten mit Chromium in iPhone- und PC-Breite (fiktive Daten).
- Offen: Gerätetest auf iPhone, iPad und Windows.

## Version 58 · KI-Aufnahmen nach Lesart · 23.12.2026

- **Nach dem Update** auf jedem Gerät unter „Einstellungen“ → „KI-Audio verwalten“ einmal „Neue Aufnahmen von GitHub laden“ wählen. [Anleitung mit Bild](Bedienungsanleitung.md#ki-aufnahmen-laden-und-prüfen)
- Karten, Hörtexte, Tonübungen und Sprechtraining unterscheiden die Aufnahmen nach Stimme, Sprechtext und Pinyin mit Tonzeichen. Die Importvorschau weist auf unterschiedliche Lesarten derselben Zeichen hin.
- Die Audioverwaltung zeigt zusätzlich die Zahl der Karten mit allen vier Stimmen. Alte Pakete lassen sich über die ursprüngliche Zuordnung im privaten Daten-Repository übernehmen.
- Kokoro verarbeitet mehrdeutige Zeichen, Gesprächspartikeln und ausgewählte englische Ausdrücke. Die Tonwechsel von 一 und 不 berücksichtigen das Schriftzeichen. Bei einigen kurzen Silben schneidet der Generator die Aufnahme aus einem Trägerausdruck.
- Übersprungene Zeilen stehen mit Fehlergrund im Auftragsbericht. Beim Laden zeigt die App die Hinweise an. Der Abgleich schützt korrigierte Sprechtexte vor älteren Geräteständen.

## Version 57 · Tageslimit, Wiederholungsknopf, „sicher“ und Export · 23.12.2026

- Anlass: die übrigen Befunde der Fehleranalyse zu Version 55.
- Tageslimit: Ein neues Wort zählt den ganzen Lerntag. Bisher fiel es nach der dritten Bewertung heraus, und das Tagestraining bot zusätzliche neue Wörter an.
- Wiederholungsknopf: Er erscheint nur, wenn etwas jetzt fällig ist, und nennt die startbare Zahl. Sonst steht dort „Nächste Aufgabe um …“.
- „Sicher“ auf Heute zählt wie unter Fortschritt (mindestens 7 Tage Abstand, Sprechen und bei Audiokarten Hören bewertet, oder als beherrscht markiert). Die Zahl auf Heute kann sich dadurch einmalig ändern, am Lernstand ändert sich nichts.
- Export: „Lernstand als JSON“ statt „vollständige Sicherung“, mit Hinweis, was nicht enthalten ist. Die Texte zu „Sicherung laden“ und „Wiederherstellen“ sagen, was zusammengeführt und was ersetzt wird. Dateiformat unverändert.
- Bilder und beide PDFs neu erzeugt.
- node Tests/start.cjs bestanden, Tests mit fester Uhr ergänzt (fiktive Daten). Browserprüfung mit Chromium in iPhone- und PC-Breite.
- Offen: Gerätetest auf iPhone, iPad und Windows.

## Version 56 · Musterantworten, Textabgleich und gleiches Pinyin · 23.12.2026

- Anlass: Fehleranalyse zu Version 55. Alle Befunde ließen sich mit fiktiven Daten nachstellen.
- Sprechtraining: „Musterantwort hören“ ist bei allen 44 Aufgaben wieder da und zählt die Aufgabe als abgeschlossen. Der Knopf fehlte seit Version 41, weil zwei Funktionen gleich hießen. Der Build bricht bei doppelten Funktionsnamen jetzt ab.
- Textabgleich: Ändern zwei Geräte verschiedene Teile desselben Textes, bleiben beide Änderungen erhalten. Bei demselben Teil gilt die zuletzt übertragene Fassung, und der Text zeigt einen Hinweis. Sendet ein anderes Gerät gleichzeitig, wiederholt die App den Abgleich.
- Fehlerstatus: Scheitert der Textabgleich, zeigt der Punkt oben rechts „Texte offen“. Unter „Texte“ und im Text steht „Erneut versuchen“ mit dem Zeitpunkt des letzten Abgleichs. Die App versucht es auch von selbst erneut.
- Lernliste: Wörter mit gleichem Pinyin und verschiedener Bedeutung (dàn: aber, Ei) sind eigene Einträge und lassen sich in dieselbe Lektion übernehmen.
- node Tests/start.cjs bestanden. Tests für alle vier Punkte ergänzt, der nachgebildete GitHub-Server lehnt nun auch bei Texten veraltete Dateiversionen ab. Browserprüfung mit Chromium in iPhone- und PC-Breite.
- Offen: Gerätetest auf iPhone, iPad und Windows. Im Glossar eines Textblocks ist je Pinyin weiterhin nur ein Wort möglich.

## Dokumentation überarbeitet · 23.12.2026 · App unverändert (Version 55)

- Anlass: Ein Teil der Unterlagen war veraltet, die beiden PDF-Anleitungen stammten noch aus Version 27.
- Neu: Bedienungsanleitung mit Bildern (`Bedienungsanleitung.md` und `.pdf`) und Technische Dokumentation als PDF, erzeugt aus `Technik.md`. Beide baut `Dokumentation/Quellen/erzeugen.cjs`; die Bilder zeigen einen erfundenen Lernstand.
- Technik.md nach Themen gegliedert statt in einem langen Absatz, Größe der `index.html` und Felder des Textblocks berichtigt. Einrichtung.md beschreibt die Abgleichanzeige so, wie sie in der App aussieht.
- Die Aufnahmen für zhǐ vom 22.12.2026 sind nachgetragen (nächster Eintrag).
- node Tests/start.cjs bestanden. Am App-Code wurde nichts geändert.

## Version 55 · Geübte Wörter nicht mehr vorschlagen · 23.12.2026

- Anlass: Beim Übernehmen eines Textes standen auch Wörter in den Vorschlägen, die längst geübt sind.
- Beim Einfügen gleicht die App Claudes Vorschläge mit dem Wortschatz ab. Schon geübte Wörter und Sätze kommen ohne Hinweis nicht in die Lernliste. Geübt heißt: mindestens einmal bewertet oder als beherrscht markiert.
- Neue Wörter und Wörter, die nur in einer noch nicht geübten Lektion stehen, werden weiter vorgeschlagen. „hěn“ plus geübtes Wort (hěn qíguài) gilt als geübt.
- Verglichen werden die Schriftzeichen des Sprechtexts, ohne Sprechtext das Pinyin mit Tönen. Gleich klingende andere Wörter bleiben so Vorschläge.
- Von Hand angetippte Wörter lassen sich weiter aufnehmen. Lernlisten bereits eingefügter Texte bleiben unverändert.
- node Tests/start.cjs bestanden, Test mit fiktiven Daten ergänzt.
- Offen: Gerätetest auf iPhone, iPad und Windows.

## KI-Aufnahmen für zhǐ ersetzt · 22.12.2026 · Daten-Repository, keine neue App-Version

- Anlass: Bei beiden Karten mit zhǐ („nur, bloß“ und „zeigen, Finger“) klang die KI-Aufnahme falsch. Kokoro sprach vor dem „zh“ einen falschen i-Laut, wenn die Silbe allein steht.
- Neue Aufnahmen mit allen vier Stimmen: jeweils die zweite Silbe von dìzhǐ, bei A und B langsamer gesprochen (Tempo 0,6), damit der Vokal lang genug ist. Bei C und D aus der vorhandenen Aufnahme.
- Das Paket liegt in `audio/pakete/` des Daten-Repositorys (PR 2 und 3). Die erste Fassung hatte einen ID3-Kopf vor den Audiodaten, den `storeAudioPack` ablehnt; er wurde entfernt.
- Geprüft: Klang von Jochen angehört, Paket mit der Importfunktion der App geladen (8 Aufnahmen).
- Auf jedem Gerät einmal „Neue Aufnahmen von GitHub laden“ antippen.
- Offen: Andere einzeln gesprochene Silben wie zhí haben den Fehler vermutlich auch.

## Version 54 · Menüs ohne Auswahl schließen · 22.12.2026

- Anlass: Beim Üben ließ sich das Menü ••• (Für Tutor merken, Zurückstellen) auf dem iPhone nicht ohne Auswahl schließen.
- Ein Tipp neben das Menü oder nochmals auf ••• schließt es jetzt, am PC auch Esc. Der Tipp löst dabei nichts anderes aus, also auch keine Bewertung darunter.
- Gilt ebenso für ＋ und ••• im Wortschatz.
- node Tests/start.cjs bestanden, Test für die Menüs ergänzt. Browserprüfung mit Chromium in iPhone- und PC-Breite.
- Offen: Gerätetest auf dem iPhone.

## Version 53 · Doppelte Karten gesammelt zusammenführen · 21.12.2026

- Anlass: Der Wortschatz enthält viele Wörter doppelt mit leicht anderer Übersetzung. Bisher ließen sie sich nur einzeln aus einer langen Liste zusammenführen.
- Neu unter „Wortschatz prüfen“: Liste „Doppelte Karten“ mit Häkchen je Paar, Wahl der Übersetzung, die bleibt (vorgewählt ist die vollständigere), und einem Knopf für alle Paare mit Häkchen. Die übrigen ähnlichen Karten stehen eingeklappt darunter.
- Vorauswahl: gleiches Pinyin samt Tönen, gleiche Schriftzeichen im Sprechtext und mindestens ein gemeinsames deutsches Wort. Paare ohne gemeinsames Wort (etwa zhōu: Bundesland, Woche), mit verschiedenen Klammerzusätzen oder ohne Sprechtext stehen ohne Häkchen unter „Bitte selbst entscheiden“. Grund: Der Sprechtext wurde teils aus dem Pinyin ergänzt und kann zum gleich klingenden falschen Wort gehören.
- „Getrennt lassen“ merkt sich ein Paar (auch im Einzelvergleich) und schlägt es nicht mehr vor. „Bewusst getrennt“ zeigt diese Paare, „Wieder vorschlagen“ hebt es auf.
- „Zurücknehmen“ trennt die letzte Sammelzusammenführung wieder (bis zu fünf nacheinander, auf dem Gerät, auf dem zusammengeführt wurde). Bewertungen seitdem bleiben erhalten.
- Gesammelt zusammengeführte Karten rücken im Training nicht nach vorn. Beim einzelnen Vergleichen bleibt es wie bisher.
- Daten: neu und optional ist `apart` (getrennte Paare). Alte Sicherungen bleiben importierbar.
- node Tests/start.cjs bestanden, Test für Vorauswahl, Getrennt lassen, Zusammenführen, Zurücknehmen, drei gleiche Karten, vollen Speicher und Abgleich zweier Geräte ergänzt (fiktive Daten). Browserprüfung in iPhone- und PC-Breite.
- Offen: Gerätetest auf iPhone, iPad und Windows.

## Version 52 · Bewertung zurücknehmen, Abgleich gebündelt, Sprechtexte berichtigt · 21.12.2026

- Anlass: Analyse der App. Fehltipper ließen sich nicht zurücknehmen, fast jede Bewertung übertrug den ganzen Lernstand (gut 0,5 MB hoch und wieder herunter, etwa 240 Versionen am Tag), und drei Sprechtexte passten nicht zum Pinyin.
- Bewertung zurücknehmen: „Zurück“ auf der nächsten Karte und „Letzte Bewertung zurücknehmen“ am Rundenende stellen Termin, Statistik, Markierungen und Runde wieder her und zeigen die Karte mit Lösung zur neuen Bewertung. Möglich ist ein Schritt, bis zur nächsten Bewertung oder bis zum nächsten Abgleich.
- Abgleich: Während einer Runde wird jede Bewertung sofort auf dem Gerät gespeichert, aber höchstens alle fünf Minuten übertragen. Am Rundenende geschieht das nach 10 Sekunden, beim Wechsel zur Übersicht und beim Verlassen der App sofort. Den eigenen Stand lädt die App nach dem Senden nicht mehr erneut. Ein zweites Gerät sieht Änderungen dadurch etwas später. Die Liste der 40 Sicherungen reicht weiter zurück.
- Sprechtexte: xiūxi, fūrén und rào werden im Wörterbuch und in gespeicherten Karten berichtigt, auch nach dem Laden alter Sicherungen.
- node Tests/start.cjs bestanden, Tests für Sprechtexte, Rücknahme (auch in der Nachrunde und am Rundenende), gebündelten Abgleich und gleichzeitige Änderungen zweier Geräte ergänzt (fiktive Daten). Browserprüfung mit nachgebildeter GitHub-Schnittstelle: eine Runde mit zehn Karten braucht eine Übertragung.
- Offen: Gerätetest auf iPhone, iPad und Windows. Die berichtigten Karten brauchen neue KI-Aufnahmen, bis dahin spricht die Gerätestimme.

## Version 51 · Offline-Start · 20.12.2026

- Anlass: Vergleich mit beliebten Lernapps. Ohne Netz startete die App auf dem Home-Bildschirm unter Umständen nicht.
- Neu: Ein Service Worker (`sw.js`) speichert beim ersten Öffnen die ganze App, das Wörterbuch und die 352 festen Aufnahmen auf dem Gerät (zusammen etwa 9 MB). Danach startet die App auch ohne Netz. Übungen, Lernstand und eigene KI-Aufnahmen funktionieren offline; Änderungen werden wie bisher lokal gespeichert und beim nächsten Netzkontakt abgeglichen.
- Aktualisierung: Eine neue Veröffentlichung wird im Hintergrund geladen und ist ab dem nächsten Start aktiv. Alte Zwischenspeicher werden danach gelöscht.
- Audio aus dem Zwischenspeicher wird mit Teilantworten (206) ausgeliefert, damit Safari auf iPhone und iPad die Aufnahmen offline abspielt.
- Der Abgleich mit GitHub, KI-Audio-Aufträge und die Gerätestimme brauchen weiter Netz bzw. die Stimmen des Geräts.
- node Tests/start.cjs bestanden, Test für Dateiliste, Version und Anmeldung ergänzt. Browserprüfung mit Playwright: Start ohne Netz, Wörterbuch, Audio mit Teilantwort, Wechsel auf eine neue Version beim nächsten Start.
- Offen: Gerätetest auf iPhone, iPad und Windows (einmal mit Netz öffnen, dann im Flugmodus starten).

## Version 50 · Meilensteine, Ruhetage, Wochenserie und Monatsrückblick · 20.12.2026

- Anlass: Vergleich mit beliebten Lernapps. Die sechs Abzeichen lagen weit auseinander, zählten fast nur Mengen, und ein verpasster Tag setzte die Serie auf null.
- Meilensteine in Stufen (Fortschritt › Erfolge): sieben Reihen (Wortschatz sicher, Sprechen, Hören, Dranbleiben, Lerntage, Lernzeit, Übungen) mit je 5 bis 7 Stufen, Fortschrittsbalken bis zur nächsten Stufe und Datum jeder erreichten Stufe. Die bisherigen Abzeichen bleiben als benannte Stufen erhalten (Losgelegt, Drangeblieben, Ausdauer, Gutes Gehör, Im Gespräch, Tausender). Dazu „Besondere Momente“: Lektion gemeistert, Fehler besiegt, Frei gesprochen, Ein Monat dabei. Nach einer Runde erscheinen neu erreichte Stufen in der Feier. Die Startseite zeigt unter „Dein Stapel“ den nächsten Meilenstein.
- Ruhetage: beim Tagesziel bis zu zwei Wochentage frei wählbar. An Ruhetagen reißt die Serie nicht (sie verlängert sich aber auch nicht). Im Wochenbild und im Lernjahr sind Ruhetage schraffiert.
- Wochenserie: Wochen in Folge (Montag bis Sonntag) mit mindestens 5 Lerntagen, Ruhetage zählen mit. Anzeige auf der Startseite, beim Tagesziel und unter Erfolge.
- Fortschritt › Monat: Wortschatz-Kurve der sicheren Wörter über 12 Wochen mit Prognose für die nächste Stufe, darunter der Monatsrückblick (Lerntage, Lernzeit, Übungen, Trefferquote, neue sichere Wörter, erreichte Meilensteine, neu gelernte und heute sichere Wörter), mit ‹ › durch frühere Monate. „Gezielt wiederholen“ steht jetzt unter Stärken.
- Daten: neu und optional sind `goal.rest` (Ruhetage) und `snap` (sichere Wörter je Tag, Zusammenführung mit dem Maximum je Tag). Alte Sicherungen bleiben importierbar. Vor der ersten Aufzeichnung wird die Kurve aus dem heutigen Lernstand geschätzt und gestrichelt gezeigt.
- node Tests/start.cjs bestanden, Test für Ruhetage, Wochenserie, Stufen mit Datum, Feier, Wortschatzstände, Zusammenführung, Prognose, Monatsrückblick und Tagesziel-Formular ergänzt (fiktive Daten). Browserprüfung in iPhone-Breite.
- Offen: Gerätetest auf iPhone, iPad und Windows. Meilensteine für Tutorstunden, Texte und Tontraining brauchen eine eigene Erfassung, die es noch nicht gibt.

## Version 49 · Lerntag beginnt um 5:00 Uhr · 20.12.2026

- Anlass: Kurz nach Mitternacht standen schon alle neuen Wörter des Tages bereit, die Wiederholungen aber erst ab 6:00 Uhr. Der Kalendertag wechselte um 0:00 Uhr, die Fälligkeit um 6:00 Uhr.
- Neu: Ein Lerntag beginnt einheitlich um 5:00 Uhr (Ortszeit des Geräts). Bis 4:59 Uhr zählt alles zum Vortag: Tageslimit für neue Wörter, Tagesziel, „Heute geübt“, Serie, Stapel und Fortschritt. Um 5:00 Uhr beginnt der neue Tag auf einen Schlag, die Startseite zeichnet sich dann neu.
- Wiederholungen mit Tagesabstand sind ab 5:00 Uhr des Lerntags fällig, in den ihr Termin fällt. Wer nach Mitternacht übt („+1 Tag“), bekommt die Karte am selben Morgen ab 5:00 Uhr, also am nächsten Lerntag. Lernschritte im Minutenbereich bleiben minutengenau. Gespeicherte Termine und das Datenformat bleiben unverändert.
- Bereits gespeicherte Übungstage behalten ihr Kalenderdatum; nur neue Bewertungen werden dem Lerntag zugeordnet.
- node Tests/start.cjs bestanden (auch mit den Zeitzonen Europe/Berlin und America/Los_Angeles), Test für Lerntag, Fälligkeit, Stapelgrenzen und Neuzeichnen ergänzt.
- Offen: Gerätetest auf iPhone, iPad und Windows.

## Version 48 · Textlektion um einzelne Wörter ergänzen · 19.12.2026

- Anlass: Wer eine aus einem Text erstellte Lektion um ein Wort ergänzen wollte, musste die ganze Lernliste erneut übernehmen. Karten wurden dabei nicht doppelt angelegt, aber es entstand eine zweite Lektion mit demselben Namen, alle Karten zählten als „2× importiert“ (höhere Gewichtung) und gelernte Karten wurden erneut bevorzugt abgefragt.
- Lernliste: Einträge, die schon in der Lektion des Textes sind, tragen den Hinweis „in der Lektion“. Der Knopf heißt dann „Neue Wörter zur Lektion hinzufügen“ und schickt nur die neuen Einträge in die Importvorschau.
- Importvorschau: „Zur Lektion ‚…‘ hinzufügen“ ist vorgewählt. Neue Wörter kommen in die vorhandene Lektion und werden bevorzugt geübt; Karten, die schon darin sind, bleiben unverändert. Abgewählt lässt sich wie bisher eine eigene Lektion anlegen. Die Lektionsbilanz zählt die neuen Wörter dazu.
- node Tests/start.cjs bestanden, Test für Ergänzen, unveränderte Gewichtung und Priorität sowie eigene Lektion ergänzt (fiktive Daten).
- Offen: Gerätetest auf iPhone, iPad und Windows.

## Version 47 · Import: gleiches Pinyin erkennen und zusammenführen · 19.12.2026

- Anlass: In „Wortschatz prüfen“ standen viele Kartenpaare. Im echten Lernstand (1.763 Karten) gibt es 150 Pinyin-Wörter mit mehreren Karten, meist durch wiederholte Importe mit leicht anderer Übersetzung („wǒ · ich“ und „wǒ · ich, mich“). Bei 108 Paaren steht im Sprechtext dasselbe Wort, bei 137 ein anderes (dàn · aber und dàn · Ei).
- Importvorschau: Zeilen, deren Pinyin (ohne Satzzeichen und Leerzeichen, mit Tonzeichen) schon im Wortschatz steht, sind als „Gleiches Pinyin“ markiert und zeigen die vorhandenen Übersetzungen. Auswahl je Zeile: zusammenführen und die bisherige Übersetzung behalten (die neue wird weitere Formulierung), zusammenführen mit der neuen Übersetzung (die alte wird weitere Formulierung) oder als eigene Karte anlegen.
- Vorschlag: Zusammenführen ist vorgewählt, wenn der interne Sprechtext dieselben Schriftzeichen hat, ohne Sprechtext bei gemeinsamen deutschen Wörtern. Die neue Übersetzung ist vorgewählt, wenn sie alle bisherigen Bedeutungen enthält und mehr bietet. Beim Zusammenführen bleiben Lernstand, Lektionen und Markierungen; die Karte zählt zum neuen Import.
- Wortschatz prüfen: Paare mit gleichem Pinyin heißen jetzt „wohl dasselbe Wort“ oder „wohl andere Bedeutung“; wahrscheinliche Dubletten stehen vorn.
- node Tests/start.cjs bestanden, Test für Erkennung, Vorschlag, Zusammenführung, Abgleich und Prüfliste ergänzt (fiktive Daten). Browserprüfung der Vorschau in iPhone-Breite.
- Offen: Die vorhandenen Paare im Wortschatz werden weiter einzeln unter „Wortschatz prüfen“ zusammengeführt. Gerätetest auf iPhone, iPad und Windows.

## Version 46 · KI-Audio: große Aufträge in Teilen · 19.12.2026

- Anlass: Für die zuletzt importierten Vokabelpakete gab es keine KI-Aufnahmen, die App sprach mit der Gerätestimme. Im Lernstand fehlen für 1.689 Sprechtexte die Aufnahmen, mit allen vier Stimmen 6.756 Aufnahmen.
- Messlauf in der Action: 60 Wörter × 4 Stimmen in 4,5 Minuten, also gut 1 Sekunde pro Aufnahme. Der ganze Wortschatz bräuchte gut 2 Stunden; die Action brach bisher nach 90 Minuten ab und speicherte erst am Ende.
- App: „Auftrag an GitHub senden“ teilt große Aufträge in Teile zu höchstens 800 Aufnahmen (`requestParts`, etwa 15 Minuten je Teil) und nennt die voraussichtliche Dauer (`requestMinutes`). Fertige Teile lassen sich schon laden, während der Rest noch läuft.
- Daten-Repository (`kokoro.yml`, auch in `daten-vorlage/`): jeder fertige Auftrag wird sofort gespeichert, der Lauf holt vorher den neuesten Stand, Laufzeit bis 350 Minuten.
- node Tests/start.cjs bestanden, Test für die Aufteilung ergänzt. Action auf dem Zweig mit zwei Teilaufträgen geprüft.
- Offen: Auftrag für den ganzen Wortschatz senden und Pakete auf iPhone, iPad und Windows laden.

## Version 45 · Fällig ab 6:00 Uhr, Tagesbilanz mit Fortschritt · 18.12.2026

- Karten mit einem Abstand von mindestens einem Tag sind ab 6:00 Uhr des Zieltags fällig, gleich zu welcher Uhrzeit sie bewertet wurden („+1 Tag“ = morgen ab 6:00). Damit ist morgens klar, wie viel heute ansteht, und alles unter „Heute“ ist sofort übbar. Lernschritte im Minutenbereich (Nochmal, Schwer bei frisch gelernten Karten) bleiben minutengenau. Gespeicherte Termine bleiben unverändert; die App liest sie nur so (`dueAt`).
- Anlass: Im echten Lernstand standen 54 Aufgaben unter „Heute“, davon wurden 38 erst im Lauf des Tages fällig und bis dahin in keiner Runde angeboten.
- Stapel: „Heute noch N fällig“. Nach erreichtem Tagesziel zeigt der Knopf „Freie Runde · noch N fällig“; die Freie Runde nimmt Fälliges zuerst.
- „Heute geübt“: Säulen „Erstmals“ statt „Neu“ (auch die erste Abfrage einer weiteren Richtung eines bekannten Worts), Kopfzeile mit neuen Wörtern und Tageslimit, Hinweis zur Zählweise. Neue Fortschrittszeile „Heute fällige Wiederholungen: X erledigt · Y offen“ mit Balken; sie ersetzt „Wo die Aufgaben jetzt stehen“.
- node Tests/start.cjs bestanden, Tests angepasst und ergänzt. Mit dem echten Lernstand nachgerechnet (46 offen, alle 46 sofort übbar). Browserprüfung in iPhone-Breite.
- Offen: Gerätetest auf iPhone, iPad und Windows.

## Version 44 · Heute: Tagesbilanz „Heute geübt“ · 18.12.2026

- Neue Tafel „Heute geübt“ unter dem Tagestraining, über „Schwere nochmal“, sobald heute bewertet wurde (alle Geräte). Vier Säulen je Aufgabe (Karte und Richtung, wie im Stapel): Wiederholt · bleibt heute, Wiederholt · verschoben, Neu · bleibt heute, Neu · verschoben. Die Farben zeigen den Knopf (Nochmal, Schwer, Gewusst, Leicht). Darunter: wo die heute geübten Aufgaben jetzt stehen (heute noch fällig, nächste 7 Tage, später).
- „Bleibt heute“ oder „verschoben“ richtet sich nach dem tatsächlichen nächsten Termin, nicht nach dem Knopf („Schwer“ bleibt nur bei frisch gelernten Karten am selben Tag). Dafür speichert jede Bewertung ein fünftes Feld im Ereignis (0 = heute erneut fällig, 1 = später). Ältere Ereignisse ohne dieses Feld: Nochmal bleibt heute, Schwer nur bei heute neuen Aufgaben. Das Datenformat bleibt importierbar.
- „Neu“ heißt: keine Bewertung an früheren Tagen und ein heute entstandener Lernstand. Nur die erste Bewertung heute zählt als neu. Runden ohne Bewertung zählen nicht.
- node Tests/start.cjs bestanden, Test für Einteilung, Altereignisse und Position ergänzt. Browserprüfung in iPhone-Breite.
- Offen: Gerätetest auf iPhone, iPad und Windows.

## Version 43 · Stapel: richtige Zahlen gleich nach dem Start · 18.12.2026

- Fehler behoben: Direkt nach dem Öffnen zeigte „Dein Stapel“ zu niedrige Zahlen, während der Nutzung höhere (gemeldet mit Bildschirmfotos: Heute 31 statt 53). Ursache: Mit KI-Stimme zählt die Richtung „Hören“ alle Karten erst, wenn die Mandarin-Stimmen des Geräts geladen sind. Auf dem iPhone geschieht das erst kurz nach dem Start; bis dahin zählten nur Karten mit KI-Aufnahme, und „Heute“ wurde danach nicht neu gezeichnet. Richtig sind die höheren Zahlen, denn das Tagestraining fragt „Hören“ dann auch für diese Karten ab.
- „Heute“ wird jetzt neu gezeichnet, sobald sich die verfügbaren Stimmen ändern (Ereignis `voiceschanged`, Prüfung 0,7, 2 und 5 Sekunden nach dem Start und beim Zurückkehren in die App). Die Scrollposition bleibt.
- node Tests/start.cjs bestanden, Test für das Neuzeichnen ergänzt.
- Offen: Gerätetest auf iPhone, iPad und Windows.

## Version 42 · Stapel: Säule „Später“ · 18.12.2026

- „Dein Stapel“ hat rechts eine achte, graue Säule „Später“. Sie zählt alle Aufgaben, die erst in mehr als 7 Tagen fällig werden. Gut gewusste Karten springen nach „Gewusst“ oder „Leicht“ oft 8 bis 21 Tage weiter; bisher verschwanden sie aus „Heute“, ohne in einer anderen Säule aufzutauchen.
- Geprüft: Der Stapel wird nach jeder Bewertung beim nächsten Öffnen von „Heute“ neu berechnet. In „Heute“ bleiben nur Karten mit „Nochmal“ oder „Schwer“ bei frisch gelernten Wörtern (10 bzw. 15 Minuten) und andere Richtungen derselben Karte, die noch offen sind. Kein Fehler gefunden.
- node Tests/start.cjs bestanden, Test für die Säule „Später“ ergänzt. Browserprüfung in iPhone-Breite.
- Offen: Gerätetest auf iPhone, iPad und Windows.

## Version 41 · Übung: Beispiele zur Karte · 18.12.2026

- Nach „Lösung zeigen“ steht auf der Übungskarte der Knopf „Beispiele“, sofern es Treffer gibt. Er öffnet ein Blatt über der Karte mit Sätzen aus deinen Texten („In deinen Texten“) und anderen Karten mit demselben Wort („In deinem Wortschatz“, ausgewählte „Meine Beispiele“ zuerst). Das Wort ist markiert, ▶ spielt den Satz (bei Texten mit der KI-Stimme der Person, falls vorhanden). Je Bereich 5 Treffer, kürzeste zuerst, „Weitere anzeigen“ lädt nach.
- Gesucht wird über das chinesische Wort (Hanzi im internen Sprechtext), unabhängig von der Übungsrichtung. Gleich klingende Wörter mit anderem Zeichen erscheinen nicht. Ohne Sprechtext dient Pinyin mit Tonzeichen als Ersatz.
- „Zurück zur Übung“ (oder Antippen daneben, Esc) schließt das Blatt. Karte, aufgedeckte Lösung und Reihenfolge bleiben unverändert. Die Bewertung wird nicht beeinflusst; die Übungsuhr pausiert, solange das Blatt offen ist.
- node Tests/start.cjs bestanden, Test für Treffer, Gleichklang, Ersatzsuche, Markierung und Rückkehr in die Übung ergänzt. Browserprüfung in iPhone-Breite.
- Offen: Gerätetest auf iPhone, iPad und Windows.

## Version 40 · Tagestraining: neue Reihenfolge und Tageslimit für neue Wörter · 17.12.2026

- Neue Reihenfolge im Tagestraining: zuerst fällige Wiederholungen, dann vorgezogene und aufgefrischte Karten, dann die übrigen Richtungen bereits gelernter Wörter, danach nie gezeigte Karten (innerhalb eines Imports gemischt), zuletzt freie Karten. Frisch importierte Wörter kommen damit erst, wenn alles Gelernte dran war.
- Tageslimit für neue Wörter: Standard 10 pro Tag, unter Einstellungen › Tagesziel einstellbar (3 bis 30 oder „Kein Limit“). Gezählt werden Wörter, die heute zum ersten Mal bewertet wurden. Das Limit gilt nur für das Tagestraining; vorgezogene Karten, Freie Runde und Lektionstraining sind ausgenommen. Große Importe werden so nach und nach eingespeist.
- node Tests/start.cjs bestanden, Erwartungen zur Reihenfolge angepasst, Test für Tageslimit ergänzt.
- Offen: Gerätetest auf iPhone, iPad und Windows.

## Version 39 · Texte: Suche im Text · 17.12.2026

- Über dem Text steht ein Suchfeld für Pinyin und Deutsch. Pinyin findet auch ohne Tonzeichen und Leerzeichen („nihao“ findet „Nǐ hǎo“), Deutsch ohne Groß-/Kleinschreibung und Umlautpunkte. Treffer werden markiert, „1 von n“ zeigt die Stelle; ‹ › oder Enter (Umschalt+Enter zurück) springen weiter, ▶ spielt die Zeile der Fundstelle. Das Suchfeld bleibt beim Scrollen oben stehen.
- node Tests/start.cjs bestanden, Test für Suche, Zähler und Sprung ergänzt. Browserprüfung am PC und in iPhone-Breite.
- Offen: Gerätetest auf iPhone, iPad und Windows.

## Version 38 · Stapel: Wiederholungen farblich getrennt · 17.12.2026

- „Dein Stapel“ zeigt in jeder Säule zwei Farben: dunkelgrün echte Wiederholungen, hellorange die erste Wiederholung frisch gelernter Karten (bisher nur eine Bewertung in dieser Richtung). Der Satz darüber nennt beide Zahlen, eine Legende erklärt die Farben.
- „Nächste 10 wiederholen“ nimmt echte Wiederholungen zuerst, danach die ersten Wiederholungen. Das Tagestraining bleibt unverändert.
- node Tests/start.cjs bestanden, Test ergänzt.

## Version 37 · Texte: KI-Stimmen je Person und Sprung von der Karte zum Satz · 17.12.2026

- Jede Person eines Textes bekommt eine feste Kokoro-Stimme (weiblich A und C, männlich B und D; ohne Angabe A, C, B, D der Reihe nach). Der Textblock kann dafür `sprecher: {Name: "w" | "m"}` enthalten; der Skill ist ergänzt.
- Im Text: Kasten „KI-Stimmen“ mit Stand (x von y Zeilen), Stimmenzuordnung, „KI-Stimmen anfordern“ (Auftrag an GitHub, nur fehlende Zeilen) bzw. Auftrag als Datei für Windows, „Neue Aufnahmen laden“. Wiedergabe nutzt die Aufnahme der Person und fällt sonst auf die Gerätestimme zurück. Audiopakete nehmen jetzt auch Sprechtexte aus Texten an.
- Wortschatz › Wörter: „Im Text zeigen“ bei Karten aus Text-Lektionen springt zur ersten passenden Zeile und hebt sie hervor.
- node Tests/start.cjs bestanden, Test für Stimmenzuordnung, Audioauftrag und Sprung ergänzt. Browserprüfung in iPhone-Breite.
- Offen: Kokoro hat nur zwei weibliche Stimmen; bei mehr als zwei Frauen wiederholen sich Stimmen. Gerätetest auf iPhone, iPad und Windows.

## Version 36 · Texte: Transkripte lesen, hören und als Lektion übernehmen · 16.12.2026

- Neuer Bereich Wortschatz › Texte. Ein Textblock aus Claude (JSON, Skill „mandarin-transkript-manman“) wird eingefügt oder als Datei geöffnet. Lange Gespräche kommen in Teilen und werden zusammengesetzt; fehlende Teile werden angezeigt.
- Lesen: zweispaltige Tabelle mit Pinyin links und Deutsch rechts, Sprecher fett, unsichere Sprecher mit Fragezeichen nur rechts, Anmerkung unter der Tabelle. „Deutsch verdecken“ mit Aufdecken per Tipp.
- Hören: ▶ je Zeile und „Alles abspielen“ mit der Mandarin-Stimme des Geräts; jede Person bekommt eine eigene Tonhöhe. Sprechtext sind die Hanzi aus dem Textblock, die nirgends angezeigt werden.
- Auswahl: Wort antippen zeigt die Bedeutung, ein zweites Wort derselben Zeile markiert eine Wendung, ＋ übernimmt den ganzen Satz. Claudes Vorschläge stehen abgehakt in der Lernliste; Bedeutungen sind bearbeitbar.
- „Als Lektion übernehmen“ öffnet die gewohnte Importvorschau mit Hörproben und Sprechtext; „Jetzt übernehmen“ legt die Lektion an. Die Lektion ist mit dem Text verknüpft („Text lesen“ im Lektionsblatt).
- Dateien: „Transkript als Word“ (Titel Transkript.docx) und „Lernliste als CSV“ (UTF-8 mit BOM, Semikolon, Pinyin;Deutsch;Sprechtext).
- Abgleich: Texte liegen getrennt vom Lernstand in `localStorage['manman-texte']` und im Daten-Repository unter `texte/<id>.json`. Die Lernliste bleibt je Gerät. Lernstand, Datenformat und Import sind unverändert; Lektionen erhalten nur das zusätzliche Feld `text`.
- node Tests/start.cjs bestanden, Test für Einfügen, Teile, Auswahl, Lektion, Word, CSV und Abgleich ergänzt. Browserprüfung mit Playwright (Desktop und iPhone-Breite) und dem ersten Teil des Lazy-Chinese-Gesprächs (95 Zeilen).
- Offen: Gerätetest auf iPhone, iPad und Windows; KI-Audio (Kokoro) mit eigener Stimme je Person als zweiter Schritt; Rücksprung von einer Karte zum Satz im Text.

## Version 35 · Stapel antippen · 16.12.2026

- „Dein Stapel“ auf der Startseite: Knopf „Nächste 10 wiederholen“ und antippbare Säule „Heute“. Startet die bis zu 10 am längsten fälligen Wiederholungen (alle Richtungen einzeln) mit Bewertung.
- Erläuterung: Der Stapel zählt nur fällige Wiederholungen bereits bewerteter Karten, jede Richtung einzeln, heute inklusive Rückstand; neue Karten zählen nicht.
- Korrektur: „Vorziehen aufheben“ bei neuen Karten stellt die ursprüngliche Reihenfolge wieder her (das Importdatum bleibt unverändert). Dadurch ist auch ein zeitabhängiger Test stabil, der die erste Veröffentlichung von Version 35 verhindert hatte.
- node Tests/start.cjs bestanden, Test ergänzt.

## Version 34 · Ruhiges Layout, Schritt 4: Einstellungen und Fortschritt · 16.12.2026

- Einstellungen als kurze Liste in drei Gruppen (Ton, Lernen, Daten) mit aktuellem Wert je Zeile und eigenen Unterseiten: Stimmen und Tempo, KI-Audio, Tagesziel, Anzeige, Abgleich und Speicher, Sicherungen und Export.
- Fortschritt: Wochenbild oben, neuer Kasten „Dein Wortschatz“ mit farbigem Lernstufen-Balken. Darunter ein Umschalter Woche (Wochenbericht, nächster Schritt, Tagesziel, fällige Aufgaben), Stärken (Richtungen, aktiver und passiver Wortschatz), Wiederholen (schwierigste Karten) und Jahr (Auszeichnungen, Lernjahr, Audio und Lernzeit).
- Die Übungsseite zeigt ihre Listen ab Tablet-Breite in zwei Spalten.
- node Tests/start.cjs bestanden, Test für Unterseiten und Umschalter ergänzt.
- Offen: Gerätetest auf iPhone, iPad und Windows; Seitenleiste auf dem iPad hochkant (bisher erst ab 1.091 Pixel Breite) bewusst nicht umgestellt.

## Version 33 · Ruhiges Layout, Schritt 3: Startseite und Üben · 16.12.2026

- Startseite: Landschaftsbild ohne Überschrift „Dein Tagestraining“, „Nǐ hǎo!“ bzw. „Hěn hǎo!“ mit Zähler (z. B. 69/20). Darunter „Schwere nochmal“: bis zu 10 Karten, die in den letzten 7 Tagen mit Nochmal oder Schwer bewertet wurden, ohne Bewertung (zuletzt verfehlte zuerst). Tagesziel und nächste Runde nur, bis das Ziel erreicht ist.
- Neuer Kasten „Dein Stapel“: Satz zum heutigen Stand, fällige Aufgaben der nächsten 7 Tage als Säulen, Tage in Folge, Karten der letzten 7 Tage, sichere Karten (alle Richtungen ab 3 Wochen Abstand) und Anteil begonnener Karten. Darunter „Unterricht planen“.
- Entfallen auf der Startseite: Letzter Import, Kartenauswahl, Audiomodus-Kachel, Knöpfe Fehler und Töne sowie Lektionen.
- Übungsseite als gruppierte Liste: Karten (mit Zahl fälliger Aufgaben), Freihändig, Aussprache, Schwachstellen, Mit dem Tutor. Keine Auswahl von Lektion und Kategorie mehr; die Reihenfolge steuert „Vorziehen“ im Wortschatz. Lektionen trainierst du über Wortschatz → Lektion → Trainieren.
- node Tests/start.cjs bestanden, Test für Schwere nochmal, Startseite und Übungsseite ergänzt.

## Version 32 · Ruhiges Layout, Schritt 2: Wortschatz · 16.12.2026

- Wortschatz mit Umschalter Lektionen, Wörter, Wörterbuch. Plus-Menü (Wort anlegen, Liste importieren) und Menü ••• (Prüfen, Mehrfach importiert, Sicherung und Export).
- Wörter als kompakte Zeilen, 50 pro Seite mit „Weitere anzeigen“. Ein Tipp auf das Wort öffnet Ändern, Beispiele, Lernverlauf, Markierungen und Lektion. Wörterbuch und Kartenpaare in „Prüfen“ ebenfalls seitenweise.
- Lektionen als Zeilen mit Fortschrittsbalken. Ein Tipp öffnet ein Blatt mit Trainieren, Lektion vorziehen, Wörter ansehen, Fehlerrunde, Dialog vorbereiten, Nächste Stunde planen sowie Umbenennen oder Entfernen.
- Neu: „Vorziehen“ für einzelne Wörter und ganze Lektionen. Vorgezogene Karten kommen direkt nach den fälligen Wiederholungen dran (vorhandenes Feld `revisitAt`, Datenformat unverändert); „Vorziehen aufheben“ macht es rückgängig.
- „Trainieren“ einer Lektion startet sofort eine gemischte Runde aus dieser Lektion.
- node Tests/start.cjs bestanden, Test für Vorziehen und Seitenanzeige ergänzt.

## Version 31 · Ruhiges Layout, Schritt 1 · 16.12.2026

- Übungskarten im Vollbild: Kopfzeile, Zurück-Knopf und Tab-Leiste sind während einer Runde ausgeblendet. Oben ✕, Fortschritt und Menü ••• (Für Tutor merken, Zurückstellen). „Lösung zeigen“ und die vier Bewertungen stehen unten im Daumenbereich, ohne Scrollen. Tonübung im selben Rahmen.
- Abgleich-Status in der Kopfzeile als kleiner Punkt mit Kurztext (grün synchronisiert, gelb nur lokal, rot prüfen); der volle Text steht im Tooltip und für Bildschirmleser.
- Hauptseiten (Üben, Wortschatz, Tutor, Fortschritt, Einstellungen) ohne Zurück-Knopf, wenn sie über die Tab-Leiste geöffnet werden.
- Auswahllisten einheitlich gestaltet. Überlappung bei „KI-Audio verwalten“ behoben, Abstand unter dem Tagestraining auf dem iPad.
- node Tests/start.cjs bestanden, Test für Vollbild-Übung, Hauptseiten und Status ergänzt.
- Offen: Schritte 2 bis 4 (Wortschatz, Startseite und Üben, Einstellungen und Fortschritt).

## Version 30 · Größeres Wörterbuch · 16.12.2026

- „Fehlendes Audio ergänzen“ fand für Einzelwörter wie lǎohǔ oder yǎo keinen Sprechtext, weil das Wörterbuch viele Zeichen nicht kannte. Rund 50.000 Einträge ergänzt (app/lexikon-ergaenzung.txt, erzeugt mit Werkzeuge/ergaenze_lexikon.py aus jieba und pypinyin, beide MIT), inklusive Neutralton und Verdopplungen wie kànkan.
- Mit dem echten Lernstand geprüft: 95 von 96 Karten ohne Sprechtext erhalten einen Vorschlag. Einzelne Vorschläge bleiben fraglich und werden in der Vorschau geprüft.
- node Tests/start.cjs bestanden, Test ergänzt.

## Version 29 · App-Symbol · 16.12.2026

- Schnecken-Symbol für Home-Bildschirm (iPhone, iPad), installierte App am PC und Browser-Tab; Web-App-Manifest ergänzt.
- node Tests/start.cjs bestanden, Test für Symbol und Manifest ergänzt.
- Offen: Darstellung auf dem iPhone nach Neuanlegen der Verknüpfung.

## Version 28 · Umzug auf GitHub · 16.12.2026

- App läuft als statische Seite auf GitHub Pages statt als ChatGPT-Site.
- Abgleich zwischen Geräten über ein privates GitHub-Repository mit persönlichem Schlüssel; Versionsgeschichte ersetzt die D1-Sicherungen.
- KI-Aufnahmen für eigene Karten können per GitHub Action erzeugt und auf jedem Gerät geladen werden; der Windows-Weg bleibt.
- Tests auf eine nachgebildete GitHub-API umgestellt und um Abgleich, Versionen, Wiederherstellung, lokalen Betrieb und Audioaufträge ergänzt. Import des echten Exports vom 16.12.2026 lokal geprüft: 1.763 Karten, 266 bewertete Richtungen, 18 Lektionen, 28 Sitzungen vollständig.
- Offen: erster echter Lauf der Kokoro-Action, Gerätetest auf iPhone und iPad.

## Version 27 · Vokabeln zurückstellen · 14.12.2026

- Commit 44451389bfba661f0912be3be71465f163b8a99d
- Sites-Version appgprj_6b1d755cad408191af3582150fd3e393~appgver_8ef4920b8a248191ace4ac6a24effd3d
- Vokabeln nach Bestätigung aus der laufenden Runde nehmen und frühestens am Folgetag mit niedrigster Priorität anbieten.
- Build, node Tests/start.cjs und separater Sites-Test bestanden. Abbruch, Bestätigung, mehrere Richtungen, Nachrunde, Freigabe und simulierter Folgetag geprüft. Edge bei vier Breiten mit Audio und Sprechtraining sowie JSON-Export und Wiederherstellung.
- Keine echte Mikrofonaufnahme, keine parallelen Gerätesitzungen und kein physischer iOS-Test.

## Version 26 · Zurück zum vorherigen Menü · 14.12.2026

- Commit 32d595a26fcea0216c32f395d87791e682af8ff0
- Sites-Version appgprj_6b1d755cad408191af3582150fd3e393~appgver_c8df35079d58819197896c284e849108
- Beschriftete Zurückpfeile führen zum aufrufenden Menü. Wortsuche, Filter und Scrollposition werden beim Rücksprung wiederhergestellt.
- Build, node Tests/start.cjs und separater Sites-Test bestanden. Edge mit 320, 390, 768 und 1280 Pixeln. Menüwege, Audioabbruch, Eingabeschutz und Rückkehr nach einer Bewertung mit Beispieldaten geprüft.
- Ein Gerätetest mit iPhone, iPad, Safari und echter Mikrofonaufnahme steht noch aus.

## Version 25 · Beispiele und Unterricht · 14.12.2026

- Commit 519fc500e5a00720113dab70c285f68df73c8ba7
- Sites-Version appgprj_6b1d755cad408191af3582150fd3e393~appgver_473c2657b3b481919ee523be2dde8ea9
- Bis zu drei persönliche Beispiele auswählen, bearbeiten und importieren. Eine Lektion für Dialog, Wiederholung und Folgestunde nutzen.
- Build, node Tests/start.cjs und separater Sites-Test bestanden. Projektprüfungen und Edge mit vier Breiten. Beispiele bearbeitet, erneut importiert, Dialog vorbereitet und JSON mit Auswahl und Lernstand heruntergeladen und eingelesen.
- Keine echte Sprachstunde, keine Prüfung der Aussprache durch Muttersprachler oder parallele Gerätesitzung mit iOS.

## Version 24 · Übersicht und Wochenvorschau · 14.12.2026

- Commit edefc001c9680d730210fc0d77be0849fb61d782
- Sites-Version appgprj_6b1d755cad408191af3582150fd3e393~appgver_1b83ece71fbc819183db9bb41d564645
- Kompaktere Startseite und Wortliste, feste Suche, größere Pinyin-Schrift, aufklappbare Statistik und sieben Tage Vorschau.
- Build, node Tests/start.cjs und separater Sites-Test bestanden. Edge bei 320, 390, 768 und 1280 Pixeln mit Suche, Scrollen, großen Lernkarten und vollständig geöffneter Statistik. Terminprüfung mit Testdaten.
- Offene Punkte: Native Darstellung mit Safari und Bildschirmtastatur auf iPhone und iPad offen.

## Version 23 · Fehler und Töne üben · 14.12.2026

- Commit 602814605756914fd9b4ae6a6ab622f2e55cd3cb
- Sites-Version appgprj_6b1d755cad408191af3582150fd3e393~appgver_0b1090741e0c8191b692b57cb3053bf1
- Kurze freiwillige Fehlerrunden, Tontraining mit 32 weiteren Aufnahmen und Warnhinweise beim Import.
- Build, node Tests/start.cjs und separater Sites-Test bestanden. 352 MP3s geprüft. Edge hat alle 32 neuen Dateien dekodiert. Fünf Fragen und Ergebnis bei vier Breiten getestet.
- Offene Punkte: Töne und Natürlichkeit noch nicht fachlich bewertet. Kein Gerätetest auf iOS.

## Version 22 · KI-Audio für eigene Karten · 14.12.2026

- Commit 40572acb4115cd6219f8cbe481963998d422bcfe
- Sites-Version appgprj_6b1d755cad408191af3582150fd3e393~appgver_6a0335ccb2808191b9a16571be952619
- Eigene Sprechtexte als lokalen Auftrag exportieren, mit Kokoro auf Windows erzeugen und je Browser laden.
- Build, node Tests/start.cjs und separater Sites-Test bestanden. Windows-Test mit fünf MP3s. In Edge bei vier Breiten geladen, neu geöffnet und mit allen vier Stimmen abgespielt.
- Offene Punkte: Gerätetest auf iOS, Ausspracheprüfung und Betrieb auf einem neuen PC.

## Version 21 · Übungsrunden und Speicher · 14.12.2026

- Commit 16ee00068d33d00467fdf3f242cf80d2338eff56
- Sites-Version appgprj_6b1d755cad408191af3582150fd3e393~appgver_b5bbd6ad50648191b74093b8c8052f25
- Fällige Richtungen verteilen, freiwillig ohne Bewertung üben, Audioverfügbarkeit und Speicherwarnungen anzeigen.
- Build, node Tests/start.cjs und separater Sites-Test bestanden. Edge bei 320, 390, 768 und 1280 Pixeln. Tests mit fiktiven Karten für Reihenfolge, Wiederholungen und Warnschwellen.
- Offene Punkte: Safari und physische Geräte getrennt prüfen.

## Version 20 · Kokoro-Stimmen A bis D · 14.12.2026

- Commit `4955609ef7f562d9c2047a0bc6d31042f5bfe7db`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_e70c89c069988191b94a3782e85ba4eb`
- 80 feste Texte mit je vier lokal erzeugten Aufnahmen, Stimmenmix und getrennte deutsche Stimme. Tempo von 65 bis 100 Prozent per Wiedergabegeschwindigkeit. Lokale Systemstimme für andere Texte, Online-Ersatz nur nach Auswahl bei eigenen Texten im KI-Modus.
- Build und node Tests/start.cjs bestanden. Private URL und Zugriffsregel bestätigt. Alle MP3s in Edge decodiert. Auswahl, Tempo, Mobilansicht bei 320, 390, 768 und 1280 Pixeln, Speicherung, Pause und Fortsetzen lokal geprüft. D1 und Lernstand unverändert.
- Offen bleiben echte iOS-Geräte, Safari, subjektive Hörprüfung und sprachliche Abnahme der Töne. Die App erzeugt keine neuen KI-Aufnahmen zur Laufzeit.

## Version 19 · Übungsreihenfolge und Auffrischung · 13.12.2026

- Commit `c7ee5466e63160d7aa7a8910af189998374f307b`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_0fa05e5889dc819197d23240ed3ada9d`
- Fällige Richtungen zuerst, danach neue Karten und Auffrischungen von neu nach alt. Zufall innerhalb eines Imports. Erneuter Import und Zusammenführung erhalten den Lernstand. Auch identische Listen lassen sich ohne neue Lektion übernehmen.
- Build und node Tests/start.cjs bestanden. Testdaten für 30 Wiederholungen, erneute Importe, Zusammenführung, Audio, Shadowing, Filter, Abgleich und FSRS. Edge bei 320, 390, 768 und 1280 Pixeln mit Eingaben und JSON-Wiederherstellung geprüft. Private URL und Zugriffsregel bestätigt.
- Offen bleiben echte iOS-Geräte und gleichzeitiger Offline-Betrieb auf PC und iPhone. Bei undatierten Altbeständen ist die Reihenfolge nur näherungsweise bekannt.

## Version 18 · Mandarin-Stimmen · 13.12.2026

- Commit `d4fa79cb4c4a53a20a684b7708f140afa0340bdf`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_d195eebc31348191b3b315941d990a3a`
- Einstellungen mit Namen, Region, lokaler oder Online-Wiedergabe und Hörprobe. Die Auswahl bleibt je Browser gespeichert.
- Build und node Tests/start.cjs bestanden. Edge mit simulierten Stimmen bei 320, 390, 768 und 1280 Pixeln geprüft. Private URL und Zugriffsregel bestätigt.
- Offen bleiben der Klang und die tatsächlich angebotenen Stimmen auf den Zielgeräten, insbesondere iPhone und iPad.

## Version 17 · Mànmàn lái und Navigation in sechs Bereichen

- Commit `eeb6e716eb4e8d9684c3e4acbc44a74e0f7cc68c`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_0a19bf3e4ee08191a7e3895ddee34127`

## Version 16 · Sicherungen, Export und Wortschatzpflege

- Commit `c0844872f78d2915f743c212710b9027a8acbb23`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_744d6646bde88191a5e64e6695e65e94`

## Version 15 · Einzelne Karten anlegen

- Commit `086b06a9f03823cc7a68dbe48842711fb65cbd61`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_c39056633fa8819193807c4c6f44f1be`

## Version 14 · Sprechtraining und Wiederholungslogik

- Commit `0735eb0831f17b5715102ad5f9d309d1094f7393`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_db61eaa6727c8191802a9efb3b8eb929`

## Version 13 · Unterrichtsplaner

- Commit `e700ecbb36c2993aa03cf747c351b45c00e5abdc`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_e128acde566c8191b4f8ef1ec634caf0`

## Version 12 · Tutor-Auswahl und Markierungen

- Commit `d92d8ddb0055ad21b98c3a14e37f448a20e5f905`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_f0d0eb34590c81919ed3848ee1b84c90`

## Version 11 · Tagesplanung

- Commit `0dca1753bb378afd76059970bc51738e7f6f67c8`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_4cef79a486988191bdbf6791d1c2d37c`

## Version 10 · Lektionen und Filter

- Commit `fe1fff9f7b7bb942b891687515c40ea175a7bbd0`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_f7da4030998081919efd3954ce0079d3`

## Version 9 · Lokale Aussprachezuordnung

- Commit `cb1b7726c1e210d3cac1ace433c78c13ccf30fa7`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_ab72ba6302f081919bf997036e18a367`

## Version 8 · Word-Import

- Commit `77a980891146d1992ed5f96380771c30ad0f9a89`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_36bb555a20dc819192a06382377817cc`

## Version 7 · Überarbeitung der Statistik

- Commit `e123646ce64002923a9b75b9bf8d7ebd549f6301`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_0f9bb3619d408191ab5e369f11bbc182`

## Version 6 · Statistik und Lernziele

- Commit `d3333b91e6bdf3327216b5f614420d0bc7fdca72`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_9c353a6ced1c8191992f0222ed924777`

## Version 5 · Bedienung der Audiowiedergabe

- Commit `ffbfc69ee654c8f34d7dac3043d1f93ccc2e987d`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_959fa25819648191916e9a36d9f04bf2`

## Version 4 · Audioanpassungen

- Commit `1af9bcd83742b610c6244e654abc51917481e7fd`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_2ab0782f6a208191b53f30f8fa9cd5d8`

## Version 3 · Audiomodus

- Commit `0dad554e241764a1f01b90901fe77ab923e92e8d`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_fbeab206a43c819187f2c6144bae6e4a`

## Version 2 · Worker, Datenbank und Abgleich

- Commit `c4b36c6529026bd3b56cbb4d1f0702b4030b4e95`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_90bb041d20e48191bb53a5e9fcd99632`

## Version 1 · Erste Projektkonfiguration

- Commit `f3787a5cac87fe14973e63607d293f042c97550c`
- Sites-Version `appgprj_6b1d755cad408191af3582150fd3e393~appgver_15feba5da448819194e2b40f6d91ae53`
