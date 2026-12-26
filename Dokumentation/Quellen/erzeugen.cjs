// Erzeugt die Bilder der Bedienungsanleitung und beide PDFs. Aufruf: node Dokumentation/Quellen/erzeugen.cjs [--nur-pdf]
// Braucht Playwright mit Chromium und Pandoc. Der Lernstand in den Bildern ist erfunden.
const fs=require('fs'),http=require('http'),path=require('path'),{execFileSync}=require('child_process'),{pathToFileURL}=require('url')
const {chromium}=require('playwright')
const docs=path.join(__dirname,'..'),repo=path.join(docs,'..'),dist=path.join(repo,'app/dist'),pics=path.join(docs,'Bilder')
const demo=JSON.parse(fs.readFileSync(path.join(__dirname,'beispieldaten.json'),'utf8'))

async function shots(browser){
 execFileSync(process.execPath,[path.join(repo,'app/build.cjs')],{stdio:'inherit'})
 const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.txt':'text/plain; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.mp3':'audio/mpeg'}
 const server=http.createServer((q,r)=>{
  let f=path.join(dist,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith(path.sep))f+='index.html'
  if(!f.startsWith(dist)||!fs.existsSync(f)){r.writeHead(404);return r.end()}
  r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)
 })
 await new Promise(done=>server.listen(0,done))
 const ctx=await browser.newContext({viewport:{width:390,height:780},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'de-DE',timezoneId:'Europe/Berlin',serviceWorkers:'block'})
 const p=await ctx.newPage()
 p.on('pageerror',e=>{throw e})
 const at=(d,h)=>p.clock.setFixedTime(new Date(`2026-12-${String(d).padStart(2,'0')}T${h}:05:00+01:00`))
 await p.clock.install({time:new Date('2026-12-01T18:00:00+01:00')})
 await p.goto('http://localhost:'+server.address().port+'/')
 await p.waitForFunction(()=>typeof db!=='undefined'&&db.cards.length)
 // Ton stumm schalten, KI-Stimme A wählen, erfundene Lektion anlegen und drei Wochen üben.
 await p.evaluate(words=>{
  playSpeech=()=>{};saveOption('voice','ai:A');saveOption('allowRemote','yes');saveOption('lastExport',String(Date.now()))
  const id=newGroup('Reise und Alltag',true)
  for(const [p,d,a] of words)db.cards.push({...make([p,d,a]),t:Date.now(),groups:[id],addedAt:Date.now()})
  db.lessons[id].summary={fresh:words.length,known:0};save()
 },demo.woerter)
 let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 for(let day=1;day<=23;day++){
  if([6,13].includes(day))continue
  await at(day,day===23?'08':'18')
  await p.evaluate(list=>{
   startRun()
   for(const r of list){
    const t=dailyPlan().tasks[0]||orderedCards([0,1,2]).map(x=>({i:x.i,m:x.modes[0]}))[0]
    if(t){recordRating(t,r<.1?0:r<.25?1:r<.85?2:3);bucket().time+=16000}
   }
   finishRun()
  },Array.from({length:day===23?7:14},rnd))
 }
 await p.evaluate(()=>{for(const c of db.cards.slice(14,17))c.tutor={on:true,t:Date.now()};save();home()})
 const shot=async(name,action,top)=>{
  await p.evaluate(action)
  if(top)await p.evaluate(t=>{const el=[...document.querySelectorAll('h1,h2,h3,label')].find(e=>e.innerText?.trim().startsWith(t));scrollTo(0,el.getBoundingClientRect().top+scrollY-90)},top)
  await p.waitForTimeout(500)
  await p.screenshot({path:path.join(pics,name+'.png')});console.log('Bild',name)
 }
 await shot('heute','home()')
 await shot('stapel','home()','Dein Stapel')
 await shot('karte',"queue=[{i:4,m:0,kind:0},{i:13,m:1,kind:0},{i:18,m:2,kind:3}];total=3;miss=[];seen=0;again=false;mode=-2;startRun();card(true)")
 await shot('ueben','run=null;topMenu();practice()')
 await shot('audiomodus','audioSettings()')
 await shot('wort',"topMenu();showLibrary();search('kafei');document.querySelectorAll('.wordList details')[1].open=true")
 await shot('import',`imports();$('raw').value=${JSON.stringify(demo.import)};preview()`)
 await p.waitForSelector('#confirmList');await shot('import','0','Als eigene Lektion')
 await shot('text',`for(const l of Object.values(db.lessons))if(l.name==='Reise und Alltag')l.text='${demo.text.id}';textAdd(${JSON.stringify(JSON.stringify(demo.text))});textSel={i:3,a:2,b:3};textPick('${demo.text.id}');scrollTo(0,document.querySelector('.txLegend').getBoundingClientRect().top+scrollY-110)`)
 await shot('tutor','topMenu();planner()')
 await shot('erfolge',"stats();[...document.querySelectorAll('.seg button')].find(b=>/Erfolge/.test(b.innerText)).click()",'Meilensteine')
 await shot('einstellungen','topMenu();preferences()')
 await shot('dunkel',"saveOption('theme','dark');topMenu();home()")
 await p.evaluate("saveOption('theme','')")
 await shot('stimmen','prefSound()')
 await shot('sicherungen','vault()','Auf dem Gerät speichern')
 // Nur für die Ansicht der Schaltflächen eine Verbindung simulieren. Kein Zugriff auf GitHub.
 await shot('ki-audio',`{const original=ghConfig
  try{ghConfig=()=>({});prefAudio();statusText('Synchronisiert · 08:05')}
  finally{ghConfig=original}}`)
 await ctx.close();server.close()
}

