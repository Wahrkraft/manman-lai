let audioStore=null,personalKeys=new Set()
function recordingFor(text){
 const direct=recordingIndex.get(text)
 if(direct!==undefined)return direct
 if(!/[。！？.!?]$/.test(text))return recordingIndex.get(text+'。')
}
function codesFor(text){
 if(recordingFor(text)!==undefined)return 'ABCD'
 return Array.from('ABCD').filter(k=>personalKeys.has(k+text)).join('')
}
function recorded(text,key=aiChoice()?.[0]){
 const keys=codesFor(text)
 return key==='ai:mix'?!!keys:!!key&&keys.includes(key.slice(-1))
}
function audioDB(){
 if(!audioStore)audioStore=new Promise((resolve,reject)=>{
  const req=indexedDB.open('manman-audio-v1',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('mp3')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>resolve(req.result)
 })
 return audioStore
}
async function storedAudio(key){
 const dbAudio=await audioDB()
 return new Promise((resolve,reject)=>{
  const store=dbAudio.transaction('mp3').objectStore('mp3')
  const req=key?store.get(key):store.getAllKeys()
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
}
async function loadPersonal(){
 if(typeof indexedDB==='undefined')return
 try{
  personalKeys=new Set(await storedAudio())
  if(scene==='home'&&personalKeys.size)home()
  if($('packCount'))$('packCount').textContent=packCount()
 }catch{audioStore=null}
}
function packCount(){
 const total=db.cards.length,ready=db.cards.filter(c=>c.a&&codesFor(c.a)).length
 const missing=db.cards.filter(c=>!c.a).length
 return ready+' von '+total+' Karten haben mindestens eine KI-Stimme. '+missing+' ohne Sprechtext.'
}
function packPanel(){
 return `<section class="panel"><h2>KI-Audio verwalten</h2><p id="packCount">${packCount()}</p>
 <details><summary>Eigene Aufnahmen vorbereiten</summary>
 <p>Wähle die gewünschte Stimme. Der Auftrag enthält nur Pinyin und Sprechtexte für fehlende Aufnahmen im gesamten Wortschatz.</p>
 <label class="voicePicker">Stimmen<select id="exportVoices">${options([['ABCD','Alle vier'],...aiVoices.slice(0,4).map(([v,n])=>[v.slice(-1),n])],'ABCD')}</select></label>
 ${ghConfig()?`<button class="wide primary" onclick="sendRequest(this)">Auftrag an GitHub senden</button>
 <p>GitHub erzeugt die Aufnahmen mit Kokoro in deinem Daten-Repository. Das dauert meist 5 bis 15 Minuten. Danach hier „Neue Aufnahmen von GitHub laden“ tippen, auf jedem Gerät einmal.</p>`:''}
 <button class="wide" onclick="exportRequest()">Audioauftrag als Datei speichern</button>
 <p>Alternativ die Auftragsdatei auf dem Windows-PC auf „KI-Audio.cmd“ ziehen und das erzeugte Audiopaket hier laden.</p></details>
 ${ghConfig()?'<button class="wide primary" onclick="pullPacks(this)">Neue Aufnahmen von GitHub laden</button>':''}
 <p><label class="file${ghConfig()?'':' primary'}">Audiopaket laden<input type="file" hidden accept=".json" onchange="importAudio(this)"></label></p>
 <small>Nur in diesem Browser gespeichert. Beim Löschen der Websitedaten gehen die Aufnahmen verloren. Bewahre die Pakete für weitere Geräte auf.</small>
 <p id="packNote" role="status"></p></section>`
}
function requestLines(keys){
 const lines=new Map()
 for(const {a,p} of db.cards){
  if(!a||lines.has(a))continue
  const voices=Array.from(keys).filter(k=>!codesFor(a).includes(k)).join('')
  if(voices)lines.set(a,{a,p,voices})
 }
 return [...lines.values()]
}
function exportRequest(){
 const items=requestLines($('exportVoices').value)
 if(items.length)fileOut(JSON.stringify({type:'manman-request-1',items}),'application/json','Mandarin-'+Date.now()+'.json')
 $('packNote').textContent=items.length?items.length+' Sprechtexte für Windows vorbereitet.':'Für diese Auswahl fehlen keine Aufnahmen mit Sprechtext.'
}
async function importAudio(input){
 const note=$('packNote'),file=input.files[0]
 if(!file)return
 try{
  note.textContent='Audiopaket wird geprüft …'
  if(file.size>16000000)throw Error()
  const n=await storeAudioPack(JSON.parse(await file.text()))
  note.textContent=n?n+' Aufnahmen auf diesem Gerät gespeichert.':'Keine passenden Sprechtexte im aktuellen Wortschatz.'
 }catch{note.textContent='Import nicht möglich. Prüfe Audiopaket und freien Browserspeicher.'}
 finally{input.value=''}
}
async function storeAudioPack(data){
  if(data?.type!=='manman-audio-1'||!Array.isArray(data.items)||!data.items.length)throw Error()
  const allowed=new Set([...db.cards.map(c=>c.a),...textAudioLines()].filter(Boolean))
  const rows=new Map()
  for(const entry of data.items){
   if(!Array.isArray(entry)||entry.length!==3)throw Error()
   const [key,line,mp3]=entry
   if(typeof key!=='string'||!/^[ABCD]$/.test(key)||typeof line!=='string'||typeof mp3!=='string'||mp3.length>500000)throw Error()
   if(!allowed.has(line)||recordingFor(line)!==undefined)continue
   const raw=atob(mp3)
   if(raw.length<100||raw.charCodeAt(0)!==255||(raw.charCodeAt(1)&224)!==224)throw Error()
   rows.set(key+line,mp3)
  }
  if(!rows.size)return 0
  const cache=await audioDB()
  await new Promise((resolve,reject)=>{
   const tx=cache.transaction('mp3','readwrite')
   tx.oncomplete=resolve;tx.onabort=reject
   for(const [key,value] of rows)tx.objectStore('mp3').put(value,key)
  })
  for(const key of rows.keys())personalKeys.add(key)
  if($('packCount'))$('packCount').textContent=packCount()
  return rows.size
}
async function sendRequest(btn){
 const items=requestLines($('exportVoices').value),note=$('packNote')
 if(!items.length)return note.textContent='Für diese Auswahl fehlen keine Aufnahmen mit Sprechtext.'
 btn.disabled=true;note.textContent='Auftrag wird gesendet …'
 try{
  const name='Mandarin-'+Date.now()
  await ghPut('audio/auftraege/'+name+'.json',stringify({type:'manman-request-1',items}),'Audioauftrag · '+items.length+' Sprechtexte')
  note.textContent=items.length+' Sprechtexte an GitHub gesendet. Die Aufnahmen sind in etwa 5 bis 15 Minuten bereit.'
 }catch{note.textContent='Senden nicht möglich. Prüfe Verbindung und Schlüssel.'}
 finally{btn.disabled=false}
}
async function pullPacks(btn){
 const note=$('packNote');btn.disabled=true;note.textContent='Suche neue Aufnahmen …'
 try{
  const files=(await ghList('audio/pakete')).filter(f=>/\.json$/.test(f.name))
  let done=new Set(JSON.parse(deviceOption('packs')||'[]')),count=0,fresh=files.filter(f=>!done.has(f.sha))
  for(const f of fresh){
   note.textContent='Lade '+f.name+' …'
   count+=await storeAudioPack(JSON.parse(await ghText(f.path,f.sha)))
   done.add(f.sha);saveOption('packs',stringify([...done]))
  }
  note.textContent=fresh.length?count+' Aufnahmen aus '+fresh.length+' Paketen gespeichert.':'Keine neuen Aufnahmen. Läuft ein Auftrag noch, später erneut versuchen.'
 }catch{note.textContent='Laden nicht möglich. Prüfe Verbindung und freien Browserspeicher.'}
 finally{btn.disabled=false}
}
