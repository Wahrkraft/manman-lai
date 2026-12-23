// Beispiele in der Übung: Nach „Lösung zeigen“ öffnet ein Blatt über der Karte Sätze aus den Texten
// und andere Karten mit demselben chinesischen Wort. Gesucht wird über die Hanzi im internen Sprechtext,
// unabhängig von der Übungsrichtung. Die Übung bleibt darunter unverändert, die Bewertung ebenso.
const exLimit=5
let exShown={texts:exLimit,cards:exLimit},exAt=-1,exClock=false
// Nur die Schriftzeichen eines Sprechtexts, ohne Satzzeichen und Leerzeichen.
function exHan(s){return String(s||'').replace(/[^\u3400-\u9fff]/g,'')}
// Pinyin-Wörter mit Tonzeichen, klein, ohne Satzzeichen.
function exWords(p){return String(p||'').split(/\s+/).map(cleanTerm).filter(Boolean)}
// Wortbereich [a,b] der Pinyin-Zeile p, der dem Pinyin des Begriffs entspricht (mit Tonzeichen).
function exSpan(p,term){
 const want=exWords(term).join('').replaceAll(' ',''),toks=String(p||'').split(/\s+/).filter(Boolean),words=toks.map(cleanTerm)
 if(!want)return null
 for(let a=0;a<words.length;a++){
  if(!words[a])continue
  let s=''
  for(let b=a;b<words.length;b++){s+=words[b].replaceAll(' ','');if(s===want)return [a,b];if(!want.startsWith(s))break}
 }
 return null
}
function exMarkup(p,term){
 const r=exSpan(p,term),toks=String(p||'').split(/\s+/).filter(Boolean)
 if(!r)return esc(toks.join(' '))
 // Satzzeichen am Rand bleiben außerhalb der Markierung.
 const lead=toks[r[0]].match(/^[^\p{L}\p{M}]*/u)[0],tail=toks[r[1]].match(/[^\p{L}\p{M}]*$/u)[0]
 toks[r[0]]=lead+'\u0000'+toks[r[0]].slice(lead.length);toks[r[1]]=toks[r[1]].slice(0,toks[r[1]].length-tail.length)+'\u0001'+tail
 return esc(toks.join(' ')).replace('\u0000','<mark>').replace('\u0001','</mark>')
}
// Treffer für Karte i: Zeilen aus allen Texten und andere Karten mit demselben Wort.
function exampleHits(i){
 const c=db.cards[i];if(!c)return {texts:[],cards:[]}
 const key=exHan(c.a)
 // Eine Textzeile, die genau der Karte entspricht, ist kein Beispiel. Karten mit gleichem Wort und anderer Übersetzung schon.
 const has=(h,p)=>key?h.includes(key):!!exSpan(p,c.p)
 const same=(h,p)=>key?h===key:cleanTerm(p)===cleanTerm(c.p)
 const texts=[],seen=new Set()
 for(const [id,t] of Object.entries(textStore())){
  if(!t||t.removed||!t.teile)continue
  textLines(t).forEach((L,k)=>{
   const h=exHan(L.h)
   if(!has(h,L.p)||same(h,L.p)||seen.has(L.p))return
   seen.add(L.p);texts.push({id,i:k,p:L.p,d:L.d,h:L.h,titel:t.titel})
  })
 }
 texts.sort((x,y)=>(exHan(x.h).length||x.p.length)-(exHan(y.h).length||y.p.length))
 const pins=selectedExamples(i)
 const cards=db.cards.map((x,j)=>j).filter(j=>j!==i&&(pins.includes(j)||has(exHan(db.cards[j].a),db.cards[j].p)))
  .sort((x,y)=>(pins.includes(y)-pins.includes(x))||db.cards[x].p.length-db.cards[y].p.length)
 return {texts,cards}
}
function exampleButton(i){
 const n=exampleHits(i)
 return n.texts.length||n.cards.length?`<button class="exOpen" onclick="exampleSheet(${i})">${icon('book')} Beispiele</button>`:''
}
function exampleSheet(i,more=''){
 const c=db.cards[i],box=$('exSheet');if(!c||!box)return
 if(exAt!==i){exShown={texts:exLimit,cards:exLimit};exAt=i}
 if(more)exShown[more]+=10
 if(box.hidden){exClock=!!run;if(run)tick(false)}
 const {texts,cards}=exampleHits(i)
 const textRows=texts.slice(0,exShown.texts).map((x,n)=>`<div class="exRow"><div><b class="pinText">${exMarkup(x.p,c.p)}</b><p>${esc(x.d)}</p><small>${esc(x.titel)}</small></div>${x.h?`<button class="round" aria-label="Satz anhören" onclick="examplePlay(${n})">${icon('sound')}</button>`:''}</div>`).join('')
 const cardRows=cards.slice(0,exShown.cards).map(j=>{const x=db.cards[j];return `<div class="exRow"><div><b class="pinText">${exMarkup(x.p,c.p)}</b><p>${esc(x.d)}</p></div>${x.a?`<button class="round" aria-label="Anhören" onclick="speak(${j})">${icon('sound')}</button>`:''}</div>`}).join('')
 const moreBtn=(key,n)=>n>exShown[key]?`<button class="plain wide" onclick="exampleSheet(${i},'${key}')">Weitere ${Math.min(10,n-exShown[key])} von ${n-exShown[key]} anzeigen</button>`:''
 box.hidden=false
 box.innerHTML=`<div class="sheetShade" onclick="exampleClose()"></div><section class="sheetBox exBox" role="dialog" aria-modal="true" aria-label="Beispiele zu ${esc(c.p)}">
 <button type="button" class="exBack" onclick="exampleClose()"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4m7-7-7 7 7 7"/></svg>Zurück zur Übung</button>
 <h2 class="pinText">${esc(c.p)}</h2><p>${esc(c.d)}</p>
 ${texts.length?`<h3>In deinen Texten · ${texts.length}</h3>${textRows}${moreBtn('texts',texts.length)}`:''}
 ${cards.length?`<h3>In deinem Wortschatz · ${cards.length}</h3>${cardRows}${moreBtn('cards',cards.length)}`:''}
 <small class="exNote">Beispiele ändern die Bewertung nicht. Bewerte danach, wie gut du vor dem Nachschlagen geantwortet hast.</small></section>`
 if(!more)box.querySelector?.('.exBack')?.focus?.({preventScroll:true})
}
function examplePlay(n){
 const c=db.cards[exAt],x=c&&exampleHits(exAt).texts[n];if(!x?.h)return
 if(!canSpeak()){$('msg').textContent=voiceText();return}
 const t=textStore()[x.id],code=t&&textCodes(t)[x.i]
 voice=null;stopSpeech()
 const u=voice=utterance(x.h,x.p);setLanguage(u,true);u.rate=Number(prefs.speed)
 if(code&&textRecorded(x.h,code,x.p))u.aiCode=code
 u.onerror=e=>{if(voice===u&&!['interrupted','canceled'].includes(e.error))$('msg').textContent='Wiedergabe fehlgeschlagen. Prüfe Lautstärke und Mandarin-Stimme.'}
 playSpeech(u)
}
// Schließt nur das Blatt. Karte, aufgedeckte Lösung und Reihenfolge der Übung bleiben, die Übungsuhr läuft weiter.
function exampleClose(){
 const box=$('exSheet');if(!box||box.hidden)return
 voice=null;stopSpeech()
 box.hidden=true;box.innerHTML=''
 if(exClock){exClock=false;if(run)tick()}
 Array.from($('app').querySelectorAll?.('.exOpen')||[])[0]?.focus?.({preventScroll:true})
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('exSheet')&&!$('exSheet').hidden)exampleClose()})