const css=fs.readFileSync(path.join(__dirname,'druck.css'),'utf8')
async function pdf(browser,source,target,kind,title){
 const md=fs.readFileSync(path.join(docs,source),'utf8')
 const [,stand]=md.match(/Stand ([^.]+\.[^.]+\.\d{4}, App-Version \d+)/)
 const body=execFileSync('pandoc',['-f','gfm','-t','html5','--wrap=none'],{input:md,encoding:'utf8',cwd:docs})
 const tmp=path.join(docs,'.druck.html')
 // Verweise auf Nachbardateien führen im PDF zur Fassung auf GitHub.
 const html=body.replace(/<p>Stand [^.]+\.[^.]+\.\d{4}, App-Version \d+\. /,'<p>').replace(/href="(?!https?:|#)([^"]+)"/g,'href="https://github.com/wahrkraft/manman-lai/blob/main/Dokumentation/$1"')
  .replace(/<h1[^>]*>.*?<\/h1>/s,`<header class="cover"><img src="../app/icons/icon.svg" alt=""><div><h1>${title}</h1><p>Mànmàn lái · Stand ${stand}</p></div></header>`)
 fs.writeFileSync(tmp,`<!doctype html><html lang="de"><meta charset="utf-8"><title>Mànmàn lái | ${title}</title><style>${css}</style><body class="${kind}">${html}</body></html>`)
 try{
  const p=await browser.newPage();await p.goto(pathToFileURL(tmp).href);await p.evaluate(()=>document.fonts.ready)
  const line='font:7.5pt Inter,Arial,sans-serif;color:#5d7470;width:100%;padding:0 16mm;display:flex;justify-content:space-between'
  await p.pdf({path:path.join(docs,target),format:'A4',printBackground:true,preferCSSPageSize:true,displayHeaderFooter:true,outline:true,tagged:true,headerTemplate:'<span></span>',footerTemplate:`<div style="${line}"><span>Mànmàn lái · ${title} · ${stand.split(', ')[1]}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`})
  await p.close();console.log('PDF',target)
 }finally{fs.rmSync(tmp,{force:true})}
}
;(async()=>{
 const browser=await chromium.launch()
 try{
  if(!process.argv.includes('--nur-pdf')){fs.mkdirSync(pics,{recursive:true});await shots(browser)}
  await pdf(browser,'Bedienungsanleitung.md','Bedienungsanleitung.pdf','manual','Bedienungsanleitung')
  await pdf(browser,'Technik.md','Technische-Dokumentation.pdf','tech','Technische Dokumentation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
