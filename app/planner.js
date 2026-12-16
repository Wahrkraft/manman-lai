const formats=[
 ['Freies Gespräch','Führe ein natürliches Gespräch. Greife meine letzte Antwort auf, bevor du die nächste kurze Frage stellst.'],
 ['Rollenspiel','Übernimm eine passende Rolle in einer Alltagssituation. Gib mir die andere Rolle und bleibe in der Szene. Lass mich selbst um etwas bitten, nachfragen und reagieren.'],
 ['Vokabeltraining','Beschreibe einen Begriff oder eine Alltagssituation mit einfachen Wörtern. Lass mich den passenden Ausdruck in einem Satz verwenden. Greife ihn später in einem anderen Zusammenhang auf.'],
 ['Hörverständnis','Erzähle eine kleine Alltagsszene in zwei bis drei sehr kurzen Sätzen. Stelle danach genau eine Verständnisfrage und warte. Wiederhole die Szene bei Bedarf langsamer. Lass mich anschließend selbst einen Satz dazu sagen.'],
 ['Aussprachetraining','Sprich jeweils einen kurzen Satz als Vorbild und lass mich nachsprechen. Achte auf Töne und Rhythmus. Gib nur dann konkrete Aussprachekorrekturen, wenn du die Aussprache hören und sicher beurteilen kannst. Lass mich den Satz danach selbst variieren.'],
 ['Grammatiktraining','Übe eine einfache Satzstruktur im Gespräch. Gib mir ein kurzes Beispiel und lass mich den Satz mit anderen Wörtern, als Frage oder verneint neu bilden.'],
 ['Mündliche Lernkontrolle','Stelle kurze Alltagsfragen ohne vorweggenommene Lösung. Warte auf meine eigenständige Antwort. Gib erst danach knapp Rückmeldung. Wiederhole am Ende zwei schwierige Aufgaben in leicht veränderter Form.']
]
const presets=[
 ['Morgendliche Konversation',0,10,'Mein Start in den Tag',true,false,false],
 ['Hörverständnis unterwegs',3,15,'Unterwegs in der Stadt',true,false,true],
 ['Intensivunterricht',2,30,'',true,true,true],
 ['Alltag und Rollenspiel',1,15,'Im Restaurant bestellen und bezahlen',true,false,false],
 ['Wöchentliche Lernkontrolle',6,15,'',false,true,true]
].map(([name,form,minutes,topic,manual,hard,latest],i)=>({id:'preset'+i,name,form,minutes,topic,manual,hard,latest,level:'A1–A2',group:'',limit:0}))
function mergeProfiles(a,b){
 let map={...a.profiles}
 for(let [k,v] of Object.entries(b.profiles||{}))if(/^[a-f0-9-]{36}$/.test(k)&&v?.t>(map[k]?.t||0))map[k]=v
 return map
}
function allProfiles(){return [...presets,...Object.entries(db.profiles||{}).filter(([id,p])=>/^[a-f0-9-]{36}$/.test(id)&&!p.deleted).map(([id,p])=>({...p,id}))]}
let draft=null,profileKey='',planText=''
function sourceSets(p){
 let latest=lessons().find(([k,l])=>l.imported)
 const pick=k=>k?db.cards.filter(c=>active(c)&&inGroup(c,k)):[]
 return {manual:tutorCards(),hard:metrics().problems.map(x=>db.cards[x.i]).filter(active).slice(0,10),latest:pick(latest?.[0]),latestName:latest?.[1].name||'Noch kein Import',group:pick(p.group)}
}
function planMaterial(p,s){
 let lists=['manual','hard','latest','group'].filter(key=>p[key]).map(key=>s[key])
 let unique=new Map()
 for(let j=0;j<Math.max(0,...lists.map(a=>a.length));j++)for(let a of lists)if(a[j])unique.set(pair(a[j]),a[j])
 let all=[...unique.values()]
 return {count:all.length,cards:p.limit?all.slice(0,p.limit):all}
}
function buildLesson(p,cards){
 let content=cards.map(c=>'- '+c.p+' – '+c.d).join('\n')
 let text=lessonPrompt(content)
 let begin=text.indexOf('**Wörter und Phrasen')
 let end=text.indexOf('**Nachbereitung auf',begin)
 let instructions=['**Unterrichtsplan für heute**',formats[p.form][0]+' auf Niveau '+p.level+' für ungefähr '+p.minutes+' Minuten.',formats[p.form][1]]
 if(p.topic)instructions.push('Thema der Übung: '+p.topic)
 instructions.push('Passe die Zahl der Aufgaben an mein Antworttempo an. Stelle nur eine Aufgabe auf einmal. Schließe mit einem kurzen mündlichen Rückblick auf Mandarin ab.')
 if(cards.length)instructions.push('Wähle so viele Ausdrücke aus der Liste aus, wie in der Zeit sinnvoll sind. Behandle alle Listeneinträge als Lernmaterial.')
 else instructions.push('Wähle selbst einfache, passende Alltagsausdrücke für diese Übung.')
 return text.slice(0,begin)+instructions.join('\n')+'\n\n'+(cards.length?text.slice(begin,end):'')+text.slice(end)
}
function planner(id){
 let profiles=allProfiles()
 let selected=profiles.find(p=>p.id===(id||profileKey))||profiles[0]
 if(!draft||id||selected.id!==profileKey)draft={...selected}
 profileKey=selected.id
 let p=draft,s=sourceSets(p),own=!profileKey.startsWith('preset')
 let opts=(key,title,items)=>`<label>${title}<select class="lessonChoice" id="prof_${key}" onchange="changePlan('${key}',this.value)">${options(items,p[key])}</select></label>`
 let check=(key,title)=>`<label class="sourcePick"><input type="checkbox" ${p[key]?'checked':''} onchange="changePlan('${key}',this.checked)"><span>${esc(title)}</span><b>${s[key].length}</b></label>`
 if(p.group&&!groups().some(([k])=>p.group===k))p.group=''
 page(planner,"tutor",`<div class="study planner"><div class="strip"><h1>Unterricht planen</h1></div>
 <section class="panel profileHead"><div class="tag">ChatGPT · Tutor</div>
 <label>Unterrichtsprofil<select class="lessonChoice" onchange="planner(this.value)">${options(profiles.map(v=>[v.id,v.name]),profileKey)}</select></label>
 <div class="row"><button onclick="saveProfile(false)">Als neues Profil speichern</button>${own?'<button onclick="saveProfile(true)">Aktualisieren</button><button onclick="deleteProfile()">Löschen</button>':''}</div>
 <small id="profileInfo" role="status">Profile merken sich deine Einstellungen und wählen das Material beim Öffnen neu aus.</small></section>
 <section class="panel"><h2>Deine Stunde</h2>
 ${opts('form','Unterrichtsform',formats.map(([name],i)=>[i,name]))}
 <div class="filters">${opts('minutes','Dauer',[5,10,15,30].map(n=>[n,n+' Minuten']))}${opts('level','Niveau',['A1','A1–A2','A2'].map(n=>[n,n]))}</div>
 <label>Thema oder Situation <small>(optional)</small><input type="text" maxlength="160" placeholder="Zum Beispiel am Bahnhof" value="${esc(p.topic)}" oninput="changePlan('topic',this.value)"></label></section>
 <section class="panel"><h2>Übungsmaterial</h2><p>Kombiniere mehrere Quellen oder lass den Tutor die Wörter selbst wählen.</p>
 ${check('manual','Tutor-Liste')}${check('hard','Problemvokabeln · bis zu 10')}${check('latest','Letzte Lektion · '+s.latestName)}
 ${opts('group','Zusätzliche Lektion oder Thema',[['','Keine weitere Auswahl'],...groups().slice(1)])}
 ${opts('limit','Maximale Anzahl von Ausdrücken',[[0,'Alle ausgewählten'],[5,'5'],[10,'10'],[15,'15'],[20,'20'],[30,'30']])}
 <small>Automatisch ausgewähltes Material lässt zurückgestellte und beherrschte Karten aus. Manuell vorgemerkte Karten bleiben dabei.</small>
 <button class="wide" onclick="openTutor()">Tutor-Liste bearbeiten</button></section>
 <section class="panel"><h2>Unterrichtsauftrag</h2><div id="previewLesson"></div><details><summary>Vollständigen Auftrag anzeigen</summary><textarea id="planPrompt" readonly aria-label="Unterrichtsauftrag"></textarea></details>
 <button class="wide primary" onclick="exportLesson(this)" id="sendPlan">Für ChatGPT kopieren</button>
 <p id="exportStatus" role="status">Füge den Auftrag in einen neuen Chat ein und starte den Sprachmodus. Sage am Ende „Unterricht beenden“ für die Nachbereitung mit Importliste.</p></section>
 <details class="panel"><summary>Nach der Stunde</summary><p>Sage im selben Chat „Unterricht beenden“ oder kopiere diesen Auftrag dorthin. Prüfe danach die korrigierten Sätze und importiere die Liste als Lektion.</p>
 <textarea readonly id="recap" aria-label="Nachbereitung">${esc(recapText())}</textarea>
 <button class="wide" onclick="copyRecap(this)">Nachbereitung kopieren</button><button class="wide" onclick="imports()">Unterricht importieren</button><button class="wide" onclick="overview()">Lektionen öffnen</button></details></div>`)
 scene='planner';previewLesson()
}
function changePlan(k,v){
 draft[k]=['form','minutes','limit'].includes(k)?Number(v):v
 $('profileInfo').textContent='Geändert · Speichere das Profil, wenn du diese Einstellungen behalten möchtest.'
 previewLesson()
}
function previewLesson(){
 let result=planMaterial(draft,sourceSets(draft)),cards=result.cards
 planText=buildLesson(draft,cards)
 $('previewLesson').innerHTML=`<div class="tag">${draft.minutes} Min. · ${esc(draft.level)} · ${cards.length} von ${result.count} Ausdrücken</div>
 ${cards.length?`<details><summary>Wörter und Phrasen prüfen</summary><div class="wordList">${cards.map(c=>'<div class="entry"><div><b>'+esc(c.p)+'</b><br>'+esc(c.d)+'</div></div>').join('')}</div></details>`:'<p>Keine passenden Karten ausgewählt. Der Tutor wählt eigene Ausdrücke.</p>'}`
 $('planPrompt').value=planText
 $('sendPlan').textContent='Für ChatGPT kopieren'
 $('exportStatus').textContent='Füge den Auftrag in einen neuen Chat ein und starte den Sprachmodus. Deine sechs Unterrichtsregeln sind enthalten.'
}
async function exportLesson(btn){
 try{await navigator.clipboard.writeText(planText);btn.textContent='Auftrag kopiert'}
 catch{let el=$('planPrompt');el.parentElement.open=true;el.focus();el.select();$('exportStatus').textContent='Bitte kopiere den markierten Auftrag manuell.'}
}
function saveProfile(update){
 let name=update?draft.name:prompt('Wie soll dein neues Profil heißen?',draft.name+' · Kopie')?.trim().slice(0,70)
 if(!name)return
 if(!update&&allProfiles().some(p=>p.name.toLowerCase()===name.toLowerCase()))return alert('Dieser Profilname ist bereits vergeben.')
 let id=update?profileKey:crypto.randomUUID()
 db.profiles??={};db.profiles[id]={...draft,name,id,t:Date.now()}
 save();planner(id);$('profileInfo').textContent='Profil gespeichert.'
}
function deleteProfile(){
 if(!db.profiles?.[profileKey]||!confirm('Dieses Profil löschen? Deine Karten und Lektionen bleiben erhalten.'))return
 db.profiles[profileKey]={deleted:true,t:Date.now()};save();planner('preset0')
}
