// Doppelte Karten gesammelt zusammenführen („Wortschatz prüfen“). Doppelt heißt: gleiches Pinyin samt Tönen und
// gleiche Schriftzeichen im Sprechtext. Die App schlägt nur vor, zusammengeführt wird erst auf Knopfdruck.
const cardIds=c=>[skillId(c),...(c.aliases||[])]
const pairKey=(x,y)=>x<y?x+'-'+y:y+'-'+x
// Bewusst getrennte Paare: db.apart = {"<kleinere ID>-<größere ID>":{on,t}}. Frühere IDs einer Karte zählen mit.
const pairKeys=(a,b)=>cardIds(a).flatMap(x=>cardIds(b).map(y=>pairKey(x,y)))
const isApart=(a,b)=>!!db.apart&&pairKeys(a,b).some(k=>db.apart[k]?.on)
function setApart(a,b,on){
 db.apart??={}
 const known=pairKeys(a,b).filter(k=>db.apart[k])
 for(const k of on||!known.length?[pairKey(skillId(a),skillId(b))]:known)db.apart[k]={on,t:Math.max(Date.now(),(db.apart[k]?.t||0)+1)}
}
function mergeApart(a,b){
 const all={...a.apart}
 for(const [k,v] of Object.entries(b.apart||{}))if(/^\d+-\d+$/.test(k)&&v?.t>(all[k]?.t||0))all[k]=v
 return Object.keys(all).length?{apart:all}:{}
}
// Der Sprechtext kann beim Import aus dem Pinyin ergänzt worden sein und dann zum falschen Wort gehören (zhōu: Woche,
// Bundesland). Ein Häkchen gibt es deshalb nur, wenn auch die Übersetzungen ein Wort gemeinsam haben. Verschiedene
// Klammerzusätze („weiblich“, „Dinge“) und Frage gegenüber Aussage sprechen dagegen.
function sureTwins(a,b){
 if(!hanOnly(a.a)||hanOnly(a.a)!==hanOnly(b.a)||/[?？]/.test(a.p)!==/[?？]/.test(b.p))return false
 const note=c=>cleanTerm((c.d.match(/\([^)]*\)/g)||[]).join(' ')),x=note(a),y=note(b)
 if(x&&y&&x!==y)return false
 const bare=c=>meaningWords(c.d.replace(/\([^)]*\)/g,' ')),w=bare(b)
 return [...bare(a)].some(t=>w.has(t))
}
// Vorgewählt ist die vollständigere Übersetzung.
function fuller(a,b){
 return (meaningWords(b.d).size-meaningWords(a.d).size||b.d.length-a.d.length)>0?b:a
}
function duplicates(){
 const words=new Map(),list=[]
 for(const c of db.cards){
  const k=pinKey(c.p)
  if(!k)continue
  for(const o of words.get(k)||[]){
   const x=hanOnly(o.a),y=hanOnly(c.a)
   if(x&&y&&x!==y||isApart(o,c))continue
   list.push({key:pairKey(skillId(o),skillId(c)),cards:[o,c],sure:sureTwins(o,c),missing:!x||!y})
  }
  words.set(k,[...(words.get(k)||[]),c])
 }
 return list.sort((a,b)=>b.sure-a.sure)
}
// Auswahl je Paar, solange die App offen ist: {on, keep}. Ohne Eintrag gilt der Vorschlag.
let twinPicks=new Map()
function twinPick(x){
 return twinPicks.get(x.key)||{on:x.sure,keep:skillId(fuller(...x.cards))}
}
function pickTwin(key,change){
 const x=duplicates().find(x=>x.key===key)
 if(!x)return
 twinPicks.set(key,{...twinPick(x),...change})
 mergeButton()
}
function mergeButton(){
 const n=duplicates().filter(x=>twinPick(x).on).length,btn=$('mergeAll')
 if(!btn)return
 btn.disabled=!n;btn.textContent=n?n+(n===1?' Paar':' Paare')+' zusammenführen':'Kein Paar ausgewählt'
}
function twinRow(x){
 const pick=twinPick(x),[a,b]=x.cards,spelling=a.p!==b.p
 return `<div class="dupe"><label class="dupeHead"><input type="checkbox" ${pick.on?'checked':''} onchange="pickTwin('${x.key}',{on:this.checked})"><b class="pinText">${esc(a.p)}</b></label>
 <div role="radiogroup" aria-label="Welche Karte bleibt?">${x.cards.map(c=>{const id=skillId(c),info=badgesFor(c);return `<label class="dupeCard"><input type="radio" name="keep${x.key}" ${pick.keep===id?'checked':''} onchange="pickTwin('${x.key}',{keep:${id}})"><span>${spelling?'<b class="pinText">'+esc(c.p)+'</b> · ':''}${esc(c.d)}${info?'<small>'+info+'</small>':''}</span><em>bleibt</em></label>`}).join('')}</div>
 ${x.missing?'<small>Ohne Sprechtext lässt sich das Wort nicht sicher vergleichen.</small>':''}<button class="plain" onclick="keepApart('${x.key}')">Getrennt lassen</button></div>`
}
function duplicatePanel(list){
 const sure=list.filter(x=>x.sure),open=list.filter(x=>!x.sure),last=mergeLog().at(-1),n=list.filter(x=>twinPick(x).on).length
 return `<section class="panel dupes"><h3>${list.length?'Doppelte Karten · '+list.length+(list.length===1?' Paar':' Paare'):'Keine doppelten Karten'}</h3>
 ${last?`<div class="notice">Zuletzt zusammengeführt · ${last.items.length} ${last.items.length===1?'Paar':'Paare'} am ${new Date(last.t).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})} <button onclick="undoMerge()">Zurücknehmen</button></div>`:''}
 ${list.length?`<p>Diese Karten haben dasselbe Pinyin samt Tönen. Paare mit Häkchen werden zusammengeführt. Markiert ist die Übersetzung, die bleibt; die andere steht danach unter „Weitere Formulierungen“. Lektionen, Markierungen und Bewertungen werden zusammengelegt, je Richtung gilt der Termin der letzten Bewertung.</p>`:'<p>Neue Doppelte erscheinen hier von selbst.</p>'}
 ${sure.length?`<h4>Wohl dasselbe Wort · ${sure.length}</h4>${sure.map(twinRow).join('')}`:''}
 ${open.length?`<h4>Bitte selbst entscheiden · ${open.length}</h4><p>Die Übersetzungen unterscheiden sich deutlich. Oft sind es verschiedene Wörter, die gleich klingen.</p>${open.map(twinRow).join('')}`:''}
 ${list.length?`<div class="dupeBar"><button id="mergeAll" class="primary wide" ${n?'':'disabled'} onclick="mergeChosen()">${n?n+(n===1?' Paar':' Paare')+' zusammenführen':'Kein Paar ausgewählt'}</button></div>`:''}</section>`
}
function apartPanel(){
 const byId=new Map(),seen=new Set(),rows=[]
 for(const c of db.cards)for(const id of cardIds(c))byId.set(id,c)
 for(const [k,v] of Object.entries(db.apart||{})){
  const [a,b]=k.split('-').map(id=>byId.get(Number(id)))
  if(!v.on||!a||!b||a===b)continue
  const key=pairKey(skillId(a),skillId(b))
  if(!seen.has(key)){seen.add(key);rows.push([key,a,b])}
 }
 return `<details class="panel"><summary>Bewusst getrennt · ${rows.length}</summary>${rows.map(([key,a,b])=>`<div class="pairReview">${[a,b].map(c=>'<p><b>'+esc(c.p)+'</b> · '+esc(c.d)+'</p>').join('')}<button onclick="suggestAgain('${key}')">Wieder vorschlagen</button></div>`).join('')}</details>`
}
const cardById=id=>db.cards.find(c=>skillId(c)===id)||db.cards.find(c=>c.aliases?.includes(id))
const cardsOf=key=>key.split('-').map(id=>cardById(Number(id)))
function markApart(key,on){
 const [a,b]=cardsOf(key)
 if(a&&b&&a!==b){setApart(a,b,on);twinPicks.delete(key);save()}
}
function keepApart(key){markApart(key,true);auditAgain()}
function suggestAgain(key){markApart(key,false);auditAgain()}
// Seite neu zeichnen, ohne Scrollposition und aufgeklappte Bereiche zu verlieren.
function auditAgain(text=''){
 const y=globalThis.scrollY||0,open=Array.from($('app').querySelectorAll?.('details')||[],d=>d.open)
 audit()
 $('app').querySelectorAll?.('details').forEach((d,i)=>{d.open=!!open[i]})
 scrollTo(0,text?0:y)
 if(text)$('msg').innerHTML='<p class="notice">'+esc(text)+'</p>'
}
// Führt other in c zusammen. Die Reihenfolge im Training ändert sich dadurch nicht.
function absorb(c,other,now){
 const marked=Object.keys(labels).filter(k=>[c,other].some(x=>flagged(x,k)&&(k!=='pause'||!deferred(x))))
 const added=Math.max(introducedAt(c),introducedAt(other)),moved=[]
 rememberHistory(c,other)
 mergeFlags(c,other)
 c.addedAt=added
 c.variants=[...new Set([...(c.variants||[]),other.p+' – '+other.d,...(other.variants||[])])]
 for(const k of marked)c[k]={on:true,t:now}
 if(!c.a&&cleanTerm(c.p)===cleanTerm(other.p))c.a=other.a
 other.s.forEach((s,m)=>{if(s&&(!c.s[m]||s.t>c.s[m].t))c.s[m]=s})
 for(const [k,l] of Object.entries(db.lessons||{}))if(l.related===skillId(other)){l.related=skillId(c);l.t=now;moved.push(k)}
 c.t=now;db.gone[pair(other)]=now;db.cards.splice(db.cards.indexOf(other),1)
 return moved
}
// Protokoll der letzten Zusammenführungen auf diesem Gerät: beide Karten im Zustand davor.
const mergeLogKey='manman-zusammengefuehrt'
function mergeLog(){
 try{const x=JSON.parse(localStorage.getItem(mergeLogKey));return Array.isArray(x)?x:[]}catch{return []}
}
function saveMergeLog(log){
 try{localStorage.setItem(mergeLogKey,stringify(log.slice(-5)));return true}catch{return false}
}
function mergeChosen(){
 const chosen=duplicates().filter(x=>twinPick(x).on)
 if(!chosen.length||!confirm(chosen.length+(chosen.length===1?' Paar':' Paare')+' jetzt zusammenführen? Du kannst das hier auf diesem Gerät wieder zurücknehmen.'))return
 const before=stringify(db),now=Date.now(),items=[]
 for(const x of chosen){
  const keepId=twinPick(x).keep,dropId=x.cards.map(skillId).find(id=>id!==keepId)
  // Bei drei gleichen Karten kann eine Karte schon in einer anderen stecken.
  const keep=cardById(keepId),drop=cardById(dropId)
  if(!keep||!drop||keep===drop||isApart(keep,drop))continue
  const item={keep:structuredClone(keep),drop:structuredClone(drop)}
  item.lessons=absorb(keep,drop,now)
  items.push(item)
 }
 if(!items.length)return
 // Ohne Sicherung wird nichts geändert.
 if(!saveMergeLog([...mergeLog(),{t:now,items}])){
  db=JSON.parse(before)
  return alert('Der bisherige Stand ließ sich nicht sichern, weil der Browserspeicher voll ist. Es wurde nichts zusammengeführt.')
 }
 twinPicks=new Map()
 save();auditAgain(items.length+(items.length===1?' Paar':' Paare')+' zusammengeführt. Dein Wortschatz hat jetzt '+db.cards.length+' Karten.')
}
// Stellt beide Karten eines Eintrags wieder her. Bewertungen, Markierungen und Lektionen seit der
// Zusammenführung bleiben an der behaltenen Karte.
function splitCard(state,{keep,drop,lessons},t){
 const id=skillId(keep),dropId=skillId(drop)
 const j=state.cards.findIndex(c=>cardIds(c).includes(id)&&c.aliases?.includes(dropId))
 if(j<0)return false
 const now=state.cards[j],back=structuredClone(keep)
 const known={aliases:[id,dropId],variants:[drop.p+' – '+drop.d],groups:[]}
 for(const f in known){
  const old=new Set([...known[f],...(keep[f]||[]),...(drop[f]||[])]),fresh=(now[f]||[]).filter(x=>!old.has(x))
  if(fresh.length)back[f]=[...(back[f]||[]),...fresh]
 }
 back.groups?.sort()
 now.s.forEach((s,m)=>{if(s?.t>t)back.s[m]=s})
 for(const k in labels)if(now[k]?.t>t)back[k]=now[k]
 for(const k of ['revisitAt','finishedAt'])if(now[k]>t)back[k]=now[k]
 if(pair(now)!==pair(keep)){
  back.p=now.p;back.d=now.d;back.a=now.a;back.t=now.t
  back.aliases=[...new Set([...(back.aliases||[]),id])]
 }
 state.cards[j]=back
 delete state.gone[pair(drop)]
 if(!state.cards.some(c=>pair(c)===pair(drop)))state.cards.push(structuredClone(drop))
 for(const k of lessons||[])if(state.lessons?.[k]?.related===id)Object.assign(state.lessons[k],{related:dropId,t:Date.now()})
 return true
}
async function undoMerge(){
 const log=mergeLog(),last=log.at(-1)
 if(!last||recovering||!confirm('Die letzte Zusammenführung zurücknehmen? Beide Karten jedes Paares kommen mit ihrem früheren Lernstand zurück. Bewertungen seitdem bleiben erhalten.'+(ghConfig()?' Der Stand gilt danach auf allen Geräten. Noch nicht abgeglichene Änderungen anderer Geräte gehen verloren.':'')))return
 const linked=ghConfig()
 // Erst abgleichen. Nur auf der Übersicht übernimmt sync() dabei auch Änderungen anderer Geräte.
 if(linked&&(dirty||version<1)){home();await sync()}
 if(linked&&(dirty||busy||version<1)){audit();return alert('Der Abgleich ist noch nicht fertig. Warte, bis oben neben dem grünen Punkt die Uhrzeit steht, und versuche es dann erneut.')}
 const copy=structuredClone(db)
 const n=last.items.slice().reverse().filter(x=>splitCard(copy,x,last.t)).length
 if(!n){saveMergeLog(log.slice(0,-1));return auditAgain('Diese Karten gibt es nicht mehr. Es wurde nichts geändert.')}
 if(linked){
  // Neue Epoche: Andere Geräte übernehmen den Stand vollständig, sonst käme die Zusammenführung beim Abgleich zurück.
  copy.epoch=crypto.randomUUID()
  recovering=busy=true;$('nav').inert=true
  try{
   const done=await request('POST',stringify({rev:version,data:copy}))
   if(!done)throw Error()
   swapVersion(copy,done.rev)
  }catch{return alert('Zurücknehmen nicht bestätigt. Bitte prüfe die Verbindung und versuche es erneut.')}
  finally{recovering=busy=false;$('nav').inert=false}
 }else{db=copy;save()}
 saveMergeLog(log.slice(0,-1))
 auditAgain(n+(n===1?' Paar':' Paare')+' wieder getrennt.')
}
