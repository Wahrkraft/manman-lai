// Motivation: Meilensteine in Stufen, Ruhetage, Wochenserie, Wortschatz-Kurve und Monatsrückblick.
// Fast alles wird aus dem vorhandenen Lernverlauf berechnet. Neu gespeichert werden nur die Ruhetage
// (im Tagesziel als db.goal.rest, Wochentage 0 = Sonntag bis 6 = Samstag) und ein Wortschatzstand je Tag
// (db.snap = {Datum: Anzahl sicherer Wörter}). Beide Felder sind optional; ältere Daten bleiben gültig.
const restMax=2,weekNeed=5
const weekdayShort=['So','Mo','Di','Mi','Do','Fr','Sa']
const weekday=d=>new Date(d+'T12:00:00').getDay()
function restDays(){const r=targets().rest;return Array.isArray(r)?[...new Set(r.filter(n=>Number.isInteger(n)&&n>=0&&n<7))].slice(0,restMax):[]}
const isRest=(d,rest=restDays())=>rest.includes(weekday(d))
// Liegen zwischen zwei Lerntagen nur Ruhetage, reißt die Serie nicht. Ruhetage verlängern sie aber nicht.
function bridged(a,b,rest=restDays()){
 for(let d=dayAt(1,a),i=0;d<b;d=dayAt(1,d),i++)if(i>=7||!isRest(d,rest))return false
 return true
}
const weekStart=d=>dayAt(-((weekday(d)+6)%7),d)
// Wochenserie: Eine Kalenderwoche (Montag bis Sonntag) zählt, wenn an mindestens 5 Tagen geübt wurde.
// Ruhetage zählen dabei als erledigt. Die laufende Woche zählt erst, wenn sie das Ziel erreicht hat.
function weekInfo(days,rest=restDays()){
 const learned=d=>(days[d]?.n||0)>0,t=today()
 const first=Object.keys(days).filter(learned).sort()[0]
 const score=ws=>{let n=0;for(let i=0;i<7;i++){const d=dayAt(i,ws);if(d>t)break;if(learned(d)||isRest(d,rest)&&(!first||d>=first))n++}return n}
 const cur=weekStart(t),now=score(cur)
 let streak=now>=weekNeed?1:0,longest=0,chain=0
 if(first){
  for(let ws=dayAt(-7,cur);ws>=weekStart(first)&&score(ws)>=weekNeed;ws=dayAt(-7,ws))streak++
  for(let ws=weekStart(first);ws<=cur;ws=dayAt(7,ws)){if(score(ws)>=weekNeed)longest=Math.max(longest,++chain);else if(ws!==cur)chain=0}
 }
 return {streak,now,need:weekNeed,longest}
}

// „Sicher“ wie unter Fortschritt › Dein Wortschatz (Stufen „Sicher“ und „Gefestigt“).
function safeCard(c){
 if(flagged(c,'known'))return true
 const a=c.s.filter(Boolean);if(!a.length)return false
 const min=Math.min(...a.map(s=>s.days))
 return min>=7&&!!c.s[0]&&!(c.a&&!c.s[1])
}
const safeNow=()=>db.cards.filter(safeCard).length
function noteSafe(n=safeNow()){db.snap??={};const d=today();if(db.snap[d]===n)return false;db.snap[d]=n;return true}
function mergeSnap(a,b){
 const snap={...(a.snap||{})}
 for(const [k,v] of Object.entries(b.snap||{}))if(/^\d{4}-\d\d-\d\d$/.test(k)&&Number.isSafeInteger(v)&&v>=0)snap[k]=Math.max(v,snap[k]||0)
 return snap
}
// Verlauf sicherer Wörter: aufgezeichnete Tagesstände, davor eine Schätzung
// (jede heute sichere Karte zählt ab ihrer letzten Bewertung, höchstens bis zum ersten aufgezeichneten Stand).
function safeHistory(){
 const add={}
 for(const c of db.cards)if(safeCard(c)){const t=Math.max(0,...c.s.filter(Boolean).map(s=>s.t||0)),d=t?dayOf(t):'0000-00-00';add[d]=(add[d]||0)+1}
 let sum=0;const est=Object.keys(add).sort().map(k=>[k,sum+=add[k]])
 const snaps=Object.entries(db.snap||{}).filter(([k,v])=>/^\d{4}-\d\d-\d\d$/.test(k)&&Number.isFinite(v)).sort((x,y)=>x[0]<y[0]?-1:1)
 return d=>{
  if(d>=today())return [safeNow(),false]
  let s=null;for(const [k,v] of snaps){if(k<=d)s=v;else break}
  if(s!==null)return [s,false]
  let e=0;for(const [k,v] of est){if(k<=d)e=v;else break}
  return [snaps.length?Math.min(e,snaps[0][1]):e,true]
 }
}

