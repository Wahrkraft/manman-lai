let audioStore=null,personalKeys=new Set()
// Keine Zuordnung allein anhand der Hanzi. Die Tonzeichen gehören zur Aufnahme.
function audioReading(p=''){return p.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}0-9]/gu,'')}
function audioKey(code,text,p){return JSON.stringify([code,text,audioReading(p)])}
function recordingFor(text,p){
 const i=recordingIndex.get(text)??(!/[。！？.!?]$/.test(text)?recordingIndex.get(text+'。'):undefined)
 if(i!==undefined&&(!p||fixedReadings[i]===audioReading(p)))return i
}
function codesFor(text,p){
 if(recordingFor(text,p)!==undefined)return 'ABCD'
 return Array.from('ABCD').filter(k=>personalKeys.has(audioKey(k,text,p))).join('')
}
function recorded(text,key=aiChoice()?.[0],p){
 const keys=codesFor(text,p)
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
 const total=db.cards.length,ready=db.cards.filter(c=>c.a&&codesFor(c.a,c.p)).length
 const missing=db.cards.filter(c=>!c.a).length,full=db.cards.filter(c=>c.a&&codesFor(c.a,c.p)==='ABCD').length
 return ready+' von '+total+' Karten haben mindestens eine KI-Stimme. '+full+' mit allen vier Stimmen. '+missing+' ohne Sprechtext.'
}
function packPanel(){
 return `<section class="panel"><h2>KI-Audio verwalten</h2><p id="packCount">${packCount()}</p>
 <details><summary>Eigene Aufnahmen vorbereiten</summary>
 <p>Wähle die gewünschte Stimme. Der Auftrag enthält nur Pinyin und Sprechtexte für fehlende Aufnahmen im gesamten Wortschatz.</p>
 <label class="voicePicker">Stimmen<select id="exportVoices">${options([['ABCD','Alle vier'],...aiVoices.slice(0,4).map(([v,n])=>[v.slice(-1),n])],'ABCD')}</select></label>
 ${ghConfig()?`<button class="wide primary" onclick="sendRequest(this)">Auftrag an GitHub senden</button>
 <p>GitHub erzeugt die Aufnahmen mit Kokoro in deinem Daten-Repository, gut eine Sekunde pro Aufnahme. Große Aufträge gehen in Teilen. Danach hier „Neue Aufnahmen von GitHub laden“ tippen, auf jedem Gerät einmal.</p>`:''}
 <button class="wide" onclick="exportRequest()">Audioauftrag als Datei speichern</button>
 <p>Alternativ die Auftragsdatei auf dem Windows-PC auf „KI-Audio.cmd“ ziehen und das erzeugte Audiopaket hier laden.</p></details>
 ${ghConfig()?'<button class="wide primary" onclick="pullPacks(this)">Neue Aufnahmen von GitHub laden</button>':''}
 <p><label class="file${ghConfig()?'':' primary'}">Audiopaket laden<input type="file" hidden accept=".json" onchange="importAudio(this)"></label></p>
 <small>Nach der Umstellung auf genaue Lesarten einmal alle Pakete von GitHub laden. Nur in diesem Browser gespeichert. Beim Löschen der Websitedaten gehen die Aufnahmen verloren. Bewahre die Pakete für weitere Geräte auf.</small>
 <p id="packNote" role="status"></p></section>`
}
function requestLines(keys){
 const lines=new Map()
 for(const {a,p} of db.cards){
  const id=audioKey("",a,p)
  if(!a||!p||lines.has(id))continue
  const voices=Array.from(keys).filter(k=>!codesFor(a,p).includes(k)).join('')
  if(voices)lines.set(id,{a,p,voices})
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
  const data=JSON.parse(await file.text())
  if(data.type==='manman-audio-errors-1'){
   note.textContent='Übersprungene Auftragszeilen · '+data.errors.map(([i,why])=>i+' ('+why+')').join(', ')
   return
  }
  const n=await storeAudioPack(data)
  note.textContent=n?n+' Aufnahmen auf diesem Gerät gespeichert.':'Keine passenden Sprechtexte im aktuellen Wortschatz.'
 }catch(e){note.textContent=e.message==='legacy'?'Diesem Paket fehlen Lesarten. Über GitHub mit Zuordnung laden oder mit dem neuen Generator erstellen.':'Import nicht möglich. Prüfe Audiopaket und freien Browserspeicher.'}
 finally{input.value=''}
}
function audioRows(data,readings){
 const legacy=data?.type==='manman-audio-1'
 if(legacy&&!readings)throw Error('legacy')
 if((!legacy&&data?.type!=='manman-audio-2')||!Array.isArray(data.items)||!data.items.length)throw Error()
 const rows=new Map()
 for(const entry of data.items){
  if(!Array.isArray(entry)||entry.length!==(legacy?3:4))throw Error()
  const [code,line]=entry,mp3=entry.at(-1)
  if(typeof code!=='string'||!/^[ABCD]$/.test(code)||typeof line!=='string'||!line||line.length>2000)throw Error()
  // Alte Pakete nur anhand ihrer unveränderlichen Blob-ID und ihres ursprünglichen Auftrags übernehmen.
  if(legacy&&!Object.hasOwn(readings,code+line))continue
  const p=legacy?readings[code+line]:entry[2]
  if(typeof p!=='string'||p.length>4000||!audioReading(p)||typeof mp3!=='string'||mp3.length>500000)throw Error()
  if(recordingFor(line,p)!==undefined)continue
  const raw=atob(mp3)
  if(raw.length<100||raw.charCodeAt(0)!==255||(raw.charCodeAt(1)&224)!==224)throw Error()
  rows.set(audioKey(code,line,p),mp3)
 }
 return rows
}
async function storeAudioPack(data,readings){
  const rows=audioRows(data,readings)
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
// GitHub braucht gut eine Sekunde pro Aufnahme. Große Aufträge gehen in Teilen zu höchstens 800 Aufnahmen
// (etwa 15 Minuten), damit fertige Teile schon geladen werden können und ein Abbruch wenig kostet.
function requestParts(items,max=800){
 const parts=[];let part=[],size=0
 for(const item of items){
  if(part.length&&size+item.voices.length>max){parts.push(part);part=[];size=0}
  part.push(item);size+=item.voices.length
 }
 if(part.length)parts.push(part)
 return parts
}
function requestMinutes(items){return Math.max(5,Math.ceil(items.reduce((n,x)=>n+x.voices.length,0)*1.2/60/5)*5)}
async function sendRequest(btn){
 const items=requestLines($('exportVoices').value),note=$('packNote')
 if(!items.length)return note.textContent='Für diese Auswahl fehlen keine Aufnahmen mit Sprechtext.'
 btn.disabled=true;note.textContent='Auftrag wird gesendet …'
 const parts=requestParts(items),stamp=Date.now()
 let sent=0
 try{
  for(const [i,part] of parts.entries()){
   const name='Mandarin-'+stamp+(parts.length>1?'-Teil-'+String(i+1).padStart(2,'0'):'')
   await ghPut('audio/auftraege/'+name+'.json',stringify({type:'manman-request-1',items:part}),'Audioauftrag · '+part.length+' Sprechtexte'+(parts.length>1?' · Teil '+(i+1)+' von '+parts.length:''))
   sent++
  }
  const minutes=requestMinutes(items)
  note.textContent=parts.length>1
   ?items.length+' Sprechtexte in '+parts.length+' Teilen an GitHub gesendet. Alles zusammen dauert etwa '+minutes+' Minuten. Fertige Teile lassen sich schon vorher laden.'
   :items.length+' Sprechtexte an GitHub gesendet. Die Aufnahmen sind in etwa '+minutes+' bis '+(minutes+10)+' Minuten bereit.'
 }catch{note.textContent=sent?sent+' von '+parts.length+' Teilen gesendet. Für den Rest später erneut senden.':'Senden nicht möglich. Prüfe Verbindung und Schlüssel.'}
 finally{btn.disabled=false}
}
async function pullPacks(btn){
 const note=$('packNote');btn.disabled=true;note.textContent='Suche neue Aufnahmen …'
 try{
  const files=(await ghList('audio/pakete')).filter(f=>/\.json$/.test(f.name))
  const index=files.find(f=>f.name==='Lesarten-v1.json')
  const done=new Set(JSON.parse(deviceOption('packs-v2')||'[]'))
  const fresh=files.filter(f=>f!==index&&!done.has(f.sha))
  let count=0,skipped=0,imported=0
  const warnings=[]
  let packs={}
  if(index&&fresh.length){
   const data=JSON.parse(await ghText(index.path,index.sha))
   if(data.type!=='manman-readings-1'||!data.packs)throw Error()
   packs=data.packs
  }
  // Erst alte Bestände zuordnen, dann die neuen, ausdrücklich vertonten Lesarten laden.
  fresh.sort((a,b)=>Number(Object.hasOwn(packs,b.sha))-Number(Object.hasOwn(packs,a.sha))||a.name.localeCompare(b.name))
  for(const f of fresh){
   if(done.has(f.sha))continue
   const readings=packs[f.sha]
   if(!readings||Object.keys(readings).length){
    note.textContent='Lade '+f.name+' …'
    const data=JSON.parse(await ghText(f.path,f.sha))
    if(data.type==='manman-audio-errors-1'){
     warnings.push(f.name+' · '+data.errors.map(([i,why])=>i+' ('+why+')').join(', '))
     continue
    }
    if(data.type==='manman-audio-1'&&!readings){skipped++;continue}
    count+=await storeAudioPack(data,readings);imported++
   }
   done.add(f.sha);saveOption('packs-v2',stringify([...done]))
  }
  note.textContent=(imported?count+' Aufnahmen aus '+imported+' Paketen gespeichert.':'Keine neuen Aufnahmen. Läuft ein Auftrag noch, später erneut versuchen.')+
   (skipped?' '+skipped+' alte Pakete ohne eindeutige Lesart übersprungen.':'')+
   (warnings.length?' Bitte die folgenden Auftragszeilen prüfen. '+warnings.join(' · '):'')
 }catch{note.textContent='Laden nicht möglich. Prüfe Verbindung und freien Browserspeicher. Bereits geladene Pakete bleiben gespeichert.'}
 finally{btn.disabled=false}
}
