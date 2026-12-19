// Ein Beispiel bleibt eine normale Karte mit einem gemeinsamen Lernstand.
function linkedGroups(c){
 const ids=[skillId(c),...(c.aliases||[])]
 return lessons().filter(([,l])=>ids.includes(l.related))
}
function selectedExamples(i){
 const word=db.cards[i],links=linkedGroups(word)
 if(!links.length)return []
 const selected=links.flatMap(([,l])=>Array.isArray(l.picks)?l.picks:[])
 const available=db.cards.map((c,j)=>({c,j})).filter(({c,j})=>j!==i&&links.some(([k])=>inGroup(c,k)))
 if(!links.some(([,l])=>Array.isArray(l.picks)))return available.slice(0,3).map(x=>x.j)
 return [...new Set(selected.map(id=>available.find(({c})=>skillId(c)===id||c.aliases?.includes(id))?.j).filter(Number.isInteger))].slice(0,3)
}
function setExamples(i,ids){
 const c=db.cards[i]
 let id=linkedGroups(c)[0]?.[0]
 if(!id)id=newGroup(topicName(c),false)
 const list=[...new Set(ids)].filter(j=>j!==i&&db.cards[j]).slice(0,3)
 attach(c,id)
 for(let j of list)attach(db.cards[j],id)
 for(let [,l] of linkedGroups(c)){l.picks=[];l.t=Date.now()}
 Object.assign(db.lessons[id],{related:skillId(c),picks:list.map(j=>skillId(db.cards[j])),t:Date.now()})
 return id
}
function pickExample(i,j){
 const chosen=selectedExamples(i)
 if(!chosen.includes(j)&&chosen.length>=3)return alert('Entferne zuerst eine Auswahl. Die Karte bleibt im Wortschatz.')
 setExamples(i,chosen.includes(j)?chosen.filter(k=>k!==j):chosen.concat(j))
 save();examples(i)
}
function lessonStart(id,form){
 const preset=presets[form===1?3:0]
 profileKey=preset.id
 draft={...preset,form,manual:false,hard:false,latest:false,group:id,topic:db.lessons[id]?.name||'',limit:10}
 planner()
}
function lessonActions(id){
 return `<div class="row"><button onclick="lessonStart('${id}',1)">Dialog vorbereiten</button><button onclick="lessonStart('${id}',0)">Nächste Stunde planen</button><button onclick="scope='${id}';tag='';trainingHub()">Fehlerrunde</button></div>`
}
function recapText(){
 const text=lessonPrompt('')
 return 'Unterricht beenden. Bitte verwende nur die tatsächlich im bisherigen Gespräch geübten Inhalte.\n\n'+text.slice(text.indexOf('**Nachbereitung auf'),text.lastIndexOf('Beginne jetzt')).trim()
}
async function copyRecap(btn){
 const field=$('recap')
 try{await navigator.clipboard.writeText(field.value);btn.textContent='Nachbereitung kopiert'}
 catch{field.focus();field.select();btn.textContent='Bitte markierten Text kopieren'}
}
const cleanTerm=s=>s.toLowerCase().normalize().replace(/[^\p{L}\p{M}]+/gu,' ').trim().replace(/ +/g,' ')
const folded=s=>norm(cleanTerm(s)).replaceAll(' ','')
function aliasMap(){
 let ids=new Map()
 for(let c of db.cards)for(let k of c.aliases||[])ids.set(k,skillId(c))
 return ids
}
function rememberHistory(c,old){
 c.aliases=[...new Set([...(c.aliases||[]),...(old.aliases||[]),skillId(old)])].filter(k=>k!==skillId(c))
}
// Gleiches Pinyin (ohne Satzzeichen und Leerzeichen): Gleiche Schriftzeichen im internen Sprechtext
// sprechen für dasselbe Wort. Fehlt der Sprechtext, entscheiden gemeinsame deutsche Wörter.
const pinKey=s=>cleanTerm(s).replaceAll(' ','')
const hanOnly=s=>(s||'').replace(/[^\u3400-\u9fff]/g,'')
const fillers=new Set('der die das den dem des ein eine einen einem einer und oder sich zu für mit von in an auf ja es etw jmd'.split(' '))
const meaningWords=s=>new Set(cleanTerm(s).split(' ').filter(w=>w.length>1&&!fillers.has(w)))
function sameWord(a,b){
 const x=hanOnly(a.a),y=hanOnly(b.a)
 if(x&&y)return x===y
 const w=meaningWords(b.d)
 return [...meaningWords(a.d)].some(t=>w.has(t))
}
// Vorhandene Karten mit gleichem Pinyin, wahrscheinlichste zuerst (höchstens drei).
function twins(c,cards=db.cards){
 const k=pinKey(c.p),mine=meaningWords(c.d)
 return cards.filter(o=>pinKey(o.p)===k&&pair(o)!==pair(c))
  .map(o=>({o,id:skillId(o),same:sameWord(c,o),hits:[...meaningWords(o.d)].filter(t=>mine.has(t)).length}))
  .sort((a,b)=>b.same-a.same||b.hits-a.hits).slice(0,3)
}
// Vorschlag: zusammenführen, wenn es wohl dasselbe Wort ist. Die neue Übersetzung ersetzt die alte nur,
// wenn sie alle bisherigen Bedeutungen enthält und mehr bietet. Sonst bleibt sie als weitere Formulierung.
function twinDefault(c,list){
 const best=list[0]
 if(!best?.same)return ''
 const mine=meaningWords(c.d),theirs=meaningWords(best.o.d)
 return best.id+([...theirs].every(t=>mine.has(t))&&mine.size>theirs.size?':new':':keep')
}
function twinChoice(c,n,list){
 const pick=twinDefault(c,list),short=s=>s.length>40?s.slice(0,39)+'…':s
 const opts=list.flatMap(({o,id})=>[[id+':keep','Zusammenführen, „'+short(o.d)+'“ bleibt'],[id+':new','Zusammenführen, neue Übersetzung ersetzt „'+short(o.d)+'“']])
 return `<label class="twinChoice">Gleiches Pinyin wie ${list.map(({o})=>'„'+esc(o.d)+'“').join(', ')}<select id="twin${n}">${options([...opts,['','Als eigene Karte anlegen']],pick)}</select></label>`
}
// Übernimmt eine Importzeile in eine vorhandene Karte. Lernstand, Lektionen und Markierungen bleiben erhalten.
function importInto(c,choice,existing){
 const [id,how]=String(choice).split(':'),j=db.cards.findIndex(o=>String(skillId(o))===id||(o.aliases||[]).some(k=>String(k)===id))
 if(j<0)return null
 const old=db.cards[j],x=make([old.p,c.d,old.a||c.a])
 if(how==='new'&&cleanTerm(old.d)!==cleanTerm(c.d)&&!existing.has(pair(x))){
  mergeFlags(x,old);rememberHistory(x,old)
  x.variants=[...new Set([...(x.variants||[]),old.p+' – '+old.d])]
  x.addedAt=introducedAt(old);x.s=old.s;x.t=Date.now()
  db.gone[pair(old)]=x.t;db.cards[j]=x;existing.delete(pair(old));existing.set(pair(x),x)
  return x
 }
 if(cleanTerm(old.d)!==cleanTerm(c.d))old.variants=[...new Set([...(old.variants||[]),c.p+' – '+c.d])]
 if(!old.a&&c.a)old.a=c.a
 return old
}
function issues(){
 let pairs=[],seen=new Set(),words=new Map(),similar=new Map(),tones=[],audio=[],stale=[]
 function offer(i,j,why){
 let hash=i+':'+j
 if(seen.has(hash))return
 seen.add(hash);pairs.push([i,j,why])
 }
 db.cards.forEach((c,j)=>{
 let key=folded(c.p),g=cleanTerm(c.d),exact=cleanTerm(c.p).replaceAll(' ','')
 for(let i of words.get(key)||[]){
 let other=db.cards[i],same=cleanTerm(other.p).replaceAll(' ','')===exact
 offer(i,j,!same?'Unterschiedliche Töne':cleanTerm(other.d)===g?'Schreibvariante':sameWord(other,c)?'Gleiches Pinyin · wohl dasselbe Wort':'Gleiches Pinyin · wohl andere Bedeutung')
 }
 if(!words.has(key))words.set(key,[])
 words.get(key).push(j)
 if(key.length>=4&&key.length<=80){
 for(let pos=-1;pos<key.length;pos++){
 let short=g+'|'+(pos<0?key:key.slice(0,pos)+key.slice(pos+1))
 let i=similar.get(short)
 if(i!==undefined&&i!==j)offer(i,j,'Ähnliche Schreibweise')
 else similar.set(short,j)
 }}
 if(!c.a)audio.push(j)
 let tokens=cleanTerm(c.p).split(' ')
 if(/\d|[\uFFFD]/.test(c.p)||/([aeiouü][\u0300\u0301\u0304\u030c])[\u0300\u0301\u0304\u030c]/i.test(c.p.normalize('NFD'))||/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]{2}/i.test(c.p)||tokens.some(w=>!/^(ma|ba|de|ne|ge|le|a|me|bu|zi|la|zhe|men|guo|o|ya|li|shang|xia|tou|er|na|wa|bei)$/.test(w)&&(/[aeiouü]/.test(w)&&norm(w)===w||Array.from(w.normalize('NFD').matchAll(/[\u0300\u0301\u0304\u030c]/g)).length>(w.match(/[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g)||[]).length)))tones.push(j)
 let last=Math.max(...c.s.map(s=>s?.t||0))
 if(last&&Date.now()-last>=30*86400000&&active(c))stale.push(j)
 })
 const rank=why=>['Schreibvariante','Gleiches Pinyin · wohl dasselbe Wort'].indexOf(why)>>>0
 pairs.sort((a,b)=>rank(a[2])-rank(b[2]))
 return {pairs,tones,audio,stale}
}
function accountBar(title){return `<div class="strip"><h2>${title}</h2><button onclick="library()">Vokabeln</button></div>`}
function audit(){
 let x=issues()
 page(audit,1,`<div class="study">${accountBar('Wortschatz prüfen')}<p>Hinweise sind Vorschläge. Gleiche Aussprache kann verschiedene Bedeutungen haben. Unbetonte Silben brauchen kein Tonzeichen.</p>
 <section class="panel"><h3>${x.pairs.length} mögliche Kartenpaare</h3>
 ${limit('pairs',x.pairs).map(([i,j,kind])=>`<div class="pairReview"><small>${kind}</small>${[i,j].map(n=>'<p><b>'+esc(db.cards[n].p)+'</b> · '+esc(db.cards[n].d)+'</p>').join('')}<button onclick="pairReview(${i},${j})">Vergleichen</button></div>`).join('')}${more('pairs',x.pairs.length)}</section>
 ${[['tones','Tonzeichen prüfen'],['audio','Ohne Aussprache'],['stale','Seit 30 Tagen nicht bewertet']].map(([key,title])=>`<details class="panel"><summary>${title} · ${x[key].length}</summary>
 ${key==='audio'&&x.audio.length?'<button class="wide" onclick="imports();fillMissing()">Audio ergänzen</button>':''}
 ${x[key].map(i=>'<div class="entry"><div><b>'+esc(db.cards[i].p)+'</b><br>'+esc(db.cards[i].d)+'</div><button onclick="'+(key==='stale'?'memoryView':'change')+'('+i+')">'+(key==='stale'?'Verlauf':'Ändern')+'</button></div>').join('')}</details>`).join('')}</div>`)
}
function pairReview(i,j){
 page(pairReview,1,`<div class="study">${accountBar('Karten vergleichen')}<p>Wähle die Formulierung, die du behalten möchtest. Die andere Übersetzung bleibt als Hinweis erhalten. Die neueste Bewertung je Richtung bestimmt den nächsten Termin. Lektionen, Markierungen und bisherige Bewertungen werden zusammengeführt.</p>
 ${[i,j].map(n=>{let c=db.cards[n];return `<section class="panel"><h2>${esc(c.p)}</h2><p>${esc(c.d)}</p><p>${esc(groups().filter(([k])=>k&&inGroup(c,k)).map(x=>x[1]).join(' · '))}</p><div class="row">${c.a?'<button onclick="speak('+n+')">Anhören</button>':''}<button class="primary" onclick="joinCards(${n},${n===i?j:i})">Diese Karte behalten</button></div></section>`}).join('')}
 <button onclick="audit()">Getrennt lassen</button></div>`)
}
function joinCards(i,j){
 let c=db.cards[i],other=db.cards[j]
 if(!c||!other||i===j||!confirm('„'+other.p+' – '+other.d+'“ als eigene Karte entfernen und mit „'+c.p+' – '+c.d+'“ zusammenführen?'))return
 let now=Date.now(),marked=Object.keys(labels).filter(k=>[c,other].some(x=>flagged(x,k)&&(k!=='pause'||!deferred(x))))
 rememberHistory(c,other)
 mergeFlags(c,other)
 c.variants=[...new Set([...(c.variants||[]),other.p+' – '+other.d,...(other.variants||[])])]
 for(let k of marked)c[k]={on:true,t:now}
 if(!c.a&&cleanTerm(c.p)===cleanTerm(other.p))c.a=other.a
 other.s.forEach((s,m)=>{if(s&&(!c.s[m]||s.t>c.s[m].t))c.s[m]=s})
 for(let l of Object.values(db.lessons||{}))if(l.related===skillId(other)){l.related=skillId(c);l.t=now}
 prioritize(c,now)
 c.t=now;db.gone[pair(other)]=now;db.cards.splice(j,1)
 save();audit()
}
function dictionary(q=''){
 page(dictionary,1,`${wordNav(2)}<div class="study"><input type="search" id="wordQuery" value="${esc(q)}" placeholder="Pinyin oder Deutsch eingeben" oninput="shown.dict=0;findWord(this.value)" aria-label="Wort suchen">
 <p>Wähle ein Wort, um dazu passende Sätze aus deinem Wortschatz zu finden. Die Suche funktioniert auch ohne Tonzeichen.</p><div id="wordHits"></div></div>`)
 findWord(q)
}
function findWord(q){
 let term=norm(q.trim()),hits=db.cards.map((c,i)=>({c,i})).filter(({c})=>norm(pair(c)).includes(term)).sort((a,b)=>a.c.p.length-b.c.p.length)
 $('wordHits').innerHTML=limit('dict',hits).map(({c,i})=>`<div class="entry"><div><b>${esc(c.p)}</b><br>${esc(c.d)}</div><button onclick="examples(${i})">Beispiele</button></div>`).join('')+more('dict',hits.length)||'Kein Treffer.'
}
function matchesFor(i){
 let word=db.cards[i],token=' '+cleanTerm(word.p)+' '
 let links=linkedGroups(word).map(x=>x[0])
 return db.cards.map((c,j)=>({c,j})).filter(({c,j})=>j!==i&&((' '+cleanTerm(c.p)+' ').includes(token)||links.some(k=>inGroup(c,k)))).map(x=>x.j)
}
let exampleIds=[],exampleSerial=0
function examples(i){
 let c=db.cards[i],pins=selectedExamples(i),all=matchesFor(i)
 exampleIds=pins.length?pins:all
 page([examples,pair(c)],1,`<div class="study"><div class="strip"><h1>${esc(c.p)}</h1><button onclick="dictionary()">Wörterbuch</button></div><p>${esc(c.d)}</p>
 ${c.variants?.length?'<p>Weitere Formulierungen · '+c.variants.map(esc).join(' · ')+'</p>':''}
 <div class="row">${c.a?'<button onclick="stopExamples();speak('+i+')">Anhören</button>':''}${tutorMark(i)}<button onclick="oneOpen(${i})">Satz ergänzen</button></div>
 <section class="panel"><h2>Meine Beispiele · ${pins.length} von 3</h2>
 <p>Wähle bis zu drei Sätze. Ohne Auswahl übst du alle Treffer. Wenn du einen Satz abwählst, bleibt er im Wortschatz. Neue Beispiele rücken nach vorn.</p>
 <button class="wide" onclick="imports(${i})">Beispiele importieren</button>
 ${exampleIds.length?`<div class="row"><button id="sequence" onclick="playExamples(this)">Alle anhören</button><button class="primary" onclick="drillExamples()">Sätze üben</button><button onclick="markExamples(this)">Alle für Tutor merken</button></div>`:'<p>Füge einen eigenen Satz hinzu. Verknüpfte Sätze und Treffer mit demselben Pinyin erscheinen hier.</p>'}
 <small>Die Aktionen oben gelten für ${exampleIds.length} von ${all.length} Treffern.</small><h3>${all.length} passende Einträge</h3>${[...pins,...all.filter(j=>!pins.includes(j))].map(j=>`<div class="pairReview" data-card="${j}"><b class="pinText">${esc(db.cards[j].p)}</b><p>${esc(db.cards[j].d)}</p><div class="row">${db.cards[j].a?'<button onclick="stopExamples();speak('+j+')">Anhören</button>':''}${tutorMark(j)}<button onclick="change(${j})">Ändern</button><button onclick="pickExample(${i},${j})">${pins.includes(j)?'Aus Auswahl entfernen':'Auswählen'}</button></div></div>`).join('')}</section></div>`)
}
function stopExamples(){exampleSerial++;if($('sequence'))$('sequence').textContent='Alle anhören';stopSpeech()}
function playExamples(btn){
 if(btn.textContent==='Stopp')return stopExamples()
 let ids=exampleIds.filter(i=>db.cards[i].a)
 if(!ids.length||!canSpeak())return alert('Keine Wiedergabe möglich. Prüfe Audiodaten und Stimme.')
 stopExamples();btn.textContent='Stopp';let token=exampleSerial
 function step(){
 if(token!==exampleSerial)return
 if(!ids.length)return stopExamples()
 let u=voice=utterance(db.cards[ids.shift()].a);setLanguage(u,true);u.rate=Number(prefs.speed)
 u.onend=()=>setTimeout(step,850);u.onerror=()=>{if(token===exampleSerial)stopExamples()};playSpeech(u)
 }
 step()
}
function markExamples(btn){for(let i of exampleIds)db.cards[i].tutor={on:true,t:Date.now()};save();btn.textContent='Für Tutor gemerkt';for(let b of document.querySelectorAll('.pairReview .tutorMark')){if(!exampleIds.includes(Number(b.closest('.pairReview').dataset.card)))continue;b.textContent=tutorLabel(true);b.setAttribute('aria-pressed','true')}}
function drillExamples(){customRound(exampleIds.filter(i=>active(db.cards[i])))}
function customRound(ids){
 if(!ids.length)return alert('Keine aktiven Karten verfügbar.')
 queue=ids.map(i=>({i,m:0}));mode=-1;miss=[];seen=0;again=false;total=queue.length;startRun();card()
}
function abilities(c){
 let a=c.s.map(s=>!!s&&(s.r!=null?s.r>=2:s.days>=2))
 return [...a,a[0]&&(!c.a||a[1])&&c.s[0].days>=30&&(!c.a||c.s[1].days>=30)]
}
function gapCards(){return db.cards.flatMap((c,i)=>{let [spoken,heard,read]=abilities(c);return active(c)&&!spoken&&(heard||read)?[i]:[]}).sort((i,j)=>(db.cards[i].s[0]?.due||0)-(db.cards[j].s[0]?.due||0))}
function vocabularyStats(){
 let rows=db.cards.map(abilities),gaps=gapCards(),number=m=>rows.filter(r=>r[m]).length
 return `<details class="panel"><summary>Aktiver und passiver Wortschatz · ${rows.filter(a=>a.slice(0,3).every(Boolean)).length} in allen drei Richtungen sicher</summary>
 ${[['Aktiv gesprochen',0],['Beim Hören verstanden',1],['In Pinyin verstanden',2],['Langfristig gefestigt',3]].map(([name,j])=>meter(name,number(j)+' / '+rows.length,number(j),rows.length)).join('')}
 <p>${gaps.length} aktive Karten verstehst du schon beim Lesen oder Hören, kannst sie aber noch nicht sicher sagen.</p>
 ${gaps.length?'<button class="primary" onclick="customRound(gapCards().slice(0,10))">Vom Verstehen zum Sprechen</button>':''}
 <details><summary>Wie wird gezählt?</summary><p>Pro Richtung zählt die letzte Selbstbewertung „Gewusst“ oder „Leicht“. Bei älteren Karten ohne Einzelbewertung dient ein Abstand ab zwei Tagen als Schätzung. Gefestigt bedeutet mindestens 30 Tage Abstand beim Sprechen und, soweit Audio vorhanden ist, beim Hören. Kategorien können sich überschneiden. Die Übung enthält bis zu zehn aktive Karten.</p></details></details>`
}
