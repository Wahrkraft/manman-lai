# Mànmàn lái · Technische Dokumentation

Stand 26.12.2026, App-Version 61. Statische Web-App ohne Server und ohne Laufzeit-Abhängigkeiten, veröffentlicht über GitHub Pages. Der Lernstand liegt im Browser und auf Wunsch in einem privaten GitHub-Repository.

## Vom Quellcode zur Seite

`app/index.html` enthält die Basisoberfläche. `app/build.cjs` fügt Styles und Module in fester Reihenfolge ein und schreibt nach `app/dist/`:

- `index.html`: gesamte App, gut 420 KB
- `mandarin-v1.txt`: Wörterbuch Pinyin → Hanzi für die lokale Aussprachezuordnung, aus `model.txt` und `lexikon-ergaenzung.txt`
- `voice/1/A0.mp3 … D87.mp3`: 352 feste Kokoro-Aufnahmen (88 Texte × 4 Stimmen), Texte und Lesarten in `kokoro/lines.json` und `kokoro/pinyin.json`
- `icons/` und `manifest.webmanifest`: App-Symbol und Angaben für den Home-Bildschirm
- `sw.js`: Offline-Start

Alle Pfade sind relativ, damit die Seite unter `/manman-lai/` funktioniert. Neue Module müssen in `build.cjs` eingetragen werden. Alle Module teilen sich ein Skript, deshalb bricht der Build ab, wenn eine Funktion auf oberster Ebene zweimal definiert ist.

### Offline-Start

`sw.js` entsteht aus der Vorlage `app/sw.js`, mit der Liste aller Dateien des Builds und einer Version aus deren SHA-256-Prüfsumme.

- Installieren lädt alle Dateien in den Cache `manman-<Version>` und übernimmt sofort (`skipWaiting`, `clients.claim`). Die laufende Seite behält ihren Code, der nächste Start nutzt die neue Version, alte Caches werden gelöscht.
- Abrufe innerhalb des App-Bereichs kommen aus dem Cache (Seitenaufrufe immer als `./`), Range-Anfragen für Audio werden als 206 beantwortet. Andere Adressen (GitHub-API) gehen ungefiltert ans Netz.
- Angemeldet wird er in `offlineSetup()` (`sync.js`) nur bei `isSecureContext`.

### Testen und veröffentlichen

- `node Tests/start.cjs` (Node 22 oder neuer) baut die App in einem temporären Ordner und führt `Tests/pruefung.mjs` aus: nachgebildete GitHub-API, nur fiktive Testdaten.
- Änderungen laufen über Pull Requests. Ein Push auf `main` startet `.github/workflows/pages.yml`: Tests, Build, Veröffentlichung auf GitHub Pages.

## Wo Änderungen hingehören

| Bereich | Dateien |
|---|---|
| Rahmen, Einstellungen | `design.js`, `design.css`, `settings.js` (Unterseiten `prefSound`, `prefAudio`, `prefDisplay`, `prefSync`) |
| Dunkle Ansicht | `farben.cjs` (Berechnung beim Bauen), `dunkel.css` (Ausnahmen), `applyTheme` im Kopf von `index.html` |
| Ruhiges Layout | `layout.js`, `layout.css`: Vollbild-Übungen `focusViews`, Hauptseiten `tabRoots`, Laufleiste `runBar`, Schließen offener Menüs (`menuShade`, `shutMenu`) |
| Rücksprung zwischen Menüs | `menus.js` |
| Startseite, Übungsseite | `home.js` |
| Planung | `daily.js`, `lessons.js`, `memory.js`, `fsrs.js` |
| Letzte Bewertung zurücknehmen | `undo.js` |
| Wortschatz-Ansichten | `wortschatz.js` |
| Karten und Import | `word.js`, `importer.js`, `single.js`, `convert.js`, `care.js` |
| Doppelte Karten | `doppelte.js`, `doppelte.css` |
| Texte | `texte.js`, `texte.css` |
| Beispiele in der Übung | `beispiel.js`, `beispiel.css` |
| Ton, Aufnahme, KI-Stimmen | `audio.js`, `studio.js`, `recordings.js`, `personal.js` |
| Fehlerrunde, Tonübungen | `tone.js` |
| Auswertung, Motivation | `stats.js`, `coach.js`, `motivation.js`, `motivation.css` |
| Unterrichtsauftrag | `tutor.js`, `planner.js`; der Text mit den sechs Regeln steht in `lessonPrompt` (`stats.js`) |
| Sicherungen und Export | `vault.js` |
| Speicherung und Abgleich | `sync.js`, `github.js` |

