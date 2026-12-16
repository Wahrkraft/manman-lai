function coachReport(m){
 let week=shift=>{
 let days=Array.from({length:7},(_,i)=>m.days[dayAt(i-6-shift)]).filter(Boolean)
 let events=days.flatMap(x=>x.events).filter(e=>e[2]>=0)
 return {time:days.reduce((a,x)=>a+x.time,0),n:days.reduce((a,x)=>a+x.n,0),days:days.filter(x=>x.n).length,
 modes:names.map((name,i)=>{let e=events.filter(x=>x[1]===i),n=e.length,ok=e.filter(x=>x[2]>=2).length;return {i,n,ok,name,ratio:n?ok/n:0}})}
 }
 let a=week(0),b=week(7),extra={record:0,shadow:0,variation:0,dialog:0}
 for(let [k,s] of Object.entries(db.sessions||{}))if(k.slice(0,10)>=dayAt(-6))for(let name of Object.keys(extra))extra[name]+=s.practice?.[name]||0
 let row=(title,x,y)=>'<tr><th>'+title+'</th><td>'+x+'</td><td>'+y+'</td></tr>'
 let eligible=a.modes.slice(0,2).filter(x=>x.n>=5).sort((x,y)=>x.ratio-y.ratio)
 let weak=eligible[0],tip='Bewerte mindestens fünf Antworten je Richtung. So kann ich Sprechen und Hörverständnis besser einschätzen.',action='home()',label='Zum Tagestraining'
 if(weak&&weak.ratio<.8){
 tip='Beim '+(weak.i?'Hörverstehen':'Sprechen')+' waren '+weak.ok+' von '+weak.n+' Antworten sicher. '+(weak.i?'Höre die nächste Runde zunächst ohne Pinyin und sprich die Sätze danach nach.':'Formuliere die Antwort zuerst laut. Höre dann das Vorbild und vergleiche die Wortfolge.')
 action='coachPractice('+weak.i+')';label=weak.name+' üben'
 }else if(eligible.length===2){
 tip='In beiden mündlichen Richtungen waren mindestens 80 % deiner Antworten sicher. Probiere einen Dialog und antworte zuerst ohne Text.'
 action='studioMenu()';label='Zum Sprechtraining'
 }
 let delta=a.modes.slice(0,2).map((x,i)=>({name:x.name,d:x.n>=5&&b.modes[i].n>=5?Math.round((x.ratio-b.modes[i].ratio)*100):null})).filter(x=>x.d!==null).sort((x,y)=>y.d-x.d)[0]
 return `<section class="panel coach"><div class="tag">Persönlicher Lerncoach</div><h2>Dein Wochenbericht</h2>
 <table><thead><tr><th>Aktivität</th><th>7 Tage</th><th>Davor</th></tr></thead><tbody>
 ${row('Lernzeit',duration(a.time),duration(b.time))}${row('Karten',a.n,b.n)}${row('Tage mit Karten',a.days,b.days)}
 ${a.modes.map((x,i)=>row(x.name,pct(x.ok,x.n),pct(b.modes[i].ok,b.modes[i].n))).join('')}</tbody></table>
 <small>Jeweils sieben Tage. Die Quoten beruhen auf „Gewusst“ und „Leicht“. Ein Strich bedeutet, dass es keine Bewertungen gibt.</small>
 <h3>Sprechtraining in den letzten 7 Tagen</h3>
 <p>${extra.record} Karten aufgenommen · ${extra.shadow} Shadowing-Sequenzen · ${extra.variation} Satzvarianten · ${extra.dialog} Dialogantworten</p>
 ${delta?.d>0?'<p><b>'+delta.name+' · +'+delta.d+' Prozentpunkte</b> gegenüber den sieben Tagen davor.</p>':''}
 <h3>Dein nächster Schritt</h3><p>${tip}</p><button class="primary" onclick="${action}">${label}</button></section>`
}
function coachPractice(m){scope='';tag='';start(m)}
