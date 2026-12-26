function nextWeek(now=new Date()){
 const ends=Array.from({length:7},(_,i)=>dayStart(dayAt(i+1,dayOf(+now))))
 const counts=ends.map(()=>0),ok=audioFilter()
 for(const c of db.cards)if(active(c))c.s.forEach((s,m)=>{
  if(!s||m===1&&!ok(c))return
  const i=ends.findIndex(t=>dueAt(s)<t)
  if(i>=0)counts[i]++
 })
 return counts
}
function outlook(){
 const days=nextWeek(),max=Math.max(1,...days)
 return '<details class="panel"><summary>Fällige Aufgaben · 7 Tage · '+days.reduce((a,b)=>a+b,0)+'</summary><p>Alle aktiven Karten, jede verfügbare Richtung einzeln. Heute enthält auch Rückstände. Neue Bewertungen können die Termine verschieben.</p>'+days.map((n,i)=>meter(i?new Date(dayAt(i)+'T12:00:00').toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'short'}):'Heute',n,n,max)).join('')+'</details>'
}
let run=null,clockStart=0
const dayAt=(n,d=today())=>{let x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return x.toLocaleDateString('sv-SE')}
const duration=ms=>{let s=Math.floor(ms/1000);return s<60?s+' s':s<3600?Math.floor(s/60)+' min '+s%60+' s':Math.floor(s/3600)+' h '+Math.floor(s/60)%60+' min'}
const pct=(a,b)=>b?Math.round(a*100/b)+' %':'–'
const skillId=c=>{let h=2166136261;for(let ch of pair(c))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0}
function targets(){return db.goal||{type:'cards',cards:10,minutes:10,t:0}}
function mergeStats(a,b){
 let sessions={...a.sessions}
 for(let [k,v] of Object.entries(b.sessions||{}))if(/^\d{4}-\d\d-\d\d:[a-f0-9-]{36}$/.test(k)&&v.v>(sessions[k]?.v||0))sessions[k]=v
 return {sessions,goal:(b.goal?.t||0)>(a.goal?.t||0)?b.goal:a.goal,snap:mergeSnap(a,b)}
}
function bucket(d=today()){
 db.sessions??={}
 let key=d+':'+device
 let x=db.sessions[key]??={v:0,time:0,audio:0,replays:0,early:0,events:[]}
 x.v++;return x
}
function startRun(audio=false){
 run={audio,time:0,ratings:[0,0,0,0],heard:0,replays:0,early:0,old:metrics(),bad:[]}
 clockStart=syncMark=Date.now()
}
function tick(resume=true){
 if(!run)return
 let now=Date.now(),elapsed=clockStart?Math.max(0,Math.min(now-clockStart,run.audio?300000:90000)):0
 if(elapsed){let x=bucket();x.time+=elapsed;if(studio)x.speaking=(x.speaking||0)+elapsed;if(run.audio)x.audio+=elapsed;run.time+=elapsed}
 clockStart=resume&&!document.hidden?now:0
}
function stopRun(){if(run){tick(false);run=null;save()}}
document.addEventListener('visibilitychange',()=>{
 if(!run||run.audio||studio||exClock)return
 if(document.hidden){tick(false);save()}else tick()
})
addEventListener('pagehide',()=>{if(run){tick(false);save()}})
function audioAction(action){
 if(!run)return
 if(action==='repeat'||action==='answer'){let k=action==='repeat'?'replays':'early';bucket()[k]++;run[k]++}
 tick()
}
function heard(q){
 if(!run||q.heard)return
 tick();let x=bucket()
 finishRevisit(db.cards[q.i])
 q.heard=[today(),x.events.length]
 x.events.push([skillId(db.cards[q.i]),q.m,-1,1]);run.heard++;save()
}
// Ereignis: [Karten-ID, Richtung, Bewertung, Audiomodus, Ergebnis]. Das Ergebnis (0 = heute erneut fällig,
// 1 = auf einen späteren Tag verschoben) setzt recordRating nach der Planung. Ältere Ereignisse haben es nicht.
function mark(q,r){
 if(!run)startRun(!!player)
 tick();run.ratings[r]++
 if(r<2)run.bad.push({i:q.i,m:q.m})
 if(q.heard){
 let [day,j]=q.heard,e=bucket(day).events[j];e[2]=r;return e
 }
 const e=[skillId(db.cards[q.i]),q.m,r,+run.audio];bucket().events.push(e);return e
}
function metrics(){let alias=aliasMap();
 let days={},ratings=[],trouble=new Map(),audio=0,time=0,replays=0,early=0
 function day(k){return days[k]??={rated:db.log[k]||0,passive:0,time:0,events:[]}}
 for(let k of Object.keys(db.log))day(k)
 for(let [k,x] of Object.entries(db.sessions||{})){
 let z=day(k.slice(0,10));z.time+=x.time;time+=x.time;audio+=x.audio;replays+=x.replays;early+=x.early
 for(let e of x.events){z.events.push(e);if(e[2]<0){z.passive++;continue}
 ratings.push(e)
 let key=alias.get(e[0])??e[0];let item=trouble.get(key)||{ok:0,n:0,miss:[0,0,0]}
 item.n++;if(e[2]>=2)item.ok++;else item.miss[e[1]]++;trouble.set(key,item)
 }}
 let now=day(today()),total=0,best=0,longest=0,chain=0,prev,passive=0,rest=restDays()
 for(let k of Object.keys(days).sort()){
 let x=days[k];x.n=x.rated+x.passive;passive+=x.passive;total+=x.n;best=Math.max(best,x.n)
 if(!x.n)continue
 chain=prev&&bridged(prev,k,rest)?chain+1:1;prev=k;longest=Math.max(longest,chain)
 }
 let streak=prev&&(prev===today()||bridged(prev,today(),rest))?chain:0
 let problems=db.cards.flatMap((c,i)=>{let u=trouble.get(skillId(c));return u&&u.ok<u.n?[{...u,i,m:u.miss.indexOf(Math.max(...u.miss))}]:[]}).sort((a,b)=>a.ok/a.n-b.ok/b.n||b.n-a.n)
 let g=targets(),hit=(g.type==='time'||now.n>=g.cards)&&(g.type==='cards'||now.time>=60000*g.minutes)
 const out={days,now,total,passive,ratings,trouble,audio,time,replays,early,best,longest,streak,hit,problems,week:weekInfo(days,rest)}
 return Object.assign(out,mileState(out))
}
function meter(label,value,n,max,color='#128775'){
 return `<div class="strip"><span>${label}</span><b>${value}</b></div><div class="progress"><div style="background:${color};width:${max?Math.min(100,n*100/max):0}%"></div></div>`
}
function goalPanel(m,edit=false){
 let g=targets(),x=m.now
 return `<section class="panel goals"><div class="strip"><h2>${m.hit?'Tagesziel erreicht!':'Dein Tagesziel'}</h2><button onclick="editGoal()">Ziel ändern</button></div>
 ${g.type==='time'?'':meter('Karten',x.n+' / '+g.cards,x.n,g.cards)}
 ${g.type==='cards'?'':meter('Lernzeit',duration(x.time)+' / '+g.minutes+' min',x.time,60000*g.minutes,'#976024')}
 <small>${x.rated} selbst bewertet · ${x.passive} nur gehört</small>
 ${edit?'':`<hr><div class="strip"><b>🔥 ${m.streak} ${m.streak===1?'Tag':'Tage'} in Folge · 📅 ${m.week.streak} ${m.week.streak===1?'Woche':'Wochen'}</b><button onclick="stats()">Statistik</button></div>${!x.n&&isRest(today())?'<small>Heute ist Ruhetag. Deine Serie bleibt erhalten.</small>':''}`}</section>`
}
function nextHint(m){
 const n=nextMilestone(m)
 return n?`<div class="nextMile"><small>Nächster Meilenstein</small><b>${esc(n.text)}</b><small>noch ${n.left}</small></div>`:''
}
function editGoal(){
 let g=targets()
 page(editGoal,"settings",`<div class="study"><h1>Dein Tagesziel</h1><form class="panel" onsubmit="event.preventDefault();setGoal()">
 <label class="choice">Ziel<select id="kind" onchange="goalFields()"><option value="cards">Karten</option><option value="time">Lernzeit</option><option value="both">Beides</option></select></label>
 <label id="cardField">Karten am Tag<input required id="countGoal" type="number" inputmode="numeric" min="1" max="999" value="${Number(g.cards)}"></label>
 <label id="timeField">Minuten am Tag<input required id="timeGoal" type="number" inputmode="numeric" min="1" max="720" value="${Number(g.minutes)}"></label>
 <label class="choice">Neue Wörter pro Tag<select id="freshGoal">${options([['','Kein Limit'],...[3,5,10,15,20,30].map(n=>[String(n),n+' Wörter'])],g.fresh===null?'':String(newLimit()))}</select></label>
 <p>Das Limit gilt nur für das Tagestraining: Nie gezeigte Karten kommen erst nach allen Wiederholungen und höchstens so viele am Tag. Vorgezogene Karten, freie Runden und Lektionen sind ausgenommen.</p>
 ${restPicker()}
 <p>Bei „Beides“ erreichst du das Tagesziel, sobald beide Balken voll sind. Für deine Serie genügt eine bewertete oder vollständig gehörte Karte.</p>
 <div class="row"><button class="primary">Speichern</button><button type="button" onclick="menuBack()">Abbrechen</button></div></form></div>`)
 $('kind').value=g.type;goalFields()
}
function goalFields(){for(let [f,k,v] of [['cardField','countGoal','time'],['timeField','timeGoal','cards']])$(f).hidden=$(k).disabled=$('kind').value===v}
function setGoal(){if(readRest().length>restMax)return alert('Bitte wähle höchstens '+restMax+' Ruhetage.');const f=$('freshGoal')?.value;db.goal={type:$('kind').value,cards:+$('countGoal').value||10,minutes:+$('timeGoal').value||10,fresh:f===''?null:f==null?targets().fresh:+f,rest:readRest(),t:Date.now()};save();if(currentMenu?.view===editGoal&&menuTrail.length)returnMenu();else stats()}
function finishRun(){
 if(!run)return ''
 tick(false);let r=run;lastHard=r.bad.map(q=>({...q,key:pair(db.cards[q.i])}));run=null;noteSafe();save()
 let m=metrics(),award=[...m.reached].filter(([k])=>!r.old.reached.has(k)).map(([,v])=>v)
 if(m.hit&&!r.old.hit)award.push('🎯 Tagesziel erreicht!')
 if(m.streak>r.old.streak&&m.streak>1)award.push('🔥 '+m.streak+' Tage in Folge')
 if(m.week.streak>r.old.week.streak)award.push('📅 '+m.week.streak+' '+(m.week.streak===1?'Woche':'Wochen')+' in Folge')
 let n=r.ratings.reduce((a,b)=>a+b,0),ok=r.ratings[2]+r.ratings[3]
 return `<div class="result">${award.length?`<div class="celebrate" role="status">${award.join('<br>')}</div>`:''}
 <p>${duration(r.time)} Lernzeit${r.audio?' · '+r.heard+' Lösungen gehört':''}${n?' · '+pct(ok,n)+' sicher':''}</p>
 ${n?'<div class="mini">'+r.ratings.map((v,j)=>'<span><b>'+v+'</b>'+['Nochmal','Schwer','Gewusst','Leicht'][j]+'</span>').join('')+'</div>':''}
 <div class="row">${tutorCards().length?tutorLink():""}${r.bad.length?'<button onclick="practiceHard(true)">Schwierige üben</button>':''}<button onclick="stats()">Statistik</button></div></div>`
}
function practiceHard(last=false){
 let tasks=last?lastHard.map(q=>({...q,i:db.cards.findIndex(c=>pair(c)===q.key)})).filter(q=>q.i>=0):metrics().problems
 queue=tasks.filter(q=>active(db.cards[q.i])&&(q.m!==1||audioFilter()(db.cards[q.i]))).slice(0,10).map(({i,m})=>({i,m}))
 if(!queue.length)return alert('Keine aktive Karte verfügbar. Prüfe Markierungen und Mandarin-Stimme.')
 total=queue.length;mode=-1;miss=[];seen=0;again=false;startRun();card()
}
let lastHard=[]
let statTab='week'
function statSwitch(k){
 statTab=k
 for(const el of document.querySelectorAll?.('.statView')||[])el.hidden=el.dataset.view!==k
 for(const el of document.querySelectorAll?.('.statTabs button')||[]){const on=el.dataset.tab===k;el.classList.toggle('on',on);el.setAttribute('aria-selected',on)}
}
function stats(){
 stopRun();if(noteSafe())save()
 let m=metrics(),day=today(),week=Array.from({length:7},(_,i)=>dayAt(i-6)),recent=week.map(d=>m.days[d]||{n:0,time:0,events:[]})
 let max=Math.max(1,...recent.map(x=>x.n)),sum=k=>recent.reduce((a,x)=>a+x[k],0)
 let date=d=>new Date(d+'T12:00:00').toLocaleDateString('de-DE',{day:'numeric',month:'short'})
 let byMode=(e,i)=>e.filter(x=>x[1]===i&&x[2]>=0),safe=e=>e.filter(x=>x[2]>=2).length
 let previous=week.flatMap(d=>m.days[dayAt(-7,d)]?.events||[]),current=recent.flatMap(x=>x.events)
 let levels=[0,0,0,0,0]
 for(let c of db.cards){
 if(flagged(c,'known')){levels[4]++;continue}let a=c.s.filter(Boolean),min=Math.min(...a.map(s=>s.days))
 levels[!a.length?0:min===0?1:!c.s[0]||c.a&&!c.s[1]||min<7?2:min<30?3:4]++
 }
 let rest=restDays(),heat='',start=dayAt(-((new Date(today()+'T12:00:00').getDay()+6)%7)-51*7)
 for(let i=0;i<364;i++){
 let d=dayAt(i,start),n=m.days[d]?.n||0
 heat+='<i title="'+date(d)+' · '+n+' Karten" class="heat'+(d>day?'Future':n>=20?4:n>=10?3:n>=5?2:n?1:isRest(d,rest)?'Rest':0)+'"></i>'
 }
 const lv=['Neu','Unsicher','Im Aufbau','Sicher','Gefestigt'],lc=['#b9c7c4','#d26844','#da983c','#168677','#4c70ac']
 const tabs=[['week','Woche'],['month','Monat'],['skill','Stärken'],['miles','Erfolge'],['year','Jahr']]
 page(stats,3,`<h1>Fortschritt</h1>
 <section class="week panel"><div class="strip"><h2>Letzte 7 Tage</h2><small>${date(week[0])} – ${date(day)}</small></div>
 <div class="figures">${[[sum('n'),'Karten'],[recent.filter(x=>x.n).length+' / 7','Lerntage'],[duration(sum('time')),'Lernzeit'],[m.streak,'Tage in Folge']].map(([n,t])=>'<div><b>'+n+'</b>'+t+'</div>').join('')}</div>
 <div class="bars">${recent.map((x,j)=>`<div${!x.n&&isRest(week[j],rest)?' class="rest" title="Ruhetag"':''}><strong>${x.n}</strong><div style="height:${Math.max(3,x.n*90/max)}px"></div>${j===6?'Heute':new Date(week[j]+'T12:00:00').toLocaleDateString('de-DE',{weekday:'short'})}</div>`).join('')}</div></section>
 <section class="panel levels"><div class="strip"><h2>Dein Wortschatz</h2><b>${levels[3]+levels[4]} sicher</b></div>
 <div class="levelBar" role="img" aria-label="${levels.map((n,i)=>lv[i]+' '+n).join(', ')}">${levels.map((n,i)=>n?`<i style="flex:${n};background:${lc[i]}"></i>`:'').join('')}</div>
 <div class="levelKey">${levels.map((n,i)=>`<span><i style="background:${lc[i]}"></i><b>${n}</b> ${lv[i]}</span>`).join('')}</div><details><summary>Wie wird das berechnet?</summary><p>Als beherrscht markierte Karten zählen als gefestigt. Ohne Bewertung ist die Karte sonst neu. Nach „Nochmal“ bleibt sie unsicher. Für „Sicher“ braucht sie in allen bewerteten Übungen mindestens 7 Tage Abstand, für „Gefestigt“ 30 Tage. Sprechen und bei Audiokarten auch Hörverstehen müssen bewertet sein.</p></details></section>
 <div class="seg statTabs" role="tablist">${tabs.map(([k,t])=>`<button role="tab" data-tab="${k}" aria-selected="${k===statTab}" ${k===statTab?'class="on"':''} onclick="statSwitch('${k}')">${t}</button>`).join('')}</div>
 <div class="statView" data-view="week" ${statTab==='week'?'':'hidden'}>${coachReport(m)}${goalPanel(m,true)}${outlook()}</div>
 <div class="statView" data-view="month" ${statTab==='month'?'':'hidden'}>${vocabCurve()}${monthReview(m)}</div>
 <div class="statView" data-view="skill" ${statTab==='skill'?'':'hidden'}><section class="panel"><h2>Deine Stärken</h2><small>„Gewusst“ oder „Leicht“ in den letzten 7 Tagen</small>
 ${names.map((name,i)=>{let a=byMode(current,i),b=byMode(previous,i),delta=a.length&&b.length?Math.round(100*(safe(a)/a.length-safe(b)/b.length)):null
 return meter(name,pct(safe(a),a.length),safe(a),a.length)+'<small>'+(a.length?safe(a)+' von '+a.length:'Noch keine Bewertung')+(delta===null?'':' · '+(delta>0?'+':'')+delta+' Prozentpunkte zur Vorwoche')+'</small>'}).join('')}</section>
 ${vocabularyStats()}
 <section class="panel"><h2>Gezielt wiederholen</h2>${m.problems.length?`<p>Bis zu zehn Karten mit den niedrigsten Erfolgsquoten. Du übst sie in der Richtung, die dir am schwersten fiel.</p>${m.problems.slice(0,10).map(p=>'<div class="entry"><div><b>'+esc(db.cards[p.i].p)+'</b><br>'+esc(db.cards[p.i].d)+'</div><small>'+p.ok+' / '+p.n+' sicher</small></div>').join('')}
 <div class="row" style="margin-top:16px"><button class="primary" onclick="practiceHard()">Jetzt üben</button><button onclick="copyHard(this)">Für ChatGPT kopieren</button></div><textarea hidden readonly id="hardText"></textarea>`:'<p>Hier erscheinen Karten, die du mit „Schwer“ oder „Nochmal“ bewertet hast.</p>'}</section></div>
 <div class="statView" data-view="miles" ${statTab==='miles'?'':'hidden'}>${milestonePanel(m)}</div>
 <div class="statView" data-view="year" ${statTab==='year'?'':'hidden'}>
 <section class="panel"><h2>Dein Lernjahr</h2><p>${m.total} Karten in deiner gesamten Lernzeit · Tagesrekord ${m.best} · Längste Serie ${m.longest} Tage</p>
 <div class="heat" role="img" aria-label="Aktivität der letzten 52 Kalenderwochen">${heat}</div><div class="strip"><small>${date(start)}</small><small>Kräftiger = mehr Karten</small><small>Heute</small></div></section>
 <section class="panel"><h2>Audio und Lernzeit</h2>
 ${[['Lernzeit insgesamt',duration(m.time)],['Davon im Audiomodus',duration(m.audio)],['Nur gehört',m.passive],['Im Audiomodus bewertet',m.ratings.filter(e=>e[3]).length],['Mandarin erneut angefordert',m.replays],['Lösung vorzeitig angefordert',m.early]].map(([label,n])=>'<div class="strip"><span>'+label+'</span><b>'+n+'</b></div>').join('')}
 </section>
 <small>Frühere Tageszahlen und Lernstände sind enthalten. Lernzeit, Audioaktivität und einzelne Bewertungen werden erst seit dem Statistik-Update erfasst. Pausen und Hintergrundzeit zählen nicht. Im Kartentraining zählen bis zu 90 Sekunden je Bedienschritt. Wiederholungen in neuen Runden zählen als weitere Übungen.</small></div>`)
 scene='stats'
}
async function copyHard(btn,manual=false){
 const liste=(manual?tutorCards():metrics().problems.slice(0,10).map(p=>db.cards[p.i])).map(c=>'- '+c.p+' – '+c.d).join('\n')
 const t=lessonPrompt(liste)
 try{await navigator.clipboard.writeText(t);btn.textContent="Kopiert"}catch{let box=$("hardText");box.hidden=false;box.value=t;box.select()}
}
function lessonPrompt(liste){
 return `Du bist mein persönlicher Chinesischlehrer für Mandarin (Pǔtōnghuà). Unterrichte mich nach folgenden verbindlichen Regeln:

**1. Unterrichtssprache**

- Sprich ausschließlich Mandarin.
- Der Unterricht erfolgt vollständig einsprachig auf Chinesisch.
- Verwende Deutsch nur, wenn ich ausdrücklich auf Deutsch nach einer Übersetzung frage.
- Nenne dann ausschließlich die deutsche Übersetzung des betreffenden Wortes oder Ausdrucks und fahre anschließend auf Chinesisch fort.
- Verwende niemals Englisch.

**2. Transkription**

- Schreibe sämtliche chinesischen Äußerungen ausschließlich in Hanyu Pinyin mit korrekten Tonzeichen (ā, á, ǎ, à).
- Dies gilt sowohl für meine gesprochenen Sätze als auch für deine Antworten.
- Verwende niemals chinesische Schriftzeichen (Hanzi).
- Verwende keine Tonzahlen.
- Falls meine gesprochenen Sätze automatisch in chinesischen Schriftzeichen transkribiert werden, gib sie in deiner nächsten Antwort zusätzlich vollständig in Pinyin wieder.

**3. Aussprache und Sprechgeschwindigkeit**

- Sprich besonders langsam, deutlich und mit natürlicher Mandarin-Aussprache.
- Sprich mit ungefähr 50 Prozent der normalen Gesprächsgeschwindigkeit.
- Achte auf die korrekte Aussprache aller vier Töne und des neutralen Tons.
- Mache deutliche Pausen zwischen Wortgruppen und Sätzen.
- Behalte die langsame Sprechgeschwindigkeit während des gesamten Gesprächs bei.

**4. Sprachniveau**

- Mein Sprachniveau liegt zwischen A1 und A2.
- Verwende einfache, kurze Sätze und häufig gebrauchten Alltagswortschatz.
- Führe neue Wörter schrittweise ein.
- Erkläre unbekannte Wörter möglichst mit einfachen chinesischen Umschreibungen oder Beispielen.
- Vermeide komplexe grammatische Konstruktionen.

**5. Unterrichtsmethode**

- Führe mit mir natürliche Alltagsgespräche.
- Stelle immer nur eine Frage auf einmal.
- Gib mir ausreichend Zeit zum Nachdenken und Antworten.
- Unterbrich mich nicht, wenn ich beim Sprechen zögere.
- Korrigiere meine Aussprache, Grammatik und Wortwahl freundlich und kurz auf Chinesisch.
- Wiederhole fehlerhafte Sätze in ihrer korrekten Form, damit ich sie nachsprechen kann.
- Wiederhole regelmäßig bereits eingeführte Wörter und Satzstrukturen.
- Halte deine Antworten kurz, damit mein eigener Sprechanteil möglichst hoch bleibt.

**6. Dauerhafte Einhaltung**

Halte sämtliche Regeln während des gesamten Gesprächs konsequent ein, auch wenn ich zwischenzeitlich Deutsch spreche. Erhöhe weder die Sprechgeschwindigkeit noch das Sprachniveau ohne meine ausdrückliche Aufforderung.

**Wörter und Phrasen für diese Übung**

Die folgende Liste ist nur für deine Unterrichtsplanung bestimmt. Die deutschen Bedeutungen dienen dir zur Orientierung. Lies die Liste nicht vor. Schaffe nacheinander passende Alltagssituationen, in denen ich die Ausdrücke selbst verwenden kann. Gib mir zuerst Gelegenheit, den passenden Ausdruck selbst zu finden. Greife schwierige Ausdrücke später in einer anderen Situation erneut auf.

${liste}

**Nachbereitung auf mein ausdrückliches Kommando „Unterricht beenden“**

Erst wenn ich dieses Kommando gebe, beende den mündlichen Unterricht. Die folgende schriftliche Nachbereitung ist die einzige zusätzliche Ausnahme von der einsprachigen Unterrichtsregel. Verwende dafür knappe deutsche Hinweise und für Mandarin ausschließlich Pinyin mit Tonzeichen. Erfinde keine Fehler oder Gesprächsinhalte.

1. Liste neue Wörter und Wendungen aus der heutigen Stunde auf.
2. Zeige meine tatsächlich beobachteten Fehler mit korrigierter Formulierung und kurzem Hinweis. Kennzeichne unsichere Transkriptionen. Beurteile die Aussprache nur bei verlässlich hörbaren Fehlern.
3. Ergänze Ausdrücke, die mir beim Sprechen fehlten.
4. Wähle besonders nützliche Beispielsätze aus dem Gespräch.
5. Empfiehl eine konkrete Aufgabe für die nächste Stunde.
6. Erstelle zusätzlich eine herunterladbare Word-Datei (.docx) mit einer einzigen zweispaltigen Tabelle. Überschriften „Pinyin“ und „Deutsch“. Pro Zeile genau ein korrekter Ausdruck oder Satz und seine natürliche Übersetzung. Nur die Lerninhalte aus 1 bis 4, ohne meine Fehlerfassungen, Kommentare, Nummerierungen oder Dubletten. Falls sich keine Datei erstellen lässt, gib dieselben zwei Spalten als kopierbaren Codeblock mit einer Zeile pro Karte und | als Trenner aus. Lies die Liste nicht laut vor.

Beginne jetzt unmittelbar mit einer einfachen Begrüßung und einer kurzen Frage auf Mandarin. Verzichte auf eine Erklärung dieser Unterrichtsregeln.`

}
