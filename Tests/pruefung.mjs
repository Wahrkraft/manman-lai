import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
// Nachbildung von GitHub Pages (statische Dateien) und der GitHub-Contents-API (je Nutzer ein privates Repository).
const repos=new Map()
const json=(obj,status=200,h={})=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json',...h}})
async function fetch(url,o={}){
 url=String(url)
 if(!url.startsWith('https://api.github.com/')){
  const file='dist/'+url.replace(/^\.?\//,'')
  return fs.existsSync(file)?new Response(fs.readFileSync(file),{headers:{'Content-Type':file.endsWith('.mp3')?'audio/mpeg':'text/plain'}}):new Response(null,{status:404})
 }
 const u=new URL(url),[, ,owner,name,...rest]=u.pathname.split('/'),auth=new Headers(o.headers).get('Authorization')
 if(auth!=='Bearer token-'+name)return json({message:'Bad credentials'},401)
 const repo=repos.get(name)||(repos.set(name,{file:null,commits:[],blobs:new Map()}),repos.get(name))
 const path=rest.join('/')
 if(path==='')return json({private:true,permissions:{push:true}})
 repo.requests??=[];repo.requests.push((o.method||'GET')+' '+path)
 if(path==='contents'){
  const etag='"list'+repo.file+'"'
  if(new Headers(o.headers).get('If-None-Match')===etag)return new Response(null,{status:304})
  return repo.file?json([{name:'README.md',sha:'r'},{name:'lernstand.json',sha:repo.file}],200,{ETag:etag}):json({},404)
 }
 if(path==='contents/lernstand.json'){
  const ref=u.searchParams.get('ref')
  if((o.method||'GET')==='GET'){
   const sha=ref?repo.commits.find(c=>c.sha===ref)?.blob:repo.file
   if(!sha)return json({},404)
   const etag='"'+sha+'"'
   if(!ref&&new Headers(o.headers).get('If-None-Match')===etag)return new Response(null,{status:304})
   return json({sha,encoding:'base64',content:Buffer.from(repo.blobs.get(sha)).toString('base64')},200,{ETag:etag})
  }
  const body=JSON.parse(o.body)
  if((body.sha||null)!==repo.file)return json({message:'conflict'},409)
  const text=Buffer.from(body.content,'base64').toString('utf8'),sha=crypto.createHash('sha1').update(text).digest('hex')+repo.commits.length
  repo.blobs.set(sha,text);repo.file=sha
  const commit={sha:crypto.randomUUID().replaceAll('-',''),blob:sha,message:body.message,date:new Date().toISOString()}
  repo.commits.unshift(commit)
  return json({content:{sha},commit:{sha:commit.sha}})
 }
 if(path.startsWith('git/blobs/'))return new Response(repo.blobs.get(path.slice(10))??null,{status:repo.blobs.has(path.slice(10))?200:404})
 if(path.startsWith('contents/')){
  repo.paths??=new Map()
  const p=path.slice(9)
  const given=o.body?JSON.parse(o.body).sha:undefined,current=repo.paths.get(p)
  if(o.method&&repo.fail?.(o.method,p))return json({},503)
  if(o.method&&given!==current)return json({message:'conflict'},given?409:422)
  if(o.method==='DELETE'){repo.paths.delete(p);return json({commit:{}})}
  if(o.method==='PUT'){const text=Buffer.from(JSON.parse(o.body).content,'base64').toString('utf8'),sha='b'+repo.blobs.size;repo.blobs.set(sha,text);repo.paths.set(p,sha);return json({content:{sha}},201)}
  const list=[...repo.paths].filter(([k])=>k.startsWith(p+'/')).map(([k,sha])=>({name:k.split('/').at(-1),path:k,sha}))
  return list.length?json(list):json({},404)
 }
 if(path.startsWith('commits'))return json(repo.commits.map(c=>({sha:c.sha,commit:{message:c.message,committer:{date:c.date}}})))
 return json({},404)
}
const remote=name=>{const r=repos.get(name);return r?.file?JSON.parse(r.blobs.get(r.file)):{rev:0,data:null}}
const code=fs.readFileSync('dist/index.html','utf8').split('<script>')[1].split('</script>')[0]
// Lange Wartezeiten (Abgleich in der Runde) halten den Testlauf nicht offen.
const later=(f,ms,...x)=>{const t=setTimeout(f,ms,...x);if(ms>5000)t.unref();return t}
function sim(id='A'){
 const nodes={},context=vm.createContext({btoa,atob,Uint8Array,TextDecoder,TextEncoder,fetch,AbortSignal,crypto,structuredClone,document:{addEventListener(){},getElementById:id=>nodes[id]??={value:'',style:{},select(){}}},window:{},setInterval(){},setTimeout:later,clearTimeout,confirm:()=>true,addEventListener(){},scrollTo(){},localStorage:{store:new Map(id?[['manman-github',JSON.stringify({owner:'jochen',repo:'daten-'+id,token:'token-daten-'+id})]]:[]),getItem(k){return this.store.get(k)??null},setItem(k,v){this.store.set(k,String(v))}}})
 vm.runInContext(code,context)
 vm.runInContext('syncDelay=0',context)
 return s=>vm.runInContext(s,context)
}
const wait=()=>new Promise(r=>setTimeout(r,700))
let a=sim(),b=sim();await wait()
for(const client of [a,b])client('const originalRandom=Math.random;Math.random=()=>0.5')
a('start(0);rate(2);home()');b('start(2);rate(3);home()');await wait()
for(const client of [a,b])client('Math.random=originalRandom')
await a('sync()');await b('sync()')
assert.equal(a('db.log[today()]'),2)
assert.equal(b('db.cards[0].s.filter(Boolean).length'),2)
a('removeCard(1)');await wait();await b('sync()');assert.equal(b('db.cards.length'),11)
assert.equal(remote('daten-B').rev,0)
assert.equal((await fetch('https://api.github.com/repos/jochen/daten-A/contents/lernstand.json',{headers:{Authorization:'Bearer falsch'}})).status,401)
assert.equal(remote('daten-A').data.cards.length,11)
console.log('OK',a('$("sync").textContent'))
let x=sim()
await wait()
x(`
let sounds=[],timer,undo=setTimeout,steps=[]
globalThis.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}
globalThis.setTimeout=(f,t)=>{timer=f;steps.push(t)}
globalThis.clearTimeout=()=>timer=null
synth={getVoices:()=>[{lang:'de-DE'},{lang:'zh-CN'}],cancel(){},speak(u){sounds.push(u)}}
audioSettings()
for(let k in prefs)$(k).value=prefs[k]
$('limit').value='5';$('echo').checked=true
beginAudio()
`)
assert.equal(x('sounds[0].lang'),'de-DE')
assert.equal(x('steps.at(-1)>=18000'),true)
x('sounds[0].onend()')
assert.equal(x('steps.at(-1)'),1000)
x('for(let j=0;j<5;j++)timer()')
assert.equal(x('sounds[1].lang'),'zh-CN')
x('pauseAudio();sounds[1].onend()')
assert.equal(x('timer'),null)
x('toggleAudio();sounds.at(-1).onend();for(let j=0;j<5;j++)timer();sounds.at(-1).onend();timer()')
assert.equal(x('sounds.at(-1).lang'),'zh-CN')
x('sounds.at(-1).onend();for(let j=0;j<4;j++)timer()')
assert.equal(x('player.index'),1)
assert.equal(x('player.rated'),0)
assert.equal(x('sounds.at(-1).lang'),'zh-CN')
x('sounds.at(-1).onend();for(let j=0;j<5;j++)timer()')
assert.equal(x('sounds.at(-1).lang'),'de-DE')
x('advanceAudio(2)')
assert.equal(x('player.rated'),1)
x('playCard();advanceAudio();advanceAudio();advanceAudio()')
assert.equal(x('player'),null)
assert.equal(x('sounds.at(-1).text'),'Die Runde ist beendet.')
x('setTimeout=undo')
console.log('Audio OK')

x("setTimeout=(f,t)=>timer=f;synth.getVoices=()=>[];audioSettings();testMandarin()")
assert.equal(x("sounds.at(-1).lang"),"zh-CN")
assert.equal(x("sounds.at(-1).voice"),undefined)
x("$('direction').value='zh';beginAudio()")
assert.equal(x("sounds.at(-1).lang"),"zh-CN")
x("sounds.at(-1).onend();for(let j=0;j<5;j++)timer()")
assert.equal(x("sounds.at(-1).lang"),"de-DE")
x("home();synth.getVoices=()=>[{lang:'zh-HK',name:'Cantonese'},{lang:'zh_Hans_CN',name:'Mandarin'}];speak(0)")
assert.equal(x("sounds.at(-1).voice.name"),'Mandarin')
x("synth.getVoices=()=>{throw Error()};start(1)")
assert.equal(x("sounds.at(-1).lang"),'zh-CN')
console.log('Fallback OK')
x("audioSettings();$('direction').value='mix';beginAudio()")
assert.equal(x("$('repeatZh').disabled"),true)
x("let last=sounds.at(-1);playCard('answer');last.onend()")
assert.equal(x('sounds.at(-1).lang'),'zh-CN')
assert.equal(x("$('showNow').disabled"),true)
x("playCard('repeat');sounds.at(-1).onend()")
assert.equal(x('sounds.at(-1).lang'),'zh-CN')
assert.equal(x("$('evaluation').hidden"),false)
x("advanceAudio();sounds.at(-1).onend();let stale=timer;playCard('repeat');stale()")
assert.equal(x('sounds.at(-1).lang'),'zh-CN')
assert.equal(x("$('solution').textContent"),'')
x("sounds.at(-1).onend();timer();playCard('answer')")
assert.equal(x('sounds.at(-1).lang'),'de-DE')
x("playCard('repeat');sounds.at(-1).onend()")
assert.equal(x('sounds.at(-1).lang'),'zh-CN')
assert.equal(x('player.index'),1)
assert.equal(x('player.rated'),0)
console.log('Controls OK')
let z=sim();await wait()
z(`stats();editGoal();$('kind').value='both';$('countGoal').value='2';$('timeGoal').value='1';setGoal()
globalThis.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}
let sounds=[]
synth={getVoices:()=>[],cancel(){},speak(u){sounds.push(u)}}
audioSettings()
for(let k in prefs)$(k).value=prefs[k]
$('limit').value='5';$('echo').checked=false;beginAudio()
let before=metrics().total,prior=metrics().passive
clockStart=Date.now()-62000
playCard('answer');sounds.at(-1).onend()
`)
assert.equal(z('metrics().total-before'),1)
assert.equal(z('metrics().passive-prior'),1)
assert.equal(z('metrics().now.time>=60000'),true)
z("playCard('repeat');sounds.at(-1).onend();advanceAudio(1)")
assert.equal(z('metrics().total-before'),1)
assert.equal(z('metrics().passive-prior'),0)
z("playCard('answer');sounds.at(-1).onend();advanceAudio();advanceAudio();advanceAudio();advanceAudio()")
assert.equal(z('metrics().total-before'),2)
assert.equal(z('metrics().passive-prior'),1)
assert.equal(z('metrics().hit'),true)
assert.equal(z("$('app').innerHTML.includes('Lernzeit')"),true)
z('stats();practiceHard();rate(2);home();stats()')
assert.equal(z("$('app').innerHTML.includes('Meilensteine')"),true)
await wait();await a('sync()')
assert.equal(a('metrics().total'),z('metrics().total'))
assert.equal(a('targets().type'),'both')
assert.equal(a('metrics().passive'),z('metrics().passive'))
console.log('Stats OK')

let y=sim();await wait()
y("db.sessions={};db.log={};for(let n=1;n<7;n++)db.log[dayAt(-n)]=1;db.goal={type:'cards',cards:1,minutes:1,t:1};start(0);rate(2);home()")
assert.equal(y('metrics().streak'),7)
assert.equal(y("$('app').innerHTML.includes('Drangeblieben')"),true)
assert.equal(y("$('app').innerHTML.includes('Tagesziel erreicht!')"),true)
console.log('Series + awards OK')
await z('copyHard({})')
let text=z("$('hardText').value")
assert.equal((text.match(/\*\*[1-6]\./g)||[]).length,6)
assert(text.includes('50 Prozent'))
assert(text.endsWith('Verzichte auf eine Erklärung dieser Unterrichtsregeln.'))
assert(!/[\u3400-\u9fff]/.test(text))
assert(z("metrics().problems.length>0"))
assert(z("metrics().problems.slice(0,10).every(p=>$('hardText').value.includes(db.cards[p.i].p+' – '+db.cards[p.i].d))"))
await z("globalThis.navigator={clipboard:{writeText:async t=>globalThis.copied=t}};copyHard({})")
assert.equal(z('copied'),text)
console.log('Lesson OK')
const voicesTest=sim()
voicesTest(`
globalThis.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}
globalThis.pool=[{lang:'zh-CN',name:'Lin',voiceURI:'one',localService:true},
 {lang:'zh-TW',name:'T & T',voiceURI:'two',localService:false},
 {lang:'zh-HK',name:'Cantonese'},{lang:'de-DE',name:'Deutsch'}]
synth={getVoices:()=>pool,cancel(){},speak(u){globalThis.played=u;u.onend?.()}}
preferences()
`)
assert.match(voicesTest("$('pickVoice').innerHTML"),/Lin · Festlandchina · Lokal/)
assert.match(voicesTest("$('pickVoice').innerHTML"),/T &amp; T · Taiwan · Online/)
assert.equal(voicesTest("mandarinVoices().length"),2)
assert.equal(voicesTest("chooseVoice('two');testMandarin(true);played.voice.voiceURI"),'two')
assert.equal(voicesTest("preferences();speak(0);played.voice.voiceURI"),'two')
assert.equal(voicesTest("synth.getVoices=()=>pool.slice(0,1);refreshVoices();mandarin().voiceURI"),'one')
assert.match(voicesTest("$('voiceInfo').textContent"),/fehlt/)
assert.equal(voicesTest("synth.getVoices=()=>pool;refreshVoices();mandarin().voiceURI"),'two')
assert.equal(voicesTest("chooseVoice('');mandarin().voiceURI"),'one')
assert.equal(voicesTest("synth.getVoices=()=>[];refreshVoices();testMandarin(true);played.lang"),'zh-CN')
console.log('Mandarin-Stimmen OK')

// Isolierte Beispieldaten, keine Verbindung zum simulierten Kontostand.
const plan=sim()
await wait()
plan(`
sync=()=>{}; db=upgrade({cards:seed(),log:{}});scope=tag=''
globalThis.SpeechSynthesisUtterance=class{}
synth={getVoices:()=>[],cancel(){},speak(){}}
const future={days:21,t:Date.now()-86400000,due:Date.now()+20*86400000,r:2}
const past={...future,due:Date.now()-10000}
const ids=items=>items.map(q=>q.i).join(',')
const learned=c=>c.s=[{...future},{...future},{...future}]
const importList=(cards,group=false)=>{repair=false;batch=cards;$('makeLesson').checked=group;$('lessonTitle').value='Test';add()}
const cs=db.cards
cs[0].s[0]={...past};cs[1].s[1]={...past,due:past.due+1}
cs[2].s[2]={...past,due:past.due+2}
cs[3].addedAt=15;cs[4].addedAt=20
cs[5].addedAt=99;cs[5].pause={on:true,t:42}
cs[6].addedAt=98;cs[6].known={on:true,t:42}
cs[7].hard={on:true,t:2}
learned(cs[8]);const initialState=JSON.stringify(cs[8].s)
importList([cs[8]],true)
`)
assert.equal(plan('cs.length'),12)
assert(plan('JSON.stringify(cs[8].s)===initialState'))
assert.equal(plan('ids(mixed().slice(0,6))'),'0,1,2,8,4,3')
assert.equal(plan('ids(dailyPlan().tasks.slice(0,6))'),'0,1,2,8,4,3')
assert.equal(plan('ids(variedRound([0,1],5,true))'),'0,1,8,2,4') // andere Richtung eines gelernten Worts (2) vor nie gezeigten Karten
// Andere Richtungen gelernter Wörter (0, 1, 2 außer der fälligen) kommen vor den nie gezeigten Karten 4 und 3.
for(const mode of [0,1,2]){
 const order=plan('ids(list('+mode+').slice(0,6))').split(',')
 assert.deepEqual(order.slice(0,2),[String(mode),'8'])
 assert.deepEqual(order.slice(2,4).sort(),['0','1','2'].filter(x=>x!==String(mode)))
 assert.deepEqual(order.slice(4,6),['4','3'])
}
plan("const pendingCopy=structuredClone(db);recordRating({i:8,m:0},2)")
assert(plan("!revisit(cs[8])&&cs[8].s[0].f[2]===2&&!list(0).some(q=>q.i===8)"))
assert(plan("!revisit(merge(pendingCopy,db).cards[8])&&!revisit(merge(db,pendingCopy).cards[8])"))
plan("batch=[cs[8]];pending=[];renderPending(0,false)")
assert(!plan("/id=\"confirmList\"[^>]*disabled/.test($('preview').innerHTML)"))
plan("importList([cs[8]]);const fresh=JSON.parse(JSON.stringify(db))")
assert(plan("revisit(merge(fresh,pendingCopy).cards[8])&&freq(cs[8])===1"))
plan("startRun(true);heard({i:8,m:1})")
assert(plan("!revisit(cs[8])&&cs[8].s[1].due===future.due"))
plan("repair=true;batch=[cs[8]];add()")
assert(!plan("revisit(cs[8])"))
plan("learned(cs[9]);cs[9].s[1].t+=100;joinCards(8,9)")
assert(plan("cs.length===11&&revisit(cs[8])&&cs[8].s[1].t===future.t+100"))
plan("finishRevisit(cs[8]);importList([cs[3],cs[7]]);scope=cs[8].groups[0]")
assert(plan("list(0).length===0"))
plan("scope='';const keepRandom=Math.random;let coin=0;Math.random=()=>++coin/20")
// Andere Richtungen gelernter Wörter (1, 2) vor dem neuesten Import (3, 7), darin gemischt, dann ältere neue Karten.
assert.equal(plan("ids(list(0).slice(0,6))").replace(/^0,(1,2|2,1),/,'0,x,'),'0,x,3,7,4')
assert.equal(plan("coin=0;Math.random=()=>1- ++coin/20;ids(list(0).slice(0,6))").replace(/^0,(1,2|2,1),/,'0,x,'),'0,x,7,3,4')
plan(`
Math.random=keepRandom
db=upgrade({cards:Array.from({length:31},(_,i)=>make(['Nǐ hǎo','Beispiel '+i,'你好'])),log:{}})
db.cards.slice(0,30).forEach(c=>c.s[0]={...past})
db.cards[30].addedAt=Date.now()
db.goal={cards:50,type:'cards'}
`)
for(let round=0;round<3;round++){
 assert(plan('dailyPlan().tasks.every(q=>q.kind===0)&&mixed().every(q=>q.m===0&&q.i<30)'))
 plan('for(let q of list(0).slice(0,10))recordRating(q,2)')
}
// Danach erst die übrigen Richtungen der gelernten Karten, die nie gezeigte Karte 30 ganz am Ende.
assert(plan('dailyPlan().tasks.every(q=>q.kind===4&&q.i<30)&&mixed()[0].i<30'))
assert(plan('orderedCards([0,1,2]).at(-1).i===30&&orderedCards([0,1,2]).at(-1).kind===3'))
console.log('Reihenfolge, Import, Dubletten, Abgleich und 30 Wiederholungen OK')

plan(`
db=upgrade({cards:seed(),log:{}})
let legacy=newGroup('Alt',true);db.lessons[legacy].date=20
attach(db.cards[1],legacy);attach(db.cards[2],legacy)
db.cards[0].original=false;db.cards[0].t=10
db.cards[3].addedAt=30
`)
assert(plan('list(0).slice(0,4).map(q=>introducedAt(db.cards[q.i])).join()=== "30,20,20,10"'))
plan(`
const multi=db.cards[4];learned(multi);prioritize(multi,100)
multi.s[0]={...past};multi.s[2]={...past}
`)
assert.equal(plan('ids(mixed().slice(0,3))'),'4,4,3')
assert.equal(plan('ids(dailyPlan().tasks.slice(0,3))'),'4,4,3')
plan("recordRating({i:4,m:0},2);recordRating({i:4,m:2},2)")
assert(plan('!revisit(multi)&&!mixed().some(q=>q.i===4)'))
plan("prioritize(multi,101);studio={ids:[multi],kind:'shadow',done:0,i:0};completeStudio()")
assert(plan("!revisit(multi)"))
console.log('Altbestand, mehrere fällige Richtungen und Shadowing OK')

plan("db=upgrade({cards:seed(),log:{}});db.cards[0].s[0]={...future};db.cards[0].addedAt=100")
assert.equal(plan("variedRound([0,1],5,true).map(q=>q.m).join()"),'0,1,0,1,0')
plan("db.cards[0].s[1]={...past}")
assert.equal(plan("variedRound([0,1],5,true).map(q=>q.m).join()"),'1,0,1,0,1')
console.log('Audio-Richtung und Fälligkeit OK')

// Aufnahmen liegen als statische Dateien neben der Seite.
assert.equal((await fetch('voice/1/E0.mp3')).status,404)
assert.equal(voicesTest('recordingIndex.size'),88)
assert(voicesTest('seed().every(c=>recordingIndex.has(c.a))'))
for(const id of 'ABCD')for(let i=0;i<88;i++){
 const response=await fetch('voice/1/'+id+i+'.mp3')
 assert.equal(response.status,200)
 assert((await response.arrayBuffer()).byteLength>3000)
}
voicesTest(`
globalThis.Audio=class{play(){return Promise.resolve()}pause(){}removeAttribute(){}load(){}}
synth.getVoices=()=>pool
chooseVoice('ai:A');setTempo('0.75');testMandarin(true)
`)
assert.equal(voicesTest('clip.src'),'voice/1/A77.mp3')
assert(voicesTest('clip.preservesPitch&&clip.playbackRate===0.75'))
assert(voicesTest("const oldEnd=clip.onended;chooseVoice('ai:mix');speak(0);oldEnd();!!playing"))
assert.equal(voicesTest("let mix=[];for(let i=0;i<4;i++){mix.push(clip.src);speak(0)}mix.join()"),'ABCD'.split('').map(v=>'voice/1/'+v+'0.mp3').join())
assert.equal(voicesTest("clip.onerror();played.voice.voiceURI"),'one')
assert.equal(voicesTest("db.cards[0].a='动态';speak(0);played.text"),'动态')
assert(voicesTest("synth.getVoices=()=>pool.slice(1);played=null;speak(0);!played"))
assert.equal(voicesTest("saveOption('allowRemote','yes');speak(0);played.voice.voiceURI"),'two')
assert.equal(voicesTest("pool.push({name:'Anna',lang:'de-DE',voiceURI:'anna'});selectGerman('anna');tryGerman();played.voice.voiceURI"),'anna')
console.log('Kokoro A–D, 352 MP3s, Zugriff, Tempo, Wechsel und Ersatzstimmen OK')


plan(`
studio=null;run=null;db=upgrade({cards:seed(),log:{}})
db.cards.slice(0,5).forEach((c,i)=>c.s=[0,1,2].map(m=>({...past,due:past.due+3*i+m})))
`)
assert(plan("mixed().every((q,j,a)=>!a.slice(Math.max(0,j-3),j).some(x=>x.i===q.i))"))
assert(plan("dailyPlan().tasks.every(q=>q.kind===0)"))
plan("db.cards.forEach(learned);let priorJSON=JSON.stringify(db);start(0)")
assert(plan("!queue.length&&$('app').innerHTML.includes('Ohne Bewertung')"))
assert(plan("extraRound(0,false);while(queue.length)next();priorJSON===JSON.stringify(db)"))
assert(plan("extraRound(0,true);rate(2);home();db.log[today()]===1"))
for(const n of [70,85,95,100])assert.equal(plan("syncSize({test:'x'.repeat("+n+"*180000)}).level"),n)
assert(voicesTest("saveOption('allowRemote','');!audioFilter()(db.cards[0])&&audioFilter()(db.cards[1])"))
console.log('Abstände, freiwillige Runden, Audiofilter und Speichergrenzen OK')


assert(plan("recordingFor('我想喝茶')===recordingFor('我想喝茶。')"))
assert(plan("recordingFor('我想喝茶？')===undefined"))
plan("db.cards.push(make(['Shū','Buch','书']));personalKeys.add(audioKey('A','书','shū'))")
assert.equal(plan("requestLines('ABCD').find(x=>x.a==='书').voices"),'BCD')
assert(plan("recorded('书','ai:A','shū')&&!recorded('书','ai:B','shū')&&recorded('书','ai:mix','shū')"))
assert(plan("!recorded('书','ai:A','shù')&&recorded('书','ai:A','SHŪ。')"))
assert(plan("recordingFor('十','shí')===86&&recordingFor('十','shì')===undefined"))
plan("db.cards.push(make(['zhī','Zählwort','只']),make(['zhǐ','nur','只']));personalKeys.add('A只')")
assert.equal(plan("requestLines('AB').filter(x=>x.a==='只').length"),2)
plan("personalKeys.add(audioKey('A','只','zhǐ'))")
assert.equal(plan("requestLines('AB').find(x=>x.p==='zhǐ').voices"),'B')
assert.equal(plan("requestLines('AB').find(x=>x.p==='zhī').voices"),'AB')
assert(plan("!recorded('只','ai:A','zhī')&&recorded('只','ai:A','zhǐ')"))
assert(plan("importWarnings([make(['zhī','Zählwort','只'])])[0].includes('Lesart')"))
assert(plan("audioReading('SHŪ!')===audioReading('shū')&&audioReading('shù')!==audioReading('shū')"))
assert(plan("audioKey('A','强','qiǎng')!==audioKey('A','强','qiáng')"))
assert(plan("audioRows({type:'manman-audio-1',items:[['A','只','bad']]},{}).size===0"))
assert(plan("(()=>{const a=upgrade({cards:[{...make(['bì','schließen','闭']),t:10}],log:{}}),b=structuredClone(a);b.cards[0].a='比';b.cards[0].t=5;return merge(a,b).cards[0].a==='闭'&&merge(b,a).cards[0].a==='闭'})()"))
assert.throws(()=>plan("audioRows({type:'manman-audio-1',items:[['A','只','bad']]})"))
assert.throws(()=>plan("audioRows({type:'manman-audio-2',items:[['A','只','zhī','bad']]})"))
console.log('Persönliche Aufnahmen und Export OK')
plan("scope=tag='';db=upgrade({cards:[make(['Mǎi','kaufen','买']),make(['Mài','verkaufen','卖'])],log:{}});bucket().events.push([skillId(db.cards[1]),0,0]);priorJSON=JSON.stringify(db)")
assert(plan("tonePairs().length===1&&importWarnings(db.cards).every(x=>x.includes('Töne'))"))
assert(plan("weakStart();queue[0].i===1&&queue[0].weak"))
assert(plan("next();JSON.stringify(db)===priorJSON"))
console.log('Tonpaare, Importhinweise und freiwillige Fehlerrunde OK')

assert(plan("db.cards[0].s=[{due:1},null,{due:+new Date(2027,0,2)}];db.cards[1].pause={on:true};db.cards[1].s=[{due:1}];nextWeek(new Date(2027,0,1)).join()==='1,1,0,0,0,0,0'"))
console.log('Wochenvorschau mit Rückstand, Tageswechsel und Pause OK')

plan("db=upgrade({cards:seed(),log:{}});setExamples(0,[0,1,1,2,3,4])")
assert(plan("selectedExamples(0).join()==='1,2,3'"))
assert(plan("let exCopy=upgrade(JSON.parse(JSON.stringify(db)));db=exCopy;selectedExamples(0).join()==='1,2,3'"))
assert(plan("pickExample(0,2);selectedExamples(0).join()==='1,3'&&matchesFor(0).includes(2)"))
assert(plan("importList([db.cards[1],make(['Bái chá','Weißtee','白茶'])],true);let importedKey=lessons().find(([,l])=>l.imported)[0];db.lessons[importedKey].summary.known===1&&db.lessons[importedKey].summary.fresh===1"))
assert(plan("lessonStart(importedKey,1);draft.form===1&&draft.group===importedKey&&planText.includes('Bái chá')&&planText.includes('Rollenspiel')"))
assert(plan("recapText().includes('Unterricht beenden')&&!recapText().includes('Beginne jetzt')"))
console.log('Beispiele, Sicherungsdaten, Lektionsbilanz, Dialog und Nachbereitung OK')

plan("home();practice();trainingHub();toneStart(false);toneAnswer(toneRun.answer);toneQuestion()")
assert(plan("menuTrail.length===2&&menuTrail.at(-1).view===trainingHub"))
assert(plan("returnMenu();currentMenu.view===trainingHub&&menuTrail.at(-1).view===practice"))
assert(plan("returnMenu();currentMenu.view===practice&&!menuTrail.length"))
assert(plan("returnMenu();currentMenu.view===home&&!$('app').innerHTML.includes('menuBack')"))
assert(plan("preferences();vault();menuTrail.at(-1).view===preferences"))
assert(plan("topMenu();showLibrary();overview();selectTraining(importedKey);redrawToday();menuTrail.at(-1).view===overview"))
assert(plan("returnMenu();currentMenu.view===overview&&menuTrail.at(-1).view===library"))
console.log('Menüpfade, Wiederholungen, Auswahl und Hauptmenüwechsel OK')

plan(`home();scope=tag='';db=upgrade({cards:seed().slice(0,3),log:{}})
let held=db.cards[0],normal=db.cards[1],manual=db.cards[2]
held.s=[{...past},{...past},{...past}];held.tutor={on:true,t:1};manual.pause={on:true,t:2}
let oldSchedule=JSON.stringify(held.s),oldData=structuredClone(db)
queue=[{i:0,m:0},{i:1,m:2},{i:0,m:1},{i:0,m:2}]
miss=[queue[2]];mode=-1;total=4;seen=0;again=false;startRun();card()
confirm=()=>false;deferQuestion(0,'card')`)
assert(plan("queue.length===4&&!held.pause&&miss.length===1"))
assert(plan("confirm=()=>true;deferQuestion(0,'card');queue.length===1&&queue[0].i===1&&!miss.length&&!seen"))
assert(plan("flagged(held,'tutor')&&deferred(held)&&oldSchedule===JSON.stringify(held.s)&&!db.log[today()]"))
assert(plan("deferred(merge(oldData,db).cards[0])&&deferred(upgrade(JSON.parse(JSON.stringify(db))).cards[0])"))
assert(plan("home();list(0,true).every(q=>q.i===1)&&!weakTasks().some(q=>q.i===0)"))
assert(plan("held.pause.day=dayAt(-1);dailyPlan().tasks.every(q=>q.i===1)&&list(2).length===1"))
assert(plan("learned(normal);dailyPlan().tasks.length===1&&dailyPlan().tasks[0].kind===5&&list(2)[0].i===0"))
assert(plan("start(2);rate(2);!deferred(held)&&!active(manual)&&db.log[today()]===1"))
assert(plan("held.pause={on:true,t:Date.now(),day:today()};prioritize(held,Date.now());prioritize(manual,Date.now());active(held)&&revisit(held)&&!active(manual)"))
console.log('Zurückstellen, Abbruch, alle Richtungen, Wiederaufnahme und dauerhafte Pausen OK')

plan("home();db=upgrade({cards:seed().slice(0,1),log:{}});start(2);rate(0)")
assert(plan("again&&queue.length===1"))
assert(plan("deferQuestion(0,'card');!queue.length&&!miss.length&&db.log[today()]===1&&!list(2,true).length"))
assert(plan("toggleFlag(0,'pause');active(db.cards[0])&&list(2,true).length===1"))
console.log('Zurückstellen in der Nachrunde und manuelles Aufheben OK')

// GitHub-Abgleich: Versionen, Wiederherstellung, Konflikt und Betrieb ohne Abgleich.
{
 const g=sim('G');await wait()
 g('start(0);rate(2);home()');await wait();await g('sync()')
 g('start(1);rate(3);home()');await wait();await g('sync()')
 const rows=await g('listBackups()')
 assert(rows.length>=2&&rows.every(r=>r.n===12&&/Lernstand/.test(r.label)))
 const before=remote('daten-G').rev
 await g(`recover('${rows.at(-1).rev}')`);await wait()
 assert.equal(remote('daten-G').rev,before+1)
 assert.equal(g('version'),before+1)
 assert.notEqual(remote('daten-G').data.epoch,undefined)
 // Zweites Gerät übernimmt den wiederhergestellten Stand über die neue Epoche.
 const h=sim('G');await wait();await h('sync()')
 assert.equal(h('db.epoch'),remote('daten-G').data.epoch)
 // Ohne Konfiguration bleibt alles lokal.
 const l=sim('');await wait()
 l('start(0);rate(2);home()');await wait()
 assert.match(l('$("sync").title'),/Nur auf diesem Gerät/)
 assert.equal(l('JSON.parse(localStorage.getItem(key)).log[today()]'),1)
 console.log('GitHub-Abgleich, Versionen, Wiederherstellung und lokaler Betrieb OK')
}

// Audioauftrag an GitHub senden und Pakete wiederfinden.
{
 const k=sim('K');await wait()
 k("db.cards.push({p:'Wǒ xǐhuan hē chá.',d:'Ich trinke gern Tee.',a:'我喜欢喝茶。',s:[null,null,null],groups:[],t:1});preferences()")
 k("$('exportVoices').value='AB'")
 await k("sendRequest({})")
 const sent=[...repos.get('daten-K').paths].find(([p])=>p.startsWith('audio/auftraege/'))
 assert(sent)
 const job=JSON.parse(repos.get('daten-K').blobs.get(sent[1]))
 assert.equal(job.type,'manman-request-1');assert(job.items.some(x=>x.a==='我喜欢喝茶。'&&x.voices==='AB'))
 assert.equal((await k("ghList('audio/pakete')")).length,0)
 // Große Aufträge gehen in Teilen zu höchstens 800 Aufnahmen.
 assert.equal(k("requestParts([{voices:'ABCD'},{voices:'ABCD'},{voices:'AB'},{voices:'ABCD'}],8).map(p=>p.length).join()"),'2,2')
 assert.equal(k("requestParts([{voices:'ABCD'}],2).map(p=>p.length).join()"),'1')
 k("for(let i=0;i<450;i++)db.cards.push({p:'cè shì '+i,d:'Test '+i,a:'测试'+i,s:[null,null,null],groups:[],t:1});preferences()")
 k("$('exportVoices').value='ABCD'")
 await k("sendRequest({})")
 const parts=[...repos.get('daten-K').paths].filter(([p])=>/^audio\/auftraege\/Mandarin-\d+-Teil-\d\d\.json$/.test(p))
 assert.equal(parts.length,3)
 const sizes=parts.map(([,sha])=>JSON.parse(repos.get('daten-K').blobs.get(sha)).items.reduce((n,x)=>n+x.voices.length,0))
 assert(sizes.every(n=>n<=800));assert(sizes.reduce((a,b)=>a+b)>=1800)
 assert.match(k("$('packNote').textContent"),/in 3 Teilen/)
 console.log('Audioauftrag über GitHub OK')
}

// Eingabefelder für den Abgleich dürfen nicht als Kontrollkästchen (.choice input) gestaltet sein.
{
 const f=sim('');await wait()
 f('prefSync()')
 const html=f("$('app').innerHTML");assert(html.includes('GitHub-Konto'))
 assert(!/class="choice">(GitHub-Konto|Repository|Schlüssel)/.test(f("$('app').innerHTML")))
 console.log('Abgleich-Felder OK')
}

// App-Symbol und Manifest werden mit ausgeliefert.
{
 const html=fs.readFileSync('dist/index.html','utf8')
 for(const f of ['icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','icons/icon-32.png','icons/icon.svg','manifest.webmanifest']){assert(fs.existsSync('dist/'+f),f);}
 assert(html.includes('rel="apple-touch-icon" href="icons/icon-180.png"')&&html.includes('rel="manifest"'))
 assert.equal(JSON.parse(fs.readFileSync('dist/manifest.webmanifest','utf8')).icons.length,3)
 console.log('App-Symbol und Manifest OK')
}

// Erweitertes Wörterbuch: Einzelzeichen, Neutralton und Verdopplung werden zugeordnet.
{
 const w=sim('');await wait()
 const r=await w("loadModel().then(m=>['lǎohǔ|Tiger','yǎo|beißen','pìgu|Po','kànkan|mal sehen','Nǐ hē chá háishi kāfēi?|Trinkst du Tee oder Kaffee?'].map(x=>infer(...x.split('|'),m)).join(' '))")
 assert.equal(r,'老虎 咬 屁股 看看 你喝茶还是咖啡？')
 console.log('Erweitertes Wörterbuch OK')
}

// Ruhiges Layout: Vollbild-Übung, keine Zurück-Knöpfe auf Hauptseiten, kompakter Abgleich-Status.
{
 const v=sim('');await wait()
 v('topMenu();practice()')
 assert(!v("$('app').innerHTML").includes('menuBack'))
 v('start(0)')
 let html=v("$('app').innerHTML")
 assert(html.includes('runBar')&&html.includes('Lösung zeigen')&&html.includes('Zurückstellen')&&!html.includes('menuBack'))
 v('card(true)');html=v("$('app').innerHTML")
 assert(html.includes('class="row rate"')&&html.includes('Nochmal'))
 v("statusText('Synchronisiert · 21:40')")
 assert.equal(v("$('sync').className"),'state-ok');assert(v("$('sync').innerHTML").includes('21:40'))
 v("statusText('GitHub-Schlüssel ungültig · Einstellungen prüfen')");assert.equal(v("$('sync').className"),'state-err')
 console.log('Ruhiges Layout: Übung und Status OK')
}

// Wortschatz: Vorziehen von Wörtern und Lektionen, seitenweise Liste.
{
 const w=sim('');await wait()
 w('pullCard(11)')
 assert.equal(w('order(0)[0].i'),11);assert(w('revisit(db.cards[11])'))
 w('pullCard(11)');assert(!w('revisit(db.cards[11])'))
 w("db.lessons={};const k=newGroup('Testlektion',false);attach(db.cards[3],k);attach(db.cards[7],k);pullLesson(k)")
 assert.equal(w('order(0).slice(0,2).map(x=>x.i).sort((a,b)=>a-b).join()'),'3,7')
 w("for(let n=0;n<120;n++)db.cards.push(make(['Cèshì '+n+'.','Test '+n]));topMenu();showLibrary()")
 assert.equal(w("($('results').innerHTML.match(/class=\"vocab/g)||[]).length"),50)
 assert(w("$('results').innerHTML.includes('Weitere 50 von 82 anzeigen')"))
 w("shown.words=100;search(libQuery)");assert.equal(w("($('results').innerHTML.match(/class=\"vocab/g)||[]).length"),100)
 w('topMenu();overview()');assert(w("$('app').innerHTML.includes('lessonRow')&&!$('app').innerHTML.includes('menuBack')"))
 console.log('Wortschatz: Vorziehen und Seiten OK')
}

// Startseite und Übungsseite: Schwere nochmal, Stapel, gruppierte Übungen ohne Kartenauswahl.
{
 const s=sim('');await wait()
 assert.equal(s('hardTasks().length'),0)
 s('bucket().events.push([skillId(db.cards[2]),0,0]);bucket().events.push([skillId(db.cards[4]),2,1]);bucket().events.push([skillId(db.cards[5]),2,3])')
 assert.equal(s('hardTasks().map(x=>x.i).sort().join()'),'2,4')
 assert(s('hardTasks().every(x=>x.preview)'))
 s('scope="x";topMenu();home()');let html=s("$('app').innerHTML")
 assert(html.includes('Schwere nochmal')&&html.includes('Dein Stapel')&&html.includes('Unterricht planen')&&!html.includes('Kartenauswahl')&&!html.includes('Letzter Import'))
 assert.equal(s('scope'),'')
 s('hardStart()');assert(s("queue.length===2&&queue.every(q=>q.preview)&&$('app').innerHTML.includes('Ohne Bewertung')"))
 s('topMenu();practice()');html=s("$('app').innerHTML")
 assert(html.includes('Sprechtraining')&&html.includes('Schwachstellen')&&html.includes('Audiomodus')&&!html.includes('groupSelect'))
 console.log('Startseite und Übungsseite OK')
}

// Einstellungen mit Unterseiten und Fortschritt mit Umschalter.
{
 const e=sim('');await wait()
 e('topMenu();preferences()');let html=e("$('app').innerHTML")
 assert(html.includes('Stimmen und Tempo')&&html.includes('Abgleich zwischen Geräten')&&html.includes('Tagesziel')&&!html.includes('menuBack')&&!html.includes('GitHub-Konto'))
 e('prefSound()');assert(e("$('app').innerHTML.includes('Mandarin-Stimme')&&menuTrail.at(-1).view===preferences"))
 e('returnMenu()');assert(e('currentMenu.view===preferences'))
 e('topMenu();stats()');html=e("$('app').innerHTML")
 assert(html.includes('statTabs')&&html.includes('Dein Wortschatz')&&html.includes('data-view="year" hidden'))
 e("statSwitch('year');stats()");assert(e("$('app').innerHTML.includes('data-view=\"week\" hidden')"))
 console.log('Einstellungen und Fortschritt OK')
}

// Stapel: Tipp startet die 10 am längsten fälligen Wiederholungen mit Bewertung.
{
 const d=sim('');await wait()
 d("const old=Date.now()-5*86400000;db.cards.forEach((c,i)=>{if(i<4)c.s[0]={r:2,days:1,due:old+i*1000,t:old,f:[1,5,2,0,2,0]}});topMenu();home()")
 assert(d("$('app').innerHTML.includes('dueStart()')&&$('app').innerHTML.includes('Nächste 4 wiederholen')"))
 d('dueStart()')
 assert.equal(d('queue.map(q=>q.i+"-"+q.m).sort().join()'),'0-0,1-0,2-0,3-0')
 assert(d('queue.every(q=>!q.preview)&&!!run'))
 console.log('Stapel startet Wiederholungen OK')
}

// Texte: Textblock aus Claude einfügen, Teile zusammensetzen, auswählen, Lektion, Word, CSV und Abgleich.
{
 const part1={manman:'text',v:1,id:'test-cafe',titel:'Im Café',quelle:'Fiktives Testgespräch',teil:1,teile:2,
  zeilen:[['Lǐ Míng','Nǐ hǎo! Nǐ yào hē shénme?','Hallo! Was möchtest du trinken?','你好！你要喝什么？'],
   ['Person A?','Wǒ yào yì bēi kāfēi, xièxie.','Ich möchte eine Tasse Kaffee, danke.','我要一杯咖啡，谢谢。',{'yì bēi':'eine Tasse (hier: Kaffee)'}]],
  glossar:{'nǐ hǎo':['hallo','你好'],'hē':['trinken','喝'],'kāfēi':['Kaffee','咖啡'],'lǐ míng':['Li Ming','李明','Lǐ Míng'],'yì bēi':['ein Glas, eine Tasse','一杯']},
  auswahl:['kāfēi','#1','gibt es nicht'],anmerkung:'Fiktiver Dialog.',sprecher:{'Lǐ Míng':'m','Person A?':'w'}}
 const part2={...part1,teil:2,zeilen:[['Lǐ Míng','Hǎo de.','Gut.','好的。']],glossar:{'hǎo de':['gut, okay','好的']},auswahl:['hǎo de'],anmerkung:''}
 const x=sim('T');await wait()
 assert.equal(x("jsonBlocks('Hier: ```json\\n{\"a\":\"}{\"}\\n``` und {\"b\":1}').length"),2)
 assert.equal(x("glossKey(' Nǐ  HǍO! ')"),'nǐ hǎo')
 assert.throws(()=>x("checkPart({titel:'X',zeilen:[['','你好','Hallo','你好']]})"),/Schriftzeichen/)
 x('topMenu();texts()')
 assert(x("$('app').innerHTML.includes('Text einfügen')&&$('app').innerHTML.includes('aria-selected=\"true\" class=\"on\" onclick=\"topMenu();texts()\"')"))
 x(`textAdd(${JSON.stringify('Teil 2:\n```json\n'+JSON.stringify(part2)+'\n```')})`)
 assert(x("currentMenu.view===textView&&$('app').innerHTML.includes('Es fehlt noch Teil 1 von 2')"))
 x(`textAdd(${JSON.stringify(JSON.stringify(part1))})`)
 assert.equal(x("textLines(textStore()['test-cafe']).map(L=>L.p).join('|')"),'Nǐ hǎo! Nǐ yào hē shénme?|Wǒ yào yì bēi kāfēi, xièxie.|Hǎo de.')
 let html=x("$('app').innerHTML")
 assert(!/[\u3400-\u9fff]/.test(html),'Keine Hanzi sichtbar')
 assert(html.includes('<b>Person A</b> · <span')&&html.includes('<b>Person A?</b> · Ich möchte'))
 assert(html.includes('Fiktiver Dialog.')&&!html.includes('Es fehlt noch'))
 // Vorschläge aus beiden Teilen, unbekannte Schlüssel werden übergangen.
 assert.equal(x("textStore()['test-cafe'].liste.map(e=>e.p+'='+e.d+'='+e.a).join('|')"),'hǎo de=gut, okay=好的|kāfēi=Kaffee=咖啡|Nǐ hǎo! Nǐ yào hē shénme?=Hallo! Was möchtest du trinken?=你好！你要喝什么？')
 // Auswahl: Wort, Wendung mit Kontextbedeutung, Name in eigener Schreibweise, Satzanfang klein.
 assert.equal(x("JSON.stringify(textEntry(textStore()['test-cafe'],1,4,4))"),JSON.stringify({p:'kāfēi',d:'Kaffee',a:'咖啡',key:'kāfēi'}))
 assert.equal(x("textEntry(textStore()['test-cafe'],1,2,3).d"),'eine Tasse (hier: Kaffee)')
 assert.equal(x("textEntry(textStore()['test-cafe'],0,0,1).p+'|'+textEntry(textStore()['test-cafe'],0,0,1).a"),'nǐ hǎo|你好')
 assert.equal(x("textEntry(textStore()['test-cafe'],1,0,5).p"),'Wǒ yào yì bēi kāfēi, xièxie.')
 assert.equal(x("textEntry(textStore()['test-cafe'],0,4,4).d"),'trinken')
 assert.equal(x("textEntry(textStore()['test-cafe'],0,2,2).p"),'nǐ')
 assert.equal(x("textEntry(textStore()['test-cafe'],0,0,0).p+textEntry(textStore()['test-cafe'],0,0,1).d"),'nǐhallo')
 x("const t=textStore()['test-cafe'];addEntry(t,textEntry(t,0,4,4));addEntry(t,{p:'xièxie',d:'',a:''});textSave()")
 assert.equal(x("textRows(textStore()['test-cafe']).length"),4)
 // CSV mit BOM, Semikolon und Sprechtext.
 assert.equal(x("textCsvData(textStore()['test-cafe']).split('\\r\\n')[0]"),'\ufeffhǎo de;gut, okay;好的')
 // Word: zwei Spalten, nur Sprecher fett, Fragezeichen nur rechts.
 const xml=x("fflate.strFromU8(fflate.unzipSync(textDocx(textStore()['test-cafe']))['word/document.xml'])")
 assert.equal((xml.match(/<w:tr>/g)||[]).length,4);assert.equal((xml.match(/<w:tc>/g)||[]).length,8)
 assert.equal((xml.match(/<w:b\/>/g)||[]).length,6)
 assert(xml.includes('>Person A</w:t>')&&xml.includes('>Person A?</w:t>')&&xml.includes('Anmerkung: Fiktiver Dialog.')&&!/[\u3400-\u9fff]/.test(xml))
 // Übernahme: Importvorschau mit Sprechtext, ein Tipp legt die verknüpfte Lektion an.
 const before=x('db.cards.length')
 x("textToLesson('test-cafe')");await wait()
 assert(x("currentMenu.view===imports&&batch.length===4&&batch.every(c=>c.a)&&$('raw').value.split('\\n').length===4"))
 assert(x("!/[\\u3400-\\u9fff]/.test($('raw').value+$('preview').innerHTML)"))
 x("$('makeLesson').checked=true;$('lessonTitle').value='Im Café';add()")
 assert.equal(x('db.cards.length'),before+4)
 const lesson=x("lessons().find(([,l])=>l.name==='Im Café')[0]")
 assert.equal(x(`db.lessons['${lesson}'].text`),'test-cafe')
 assert.equal(x(`db.cards.filter(c=>inGroup(c,'${lesson}')).length`),4)
 assert.equal(x("textPending"),'')
 x(`topMenu();overview();lessonSheet('${lesson}')`);assert(x("$('sheet').innerHTML.includes(\"textView('test-cafe')\")"))
 // Ergänzen: Nur neue Wörter gehen in die vorhandene Lektion, ohne zweite Lektion und ohne erneute Priorisierung.
 x("{const k=db.cards.find(c=>c.p==='kāfēi');k.s=[2,0,0];k.revisitAt=0;k.finishedAt=0}")
 x("textView('test-cafe')")
 assert(x("$('txList').innerHTML.includes('in der Lektion')&&$('txList').innerHTML.includes('Neue Wörter zur Lektion hinzufügen')&&$('txList').innerHTML.includes('disabled>Neue Wörter')"))
 x("textToLesson('test-cafe')");assert.equal(x("$('msg').textContent"),'Alle ausgewählten Einträge sind schon in der Lektion.')
 x("{const t=textStore()['test-cafe'];addEntry(t,{p:'bēi',d:'Tasse, Becher',a:'杯'})};textSave();textView('test-cafe')")
 assert(!x("$('txList').innerHTML.includes('disabled>Neue Wörter')"))
 const lessonCount=x('lessons().length')
 x("textToLesson('test-cafe')");await wait()
 assert.equal(x('batch.length'),1)
 assert(x("$('preview').innerHTML.includes('Zur Lektion „Im Café“ hinzufügen')&&$('preview').innerHTML.includes('id=\"ownLesson\" hidden')"))
 x("$('joinLesson').checked=true;$('makeLesson').checked=true;add()")
 assert.equal(x('lessons().length'),lessonCount)
 assert.equal(x('db.cards.length'),before+5)
 assert.equal(x(`db.cards.filter(c=>inGroup(c,'${lesson}')).length`),5)
 assert.equal(x("freq(db.cards.find(c=>c.p==='kāfēi'))"),1)
 assert.equal(x("revisit(db.cards.find(c=>c.p==='kāfēi'))"),false)
 assert.equal(x(`db.lessons['${lesson}'].summary.fresh`),5)
 assert.equal(x("textPending"),'')
 // Abgewählt: eigene Lektion wie bisher.
 x("{const t=textStore()['test-cafe'];addEntry(t,{p:'xièxie',d:'danke',a:'谢谢'})};textSave();textToLesson('test-cafe')");await wait()
 x("$('joinLesson').checked=false;$('makeLesson').checked=true;$('lessonTitle').value='Café neu';add()")
 assert.equal(x('lessons().length'),lessonCount+1)
 x("$('joinLesson').checked=true")
 x("imports();$('raw').value='Nǐ hǎo | Hallo';preview()");await wait();x("$('makeLesson').checked=true;$('lessonTitle').value='Ohne Text';add()")
 assert.equal(x("db.lessons[lessons().find(([,l])=>l.name==='Ohne Text')[0]].text"),undefined)
 // KI-Stimmen: feste Stimme je Person (männlich B, weiblich A), Auftrag nur für fehlende Aufnahmen.
 assert.equal(x("textCodes(textStore()['test-cafe']).join('')"),'BAB')
 assert.equal(x("JSON.stringify(textAudioItems(textStore()['test-cafe']).map(x=>x.voices))"),'["B","A","B"]')
 x("{const row=textLines(textStore()['test-cafe'])[0];personalKeys.add(audioKey('B',row.h,row.p))}")
 assert.equal(x("textAudioItems(textStore()['test-cafe']).length"),2)
 assert(x("textAudioLines().includes('好的。')"))
 x("textView('test-cafe')");assert(x("$('app').innerHTML.includes('1 von 3 Zeilen mit KI-Aufnahme')&&$('app').innerHTML.includes('Lǐ Míng · Kokoro B')&&$('app').innerHTML.includes('KI-Stimmen anfordern')"))
 await x("textAudioSend('test-cafe',{})");assert(x("$('packNote').textContent.startsWith('2 Zeilen an GitHub gesendet')"))
 // Von der Karte zurück zum Satz im Text.
 assert.equal(x("JSON.stringify(textFind(db.cards.find(c=>c.p==='kāfēi')))"),'["test-cafe",1]')
 assert.equal(x("textFind(db.cards.find(c=>c.p==='Nǐ hǎo'))"),null)
 x("topMenu();showLibrary()");assert(x("$('results').innerHTML.includes('Im Text zeigen')"))
 x("textJump(db.cards.findIndex(c=>c.p==='kāfēi'))");assert(x("currentMenu.view===textView&&currentMenu.arg==='test-cafe'"))
 // Suche im Text: Pinyin ohne Tonzeichen und Leerzeichen, Deutsch ohne Groß-/Kleinschreibung.
 assert.equal(x("JSON.stringify(textRanges('Nǐ hǎo! Nǐ yào hē shénme?','nihao',true))"),'[[0,6]]')
 assert.equal(x("JSON.stringify(textRanges('Wǒ yào yì bēi kāfēi, xièxie.','Kafei',true))"),'[[14,19]]')
 assert.equal(x("JSON.stringify(textRanges('Ich möchte eine Tasse Kaffee, danke.','MOCHTE',false))"),'[[4,10]]')
 assert.equal(x("JSON.stringify(textHits(textStore()['test-cafe'],'yao').map(h=>h.i))"),'[0,1]')
 assert.equal(x("textHits(textStore()['test-cafe'],'gibt es nicht').length"),0)
 assert.equal(x("textMarkup('Gut. <b>',[[0,3]])"),'<mark>Gut</mark>. &lt;b&gt;')
 x("textSearch('test-cafe','yao')");assert.equal(x("$('txCount').textContent"),'1 von 2')
 x("textHit(1)");assert.equal(x("$('txCount').textContent"),'2 von 2')
 x("textHit(1)");assert.equal(x("$('txCount').textContent"),'1 von 2')
 x("textHit(-1)");assert.equal(x("textQ.hits[textQ.k].i"),1)
 x("textSearch('test-cafe','Kaffee')");assert.equal(x("$('txCount').textContent"),'1 von 1')
 x("textSearch('test-cafe','xyz')");assert.equal(x("$('txCount').textContent"),'Kein Treffer')
 x("textSearch('test-cafe','')");assert.equal(x("$('txCount').textContent"),'')
 assert(!x("/[\\u3400-\\u9fff]/.test($('txTable').innerHTML)"))
 // Abgleich: zweites Gerät erhält den Text, Entfernen wirkt auf beiden Geräten.
 await x('textSync()');assert.equal(x('textFailed'),false);assert.equal(await x('textSync()'),false)
 assert(x("!textStore()['test-cafe'].dirty&&!!textStore()['test-cafe'].sha"))
 const y=sim('T');await wait()
 await y('textSync()')
 assert.equal(y("textLines(textStore()['test-cafe']).length"),3)
 assert.equal(y("(textStore()['test-cafe'].liste||[]).length"),0)
 x("confirm=()=>true;textRemove('test-cafe')");await wait()
 assert(x("!textStore()['test-cafe']"))
 await y('textSync()');assert(y("!textStore()['test-cafe']"))
 // Lokal ohne Abgleich: Entfernen sofort.
 const z=sim('');await wait()
 z(`textAdd(${JSON.stringify(JSON.stringify({...part1,teile:1}))})`);assert(z("!!textStore()['test-cafe']"))
 z("textRemove('test-cafe')");assert(z("!textStore()['test-cafe']"))
 console.log('Texte: Einfügen, Auswahl, Suche, Lektion, Word, CSV und Abgleich OK')
}

// Texte: Geübte Wörter fehlen in den Vorschlägen, Wörter aus ungeübten Lektionen bleiben.
{
 const x=sim('');await wait()
 x(`(()=>{
  const add=(p,d,a,done,known)=>{const c=make([p,d,a]);c.s=done?[null,{r:1,days:1,due:Date.now(),t:Date.now()},null]:[null,null,null];if(known)c.known={on:true,t:Date.now()};c.groups=['l1'];db.cards.push(c)}
  db.cards=[];db.lessons={l1:{name:'Fiktiv',date:1,t:1}}
  add('Qíguài!','seltsam','奇怪',true);add('màozi','Hut','帽子',false);add('yǔsǎn','Schirm','雨伞',false,true)
  add('shì','Sache','事',true);add('zhuōzi (Nomen)','Tisch','',true);add('Wǒ mǎi màozi.','Ich kaufe einen Hut.','我买帽子。',true)
  add('piàoliang','schön','漂亮',false)
 })()`)
 const text={manman:'text',v:1,id:'test-geuebt',titel:'Hut',teil:1,teile:1,
  zeilen:[['A','Wǒ mǎi màozi!','Ich kaufe einen Hut!','我买帽子！'],['B','Hěn qíguài.','Sehr seltsam.','很奇怪。'],['A','Nǐ mǎi yǔsǎn.','Du kaufst einen Schirm.','你买雨伞。']],
  glossar:{'qíguài':['seltsam','奇怪'],'hěn qíguài':['sehr seltsam','很奇怪'],'hěn piàoliang':['sehr schön','很漂亮'],'màozi':['Hut','帽子'],'yǔsǎn':['Schirm','雨伞'],'shì':['sein','是'],'zhuōzi':['Tisch','桌子'],'bù qíguài':['nicht seltsam','不奇怪']},
  auswahl:['qíguài','hěn qíguài','hěn piàoliang','màozi','yǔsǎn','shì','zhuōzi','bù qíguài','#1','#2','#3']}
 x(`textAdd(${JSON.stringify(JSON.stringify(text))})`)
 assert.equal(x("textStore()['test-geuebt'].liste.map(e=>e.p).join('|')"),'hěn piàoliang|màozi|shì|bù qíguài|Nǐ mǎi yǔsǎn.')
 // Von Hand lässt sich ein geübtes Wort weiterhin aufnehmen.
 x("addEntry(textStore()['test-geuebt'],textEntry(textStore()['test-geuebt'],1,1,1))")
 assert.equal(x("textStore()['test-geuebt'].liste.at(-1).p"),'qíguài')
 console.log('Texte: Geübte Wörter fehlen in den Vorschlägen OK')
}

// Beispiele in der Übung: Treffer über das chinesische Wort, Blatt über der Karte, Übung bleibt erhalten.
{
 const e=sim('');await wait()
 const story={manman:'text',v:1,id:'test-markt',titel:'Auf dem Markt',teil:1,teile:1,
  zeilen:[['A','Wǒ xiǎng mǎi píngguǒ.','Ich möchte Äpfel kaufen.','我想买苹果。'],
   ['B','Píngguǒ hěn tián, nǐ yào jǐ ge?','Die Äpfel sind sehr süß, wie viele willst du?','苹果很甜，你要几个？'],
   ['A','Wǒ shì xuésheng.','Ich bin Student.','我是学生。'],
   ['B','Zhè shì shénme shì?','Was ist das für eine Sache?','这是什么事？'],
   ['A','Píngguǒ','Apfel','苹果']],glossar:{}}
 e(`textAdd(${JSON.stringify(JSON.stringify(story))})`)
 e(`db.cards.push(make(['píngguǒ','Apfel','苹果']),make(['Wǒ chī píngguǒ.','Ich esse einen Apfel.','我吃苹果。']),make(['shì','Sache','事']),make(['shì','sein','是']),make(['Mǎi bu mǎi?','Kaufen oder nicht?','']),make(['mǎi','kaufen','']));save()`)
 const idx=p=>e(`db.cards.findIndex(c=>c.p==='${p}')`)
 const apple=idx('píngguǒ')
 // Richtung egal: gesucht wird über die Schriftzeichen. Die Zeile, die nur das Wort selbst ist, zählt nicht.
 assert.equal(e(`exampleHits(${apple}).texts.map(x=>x.i).join()`),'0,1')
 assert.equal(e(`exampleHits(${apple}).cards.map(j=>db.cards[j].p).join('|')`),'Wǒ chī píngguǒ.')
 // Gleiches Pinyin, anderes Zeichen: „shì“ (Sache) findet nicht „shì“ (sein).
 const thing=e("db.cards.findIndex(c=>c.p==='shì'&&c.d==='Sache')")
 assert.equal(e(`exampleHits(${thing}).texts.map(x=>x.i).join()`),'3')
 assert.equal(e(`exampleHits(${thing}).cards.length`),0)
 // Ohne Schriftzeichen: Pinyin mit Tonzeichen als Ersatz.
 assert.equal(e(`exampleHits(${idx('mǎi')}).cards.map(j=>db.cards[j].p).join('|')`),'Mǎi bu mǎi?')
 assert.equal(e(`exampleHits(${idx('mǎi')}).texts.map(x=>x.i).join()`),'0')
 assert.equal(e("exMarkup('Píngguǒ hěn tián, nǐ yào jǐ ge?','píngguǒ')"),'<mark>Píngguǒ</mark> hěn tián, nǐ yào jǐ ge?')
 assert.equal(e("exMarkup('„Píngguǒ!“ <b>','píngguǒ')"),'„<mark>Píngguǒ</mark>!“ &lt;b&gt;')
 assert.equal(e("exMarkup('Wǒ chī píng guǒ.','píngguǒ')"),'Wǒ chī <mark>píng guǒ</mark>.')
 // In der Übung: Knopf erst nach der Lösung, Blatt öffnet und schließt ohne Seitenwechsel.
 e(`customRound([${apple},${thing}]);$('exSheet').hidden=true`)
 assert(!e("$('app').innerHTML.includes('exampleSheet(')"))
 e('card(true)')
 assert(e(`$('app').innerHTML.includes('exampleSheet(${apple})')`))
 const before=e('JSON.stringify([queue,seen,miss,db.cards['+apple+'].s,total])')
 e(`exampleSheet(${apple})`)
 assert(e("$('exSheet').hidden===false&&$('exSheet').innerHTML.includes('Zurück zur Übung')&&$('exSheet').innerHTML.includes('In deinen Texten · 2')"))
 assert(!e("/[\\u3400-\\u9fff]/.test($('exSheet').innerHTML)"),'Keine Hanzi sichtbar')
 assert(e("exClock&&!!run&&currentMenu.view===card"))
 e('exampleClose()')
 assert(e("$('exSheet').hidden===true&&!exClock&&!!run&&currentMenu.view===card"))
 assert.equal(e('JSON.stringify([queue,seen,miss,db.cards['+apple+'].s,total])'),before)
 e('rate(2)');assert.equal(e('queue[0].i'),thing)
 console.log('Beispiele in der Übung OK')
}

// Stapel trennt echte Wiederholungen von ersten Wiederholungen frisch gelernter Karten und nimmt echte zuerst.
{
 const d=sim('');await wait()
 d("const old=Date.now()-86400000;db.cards[0].s[0]={r:2,days:1,due:old,t:old,f:[1,5,1,0,2,0]};db.cards[1].s[0]={r:2,days:3,due:old+5,t:old,f:[3,5,3,0,2,0]};topMenu();home()")
 assert.equal(d('weekSplit().real[0]+"/"+weekSplit().fresh[0]'),'1/1')
 assert(d("$('app').innerHTML.includes('Frisch gelernt, erste Wiederholung')"))
 assert.equal(d('dueTasks().map(q=>q.i).join()'),'1,0')
 // Säule „Später“: gut gewusste Karten wandern aus Heute über die sichtbare Woche hinaus.
 assert(d("$('app').innerHTML.includes('>Später</small>')"))
 const later=d('weekSplit().later')
 d("dueStart();while(queue.length&&queue[0].i===1)rate(3)")
 assert.equal(d('weekSplit().real[0]'),0)
 assert.equal(d('weekSplit().later'),later+1)
 // Gerätestimmen kommen verzögert: Stapel wird dann neu gezeichnet, sonst nicht.
 d("topMenu();home();globalThis.redraws=0;const originalRedraw=redrawToday;redrawToday=()=>{redraws++;originalRedraw()}")
 d('audioSettled()');assert.equal(d('redraws'),0)
 d("const originalVoices=mandarinVoices;mandarinVoices=()=>[{lang:'zh-CN',localService:true}];audioSettled()");assert.equal(d('redraws'),1)
 d('audioSettled()');assert.equal(d('redraws'),1)
 d('mandarinVoices=originalVoices;redrawToday=originalRedraw')
 console.log('Stapel: Wiederholungen und erste Wiederholungen OK')
}

// Tagesbilanz „Heute geübt“: neu oder wiederholt, bleibt heute oder verschoben, wo die Aufgaben jetzt stehen.
{
 const d=sim('');await wait()
 d("db.sessions={};const old=Date.now()-3*86400000;const k=dayAt(-3)+':x';db.sessions[k]={v:1,time:0,audio:0,replays:0,early:0,events:[[skillId(db.cards[1]),0,2,0],[skillId(db.cards[2]),0,2,0]]};for(const j of [1,2])db.cards[j].s[0]={r:2,days:3,due:old,t:old-86400000,f:[3,5,2,0,2,0]};for(const c of db.cards)c.s[1]=c.s[2]=c.s[1]&&null")
 assert.equal(d("reportPanel(metrics())"),'')
 d("customRound([0,0,1,2]);rate(0);rate(2);rate(3);rate(1)")
 const r=JSON.parse(d('JSON.stringify(todayReport())'))
 assert.equal(r.n,4);assert.equal(r.tasks,3)
 // Spalten: Wiederholt bleibt heute, Wiederholt verschoben, Neu bleibt heute, Neu verschoben; je [Nochmal, Schwer, Gewusst, Leicht].
 assert.equal(JSON.stringify(r.cols),JSON.stringify([[0,0,0,0],[0,1,1,1],[1,0,0,0],[0,0,0,0]]))
 assert.equal(r.done+'/'+r.open,'2/0')
 // Karte mit älterem Lernstand, aber ohne frühere Ereignisse (Zeit vor dem Protokoll): zählt als wiederholt.
 d("const o2=Date.now()-5*86400000;db.cards[4].s[0]={r:2,days:5,due:o2,t:o2,f:[5,5,3,0,2,0]};customRound([4]);rate(2)")
 assert.equal(d("todayReport().cols[1][2]"),2)
 assert(d("bucket().events.every(e=>e[4]===0||e[4]===1)"))
 // Ältere Ereignisse ohne Ergebnis: Schwer bei heute neuer Aufgabe bleibt heute.
 d("bucket().events.push([skillId(db.cards[3]),0,1,0],[skillId(db.cards[3]),0,1,0])")
 assert.equal(d("JSON.stringify(todayReport().cols[2])+JSON.stringify(todayReport().cols[0])"),'[1,1,0,0][0,1,0,0]')
 d('topMenu();home()');assert(d("$('app').innerHTML.includes('Heute geübt')&&$('app').innerHTML.indexOf('Heute geübt')<$('app').innerHTML.indexOf('Schwere nochmal')&&$('app').innerHTML.includes('Erstmals<br>verschoben')&&/neue Wörter von 10/.test($('app').innerHTML)"))
 console.log('Tagesbilanz Heute geübt OK')
}

// Lerntag beginnt um 5:00 Uhr: bis 4:59 Uhr zählt alles zum Vortag. Tagesintervalle sind ab 5:00 Uhr
// des Lerntags fällig, in den der Termin fällt; Lernschritte im Minutenbereich bleiben minutengenau.
{
 const d=sim('');await wait()
 const T=(...x)=>new Date(...x).getTime()
 assert.equal(d(`dayOf(${T(2026,0,5,4,59)})`),'2026-01-04')
 assert.equal(d(`dayOf(${T(2026,0,5,5,0)})`),'2026-01-05')
 assert.equal(d(`dayOf(${T(2026,0,5,23,59)})`),'2026-01-05')
 assert.equal(d(`dayOf(${T(2026,0,1,0,30)})`),'2025-12-31')
 assert.equal(d("dayStart('2026-01-05')"),T(2026,0,5,5))
 assert.equal(d("today()===dayOf(Date.now())"),true)
 // Bewertet am Abend oder nach Mitternacht (noch Vortag): +1 Tag = nächster Lerntag ab 5:00 Uhr.
 assert.equal(d(`dueAt({days:2,due:${T(2026,0,5,22,10)}})`),T(2026,0,5,5))
 assert.equal(d(`dueAt({days:1,due:${T(2026,0,5,3,0)}})`),T(2026,0,4,5))
 assert.equal(d(`dueAt({days:1,due:${T(2026,0,5,5,0)}})`),T(2026,0,5,5))
 assert.equal(d("dueAt({days:0,due:12345})"),12345)
 // Stapel: Tagesgrenzen um 5:00 Uhr. Um 0:30 Uhr gehört der 6.1. ab 5:00 noch zu „Morgen“.
 d(`for(const c of db.cards)c.s=[null,null,null];db.cards[0].s[0]={r:2,days:1,due:${T(2026,0,6,9)},t:${T(2026,0,5,9)},f:[2,5,3,0,2,0]};db.cards[1].s[0]={r:2,days:1,due:${T(2026,0,5,23)},t:${T(2026,0,4,23)},f:[2,5,3,0,2,0]}`)
 assert.equal(d(`(w=>w.real.map((n,j)=>n+w.fresh[j]).slice(0,3).join())(weekSplit(new Date(${T(2026,0,6,0,30)})))`),'1,1,0')
 assert.equal(d(`(w=>w.real.map((n,j)=>n+w.fresh[j]).slice(0,3).join())(weekSplit(new Date(${T(2026,0,6,5,0)})))`),'2,0,0')
 assert.equal(d(`nextWeek(new Date(${T(2026,0,6,0,30)})).slice(0,3).join()`),'1,1,0')
 // Heute fällig: ab Beginn des Lerntags übbar, Lernschritt im Minutenbereich erst zur Uhrzeit.
 d("const late=dayStart(today())+18*3600000;for(const c of db.cards)c.s=[null,null,null];db.cards[0].s[0]={r:2,days:2,due:late,t:Date.now()-2*86400000,f:[2,5,3,0,2,0]};db.cards[1].s[0]={r:0,days:0,due:late,t:Date.now(),f:[0.4,6,1,1,1,0]}")
 const nowLate=d("Date.now()>=dayStart(today())+18*3600000")
 assert.equal(d("orderedCards([0]).filter(x=>x.kind===0).map(x=>x.i).sort().join()"),nowLate?'0,1':'0')
 // Neuzeichnen der Startseite zum nächsten Tagesbeginn.
 d("for(const c of db.cards)c.s=[null,null,null];watchPlan()")
 assert.equal(d("planRefreshAt===dayStart(dayAt(1))"),true)
 console.log('Lerntag ab 5 Uhr OK')
}

// Sprechtraining: Jede vorbereitete Aufgabe hat genau eine Musterantwort, erneutes Anhören zählt nicht doppelt (fiktive Daten).
{
 const c=sim('');await wait()
 c("playSpeech=()=>{}")
 const before=c('JSON.stringify(db.cards)');let tasks=0
 for(const [kind,sets] of [['dialog','dialogues'],['variation','variations']])for(let i=0;i<c(sets+'.length');i++){
  c(`openSet('${kind}',${i})`);const n=c('studio.ids.length')
  for(let j=0;j<n;j++,tasks++){
   assert.equal(c("$('workout').innerHTML.split('Musterantwort hören').length"),2,kind+i+'/'+j)
   c('exampleAnswer();exampleAnswer()');assert.equal(c('studio.done'),j+1)
   assert(c(`$('example').innerHTML.includes(studio.ids[studio.i].row[${kind==='dialog'?3:2}])`))
   c('studioNext()')
  }
  assert(c("$('app').innerHTML").includes(n+' von '+n+' abgeschlossen'))
 }
 assert.equal(tasks,44)
 c("openSet('dialog',0);studioNext();exampleAnswer()");assert.equal(c('studio.done'),1)
 assert.equal(c('JSON.stringify(db.cards)'),before)
 c("start(0);card(true)");assert(!c("$('app').innerHTML.includes('Musterantwort hören')"))
 console.log('Musterantworten im Sprechtraining OK')
}

// Textabgleich: Änderungen an verschiedenen Teilen bleiben erhalten, Fehler sind sichtbar (fiktive Daten).
{
 const block=(n,d,extra={})=>JSON.stringify(JSON.stringify({titel:'Demo',teil:n,teile:2,zeilen:[['',n===1?'Nǐ hǎo.':'Zàijiàn.',d,'']],...extra}))
 const put=(c,n,d,extra)=>c(`addPart(checkPart(JSON.parse(${block(n,d,extra)})));textSave()`)
 const both=c=>c("[1,2].map(n=>textStore().demo.teile[n]?.zeilen[0][2]).join('|')")
 const pairUp=async id=>{const A=sim(id),B=sim(id);await wait();put(A,1,'alt1');put(A,2,'alt2');await A('textSync()');await B('textSync()');assert.equal(both(B),'alt1|alt2');return {A,B}}
 for(const order of ['ABA','BAB']){
  const {A,B}=await pairUp('X'+order),repo=repos.get('daten-X'+order)
  put(A,1,'neu1');put(B,2,'neu2')
  for(const k of order)await (k==='A'?A:B)('textSync()')
  assert.equal(both(A),'neu1|neu2');assert.equal(both(B),'neu1|neu2')
  const sha=repo.paths.get('texte/demo.json')
  await A('textSync()');await B('textSync()');assert.equal(repo.paths.get('texte/demo.json'),sha)
  assert(!A('textStore().demo.doppelt')&&!B('textStore().demo.doppelt'))
 }
 // Gleichzeitig gesendet: Die veraltete Dateiversion wird abgelehnt und der Durchgang wiederholt.
 {const {A,B}=await pairUp('XG');put(A,1,'neu1');put(B,2,'neu2')
  await Promise.all([A('textSync()'),B('textSync()')]);await A('textSync()');await B('textSync()')
  assert.equal(both(A),'neu1|neu2');assert.equal(both(B),'neu1|neu2');assert.equal(A('textFailed')||B('textFailed'),false)}
 // Derselbe Teil auf beiden Geräten: Die zuletzt gesendete Fassung gilt, mit Hinweis.
 {const {A,B}=await pairUp('XK');put(A,1,'neuA');put(B,1,'neuB')
  await A('textSync()');await B('textSync()');await A('textSync()')
  assert.equal(both(A),'neuB|alt2');assert.equal(B("textStore().demo.doppelt.join()"),'1');assert(!A('textStore().demo.doppelt'))
  B("textView('demo')");assert(B("$('app').innerHTML.includes('auch auf einem anderen Gerät geändert')"))
  B("textSeen('demo')");assert(!B("textSyncBox('demo').includes('anderen Gerät')"))}
 // Änderung während der Übertragung geht nicht verloren.
 {const {A,B}=await pairUp('XL');put(A,1,'neu1');const run=A('textSync()');put(A,2,'neu2');await run;await B('textSync()')
  assert.equal(both(B),'neu1|neu2');assert.equal(A('textStore().demo.dirty'),false)}
 // Offene Änderung aus der Zeit vor Version 56 (ohne „eigen“) wird wie bisher gesendet.
 {const {A,B}=await pairUp('XV');put(A,1,'neu1');A("delete textStore().demo.eigen");await A('textSync()');await B('textSync()');assert.equal(both(B),'neu1|alt2')}
 // Fehler beim Lesen und beim Schreiben: Status, offene Änderung und Zeitpunkt.
 {const {A,B}=await pairUp('XF'),repo=repos.get('daten-XF');await A('sync()')
  assert(A("$('sync').title.startsWith('Synchronisiert')"))
  const at=A("deviceOption('textSync')");assert(Number(at)>0)
  A("globalThis.realList=ghList;ghList=async()=>{throw Error('netz')};texts()");put(A,1,'neu1');await A('textSync()')
  assert(A('textFailed&&textStore().demo.dirty'));assert(A("$('sync').title.startsWith('Textabgleich ausstehend')"))
  assert(A("$('txSync').innerHTML.includes('Erneut versuchen')"));assert.equal(A("deviceOption('textSync')"),at)
  A("ghList=realList");repo.fail=m=>m==='PUT';await A('textSync()');assert(A('textFailed&&textStore().demo.dirty'))
  // Abbruch bei einem von zwei Texten: Der andere kommt an.
  A(`addPart(checkPart(JSON.parse(${block(1,'zwei',{id:'zweiter'})})))`)
  repo.fail=(m,p)=>m==='PUT'&&p.includes('demo');await A('textSync()')
  assert(A("textFailed&&textStore().demo.dirty&&!textStore().zweiter.dirty"))
  repo.fail=null;await A('textRetry({})')
  assert(A("!textFailed&&!textStore().demo.dirty&&$('sync').title.startsWith('Synchronisiert')&&!$('txSync').innerHTML.includes('Erneut')"))
  assert.equal(await A('textSync()'),false);assert.equal(A('textFailed'),false)
  await B('textSync()');assert.equal(both(B),'neu1|alt2')}
 console.log('Textabgleich zweier Geräte und Fehlerstatus OK')
}

// Lesen: Wörter aus der Lektion des Textes sind markiert (fiktive Daten).
{
 const m=sim('');await wait()
 const zeilen=[['A','Zhè shì shénme shì?','Was ist das für eine Sache?','这是什么事？'],['B','Wǒ hěn xǐhuan chá!','Ich mag Tee sehr!','我很喜欢茶！'],
  ['A','Nǎr yǒu chá?','Wo gibt es Tee?','哪儿有茶？'],['B','Tā qùle Běijīng.','Er ist nach Peking gefahren.','他去了北京。'],['A','Wǒ ānjìng.','Ich bin still.','我安静。']]
 m(`addPart(checkPart(${JSON.stringify({id:'lesen',titel:'Lesen',zeilen,glossar:{'qùle':['gehen','去','qù']}})}))`)
 const marks=()=>m("textMarks(textStore().lesen).map(x=>[...x].sort((a,b)=>a[0]-b[0]).map(([j,k])=>j+k[0]).join(' ')).join('|')")
 m("db.cards=[make(['chá','Tee','茶'])]");assert.equal(marks(),'||||')
 m("textView('lesen')");assert(!m("$('app').innerHTML.includes('txLegend')"))
 // Zwei Lektionen zum selben Text; gleich klingendes Wort, Wendung, andere Form und falsches Zeichen auf der Karte.
 m(`for(const [name,rows] of [['Eins',[['shì','Sache','事'],['chá','Tee','茶'],['hěn xǐhuan','sehr mögen','很喜欢']]],['Zwei',[['qù','gehen','去'],['ānjìng','still','安经'],['Wǒ hěn xǐhuan chá!','Ich mag Tee sehr!','我很喜欢茶！']]]]){
  const id=newGroup(name,true);db.lessons[id].text='lesen';for(const r of rows)db.cards.push({...make(r),groups:[id]})}`)
 assert.equal(marks(),'3k|0p 1p 2p 3k|2k|1k|0p 1k')
 m("textView('lesen')");const page=m("$('app').innerHTML")
 assert(page.includes('txLegend')&&page.includes('<span class="w known" data-w="3">shì?</span>')&&page.includes('<span class="w" data-w="1">shì</span>')&&page.includes('<span class="w part" data-w="1">hěn</span>'))
 // Jede Stelle zählt: Wörter aus Wendungen auch außerhalb der Wendung, Wörter mit angehängter Silbe, Zeilen mit „ǹg“ und Latein.
 const more=[['A','Ǹg, tā xǐhuan BBC, tā hěn máng.','Hm, sie mag BBC, er ist beschäftigt.','嗯，她喜欢BBC，他很忙。'],['B','Wǒmen hēle chá, péngyoumen hē shuǐ.','Wir haben Tee getrunken, die Freunde trinken Wasser.','我们喝了茶，朋友们喝水。']]
 m(`addPart(checkPart(${JSON.stringify({id:'lesen',titel:'Lesen',teil:2,teile:2,zeilen:more})}));{const id=lessons().find(([,l])=>l.name==='Eins')[0];for(const r of [['hē','trinken','喝'],['péngyou','Freund','朋友'],['tā','er','他']])db.cards.push({...make(r),groups:[id]})}`)
 assert.equal(marks(),'3k|0p 1p 2p 3k|2k|0k 1k|0p 1k|2p 4k 5p|1k 2k 3k 4k')
 // Gelöschte Lektionen zählen nicht.
 m("for(const l of Object.values(db.lessons))l.removed=true");assert.equal(marks(),'||||||')
 console.log('Markierung im Text OK')
}

// Lernliste: Gleiches Pinyin mit anderer Bedeutung bleibt ein eigener Eintrag, bis in die Lektion (fiktive Daten).
{
 const rows=[['','Dàn','aber','但'],['','Dàn','Ei','蛋']]
 for(const zeilen of [rows,rows.toReversed()]){
  const c=sim('');await wait()
  const add=()=>c(`addPart(checkPart(${JSON.stringify({id:'dan',titel:'Dan',zeilen,auswahl:['#1','#2']})}))`),list=()=>c("textStore().dan.liste.map(e=>e.d).join()")
  c('db.cards=[]');add();add()
  const want=zeilen.map(z=>z[2]).join();assert.equal(list(),want)
  c("addEntry(textStore().dan,textEntry(textStore().dan,1,0,0))");assert.equal(list(),want)
  assert.equal(c("textCsvData(textStore().dan).split('\\r\\n').length"),2)
  // Einzeln nacheinander in dieselbe Lektion.
  c("textStore().dan.liste[1].on=false");await c("textToLesson('dan')");c("$('makeLesson').checked=true;$('lessonTitle').value='Dan';add()")
  c("textStore().dan.liste[1].on=true");await c("textToLesson('dan')")
  assert.equal(c('batch.map(x=>x.d).join()'),zeilen[1][2])
  c("$('twin0').value='';$('joinLesson').checked=true;add()")
  assert.equal(c('db.cards.length'),2);assert.equal(c("db.cards.filter(x=>inGroup(x,textLesson('dan')[0])).length"),2)
  await c("textToLesson('dan')");assert.equal(c("$('msg').textContent"),'Alle ausgewählten Einträge sind schon in der Lektion.')
 }
 const c=sim('');await wait()
 const same=(a,b)=>c(`sameEntry(${JSON.stringify(a)},${JSON.stringify(b)})`)
 assert(same({p:'Dàn',d:'Ei',a:''},{p:'dàn!',d:'das Ei',a:'蛋'}));assert(!same({p:'dàn',d:'aber',a:''},{p:'dàn',d:'Ei',a:'蛋'}))
 assert(same({p:'dàn',d:'',a:''},{p:'dàn',d:'Ei',a:'蛋'}));assert(!same({p:'dàn',d:'Ei',a:'蛋'},{p:'dān',d:'Ei',a:'蛋'}))
 console.log('Gleiches Pinyin in der Lernliste OK')
}

// Tageslimit für neue Wörter: Standard 10, einstellbar, ohne Limit möglich; nur im Tagestraining.
{
 const d=sim('');await wait()
 assert.equal(d('newLimit()'),10)
 assert(d('newAllowance()<=10'))
 d("db.goal={...targets(),fresh:2,t:Date.now()}")
 assert.equal(d('newLimit()'),2)
 assert(d("new Set(dailyPlan().tasks.filter(q=>q.kind===3).map(q=>q.i)).size<=2"))
 assert(d("goalText().includes('2 neu')"))
 d("db.goal={...targets(),fresh:null,t:Date.now()}")
 assert.equal(d('newLimit()===Infinity'),true)
 assert(d("goalText().includes('neu ohne Limit')"))
 d("db.goal={...targets(),fresh:0,t:Date.now()}")
 assert(d("dailyPlan().tasks.every(q=>q.kind!==3)"))
 d("editGoal()");assert(d("$('app').innerHTML.includes('freshGoal')"))
 // Heute erstmals gelernte Wörter verbrauchen das Kontingent.
 d("db.goal={...targets(),fresh:2,t:Date.now()};db.sessions={};const k=today()+':x';db.sessions[k]={events:[[skillId(db.cards[2]),0,2,0],[skillId(db.cards[3]),0,2,0]]};db.cards[2].s[0]={r:2,days:0,due:Date.now(),t:Date.now(),f:[1,5,1,0,1,0]};db.cards[3].s[0]={r:2,days:0,due:Date.now(),t:Date.now(),f:[1,5,1,0,1,0]}")
 assert.equal(d('newToday()+"/"+newAllowance()'),'2/0')
 console.log('Tageslimit neue Wörter OK')
}

// Feste Uhr für Tageslimit, Wiederholungsknopf und „sicher“ (fiktive Daten).
{
 const clock=(c,t)=>c(`globalThis.testNow=${t};if(!globalThis.RealDate){globalThis.RealDate=Date;Date=class extends RealDate{constructor(...a){a.length?super(...a):super(testNow)}static now(){return testNow}}}`)
 const noon=new Date(2026,11,23,12).getTime(),min=60000
 // Tageslimit: Ein heute neues Wort zählt den ganzen Lerntag, auch nach vielen Bewertungen.
 {
  const d=sim('');await wait();clock(d,noon)
  d("db.sessions={};db.cards.forEach(c=>c.s=[null,null,null]);db.goal={...targets(),type:'cards',cards:30,fresh:3,t:Date.now()}")
  const free=()=>d("newToday()+'/'+newAllowance()+'/'+dailyPlan().tasks.filter(q=>q.kind===3).length")
  for(let k=0;k<5;k++){
   clock(d,noon+k*11*min);d('startDaily()');const n=d('queue.length');if(!k)assert.equal(n,3)
   for(let i=0;i<n;i++)d('rate(0)');while(d('queue.length'))d('next()')
   assert.equal(free(),'3/0/0','Runde '+(k+1))
  }
  // Rücknahme der ersten Bewertung gibt den Platz wieder frei.
  d("db.sessions={};db.cards.forEach(c=>c.s=[null,null,null]);startDaily();rate(0)");assert.equal(d('newToday()'),1)
  d('undoRating()');assert.equal(d('newToday()'),0)
  // Unvollständige ältere Aufzeichnung: mehr Wiederholungen als heute bewertet, also kein neues Wort.
  d('rate(2)');assert.equal(d('newToday()'),1)
  const at=d('db.cards.findIndex(c=>c.s.some(Boolean))')
  d(`db.cards[${at}].s.find(Boolean).f[2]=7`);assert.equal(d('newToday()'),0);d(`db.cards[${at}].s.find(Boolean).f[2]=1`)
  // Frühere Kennung (Karte umbenannt oder zusammengeführt) zählt weiter.
  d(`rememberHistory(db.cards[${at}],{...db.cards[${at}]});{const c=db.cards[${at}],old={...c};c.d+=' (neu)';rememberHistory(c,old)}`)
  assert.equal(d('newToday()'),1)
  clock(d,new Date(2026,11,24,4,59).getTime());assert.equal(d('newToday()'),1)
  clock(d,new Date(2026,11,24,5,0).getTime());assert.equal(d('newToday()+"/"+newAllowance()'),'0/3')
 }
 // Wiederholungsknopf: nur, was jetzt startbar ist; sonst der nächste Termin.
 {
  const d=sim('');await wait();clock(d,noon)
  const html=()=>d("$('app').innerHTML")
  d("db.sessions={};db.cards=db.cards.slice(0,1);db.cards[0].s=[null,null,null];start(0);rate(0);while(queue.length)next();home()")
  for(const s of [0,599]){
   clock(d,noon+s*1000);d('home()')
   assert.equal(d('weekSplit().real[0]+weekSplit().fresh[0]+"/"+dueTasks().length'),'1/0')
   assert(html().includes('Nächste Aufgabe um 12:10')&&!html().includes('dueStart()'))
  }
  d('dueStart()');assert.equal(d("$('msg').textContent"),'Gerade ist noch nichts fällig. Nächste Aufgabe um 12:10')
  assert.equal(d('planRefreshAt'),noon+10*min)
  clock(d,noon+10*min);d('refreshToday()');assert(html().includes('1 Aufgabe wiederholen')&&!html().includes('Nächste Aufgabe um'))
  d('dueStart()');assert.equal(d('queue.length'),1)
  // Drei jetzt, zwei später: fünf offen, genau drei startbar.
  const e=sim('');await wait();clock(e,noon)
  e("db.sessions={};db.cards=db.cards.slice(0,5);db.cards.forEach((c,i)=>c.s=[{r:2,days:0,due:Date.now()+(i<3?-1:20)*60000,t:Date.now()-9e5,f:[1,5,3,0,1,0]},null,null]);home()")
  const page=e("$('app').innerHTML")
  assert(page.includes('Heute noch 5 fällig. Jetzt startbar: 3.')&&page.includes('Nächste 3 wiederholen')&&page.includes('fällig, nächste 3 wiederholen'))
  e('dueStart()');assert.equal(e('queue.length'),3)
 }
 // „Sicher“ zählt auf Heute und unter Fortschritt gleich.
 {
  const d=sim('');await wait();clock(d,noon);d("db.sessions={};db.cards=db.cards.slice(0,1);db.cards[0].a='茶'")
  const counts=()=>[Number(d("home();$('app').innerHTML").match(/<b>(\d+)<\/b><small>sicher</)[1]),Number(d("stats();$('app').innerHTML").match(/<b>(\d+) sicher<\/b>/)[1])]
  for(const [days,audio,want] of [[[0,0,25],1,0],[[6,6,0],1,0],[[7,7,0],1,1],[[20,21,0],1,1],[[29,30,0],1,1],[[30,0,0],1,0],[[30,0,0],0,1]]){
   d(`db.cards[0].a=${audio?"'茶'":"''"};db.cards[0].s=${JSON.stringify(days)}.map(n=>n?{days:n,due:Date.now()+n*864e5,t:Date.now(),r:2,f:[1,5,4,0,1,0]}:null)`)
   assert.deepEqual(counts(),[want,want],days.join())
  }
  d("db.cards[0].s=[null,null,null];db.cards[0].known={on:true,t:1}");assert.deepEqual(counts(),[1,1])
 }
 // Export benennt, was fehlt.
 {
  const d=sim('');await wait();await d('vault()');const html=d("$('app').innerHTML")
  assert(html.includes('Lernstand als JSON')&&!html.includes('vollständige Sicherung')&&html.includes('Nicht enthalten sind deine Texte'))
 }
 console.log('Tageslimit, Wiederholungsknopf, „sicher“ und Export OK')
}

// Import: gleiches Pinyin wie eine vorhandene Karte wird erkannt, verglichen und auf Wunsch zusammengeführt (fiktive Daten).
{
 const t=sim('');await wait()
 t(`sync=()=>{};db=upgrade({cards:[make(['wǒ','ich','我']),make(['dàn','aber','但']),make(['dàn','Ei','蛋']),make(['kàn','sehen',''])],log:{}})
 db.cards[0].s=[{days:5,due:Date.now()+1e9,t:Date.now()-1000,r:2},null,null];db.cards[0].star={on:true,t:5}
 var before=structuredClone(db)
 repair=false;batch=[make(['Wǒ!','ich, mich','我']),make(['dàn','jedoch','但']),make(['dàn','Morgengrauen','旦']),make(['kàn','anschauen','看'])];pending=[]
 var tw=batch.map(c=>twins(c))`)
 // Gleiche Schriftzeichen im Sprechtext gehen vor, ohne Sprechtext zählen gemeinsame deutsche Wörter.
 assert.equal(t("tw.map((l,n)=>twinDefault(batch[n],l).split(':')[1]||'-').join()"),'new,keep,-,-')
 assert.equal(t("tw[1][0].o.d+'/'+tw[2].length"),'aber/2')
 assert(t("sameWord(make(['kàn','sehen','']),make(['kàn','sehen, lesen','']))&&!sameWord(make(['kàn','sehen','']),make(['kàn','lesen','']))"))
 t("renderPending(0,false)")
 assert.equal(t("($('preview').innerHTML.match(/class=\"twinChoice\"/g)||[]).length"),4)
 assert(t("$('preview').innerHTML.includes('4 neue Zeilen haben dasselbe Pinyin')&&!/[\\u3400-\\u9fff]/.test($('preview').innerHTML)"))
 const id0=t("String(skillId(db.cards[0]))")
 t("batch.forEach((c,n)=>$('twin'+n).value=twinDefault(c,tw[n]));$('twin3').value=tw[3][0].id+':keep';$('makeLesson').checked=true;$('lessonTitle').value='Test';add()")
 assert.equal(t('db.cards.length'),5) // nur „Morgengrauen“ ist neu
 // Neue Übersetzung: Lernstand, Markierung und Verlauf bleiben, die alte Fassung wird zur weiteren Formulierung.
 assert(t(`db.cards[0].d==='ich, mich'&&db.cards[0].p==='wǒ'&&db.cards[0].s[0].days===5&&db.cards[0].star.on&&db.cards[0].aliases.map(String).includes('${id0}')&&db.cards[0].variants.includes('wǒ – ich')&&db.gone['wǒ|ich']>0`))
 assert(t("db.cards[1].d==='aber'&&db.cards[1].variants.includes('dàn – jedoch')&&db.cards[2].d==='Ei'&&!db.cards[2].variants"))
 assert(t("db.cards[3].a==='看'&&db.cards[3].variants.includes('kàn – anschauen')"))
 const L=t("lessons()[0][0]")
 assert(t(`db.cards.filter(c=>inGroup(c,'${L}')).length===4&&db.lessons['${L}'].summary.known===3&&db.lessons['${L}'].summary.fresh===1`))
 // Abgleich mit einem älteren Stand holt die ersetzte Karte nicht zurück.
 assert(t("merge(before,db).cards.filter(c=>c.p==='wǒ').map(c=>c.d).join()==='ich, mich'&&merge(db,before).cards.filter(c=>c.p==='wǒ').length===1"))
 // Ohne Auswahl entsteht wie bisher eine eigene Karte.
 t("batch=[make(['kàn','lesen','看'])];$('twin0').value='';add()")
 assert.equal(t('db.cards.length'),6)
 // Wortschatz prüfen: wahrscheinliche Dubletten stehen vorn.
 assert.equal(t("issues().pairs[0][2]"),'Gleiches Pinyin · wohl dasselbe Wort')
 assert(t("issues().pairs.some(p=>p[2]==='Gleiches Pinyin · wohl andere Bedeutung')"))
 console.log('Import mit gleichem Pinyin OK')
}

// Motivation: Ruhetage, Wochenserie, Meilensteine in Stufen, Wortschatz-Kurve und Monatsrückblick (fiktive Daten).
{
 const d=sim('');await wait()
 d("globalThis.alerts=[];globalThis.alert=t=>alerts.push(t)")
 d("globalThis.learn=(days)=>{db.sessions={};db.log={};for(const k of days){db.log[k]=2;db.sessions[k+':x']={v:1,time:600000,audio:0,replays:0,early:0,events:[[11,0,2,0],[12,1,3,0]]}}}")
 // Lücke an einem Tag ohne Ruhetag: Serie beginnt neu. Als Ruhetag: Serie bleibt, Ruhetag zählt nicht mit.
 d("learn([dayAt(-3),dayAt(-2),today()])")
 assert.equal(d('metrics().streak'),1)
 d("db.goal={...targets(),rest:[weekday(dayAt(-1))],t:Date.now()}")
 assert.equal(d('metrics().streak'),3)
 assert.equal(d('metrics().longest'),3)
 // Heute noch nicht geübt, gestern Ruhetag: Serie läuft weiter.
 d("learn([dayAt(-3),dayAt(-2)])")
 assert.equal(d('metrics().streak'),2)
 d("db.goal={...targets(),rest:[],t:Date.now()}")
 assert.equal(d('metrics().streak'),0)
 // Höchstens zwei Ruhetage; ungültige Werte werden ignoriert.
 d("db.goal={...targets(),rest:[1,1,9,'x',3,5],t:Date.now()}")
 assert.equal(d('restDays().join()'),'1,3')
 // Wochenserie: drei volle Vorwochen mit je 5 Lerntagen, laufende Woche noch offen.
 d("db.goal={...targets(),rest:[],t:Date.now()};const ws=weekStart(today());learn([1,2,3].flatMap(w=>[0,1,2,3,4].map(i=>dayAt(i-7*w,ws))))")
 assert.equal(d('metrics().week.streak'),3)
 assert.equal(d('metrics().week.longest'),3)
 // Mit zwei Ruhetagen genügen drei Lerntage pro Woche.
 d("learn([1,2,3].flatMap(w=>[0,1,2].map(i=>dayAt(i-7*w,ws))));db.goal={...targets(),rest:[weekday(dayAt(3,ws)),weekday(dayAt(4,ws))],t:Date.now()}")
 assert.equal(d('metrics().week.streak'),3)
 d("db.goal={...targets(),rest:[],t:Date.now()}")
 assert.equal(d('metrics().week.streak'),0)
 // Meilensteine: Stufen werden mit Datum erkannt, bisherige Abzeichen bleiben als Stufen erhalten.
 d("learn([dayAt(-2),dayAt(-1),today()])")
 assert(d("metrics().reached.has('total:1')"))
 assert(d("metrics().reached.has('streak:3')"))
 assert(d("!metrics().reached.has('streak:7')"))
 assert.equal(d("mileDates(metrics()).dates['total:1']"),d('dayAt(-2)'))
 assert.equal(d("mileDates(metrics()).dates['streak:3']"),d('today()'))
 assert(d("tierLabel('total',1).startsWith('Losgelegt')"))
 assert(d("tierLabel('streak',7).startsWith('Drangeblieben')"))
 assert(d("nextMilestone(metrics()).text.length>0"))
 // Feier nach der Runde: erstmals erreichte Stufen erscheinen.
 d("db.sessions={};db.log={};startRun();db.log[today()]=1;bucket().events.push([11,0,2,0])")
 assert(d("finishRun().includes('Losgelegt')"))
 // Sichere Wörter: Schätzung vor der ersten Aufzeichnung, danach Tagesstände; Zusammenführung nimmt das Maximum.
 d("for(const c of db.cards){c.s=[null,null,null];delete c.known};const c=db.cards[0],old=Date.now()-20*86400000;c.s=[0,1,2].map(()=>({r:2,days:10,due:Date.now()+86400000,t:old,f:[10,5,3,0,2,0]}));db.snap={}")
 assert.equal(d('safeNow()'),1)
 assert.equal(d('safeHistory()(dayAt(-30)).join()'),'0,true')
 assert.equal(d('safeHistory()(dayAt(-10)).join()'),'1,true')
 assert.equal(d('noteSafe()'),true);assert.equal(d('noteSafe()'),false)
 assert.equal(d('db.snap[today()]'),1)
 assert.equal(d("JSON.stringify(mergeStats({snap:{'2026-01-01':3}},{snap:{'2026-01-01':5,'2026-01-02':2,'kaputt':9,'2026-01-03':-1}}).snap)"),'{"2026-01-01":5,"2026-01-02":2}')
 assert.equal(d("JSON.stringify(merge({...db,snap:{'2026-01-01':4}},{...db,snap:{'2026-01-02':6}}).snap['2026-01-02'])"),'6')
 // Prognose: 8 Wörter mehr in vier Wochen → 2 pro Woche, bis 25 fehlen 7 → 4 Wochen.
 assert.equal(d("forecast(Array.from({length:12},(_,j)=>({v:j<8?10:j===11?18:12}))).weeks"),4)
 assert(d("forecast(Array.from({length:12},()=>({v:5}))).text.includes('Zuwachs')"))
 // Monatsrückblick: Lerntage, Übungen und neu gelernte sichere Wörter des Monats.
 d("learn([today()]);db.sessions[today()+':x'].events.push([skillId(db.cards[0]),0,2,0])")
 assert.equal(d("monthData(metrics(),today().slice(0,7)).days"),1)
 assert.equal(d("monthData(metrics(),today().slice(0,7)).learnt.length"),1)
 assert.equal(d("monthShift('2026-12',1)+' '+monthShift('2026-01',-1)"),'2027-01 2025-12')
 // Seiten: Fortschritt mit neuen Bereichen, Tagesziel mit Ruhetagen.
 d('stats()')
 const html=d("$('app').innerHTML")
 for(const t of ['Wortschatz-Kurve','Meilensteine','Besondere Momente','Wochen in Folge','Neu gelernt und heute sicher','Gezielt wiederholen','Dein Lernjahr'])assert(html.includes(t),t)
 d('showMonth(-1)')
 d('editGoal()');assert(d("$('app').innerHTML.includes('rest1')"))
 d("for(const n of [0,1,2,3,4,5,6])$('rest'+n).checked=n===0||n===6;$('kind').value='cards';$('countGoal').value='10';$('timeGoal').value='10';setGoal()")
 assert.equal(d('restDays().sort().join()'),'0,6')
 d("for(const n of [0,1,2,3,4,5,6])$('rest'+n).checked=n<3;editGoalBefore=JSON.stringify(db.goal);setGoal()")
 assert.equal(d('alerts.length'),1)
 assert.equal(d('restDays().sort().join()'),'0,6')
 console.log('Motivation OK')
}

// Offline-Start: Service Worker mit allen Dateien des Builds, Version aus der Prüfsumme, Anmeldung nur in sicherer Umgebung.
{
 const sw=fs.readFileSync('dist/sw.js','utf8')
 const version=/const VERSION='manman-([0-9a-f]{12})'/.exec(sw)
 assert(version,'Version fehlt')
 const files=JSON.parse(/FILES=(\[.*?\])\r?\n/.exec(sw)[1])
 for(const f of ['./','index.html','mandarin-v1.txt','manifest.webmanifest','icons/icon-180.png','voice/1/A0.mp3','voice/1/D87.mp3'])assert(files.includes(f),f)
 assert.equal(files.filter(f=>f.endsWith('.mp3')).length,352)
 assert(!files.includes('sw.js')&&!files.slice(1).some(f=>f.startsWith('.')))
 for(const f of files.slice(1))assert(fs.existsSync('dist/'+f),f)
 assert(!sw.includes('api.github.com/')||sw.includes('url.origin!==location.origin'))
 new Function(sw)
 const d=sim('');await wait()
 d("globalThis.registered=[];globalThis.navigator={serviceWorker:{register:u=>{registered.push(u);return Promise.resolve()}}}")
 d("globalThis.isSecureContext=false;offlineSetup()");assert.equal(d('registered.length'),0)
 d("globalThis.isSecureContext=true;offlineSetup()");assert.equal(d('registered.join()'),'sw.js')
 d("globalThis.navigator={};offlineSetup()")
 console.log('Offline-Start OK')
}

// Sprechtexte: falsche Zeichen aus dem Wörterbuch werden in neuen und gespeicherten Karten berichtigt.
{
 const d=sim('');await wait();await d('loadModel()')
 assert.equal(d("infer('xiūxi','sich ausruhen, Pause')"),'休息')
 assert.equal(d("infer('fūrén','Frau, Gattin, Madame')"),'夫人')
 assert.equal(d("infer('Bú rào lù.','Keinen Umweg machen.')").includes('绕'),true)
 const cards="[make(['Wǒ xiūxi.','Ich ruhe mich aus.','我体息。']),make(['fūrén','Frau','副人']),make(['bù rào','keinen Umweg','不儿傲']),make(['tǐ','Körper','体息'])]"
 assert.equal(d(`upgrade({cards:${cards},log:{}}).cards.map(c=>c.a).join()`),'我休息。,夫人,不绕,体息')
 assert.equal(d(`(()=>{const x=upgrade({cards:[],log:{}}),y=upgrade({cards:[],log:{}});y.cards=${cards}.map(c=>({...c,t:1,groups:[]}));return merge(x,y).cards[1].a})()`),'夫人')
 console.log('Sprechtexte OK')
}

// Letzte Bewertung zurücknehmen: Termin, Statistik, Markierungen und Runde wie vor dem Fehltipper.
{
 const d=sim('');await wait()
 const state="JSON.stringify([db.cards.map(c=>[c.s,c.pause,c.finishedAt]),db.log,db.counts,Object.values(db.sessions||{}).map(x=>x.events).flat(),queue,total,miss,seen,again,run&&[run.ratings,run.bad]])"
 d('customRound([0,1])');assert.equal(d('undoButton()'),'')
 d("db.cards[0].pause={on:true,day:'2026-01-01',t:5};db.cards[0].revisitAt=9;db.counts[device]={}")
 const before=d(state)
 d('rate(3)');assert(d("undoButton().includes('Zurück')"));assert.notEqual(d(state),before)
 d('undoRating()');assert.equal(d(state),before);assert.equal(d('undoButton()'),'')
 d('undoRating()');assert.equal(d(state),before)
 // Zweite Stufe: „Nochmal“ auf der letzten Karte, danach läuft die Wiederholung.
 d('rate(2)');const mid=d(state)
 d('rate(0)');assert.equal(d('again'),true)
 d('undoRating()');assert.equal(d(state),mid);assert.equal(d('again'),false)
 // Rundenende: Die Runde läuft nach der Rücknahme weiter und lässt sich erneut beenden.
 d('rate(3)');assert.equal(d('run'),null);assert(d("$('app').innerHTML.includes('Letzte Bewertung zurücknehmen')"))
 d('undoRating()');assert.equal(d(state),mid)
 d('rate(2)');assert.equal(d('db.log[today()]'),2)
 // Nach dem Verlassen, nach „Weiter“ und in einer neuen Runde gibt es nichts mehr zurückzunehmen.
 d('home()');assert.equal(d('undoable()'),false)
 d('customRound([0]);rate(0)');assert.equal(d('undoable()'),true);d('next()');assert.equal(d('undoable()'),false)
 d('customRound([0]);rate(2);customRound([1])');assert.equal(d('undoButton()'),'')
 console.log('Bewertung zurücknehmen OK')
}

// Abgleich gebündelt: in der Runde nur lokal, danach einmal; der eigene Stand wird nicht erneut geladen.
{
 const p=sim('Q'),q=sim('Q');await wait();await p('sync()');await q('sync()')
 const repo=repos.get('daten-Q'),count=(kind)=>repo.requests.filter(x=>x===kind+' contents/lernstand.json').length
 repo.requests.length=0
 p('customRound([0,1,2]);rate(2);rate(2)');await wait();p('autoSync()');await wait()
 assert.equal(repo.requests.length,0,'kein Abgleich in der Runde')
 assert.equal(p('JSON.parse(localStorage.getItem(key)).log[today()]'),2)
 assert(p('saveDelay()')>290000);assert.equal(p('syncMark-=400000;saveDelay()'),0)
 p('rate(2)');assert.equal(p('saveDelay()'),10000);p('autoSync()');await wait();assert.equal(repo.requests.length,0)
 p('home()');await wait();assert.equal(count('PUT'),1);assert.equal(p('undoable()'),false)
 await p('sync()');await p('sync()');assert.equal(count('GET'),0,'eigener Stand nicht erneut geladen')
 // Änderungen des anderen Geräts kommen weiter an, auch direkt nach eigenem Schreiben.
 await q('sync()');assert.equal(q('db.log[today()]'),3);assert.equal(count('GET'),1)
 q('customRound([3]);rate(3);home()');await wait();await p('sync()')
 assert.equal(p('db.log[today()]'),4);assert.equal(count('GET'),2)
 // Beide Geräte ändern gleichzeitig: Konflikt, neu lesen, zusammenführen, nichts geht verloren.
 p('customRound([4]);rate(2);home()');q('customRound([5]);rate(2);home()');await wait();await wait()
 await p('sync()');await q('sync()');await p('sync()')
 assert.equal(p('db.log[today()]'),6);assert.equal(q('db.log[today()]'),6);assert.equal(remote('daten-Q').data.log[p('today()')],6)
 // Abgleich mitten in der Runde (Verlassen der App): Die Bewertung ist gesendet und nicht mehr zurücknehmbar.
 p('customRound([6,7]);rate(2)');assert.equal(p('undoable()'),true);await p('sync()');assert.equal(p('undoable()'),false)
 p('undoRating()');assert.equal(p('db.log[today()]'),7)
 // Kennt GitHub kurz nach dem Schreiben nur die alte Fassung, bleibt der eigene Stand gültig.
 const file=repo.file;repo.requests.length=0
 p('ghTag=""');repo.file=p('ghCache.old');assert.equal((await p('ghRead()')).sha,file);repo.file=file
 console.log('Abgleich gebündelt OK')
}

// Doppelte Karten gesammelt zusammenführen (fiktive Daten).
{
 const t=sim('');await wait()
 t(`sync=()=>{};var asked=[];globalThis.confirm=q=>{asked.push(q);return true};globalThis.alerts=[];globalThis.alert=q=>alerts.push(q)
 db=upgrade({cards:[make(['wǒ','ich','我']),make(['wǒ','ich, mich','我']),make(['dàn','aber','但']),make(['dàn','Ei','蛋']),make(['zhōu','Bundesland','州']),make(['zhōu','Woche','州']),make(['tā','sie (weiblich)','他']),make(['tā','sie (Dinge)','他']),make(['kàn','sehen','']),make(['kàn','sehen, lesen','看']),make(['Tā lái.','Er kommt.','他来。']),make(['Tā lái?','Kommt er?','他来？']),make(['mā','Mutter','妈']),make(['má','Hanf','麻'])],log:{}})
 var T=Date.now()-1e6,L='11111111-1111-1111-1111-111111111111',word=(p,d)=>db.cards.find(c=>c.p===p&&c.d===d)
 db.cards.forEach(c=>{c.t=5;c.addedAt=100})
 db.cards[0].s=[{r:2,days:5,due:T+5e8,t:T},{r:2,days:9,due:T+9e8,t:T},null];db.cards[1].s=[{r:1,days:1,due:T+1e8,t:T+50},{r:2,days:3,due:T+3e8,t:T-50},null]
 db.cards[0].star={on:true,t:5};db.cards[0].groups=[L];db.lessons={[L]:{name:'Test',date:5,t:5,related:skillId(db.cards[0]),picks:[]}}
 var before=structuredClone(db),find=(d1,d2)=>duplicates().find(x=>x.cards.map(c=>c.d).join('/')===d1+'/'+d2)`)
 // Gleiche Schriftzeichen allein reichen nicht für ein Häkchen; ohne Sprechtext und bei Klammerzusätzen entscheidet der Mensch.
 assert.equal(t("duplicates().map(x=>x.cards.map(c=>c.d).join('/')+':'+(x.sure?'ja':'nein')).join(' | ')"),'ich/ich, mich:ja | Bundesland/Woche:nein | sie (weiblich)/sie (Dinge):nein | sehen/sehen, lesen:nein | Er kommt./Kommt er?:nein')
 assert.equal(t("twinPick(find('ich','ich, mich')).keep===skillId(db.cards[1])"),true)
 t('audit()')
 assert(t("$('app').innerHTML.includes('1 Paar zusammenführen')&&$('app').innerHTML.includes('Weitere ähnliche Karten')&&!/[\\u3400-\\u9fff]/.test($('app').innerHTML)"))
 // Bewusst getrennt: bleibt gemerkt, auch nach Umbenennen und Abgleich, und lässt sich aufheben.
 t("keepApart(find('Bundesland','Woche').key)")
 assert.equal(t("!!find('Bundesland','Woche')"),false)
 assert(t("$('app').innerHTML.includes('Bewusst getrennt · 1')"))
 assert.equal(t("(()=>{const c=word('zhōu','Woche'),old=structuredClone(c);c.d='Woche, Wochen';rememberHistory(c,old);const r=isApart(c,word('zhōu','Bundesland'));c.d='Woche';delete c.aliases;return r})()"),true)
 assert.equal(t("Object.keys(merge(before,db).apart).length+Object.keys(merge(db,before).apart).length"),2)
 t("var apartDb=structuredClone(db);suggestAgain(Object.keys(db.apart)[0])")
 assert.equal(t("!!find('Bundesland','Woche')"),true)
 assert.equal(t("Object.values(merge(apartDb,db).apart)[0].on||Object.values(merge(db,apartDb).apart)[0].on"),false)
 assert.equal(t("'apart' in merge(before,before)"),false)
 // Sammelknopf: nur Paare mit Häkchen, neueste Bewertung je Richtung, kein Vorrücken im Training.
 t("pickTwin(find('sehen','sehen, lesen').key,{on:true,keep:skillId(word('kàn','sehen'))});mergeChosen()")
 assert.equal(t('asked.length'),1);assert.equal(t('db.cards.length'),12)
 assert(t(`(()=>{const c=word('wǒ','ich, mich');return !word('wǒ','ich')&&c.s[0].days===1&&c.s[1].days===9&&c.star.on&&c.groups.includes(L)&&c.variants.includes('wǒ – ich')&&!revisit(c)&&c.addedAt===100&&db.lessons[L].related===skillId(c)})()`))
 assert(t("word('kàn','sehen').a==='看'&&word('kàn','sehen').variants.includes('kàn – sehen, lesen')"))
 assert.equal(t("merge(before,db).cards.length+'/'+merge(db,before).cards.length"),'12/12')
 // Zurücknehmen: beide Karten wie zuvor, Bewertungen und Markierungen seitdem bleiben.
 t("var later=Date.now()+1000,c=word('wǒ','ich, mich');c.s[2]={r:3,days:7,due:later+7e8,t:later};c.heart={on:true,t:later}")
 await t('undoMerge()')
 assert.equal(t('db.cards.length'),14);assert.equal(t('mergeLog().length'),0)
 assert(t(`(()=>{const a=word('wǒ','ich'),b=word('wǒ','ich, mich');return JSON.stringify(a)===JSON.stringify(before.cards[0])&&b.s[0].days===1&&b.s[1].days===3&&b.s[2].days===7&&b.heart.on&&!b.star&&!b.aliases&&!b.variants&&db.lessons[L].related===skillId(a)&&!db.gone['wǒ|ich']})()`))
 assert.equal(t("word('kàn','sehen').a"),'')
 // Voller Speicher: nichts wird geändert.
 t("var keepLog=saveMergeLog;saveMergeLog=()=>false;mergeChosen();saveMergeLog=keepLog")
 assert.equal(t("db.cards.length+'/'+alerts.length"),'14/1')
 // Drei gleiche Karten in einem Durchgang, danach vollständig zurück.
 t("db=upgrade({cards:['gut','gut, prima','gut, prima, toll'].map(d=>make(['hǎo',d,'好'])),log:{}});twinPicks=new Map();mergeChosen()")
 assert.equal(t("db.cards.map(c=>c.d+':'+c.variants.length).join()"),'gut, prima, toll:2')
 await t('undoMerge()')
 assert.equal(t("db.cards.map(c=>c.d+(c.aliases||c.variants?'!':'')).sort().join('/')"),'gut/gut, prima/gut, prima, toll')
 // „Getrennt lassen“ im Einzelvergleich wird ebenfalls gemerkt.
 t("db=structuredClone(before);leaveApart(12,13)");assert.equal(t('isApart(db.cards[12],db.cards[13])'),true)
 // Mit Abgleich: Das Zurücknehmen gilt auch auf dem zweiten Gerät.
 const p=sim('Z'),q=sim('Z');await wait()
 p("db.cards.push({...make(['wǒ','ich','我']),t:9,groups:[]},{...make(['wǒ','ich, mich','我']),t:9,groups:[]});save()");await wait();p('home()');await p('sync()');await q('sync()')
 const n=p('db.cards.length');assert.equal(q('db.cards.length'),n)
 p('audit();mergeChosen()');await wait();await q('sync()');assert.equal(q('db.cards.length'),n-1)
 await p('undoMerge()');await wait();assert.equal(p('db.cards.length'),n)
 await q('sync()');await q('sync()');await p('sync()')
 assert.equal(q('db.cards.length')+'/'+p('db.cards.length')+'/'+remote('daten-Z').data.cards.length,[n,n,n].join('/'))
 console.log('Doppelte Karten OK')
}
{
 // Menüs ••• und ＋: Die Fläche dahinter schließt sie ohne Auswahl.
 const t=sim('M');await wait()
 for(const [html,n] of [["runBar(1,5,cardMenu(0))",1],["wordNav(1)",2]]){
  assert.equal(t(html+".split('</summary>'+menuShade+'<div class=').length-1"),n)
 }
 assert.equal(t("runBar(1,5,'').includes('menuShade')"),false)
 assert.equal(t("(()=>{let f=0;const el={open:true,querySelector:()=>({focus(){f++}})};shutMenu(el);return el.open+'/'+f})()"),'false/1')
 console.log('Menüs schließen OK')
}
{
 // Ansicht: hell bleibt unverändert, jede Farbe hat einen dunklen Wert, Schrift bleibt lesbar.
 const {themed,dark}=(await import('./farben.cjs')).default
 const html=fs.readFileSync('dist/index.html','utf8'),css=html.split('<style>')[1].split('</style>')[0]
 const [,light,night]=css.match(/^:root\{color-scheme:light;([^}]*)\}html\.dark\{color-scheme:dark;([^}]*)\}/)
 const table=s=>new Map(s.split(';').map(x=>x.split(':'))),day=table(light),moon=table(night)
 assert.deepEqual([...day.keys()],[...moon.keys()])
 for(const [,name] of css.matchAll(/var\((--(?:bg|fg|line)-\w+)\)/g))assert(day.has(name),name)
 const back=themed('a:hover{color:white;background:#e5efeb url("data:x%2308685e");border:1px solid #DFE8E4;box-shadow:0 1px 2px #10302b22}#add{fill:#fff}')
 const values=table(back.match(/:root\{color-scheme:light;([^}]*)/)[1])
 assert.equal(back.split('\n')[1].replace(/var\((--[\w-]+)\)/g,(_,n)=>values.get(n)),'a:hover{color:#ffffff;background:#e5efeb url("data:x%2308685e");border:1px solid #dfe8e4;box-shadow:0 1px 2px #10302b22}#add{fill:#ffffff}')
 const lum=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)
 const contrast=(x,y)=>{const [p,q]=[lum(x),lum(y)].sort((a,b)=>b-a);return (p+.05)/(q+.05)}
 for(const [name,value] of moon)if(name.startsWith('--fg-'))for(const ground of ['ffffff','f5f7f3','e5efeb','dff1ed'])assert(contrast(value.slice(1),dark('bg',ground))>=4.5,name+' auf '+ground)
 assert(contrast('ffffff',dark('bg','08685e'))>=4.5)
 // Auswahl je Gerät, Voreinstellung hell, „Wie das Gerät“ folgt dem System.
 const script=html.split('<script id="themeStart">')[1].split('</script>')[0]
 const look=(saved,system)=>{let on;let bar='';vm.runInNewContext(script,{localStorage:{getItem:()=>saved},matchMedia:()=>({matches:system}),document:{documentElement:{classList:{toggle:(_,v)=>on=v}},querySelector:()=>({setAttribute:(_,v)=>bar=v})}});return on+bar}
 assert.equal(look(null,true),'false#f6f8f6');assert.equal(look('dark',false),'true#0e1614')
 assert.equal(look('auto',true),'true#0e1614');assert.equal(look('auto',false),'false#f6f8f6')
 const t=sim('');await wait()
 t("var themeRuns=0;applyTheme=()=>themeRuns++;prefDisplay()");assert.match(t("$('app').innerHTML"),/Ansicht<select.*Hell.*Dunkel.*Wie das Gerät/)
 const before=t('JSON.stringify(db)');t("saveOption('size','large')");assert.equal(t('themeRuns'),0)
 t("saveOption('theme','dark');preferences()");assert.equal(t('themeRuns'),1)
 assert.match(t("$('app').innerHTML"),/Dunkel · Schrift Größer/);assert.equal(t('JSON.stringify(db)'),before)
 console.log('Dunkle Ansicht OK')
}
