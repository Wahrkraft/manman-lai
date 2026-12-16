// Das lokale Datum unterscheidet den Aufschub in Übungen von unbefristeten Pausen.
const deferred=c=>flagged(c,'pause')&&typeof c.pause.day==='string'
const reserve=(c,day)=>deferred(c)&&c.pause.day<day&&!flagged(c,'known')&&inGroup(c,scope)&&matchesTag(c,tag)
function availableSelection(){
 const day=today()
 return db.cards.filter(c=>chosen(c)||reserve(c,day))
}
function releaseDeferred(c){
 if(deferred(c))c.pause={on:false,t:Math.max(Date.now(),c.pause.t+1)}
}
function questionActions(i,source){
 const notice=deferred(db.cards[i])?'<small class="deferNote">Zurückgestellt · Nach deiner Bewertung übst du diese Karte wieder regulär.</small>':''
 return (source==='studio'?'':notice)+tutorMark(i)+`<button class="deferCard" onclick="deferQuestion(${i},'${source}')">Zurückstellen</button>`
}
function deferQuestion(i,source){
 const c=db.cards[i]
 if(!c)return
 if(source==='audio'&&player?.items[player.index]?.i!==i)return
 if(source==='studio'&&studio?.ids[studio.i]!==c)return
 if(source==='card'&&queue[0]?.i!==i)return
 const recording=source==='studio'&&(studio.url||studio.stream)
 if(!confirm('Diese Vokabel in allen Richtungen zurückstellen? Sie kommt frühestens morgen wieder dran, wenn die übrigen Aufgaben deiner Auswahl erledigt sind. Dein Lernstand bleibt erhalten.'+(recording?' Die aktuelle Aufnahme wird verworfen.':'')))return
 c.pause={on:true,day:today(),t:Math.max(Date.now(),(c.pause?.t||0)+1)}
 save()
 if(source==='audio'){
  silence()
  player.items=player.items.filter((q,j)=>j<=player.index||q.i!==i)
  return advanceAudio()
 }
 if(source==='studio'){
  studio.ids=studio.ids.filter((item,j)=>j<=studio.i||item!==c)
  return studioNext()
 }
 const n=queue.length
 queue=queue.filter((q,j)=>j===0||q.i!==i)
 total-=n-queue.length
 miss=miss.filter(q=>q.i!==i)
 next()
}
function importSummary(l){
 return l?.summary?`<p>Beim Import · ${esc(String(l.summary.fresh))} neu · ${esc(String(l.summary.known))} bereits vorhanden</p>`:''
}
// Pro Karte höchstens drei fällige Richtungen. Nur innerhalb der fälligen Aufgaben umordnen.
function spaceReviews(items){
 const recent=[]
 for(let j=0;j<items.length&&items[j].kind===0;j++){
  let best=j,age=recent.indexOf(items[j].i)
  if(age>=0)for(let k=j+1;k<items.length&&items[k].kind===0;k++){
   let pos=recent.indexOf(items[k].i)
   if(pos<age){best=k;age=pos}
   if(age<0)break
  }
  if(best!==j)items.splice(j,0,items.splice(best,1)[0])
  recent.push(items[j].i)
  if(recent.length>3)recent.shift()
 }
 return items
}
let scope='',tag='',libGroup='',libTag='',libQuery='',batch=[],repair=false
const labels={tutor:'Für Tutor merken',star:'⭐ Wichtig',heart:'♥ Lieblingsausdruck',hard:'Schwierig',pause:'Zurückgestellt',known:'Beherrscht'}
function combineLessons(a,b){
 const map={...a.lessons}
 for(let [k,l] of Object.entries(b.lessons||{}))if(/^[a-f0-9-]{36}$/.test(k)&&(!map[k]||l.t>map[k].t))map[k]=l
 return map
}
function mergeFlags(old,c){
 for(let key of ['addedAt','revisitAt','finishedAt']){
  if(Number.isSafeInteger(c[key])&&(!Number.isSafeInteger(old[key])||c[key]>old[key]))old[key]=c[key]
 }
 for(let f of ['aliases','variants'])if(c[f]?.length)old[f]=[...new Set([...(old[f]||[]),...c[f]])]
 
 old.groups=[...new Set([...(old.groups||[]),...(c.groups||[])])].sort()
 if(c.original)old.original=true
 for(let k in labels)if((c[k]?.t||0)>(old[k]?.t||0))old[k]=c[k]
}
const lessons=()=>Object.entries(db.lessons||{}).filter(([id,l])=>/^[a-f0-9-]{36}$/.test(id)&&!l.removed).sort((a,b)=>b[1].date-a[1].date)
const inGroup=(c,g)=>!g||(g==='base'?c.original||!c.groups:(c.groups||[]).includes(g))
const freq=c=>(c.groups||[]).filter(id=>db.lessons?.[id]?.imported&&!db.lessons[id].removed).length
const flagged=(c,k)=>!!c[k]?.on
const matchesTag=(c,t)=>!t||(t==='often'?freq(c)>1:t==='new'?!c.s.some(Boolean):flagged(c,t))
const active=c=>!flagged(c,'pause')&&!flagged(c,'known')
const chosen=c=>inGroup(c,scope)&&matchesTag(c,tag)&&active(c)
function weight(c){return 1+Math.min(4,Math.max(0,freq(c)-1))+(flagged(c,'star')?3:0)+(flagged(c,'hard')?3:0)}
// Ältere Karten haben oft nur das Datum ihrer Importlektion.
function introducedAt(c,lessons=db.lessons){
 if(Number.isSafeInteger(c.addedAt))return c.addedAt
 let date=0
 for(const id of c.groups||[]){
  let l=lessons?.[id]
  if(l?.imported&&Number.isSafeInteger(l.date))date=Math.max(date,l.date)
 }
 return date||(c.original?0:c.t||0)
}
function prioritize(c,stamp){
 releaseDeferred(c)
 if(!c.s.some(Boolean))c.addedAt=stamp
 else {
  c.addedAt=introducedAt(c)
  c.revisitAt=Math.max(stamp,(c.revisitAt||0)+1,(c.finishedAt||0)+1)
 }
}
function revisit(c){return (c.revisitAt||0)>(c.finishedAt||0)}
function finishRevisit(c){if(revisit(c))c.finishedAt=c.revisitAt}

