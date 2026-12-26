// Baut die statische Seite für GitHub Pages nach dist/.
const fs=require('fs'),path=require('path'),read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const {themed}=require('./farben.cjs')
const out=path.join(__dirname,'dist')
const lines=JSON.parse(read('kokoro/lines.json'))
const readings=JSON.parse(read('kokoro/pinyin.json'))
if(lines.length!==readings.length||readings.some(p=>!p))throw Error('Lesarten der festen Aufnahmen prüfen')
const modules=['layout','care','doppelte','tone','personal','PLAYBACK','menus','design','home','settings','vault','single','studio','coach','memory','planner','tutor','daily','undo','lessons','wortschatz','convert','importer','word','texte','beispiel','stats','motivation','audio','github','sync']
const playback=read('recordings.js').replace('KOKORO_LINES',()=>JSON.stringify(lines)).replace('KOKORO_PINYIN',()=>JSON.stringify(readings))
const styles=['care','single','studio','planner','daily','lessons','stats','design','layout','texte','beispiel','motivation','doppelte'].map(n=>read(n+'.css')).join('')
const script='/*'+read('FSRS-LICENSE.txt')+'*/\n'+read('fsrs.js')+'\n;/*'+read('ZIP-LICENSE.txt')+'*/\n'+read('zip.js')+'\n;'+modules.map(n=>n==='PLAYBACK'?playback:read(n+'.js')).join('\n')+'\ninit()\n</script>'
let html=read('index.html').replace(/<style>([\s\S]*?)<\/style>/,(_,css)=>'<style>'+themed(css+styles,read('dunkel.css'))+'</style>').replace(/init\(\)\r?\n<\/script>/,()=>script)
if(!html.includes('function sync()')||!html.includes('function ghConfig()'))throw Error('Build unvollständig')
// Alle Module teilen sich ein Skript: Eine zweite Funktion mit gleichem Namen würde die erste still ersetzen.
const own=[read('index.html').split('<script>')[1],...modules.map(n=>n==='PLAYBACK'?playback:read(n+'.js'))].join('\n')
const names=[...own.matchAll(/^(?:async )?function\*? ?([\w$]+)/gm)].map(m=>m[1]),twice=[...new Set(names.filter((n,i)=>names.indexOf(n)!==i))]
if(twice.length)throw Error('Funktion mehrfach definiert: '+twice.join(', '))
new Function(html.split('<script>')[1].split('</script>')[0])
fs.rmSync(out,{recursive:true,force:true})
fs.mkdirSync(path.join(out,'voice/1'),{recursive:true})
fs.writeFileSync(path.join(out,'index.html'),html)
const [terms,pairs]=read('model.txt').replaceAll('\r','').split('\n#\n')
fs.writeFileSync(path.join(out,'mandarin-v1.txt'),terms+'\n'+read('lexikon-ergaenzung.txt').replaceAll('\r','').trim()+'\n#\n'+pairs)
for(const v of 'ABCD')for(let i=0;i<lines.length;i++)fs.copyFileSync(path.join(__dirname,'kokoro',v+i+'.mp3'),path.join(out,'voice/1',v+i+'.mp3'))
fs.cpSync(path.join(__dirname,'icons'),path.join(out,'icons'),{recursive:true})
fs.copyFileSync(path.join(__dirname,'manifest.webmanifest'),path.join(out,'manifest.webmanifest'))
fs.writeFileSync(path.join(out,'.nojekyll'),'')
// Offline-Start: Service Worker mit allen Dateien des Builds; die Prüfsumme macht jede Veröffentlichung zu einer neuen Version.
const files=[];(function walk(dir,rel){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const r=rel+e.name;if(e.isDirectory())walk(path.join(dir,e.name),r+'/');else if(!e.name.startsWith('.'))files.push(r)}})(out,'')
files.sort()
const hash=require('crypto').createHash('sha256');for(const f of files)hash.update(f).update(fs.readFileSync(path.join(out,f)))
fs.writeFileSync(path.join(out,'sw.js'),read('sw.js').replace("'manman-VERSION'","'manman-"+hash.digest('hex').slice(0,12)+"'").replace('FILES_LIST',()=>JSON.stringify(['./',...files])))
console.log('dist/ gebaut ·',(html.length/1024).toFixed(0),'KB HTML ·',lines.length*4,'MP3s')