`layout.css` legt das ruhige Layout über `design.css`. Die Reihenfolge der Stylesheets steht in `build.cjs`.

### Dunkle Ansicht

- `farben.cjs` ersetzt beim Bauen jede Farbe (`#rrggbb`, `#rgb`, `white`) in Hintergründen, Rahmen, Schrift und SVG-Flächen durch eine Variable wie `--bg-e5efeb` und berechnet den dunklen Wert: helle Flächen werden dunkel, dunkle Schrift wird hell, der Farbton bleibt. Neue Farben schreibst du wie bisher als normale Farbe ins CSS.
- Feste Ausnahmen stehen in `fest` (`farben.cjs`), alles Übrige für die dunkle Ansicht in `dunkel.css`. Farben in `style`-Attributen aus JavaScript werden nicht umgerechnet.
- `applyTheme()` setzt die Klasse `dark` am `<html>`-Element schon vor dem ersten Zeichnen, dazu `theme-color`. Die Auswahl steht in `manman-theme` (leer = hell, `dark`, `auto`).

## Lerntag und Planung

### Lerntag

Ein Lerntag beginnt um 5:00 Uhr Ortszeit (`index.html`): `dayStartHour=5`, `dayOf(t)` liefert das Datum des Lerntags (vor 5:00 Uhr der Vortag), `dayStart(tag)` den Zeitpunkt 5:00 Uhr, `today()=dayOf()`. Alle Tagesschlüssel (`db.sessions`, `db.log`), die Tagesgrenzen in `weekSplit` und `nextWeek`, `dayEnd` und `watchPlan` richten sich danach.

### Fälligkeit

`dueAt(s)` (`lessons.js`): bei `days>=1` gilt `dayStart(dayOf(s.due))`, sonst `s.due`. Genutzt in `orderedCards`, `weekSplit`, `nextWeek`, `watchPlan` und `recordRating`. Gespeicherte Termine bleiben unverändert.

### Reihenfolge

`orderedCards` (`lessons.js`) sortiert über `tier`:

| Rang | Art (`kind`) | Bedeutung |
|---|---|---|
| 1 | 0 | fällig |
| 2 | 1 | vorgezogen oder aufgefrischt |
| 3 | 4 | andere Richtung eines gelernten Worts |
| 4 | 3 | nie gezeigt |
| 5 | 2 | frei |

Zurückgestellte Karten (`kind` 5) kommen erst, wenn sonst nichts übrig ist. `spaceReviews` hält Richtungen derselben Karte auseinander.

### Tageslimit für neue Wörter

`daily.js`: `newLimit` (aus `db.goal.fresh`, Standard 10, `null` = kein Limit), `newToday` (Wörter mit erster Bewertung heute laut `db.sessions`, frühere Kennungen über `aliasMap`; kennt eine Richtung mehr Wiederholungen als heute aufgezeichnet, ist die Aufzeichnung unvollständig und das Wort zählt nicht als neu), `newAllowance`. `dailyPlan` kürzt die nie gezeigten Karten darauf.

### Vorziehen

`pullForward` (`wortschatz.js`) setzt `revisitAt`. Lange Listen zeigt der Wortschatz seitenweise (`shown`, `more`).

### Bewertung zurücknehmen

`undo.js`: `noteRating` merkt sich den Stand vor der Bewertung, `undoRating` stellt ihn wieder her. `forgetRating` läuft in `sync` vor dem Senden, weil `merge` immer die neuere Bewertung übernimmt.

## Startseite

