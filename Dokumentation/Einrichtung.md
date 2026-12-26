# Mànmàn lái · Einrichtung

Stand 26.12.2026, App-Version 60. Ausführlich und mit Bildern: [Bedienungsanleitung](Bedienungsanleitung.md) ([PDF](Bedienungsanleitung.pdf)).

## 1. App öffnen
Die App läuft unter **https://wahrkraft.github.io/manman-lai/**. Auf iPhone und iPad in Safari öffnen, „Teilen“ → „Zum Home-Bildschirm“. Die Home-Bildschirm-App hat einen eigenen Speicher: Abgleich und Import dort einrichten, nicht nur in Safari. Nach dem ersten Öffnen mit Netz startet die App auch offline (App, Wörterbuch und feste Aufnahmen liegen dann auf dem Gerät, etwa 9 MB). Neue Versionen sind jeweils ab dem nächsten Start aktiv; der Abgleich holt Offline-Änderungen beim nächsten Netzkontakt nach.

## 2. Daten-Repository (einmalig pro Person)
Jede Person bekommt ein eigenes **privates** Repository, z. B. `manman-lai-daten`. Darin liegen der Lernstand (`lernstand.json` mit Versionsgeschichte), die importierten Texte und die persönlichen KI-Aufnahmen.

Für die KI-Aufnahmen kommt der Inhalt des Ordners `daten-vorlage/` aus dem App-Repository in dieses Repository (`.github/workflows/kokoro.yml` und `werkzeuge/`). Bei einem bestehenden Repository aktualisierst du für Version 58 die Datei `werkzeuge/Kokoro.py` aus der Vorlage. Bewahre die vorhandenen Aufträge, Audiopakete und Zuordnungen auf.

