const areas=['Heute','Üben','Wortschatz','Tutor','Fortschritt','Einstellungen']
const shortcuts=['home()','practice()','showLibrary()','openTutor()','stats()','preferences()']
const lineArt=['M3 10 12 3l9 7v11h-7v-7h-4v7H3z','M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4','M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15','M4 4h16v13H9l-5 4zM8 9h8m-8 4h5','M4 19v-5m5 5V9m6 10v-7m5 7V4','M10 2h4l1 3 3 1 3 1-1 4v2l1 4-3 1-3 1-1 3h-4l-1-3-3-1-3-1 1-4v-2L3 7l3-1 3-1zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0']
let currentArea=0
function navigation(i){
 currentArea=i
 return '<button class="identity" onclick="home()"><svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="15" fill="#115951"/><circle cx="30" cy="16" r="7" fill="#ffb57d"/><path d="M5 31Q15 13 29 31T43 29" stroke="#addec8" stroke-width="3" fill="none"/><path d="M7 36Q20 36 29 28T43 26" stroke="#fff" stroke-width="3" fill="none"/></svg><span>Mànmàn lái<small>Schritt für Schritt.</small></span></button><div class="tabs">'+areas.map((a,j)=>(j===5?'</div>':'')+'<button '+(i===j?'aria-current="page"':'')+' aria-label="'+a+'" onclick="topMenu();'+shortcuts[j]+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" aria-hidden="true"><path d="'+lineArt[j]+'"/></svg><span>'+a+'</span></button>').join('')
}
function practice(){
 if(!groups().some(([k])=>k===scope))scope=''
 page(practice,'practice', '<div class="tag">Hören und sprechen</div><h1>Üben</h1>'+trainingPanel()+
 soundStatus()+'<div class="launch"><button class="wide audioLink" onclick="audioSettings()">'+icon("ear")+'<span>Audiomodus<small>Hören, nachdenken und auflösen</small></span>'+icon('play')+'</button>'+studioLinks()+'</div><button class="wide" onclick="trainingHub()">Meine Baustellen · Fehler und Töne</button><h2>Gezielt üben</h2><div class="grid">'+names.map((x,m)=>'<button class="mode" onclick="start('+m+')"><span class="icon">'+icon(symbols[m])+'</span><div><h3>'+x+'</h3><small>'+sub[m]+'</small></div></button>').join('')+'</div><button class="wide" onclick="start(-1)">Freie Runde</button><section class="panel"><h3>So übst du</h3>Sprich laut, decke die Lösung auf und schätze dich selbst ein. Zuerst kommen fällige Wiederholungen, dann die neuesten Karten. Jede Richtung hat ihren eigenen Wiederholungsplan. Mit „Nochmal“ kommt die Karte am Ende der Runde erneut dran.</section>')
}
function dashboard(p,count,m){
 let date=new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})
 let parts=planPanel(p,count,true)
 const latest=lessons().find(([,l])=>l.imported)
 const jump=latest?`<button class="wide" onclick="showLibrary('${latest[0]}')">Letzter Import · ${esc(latest[1].name)}</button>`:''
 return storagePanel(true)+'<div class="strip dayline"><b>'+date+'</b><button onclick="practice()">Alle Übungen ›</button></div>'+parts[0]+'<div class="row quick"><button onclick="trainingHub()">Fehler und Töne</button><button onclick="overview()">Lektionen</button></div>'+jump+'<details class="panel"><summary>Tagesziel und nächste Runde</summary><div class="dashboard">'+goalPanel(m)+parts[1]+'</div></details><div class="launch"><button class="wide audioLink" onclick="audioSettings()">'+icon('ear')+'<span>Audiomodus<small>Freihändig üben</small></span>'+icon('play')+'</button><button class="wide audioLink speechEntry" onclick="planner()">'+icon('mic')+'<span>Unterricht planen<small>Mit dem ChatGPT-Tutor sprechen</small></span>'+icon('play')+'</button></div><details class="panel" '+(scope||tag?'open':'')+'><summary>Kartenauswahl · '+count+' aktiv</summary>'+trainingPanel()+'</details>'
}
function deviceOption(k){try{return localStorage.getItem('manman-'+k)||''}catch{return ''}}
function saveOption(k,v){try{localStorage.setItem('manman-'+k,v)}catch{$('msg').textContent='Speichern auf diesem Gerät nicht möglich.'}applySize()}
function applySize(){document.documentElement?.classList?.toggle('larger',deviceOption('size')==='large');document.documentElement?.classList?.toggle('xlPinyin',deviceOption('size')==='pinyin')}
applySize()
function voiceName(v,i){
 const region=({CN:'Festlandchina',TW:'Taiwan',SG:'Singapur'})[v.lang.split(/[-_]/).pop().toUpperCase()]||'Mandarin'
 const name=v.name&&!/\p{Script=Han}/u.test(v.name)?v.name:'Stimme '+(i+1)
 return name+' · '+region+(v.localService===true?' · Lokal':v.localService===false?' · Online':'')
}
function refreshVoices(){
 const pick=$('pickVoice')
 if(!pick)return
 const voices=mandarinVoices(),saved=deviceOption('voice')
 const entries=voices.map((v,i)=>[voiceKey(v),voiceName(v,i)])
 const found=entries.some(([key])=>key===saved)
 const ai=aiChoice()
 pick.innerHTML='<optgroup label="Kokoro · KI-Aufnahmen">'+options(aiVoices,saved)+'</optgroup><optgroup label="Systemstimmen">'+options([['','Automatisch'],...entries],ai||found?saved:'')+'</optgroup>'
 $('voiceSample').disabled=!canSpeak()
 $('fallbackInfo').hidden=!ai
 const count=voices.length
 $('voiceInfo').textContent=ai?'Kokoro 1.1-zh · '+(ai[0]==='ai:mix'?'Die Stimme wechselt bei jeder Wiedergabe.':'Vorab eingesprochene KI-Aufnahmen.') : !canSpeak()?voiceText():(saved&&!found?'Deine Stimme fehlt gerade. Die App wählt automatisch. ':'')+
 (count===0?'Der Browser meldet noch keine Mandarin-Stimme. Probiere die automatische Wiedergabe.':count===1?'Eine Stimme verfügbar.':count+' Stimmen verfügbar.')
 const de=germanVoices()
 $('pickGerman').innerHTML=options([['','Automatisch'],...de.map((v,i)=>[voiceKey(v),v.name&&!/\p{Script=Han}/u.test(v.name)?v.name:'Stimme '+(i+1)])],deviceOption('german'))
}
function chooseVoice(value){
 voice=null
 stopSpeech()
 $('testNote').textContent=''
 saveOption('voice',value)
 refreshVoices()
}
function soundPanel(){
 return `<section class="panel"><h2>Mandarin-Stimme</h2>
 <label class="voicePicker">Stimme auf diesem Gerät<select id="pickVoice" onchange="chooseVoice(this.value)" aria-describedby="voiceInfo"></select></label>
 <p id="voiceInfo" role="status"></p>
 <label class="voicePicker">Sprechtempo<select id="mainSpeed" onchange="setTempo(this.value)">${options(Object.entries(speeds),prefs.speed)}</select></label>
 <button class="wide" id="voiceSample" onclick="testMandarin(true)">${icon('sound')} Stimme anhören</button>
 <p id="testNote" role="status"></p>
 <div id="fallbackInfo" hidden><p>Die KI-Stimmen sprechen die Startkarten und die festen Übungen. Für andere Texte nutzt die App eine lokale Mandarin-Stimme deines Geräts.</p>
 <details><summary>Ersatzstimme</summary><p>Falls keine lokale Stimme erkannt wird, kannst du die Standardstimme des Browsers erlauben. Dabei können Sprechtexte an dessen Anbieter gehen.</p>
 <label class="choice">Auch Online- oder unbekannte Stimmen erlauben<input type="checkbox" ${deviceOption('allowRemote')==='yes'?'checked':''} onchange="saveOption('allowRemote',this.checked?'yes':'')"></label></details></div>
 <details><summary>Weitere Systemstimmen finden</summary><p>Füge in den Spracheinstellungen deines Geräts Mandarin-Stimmen hinzu und öffne die App erneut. Online-Stimmen können Texte an den Sprachanbieter senden.</p></details></section>
 <section class="panel"><h2>Deutsche Stimme</h2><label class="voicePicker">Stimme im Audiomodus<select id="pickGerman" onchange="selectGerman(this.value)"></select></label>
 <button class="wide" onclick="tryGerman()">${icon('sound')} Deutsch anhören</button><p id="deNote" role="status"></p></section>`
}
function preferences(){
 page(preferences,'settings','<div class="study"><h1>Einstellungen</h1>'+soundPanel()+packPanel()+'<section class="panel"><h2>Anzeige</h2><label class="choice">Schrift<select onchange="saveOption(\'size\',this.value)">'+options([['','Standard'],['large','Größer'],['pinyin','Pinyin extra groß']],deviceOption('size'))+'</select></label></section>'+goalPanel(metrics(),true)+'<section class="panel"><h2>Meine Daten</h2>'+storagePanel()+'<button class="wide" onclick="vault()">Sicherungen und Export</button></section>'+syncPanel()+'</div>')
 refreshVoices()
}
