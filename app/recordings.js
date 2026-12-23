function audioFilter(){
 const ai=aiChoice(),local=systemAvailable()&&(!ai||deviceOption('allowRemote')==='yes'||mandarinVoices().some(v=>v.localService===true))
 return c=>!!c.a&&(local||!!ai&&typeof Audio==='function'&&recorded(c.a,undefined,c.p))
}
// Gerätestimmen kommen besonders auf dem iPhone erst nach dem Start. Bis dahin zählt „Hören“ nur Karten
// mit KI-Aufnahme. Ändert sich die Stimmenlage, wird „Heute“ neu gezeichnet, damit Stapel und Plan stimmen.
let audioSeen=''
function audioSignature(){const v=mandarinVoices();return [aiChoice()?.[0]||'',deviceOption('allowRemote'),v.length,v.filter(x=>x.localService===true).length].join(':')}
function audioSettled(){
 const s=audioSignature();if(s===audioSeen)return
 const first=!audioSeen;audioSeen=s
 if(!first&&scene==='home'&&!document.hidden){const y=globalThis.scrollY||0;redrawToday();scrollTo(0,y)}
}
for(const ms of [700,2000,5000])setTimeout(audioSettled,ms)
function soundStatus(){
 const ok=audioFilter(),cards=db.cards.filter(chosen)
 const blocked=cards.filter(c=>c.a&&!ok(c)).length,missing=cards.filter(c=>!c.a).length
 if(!blocked&&!missing)return ''
 return `<details class="panel"><summary>Audio prüfen · ${missing+blocked} Karten</summary>
 ${blocked?'<p>Für '+blocked+' Karten fehlt eine passende Stimme. Sie bleiben beim Hörverstehen ausgesetzt.</p><button onclick="prefSound()">Stimmen prüfen</button>':''}
 ${missing?'<p>'+missing+' Karten fehlen Sprechtexte.</p><button onclick="imports()">Audio ergänzen</button>':''}</details>`
}
// Der Build verknüpft die festen Sprechtexte mit ihren Lesarten und den MP3-Nummern.
const fixedReadings=KOKORO_PINYIN.map(audioReading)
const recordingIndex=new Map(KOKORO_LINES.map((line,i)=>[line,i]))
const aiVoices=[['ai:A','Kokoro A · weiblich'],['ai:B','Kokoro B · männlich'],['ai:C','Kokoro C · weiblich'],['ai:D','Kokoro D · männlich'],['ai:mix','Stimmenmix · A bis D']]
function aiChoice(){return aiVoices.find(([key])=>key===deviceOption('voice'))}
function systemAvailable(){return !!synth&&typeof synth.speak==='function'&&typeof SpeechSynthesisUtterance==='function'}
function utterance(text,pinyin=''){
 const u=systemAvailable()?new SpeechSynthesisUtterance(text):{text}
 u.reading=pinyin
 return u
}
function voiceKey(v){return v.voiceURI||v.name}
function germanVoices(){return availableVoices().filter(v=>/^de([-_]|$)/i.test(v.lang))}
function selectGerman(value){stopSpeech();saveOption('german',value)}
function tryGerman(){
 stopSpeech()
 let note=$('deNote')
 if(!systemAvailable()){note.textContent='Keine deutsche Sprachausgabe verfügbar.';return}
 let u=utterance('Hallo! Wie geht es dir heute?')
 setLanguage(u,false)
 note.textContent=u.text
 u.onerror=()=>{note.textContent='Die deutsche Stimme konnte nicht abgespielt werden.'}
 synth.speak(u)
}
const speeds={'0.65':'65 %','0.75':'75 %','0.85':'85 %','1.0':'100 %'}
function setTempo(value){
 if(!Object.hasOwn(speeds,value))return
 prefs.speed=value
 try{localStorage.setItem('audioPrefs',JSON.stringify(prefs))}catch{$('msg').textContent='Tempo konnte nicht gespeichert werden.'}
 if(clip&&playing)clip.playbackRate=Number(value)
}
let clip=null,playing=null,mixIndex=0,clipTimer
function stopClip(){
 playing=null
 clearTimeout(clipTimer)
 if(!clip)return
 clip.onended=clip.onerror=null
 clip.pause()
 clip.removeAttribute('src')
 clip.load()
}
function stopSpeech(){stopClip();synth?.cancel()}
// Ein gemeinsames Audioelement für aufeinanderfolgende Aufnahmen auf iOS.
function unlockClips(){
 if(!aiChoice()||typeof Audio!=='function'||playing)return
 try{
  clip??=new Audio()
  clip.src='data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA=='
  clip.play()?.catch(()=>{})
 }catch{}
}
function playSpeech(u,zh=true){
 // Texte geben eine feste KI-Stimme je Person vor (u.aiCode), sonst gilt die Auswahl in den Einstellungen.
 const choice=zh&&(u.aiCode?['ai:'+u.aiCode]:aiChoice())
 const line=recordingFor(u.text,u.reading)
 const note=$('msg')
 if(note?.dataset?.speech){note.textContent='';delete note.dataset.speech}
 function message(t){if(note?.dataset){note.dataset.speech='1';note.textContent=t}}
 function fallback(){
  if(choice){
   const local=mandarinVoices().filter(v=>v.localService===true)
   const v=local.find(v=>/[-_]CN$/i.test(v.lang))||local[0]
   if(v){u.voice=v;u.lang=v.lang.replaceAll('_','-')}
   else if(line===undefined&&deviceOption('allowRemote')!=='yes'){
    u.onerror?.({error:'unavailable'})
    message('Keine lokale Mandarin-Stimme gefunden. Prüfe die Ersatzstimme in den Einstellungen.')
    return
   }
   message('Systemstimme · für diesen Text ist gerade keine KI-Aufnahme verfügbar.')
  }
  if(!systemAvailable()){u.onerror?.({error:'unavailable'});return}
  try{synth.speak(u)}catch{u.onerror?.({error:'unavailable'})}
 }
 if(!choice||!recorded(u.text,choice[0],u.reading)||typeof Audio!=='function')return fallback()
 stopClip()
 const codes=codesFor(u.text,u.reading)
 const code=choice[0]==='ai:mix'?codes[mixIndex++%codes.length]:choice[0].slice(-1)
 playing=u
 function fail(){
  if(playing!==u)return
  stopClip()
  fallback()
 }
 function begin(src){
  if(playing!==u)return
  try{
  clip??=new Audio()
  clip.src=src
  clip.preservesPitch=true
  clip.webkitPreservesPitch=true
  clip.playbackRate=u.rate
  clip.onended=()=>{
   if(playing!==u)return
   clearTimeout(clipTimer)
   playing=null
   clip.onended=clip.onerror=null
   u.onend?.()
  }
  clip.onerror=fail
  // Auch längere Textzeilen bei 65 % bis zum Ende spielen.
  clipTimer=setTimeout(fail,Math.max(15000,u.text.length*900))
  clip.play()?.catch(fail)
  }catch{fail()}
 }
 if(line!==undefined)begin('voice/1/'+code+line+'.mp3')
 else storedAudio(audioKey(code,u.text,u.reading)).then(data=>data?begin('data:audio/mpeg;base64,'+data):fail()).catch(fail)
}