// Meilensteine in Stufen. Die bisherigen sechs Abzeichen bleiben als benannte Stufen erhalten.
const ladders=[
 ['words','🌿','Wortschatz','Wörter, die in allen bewerteten Übungen mindestens 7 Tage Abstand haben (oder als beherrscht markiert sind).',[25,50,100,250,500,1000],'sichere Wörter'],
 ['speak','💬','Sprechen','„Gewusst“ oder „Leicht“ bei „Sag es auf Mandarin“.',[50,250,1000,2500,5000],'× sicher gesprochen'],
 ['hear','🎧','Hören','„Gewusst“ oder „Leicht“ bei „Was hörst du?“, auch im Audiomodus.',[50,100,250,1000,2500],'× sicher verstanden'],
 ['streak','🔥','Dranbleiben','Längste Serie von Lerntagen. Ruhetage unterbrechen sie nicht.',[3,7,14,30,60,100,365],'Tage in Folge'],
 ['days','📅','Lerntage','Alle Tage mit mindestens einer bewerteten oder vollständig gehörten Karte.',[10,30,100,200,365],'Lerntage'],
 ['time','⏱️','Lernzeit','Gemessene Übungszeit ohne Pausen.',[1,5,10,25,50,100],'Stunden'],
 ['total','🏆','Übungen','Alle geübten Karten, jede Richtung und Wiederholung einzeln.',[1,100,500,1000,2500,5000,10000],'Übungen']
]
const tierNames={'total:1':'Losgelegt','total:1000':'Tausender','streak:7':'Drangeblieben','streak:30':'Ausdauer','hear:100':'Gutes Gehör','speak:250':'Im Gespräch'}
const tierLabel=(id,t)=>{const l=ladders.find(x=>x[0]===id),base=id==='total'&&t===1?'Erste Karte':t.toLocaleString('de-DE')+' '+l[5];return tierNames[id+':'+t]?tierNames[id+':'+t]+' · '+base:base}
const lastReview=c=>Math.max(0,...c.s.filter(Boolean).map(s=>s.t||0))
function singles(m){
 const out=[]
 let lesson=null
 for(const [id,l] of Object.entries(db.lessons||{})){
  if(l.removed)continue
  const cs=db.cards.filter(c=>(c.groups||[]).includes(id))
  if(cs.length&&cs.every(safeCard)){const t=Math.max(...cs.map(lastReview));if(!lesson||t<lesson.t)lesson={t,name:l.name}}
 }
 out.push({id:'lesson',emoji:'📘',title:'Lektion gemeistert',label:'Alle Karten einer Lektion sind sicher',date:lesson?(lesson.t?dayOf(lesson.t):today()):null,note:lesson?.name})
 const misses=new Map()
 for(const e of m.ratings)if(e[2]===0)misses.set(e[0],(misses.get(e[0])||0)+1)
 let beaten=null
 for(const c of db.cards){
  const n=[skillId(c),...(c.aliases||[])].reduce((a,id)=>a+(misses.get(id)||0),0)
  if(n>=3&&safeCard(c)){const t=lastReview(c);if(!beaten||t<beaten.t)beaten={t,name:c.p}}
 }
 out.push({id:'fixed',emoji:'💪',title:'Fehler besiegt',label:'Eine Karte mit dreimal „Nochmal“ ist jetzt sicher',date:beaten?(beaten.t?dayOf(beaten.t):today()):null,note:beaten?.name})
 const spoken=Object.entries(db.sessions||{}).filter(([,x])=>x.speaking>0).map(([k])=>k.slice(0,10)).sort()[0]||null
 out.push({id:'spoken',emoji:'🎙️',title:'Frei gesprochen',label:'Erste Runde im Sprechtraining',date:spoken})
 let month=null;const per={}
 for(const d of Object.keys(m.days).sort())if(m.days[d].n){const k=d.slice(0,7);per[k]=(per[k]||0)+1;if(per[k]===20&&!month)month=d}
 out.push({id:'month',emoji:'🗓️',title:'Ein Monat dabei',label:'20 Lerntage in einem Kalendermonat',date:month})
 return out
}
function mileState(m){
 const v={words:safeNow(),speak:m.ratings.filter(e=>e[1]===0&&e[2]>=2).length,hear:m.ratings.filter(e=>e[1]===1&&e[2]>=2).length,streak:m.longest,days:Object.values(m.days).filter(x=>x.n).length,time:m.time/3600000,total:m.total}
 const reached=new Map(),one=singles(m)
 for(const [id,emoji,title,,steps] of ladders)for(const t of steps)if(v[id]>=t)reached.set(id+':'+t,emoji+' '+title+': '+tierLabel(id,t))
 for(const s of one)if(s.date)reached.set(s.id,s.emoji+' '+s.title)
 return {values:v,reached,singles:one}
}
// Datum, an dem jede erreichte Stufe zum ersten Mal erreicht wurde. Wortschatz-Stufen vor dem ersten
// aufgezeichneten Stand sind geschätzt.
function mileDates(m){
 const at=safeHistory(),acc={speak:0,hear:0,days:0,time:0,total:0,streak:0},dates={},guess=new Set(),rest=restDays()
 const hit=(id,val,d,est=false)=>{for(const t of ladders.find(l=>l[0]===id)[4])if(val>=t&&!dates[id+':'+t]){dates[id+':'+t]=d;if(est)guess.add(id+':'+t)}}
 let chain=0,prev
 for(const d of Object.keys(m.days).sort()){
  const x=m.days[d]
  acc.total+=x.n;acc.time+=x.time/3600000
  for(const e of x.events)if(e[2]>=2){if(e[1]===0)acc.speak++;else if(e[1]===1)acc.hear++}
  if(x.n){acc.days++;chain=prev&&bridged(prev,d,rest)?chain+1:1;prev=d;acc.streak=Math.max(acc.streak,chain)}
  for(const id in acc)hit(id,acc[id],d)
  const [w,est]=at(d);hit('words',w,d,est)
 }
 hit('words',safeNow(),today())
 return {dates,guess}
}
function nextMilestone(m){
 let best=null
 for(const [id,emoji,title,,steps] of ladders){
  const v=m.values[id],j=steps.findIndex(t=>v<t);if(j<0)continue
  const from=j?steps[j-1]:0,share=(v-from)/(steps[j]-from)
  if(!best||share>best.share)best={share,text:emoji+' '+tierLabel(id,steps[j]),left:leftText(id,steps[j]-v)}
 }
 return best
}
const leftText=(id,n)=>id==='time'?(n<1?Math.ceil(n*60)+' min':(Math.ceil(n*10)/10).toLocaleString('de-DE')+' h'):String(Math.ceil(n))
const dateText=d=>new Date(d+'T12:00:00').toLocaleDateString('de-DE',{day:'numeric',month:'short',year:'numeric'})
function milestonePanel(m){
 const {dates,guess}=mileDates(m),v=m.values
 const count=ladders.reduce((a,l)=>a+l[4].filter(t=>v[l[0]]>=t).length,0)+m.singles.filter(s=>s.date).length
 const all=ladders.reduce((a,l)=>a+l[4].length,0)+m.singles.length
 const rows=ladders.map(([id,emoji,title,label,steps])=>{
  const won=steps.filter(t=>v[id]>=t).length,next=steps[won],from=won?steps[won-1]:0
  const width=next==null?100:Math.max(0,Math.min(100,(v[id]-from)*100/(next-from)))
  return `<details class="ladder"><summary><span class="medal${won?' won':''}" aria-hidden="true">${emoji}</span><span class="ladderText"><b>${title}</b><small>${next==null?'Alle Stufen erreicht':'Noch '+leftText(id,next-v[id])+' bis '+esc(tierLabel(id,next))}</small><i class="ladderBar"><i style="width:${width}%"></i></i></span><strong>${won} / ${steps.length}</strong></summary>
 <ol class="tiers">${steps.map(t=>{const k=id+':'+t,ok=v[id]>=t;return `<li class="${ok?'won':''}"><span>${esc(tierLabel(id,t))}</span><small>${ok?(dates[k]?(guess.has(k)?'etwa ':'')+dateText(dates[k]):'erreicht'):'offen'}</small></li>`}).join('')}</ol><p><small>${esc(label)}</small></p></details>`
 }).join('')
 const one=m.singles.map(s=>`<div class="${s.date?'won':''}"><span>${s.emoji}</span><b>${s.title}</b><small>${s.label}</small><strong>${s.date?dateText(s.date):'Offen'}</strong>${s.date&&s.note?`<small>${esc(s.note)}</small>`:''}</div>`).join('')
 return `<section class="panel miles"><div class="strip"><h2>Meilensteine</h2><b>${count} / ${all}</b></div><p>Jede Reihe hat mehrere Stufen. Tippe eine Reihe an, um alle Stufen mit Datum zu sehen.</p>${rows}</section>
 <section class="panel"><h2>Besondere Momente</h2><div class="badges">${one}</div></section>
 <section class="panel"><h2>Serien</h2><div class="strip"><span>🔥 Tage in Folge</span><b>${m.streak} · Rekord ${m.longest}</b></div><div class="strip"><span>📅 Wochen in Folge</span><b>${m.week.streak} · Rekord ${m.week.longest}</b></div>
 <small>Eine Woche zählt, wenn du an mindestens ${weekNeed} von 7 Tagen übst. Ruhetage zählen mit. ${restDays().length?'Deine Ruhetage: '+restDays().sort((a,b)=>(a+6)%7-(b+6)%7).map(n=>weekdayShort[n]).join(', ')+'.':'Ruhetage legst du beim Tagesziel fest.'}</small></section>`
}

