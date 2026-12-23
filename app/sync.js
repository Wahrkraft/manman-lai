function syncSize(data=db){
 const bytes=new TextEncoder().encode(JSON.stringify({rev:Math.max(0,version),data})).length
 const limit=18000000,percent=100*bytes/limit
 return {bytes,limit,percent,level:[100,95,85,70].find(x=>percent>=x)||0}
}
function storagePanel(compact=false){
 const {bytes,limit,percent,level}=syncSize()
 const last=Number(deviceOption('lastSync')),backup=Number(deviceOption('lastExport'))
 const date=n=>new Date(n).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})
 const warning=level===100?'Übertragungsgrenze erreicht. Sichere deinen Stand vor weiteren Änderungen.':level===95?'Fast voll. Sichere jetzt deinen Lernstand.':level===85?'Wenig Platz für weitere Lerndaten. Bitte vor dem nächsten Import sichern.':level?'Der Lernstand wächst. Plane eine JSON-Sicherung ein.':''
 if(compact)return level?`<section class="notice">${warning} <button onclick="vault()">Speicher prüfen</button></section>`:''
 return meter('Abgleich · Lernstand',Math.floor(percent)+' %',Math.min(limit,bytes),limit,level?'#a34c26':'#128775')+
 `<small>${bytes.toLocaleString('de-DE')} von 18.000.000 Byte · ohne MP3s</small>
 <p>${warning}</p><p>Letzter Abgleich auf diesem Gerät · <span id="syncDate">${last?date(last):'noch nicht erfasst'}</span></p>
 <small id="exportDate">${backup?'JSON-Export gestartet · '+date(backup):'Noch kein JSON-Export auf diesem Gerät erfasst.'}</small>
 ${!backup||Date.now()-backup>14*86400000?'<p>Speichere zur Sicherheit eine aktuelle JSON-Datei.</p>':''}`
}
function rememberDate(k,id,label){
 const now=Date.now()
 try{localStorage.setItem('manman-'+k,String(now))}catch{}
 if($(id))$(id).textContent=label+new Date(now).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})
}
const device=crypto.randomUUID(), stringify=JSON.stringify
let changing=0,busy=false,retry=false,scene='',version=-1,dirty=true,saveTimer=0,syncDelay=3000,syncMark=0
// Während einer Runde wird nur lokal gespeichert und höchstens alle fünf Minuten abgeglichen, sonst am Rundenende,
// beim Wechsel zur Übersicht und beim Verlassen der App. Am Rundenende bleiben 10 Sekunden, um die letzte Bewertung zurückzunehmen.
const roundGap=300000,undoGap=10000
const saveDelay=()=>run?Math.max(syncDelay,roundGap-(Date.now()-syncMark)):undoable()?undoGap:syncDelay
function autoSync(e){
 if(run||undoable())return
 sync()
 // Offene Texte erneut senden: sofort, wenn das Netz zurück ist, sonst höchstens einmal je Minute.
 if(textOpen()&&(e?.type==='online'||Date.now()-textTried>60000))textSync()
}
// Falsche Zeichen aus dem Wörterbuch in schon gespeicherten Sprechtexten (Pinyin auf der Karte, falsch, richtig).
const speechFixes=[['xiūxi','体息','休息'],['fūrén','副人','夫人'],['rào','儿傲','绕']]
function fixSpeech(cards){
 for(const c of cards)if(c.a)for(const [p,bad,good] of speechFixes)if(c.a.includes(bad)&&c.p.normalize().toLowerCase().includes(p))c.a=c.a.replaceAll(bad,good)
 return cards
}
function upgrade(b,legacy=false){
 b.gone??={}
 b.counts??={legacy:{...b.log}}
 for(let c of b.cards){if(!c.groups){c.original=true;c.groups=[]}c.t??=legacy?1:0;for(let s of c.s)if(s)s.t??=s.due-(s.days*86400000||600000)}
 fixSpeech(b.cards)
 return b
}
function merge(a,b){
 let gone={...a.gone},counts=structuredClone(a.counts),log={},cards=new Map()
 for(let [k,v] of Object.entries(b.gone))gone[k]=Math.max(v,gone[k]||0)
 for(let [id,days] of Object.entries(b.counts)){
  if(!/^(legacy|[0-9a-f-]{36})$/.test(id))continue
  counts[id]??={}
  for(let [d,n] of Object.entries(days))if(/^\d{4}-\d\d-\d\d$/.test(d))counts[id][d]=Math.max(n,counts[id][d]||0)
 }
 for(let days of Object.values(counts))for(let [d,n] of Object.entries(days))log[d]=(log[d]||0)+n
 for(let c of [...a.cards,...b.cards]){
  let k=pair(c),old=cards.get(k)
  if(gone[k]&&gone[k]>=c.t)continue
  if(!old){cards.set(k,structuredClone(c));continue}
  mergeFlags(old,c);if(c.t>old.t){old.p=c.p;old.d=c.d;old.t=c.t}
  if(c.a&&(!old.a||c.t>=old.t))old.a=c.a
  c.s.forEach((s,j)=>{if(s&&(!old.s[j]||s.t>old.s[j].t))old.s[j]=s})
 }
 return {epoch:a.epoch||b.epoch,cards:fixSpeech([...cards.values()]),log,gone,counts,lessons:combineLessons(a,b),profiles:mergeProfiles(a,b),...mergeStats(a,b),...mergeApart(a,b)}
}
function persist(){try{localStorage.setItem(key,stringify(db));local=true}catch{local=false}}
function save(){changing++;dirty=true;persist();clearTimeout(saveTimer);saveTimer=setTimeout(sync,saveDelay())}
let syncText=''
function statusText(t){
 syncText=t
 if(/^Synchronisiert/.test(t)&&textOpen())t='Textabgleich ausstehend · Lernstand synchronisiert'
 const k=/^Synchronisiert/.test(t)?'ok':/fehl|ungültig|Zu viele/.test(t)?'err':/^Nur auf/.test(t)?'local':'busy'
 const short={ok:t.split('· ')[1]||'Synchron',err:'Prüfen',local:'Nur lokal',busy:/^Text/.test(t)?'Texte offen':'Abgleich …'}[k]
 const el=$('sync');el.title=t;el.className='state-'+k;el.innerHTML='<i aria-hidden="true"></i><span>'+esc(short)+'</span><span class="srOnly"> · '+esc(t)+'</span>'
}
async function sync(){
 clearTimeout(saveTimer)
 if(!ghConfig()){statusText(local?'Nur auf diesem Gerät · Abgleich einrichten':'Speichern fehlgeschlagen · bitte Daten sichern');return}
 if(busy){retry=true;return}
 busy=true;syncMark=Date.now()
 if(dirty)statusText('Wird synchronisiert …')
 try{
 let remote=await request('GET')
 if(!remote||!Number.isInteger(remote.rev))throw Error()
 if(remote.data?.epoch&&remote.data.epoch!==db.epoch)return swapVersion(remote.data,remote.rev)
 if(!dirty&&version===remote.rev)return
 let mark=changing,combined=remote.data?merge(remote.data,db):structuredClone(db)
 if(!remote.data||stringify(combined)!==stringify(remote.data)){
 forgetRating()
 let result=await request('POST',stringify({rev:remote.rev,data:combined}))
 if(!result){retry=true;return}
 remote.rev=result.rev
 }
 // In einer Runde hat save() den nächsten Abgleich schon eingeplant.
 if(mark!==changing){retry=!run;return}
 dirty=false
 if(stringify(combined)!==stringify(db)){
 if(!['home','library','stats','tutor'].includes(scene)){version=-1;statusText('Gesendet · Änderungen beim Wechsel zur Übersicht');return}
 db=combined;persist()
 if(scene==='home')redrawToday();else if(scene==='stats')stats();else if(scene==='tutor')openTutor();else{let q=$('query').value;$('filterBox').innerHTML=filters(libGroup,libTag,false);search(q);$('summary').textContent=db.cards.length+' Einträge · '+db.cards.filter(c=>c.a).length+' mit Audiodaten'}
 }
 version=remote.rev
 rememberDate('lastSync','syncDate','')
 statusText('Synchronisiert · '+new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}))
 }catch(e){version=-1;statusText(e.message==='auth'?'GitHub-Schlüssel ungültig · Einstellungen prüfen':e.message==='413'?'Zu viele Daten · bitte Sicherung erstellen':local?'Abgleich ausstehend · lokal gespeichert':'Speichern fehlgeschlagen · bitte Daten sichern')}
 finally{busy=false;if(retry){retry=false;setTimeout(sync,250)}}
}
function init(){
 let prior
 try{prior=JSON.parse(localStorage.getItem(key))}catch{local=false}
 db=upgrade(prior||db,!!prior)
 persist();home();sync();loadPersonal();offlineSetup()
 setInterval(()=>{if(!document.hidden)autoSync()},15000)
 addEventListener('online',autoSync);addEventListener('focus',autoSync)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)autoSync();else if(dirty)sync()})
 addEventListener('pagehide',()=>{if(dirty)sync()})
}
// Offline-Start (sw.js): nur in sicherer Umgebung (https oder localhost), Fehler stören die App nicht.
function offlineSetup(){
 try{if(typeof navigator!=='undefined'&&navigator.serviceWorker&&globalThis.isSecureContext)navigator.serviceWorker.register('sw.js').catch(()=>{})}catch{}
}