- `dashboard` und `homeStats`: Der Stapel kommt aus `weekSplit` mit `real` und `fresh` je Tag und `later` für Aufgaben nach den 7 Tagen. `open` zählt, was davon jetzt fällig ist, `next` ist der nächste Termin heute. Der Knopf richtet sich nach `dueTasks`, derselben Auswahl wie in `dueStart`. „Sicher“ kommt aus `safeNow`.
- Tagesbilanz `todayReport` und `reportPanel` aus `db.sessions`: `done` sind heute bewertete Wiederholungen, die jetzt auf einem späteren Tag liegen, `open` entspricht „Heute“ im Stapel.
- Ereignis: `[id, Richtung, Bewertung, Audiomodus, Ergebnis]`. Das Ergebnis (0 bleibt heute, 1 verschoben) setzt `recordRating` nach `schedule` über den Rückgabewert von `mark`.
- „Schwere nochmal“: `hardTasks` aus den Sitzungsereignissen der letzten 7 Tage.
- `audioSettled` (`recordings.js`) zeichnet Heute neu, wenn sich `audioSignature` (KI-Stimme, Mandarin-Stimmen des Geräts) seit dem letzten `weekSplit` geändert hat.
- Die frühere Kartenauswahl (`scope`, `tag`) wird nur noch für Lektionsrunden gesetzt und auf Heute und Üben zurückgesetzt.

## Karten, Import und doppelte Karten

### Gleiches Pinyin beim Import (`care.js`)

- `twins` sucht Karten mit gleichem `pinKey` (`cleanTerm` ohne Leerzeichen). `sameWord` vergleicht die Hanzi des Sprechtexts (`hanOnly`), sonst deutsche Wörter (`meaningWords`).
- `twinDefault` liefert den Vorschlag `<skillId>:keep|new` oder leer, `twinChoice` die Auswahl `#twin<n>` in `renderPending`.
- `importInto` führt in `add` zusammen. Bei `new` wie bei `update`: `rememberHistory`, `db.gone` für das alte Paar, alte Fassung in `variants`.
- `issues` beschriftet Paare mit `sameWord` und sortiert wahrscheinliche Dubletten nach vorn.

### Gesammelt zusammenführen (`doppelte.js`)

- `duplicates` arbeitet über `pinKey` und `hanOnly`, Vorauswahl `sureTwins`, bleibende Karte `fuller`. Die Auswahl `twinPicks` liegt nur im Arbeitsspeicher, `mergeChosen` führt aus.
- `absorb` legt zwei Karten zusammen und wird auch von `joinCards` (`care.js`) genutzt. Nur `joinCards` ruft danach `prioritize` auf.
- Getrennte Paare stehen in `db.apart` = `{"<ID>-<ID>":{on,t}}` (kleinere `skillId` zuerst, `aliases` zählen mit). `mergeApart` übernimmt den neueren Eintrag.
- `undoMerge` stellt die Karten aus `localStorage['manman-zusammengefuehrt']` (letzte fünf Durchgänge) über `splitCard` wieder her und schreibt bei eingerichtetem Abgleich eine neue Epoche.

### Sprechtexte

`speechFixes` und `fixSpeech` (`sync.js`) berichtigen bekannte falsche Sprechtexte in `upgrade` und `merge`. Die richtigen Einträge stehen in `extras` (`convert.js`).

## Texte