// Wortschatz-Kurve: sichere Wörter am Ende der letzten 12 Wochen mit Prognose für die nächste Stufe.
function vocabPoints(){
 const at=safeHistory()
 return Array.from({length:12},(_,j)=>{const d=dayAt(-7*(11-j));const [v,est]=at(d);return {d,v,est}})
}
function forecast(pts){
 const now=pts[11].v,rate=(now-pts[7].v)/4,steps=ladders[0][4],goal=steps.find(t=>t>now)??Math.ceil((now+1)/500)*500
 if(rate<=0)return {goal,text:'Für eine Prognose braucht es Zuwachs in den letzten vier Wochen.'}
 const weeks=Math.ceil((goal-now)/rate),when=new Date(dayAt(7*weeks)+'T12:00:00').toLocaleDateString('de-DE',{month:'long',year:'numeric'})
 return {goal,weeks,text:`Bei deinem Tempo von etwa ${(Math.round(rate*10)/10).toLocaleString('de-DE')} sicheren Wörtern pro Woche erreichst du ${goal} sichere Wörter voraussichtlich ${weeks<=1?'in der nächsten Woche':'im '+when}.`}
}
function vocabCurve(){
 const pts=vocabPoints(),W=320,H=130,L=8,R=40,T=14,B=22,max=Math.max(4,...pts.map(p=>p.v))
 const x=j=>L+j*(W-L-R)/11,y=v=>T+(H-T-B)*(1-v/max)
 const line=list=>list.map(([j,p])=>x(j).toFixed(1)+','+y(p.v).toFixed(1)).join(' ')
 const all=pts.map((p,j)=>[j,p]),cut=pts.findIndex(p=>!p.est)
 const est=cut<0?all:all.slice(0,cut+1),real=cut<0?[]:all.slice(cut)
 const short=d=>new Date(d+'T12:00:00').toLocaleDateString('de-DE',{day:'numeric',month:'short'})
 const f=forecast(pts)
 return `<section class="panel curve"><div class="strip"><h2>Wortschatz-Kurve</h2><b>${pts[11].v} sicher</b></div>
 <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sichere Wörter am Ende der letzten 12 Wochen: ${pts.map(p=>short(p.d)+' '+p.v).join(', ')}">
 <line x1="${L}" x2="${W-R}" y1="${y(0)}" y2="${y(0)}" class="axis"/><line x1="${L}" x2="${W-R}" y1="${y(max)}" y2="${y(max)}" class="grid"/>
 <text x="${W-R+4}" y="${y(max)+4}" class="tick">${max}</text><text x="${W-R+4}" y="${y(0)+4}" class="tick">0</text>
 ${est.length>1?`<polyline points="${line(est)}" class="est"/>`:''}${real.length>1?`<polyline points="${line(real)}" class="real"/>`:''}
 ${all.map(([j,p])=>`<circle cx="${x(j)}" cy="${y(p.v)}" r="${j===11?4:2.5}" class="${p.est?'est':'real'}"><title>${short(p.d)}: ${p.v} sichere Wörter${p.est?' (geschätzt)':''}</title></circle>`).join('')}
 <text x="${x(0)}" y="${H-5}" class="tick">${short(pts[0].d)}</text><text x="${x(11)}" y="${H-5}" class="tick" text-anchor="end">Heute</text></svg>
 <p>${f.text}</p>${pts.some(p=>p.est)?'<small>Gestrichelt: geschätzt aus dem heutigen Lernstand, weil die Tageswerte erst seit diesem Update aufgezeichnet werden.</small>':''}</section>`
}

