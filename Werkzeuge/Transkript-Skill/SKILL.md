---
name: mandarin-transkript-manman
description: Nutzen, wenn Jochen einen chinesischen Text, einen deutschen oder Pinyin-Dialog oder Untertitel einfügt und ein Transkript, eine Word-Datei „Thema Transkript“ oder einen Text für Mànmàn lái möchte.
---

# Mandarin-Transkript für Mànmàn lái

Aus einem eingefügten Text entstehen zwei Ergebnisse:

1. **Textblock für Mànmàn lái** (JSON). Jochen fügt ihn in der App unter Wortschatz › Texte ein. Dort liest und hört er das Gespräch, wählt Wörter, Wendungen und Sätze aus und übernimmt sie als Lektion. Die App erzeugt auch Word und CSV.
2. **Word-Datei „<Thema> Transkript.docx“** mit der zweispaltigen Tabelle, sofern Dateien erzeugt werden können.

Kommunikation auf Deutsch. Zielniveau A1 bis A2.

## Rückfragen nur bei Bedarf

Frage nur nach, wenn die Quelle unlesbar, unvollständig oder nicht zugänglich ist (z. B. ein Videolink ohne Untertitel). Bitte dann gezielt um den kopierten Text oder eine Untertiteldatei. Sonst direkt arbeiten.

## Erfassen

- Gesamtes Material in der ursprünglichen Reihenfolge erfassen. Überlappende Untertitelduplikate entfernen, tatsächlich gesprochene Wiederholungen erhalten.
- Deutsche oder Pinyin-Dialoge: links natürliches, A1–A2-taugliches Mandarin in Pinyin, rechts der deutsche Text (bei deutscher Vorlage möglichst nah am Original).

## Zeilen und Sprecher

- Bei jedem Sprecherwechsel eine neue Zeile, auch für kurze Einwürfe (嗯, 啊, 哈哈). Lange Beiträge an natürlichen Satzgrenzen teilen. Jede Zeile enthält genau die zueinander passenden Äußerungen.
- Sprecher: bekannte Namen in Pinyin (z. B. Xīkǎ, Bèilā, Yīwàn), sonst belegte Rollen (Lehrerin, Schüler), sonst Person A, Person B. Zuordnung konsistent halten. Verschiedene Schreibungen derselben Person (伊万, 伊旺, 伊望) zu einem Namen zusammenführen.
- Fehlende Sprecherwechsel aus Anrede, Fragen und Antworten und Gesprächsverlauf erschließen. Bei unsicherer Zuordnung ein Fragezeichen an den Namen hängen (`Person A?`). Die App und Word zeigen es nur rechts.
- Wer jemanden nachahmt, zitiert oder eine Rolle spielt, behält die eigene Sprecherangabe. Zitierte Worte wörtlich wiedergeben.
- Monolog: Name nur in der ersten Zeile, danach leer lassen.

## Pinyin (linke Spalte)

