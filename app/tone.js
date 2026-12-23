// Kurze, freiwillige Runden ohne vorgezogene FSRS-Termine.
function weakTasks(){
 const recent=new Map(),audible=audioFilter()
 for(const [key,session] of Object.entries(db.sessions||{})){
  const day=key.slice(0,10)
  if(day<dayAt(-27))continue
  for(const [id,m,r] of session.events){
   if(r<0)continue
   const k=id+'-'+m,w=day>=dayAt(-6)?3:1
   recent.set(k,(recent.get(k)||0)+w*[3,2,-1,-2][r])
  }
 }
 return db.cards.flatMap((c,i)=>{
  if(!chosen(c))return []
  const a=abilities(c)
  let choices=[0,1,2].filter(m=>m!==1||audible(c)).map(m=>{
   let score=[skillId(c),...(c.aliases||[])].reduce((n,id)=>n+(recent.get(id+'-'+m)||0),0)
   if(c.s[m]?.r!=null&&c.s[m].r<2)score+=4
   if(m===0&&!a[0]&&(a[1]||a[2]))score+=3
   if(flagged(c,'hard'))score+=2
   return {i,m,score,preview:true,weak:true}
  })
  let best=choices.sort((a,b)=>b.score-a.score)[0]
  return best.score>0?[best]:[]
 }).sort((a,b)=>b.score-a.score)
}
function weakStart(){
 const tasks=weakTasks().slice(0,10)
 if(!tasks.length)return trainingHub()
 queue=tasks;total=tasks.length;mode=-1;miss=[];seen=0;again=false;unlockClips();card()
}
const toneGroups=[
 [['mā','Mama','妈'],['má','Hanf','麻'],['mǎ','Pferd','马'],['mà','schimpfen','骂']],
 [['mǎi','kaufen','买'],['mài','verkaufen','卖']],
 [['shí','zehn','十'],['shì','sein','是']]
]
const toneBase=p=>cleanTerm(p).normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g,'').normalize().replaceAll(' ','')
function tonePairs(){
 const map=new Map(),ok=audioFilter()
 for(const c of db.cards){
  if(!chosen(c)||!ok(c))continue
  let k=toneBase(c.p),group=map.get(k)||[]
  if(group.length<4&&!group.some(x=>cleanTerm(x[0])===cleanTerm(c.p)))group.push([c.p,c.d,c.a])
  map.set(k,group)
 }
 return [...map.values()].filter(g=>g.length>1)
}
function importWarnings(cards){
 const variants=new Map(),readings=new Map()
 for(const c of db.cards.concat(cards)){
  if(c.a){
   if(!readings.has(c.a))readings.set(c.a,new Set())
   readings.get(c.a).add(audioReading(c.p))
  }
  const k=toneBase(c.p)
  if(!variants.has(k))variants.set(k,new Set())
  variants.get(k).add(cleanTerm(c.p))
 }
 return cards.map(c=>!c.a?'Sprechtext fehlt':readings.get(c.a).size>1?'Gleiche Zeichen · Lesart und Töne prüfen':variants.get(toneBase(c.p)).size>1?'Ähnliche Aussprache · Töne prüfen':/\d/.test(c.p)?'Tonzeichen prüfen':'')
}
function trainingHub(){
 const tasks=weakTasks(),pairs=tonePairs()
 page(trainingHub,'practice',`<div class="study"><div class="strip"><h1>Meine Baustellen</h1></div>
 <section class="panel"><h2>Fehlerrunde · etwa 5 Minuten</h2>
 <p>${tasks.length?'Bis zu zehn Aufgaben aus deiner Auswahl. Fehler der letzten Woche zählen stärker.':'Noch keine unsicheren Karten in dieser Auswahl. Markiere eine Karte als schwierig oder übe eine Runde.'}</p>
 <button class="primary wide" onclick="weakStart()" ${tasks.length?'':'disabled'}>Ohne Bewertung üben · ${Math.min(10,tasks.length)}</button></section>
 <section class="panel"><h2>Töne unterscheiden</h2><p>Höre fünf Beispiele und wähle den passenden Ausdruck. Deine Termine bleiben erhalten.</p>
 <button class="wide" onclick="toneStart(false)">Grundübung · mā, má, mǎ, mà</button>
 <button class="wide" onclick="toneStart(true)" ${pairs.length?'':'disabled'}>Eigene Tonpaare · ${pairs.length}</button>
 <details><summary>Warum klingt das anders?</summary><p>Vor einem weiteren dritten Ton klingt der erste oft wie ein zweiter Ton. Aus nǐ hǎo wird beim Sprechen ní hǎo. In bú zài ändert sich bù vor dem vierten Ton. In nǐ hǎo ma bleibt ma kurz und unbetont.</p>
 <button onclick="toneListen('你好！')">Nǐ hǎo anhören</button><button onclick="toneListen('我不在家。')">Wǒ bú zài jiā anhören</button></details></section></div>`)
}
let toneRun=null
function toneStart(own){
 const groups=own?tonePairs():toneGroups
 if(!groups.length)return trainingHub()
 toneRun={groups,n:0,correct:0,own,offset:Math.floor(Math.random()*groups.length)}
 toneQuestion()
}
function toneListen(text,p){
 stopSpeech()
 const u=utterance(text,p)
 setLanguage(u,true);u.rate=Number(prefs.speed)
 u.onerror=()=>{if($('msg'))$('msg').textContent='Kein Ton. Prüfe bitte die Stimme und versuche es erneut.'}
 playSpeech(u)
}
function toneQuestion(){
 let t=toneRun
 if(t.n===5)return page(toneQuestion,'practice',`<section class="panel center"><h2>${t.correct} von 5 richtig</h2><button class="wide" onclick="toneStart(${t.own})">Noch einmal</button><button class="wide" onclick="trainingHub()">Meine Baustellen</button></section>`)
 t.group=t.groups[(t.offset+t.n)%t.groups.length];t.answer=Math.floor(Math.random()*t.group.length);t.done=false
 page(toneQuestion,'practice',`<div class="study focusRun">${runBar(t.n+1,5,"","trainingHub()")}<div class="runLabel">Tonübung</div><section class="panel center runCard"><h2>Was hörst du?</h2>
 <button class="wide" onclick="toneListen(toneRun.group[toneRun.answer][2],toneRun.group[toneRun.answer][0])">Noch einmal hören</button>
 ${t.group.map(([p,d],j)=>`<button class="wide" onclick="toneAnswer(${j})">${esc(p)} · ${esc(d)}</button>`).join('')}
 <div id="msg"></div><div id="toneResult" role="status"></div></section></div>`)
 toneListen(t.group[t.answer][2],t.group[t.answer][0])
}
function toneAnswer(j){
 let t=toneRun
 if(t.done)return
 t.done=true;t.n++
 if(j===t.answer)t.correct++
 const [p,d]=t.group[t.answer]
 $('toneResult').innerHTML=`<p>${j===t.answer?'Richtig!':'Die Lösung ist'} <b>${esc(p)}</b> · ${esc(d)}</p><button class="primary wide" onclick="toneQuestion()">${t.n===5?'Ergebnis':'Weiter'}</button>`
}