// Fällige Richtungen einzeln planen. Neue Karten und Auffrischungen
// erhalten pro Runde genau eine Aufgabe, auch im gemischten Training.
function orderedCards(modes,free=false,audioOnly=false){
 let now=Date.now(),items=[],later=[],day=today(),audible=audioFilter()
 db.cards.forEach((c,i)=>{
  const waiting=reserve(c,day)
  if((!chosen(c)&&!waiting)||audioOnly&&!audible(c))return
  let available=modes.filter(m=>m!==1||audible(c))
  if(!available.length)return
  let ready=available.filter(m=>c.s[m]&&c.s[m].due<=now)
  if(waiting){
   later.push({i,modes:ready.length?ready:available,kind:5,time:c.pause.t,rank:Math.random()})
   return
  }
  if(ready.length){
   for(let m of ready)items.push({i,modes:[m],kind:0,time:c.s[m].due,rank:-Math.log(1-Math.random())/weight(c)})
   return
  }
  let unseen=available.filter(m=>!c.s[m])
  let again=revisit(c)
  if(!again&&!unseen.length&&!free)return
  let kind=again?1:!unseen.length?2:c.s.some(Boolean)?4:3
  let time=again?-c.revisitAt:kind===2?Math.min(...available.map(m=>c.s[m].due)):-introducedAt(c)
  items.push({i,modes:again||free?available:unseen,kind,time,rank:Math.random()})
 })
 if(!items.length)return later.sort((a,b)=>a.time-b.time||a.rank-b.rank)
 const tier=x=>x.kind===0?0:x.kind===2?2:1
 return spaceReviews(items.sort((a,b)=>tier(a)-tier(b)||a.time-b.time||a.rank-b.rank))
}
function order(m,free=false){
 return orderedCards([m],free).map(({i})=>({i,m}))
}
function variedRound(modes,limit,audioOnly=false){
 let items=orderedCards(modes,audioOnly,audioOnly),next=0
 return items.slice(0,limit).map(({i,modes:possible})=>{
  let m=possible.includes(modes[next])?modes[next]:possible[0]
  next=(modes.indexOf(m)+1)%modes.length
  return {i,m}
 })
}
function options(items,current){return items.map(([k,t])=>`<option value="${esc(k)}" ${k===current?'selected':''}>${esc(t)}</option>`).join('')}
function groups(){return [['','Gesamter Wortschatz'],['base','Bisherige Karten'],...lessons().map(([k,l])=>[k,l.name])]}
function filters(g,t,training){
 let event=training?'switchTraining()':'filterLibrary()',tags=[['','Alle Karten'],['often','Mehrfach importiert'],['new','Noch nicht bewertet'],...Object.entries(labels).filter(([k])=>!training||!['pause','known'].includes(k))]
 return `<div class="filters"><label>Lektion<select id="groupSelect" onchange="${event}">${options(groups(),g)}</select></label><label>Auswahl<select id="tagSelect" onchange="${event}">${options(tags,t)}</select></label></div>`
}
function switchTraining(){scope=$('groupSelect').value;tag=$('tagSelect').value;currentArea===1?practice():redrawToday()}
function selectTraining(g='',t=''){scope=g;tag=t;currentArea===1?practice():currentArea===2?selectionHome():redrawToday()}
function trainingPanel(){
 let count=availableSelection().length
 return `<section class="trainerSelect">${filters(scope,tag,true)}<div class="strip"><small>${count} aktive Karten</small><button onclick="planner()" class="tutorLink">Unterricht planen</button>${tutorLink()}<button onclick="overview()">Lektionen</button>${scope||tag?'<button onclick="selectTraining()">Zurücksetzen</button>':''}</div></section>`
}
function filterLibrary(){
 libGroup=$('groupSelect').value;libTag=$('tagSelect').value;search($('query').value)
}
function showLibrary(g='',t=''){libGroup=g;libTag=t;libQuery='';library()}
function markControl(c,i,k){
 return `<button class="${flagged(c,k)?'active':'plain'}" aria-pressed="${flagged(c,k)}" onclick="toggleFlag(${i},'${k}')">${flagged(c,k)?'✓ ':''}${k==='pause'&&deferred(c)?'Zurückstellung aufheben':labels[k]}</button>`
}
function toggleFlag(i,k){
 let c=db.cards[i];c[k]={t:Math.max(Date.now(),(c[k]?.t||0)+1),on:!flagged(c,k)}
 save()
 let states=$('flags'+i)
 if(states)states.innerHTML=Object.keys(labels).map(key=>markControl(c,i,key)).join('')
 if(libTag&& !matchesTag(c,libTag))search(libQuery)
 else if($('badge'+i))$('badge'+i).textContent=badgesFor(c)
}
function badgesFor(c){return [...Object.keys(labels).filter(k=>flagged(c,k)).map(k=>k==='pause'&&deferred(c)?'Zurückgestellt · zuletzt üben':labels[k]),...(freq(c)?[freq(c)+'× importiert']:[])].join(' · ')}
function search(q){
 libQuery=q
 let found=db.cards.map((c,i)=>({c,i})).filter(({c})=>inGroup(c,libGroup)&&matchesTag(c,libTag)&&norm(pair(c)).includes(norm(q)))
 if(libTag==='often')found.sort((a,b)=>freq(b.c)-freq(a.c))
 $('results').innerHTML=`<div class="strip"><b>${found.length} Treffer</b>${!q&&found.length&&!['pause','known'].includes(libTag)?'<button onclick="selectTraining(libGroup,libTag)">Auswahl trainieren</button>':''}</div>`+found.map(({c,i})=>`<div class="vocab"><div class="entry"><div><b class="pinText">${esc(c.p)}</b><br>${esc(c.d)}<br><small>${abilities(c).slice(0,3).map((v,j)=>v?['Gesprochen','Gehört','Gelesen'][j]:'').filter(Boolean).join(' · ')}</small> <small id="badge${i}">${badgesFor(c)}</small></div>${c.a?'<button onclick="speak('+i+')" aria-label="Anhören">'+icon('sound')+'</button>':''}<button onclick="change(${i})">Ändern</button></div><details><summary>Beispiele, Lernverlauf und Markierungen</summary><div class="row relatedActions"><button class="plain" onclick="examples(${i})">Beispiele</button><button class="plain" onclick="memoryView(${i})">Lernverlauf</button><button onclick="oneOpen(${i})">＋ Satz ergänzen</button></div><div class="row" id="flags${i}">${Object.keys(labels).map(k=>markControl(c,i,k)).join('')}</div>
 <small>${esc(groups().filter(([k])=>k&&inGroup(c,k)).map(x=>x[1]).join(' · ')||'Keine Lektion')}</small>
 <div class="row"><button onclick="assignGroup(${i})">Lektion hinzufügen</button></div></details></div>`).join('')
}
function assignGroup(i){
 let c=db.cards[i],all=lessons().filter(([g])=>!inGroup(c,g))
 page(assignGroup,1,`<section class="panel"><h2>${esc(c.p)}</h2><p>${esc(c.d)}</p><label>Zuordnung<select class="lessonChoice" id="assign" onchange="$('newName').hidden=!!this.value">${options([['','Neues Thema anlegen'],...all.map(([k,l])=>[k,l.name])],'')}</select></label><input id="newName" maxlength="80" placeholder="Zum Beispiel Restaurant" aria-label="Themenname"><div class="row"><button class="primary" onclick="commitAssignment(${i})">Hinzufügen</button><button onclick="menuBack()">Abbrechen</button></div></section>`)
}
function commitAssignment(i){
 let id=$('assign').value,name=$('newName').value.trim()
 if(!id&&!name)return alert('Gib bitte einen Themennamen ein.')
 if(!id)id=newGroup(name,false)
 attach(db.cards[i],id);save();library()
}
function newGroup(name,imported){
 let id=crypto.randomUUID();db.lessons??={};db.lessons[id]={name,date:Date.now(),t:Date.now(),imported};return id
}
function attach(c,id){c.groups=[...new Set([...(c.groups||[]),id])].sort()}
function overview(){
 let cards=groups().slice(2).concat([['base','Bisherige Karten']])
 page(overview,1,`<div class="strip"><h1>Lektionen</h1><button onclick="showLibrary()">Alle Vokabeln</button></div><p>Eine Karte behält in allen Lektionen denselben Lernstand. Der Balken zeigt, wie viele Karten du schon selbst bewertet oder als beherrscht markiert hast.</p>
 <div class="row"><button class="primary" onclick="imports()">Liste importieren</button><button onclick="showLibrary('','often')">Mehrfach importiert</button></div>
 ${cards.map(([k,title])=>{
 let list=db.cards.filter(c=>inGroup(c,k)),n=list.filter(c=>c.s.some(Boolean)||flagged(c,'known')).length,l=db.lessons?.[k]
 return `<section class="panel lesson"><small>${l?(l.imported?'Import':'Thema')+' · '+new Date(l.date).toLocaleDateString('de-DE'):'Vor Einführung der Lektionen'}</small><h2>${esc(title)}</h2>${importSummary(l)}
 ${meter('Bearbeitet',n+' / '+list.length,n,list.length)}<p>${list.filter(active).length} aktiv · ${list.filter(c=>c.a&&active(c)).length} mit Audio${list.some(deferred)?` · ${list.filter(deferred).length} zurückgestellt`:''}</p>
 ${l?lessonActions(k):''}<div class="row"><button class="primary" onclick="selectTraining('${k}')">Trainieren</button><button onclick="showLibrary('${k}')">Ansehen</button>${l?`<button class="plain" onclick="manageLesson('${k}')">Bearbeiten</button>`:''}</div></section>`
 }).join('')}
 <p>Zuerst übst du fällige Wiederholungen, danach die neuesten Importe und Einzelkarten. Innerhalb eines Imports wird gemischt. Im Wortschatz zurückgestellte oder als beherrscht markierte Karten pausieren bis zur Freigabe. In der Übung zurückgestellte Karten kommen frühestens morgen und erst nach den übrigen Aufgaben zurück.</p>`)
}
function manageLesson(id){
 page(manageLesson,1,`<section class="panel"><h2>Lektion bearbeiten</h2><label>Name<input id="rename" maxlength="80" value="${esc(db.lessons[id].name)}"></label><div class="row"><button class="primary" onclick="modifyLesson('${id}')">Speichern</button><button onclick="menuBack()">Abbrechen</button><button onclick="modifyLesson('${id}',true)">Lektion entfernen</button></div><p>Beim Entfernen bleiben die Karten und ihre Lernstände im Wortschatz.</p></section>`)
}
function modifyLesson(id,remove=false){
 if(remove&&!confirm('Nur die Lektion entfernen und alle Vokabeln behalten?'))return
 let name=$('rename').value.trim()
 if(!name&&!remove)return alert('Bitte gib einen Namen ein.')
 Object.assign(db.lessons[id],{name,t:Date.now(),removed:remove})
 if(remove){if(scope===id)scope='';if(libGroup===id)libGroup=''}
 save();overview()
}
function add(){
 if(!batch.length)return
 let existing=new Map(db.cards.map(c=>[pair(c),c]))
 const origin=!repair&&$('exampleOrigin')?.dataset?.key
 const parent=origin?db.cards.findIndex(c=>String(skillId(c))===origin):-1
 if(origin&&parent<0)return alert('Die Ausgangskarte wurde geändert. Bitte öffne ihre Beispiele erneut.')
 const linked=[],knownCount=batch.filter(c=>existing.has(pair(c))).length
 let create=!repair&&$('makeLesson').checked
 let name=$('lessonTitle').value.trim().slice(0,80)||'Übung vom '+new Date().toLocaleDateString('de-DE')
 let id=create?newGroup(name,true):'',stamp=Date.now()
 for(let c of batch){
 let old=existing.get(pair(c))
 if(old){if(!old.a&&c.a)old.a=c.a}
 else {old={...c,t:Date.now(),groups:[]};db.cards.push(old)}
 if(!repair)prioritize(old,stamp)
 if(parent>=0&&old!==db.cards[parent]&&linked.length<3)linked.push(db.cards.indexOf(old))
 if(id)attach(old,id)
 }
 if(linked.length)setExamples(parent,[...linked,...selectedExamples(parent)])
 if(id)db.lessons[id].summary={fresh:batch.length-knownCount,known:knownCount}
 clearPending();save();if(currentMenu?.view===imports)currentMenu=null
 if(parent>=0)return examples(parent)
 showLibrary(id)
}
function renderPending(skipped,offline){
 const warnings=importWarnings(batch)
 let known=new Map(db.cards.map(c=>[pair(c),c]))
 let fresh=batch.filter(c=>!known.has(pair(c))).length,updated=pending.length-fresh
 let identical=lessons().find(([k,l])=>l.imported&&batch.every(c=>known.get(pair(c))?.groups?.includes(k))&&db.cards.filter(c=>inGroup(c,k)).length===batch.length)
 $('preview').innerHTML=`<hr><h3>${fresh} neu · ${batch.length-fresh} schon vorhanden</h3>
 <p>${updated} mit neuem Audio · ${skipped} doppelte oder ungültige Zeilen</p>
 ${offline?'<p class="notice">Sprachmodell konnte nicht geladen werden. Versuche die Vorschau erneut oder ergänze das Audio später.</p>':''}
 <div ${repair||!batch.length?'hidden':''}>
 <label class="choice">Als eigene Lektion speichern<input type="checkbox" id="makeLesson" ${!identical?'checked':''} onchange="$('lessonTitle').disabled=!this.checked"></label>
 <input id="lessonTitle" maxlength="80" aria-label="Name der Lektion" value="${esc(suggestedTitle||'Übung vom '+new Date().toLocaleDateString('de-DE'))}" ${identical?'disabled':''}>
 <p>${identical?'Diese Liste entspricht „'+esc(identical[1].name)+'“. Für ein neues Gespräch kannst du trotzdem eine eigene Lektion anlegen.':'Bekannte Karten behalten alle Bewertungen. Eine Karte zählt einmal pro Importlektion.'}</p><p>Beim Übernehmen zählen auch vorhandene Karten zum aktuellen Import. Bereits gelernte Karten kommen nach den fälligen Wiederholungen einmal bevorzugt dran.</p></div>
 ${batch.length?`<button id="confirmList" class="primary" onclick="add()" ${!pending.length&&repair?'disabled':''}>Jetzt übernehmen</button>`:''}
 ${batch.map((c,i)=>`<div class="entry"><div><small>${known.has(pair(c))?'Vorhanden':'Neu'}${warnings[i]?' · '+warnings[i]:''}</small><br><b>${esc(c.p)}</b><br>${esc(c.d)}</div>${c.a?`<button onclick="tryVoice(${i})" aria-label="Hörprobe ${esc(c.p)}">${icon('sound')} Hörprobe</button>`:'<small>Ohne Audio</small>'}</div>`).join('')}`
}
let suggestedTitle=''
async function preview(onlyAudio=false,title=''){
 clearPreview();repair=onlyAudio;suggestedTitle=title
 const seq=previewSeq,box=$('preview'),raw=$('raw')
 box.textContent='Aussprache wird vorbereitet …'
 let skipped=0,all=new Map(db.cards.map(c=>[pair(c),c])),rows=new Map()
 for(let line of raw.value.trim().split(/\r?\n/)){
 if(!line.trim()||line.startsWith('```'))continue
 let [p,d,a,...extra]=parse(line)
 if(isHeading(p,d)||/^pinyin$/i.test(p)||/^:?-+:?$/.test(p))continue
 let c=make([toneEntry(p||''),d,decode(a)])
 if(extra.length||/[a-zü:][1-5](?!\d)/i.test(c.p)||!valid(c)){skipped++;continue}
 let prior=rows.get(pair(c))
 if(prior){if(!prior.a)prior.a=c.a;skipped++}else rows.set(pair(c),c)
 }
 let needs=[...rows.values()].some(c=>!c.a&&!all.get(pair(c))?.a)
 let model=needs?await loadModel():null
 if(seq!==previewSeq||box!==$('preview'))return
 for(let c of rows.values()){
 let found=all.get(pair(c))
 if(found?.a)c.a=found.a
 if(!c.a&&model)c.a=infer(c.p,c.d,model)
 if(!found||(!found.a&&c.a))pending.push(c)
 batch.push(c)
 }
 renderPending(skipped,needs&&!model)
}
