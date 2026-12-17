# Mànmàn lái · Technik

## Vom Quellcode zur Seite
`app/index.html` enthält die Basisoberfläche. `app/build.cjs` fügt Styles und Module in fester Reihenfolge ein und schreibt nach `app/dist/`:
- `index.html` (gesamte App, ca. 300 KB)
- `mandarin-v1.txt` (Wörterbuch Pinyin → Hanzi für die lokale Aussprachezuordnung, aus `model.txt`)
- `voice/1/A0.mp3 … D87.mp3` (352 feste Kokoro-Aufnahmen, Texte in `kokoro/lines.json`)

Alle Pfade sind relativ, damit die Seite unter `/manman-lai/` funktioniert.

## Wo Änderungen hingehören
design.js/design.css: Rahmen und Einstellungen. layout.js/layout.css: ruhiges Layout (Vollbild-Übungen `focusViews`, Hauptseiten `tabRoots`, Laufleiste `runBar`), wird als letztes Stylesheet geladen. wortschatz.js: Wortschatz-Ansichten, seitenweise Listen (`shown`, `more`), Vorziehen (`pullForward`, setzt `revisitAt`). home.js: Startseite (`dashboard`, `homeStats`), „Schwere nochmal“ (`hardTasks` aus den Sitzungsereignissen der letzten 7 Tagen) und Übungsseite (`practice`). Die frühere Kartenauswahl (`scope`, `tag`) wird nur noch für Lektionsrunden gesetzt und auf Heute und Üben zurückgesetzt. settings.js: Einstellungen mit Unterseiten (`prefSound`, `prefAudio`, `prefDisplay`, `prefSync`). stats.js: Fortschritt mit Umschalter (`statTab`, `statSwitch`). daily.js, memory.js, fsrs.js: Planung. Reihenfolge in `orderedCards` (lessons.js) über `tier`: fällig (kind 0), vorgezogen/aufgefrischt (1), andere Richtung gelernter Wörter (4), nie gezeigt (3), frei (2). Tageslimit für neue Wörter in daily.js: `newLimit` (aus `db.goal.fresh`, Standard 10, `null` = kein Limit), `newToday` (Wörter mit erster Bewertung heute laut `db.sessions`, alle Richtungen höchstens 2 Wiederholungen), `newAllowance`; `dailyPlan` kürzt kind-3-Karten darauf. audio.js, studio.js, recordings.js, personal.js: Ton, Aufnahme, KI-Stimmen. stats.js, coach.js: Auswertung. tutor.js, planner.js: Unterrichtsauftrag. word.js, importer.js, single.js, convert.js: Karten und Import. vault.js: Sicherungen und Export. sync.js: lokale Speicherung, Zusammenführung, Abgleich. github.js: GitHub-Anbindung. texte.js/texte.css: Bereich Texte (`texts`, `textView`), Prüfung des Textblocks (`checkPart`), Auswahl (`textEntry`, `addEntry`), Übernahme über die Importvorschau (`textToLesson`, `linkText` in `add`), Word (`textDocx`), CSV (`textCsvData`) und Abgleich (`textSync`). KI-Stimmen je Person (`textCodes`, `textAudioItems`, Wiedergabe über `u.aiCode` in `playSpeech`), Sprung von der Karte (`textFind`, `textJump`). Suche im Text (`textSearch`, `textHit`, `textHitPlay`; Vergleich über `textFoldMap` ohne Tonzeichen, bei Pinyin auch ohne Leerzeichen und Satzzeichen, mit Rückabbildung auf die Originalstellen für die Markierung).

## Datenpfad
- Lokal: `localStorage['pinyinTalk1']` (gesamter Lernstand), Geräteeinstellungen unter `manman-*`, eigene KI-Aufnahmen in IndexedDB `manman-audio-v1`.
- Abgleich (`github.js`): Datei `lernstand.json` = `{rev, data}` im privaten Daten-Repository über die Contents-API. Schreiben nur mit aktuellem Blob-SHA (Konflikt → erneut lesen, zusammenführen, schreiben). Änderungen werden 3 Sekunden gesammelt, beim Verlassen der Seite sofort gesendet. Abfrage alle 15 Sekunden mit ETag (304 zählt nicht gegen das API-Limit).
- Versionen: Jeder Schreibvorgang ist ein Commit. „Wiederherstellen“ liest die Datei an diesem Commit, vergibt eine neue Epoche und schreibt sie als neue Version. Andere Geräte übernehmen den Stand wegen der neuen Epoche vollständig.
- Zugangsdaten: `localStorage['manman-github']` = `{owner, repo, token}` je Gerät.
- Texte: `localStorage['manman-texte']` = `{id: {titel, quelle, gesamt, teile, liste, sha, dirty}}`, getrennt vom Lernstand. Abgleich über `texte/<id>.json` (`{manman:'text', v:1, id, titel, quelle, gesamt, teile}`) mit Blob-SHA; Teile beider Seiten werden zusammengeführt, Entfernen löscht die Datei. Die Lernliste (`liste`) wird nicht abgeglichen. Lektionen verweisen über `lessons[id].text` auf ihren Text.
- Textblock (Eingabe): `{manman:'text', v:1, id, titel, quelle, teil, teile, zeilen:[[Sprecher, Pinyin, Deutsch, Hanzi, {Kontext}]], glossar:{schlüssel:[Bedeutung, Hanzi, Schreibung]}, auswahl:[schlüssel | "#n"], anmerkung}`. Hanzi dienen nur als Sprechtext.

## KI-Audio
Die App legt Aufträge (`manman-request-1`) unter `audio/auftraege/` im Daten-Repository ab. Die Action `kokoro.yml` (aus `daten-vorlage/`) lädt Kokoro 1.1-zh ONNX (Revision fest, im Cache), führt `werkzeuge/Kokoro.py` aus und legt Pakete (`manman-audio-1`) unter `audio/pakete/` ab. Die App lädt neue Pakete per Blob-SHA und merkt sich geladene Pakete je Gerät.

## Unterschiede zur ChatGPT-Site (v27)
Ersetzt wurden: Anmeldung über das ChatGPT-Konto, Worker mit D1-Datenbank (`/api/state`, `/api/backups`), Auslieferung von Wörterbuch und MP3s über den Worker. Der übrige Code ist unverändert übernommen.
