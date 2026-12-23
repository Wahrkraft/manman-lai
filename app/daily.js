const planNames=['Fällig','Auffrischung','Frei','Neu','Andere Richtung','Zurückgestellt']
function dailyPlan(m=metrics()){
 const g=targets(),todayStats=m.now,now=Date.now(),since=dayAt(-13)
 let ms=0,n=0
 for(let [key,s] of Object.entries(db.sessions||{})){
 if(key.slice(0,10)<since)continue
 let count=s.events.filter(e=>!e[3]&&e[2]>=0).length
 if(count&&s.time>s.audio+(s.speaking||0)){ms+=s.time-s.audio-(s.speaking||0);n+=count}
 }
 const personal=n>=5&&ms>=n*2000
 const pace=personal?Math.round(Math.max(6,Math.min(90,ms/n/1000))):20
 const cardsLeft=g.type==='time'?0:Math.max(0,g.cards-todayStats.n)
 const timeLeft=g.type==='cards'?0:Math.max(0,g.minutes*60000-todayStats.time)
 let limit=Math.min(10,cardsLeft||Infinity,timeLeft?Math.max(1,Math.floor(timeLeft/1000/pace)):Infinity)
 let modeAttempts=[0,0,0],modeMiss=[0,0,0]
 for(let [date,x] of Object.entries(m.days))if(date>=since)for(let [,j,r] of x.events)if(r>=0){modeAttempts[j]++;if(r<2)modeMiss[j]++}
 let items=orderedCards(canSpeak()?[0,1,2]:[0,2])
 const freshLeft=newAllowance()
 if(freshLeft<Infinity){let n=0;items=items.filter(x=>x.kind!==3||n++<freshLeft)}
 let countDue=items.filter(x=>x.kind===0).length
 let tasks=[],counts=planNames.map(()=>0),directions=[0,0,0]
 const modeWeight=[1,.94,.36].map((v,j)=>v*(1+modeMiss[j]/(modeAttempts[j]+3)))
 if(!m.hit)for(let {i,kind,modes} of items.slice(0,limit)){
 let hist=m.trouble.get(skillId(db.cards[i]))
 function score(j){
 let s=db.cards[i].s[j]
 return modeWeight[j]/(directions[j]+1)+(hist?.miss[j]||0)/(1+(hist?.n||0))+(s?Math.min(1,(now-dueAt(s))/86400000/5)+(s.days===0?1:0):0)
 }
 let j=modes.reduce((a,b)=>score(b)>score(a)?b:a)
 tasks.push({i,m:j,kind});counts[kind]++;directions[j]++
 }
 return {tasks,counts,directions,pace,personal,cardsLeft,timeLeft,countDue,hit:m.hit}
}
function planDuration(seconds){let minutes=Math.floor(seconds/60),s=seconds%60;return (minutes?minutes+' min':'')+(s?(minutes?' ':'')+s+' s':'')}
function planLeft(p){
 let items=[]
 if(p.cardsLeft)items.push(p.cardsLeft+(p.cardsLeft===1?' Karte':' Karten'))
 if(p.timeLeft)items.push(planDuration(Math.ceil(p.timeLeft/1000)))
 return items.join(' und ')
}
function planPanel(p,amount,separate=false){
 let n=p.tasks.length
 const intro=!amount?'In dieser Auswahl sind keine Karten aktiv.':p.hit?'Tagesziel erreicht! Du kannst freiwillig weiterüben.':!n?'Für diese Auswahl ist gerade alles erledigt.':'Noch '+planLeft(p)+' bis zum Tagesziel.'
 const hero=`<section class="hero">${$('land').innerHTML}<div><div class="tag">Dein Tagestraining · A1–A2</div><h1>${p.hit?'Hěn hǎo!':'Nǐ hǎo!'}</h1>
 <p>${intro}</p>
 ${n?`<button class="primary" onclick="startDaily()">${icon('play')} ${n===1?'1 Karte':n+' Karten'} üben · ca. ${planDuration(n*p.pace)}</button>`:amount?'<button class="primary" onclick="start(-1)">Freie Runde</button>':'<button class="primary" onclick="selectTraining()">Alle Karten anzeigen</button>'}
 </div></section>`
 const detail=n?`<section class="panel daily"><div class="strip"><h3>Nächste Runde</h3></div>
 <div class="planBar" aria-hidden="true">${p.counts.map((v,j)=>v?'<i class="cat'+j+'" style="flex:'+v+'"></i>':'').join('')}</div>
 <div class="planKey">${p.counts.map((v,j)=>v?'<span><i class="cat'+j+'"></i><b>'+v+'</b> '+planNames[j]+'</span>':'').join('')}</div>
 <small>${p.directions.map((v,i)=>v?v+'× '+names[i]:'').filter(Boolean).join(' · ')}</small>
 <details><summary>Wie wird die Runde geplant?</summary><p>Zuerst kommen alle fälligen Wiederholungen deiner Auswahl, bei Bedarf über mehrere Runden. Danach folgen neue und erneut importierte Karten, Einzelkarten und zusammengeführte Karten von neu nach alt. Innerhalb eines Imports wird gemischt. Bereits gelernte Karten werden nach erneutem Import oder Zusammenführen einmal bevorzugt abgefragt.</p><p>Zurückgestellte Karten aus Übungen kommen frühestens am nächsten Tag und erst nach den übrigen Aufgaben zurück. Im Wortschatz kannst du die Zurückstellung unter „Markierungen“ aufheben.</p><p>Deine Schätzung liegt bei ${p.pace} Sekunden pro Karte${p.personal?' anhand deiner letzten 14 Tage':' als Startwert'}. Bei zwei Zielen plane ich zunächst bis zum näheren Ziel, dann bis zum zweiten. Du kannst jederzeit beenden. Am Rundenende übst du vergessene Karten noch einmal.</p></details></section>`:''
 return separate?[hero,detail]:hero+detail
}
function startDaily(){
 let plan=dailyPlan()
 if(!plan.tasks.length)return home()
 unlockClips()
 mode=-2;queue=plan.tasks;total=queue.length;miss=[];seen=0;again=false
 startRun();card()
}
function dailyNext(){
 let p=dailyPlan()
 return `<p>${p.hit?'Für heute hast du dein Ziel erreicht.':p.tasks.length?'Noch '+planLeft(p)+' bis zum Tagesziel.':'In deiner Auswahl ist gerade keine weitere Aufgabe offen.'}</p><div class="row"><button onclick="home()">Übersicht</button>${p.tasks.length?'<button class="primary" onclick="startDaily()">Tagestraining fortsetzen</button>':''}</div>`
}
let planRefreshAt=Infinity
function watchPlan(){
 let now=Date.now()
 planRefreshAt=dayStart(dayAt(1))
 for(let c of db.cards)if(chosen(c))for(let state of c.s)if(state&&dueAt(state)>now)planRefreshAt=Math.min(planRefreshAt,dueAt(state))
}
function refreshToday(){
 audioSettled()
 if(scene==='home'&&!document.hidden&&Date.now()>=planRefreshAt)redrawToday()
}
setInterval(refreshToday,30000)
document.addEventListener('visibilitychange',refreshToday)
// Tageslimit für nie gezeigte Karten im Tagestraining. Gezählt werden Karten, die heute zum ersten Mal bewertet wurden.
function newLimit(){const f=targets().fresh;return f===null?Infinity:Number.isInteger(f)&&f>=0?f:10}
// Kennt der Lernstand einer Richtung mehr Wiederholungen (f[2]) als heute aufgezeichnet, wurde das Wort schon früher geübt
// und die Aufzeichnung ist unvollständig (ältere Importe). Solche Wörter zählen nicht als neu.
function newToday(){
 const first=new Map(),count=new Map(),day=today(),alias=aliasMap()
 for(const [key,x] of Object.entries(db.sessions||{})){
  const d=key.slice(0,10)
  for(const [old,m,r] of x.events)if(r>=0){
   const id=alias.get(old)??old
   if(!first.has(id)||d<first.get(id))first.set(id,d)
   if(d===day)count.set(id+'|'+m,(count.get(id+'|'+m)||0)+1)
  }
 }
 let n=0
 for(const c of db.cards){const id=skillId(c);if(first.get(id)===day&&c.s.every((s,m)=>!s||Array.isArray(s.f)&&s.f[2]<=(count.get(id+'|'+m)||0)))n++}
 return n
}
function newAllowance(){const l=newLimit();return l===Infinity?l:Math.max(0,l-newToday())}