## 3. Schlüssel erstellen (einmalig pro Person)
1. Auf GitHub angemeldet [Fine-grained token erstellen](https://github.com/settings/personal-access-tokens/new) öffnen.
2. Name: `Mànmàn lái`. Ablaufdatum: möglichst lang (z. B. ein Jahr). Danach einfach einen neuen erstellen.
3. Repository access: **Only select repositories** → nur das eigene Daten-Repository.
4. Permissions → Repository permissions → **Contents: Read and write**. Sonst nichts.
5. „Generate token“ und den Schlüssel (beginnt mit `github_pat_`) kopieren.

Den Schlüssel nur in der App eingeben, nicht weitergeben. Er erlaubt nur den Zugriff auf das eine Daten-Repository.

## 4. Abgleich auf jedem Gerät einrichten
In der App: **Einstellungen** → „Abgleich zwischen Geräten“ → GitHub-Konto, Repository und Schlüssel eintragen → „Verbinden“. Oben rechts erscheint danach ein grüner Punkt mit der Uhrzeit des letzten Abgleichs.

Auf weiteren Geräten genauso. Der Lernstand wird beim ersten Abgleich übernommen. Während einer Runde speichert die App jede Bewertung sofort auf dem Gerät und überträgt sie am Rundenende, beim Verlassen der App oder spätestens nach etwa fünf Minuten mit der nächsten Bewertung. Bevor du auf einem anderen Gerät weiterübst, beende die Runde kurz und warte, bis oben rechts wieder der grüne Punkt mit der aktuellen Uhrzeit steht.

## 5. Bisherigen Lernstand übernehmen (einmalig)
Auf **einem** verbundenen Gerät: Einstellungen → „Sicherungen und Export“ → „Sicherung laden“ → die JSON-Datei aus der alten App wählen (z. B. `Pinyin-2026-12-16.json`). Alle Karten, Bewertungen, Lektionen und die Statistik werden übernommen. Die anderen Geräte erhalten den Stand beim nächsten Abgleich.

Hinweis: Die Startkarten der App werden dabei mit dem Import zusammengeführt. Hattest du Startkarten gelöscht, tauchen sie wieder auf und können erneut gelöscht werden.

## 6. KI-Aufnahmen für eigene Karten
**Bei einem Update zuerst laden.** Öffne die App mit Netz, schließe sie und starte sie neu. Wähle auf jedem Gerät **Einstellungen → KI-Audio verwalten → Neue Aufnahmen von GitHub laden**. Das gilt auch für die Home-Bildschirm-App neben Safari. Der Download ordnet ältere Aufnahmen anhand der hinterlegten Lesarten zu. Auch nach einer Korrektur lädst du die neuen Pakete auf jedem Gerät.

**Danach prüfen.** Die Übersicht zählt Karten mit mindestens einer KI-Stimme, Karten mit allen vier Stimmen und Karten ohne Sprechtext. Bei einem fehlenden Sprechtext ergänze zuerst die Aussprache. Bei einem Gespräch findest du die eigene Zählung unter „KI-Stimmen“ im Text.

**Neue Aufnahmen anfordern.** Öffne „Eigene Aufnahmen vorbereiten“, wähle die Stimmen und tippe auf „Auftrag an GitHub senden“. GitHub benötigt etwa eine Sekunde pro Aufnahme. Fertige Teile kannst du bereits laden, während der Rest noch läuft. Zeigt die App übersprungene Auftragszeilen an, prüfe dort die Zeichen und das Pinyin.

**Unter Windows** verwende die aktuelle Fassung von `Werkzeuge/Kokoro.py` mit `KI-Audio.cmd`. Ziehe den gespeicherten Auftrag auf die CMD-Datei. Importiere jedes erzeugte Paket über „Audiopaket laden“. Pakete ohne belegte Lesart musst du neu erzeugen.

## 7. Sicherungen
Jeder Abgleich ist eine Version im Daten-Repository. Unter Einstellungen → „Sicherungen und Export“ lassen sich die 40 jüngsten Versionen wiederherstellen. Zusätzlich gelegentlich „Lernstand als JSON“ herunterladen. Texte, ihre Lernlisten und KI-Aufnahmen sind darin nicht enthalten.

## 8. Bedienung im Überblick
- **Heute:** Tagestraining starten (Reihenfolge: fällige Wiederholungen, vorgezogene Karten, übrige Richtungen gelernter Wörter, dann neue Wörter bis zum Tageslimit, zuletzt freie), „Heute geübt“ (Tagesbilanz: wiederholte und erstmals geübte Aufgaben, jeweils ob sie heute noch einmal kommen oder verschoben wurden, neue Wörter mit Tageslimit, Fortschritt „erledigt · offen“ der heute fälligen Wiederholungen), „Schwere nochmal“ (Nochmal und Schwer der letzten 7 Tage, ohne Bewertung), Tagesziel bis zum Erreichen, „Dein Stapel“ (fällige Wiederholungen der nächsten 7 Tage, jede Richtung einzeln; ein Lerntag beginnt um 5:00 Uhr, bis 4:59 Uhr zählt alles zum Vortag; Karten mit Tagesabstand sind ab 5:00 Uhr fällig und sofort übbar; dunkelgrün Wiederholungen, hellorange erste Wiederholungen frisch gelernter Karten; graue Säule „Später“ für alles, was erst nach 7 Tagen fällig ist; „Nächste 10 wiederholen“ nimmt echte Wiederholungen zuerst und zählt nur, was jetzt startbar ist; sonst steht dort die Uhrzeit der nächsten Aufgabe), „Unterricht planen“.
- **Üben:** alle Übungsarten in Gruppen. Welche Wörter zuerst drankommen, steuerst du im Wortschatz mit „Vorziehen“.
- **Texte (Wortschatz › Texte):** Den Textblock aus Claude einfügen und „Text übernehmen“. Im Text ein Wort antippen (Bedeutung), ein zweites Wort derselben Zeile antippen (Wendung), ＋ für den ganzen Satz, ▶ zum Hören, „Alles abspielen“ für das ganze Gespräch. Unten in der Lernliste stehen Vorschläge, schon geübte Wörter fehlen dort. Auswählen und „Als Lektion übernehmen“, dann „Jetzt übernehmen“. Gibt es zum Text schon eine Lektion, steht bei Wörtern darin „in der Lektion“; neu angetippte Wörter kommen mit „Neue Wörter zur Lektion hinzufügen“ und „Jetzt übernehmen“ in dieselbe Lektion („Zur Lektion … hinzufügen“ ist vorgewählt). Karten, die schon in der Lektion sind, bleiben dabei unverändert. Im Text sind Wörter der Lektion hellblau hinterlegt; blau unterstrichene kommen nur in einer Wendung oder einem Satz der Lektion vor. Word-Transkript und CSV unter „Dateien“. KI-Stimmen je Person über „KI-Stimmen anfordern“ und nach 5 bis 20 Minuten „Neue Aufnahmen laden“. In Wörter führt „Im Text zeigen“ zur Zeile im Gespräch. Über dem Text sucht das Suchfeld Pinyin (auch ohne Tonzeichen) oder Deutsch; ‹ › bzw. Enter springen von Fundstelle zu Fundstelle, ▶ spielt sie ab.
- **Wortschatz:** Umschalter Lektionen, Wörter, Wörterbuch. Ein Wort oder eine Lektion antippen öffnet die Aktionen, darunter „Vorziehen“ und „Trainieren“. Neu anlegen und Importieren über das Plus oben rechts. In der Importvorschau zeigt „Gleiches Pinyin“, dass es das Wort schon gibt: Wähle „Zusammenführen“ (bisherige oder neue Übersetzung) oder „Als eigene Karte anlegen“. Bei gleichem Wort ist das Zusammenführen vorgewählt. Doppelte Karten räumst du über ••• › „Wortschatz prüfen“ auf: Häkchen und bleibende Übersetzung je Paar prüfen, dann unten „… Paare zusammenführen“. „Getrennt lassen“ merkt sich verschiedene Wörter dauerhaft, „Zurücknehmen“ macht das letzte Zusammenführen auf diesem Gerät rückgängig.
- **Fortschritt:** Umschalter Woche, Monat, Stärken, Erfolge, Jahr. „Monat“ zeigt die Wortschatz-Kurve mit Prognose und den Monatsrückblick (‹ › für frühere Monate). „Erfolge“ zeigt die Meilensteine in Stufen (Reihe antippen für alle Stufen mit Datum), besondere Momente und die Serien. Eine Woche zählt für die Wochenserie, wenn du an mindestens 5 von 7 Tagen übst; Ruhetage zählen mit.
- **Übungskarte:** Vollbild. Oben ✕ zum Beenden und ••• für „Für Tutor merken“ und „Zurückstellen“ (ein Tipp daneben oder nochmals auf ••• schließt das Menü ohne Auswahl, am PC auch Esc); unten „Lösung zeigen“ und die Bewertung. Nach der Lösung zeigt „Beispiele“ Sätze aus deinen Texten und andere Karten mit demselben chinesischen Wort; „Zurück zur Übung“ führt ohne Verlust zur Karte zurück. Bewerte danach, wie gut du vor dem Nachschlagen geantwortet hast. Falsch getippt? „Zurück“ oben links auf der nächsten Karte oder „Letzte Bewertung zurücknehmen“ am Rundenende macht die letzte Bewertung rückgängig, solange sie noch nicht abgeglichen ist.
- **Einstellungen (Zahnrad):** Stimmen und Tempo, KI-Audio, Tagesziel (Karten oder Minuten und Tageslimit für neue Wörter, Standard 10, auch „Kein Limit“; gilt nur im Tagestraining; dazu bis zu zwei Ruhetage pro Woche, an denen die Serie nicht reißt), Anzeige (Ansicht hell, dunkel oder wie das Gerät, dazu die Schriftgröße; gilt je Gerät), Abgleich und Speicher, Sicherungen. Der Punkt oben rechts zeigt den Abgleich: grün synchronisiert, blau läuft oder steht noch aus (etwa ohne Netz; „Texte offen“: nur die Texte fehlen noch), gelb nur lokal, rot prüfen.

## Für Familienmitglieder
Alle nutzen dieselbe App-Adresse. Jede Person braucht nur ein eigenes privates Daten-Repository und einen eigenen Schlüssel (Schritte 2 bis 4). Ein eigenes GitHub-Konto ist sinnvoll; alternativ kann das Daten-Repository auch in Jochens Konto liegen.