- Ansichten `texts` und `textView`, Prüfung des Textblocks in `checkPart`, Auswahl über `textEntry` und `addEntry`.
- Markierung beim Lesen: `textMarks` liefert je Zeile die Wörter aus allen Lektionen mit `text===id`, `known` für eigene Karten und `part` für Teile von Wendungen und Sätzen. Verglichen wird das Pinyin mit Tönen. Der Sprechtext trennt gleich klingende Wörter, wenn er im Text vorkommt; stimmen Silben- und Zeichenzahl der Zeile überein, sogar stellengenau (`textSyllables`). Wörter aus Wendungen gelten im ganzen Text als `part`, angehängtes -le, -guo, -zhe und -men wird abgetrennt (`textEndings`).
- Übernahme über die Importvorschau: `textToLesson`, `linkText` in `add`. Besteht schon eine Lektion des Textes (`textLesson`), schickt `textToLesson` nur Einträge, die `textKnown` nicht schon darin findet, und `renderPending` bietet `#joinLesson` für `textTarget()` an. `add` hängt dann an die vorhandene Lektion an, priorisiert nur Karten, die noch nicht darin sind, erhöht `summary` und setzt `lessons[id].t`.
- `sameEntry` entscheidet in Lernliste und Lektion, ob zwei Einträge dasselbe Wort sind: gleiches Pinyin und gleiche Hanzi, ohne Sprechtext gemeinsame deutsche Wörter. Das Glossar eines Textblocks kennt je Pinyin nur ein Wort; gleich klingende Wörter lassen sich darin nur über ganze Zeilen unterscheiden.
- `suggest` lässt beim Einfügen Vorschläge weg, die laut `practisedCheck` schon geübt sind.
- Export: Word (`textDocx`) und CSV (`textCsvData`). Abgleich: `textSync`.
- KI-Stimmen je Person: `textCodes`, `textAudioItems`, Wiedergabe über `u.aiCode` in `playSpeech`. Sprung von der Karte: `textFind`, `textJump`.
- Suche: `textSearch`, `textHit`, `textHitPlay`. Der Vergleich läuft über `textFoldMap` ohne Tonzeichen, bei Pinyin auch ohne Leerzeichen und Satzzeichen, mit Rückabbildung auf die Originalstellen für die Markierung.

### Textblock (Eingabe)

```
{manman:'text', v:1, id, titel, quelle, teil, teile,
 zeilen:[[Sprecher, Pinyin, Deutsch, Hanzi, {Kontext}]],
 glossar:{schlüssel:[Bedeutung, Hanzi, Schreibung]},
 auswahl:[schlüssel | "#n"], sprecher:{Name:'w' | 'm'}, anmerkung}
```

Hanzi dienen nur als Sprechtext. `sprecher` steuert die Stimmenverteilung. Den Block erzeugt der Claude-Skill in `Werkzeuge/Transkript-Skill/`.

### Beispiele in der Übung (`beispiel.js`)

`exampleButton` steht in `card`, das Blatt `exampleSheet` im Element `#exSheet` der Kartenseite, geschlossen wird mit `exampleClose`. `exampleHits` sucht über die Hanzi des Sprechtexts (`exHan`) in allen Textzeilen und Karten, ohne Sprechtext über Pinyin mit Tonzeichen (`exSpan`); `exMarkup` markiert das Wort im Pinyin. Das Blatt ändert keine Seite (`page`), daher bleiben `queue`, `run` und die aufgedeckte Lösung erhalten. `exClock` hält die Übungsuhr an (`tick(false)`, auch im `visibilitychange`-Handler).

## Speicherung und Abgleich

### Auf dem Gerät

| Ort | Inhalt |
|---|---|
| `localStorage['pinyinTalk1']` | gesamter Lernstand |
| `localStorage['manman-github']` | Zugang `{owner, repo, token}` je Gerät |
| `localStorage['manman-texte']` | Texte `{id: {titel, quelle, gesamt, teile, liste, sha, dirty}}`, getrennt vom Lernstand |
| `localStorage['manman-zusammengefuehrt']` | letzte Sammelzusammenführungen zum Zurücknehmen |
| weitere `manman-*`, `audioPrefs` | Geräteeinstellungen (Stimme, Ansicht, Schrift, Audiomodus) |
| IndexedDB `manman-audio-v1` | eigene KI-Aufnahmen |

### Abgleich (`github.js`, `sync.js`)

- Datei `lernstand.json` = `{rev, data}` im privaten Daten-Repository über die Contents-API. Schreiben nur mit aktuellem Blob-SHA. Bei einem Konflikt: erneut lesen, zusammenführen (`merge`), schreiben.
- Änderungen werden 3 Sekunden gesammelt, während einer Runde (`run`) höchstens alle 5 Minuten (`roundGap`, `saveDelay`) und am Rundenende nach 10 Sekunden (`undoGap`) gesendet, beim Verlassen der Seite sofort.
- Außerhalb von Runden Abfrage alle 15 Sekunden (`autoSync`): `ghCurrent` liest nur die Ordnerliste `/contents` mit ETag (304 zählt nicht gegen das API-Limit). `ghRead` lädt den Lernstand erst, wenn sich der Blob-SHA gegenüber `ghCache` geändert hat. `ghCache.old` fängt eine kurz nach dem Schreiben noch veraltete Liste ab.
- Die Speicheranzeige rechnet mit 18.000.000 Byte (`syncSize`) und warnt ab 70, 85 und 95 Prozent.

