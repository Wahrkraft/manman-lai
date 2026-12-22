// Wortschatz: Lektionen, Wörter und Wörterbuch hinter einem Umschalter, kompakte Listen
// mit seitenweiser Anzeige und „Vorziehen“ (höchste Priorität direkt nach den fälligen Wiederholungen).
const pageSize=50
let shown={}
const more=(key,count)=>count>(shown[key]||pageSize)?`<button class="wide moreRows" onclick="shown['${key}']=(shown['${key}']||${pageSize})+${pageSize};${key==='words'?'search(libQuery)':key==='dict'?"findWord($('wordQuery').value)":'auditAgain()'}">Weitere ${Math.min(pageSize,count-(shown[key]||pageSize))} von ${count-(shown[key]||pageSize)} anzeigen</button>`:''
const limit=(key,list)=>list.slice(0,shown[key]||pageSize)
function wordNav(active){
 const tabs=[['Lektionen','topMenu();overview()'],['Wörter','topMenu();showLibrary()'],['Wörterbuch','topMenu();dictionary()'],['Texte','topMenu();texts()']]
 return `<div class="libHead"><h1>Wortschatz</h1><details class="pop"><summary class="round" aria-label="Hinzufügen">${icon('plus')}</summary>${menuShade}<div class="popMenu"><button onclick="oneOpen()">Wort oder Satz anlegen</button><button onclick="imports()">Liste importieren</button><button onclick="topMenu();texts()">Text einfügen</button></div></details><details class="pop"><summary class="round" aria-label="Weitere Werkzeuge">•••</summary>${menuShade}<div class="popMenu"><button onclick="audit()">Wortschatz prüfen</button><button onclick="showLibrary('','often')">Mehrfach importiert</button><button onclick="vault()">Sicherung und Export</button></div></details></div>
 <div class="seg" role="tablist">${tabs.map(([t,go],j)=>`<button role="tab" aria-selected="${j===active}" ${j===active?'class="on"':''} onclick="${go}">${t}</button>`).join('')}</div>`
}
// Vorgezogen: Die Karte kommt vor allen neuen Karten und Auffrischungen, nur fällige Wiederholungen gehen vor.
function pullForward(c,stamp){
 if(!active(c))return false
 // Neue Karten behalten ihr Importdatum, damit „Vorziehen aufheben“ sie wieder einreiht wie zuvor.
 if(c.s.some(Boolean))prioritize(c,stamp)
 else {releaseDeferred(c);c.revisitAt=Math.max(stamp,(c.revisitAt||0)+1,(c.finishedAt||0)+1)}
 return true
}
function pullCard(i){
 const c=db.cards[i]
 if(revisit(c))finishRevisit(c)
 else pullForward(c,Date.now())
 save();search(libQuery)
}
function pullLesson(k){
 const list=db.cards.filter(c=>inGroup(c,k)),open=list.filter(active),on=open.length>0&&open.every(revisit),stamp=Date.now()
 let n=0
 for(const c of list){if(on){if(revisit(c)){finishRevisit(c);n++}}else if(pullForward(c,stamp))n++}
 save();overview()
 $('msg').textContent=on?`Vorziehen aufgehoben · ${n} Karten`:`${n} Karten vorgezogen · sie kommen direkt nach den fälligen Wiederholungen dran.`
}
function lessonTrain(k,t=''){scope=k;tag=t;start(-1)}
function library(){
 page(library,1,`${wordNav(1)}<input value="${esc(libQuery)}" id="query" type="search" placeholder="Pinyin oder Deutsch suchen" aria-label="Suchen" oninput="shown.words=0;search(this.value)">
 <details class="filterPanel" ${libGroup||libTag?'open':''}><summary>Filter${libGroup||libTag?' · aktiv':''}</summary><div id="filterBox">${filters(libGroup,libTag,false)}</div>${db.lessons?.[libGroup]?.imported?`<div class="row">${importSummary(db.lessons[libGroup])}</div>`:''}</details>
 <p id="summary">${db.cards.length} Einträge · ${db.cards.filter(c=>c.a).length} mit Audiodaten</p><section class="panel wordList" id="results"></section>`)
 search(libQuery);scene="library";setTimeout(sync,0)
}
function search(q){
 if(q!==libQuery)shown.words=0
 libQuery=q
 let found=db.cards.map((c,i)=>({c,i})).filter(({c})=>inGroup(c,libGroup)&&matchesTag(c,libTag)&&norm(pair(c)).includes(norm(q)))
 if(libTag==='often')found.sort((a,b)=>freq(b.c)-freq(a.c))
 $('results').innerHTML=`<div class="strip"><b>${found.length} Treffer</b>${!q&&found.length&&!['pause','known'].includes(libTag)&&(libGroup||libTag)?'<button onclick="lessonTrain(libGroup,libTag)">Auswahl üben</button>':''}</div>`+limit('words',found).map(({c,i})=>wordRow(c,i)).join('')+more('words',found.length)
}
function wordRow(c,i){
 const skills=abilities(c).slice(0,3).map((v,j)=>v?['Gesprochen','Gehört','Gelesen'][j]:'').filter(Boolean).join(' · ')
 return `<div class="vocab${revisit(c)?' isPulled':''}"><details><summary><b class="pinText">${esc(c.p)}</b><span>${esc(c.d)}</span><small id="badge${i}">${[revisit(c)?'Vorgezogen':'',badgesFor(c)].filter(Boolean).join(' · ')}</small></summary>
 <div class="wordTools"><small>${skills||'Noch nicht bewertet'} · ${esc(groups().filter(([k])=>k&&inGroup(c,k)).map(x=>x[1]).join(' · ')||'Keine Lektion')}</small>
 <div class="row relatedActions">${active(c)?`<button class="${revisit(c)?'active':'primary'}" onclick="pullCard(${i})">${revisit(c)?'Vorziehen aufheben':'Vorziehen'}</button>`:''}<button onclick="change(${i})">Ändern</button><button class="plain" onclick="examples(${i})">Beispiele</button><button class="plain" onclick="memoryView(${i})">Lernverlauf</button><button onclick="oneOpen(${i})">＋ Satz ergänzen</button><button onclick="assignGroup(${i})">Lektion hinzufügen</button>${textFind(c)?`<button class="plain" onclick="textJump(${i})">Im Text zeigen</button>`:''}</div>
 <div class="row" id="flags${i}">${Object.keys(labels).map(k=>markControl(c,i,k)).join('')}</div></div></details>${c.a?`<button class="round" onclick="speak(${i})" aria-label="Anhören">${icon('sound')}</button>`:''}</div>`
}
function overview(){
 let cards=groups().slice(2).concat([['base','Bisherige Karten']])
 page(overview,1,`${wordNav(0)}<div id="sheet" hidden></div><section class="panel lessonList">${cards.map(([k,title])=>{
  let list=db.cards.filter(c=>inGroup(c,k)),n=list.filter(c=>c.s.some(Boolean)||flagged(c,'known')).length,l=db.lessons?.[k],up=list.filter(revisit).length
  return `<button class="lessonRow" onclick="lessonSheet('${k}')"><span><b>${esc(title)}</b><small>${l?(l.imported?'Import':'Thema')+' · '+new Date(l.date).toLocaleDateString('de-DE')+' · ':''}${list.length} Karten${up?` · <em>${up} vorgezogen</em>`:''}</small><i class="bar"><i style="width:${list.length?Math.round(n*100/list.length):0}%"></i></i></span><strong>${list.length?Math.round(n*100/list.length):0} %</strong></button>`
 }).join('')}</section>
 <details class="panel"><summary>So wird geübt</summary><p>Eine Karte behält in allen Lektionen denselben Lernstand. Der Balken zeigt, wie viele Karten du schon selbst bewertet oder als beherrscht markiert hast. Zuerst übst du fällige Wiederholungen, dann vorgezogene Karten, danach die neuesten Importe und Einzelkarten. Im Wortschatz zurückgestellte oder als beherrscht markierte Karten pausieren bis zur Freigabe. In der Übung zurückgestellte Karten kommen frühestens morgen und erst nach den übrigen Aufgaben zurück.</p></details>`)
}
function lessonSheet(k){
 const title=groups().find(([g])=>g===k)?.[1]??'Bisherige Karten',l=db.lessons?.[k],list=db.cards.filter(c=>inGroup(c,k))
 const n=list.filter(c=>c.s.some(Boolean)||flagged(c,'known')).length,open=list.filter(active),on=open.length>0&&open.every(revisit)
 const box=$('sheet');box.hidden=false
 box.innerHTML=`<div class="sheetShade" onclick="closeSheet()"></div><section class="sheetBox" role="dialog" aria-modal="true" aria-label="${esc(title)}"><button class="round sheetClose" aria-label="Schließen" onclick="closeSheet()">✕</button><h2>${esc(title)}</h2>
 <p>${list.length} Karten · ${list.filter(c=>c.a&&active(c)).length} mit Audio · ${n} bearbeitet${list.some(deferred)?` · ${list.filter(deferred).length} zurückgestellt`:''}</p>${importSummary(l)}
 <button class="primary wide" onclick="lessonTrain('${k}')">Trainieren</button>
 <button class="wide ${on?'active':''}" onclick="pullLesson('${k}')">${on?'Vorziehen aufheben':'Lektion vorziehen'}</button>
 <div class="sheetGrid"><button onclick="showLibrary('${k}')">Wörter ansehen</button><button onclick="scope='${k}';tag='';trainingHub()">Fehlerrunde</button>${l?`<button onclick="lessonStart('${k}',1)">Dialog vorbereiten</button><button onclick="lessonStart('${k}',0)">Nächste Stunde planen</button>`:''}${l?.text&&textStore()[l.text]&&!textStore()[l.text].removed?`<button onclick="textView('${l.text}')">Text lesen</button>`:''}</div>
 ${l?`<button class="plain wide" onclick="manageLesson('${k}')">Umbenennen oder entfernen</button>`:''}</section>`
}
function closeSheet(){const box=$('sheet');if(box){box.hidden=true;box.innerHTML=''}}
