function tutorCards(){
 return db.cards.filter(c=>flagged(c,'tutor')).sort((a,b)=>a.tutor.t-b.tutor.t)
}
function tutorLink(){
 return '<button class="tutorLink" onclick="openTutor()">Tutor-Liste · '+tutorCards().length+'</button>'
}
function tutorMark(i){
 let on=flagged(db.cards[i],'tutor')
 return `<button class="tutorMark" aria-pressed="${on}" onclick="markTutor(${i},this)">${tutorLabel(on)}</button>`
}
function tutorLabel(on){
 return (on?'✓ Für Tutor gemerkt':'＋ Für Tutor merken')+' · '+tutorCards().length
}
function markTutor(i,btn){
 let c=db.cards[i],on=!flagged(c,'tutor')
 c.tutor={on,t:Date.now()}
 btn.textContent=tutorLabel(on)
 btn.setAttribute('aria-pressed',String(on))
 save()
}
function removeTutor(i){
 const list=i===undefined?tutorCards():[db.cards[i]]
 if(i===undefined&&!confirm('Alle Tutor-Markierungen entfernen? Deine Karten und Lernstände bleiben erhalten.'))return
 for(let c of list)c.tutor={on:false,t:Date.now()}
 save();openTutor()
}
function openTutor(){
 let cards=tutorCards()
 page(openTutor,"tutor",`<div class="study"><div class="strip"><h1>Tutor</h1></div>
 <button class="primary wide" onclick="planner()">Unterricht planen</button><section class="panel"><div class="tag">Nächste Übung mit ChatGPT</div>
 ${cards.length?`<h2>${cards.length} ${cards.length===1?'Ausdruck':'Ausdrücke'} vorgemerkt</h2>
 <p>Kopiere deine sechs Unterrichtsregeln und alle hier markierten Wörter und Sätze. Füge den Auftrag in einen neuen Chat ein und starte den Sprachmodus.</p>
 <button class="primary wide" onclick="copyHard(this,true)">Für ChatGPT kopieren</button>
 <textarea hidden readonly id="hardText" aria-label="Unterrichtsauftrag"></textarea>
 <p style="margin-top:12px">Deine Auswahl bleibt nach dem Kopieren erhalten. Sage zum Schluss „Unterricht beenden“ für die Nachbereitung und die Word-Liste.</p>
 ${cards.map(c=>`<div class="entry"><div><b>${esc(c.p)}</b><br>${esc(c.d)}</div><button onclick="removeTutor(${db.cards.indexOf(c)})">Entfernen</button></div>`).join('')}
 <button class="wide" onclick="removeTutor()">Tutor-Liste leeren</button>`:`<h2>Noch keine Karten vorgemerkt</h2><p>Tippe beim Üben auf „Für Tutor merken“. Das geht auch im Audiomodus und in der Vokabelliste. Deine Bewertungen bleiben unabhängig davon.</p><button class="primary" onclick="home()">Zum Training</button>`}
 </section></div>`)
 scene='tutor'
}