### Versionen und Wiederherstellung

Jeder Schreibvorgang ist ein Commit. „Wiederherstellen“ liest die Datei an diesem Commit, vergibt eine neue Epoche und schreibt sie als neue Version. Andere Geräte übernehmen den Stand wegen der neuen Epoche vollständig.

### Texte im Abgleich

Abgleich über `texte/<id>.json` (`{manman:'text', v:1, id, titel, quelle, gesamt, teile}`) mit Blob-SHA. Entfernen löscht die Datei.

- `eigen` hält bis zur Übertragung fest, welche Teile hier geändert wurden, jeweils mit der letzten gemeinsamen Fassung. `fromRemote` übernimmt alle übrigen Teile aus dem Repository. Fehlt `eigen` bei `dirty` (Änderungen von vor Version 56), gelten alle Teile als geändert.
- Wurde derselbe Teil auch auf dem anderen Gerät geändert, gilt die zuletzt gesendete Fassung. `doppelt` löst den Hinweis im Text aus, die andere Fassung bleibt in der Git-Historie.
- `textSync` wiederholt den Durchgang `textPass` bei veralteter Dateiversion (409, 422) höchstens dreimal. Ein Fehler bei einem Text hält die anderen nicht auf.
- `textFailed` und `textOpen` steuern die Anzeige: `statusText` zeigt „Texte offen“, `textSyncBox` den Hinweis mit „Erneut versuchen“. Den letzten vollständigen Abgleich hält `manman-textSync` fest. `autoSync` sendet offene Texte höchstens einmal je Minute erneut.
- `sent` und `old`: In der ersten Minute nach dem Senden ersetzt eine noch veraltete Dateiliste von GitHub den eigenen Stand nicht.

 Die Lernliste (`liste`) wird nicht abgeglichen. Lektionen verweisen über `lessons[id].text` auf ihren Text.

## Motivation

Meilensteine, Serien, Kurve und Monatsrückblick (`motivation.js`) werden aus `sessions`, `log` und den Kartenständen berechnet. Neu gespeichert werden nur:

- `goal.rest`: Ruhetage, Wochentage 0 = Sonntag bis 6, höchstens zwei. Abgleich mit dem Tagesziel über `goal.t`.
- `snap`: `{Datum: Anzahl sicherer Wörter}`, nach jeder Runde und beim Öffnen des Fortschritts. `mergeStats` nimmt je Tag das Maximum.

„Sicher“ wie unter „Dein Wortschatz“: alle bewerteten Richtungen mindestens 7 Tage Abstand, Sprechen bewertet, bei Audiokarten auch Hören, oder als beherrscht markiert.

## KI-Audio

1. Die App legt Aufträge (`manman-request-1`) unter `audio/auftraege/` im Daten-Repository ab. `requestParts` (`personal.js`) teilt große Aufträge in Dateien zu höchstens 800 Aufnahmen (`…-Teil-01.json` usw.), weil der Runner gut eine Sekunde pro Aufnahme braucht.
2. Die Action `kokoro.yml` (aus `daten-vorlage/`) lädt Kokoro 1.1-zh ONNX (Revision fest, im Cache), führt `werkzeuge/Kokoro.py` aus und legt Pakete (`manman-audio-2`) unter `audio/pakete/` ab. Sie speichert jeden fertigen Auftrag sofort (Commit und Push je Auftrag), holt vor dem Start den neuesten Stand und läuft bis 350 Minuten.
3. Die App lädt neue Pakete per Blob-SHA und merkt sich geladene Pakete je Gerät (`pullPacks`).

### Zuordnung und Abgleich

