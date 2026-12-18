const scheduler=FSRS.fsrs({request_retention:0.9,enable_fuzz:false,learning_steps:['10m'],relearning_steps:['10m']})
function memoryCard(s,at){
 let card=FSRS.createEmptyCard(at)
 if(!s)return card
 let last=s.t??(s.due-(s.days*86400000||600000))
 let [stability,difficulty,reps,lapses,state,learning_steps]=s.f||[Math.max(.15,s.days),5,1,0,s.days?2:1,0]
 return {...card,due:new Date(s.due),last_review:new Date(last),scheduled_days:s.days,stability,difficulty,reps,lapses,state,learning_steps}
}
function schedule(c,m,r){
 let now=new Date(),card=memoryCard(c.s[m],now)
 let x=scheduler.next(card,now,r+1).card
 return {r,days:x.scheduled_days,due:+x.due,t:+now,f:[x.stability,x.difficulty,x.reps,x.lapses,x.state,x.learning_steps]}
}
function interval(c,m,r){
 let s=schedule(c,m,r),min=Math.max(1,Math.round((s.due-Date.now())/60000)),d=s.days
 return [d,d?d===1?'1 Tag':d+' Tage':min<60?min+' Min.':Math.round(min/60)+' Std.']
}
function memoryView(i){
 let c=db.cards[i],id=skillId(c),now=new Date(),date=n=>new Date(n).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})
 let history=Object.entries(db.sessions||{}).flatMap(([k,x])=>x.events.filter(e=>(e[0]===id||c.aliases?.includes(e[0]))&&e[2]>=0).map(e=>[k.slice(0,10),e[1],e[2]])).sort((a,b)=>b[0].localeCompare(a[0]))
 page(memoryView,1,`<div class="study"><div class="strip"><h2>Lernverlauf</h2></div><h1>${esc(c.p)}</h1><p>${esc(c.d)}</p>
 ${c.s.map((s,j)=>{
 let a=history.filter(e=>e[1]===j)
 if(!s)return '<section class="panel"><h3>'+names[j]+'</h3>Keine Bewertung</section>'
 let rate=scheduler.get_retrievability(memoryCard(s,now),now,false)
 return `<section class="panel"><h2>${names[j]}</h2>${meter('Erinnerung geschätzt',pct(rate,1),rate,1)}
 <p>Letzte Bewertung · ${date(s.t??(s.due-(s.days*86400000||600000)))}<br>Nächster Termin · ${active(c)?date(dueAt(s)):'pausiert'}</p>
 <small>${a.length?a.length+' erfasste Bewertungen · '+pct(a.filter(e=>e[2]>1).length,a.length)+' sicher':'Keine ältere Detailstatistik'}${!s.f?' · Startschätzung aus dem bisherigen Abstand':''}</small></section>`
 }).join('')}
 <p>FSRS-6 plant jede Richtung einzeln mit einem Zielwert von 90 % für die Erinnerung. Die Schätzung ist keine gemessene Erfolgsquote.</p>
 ${history.length?'<h3>Zuletzt erfasst</h3>'+history.slice(0,12).map(([d,m,r])=>'<div class="strip"><small>'+esc(d)+'</small>'+names[m]+' · '+['Nochmal','Schwer','Gewusst','Leicht'][r]+'</div>').join(''):''}</div>`)
}
