// Baut die statische Seite für GitHub Pages nach dist/.
const fs=require('fs'),path=require('path'),read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const out=path.join(__dirname,'dist')
const lines=JSON.parse(read('kokoro/lines.json'))
const modules=['care','tone','personal','PLAYBACK','menus','design','vault','single','studio','coach','memory','planner','tutor','daily','lessons','convert','importer','word','stats','audio','github','sync']
const playback=read('recordings.js').replace('KOKORO_LINES',()=>JSON.stringify(lines))
const styles=['care','single','studio','planner','daily','lessons','stats','design'].map(n=>read(n+'.css')).join('')
const script='/*'+read('FSRS-LICENSE.txt')+'*/\n'+read('fsrs.js')+'\n;/*'+read('ZIP-LICENSE.txt')+'*/\n'+read('zip.js')+'\n;'+modules.map(n=>n==='PLAYBACK'?playback:read(n+'.js')).join('\n')+'\ninit()\n</script>'
let html=read('index.html').replace('</style>',()=>styles+'</style>').replace(/init\(\)\r?\n<\/script>/,()=>script)
if(!html.includes('function sync()')||!html.includes('function ghConfig()'))throw Error('Build unvollständig')
new Function(html.split('<script>')[1].split('</script>')[0])
fs.rmSync(out,{recursive:true,force:true})
fs.mkdirSync(path.join(out,'voice/1'),{recursive:true})
fs.writeFileSync(path.join(out,'index.html'),html)
fs.writeFileSync(path.join(out,'mandarin-v1.txt'),read('model.txt').replaceAll('\r',''))
for(const v of 'ABCD')for(let i=0;i<lines.length;i++)fs.copyFileSync(path.join(__dirname,'kokoro',v+i+'.mp3'),path.join(out,'voice/1',v+i+'.mp3'))
fs.writeFileSync(path.join(out,'.nojekyll'),'')
console.log('dist/ gebaut ·',(html.length/1024).toFixed(0),'KB HTML ·',lines.length*4,'MP3s')
