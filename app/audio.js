let player=null,serial=0,aTimer,screenLock,spoken
const prefs={direction:'mix',delay:'5',speed:'0.85',limit:'10',echo:true}
try{for(const [k,v] of Object.entries(JSON.parse(localStorage.getItem('audioPrefs'))||{}))if(Object.hasOwn(prefs,k))prefs[k]=v}catch{}
function german(){let all=germanVoices();return all.find(v=>voiceKey(v)===deviceOption('german'))||all.find(v=>/^de[-_]DE/i.test(v.lang))||all.find(v=>/^de/i.test(v.lang))}
function audioSettings(){
 let options=(key,title,values)=>`<label class="choice">${title}<select id="${key}" ${key==='speed'?'onchange="setTempo(this.value)"':''}>${Object.entries(values).map(([v,t])=>`<option value="${v}" ${prefs[key]==v?'selected':''}>${t}</option>`).join('')}</select></label>`
 let count=list(1,true).length
 page(audioSettings,0,`<div class="study"><div class="line"><h2>Audiomodus</h2></div>
 <section class="panel"><p>${esc(groups().find(([k])=>k===scope)?.[1]||"Alle Karten")}</p><div class="tag">${count} Audio-Karten verfügbar</div>${soundStatus()}<h2>Zuhören, antworten, vergleichen</h2><p>Sprich in der Denkpause laut mit. Danach hörst du die Lösung und die nächste Karte startet automatisch.</p>
 ${options('direction','Reihenfolge',{mix:'Abwechselnd',de:'Deutsch zuerst',zh:'Mandarin zuerst'})}
 ${options('delay','Denkpause',{3:'3 Sekunden',5:'5 Sekunden',8:'8 Sekunden',12:'12 Sekunden',15:'15 Sekunden'})}
 ${options('speed','Mandarin-Tempo',speeds)}
 ${options('limit','Rundenlänge',{5:'Bis 5 Karten',10:'Bis 10 Karten',20:'Bis 20 Karten',all:'Alle Karten'})}
 <label class="choice">Mandarin nach der Lösung wiederholen<input type="checkbox" id="echo" ${prefs.echo?'checked':''}></label>
 <button class="wide" onclick="testMandarin()">${icon("sound")} Mandarin testen · Nǐ hǎo</button>
 <p id="testNote" role="status" style="margin-top:10px"></p>
 <details><summary>Kein Ton auf dem iPhone?</summary><p>Öffne den Link direkt in Safari und prüfe die Medienlautstärke. Wähle in den Einstellungen unter Bedienungshilfen, Lesen &amp; Sprechen, Stimmen eine chinesische Stimme für Mandarin (Festlandchina). Lade sie bei Bedarf und öffne die App erneut.</p></details>
 <p id="audioNote" role="status"></p><button class="primary wide" onclick="beginAudio()" ${count?'':'disabled'}>${icon('play')} Audiomodus starten</button></section>
 <p>Nur deine eigenen Bewertungen zählen für den Lernplan. Lass die App im Vordergrund und das Display an. Beim Wechsel in den Hintergrund pausiert die Runde.</p></div>`)
 audioCheck()
}
function audioCheck(){
 let issue=!systemAvailable()?'Der Audiomodus braucht für Deutsch eine Systemstimme.':!list(1,true).length?'Keine abspielbaren Karten. Prüfe Auswahl und Ersatzstimme.':!canSpeak()?voiceText():''
 $('audioNote').textContent=issue
 return !issue
}
function testMandarin(sample=false){
 let note=$('testNote')
 if(!canSpeak()){note.textContent=voiceText();return}
 voice=null;stopSpeech()
 let u=voice=utterance(sample?'你好！你今天怎么样？':'你好！')
 setLanguage(u,true);u.rate=Number(prefs.speed)
 note.textContent=sample?'Nǐ hǎo! Nǐ jīntiān zěnmeyàng? · Hallo! Wie geht es dir heute?':'Hörst du „Nǐ hǎo“? Dann kannst du starten.'
 function fail(){if(voice===u)note.textContent='Die Wiedergabe klappt nicht. Prüfe die Sprachhilfe im Audiomodus.'}
 u.onerror=fail
 u.onend=()=>{if(voice===u)voice=null}
 try{playSpeech(u);setTimeout(fail,8000)}catch{fail()}
}
function beginAudio(){
 if(!audioCheck())return
 unlockClips()
 for(let k of Object.keys(prefs))prefs[k]=k==='echo'?$('echo').checked:$(k).value
 try{localStorage.setItem('audioPrefs',JSON.stringify(prefs))}catch{}
 let modes=prefs.direction==='mix'?[0,1]:[Number(prefs.direction==='zh')]
 let items=variedRound(modes,prefs.limit==='all'?Infinity:Number(prefs.limit),true)
 page(beginAudio,0,`<div class="study"><div class="line"><strong id="position"></strong><button onclick="home()">Beenden</button></div><div class="progress"><div id="bar"></div></div>
 <section class="panel center"><div class="tutorBox" id="audioTutor"></div><div class="tag" id="phase"></div><div class="big" id="promptAudio"></div><div class="answer big" id="solution"></div><p id="hint"></p>
 <div class="audioKeys">
 <button id="repeatZh" onclick="playCard('repeat')">${icon("sound")} Mandarin nochmal hören</button>
 <button id="showNow" class="primary" onclick="playCard('answer')">Lösung jetzt</button>
 <button id="pauseAudio" onclick="toggleAudio()">Pause</button><button onclick="advanceAudio()">Weiter</button></div>
 <div id="evaluation" hidden><hr><p>Freiwillig bewerten und weiter</p><div class="row rate">${['Nochmal','Schwer','Gewusst','Leicht'].map((t,r)=>'<button onclick="advanceAudio('+r+')">'+t+'</button>').join('')}</div></div></section><small>Die Runde läuft automatisch. Ohne Bewertung bleibt der Lernplan unverändert.</small></div>`)
 startRun(true);player={items,index:0,rated:0,paused:false}
 playCard()
}
async function keepScreen(){
 if(screenLock&&!screenLock.released)return
 try{let lock=await navigator.wakeLock.request('screen');if(!player||player.paused||screenLock&&!screenLock.released)await lock.release();else screenLock=lock}catch{}
}
function silence(){
 serial++;clearTimeout(aTimer);spoken=null;stopSpeech()
}
function unlock(){screenLock?.release().catch(()=>{});screenLock=null}
function endAudio(){if(player){player=null;silence();unlock()}}
function pauseAudio(reason='Beim Fortsetzen hörst du die Karte von vorn.'){
 if(!player)return
 tick(false);save();player.paused=true;silence();unlock()
 $('phase').textContent='Pausiert';$('hint').textContent=reason;$('pauseAudio').textContent='Fortsetzen'
}
function toggleAudio(){if(player?.paused)playCard();else pauseAudio()}
function sayAudio(text,zh,done){
 let token=serial
 const fail=()=>{if(token===serial)pauseAudio('Audio unterbrochen. Tippe auf Fortsetzen oder teste die Stimme in den Audio-Einstellungen.')}
 try{
 if(!canSpeak())return fail()
 let u=spoken=utterance(text,zh?db.cards[player.items[player.index].i].p:undefined)
 setLanguage(u,zh);u.rate=zh?Number(prefs.speed):0.96
 u.onerror=fail
 u.onend=()=>{if(token!==serial||spoken!==u)return;clearTimeout(aTimer);spoken=null;done()}
 aTimer=setTimeout(fail,Math.max(18000,text.length*900))
 playSpeech(u,zh)
 }catch{fail()}
}
function playCard(action){
 if(!player)return
 let question=player.items[player.index]
 if(action==='answer'&&player.revealed||action==='repeat'&&!player.revealed&&!question.m)return
 audioAction(action);let repeatSolution=action==='repeat'&&player.revealed
 silence();player.paused=false;keepScreen()
 player.revealed=false
 $('repeatZh').disabled=!question.m
 $('showNow').disabled=false
 let token=serial,{items,index}=player,{i,m}=items[index],c=db.cards[i]
 $('audioTutor').innerHTML=questionActions(i,'audio');$('position').textContent='Audio · '+(index+1)+' von '+items.length
 $('bar').style.width=(index+1)/items.length*100+'%'
 $('evaluation').hidden=true;$('pauseAudio').textContent='Pause'
 $('phase').textContent=m?'Mandarin hören':'Deutsch hören'
 $('promptAudio').textContent=m?'Hör gut zu …':c.d;$('solution').textContent=''
 $('hint').textContent=m?'Antworte auf Deutsch.':'Antworte auf Mandarin.'
 function wait(seconds,label,done){
 if(serial!==token)return
 if(seconds<=0)return done()
 $('hint').textContent=label+' · '+seconds+' s'
 aTimer=setTimeout(()=>wait(seconds-1,label,done),1000)
 }
 function finish(){
 $('evaluation').hidden=false
 wait(4,index+1===items.length?'Rundenende':'Nächste Karte',()=>advanceAudio())
 }
 function reveal(){
 player.revealed=true
 $('repeatZh').disabled=false
 $('showNow').disabled=true
 $('phase').textContent='Lösung';$('promptAudio').textContent=m?c.p:c.d;$('solution').textContent=m?c.d:c.p
 if(repeatSolution){
 $('phase').textContent='Mandarin wiederholen'
 $('hint').textContent='Sprich mit.'
 $('evaluation').hidden=false
 return sayAudio(c.a,true,finish)
 }
 $('hint').textContent='Vergleiche deine Antwort.'
 sayAudio(m?c.d:c.a,!m,()=>{
 heard(question);if(!prefs.echo)return finish()
 $('hint').textContent='Sprich noch einmal mit.'
 aTimer=setTimeout(()=>sayAudio(c.a,true,finish),850)
 })
 }
 if(action==='answer'||repeatSolution)return reveal()
 sayAudio(m?c.a:c.d,!!m,()=>{$('phase').textContent='Denkpause';wait(Number(prefs.delay),m?'Jetzt auf Deutsch':'Jetzt auf Mandarin',reveal)})
}
function advanceAudio(r){
 if(!player)return
 let {items,index}=player
 if(Number.isInteger(r)){recordRating(items[index],r);player.rated++}
 if(++player.index<items.length)return playCard()
 let rated=player.rated
 page(advanceAudio,0,`<section class="panel center"><div class="tag">Audiomodus</div><h1>Runde beendet</h1><p>${items.length} Karten · ${rated} selbst bewertet</p>${finishRun()}<div class="row"><button onclick="home()">Übersicht</button><button class="primary" onclick="audioSettings()">Neue Runde</button></div></section>`)
 if(systemAvailable()){let u=utterance('Die Runde ist beendet.');setLanguage(u,false);playSpeech(u,false)}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&player&&!player.paused)pauseAudio()})
addEventListener('pagehide',()=>{if(player)pauseAudio()})
