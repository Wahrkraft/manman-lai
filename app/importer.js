let pending=[],previewSeq=0
const promptText='Erstelle aus unserer Mandarin-Übung kurze, alltagstaugliche Sätze und Wendungen für A1–A2, vor allem meine Fehler und neue Ausdrücke. Gib mir eine zweispaltige Word-Tabelle (.docx) mit Pinyin und Deutsch. Falls keine Datei möglich ist, gib nur einen Codeblock aus, eine Zeile pro Karte mit | zwischen den beiden Spalten. Verwende korrektes Pinyin mit Tonzeichen, natürliche deutsche Übersetzungen und keine chinesischen Schriftzeichen.'
function imports(sourceIndex=-1){
 const source=Number.isInteger(sourceIndex)?db.cards[sourceIndex]:null
 clearPending();textPending=''
 page([imports,source?pair(source):null],2,`<h1>Neue Vokabeln</h1>${source?`<p class="panel" id="exampleOrigin" data-key="${skillId(source)}">Beispiele zu <b>${esc(source.p)}</b>. Die ersten drei anderen Karten werden ausgewählt. Frühere Beispiele bleiben als Treffer erhalten.</p>`:''}<button class="primary wide quickEntry" onclick="oneOpen()">${icon("plus")} Wort oder Satz hinzufügen</button>
 <section class="panel"><div class="tag">Automatische Aussprache</div><h2>Word-Tabelle öffnen</h2>
 <p>Links Pinyin mit Tonzeichen, rechts Deutsch. Die App ermittelt den Mandarin-Text für die Stimme direkt auf deinem Gerät. Du kannst jede Hörprobe vor dem Speichern prüfen.</p>
 <div class="row"><label class="file primary">Datei öffnen<input hidden type="file" accept=".docx,.csv,.tsv,.txt" onchange="readList(this)"></label><small>Word (.docx) oder CSV, TSV und TXT in UTF-8</small></div>
 <textarea id="raw" aria-label="Vokabelliste" oninput="clearPreview()" placeholder="Oder hier einfügen …&#10;Nǐ hǎo! | Hallo!&#10;Wǒ è le. | Ich habe Hunger."></textarea>
 <div class="row"><button onclick="preview()">Vorschau</button>${db.cards.some(c=>!c.a)?'<button onclick="fillMissing()">Fehlendes Audio ergänzen</button>':''}</div>
 <div id="preview" aria-live="polite"></div></section>
 <section class="panel"><h2>Aus ChatGPT übernehmen</h2><p>Füge diesen Auftrag nach deiner Sprachübung im selben Chat ein.</p><button onclick="copyPrompt(this)">Auftrag kopieren</button><details><summary style="margin-top:15px">Auftrag ansehen</summary><p id="prompt">${promptText}</p></details></section>
 <details class="panel"><summary>So entsteht die Aussprache</summary><p>Das lokale Modell vergleicht die Tonzeichen, die deutsche Bedeutung und häufige Zeichenfolgen. Es kann sich insbesondere bei Namen und mehrdeutigen Wörtern irren. Eine vorhandene dritte Spalte mit Sprechtext hat Vorrang. Karten ohne Treffer kannst du trotzdem speichern.</p>
 <p>Wörterbuch und Trainingsdaten von <a href="https://github.com/gugray/HanDeDict" target="_blank" rel="noopener">HanDeDict, Gábor L. Ugray und Mitwirkende</a>, Stand 12.12.2026. Gekürzter Wortschatz, Tonzeichen und berechnete Häufigkeiten unter <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.de" target="_blank" rel="noopener">CC BY-SA 3.0</a>.</p></details>`)
}
function clearPending(){previewSeq++;pending=[];batch=[]}
function clearPreview(){clearPending();$('preview').innerHTML=''}
function fillMissing(){
 $('raw').value=db.cards.filter(c=>!c.a).map(c=>[c.p,c.d].map(s=>'"'+s.replaceAll('"','""')+'"').join('\t')).join('\n')
 return preview(true)
}
function tryVoice(i){
 let c=batch[i]
 if(!c?.a)return
 if(!canSpeak()){alert(voiceText());return}
 voice=null;stopSpeech()
 let u=voice=utterance(c.a,c.p)
 setLanguage(u,true);u.rate=Number(prefs.speed)
 u.onerror=e=>{if(voice===u&&!['interrupted','canceled'].includes(e.error))alert('Keine Wiedergabe. Bitte prüfe die Mandarin-Stimme.')}
 playSpeech(u)
}