`audioKey` bildet den Schlüssel als JSON-Array aus Stimmcode, Sprechtext und normalisiertem Pinyin. In IndexedDB bleibt die Datenbank `manman-audio-v1` bestehen. Der neue Merker `manman-packs-v2` ist unabhängig von der früheren Downloadliste. Beim ersten Laden verarbeitet die App zuerst die älteren Pakete mit belegter Zuordnung und anschließend die neuen Pakete.

`requestLines` und `textAudioItems` fassen nur gleiche Sprechtexte mit gleicher Lesart zusammen. Bei Texten richtet sich die benötigte Stimme nach der sprechenden Person. Beim Abgleich gleichnamiger Karten schützt der Änderungszeitpunkt einen neueren Sprechtext vor älteren lokalen Kopien.

### Einzelne Aufnahmen ersetzen

Eine neue Aufnahme ersetzt nur die Kombination aus Stimme, Sprechtext und Pinyin. Die App vereinheitlicht Unicode und Großschreibung und entfernt Leerzeichen und Satzzeichen. Tonzeichen bleiben erhalten.

Nach dem Update auf jedem Gerät unter **Einstellungen → KI-Audio verwalten → Neue Aufnahmen von GitHub laden** die neuen Zuordnungen einmal einlesen. Für ältere Pakete enthält die optionale private Datei `audio/pakete/Lesarten-v1.json` die Zuordnungen aus den Aufträgen. Der Typ ist `manman-readings-1`. Unter `packs` steht je Blob-SHA eine Zuordnung von Stimme plus Sprechtext zu Pinyin. Ein leerer Eintrag kennzeichnet ein vollständig ersetztes Paket. Ohne belegte Lesart überspringt die App alte Aufnahmen. Lokale Altdateien ohne Zuordnung bitte neu erzeugen.

Bei einer abgelehnten Zeile erzeugt Kokoro neben den erfolgreichen Aufnahmen eine Datei mit der Endung `-Audio-Fehler.json`. Die App zeigt beim Laden die Zeilennummer im Auftrag und den Grund an. Die Tonwechsel für 一 und 不 hängen vom Zeichen und seiner Umgebung ab. So behält 医 in 医院 (yīyuàn) seinen ersten Ton. Der Generator prüft die möglichen Lesarten eines Zeichens gegen das Pinyin. Er unterstützt auch 嗯, 哼, BBC und Lazy Chinese. Für ausgewählte Einzelsilben bestimmt er die Schnittstelle nach einer Trägersilbe aus den vom Modell gelieferten Lautdauern.

- Einträge haben die Form `[Stimme, Sprechtext, Pinyin, MP3 als Base64]`. `storeAudioPack` nimmt nur MP3-Daten an, die direkt mit einem MPEG-Frame beginnen. Ein ID3-Kopf muss vorher entfernt werden.
- Bei festen Aufnahmen bestimmen `kokoro/lines.json` und `kokoro/pinyin.json` zusammen die Lesart. Eine abweichende Lesart kann ein eigenes persönliches Paket erhalten.
- Kokoro spricht manche einzeln stehende Silben mit falschem Anlaut. Bei zhǐ half es, die Silbe aus einem Wort (dìzhǐ) herauszuschneiden (22.12.2026).

## Dokumentation erzeugen

`node Dokumentation/Quellen/erzeugen.cjs` baut die App, nimmt die Bilder für die Bedienungsanleitung mit einem erfundenen Lernstand auf und erzeugt beide PDFs aus `Bedienungsanleitung.md` und `Technik.md`. Voraussetzungen sind Playwright mit Chromium und Pandoc. Mit `--nur-pdf` bleiben die Bilder unverändert. Nach Änderungen an der Bedienung erneut ausführen.

## Unterschiede zur ChatGPT-Site (v27)

Ersetzt wurden beim Umzug (Version 28): Anmeldung über das ChatGPT-Konto, Worker mit D1-Datenbank (`/api/state`, `/api/backups`), Auslieferung von Wörterbuch und MP3s über den Worker. Der übrige Code wurde damals unverändert übernommen und seitdem weiterentwickelt, siehe [Versionshistorie](Versionshistorie.md).
