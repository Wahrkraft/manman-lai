// Abgleich über ein privates GitHub-Repository (ersetzt Worker und D1 der ChatGPT-Site).
// Der Lernstand liegt als {rev,data} in einer JSON-Datei. Jeder Abgleich ist ein Commit,
// die Git-Historie dient als automatische Sicherung.
const ghFile='lernstand.json',ghLimit=25000000
let ghSha=null,ghTag='',ghListed=null,ghCache=null
function ghConfig(){
 try{
  const c=JSON.parse(localStorage.getItem('manman-github')||'null')
  return c&&c.owner&&c.repo&&c.token?c:null
 }catch{return null}
}
function ghBase(c=ghConfig()){return 'https://api.github.com/repos/'+encodeURIComponent(c.owner)+'/'+encodeURIComponent(c.repo)}
async function ghFetch(path,o={},c=ghConfig()){
 if(!c)throw Error('local')
 const headers={Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',Authorization:'Bearer '+c.token,...o.headers}
 return fetch(ghBase(c)+path,{cache:'no-store',...o,headers,signal:AbortSignal.timeout(20000)})
}
function toBase64(text){
 const bytes=new TextEncoder().encode(text);let out=''
 for(let i=0;i<bytes.length;i+=32768)out+=String.fromCharCode(...bytes.subarray(i,i+32768))
 return btoa(out)
}
function fromBase64(b64){
 const raw=atob(b64.replace(/\s/g,'')),bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 return new TextDecoder().decode(bytes)
}
// Kennung der aktuellen Datei aus der kleinen Ordnerliste. Der Lernstand selbst wird nur geladen, wenn sie sich geändert hat.
async function ghCurrent(){
 const r=await ghFetch('/contents',ghTag?{headers:{'If-None-Match':ghTag}}:{})
 if(r.status===304)return ghListed
 if(r.status===401||r.status===403)throw Error('auth')
 if(!r.ok)return null
 const list=await r.json()
 ghListed=Array.isArray(list)&&list.find(f=>f.name===ghFile)?.sha||null
 ghTag=ghListed&&r.headers.get('ETag')||''
 return ghListed
}
// ghCache hält den Text, nicht das Objekt: Abgeglichene Daten werden in der App weiter verändert.
async function ghRead(ref){
 if(!ref&&ghCache){
  const now=await ghCurrent()
  // Kurz nach dem Schreiben kann GitHub noch die eben ersetzte Fassung nennen (ghCache.old).
  if(now&&(now===ghCache.sha||now===ghCache.old))return {sha:ghCache.sha,state:JSON.parse(ghCache.text)}
 }
 const r=await ghFetch('/contents/'+ghFile+(ref?'?ref='+encodeURIComponent(ref):''))
 if(r.status===404)return {sha:null,state:{rev:0,data:null}}
 if(r.status===401||r.status===403)throw Error('auth')
 if(!r.ok)throw Error(r.status)
 const meta=await r.json()
 let text
 if(meta.encoding==='base64'&&meta.content)text=fromBase64(meta.content)
 else{
  const blob=await ghFetch('/git/blobs/'+meta.sha,{headers:{Accept:'application/vnd.github.raw+json'}})
  if(!blob.ok)throw Error(blob.status)
  text=await blob.text()
 }
 const result={sha:meta.sha,state:JSON.parse(text)}
 if(!ref)ghCache={sha:meta.sha,text}
 return result
}
async function ghWrite(state,sha,message){
 const text=stringify(state),body=stringify({message,content:toBase64(text),...(sha?{sha}:{})})
 if(body.length>ghLimit)throw Error('413')
 const r=await ghFetch('/contents/'+ghFile,{method:'PUT',headers:{'Content-Type':'application/json'},body})
 if(r.status===409||r.status===422){ghCache=null;return null}
 if(r.status===401||r.status===403)throw Error('auth')
 if(!r.ok)throw Error(r.status)
 const j=await r.json()
 ghSha=j.content.sha;ghCache={sha:ghSha,old:sha,text}
 return j
}
function commitText(data,what='Lernstand'){
 return what+' · '+(data?.cards?.length||0)+' Karten · '+new Date().toLocaleString('de-DE')
}
// Gleiche Schnittstelle wie der frühere Worker: GET liefert {rev,data}, POST schreibt mit Revisionsprüfung.
async function request(method,body){
 if(!ghConfig())throw Error('local')
 if(method==='GET'){
  const {sha,state}=await ghRead()
  ghSha=sha
  return {rev:Number.isInteger(state?.rev)?state.rev:0,data:state?.data??null}
 }
 const {rev,data,restoreRev}=JSON.parse(body)
 if(restoreRev){
  const old=await ghRead(restoreRev)
  if(!old.state?.data)throw Error(404)
  const copy=old.state.data;copy.epoch=crypto.randomUUID()
  const done=await ghWrite({rev:rev+1,data:copy},ghSha,commitText(copy,'Wiederherstellung von '+String(restoreRev).slice(0,7)))
  return done?{rev:rev+1,data:copy}:null
 }
 if(!Array.isArray(data?.cards)||!data.gone||!data.counts||!data.log)throw Error(400)
 const done=await ghWrite({rev:rev+1,data},ghSha,commitText(data))
 return done?{rev:rev+1}:null
}
async function listBackups(){
 const r=await ghFetch('/commits?path='+ghFile+'&per_page=40')
 if(!r.ok)throw Error(r.status)
 return (await r.json()).map(c=>({rev:c.sha,created:Date.parse(c.commit.committer?.date||c.commit.author?.date),n:Number(/(\d+) Karten/.exec(c.commit.message)?.[1])||0,label:c.commit.message.split(' · ')[0]}))
}
function syncPanel(){
 const c=ghConfig()
 return `<section class="panel" id="ghPanel"><h2>Abgleich zwischen Geräten</h2>
 ${c?`<p>Verbunden mit <b>${esc(c.owner)}/${esc(c.repo)}</b>. Der Lernstand wird dort als Datei ${ghFile} gespeichert. Jede Änderung ist eine Version in der Historie.</p>
 <button class="wide" onclick="ghDisconnect()">Abgleich auf diesem Gerät beenden</button>`:
 `<p>Ohne Abgleich bleibt dein Lernstand nur in diesem Browser. Für den Abgleich brauchst du ein privates GitHub-Repository und einen persönlichen Zugriffsschlüssel (Fine-grained token mit „Contents: Read and write“ nur für dieses Repository).</p>
 <label>GitHub-Konto<input id="ghOwner" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="z. B. Wahrkraft"></label>
 <label>Repository<input id="ghRepo" autocomplete="off" autocapitalize="off" spellcheck="false" value="manman-lai-daten"></label>
 <label>Schlüssel<input id="ghToken" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_…"></label>
 <button class="wide primary" onclick="ghConnect(this)">Verbinden</button>`}
 <p id="ghNote" role="status"></p></section>`
}
async function ghConnect(btn){
 const c={owner:$('ghOwner').value.trim(),repo:$('ghRepo').value.trim(),token:$('ghToken').value.trim()}
 if(!c.owner||!c.repo||!c.token)return $('ghNote').textContent='Bitte alle drei Felder ausfüllen.'
 btn.disabled=true;$('ghNote').textContent='Prüfe Zugriff …'
 try{
  const r=await ghFetch('',{},c)
  if(r.status===404||r.status===401)throw Error('Repository nicht gefunden oder Schlüssel ungültig.')
  if(!r.ok)throw Error('GitHub antwortet nicht ('+r.status+').')
  const info=await r.json()
  if(!info.private&&!confirm('Das Repository ist öffentlich. Jeder könnte deinen Lernstand lesen. Trotzdem verbinden?'))throw Error('Abgebrochen.')
  if(info.permissions&&!info.permissions.push)throw Error('Der Schlüssel darf nicht schreiben. Bitte „Contents: Read and write“ erlauben.')
  localStorage.setItem('manman-github',stringify(c))
  ghSha=null;ghTag='';ghCache=null;version=-1;dirty=true
  $('ghNote').textContent='Verbunden. Abgleich läuft …'
  await sync()
  prefSync()
 }catch(e){$('ghNote').textContent=e.message==='local'?'Bitte alle drei Felder ausfüllen.':e.message||'Verbindung fehlgeschlagen.'}
 finally{btn.disabled=false}
}
function ghDisconnect(){
 if(!confirm('Abgleich auf diesem Gerät beenden? Der Lernstand bleibt hier und im Repository erhalten.'))return
 try{localStorage.removeItem('manman-github')}catch{}
 ghSha=null;ghTag='';ghCache=null;version=-1
 statusText('Nur auf diesem Gerät');prefSync()
}
// Allgemeine Dateizugriffe im Daten-Repository (Audioaufträge und -pakete).
async function ghList(dir){
 const r=await ghFetch('/contents/'+dir)
 if(r.status===404)return []
 if(!r.ok)throw Error(r.status)
 return await r.json()
}
async function ghText(path,sha){
 const r=await ghFetch('/git/blobs/'+sha,{headers:{Accept:'application/vnd.github.raw+json'}})
 if(!r.ok)throw Error(r.status)
 return r.text()
}
async function ghPut(path,text,message){
 const r=await ghFetch('/contents/'+path,{method:'PUT',headers:{'Content-Type':'application/json'},body:stringify({message,content:toBase64(text)})})
 if(!r.ok)throw Error(r.status)
 return r.json()
}