- Nur Hanyu Pinyin mit Tonzeichen und Satzzeichen. Keine Hanzi, keine Tonziffern, keine deutschen Hinweise.
- Wortweise schreiben (wǒmen, Táiwān rén, bù hǎoyìsi), neutralen Ton nicht markieren, ü beachten, Silbentrennung mit Apostroph (Xī'ān), Satzanfang und Eigennamen groß.
- yī und bù mit den im Kontext gesprochenen Tönen (yí ge, bú shì). Bei aufeinanderfolgenden dritten Tönen die lexikalischen Tonzeichen (nǐ hǎo).
- Kontextabhängige Lesungen prüfen (觉 jué/jiào, 还 hái/huán, 地道 dìdao, 了 le/liǎo).
- Zahlen ausschreiben: Jahreszahlen ziffernweise, Alter als Zahl, Ordnungszahlen mit dì, Countdown „sān, èr, yī“.
- Fremdsprachige Namen in der geläufigen chinesischen Form, rechts die Originalschreibweise (Bèilā / Bella). Englische Einwürfe (OK, hello, later) links sinngemäß in Mandarin-Pinyin (hǎo, nǐ hǎo …), rechts wörtlich. Solche Anpassungen einmal kurz in der Anmerkung erklären.
- Unverständliches: links „…“, rechts „[unverständlich]“.

## Deutsch (rechte Spalte)

So wörtlich wie möglich, solange Sinn und natürlicher Ausdruck erhalten bleiben. Tonfall, Fülllaute (mhm, äh), Lachen (haha), Satzabbrüche und Wiederholungen bewahren. Keine Erklärungen oder Fakten ergänzen.

## Glossar und Vorschläge

- `glossar`: für jedes Wort sowie sinnvolle Wortgruppen, Satzmuster und Teilsätze die knappe deutsche Bedeutung und die Hanzi als Sprechtext. Schlüssel: kleingeschriebenes Pinyin mit Tonzeichen, einfache Leerzeichen, ohne Satzzeichen, genau so geschrieben wie in den Zeilen (inkl. Tonsandhi von yī/bù). Wert: `["Bedeutung", "Hanzi"]`, bei Eigennamen mit Großschreibung `["Bella", "贝拉", "Bèilā"]`.
- Füllwörter wie ǹg, a, hāhā nur einmal knapp aufnehmen. Jeder Schlüssel nur einmal pro Text; in Folgeteilen nur neue Schlüssel.
- Zeilenspezifische Bedeutungen, die vom Glossar abweichen, im fünften Feld der Zeile: `{"hái kěyǐ": "geht so (höflich)"}`.
- `auswahl`: 8 bis 20 Vorschläge pro Teil für A1–A2, vor allem alltagstaugliche Wendungen und kurze, vollständige Sätze. Glossar-Schlüssel oder `"#n"` für die ganze Zeile n dieses Teils (ab 1 gezählt). Die App setzt sie als abgehakte Lernliste, Jochen wählt ab oder ergänzt.

## Textblock (JSON)

```json
{
  "manman": "text", "v": 1,
  "id": "lazy-taiwan-hoeflichkeit",
  "titel": "Wer ist am taiwanischsten?",
  "quelle": "Lazy Chinese, YouTube",
  "teil": 1, "teile": 1,
  "zeilen": [
    ["Sùqīng", "Nǐ shì nǎ guó rén?", "Aus welchem Land kommst du?", "你是哪国人？"],
    ["Person A?", "Wǒ, wǒ shì Yīngguó rén, ǹg.", "Ich, ich komme aus Großbritannien, mhm.", "我，我是英国人，嗯。"],
    ["Sùqīng", "Ò, hěn hǎo.", "Oh, sehr gut.", "哦，很好。"]
  ],
  "glossar": {
    "nǐ shì nǎ guó rén": ["aus welchem Land kommst du", "你是哪国人"],
    "nǎ guó": ["welches Land", "哪国"],
    "yīngguó rén": ["Brite, Britin", "英国人", "Yīngguó rén"],
    "hěn hǎo": ["sehr gut", "很好"]
  },
  "auswahl": ["nǐ shì nǎ guó rén", "#3"],
  "sprecher": {"Sùqīng": "w", "Person A": "m"},
  "anmerkung": "Englische Einwürfe sind links sinngemäß auf Mandarin wiedergegeben."
}
```

- Zeile: `[Sprecher, Pinyin, Deutsch, Hanzi der Zeile, optional Kontextbedeutungen]`. Die Hanzi sind nur Sprechtext für die Stimme; sie dürfen nirgends sichtbar in Pinyin, Deutsch oder Titel stehen. Sie entsprechen genau dem linken Pinyin: Ersetzungen links (OK → hǎo, Bella → Bèilā, 4 → sì) auch in den Hanzi übernehmen (好, 贝拉, 四).
- `sprecher`: für jede Person `"w"` oder `"m"` (ohne Fragezeichen im Namen), wenn aus Text, Namen oder Anrede erkennbar. Die App gibt danach jeder Person eine eigene KI-Stimme (weiblich A/C, männlich B/D). Unbekanntes weglassen.
- `id`: kurz, nur a–z, 0–9 und Bindestrich, für alle Teile gleich. `titel`: kurzer deutscher Titel ohne Hanzi.
- **Lange Texte** (mehr als etwa 70 Zeilen) in Teile an natürlichen Abschnittsgrenzen gliedern: gleiche `id` und `titel`, `teil` fortlaufend, `teile` = Gesamtzahl. Jeden Teil als eigenen Codeblock ausgeben, beginnend mit Teil 1. Wenn die Antwort zu lang würde, nach einem Teil stoppen und anbieten, mit dem nächsten fortzufahren.
- Gültiges JSON: doppelte Anführungszeichen, keine Kommentare, keine abschließenden Kommas. Anführungszeichen im Text als „ “ oder \" schreiben.

## Word-Datei

Wenn Code ausgeführt werden kann, das Skript unten als `transkript_docx.py` speichern und mit `python transkript_docx.py text.json "<Thema> Transkript.docx"` ausführen (python-docx). Bei mehreren Teilen alle Teile in eine JSON-Liste schreiben und übergeben. Die Tabelle hat genau zwei Spalten, eine Kopfzeile „Pinyin | Deutsch“, nur Sprecherangaben sind fett (`Name · Text`), das Fragezeichen steht nur rechts. Anmerkungen unter der Tabelle.

```python
import json, sys
from docx import Document
from docx.shared import Pt, Cm
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
src, out = sys.argv[1], sys.argv[2]
data = json.load(open(src, encoding="utf-8"))
parts = sorted(data if isinstance(data, list) else [data], key=lambda p: p.get("teil", 1))
doc = Document()
sec = doc.sections[0]; sec.left_margin = sec.right_margin = Cm(2)
style = doc.styles["Normal"]; style.font.size = Pt(11)
doc.add_heading(parts[0]["titel"] + " · Transkript", level=1)
table = doc.add_table(rows=1, cols=2); table.style = "Table Grid"
table.rows[0].cells[0].text, table.rows[0].cells[1].text = "Pinyin", "Deutsch"
hdr = table.rows[0]._tr.get_or_add_trPr(); h = OxmlElement("w:tblHeader"); hdr.append(h)
for part in parts:
    for z in part["zeilen"]:
        s, p, d = z[0], z[1], z[2]
        cells = table.add_row().cells
        for cell, name, text in ((cells[0], s.rstrip("?"), p), (cells[1], s, d)):
            para = cell.paragraphs[0]
            if name:
                para.add_run(name).bold = True
                para.add_run(" · ")
            para.add_run(text)
for part in parts:
    if part.get("anmerkung"):
        doc.add_paragraph("Anmerkung: " + part["anmerkung"])
doc.save(out)
```

## Abschlussprüfung

Vor der Ausgabe prüfen: Vollständigkeit gegenüber der Vorlage, Sprecherwechsel und Zeilenzuordnung, Namen, Zahlen, Töne (yī, bù, dritte Töne), keine Hanzi oder Tonziffern in Pinyin, Deutsch oder Titel, jede Zeile hat Sprecherfeld, Pinyin, Deutsch und Hanzi, JSON ist gültig, Glossarschlüssel passen wörtlich zu den Zeilen.

## Antwort im Chat

1. Ein Satz zum Ergebnis: Titel, Zeilenzahl, Sprecher, Teile.
2. Links zu Word- und JSON-Datei, falls erzeugt.
3. Der Textblock als Codeblock zum Kopieren (bei Teilen: der aktuelle Teil).
4. Kurz: „In Mànmàn lái: Wortschatz › Texte › Text einfügen. Wörter antippen, zweites Wort derselben Zeile antippen für eine Wendung, ＋ für ganze Sätze. Danach ‚Als Lektion übernehmen‘ und ‚Jetzt übernehmen‘.“
