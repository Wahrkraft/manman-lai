// Startseite und Übungsseite: eine Hauptaufgabe oben, alles Weitere geordnet darunter.
// „Schwere nochmal“: Karten, die in den letzten 7 Tagen mit Nochmal oder Schwer bewertet wurden.
function hardTasks(limit=10){
 const since=dayAt(-6),missed=new Map(),audible=audioFilter()
 for(const [key,session] of Object.entries(db.sessions||{})){
  if(key.slice(0,10)<since)continue
  for(const [id,m,r] of session.events)if(r===0||r===1)missed.set(id+'-'+m,true)
 }
 const found=[]
 db.cards.forEach((c,i)=>{
  if(!active(c))return
  const ids=[skillId(c),...(c.aliases||[])]
  for(const m of [0,1,2]){
   if(m===1&&!audible(c))continue
   if(!ids.some(id=>missed.has(id+'-'+m)))continue
   const s=c.s[m]
   found.push({i,m,preview:true,weak:true,open:s?.r!=null&&s.r<2,t:s?.t||0})
  }
 })
 const seen=new Set()
 return found.sort((a,b)=>b.open-a.open||b.t-a.t).filter(x=>!seen.has(x.i)&&seen.add(x.i)).slice(0,limit)
}
function hardStart(){
 const tasks=hardTasks()
 if(!tasks.length)return home()
 queue=tasks;total=tasks.length;mode=-1;miss=[];seen=0;again=false;unlockClips();card()
}
// Erste Wiederholung eines frisch gelernten Worts (FSRS: bisher nur eine Bewertung in dieser Richtung).
const firstReview=s=>Array.isArray(s?.f)&&s.f[2]<=1
// Fällige Aufgaben der nächsten 7 Tage, getrennt nach echten Wiederholungen und ersten Wiederholungen.
// later: Aufgaben, die erst nach diesen 7 Tagen fällig werden (gut gewusste Karten springen oft dorthin).
function weekSplit(now=new Date()){
 audioSeen=audioSignature()
 const ends=Array.from({length:7},(_,i)=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+i+1).getTime())
 const real=ends.map(()=>0),fresh=ends.map(()=>0),ok=audioFilter()
 let later=0
 for(const c of db.cards)if(active(c))c.s.forEach((s,m)=>{
  if(!s||m===1&&!ok(c))return
  const i=ends.findIndex(t=>s.due<t)
  if(i>=0)(firstReview(s)?fresh:real)[i]++
  else later++
 })
 return {real,fresh,later}
}
// Tipp auf den Stapel: bis zu 10 fällige Aufgaben mit Bewertung, echte Wiederholungen zuerst.
function dueTasks(limit=10){
 const items=orderedCards(canSpeak()?[0,1,2]:[0,2]).filter(x=>x.kind===0).map(({i,modes})=>({i,m:modes[0]}))
 const first=q=>firstReview(db.cards[q.i].s[q.m])?1:0
 return items.map((q,n)=>({q,n})).sort((a,b)=>first(a.q)-first(b.q)||a.n-b.n).slice(0,limit).map(x=>x.q)
}
function dueStart(){
 scope='';tag=''
 const tasks=dueTasks()
 if(!tasks.length)return home()
 unlockClips();mode=-1;queue=tasks;total=tasks.length;miss=[];seen=0;again=false;startRun();card()
}
function homeStats(p,m){
 const {real,fresh,later}=weekSplit(),week=real.map((n,j)=>n+fresh[j]),act=db.cards.filter(active),begun=act.filter(c=>c.s.some(Boolean)).length
 const solid=act.filter(c=>c.s.some(Boolean)&&c.s.every(s=>!s||s.days>=21)).length
 const lastWeek=Array.from({length:7},(_,j)=>m.days[dayAt(j-6)]?.n||0).reduce((a,b)=>a+b,0)
 const due=week[0],max=Math.max(1,...week)
 const line=due?`Heute fällig: ${real[0]} ${real[0]===1?'Wiederholung':'Wiederholungen'}${fresh[0]?` und ${fresh[0]} frisch gelernte ${fresh[0]===1?'Aufgabe':'Aufgaben'} zum ersten Mal`:''}. Danach ist dein Stapel für heute leer.`:m.streak>1?`${m.streak} Tage in Folge geübt. Morgen wird es Tag ${m.streak+1}.`:begun<act.length?`Alles wiederholt. Zeit für neue Wörter: ${act.length-begun} warten noch auf dich.`:'Alles wiederholt. Dein ganzer Wortschatz ist in Bewegung.'
 const label=j=>j===0?'Heute':j===1?'Morgen':new Date(dayAt(j)+'T12:00:00').toLocaleDateString('de-DE',{weekday:'short'}).replace('.','')
 const col=j=>`<b>${week[j]}</b><span class="col" style="height:${Math.max(4,Math.round(week[j]*100/max))}%"><i class="fresh" style="flex:${fresh[j]}"></i><i class="real" style="flex:${real[j]}"></i></span><small>${label(j)}</small>`
 return `<section class="panel stack"><h2>Dein Stapel</h2><p class="stackLine">${line}</p>
 <div class="forecast" aria-label="Fällige Aufgaben der nächsten sieben Tage">${week.map((n,j)=>j===0&&due?`<button class="now" onclick="dueStart()" aria-label="Heute ${real[0]} Wiederholungen und ${fresh[0]} erste Wiederholungen fällig, nächste 10 wiederholen">${col(j)}</button>`:`<div${j===0?' class="now"':''}>${col(j)}</div>`).join('')}<div class="later" aria-label="${later} Aufgaben erst in mehr als einer Woche fällig"><b>${later}</b><span class="col" style="height:${Math.max(4,Math.min(100,Math.round(later*100/max)))}%"><i class="later" style="flex:1"></i></span><small>Später</small></div></div>
 <div class="stackKey"><span><i class="real"></i>Wiederholung</span><span><i class="fresh"></i>Frisch gelernt, erste Wiederholung</span><span><i class="later"></i>Später: in mehr als 7 Tagen</span></div>
 ${due?`<button class="primary wide dueGo" onclick="dueStart()">${icon('play')} Nächste ${Math.min(10,due)} wiederholen</button>`:''}
 <div class="stackTiles"><div><b>${m.streak}</b><small>${m.streak===1?'Tag':'Tage'} in Folge</small></div><div><b>${lastWeek}</b><small>Karten in 7 Tagen</small></div><div><b>${solid}</b><small>sicher, 3+ Wochen</small></div></div>
 <div class="begun"><div class="strip"><span>Begonnen</span><b>${begun} von ${act.length}</b></div><i class="bar"><i style="width:${act.length?begun*100/act.length:0}%"></i></i></div></section>`
}
function dashboard(p,count,m){
 const date=new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})
 const g=targets(),hard=hardTasks().length
 const goal=g.type==='time'?duration(m.now.time).replace(/ \d+ s$/,'')+' / '+g.minutes+' min':m.now.n+'/'+g.cards
 const n=p.tasks.length
 const intro=!count?'Es sind keine Karten aktiv.':p.hit?'Tagesziel erreicht! Du kannst freiwillig weiterüben.':!n?'Gerade ist alles erledigt.':'Noch '+planLeft(p)+' bis zum Tagesziel.'
 const hero=`<section class="hero">${$('land').innerHTML}<div><h1>${p.hit?'Hěn hǎo!':'Nǐ hǎo!'}</h1><div class="goalCount${p.hit?' hit':''}">${goal}</div>
 <p>${intro}</p>
 ${n?`<button class="primary" onclick="startDaily()">${icon('play')} ${n===1?'1 Karte':n+' Karten'} üben · ca. ${planDuration(n*p.pace)}</button>`:count?'<button class="primary" onclick="start(-1)">Freie Runde</button>':'<button class="primary" onclick="showLibrary()">Wortschatz öffnen</button>'}
 </div></section>`
 const parts=planPanel(p,count,true)
 return storagePanel(true)+`<div class="strip dayline"><b>${date}</b></div>`+hero+
  `<button class="wide hardAgain" onclick="hardStart()" ${hard?'':'disabled'}>${icon('wave')}<span>Schwere nochmal<small>${hard?hard+(hard===1?' Karte':' Karten')+' aus den letzten 7 Tagen · ohne Bewertung':'Keine schweren Karten in den letzten 7 Tagen'}</small></span></button>`+
  (p.hit?'':`<div class="dashboard">${goalPanel(m)}${n?parts[1]:''}</div>`)+
  homeStats(p,m)+
  `<button class="wide audioLink speechEntry" onclick="planner()">${icon('mic')}<span>Unterricht planen<small>Mit dem ChatGPT-Tutor sprechen</small></span>${icon('play')}</button>`
}
function practice(){
 scope='';tag=''
 const ok=canSpeak(),dueIn=m=>orderedCards([m]).filter(x=>x.kind===0).length,hard=hardTasks().length,weak=weakTasks().length,pairs=tonePairs().length
 const row=(go,title,sub,count='',off=false)=>`<button class="pickRow" onclick="${go}" ${off?'disabled':''}><span><b>${title}</b><small>${sub}</small></span>${count!==''?`<em>${count}</em>`:''}<i aria-hidden="true">›</i></button>`
 const group=(title,rows)=>`<h2 class="pickHead">${title}</h2><section class="panel pickGroup">${rows.join('')}</section>`
 page(practice,'practice','<h1>Üben</h1>'+soundStatus()+
  group('Karten',[...names.map((x,m)=>row(`start(${m})`,x,sub[m],(m!==1||ok)?dueIn(m)+' fällig':'',m===1&&!ok)),row('start(-1)','Freie Runde','Alle drei Richtungen gemischt')])+
  group('Freihändig',[row('audioSettings()','Audiomodus','Hören, nachdenken und auflösen, ohne Bildschirm')])+
  group('Aussprache',[row('studioMenu()','Sprechtraining','Aufnehmen, Shadowing, Sätze verändern, Dialoge'),row('toneStart(false)','Töne unterscheiden','Grundübung mā, má, mǎ, mà'),row('toneStart(true)','Eigene Tonpaare','Ähnliche Wörter aus deinem Wortschatz',pairs||'',!pairs)])+
  group('Schwachstellen',[row('hardStart()','Schwere nochmal','Nochmal und Schwer der letzten 7 Tage · ohne Bewertung',hard||'',!hard),row('weakStart()','Fehlerrunde','Unsichere Karten der letzten 4 Wochen · ohne Bewertung',weak?Math.min(10,weak):'',!weak),row('trainingHub()','Meine Baustellen','Fehlerrunde, Töne und Erklärungen')])+
  group('Mit dem Tutor',[row('planner()','Unterricht planen','Auftrag für den ChatGPT-Sprachmodus'),row('openTutor()','Tutor-Liste','Vorgemerkte Wörter und Sätze',tutorCards().length||'')])+
  '<details class="panel"><summary>So übst du</summary><p>Sprich laut, decke die Lösung auf und schätze dich selbst ein. Zuerst kommen fällige Wiederholungen, dann vorgezogene und die neuesten Karten. Jede Richtung hat ihren eigenen Wiederholungsplan. Mit „Nochmal“ kommt die Karte am Ende der Runde erneut dran. Welche Wörter zuerst drankommen, legst du im Wortschatz mit „Vorziehen“ fest.</p></details>')
}