// Monatsrückblick: Lerntage, Lernzeit, Übungen, Trefferquote, neue sichere Wörter, Meilensteine
// des Monats und Wörter, die in diesem Monat neu waren und heute sicher sind.
let reviewMonth=''
function monthBounds(mon){const [y,mo]=mon.split('-').map(Number);return [mon+'-01',mon+'-'+String(new Date(y,mo,0).getDate()).padStart(2,'0')]}
function monthShift(mon,n){const [y,mo]=mon.split('-').map(Number),d=new Date(y,mo-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
function monthData(m,mon){
 const [first,last]=monthBounds(mon),t=today(),end=last<t?last:t,keys=Object.keys(m.days).filter(d=>d>=first&&d<=last)
 let n=0,time=0,ok=0,rated=0
 const firstSeen=new Map()
 for(const [k,x] of Object.entries(db.sessions||{}))for(const e of x.events){const d=k.slice(0,10);if(!firstSeen.has(e[0])||d<firstSeen.get(e[0]))firstSeen.set(e[0],d)}
 for(const d of keys){const x=m.days[d];n+=x.n;time+=x.time;for(const e of x.events)if(e[2]>=0){rated++;if(e[2]>=2)ok++}}
 const at=safeHistory(),[w1,e1]=at(end),[w0,e0]=at(dayAt(-1,first))
 const {dates,guess}=mileDates(m),miles=[]
 for(const [id,emoji,title,,steps] of ladders)for(const s of steps){const k=id+':'+s;if(dates[k]>=first&&dates[k]<=last)miles.push(emoji+' '+title+': '+tierLabel(id,s)+(guess.has(k)?' (geschätzt)':''))}
 for(const s of m.singles)if(s.date>=first&&s.date<=last)miles.push(s.emoji+' '+s.title)
 const learnt=db.cards.filter(c=>{const d=[skillId(c),...(c.aliases||[])].map(id=>firstSeen.get(id)).filter(Boolean).sort()[0];return d>=first&&d<=last&&safeCard(c)})
 return {days:keys.filter(d=>m.days[d].n).length,n,time,ok,rated,gained:Math.max(0,w1-w0),est:e0||e1,miles,learnt,length:+last.slice(8)}
}
function monthReview(m){
 const cur=today().slice(0,7),mon=reviewMonth&&reviewMonth<=cur?reviewMonth:cur
 const firstDay=Object.keys(m.days).filter(d=>m.days[d].n).sort()[0]||today(),min=firstDay.slice(0,7)
 const x=monthData(m,mon),name=new Date(mon+'-15T12:00:00').toLocaleDateString('de-DE',{month:'long',year:'numeric'})
 return `<section class="panel monthBox" id="monthBox"><div class="strip monthNav"><button onclick="showMonth(-1)" ${mon<=min?'disabled':''} aria-label="Vorheriger Monat">‹</button><h2>${name}</h2><button onclick="showMonth(1)" ${mon>=cur?'disabled':''} aria-label="Nächster Monat">›</button></div>
 ${mon===cur?'<small>Laufender Monat, Stand heute</small>':''}
 <div class="figures monthFigures">${[[x.days+' / '+x.length,'Lerntage'],[duration(x.time),'Lernzeit'],[x.n,'Übungen'],[pct(x.ok,x.rated),'sicher beantwortet'],[(x.est?'≈ ':'')+'+'+x.gained,'sichere Wörter']].map(([a,b])=>'<div><b>'+a+'</b>'+b+'</div>').join('')}</div>
 <h3>Erreichte Meilensteine</h3>${x.miles.length?'<ul class="monthMiles">'+x.miles.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>':'<p>In diesem Monat noch keiner.</p>'}
 <h3>Neu gelernt und heute sicher</h3>${x.learnt.length?x.learnt.slice(0,8).map(c=>'<div class="entry"><div><b>'+esc(c.p)+'</b><br>'+esc(c.d)+'</div></div>').join('')+(x.learnt.length>8?'<small>und '+(x.learnt.length-8)+' weitere</small>':''):'<p>Noch keine. Wörter zählen hier, sobald sie in allen Übungen mindestens 7 Tage Abstand haben.</p>'}</section>`
}
function showMonth(n){
 const cur=today().slice(0,7)
 reviewMonth=monthShift(reviewMonth&&reviewMonth<=cur?reviewMonth:cur,n)
 const box=$('monthBox');if(box)box.outerHTML=monthReview(metrics())
}
function restPicker(){
 const rest=restDays()
 return `<fieldset class="restDays"><legend>Ruhetage</legend><div class="row">${[1,2,3,4,5,6,0].map(n=>`<label class="chip"><input type="checkbox" id="rest${n}" ${rest.includes(n)?'checked':''}> ${weekdayShort[n]}</label>`).join('')}</div>
 <small>Bis zu ${restMax} Tage pro Woche. An Ruhetagen reißt deine Serie nicht, und sie zählen für die Wochenserie mit.</small></fieldset>`
}
function readRest(){
 if(!$('rest1')||$('rest1').checked===undefined)return restDays()
 return [0,1,2,3,4,5,6].filter(n=>$('rest'+n).checked)
}
