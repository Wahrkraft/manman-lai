// Texte: Transkripte aus Claude (JSON-Textblock) lesen, hören, Wörter und Sätze auswählen
// und als Lektion übernehmen. Texte liegen getrennt vom Lernstand (localStorage „manman-texte“)
// und werden im Daten-Repository unter texte/<id>.json abgeglichen. Die Lernliste bleibt auf dem Gerät.
const textKey='manman-texte'
let textCache=null,textBusy=false,textPending='',textSel=null,textPlay=null,textQ=null
function textStore(){
 if(!textCache){try{textCache=JSON.parse(localStorage.getItem(textKey)||'{}')||{}}catch{textCache={}}}
 return textCache
}
function textSave(){
 try{localStorage.setItem(textKey,stringify(textStore()));return true}
 catch{if($('msg'))$('msg').textContent='Der Text konnte im Browser nicht gespeichert werden. Prüfe den freien Speicher.';return false}
}
// Schlüssel für Bedeutungen: kleingeschriebenes Pinyin mit Tonzeichen, einfache Leerzeichen, ohne Satzzeichen.
function glossKey(s){
 return String(s||'').normalize('NFC').toLowerCase().replace(/[’‘`´]/g,"'").replace(/[^\p{L}\p{M}' ]+/gu,' ').replace(/\s+/g,' ').replace(/^'+|'+$/g,'').trim()
}
function trimEdges(s){return String(s).normalize('NFC').replace(/^[^\p{L}\p{M}]+|[^\p{L}\p{M}]+$/gu,'')}
// Findet alle vollständigen JSON-Objekte im eingefügten Text, auch mit Codeblöcken und Begleittext.
function jsonBlocks(raw){
 const out=[];let depth=0,start=-1,str=false,skip=false
 for(let i=0;i<raw.length;i++){
  const ch=raw[i]
  if(str){if(skip)skip=false;else if(ch==='\\')skip=true;else if(ch==='"')str=false;continue}
  if(ch==='"'&&depth){str=true;continue}
  if(ch==='{'){if(!depth)start=i;depth++}
  else if(ch==='}'&&depth){depth--;if(!depth)out.push(raw.slice(start,i+1))}
 }
 return out
}
function slug(s){return norm(String(s||'')).replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'text'}
function checkPart(o){
 if(!o||typeof o!=='object'||!Array.isArray(o.zeilen))throw Error('Das ist kein Textblock für Mànmàn lái. Es fehlen die Zeilen.')
 const titel=String(o.titel||'').trim().slice(0,80)
 if(!titel)throw Error('Dem Textblock fehlt ein Titel.')
 if(han.test(titel))throw Error('Der Titel darf keine chinesischen Schriftzeichen enthalten.')
 const id=/^[a-z0-9-]{1,60}$/.test(o.id||'')?o.id:slug(titel)
 const teil=Number.isInteger(o.teil)&&o.teil>0?o.teil:1,teile=Math.min(50,Math.max(teil,Number.isInteger(o.teile)?o.teile:1))
 if(teil>50)throw Error('Ein Text kann höchstens 50 Teile haben.')
 if(!o.zeilen.length)throw Error('Der Textblock enthält keine Zeilen.')
 if(o.zeilen.length>2000)throw Error('Bitte teile den Text in kleinere Teile.')
 const zeilen=o.zeilen.map((z,n)=>{
  if(!Array.isArray(z))throw Error(`Zeile ${n+1} hat das falsche Format.`)
  const s=String(z[0]??'').trim().slice(0,40),p=String(z[1]??'').trim(),d=String(z[2]??'').trim(),h=String(z[3]??'').trim()
  if(!p||!d)throw Error(`Zeile ${n+1}: Pinyin oder Deutsch fehlt.`)
  if(han.test(s+p+d))throw Error(`Zeile ${n+1}: Chinesische Schriftzeichen gehören nur in die vierte Spalte.`)
  const line=[s,p,d,han.test(h)?h:'']
  if(z[4]&&typeof z[4]==='object'&&!Array.isArray(z[4])){
   const ctx={}
   for(const [k,v] of Object.entries(z[4]))if(glossKey(k)&&typeof v==='string'&&v.trim()&&!han.test(v))ctx[glossKey(k)]=v.trim()
   if(Object.keys(ctx).length)line.push(ctx)
  }
  return line
 })
 const glossar={}
 if(o.glossar&&typeof o.glossar==='object')for(const [k,v] of Object.entries(o.glossar)){
  const key=glossKey(k),x=Array.isArray(v)?v:[v]
  const d=String(x[0]??'').trim(),h=String(x[1]??'').trim(),form=String(x[2]??'').trim()
  if(!key||!d||han.test(d))continue
  glossar[key]=[d,han.test(h)?h:'',form&&!han.test(form)?form:'']
 }
 const auswahl=Array.isArray(o.auswahl)?o.auswahl.filter(x=>typeof x==='string').map(x=>/^#\d+$/.test(x.trim())?x.trim():glossKey(x)).filter(Boolean):[]
 const text=s=>typeof s==='string'&&!han.test(s)?s.trim().slice(0,4000):''
 const sprecher={}
 if(o.sprecher&&typeof o.sprecher==='object')for(const [k,v] of Object.entries(o.sprecher))if(['w','m'].includes(v)&&!han.test(k))sprecher[k.replace(/\?+$/,'').trim().slice(0,40)]=v
 return {id,titel,quelle:text(o.quelle).slice(0,300),anmerkung:text(o.anmerkung),teil,teile,zeilen,glossar,auswahl,sprecher}
}
function textLines(t){
 const out=[]
 for(const n of Object.keys(t.teile).map(Number).sort((a,b)=>a-b))
  for(const [s,p,d,h,ctx] of t.teile[n].zeilen)out.push({s,p,d,h,ctx,teil:n})
 return out
}
function textGloss(t){
 const g={}
 for(const n of Object.keys(t.teile).map(Number).sort((a,b)=>a-b))Object.assign(g,t.teile[n].glossar)
 return g
}
function textMissing(t){
 const out=[]
 for(let n=1;n<=t.gesamt;n++)if(!t.teile[n])out.push(n)
 return out
}
// Wörter einer Pinyin-Zeile. Nur Wörter mit Buchstaben sind auswählbar.
function textTokens(p){return p.split(/\s+/).filter(Boolean).map(w=>({w,ok:/[\p{L}]/u.test(w)}))}
// Eintrag für einen Ausschnitt der Zeile i, Wörter a bis b (Indizes der Wörter).
function textEntry(t,i,a,b){
 const L=textLines(t)[i];if(!L)return null
 const toks=textTokens(L.p),ok=toks.map((x,j)=>x.ok?j:-1).filter(j=>j>=0)
 const full=a<=ok[0]&&b>=ok.at(-1)
 const raw=toks.slice(a,b+1).map(x=>x.w).join(' '),key=glossKey(raw)
 const g=textGloss(t)[key],ctx=L.ctx?.[key]
 let p=full?L.p:trimEdges(raw)
 if(!full&&g?.[2])p=g[2]
 // Großschreibung nur durch Satzanfang: klein schreiben. Eigennamen bringen ihre Schreibung im Glossar mit.
 else if(!full&&(g||a===ok[0]||/[:.!?…]$/.test(toks[a-1]?.w||''))&&/^\p{Lu}\p{Ll}/u.test(p))p=p[0].toLocaleLowerCase('de')+p.slice(1)
 return {p,d:ctx||(full?L.d:g?.[0]||''),a:full?L.h:g?.[1]||'',key:full?'#'+L.p:key}
}
// Dasselbe Wort: gleiches Pinyin und gleiche Schriftzeichen im Sprechtext. Fehlt einer Seite der Sprechtext,
// entscheidet die Bedeutung; ohne Bedeutung genügt das Pinyin. So bleiben dàn „aber“ und dàn „Ei“ getrennt.
function sameEntry(a,b){
 if(glossKey(a.p)!==glossKey(b.p))return false
 const x=exHan(a.a),y=exHan(b.a),d=glossKey(a.d),g=glossKey(b.d)
 return d===g||(x&&y?x===y:!d||!g||sameWord(a,b))
}
function addEntry(t,e,on=true){
 t.liste??=[]
 const old=t.liste.find(x=>sameEntry(x,e))
 if(old){old.on=on||old.on;if(!old.d&&e.d)old.d=e.d;if(!old.a&&e.a)old.a=e.a;return old}
 const item={p:e.p,d:e.d||'',a:e.a||'',on}
 t.liste.push(item);return item
}
// Schon geübt: Eine Karte mit demselben Wort wurde mindestens einmal bewertet oder ist als beherrscht markiert.
// Karten, die nur in einer noch nicht geübten Lektion stehen, zählen nicht. „hěn“ plus geübtes Wort gilt als geübt.
// Haben beide Seiten Schriftzeichen, entscheiden diese (gleich klingende Wörter bleiben getrennt), sonst das Pinyin.
function practisedCheck(){
 const pin=s=>glossKey(String(s||'').replace(/\([^)]*\)/g,' ')).replace(/[ ']/g,'')
 const byHan=new Set(),byPin=new Set(),bare=new Set()
 for(const c of db.cards){
  if(!c.s.some(Boolean)&&!flagged(c,'known'))continue
  const h=exHan(c.a),k=pin(c.p)
  if(h)byHan.add(h)
  if(k){byPin.add(k);if(!h)bare.add(k)}
 }
 const has=(p,h)=>{const k=pin(p);return h?byHan.has(h)||bare.has(k):byPin.has(k)}
 return e=>{
  const p=glossKey(e.p),h=exHan(e.a)
  return has(p,h)||p.startsWith('hěn ')&&has(p.slice(4),h.replace(/^很/,''))
 }
}
// Vorschläge aus Claude: Schlüssel aus dem Glossar oder „#n“ für die ganze Zeile n dieses Teils.
// Bereits geübte Wörter kommen gar nicht erst in die Lernliste.
function suggest(t,part){
 const practised=practisedCheck(),offer=e=>{if(!practised(e))addEntry(t,e)}
 const all=textLines(t),first=all.findIndex(L=>L.teil===part.teil),g=textGloss(t)
 for(const x of part.auswahl){
  if(x.startsWith('#')){
   const i=first+Number(x.slice(1))-1,L=all[i]
   if(L&&L.teil===part.teil){const ok=textTokens(L.p).map((y,j)=>y.ok?j:-1).filter(j=>j>=0);offer(textEntry(t,i,ok[0],ok.at(-1)))}
  }else if(g[x])offer({p:g[x][2]||x,d:g[x][0],a:g[x][1]})
 }
}
function addPart(part){
 const all=textStore()
 let t=all[part.id]
 if(t?.removed)t=null
 if(!t)t=all[part.id]={id:part.id,titel:part.titel,quelle:part.quelle,anmerkung:'',teile:{},gesamt:part.teile,t:Date.now(),liste:[]}
 // eigen: hier geänderte Teile mit ihrer letzten gemeinsamen Fassung. Fehlt es bei „dirty“ (vor Version 56), gelten alle Teile als geändert.
 if(!t.dirty)t.eigen={teile:{},sprecher:{}}
 const before=t.teile[part.teil]
 if(t.eigen){
  if(!(part.teil in t.eigen.teile))t.eigen.teile[part.teil]=before?stringify(before):''
  Object.assign(t.eigen.sprecher,part.sprecher)
  if(t.titel!==part.titel)t.eigen.titel=part.titel
  if(part.quelle&&t.quelle!==part.quelle)t.eigen.quelle=part.quelle
 }
 t.teile[part.teil]={zeilen:part.zeilen,glossar:part.glossar,auswahl:part.auswahl,anmerkung:part.anmerkung}
 t.gesamt=Math.max(t.gesamt,part.teile,part.teil);t.titel=part.titel;if(part.quelle)t.quelle=part.quelle
 t.sprecher={...t.sprecher,...part.sprecher}
 t.t=Date.now();t.dirty=true
 suggest(t,part)
 return t
}
function textAdd(raw){
 const note=$('txNote'),done=[],errors=[]
 if(raw.length>3000000){note.textContent='Der eingefügte Text ist zu groß. Bitte füge die Teile einzeln ein.';return []}
 const blocks=jsonBlocks(raw)
 if(!blocks.length){note.textContent='Kein Textblock gefunden. Kopiere den ganzen Block aus Claude, beginnend mit { und endend mit }.';return []}
 for(const b of blocks){
  try{done.push(addPart(checkPart(JSON.parse(b))))}
  catch(e){errors.push(e instanceof SyntaxError?'Der Textblock ist unvollständig. Kopiere ihn bitte noch einmal ganz.':e.message)}
 }
 if(done.length&&textSave()){setTimeout(textSync,0);textView(done.at(-1).id);if(errors.length)$('msg').textContent=errors.join(' ')}
 else if(errors.length)note.textContent=errors.join(' ')
 return done
}
async function textFile(el){
 const file=el.files[0];if(!file)return
 try{$('txRaw').value=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());textAdd($('txRaw').value)}
 catch{$('txNote').textContent='Die Datei konnte nicht gelesen werden. Speichere sie bitte als UTF-8.'}
 finally{el.value=''}
}
const textLesson=id=>lessons().find(([,l])=>l.text===id)
// Lektion des Textes, der gerade in der Importvorschau liegt.
function textTarget(){return textPending&&textStore()[textPending]?textLesson(textPending):undefined}
// Prüft, ob ein Eintrag schon als Karte in der Lektion dieses Textes ist, auch mit einer beim Zusammenführen gemerkten Übersetzung.
function textKnown(id){
 const l=textLesson(id),cards=l?db.cards.filter(c=>inGroup(c,l[0])):[]
 return e=>cards.some(c=>sameEntry(c,e)||(c.variants||[]).includes(e.p+' – '+e.d))
}
function texts(){
 const all=Object.values(textStore()).filter(t=>!t.removed).sort((a,b)=>b.t-a.t)
 page(texts,1,`${wordNav(3)}<section class="panel"><h2>Text einfügen</h2>
 <p>Füge den Textblock aus Claude ein. Bei langen Gesprächen kommt jeder Teil einzeln, die App setzt sie zusammen.</p>
 <textarea id="txRaw" aria-label="Textblock" placeholder="{ &quot;manman&quot;: &quot;text&quot;, … }"></textarea>
 <div class="row"><button class="primary" onclick="textAdd($('txRaw').value)">Text übernehmen</button><label class="file">Datei öffnen<input hidden type="file" accept=".json,.txt" onchange="textFile(this)"></label></div>
 <p id="txNote" role="status"></p></section>
 <div id="txSync" role="status">${textSyncBox()}</div>
 ${all.length?`<section class="panel lessonList">${all.map(t=>{const n=textLines(t).length,miss=textMissing(t),l=textLesson(t.id)
  return `<button class="lessonRow" onclick="textView('${t.id}')"><span><b>${esc(t.titel)}</b><small>${n} Zeilen${miss.length?' · Teil '+miss.join(', ')+' fehlt':''}${l?' · Lektion angelegt':''}${(t.liste||[]).some(e=>e.on)?' · '+t.liste.filter(e=>e.on).length+' in der Lernliste':''}</small></span></button>`}).join('')}</section>`:''}
 <details class="panel"><summary>So entsteht ein Text</summary><p>Gib Claude einen chinesischen Text, ein deutsches oder ein Pinyin-Gespräch und bitte um ein Transkript für Mànmàn lái. Claude liefert die Word-Datei und einen Textblock. Hier liest und hörst du das Gespräch, tippst Wörter an und übernimmst deine Auswahl als Lektion. Wörter, die du schon geübt hast, stehen nicht in den Vorschlägen.</p><p>Texte werden über GitHub zwischen deinen Geräten abgeglichen, getrennt vom Lernstand. Die Lernliste eines Textes bleibt auf dem jeweiligen Gerät.</p></details>`)
 setTimeout(textSync,0)
}
function speakerLabel(s,right){
 if(!s)return ''
 return '<b>'+esc(right?s:s.replace(/\?+$/,''))+'</b> · '
}
// Markierung beim Lesen: Wörter, die in einer Lektion dieses Textes stehen, an jeder Stelle des Textes. Liefert je Zeile
// eine Map vom Wortindex zu „known“ (eigene Karte) oder „part“ (nur als Teil einer Wendung oder eines Satzes).
const textEndings={le:'了',guo:'过',zhe:'着',men:'们'}
// Silben eines Worts, also Schriftzeichen im Sprechtext h. Lateinische Wörter (BBC) stehen dort unverändert.
function textSyllables(w,h){
 const s=textFold(glossKey(w))
 if(!s||!/[\u0300-\u036f]/.test(w.normalize('NFD'))&&h.toLowerCase().includes(s))return 0
 return (s.match(/[aeiou]+/g)?.length||(/^h?(n|ng|m)$/.test(s)?1:0))+(/[^e']r$/.test(s)&&h.includes('儿')?1:0)
}
function textMarks(t){
 const pin=s=>glossKey(String(s||'').replace(/\([^)]*\)/g,' ')).replace(/[ ']/g,'')
 const ids=lessons().filter(([,l])=>l.text===t.id).map(([k])=>k),terms=new Map(),lines=textLines(t),out=lines.map(()=>new Map())
 const add=(map,k,h)=>{if(k)map.set(k,(map.get(k)||new Set()).add(h))}
 for(const c of db.cards)if(ids.some(k=>inGroup(c,k)))add(terms,pin(c.p),exHan(c.a))
 if(!terms.size)return out
 // Steht im Text eine andere Form als auf der Karte, führt das Glossar dorthin.
 for(const [key,[,h,form]] of Object.entries(textGloss(t))){
  const at=form&&terms.get(pin(form)),x=exHan(h)
  if(at&&(!x||at.has('')||at.has(x)))add(terms,pin(key),x)
 }
 const rows=lines.map(L=>{
  const toks=textTokens(L.p),words=toks.map(x=>x.ok?pin(x.w):''),h=exHan(L.h),at=[0]
  // Ein Schriftzeichen je Silbe: Geht die Rechnung auf, ist zu jedem Wort die Stelle im Sprechtext bekannt.
  toks.forEach((x,j)=>at.push(at[j]+(x.ok?textSyllables(x.w,L.h||''):0)))
  return {words,h,at,exact:!!h&&at.at(-1)===h.length}
 })
 // Alle Stellen der gesuchten Begriffe, die höchstens „span“ Wörter umfassen.
 const find=(map,span)=>{
  const longest=Math.max(0,...[...map.keys()].map(k=>k.length))+3,hits=new Map(),found=[]
  const put=(k,x)=>{if(map.has(k))hits.set(k,[...(hits.get(k)||[]),x])}
  rows.forEach(({words,h,at,exact},i)=>{
   for(let a=0;a<words.length;a++){
    if(!words[a])continue
    let k=''
    for(let b=a;b<words.length&&b<a+span&&k.length<=longest;b++){
     k+=words[b];if(!words[b])continue
     const part=exact?h.slice(at[a],at[b+1]):h
     put(k,{i,a,b,h:part,exact})
     // Angehängtes -le, -guo, -zhe, -men: qùle enthält qù. Einsilbiges mit -men (wǒmen) ist ein eigenes Wort.
     const end=words[b].match(/^.+?(le|guo|zhe|men)$/)?.[1]
     if(end&&exact&&!map.has(k)&&part.endsWith(textEndings[end])&&(end!=='men'||part.length>2)&&!/^[除为]了$/.test(part))
      put(k.slice(0,-end.length),{i,a,b,h:part.slice(0,-1),exact})
    }
   }
  })
  for(const [k,all] of hits)for(const want of map.get(k)){
   // Gleich klingende Wörter trennt der Sprechtext. Passt er nirgends (falsches Zeichen auf der Karte), zählt das Pinyin.
   const same=want?all.filter(x=>x.h&&(x.exact?x.h===want:x.h.includes(want))):all
   found.push(...(same.length?same:all))
  }
  return found
 }
 const inside=new Map()
 for(const {i,a,b} of find(terms,Infinity)){
  if(a===b){out[i].set(a,'known');continue}
  const {words,h,at,exact}=rows[i]
  for(let j=a;j<=b;j++){
   if(!words[j])continue
   if(!out[i].has(j))out[i].set(j,'part')
   if(exact||!h)add(inside,words[j],exact?h.slice(at[j],at[j+1]):'')
  }
 }
 // Wörter aus Wendungen und Sätzen auch dort, wo sie allein oder in anderer Umgebung stehen.
 for(const {i,a} of find(inside,1))if(!out[i].has(a))out[i].set(a,'part')
 return out
}
function textView(id,focus=-1){
 const t=textStore()[id]
 if(!t||t.removed)return texts()
 textSel=null;textPlay=null;textQ=null
 const lines=textLines(t),miss=textMissing(t),l=textLesson(id),marks=textMarks(t)
 const notes=[t.anmerkung,...Object.keys(t.teile).sort((a,b)=>a-b).map(n=>t.teile[n].anmerkung)].filter(Boolean)
 page([textView,id],1,`<div class="txHead"><h1>${esc(t.titel)}</h1>
 <p>${lines.length} Zeilen${t.quelle?' · '+esc(t.quelle):''}</p>
 ${miss.length?`<p class="notice">Es fehlt noch Teil ${miss.join(', ')} von ${t.gesamt}. Füge ihn unter Texte ein.</p>`:''}
 <div id="txSync" role="status">${textSyncBox(id)}</div>
 <div class="row txTools"><button class="primary" id="txPlayAll" onclick="textPlayAll('${id}')">${icon('play')} Alles abspielen</button><button onclick="textHide()" id="txHideBtn">Deutsch verdecken</button><a class="plain txJump" href="#txList">Zur Lernliste</a></div>

 <details class="txHelp"><summary>So wählst du aus</summary><p>Tippe ein Wort an, um seine Bedeutung zu sehen. Tippe danach ein zweites Wort derselben Zeile an, dann wird alles dazwischen zur Wendung. Mit ＋ übernimmst du den ganzen Satz. Mit ▶ hörst du die Zeile.</p></details></div>
 <div class="txFind" role="search"><input id="txQ" type="search" placeholder="Im Text suchen (Pinyin oder Deutsch)" aria-label="Im Text suchen" autocomplete="off" autocapitalize="off" spellcheck="false" oninput="textSearch('${id}',this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();textHit(event.shiftKey?-1:1)}"><span id="txCount" aria-live="polite"></span><button class="plain" aria-label="Vorheriger Treffer" onclick="textHit(-1)">‹</button><button class="plain" aria-label="Nächster Treffer" onclick="textHit(1)">›</button><button class="plain" aria-label="Fundstelle anhören" onclick="textHitPlay()">▶</button></div>
 ${marks.some(m=>m.size)?'<p class="txLegend"><span class="known">Wort</span> in der Lektion · <span class="part">Wort</span> nur in einer Wendung oder einem Satz der Lektion</p>':''}
 <section class="panel txTable" id="txTable" onclick="textTap(event)">${lines.map((L,i)=>`<div class="txRow" data-i="${i}"><div class="txPin">${speakerLabel(L.s,false)}${textTokens(L.p).map((x,j)=>x.ok?`<span class="w${marks[i].has(j)?' '+marks[i].get(j):''}" data-w="${j}">${esc(x.w)}</span>`:esc(x.w)).join(' ')}</div><div class="txDe">${speakerLabel(L.s,true)}${esc(L.d)}</div><div class="txAct">${L.h?`<button class="plain" aria-label="Zeile ${i+1} anhören" data-act="play">▶</button>`:''}<button class="plain" aria-label="Satz ${i+1} zur Lernliste" data-act="add">＋</button></div></div>`).join('')}</section>
 ${notes.length?`<section class="panel"><h3>Anmerkung</h3>${notes.map(n=>`<p>${esc(n)}</p>`).join('')}</section>`:''}
 <section class="panel" id="txList"></section>
 ${textAudioPanel(t)}
 <section class="panel"><h3>Dateien</h3><div class="row"><button onclick="textWord('${id}')">Transkript als Word</button><button onclick="textCsv('${id}')">Lernliste als CSV</button></div>
 ${l?`<button class="wide" onclick="topMenu();overview();lessonSheet('${l[0]}')">Lektion „${esc(l[1].name)}“ öffnen</button>`:''}
 <button class="plain wide" onclick="textRemove('${id}')">Text entfernen</button></section>
 <div id="txPick" hidden></div>`)
 textList(id)
 if(focus>=0){const row=$('txTable')?.querySelector?.(`[data-i="${focus}"]`);if(row){row.classList.add('now');row.scrollIntoView?.({block:'center'})}}
}
function textList(id){
 const t=textStore()[id],box=$('txList');if(!box||!t)return
 const list=t.liste||[],on=list.filter(e=>e.on).length,inL=textKnown(id),l=textLesson(id)
 const fresh=textRows(t).filter(e=>!inL(e)).length
 box.innerHTML=`<h2>Lernliste · ${on} ausgewählt</h2>
 ${list.length?'':'<p>Noch leer. Tippe im Text Wörter an oder übernimm ganze Sätze mit ＋.</p>'}
 ${list.map((e,k)=>`<div class="entry txItem"><input type="checkbox" aria-label="${esc(e.p)} auswählen" ${e.on?'checked':''} onchange="textCheck('${id}',${k},this.checked)"><div><b>${esc(e.p)}</b>${inL(e)?' <small>in der Lektion</small>':''}<input value="${esc(e.d)}" aria-label="Deutsche Bedeutung" placeholder="Deutsche Bedeutung ergänzen" onchange="textMeaning('${id}',${k},this.value)"></div><button class="plain" aria-label="${esc(e.p)} entfernen" onclick="textDrop('${id}',${k})">✕</button></div>`).join('')}
 ${list.length?`<div class="row"><button class="primary" onclick="textToLesson('${id}')" ${(l?fresh:on)?'':'disabled'}>${l?'Neue Wörter zur Lektion hinzufügen':'Als Lektion übernehmen'}</button><button onclick="textAll('${id}',${on<list.length})">${on<list.length?'Alle auswählen':'Alle abwählen'}</button></div>`:''}`
}
function textCheck(id,k,v){const t=textStore()[id];if(!t?.liste?.[k])return;t.liste[k].on=v;textSave();textList(id)}
function textMeaning(id,k,v){const t=textStore()[id];if(!t?.liste?.[k]||han.test(v))return;t.liste[k].d=v.trim();textSave()}
function textDrop(id,k){const t=textStore()[id];if(!t?.liste?.[k])return;t.liste.splice(k,1);textSave();textList(id)}
function textAll(id,v){const t=textStore()[id];if(!t)return;for(const e of t.liste||[])e.on=v;textSave();textList(id)}
function textHide(){
 const box=$('txTable'),on=box.classList.toggle('hideDe')
 $('txHideBtn').textContent=on?'Deutsch zeigen':'Deutsch verdecken'
}
function textTap(ev){
 const el=ev.target,row=el.closest?.('.txRow');if(!row)return
 const id=currentMenu?.arg,t=textStore()[id],i=Number(row.dataset.i)
 if(!t)return
 const act=el.closest('button')?.dataset?.act
 if(act==='play')return textSpeak(id,i,false)
 if(act==='add'){
  const ok=textTokens(textLines(t)[i].p).map((x,j)=>x.ok?j:-1).filter(j=>j>=0),e=textEntry(t,i,ok[0],ok.at(-1))
  addEntry(t,e);textSave();textList(id);$('msg').textContent='Satz in der Lernliste: '+e.p;return
 }
 if($('txTable').classList.contains('hideDe')&&el.closest('.txDe')){row.classList.toggle('show');return}
 const w=el.closest('.w');if(!w)return
 const j=Number(w.dataset.w)
 textSel=textSel&&textSel.i===i&&textSel.a===textSel.b&&j!==textSel.a?{i,a:Math.min(textSel.a,j),b:Math.max(textSel.a,j)}:{i,a:j,b:j}
 textPick(id)
}
function textPick(id){
 const t=textStore()[id],box=$('txPick')
 for(const x of $('txTable').querySelectorAll('.w.on'))x.classList.remove('on')
 if(!textSel){box.hidden=true;box.innerHTML='';return}
 const {i,a,b}=textSel,row=$('txTable').querySelector(`[data-i="${i}"]`)
 for(const x of row.querySelectorAll('.w'))if(Number(x.dataset.w)>=a&&Number(x.dataset.w)<=b)x.classList.add('on')
 const e=textEntry(t,i,a,b)
 box.hidden=false
 box.innerHTML=`<button class="round txClose" aria-label="Auswahl schließen" onclick="textSel=null;textPick('${id}')">✕</button><b>${esc(e.p)}</b>
 <input id="txMeaning" value="${esc(e.d)}" aria-label="Deutsche Bedeutung" placeholder="Deutsche Bedeutung ergänzen">
 <small>${a===b?'Tippe ein zweites Wort derselben Zeile an, um eine Wendung zu markieren.':'Wendung markiert. Tippe ein Wort an, um neu zu beginnen.'}</small>
 <div class="row">${e.a?`<button onclick="textSay(${i},${a},${b})">${icon('sound')} Anhören</button>`:''}<button class="primary" onclick="textKeep('${id}')">Zur Lernliste</button></div>`
}
function textSay(i,a,b){
 const t=textStore()[currentMenu?.arg],e=t&&textEntry(t,i,a,b)
 if(!e?.a)return
 if(!canSpeak()){$('msg').textContent=voiceText();return}
 voice=null;stopSpeech();textPlay=null
 const u=voice=utterance(e.a,e.p);setLanguage(u,true);u.rate=Number(prefs.speed);playSpeech(u)
}
function textKeep(id){
 const t=textStore()[id];if(!t||!textSel)return
 const e=textEntry(t,textSel.i,textSel.a,textSel.b),d=$('txMeaning').value.trim()
 if(han.test(d))return
 const item=addEntry(t,{...e,d:d||e.d});if(d)item.d=d
 textSave();textSel=null;textPick(id);textList(id)
 $('msg').textContent='In der Lernliste: '+e.p
}
// Wiedergabe mit der Mandarin-Stimme. Jede Person bekommt eine eigene Tonhöhe.
function textSpeakers(lines){
 const names=[];let last=''
 return lines.map(L=>{const s=(L.s||last).replace(/\?+$/,'');last=s;if(!names.includes(s))names.push(s);return names.indexOf(s)})
}
function textMark(i){
 for(const r of $('txTable')?.querySelectorAll('.txRow.now')||[])r.classList.remove('now')
 const row=i>=0&&$('txTable')?.querySelector(`[data-i="${i}"]`)
 if(row){row.classList.add('now');if(textPlay?.all)row.scrollIntoView?.({block:'center',behavior:'smooth'})}
 const btn=$('txPlayAll');if(btn)btn.innerHTML=textPlay?.all?'■ Anhalten':icon('play')+' Alles abspielen'
}
function textStop(){textPlay=null;voice=null;stopSpeech();textMark(-1)}
function textPlayAll(id){
 if(textPlay?.all)return textStop()
 const lines=textLines(textStore()[id]||{teile:{}}),start=textSel?textSel.i:Math.max(0,lines.findIndex(L=>L.h))
 textSpeak(id,start,true)
}
function textSpeak(id,i,all){
 const t=textStore()[id];if(!t||currentMenu?.arg!==id)return textStop()
 const lines=textLines(t)
 while(all&&i<lines.length&&!lines[i].h)i++
 const L=lines[i]
 if(!L)return textStop()
 if(!L.h){$('msg').textContent='Für diese Zeile fehlt der Sprechtext.';return}
 if(!canSpeak()){$('msg').textContent=voiceText();return}
 voice=null;stopSpeech()
 const u=voice=utterance(L.h,L.p);setLanguage(u,true);u.rate=Number(prefs.speed)
 u.pitch=[1,.8,1.2,.9,1.1,.85,1.15][textSpeakers(lines)[i]%7]
 const code=textCodes(t)[i]
 if(textRecorded(L.h,code,L.p))u.aiCode=code
 textPlay={id,i,all};textMark(i)
 u.onend=()=>{
  if(voice!==u)return
  if(textPlay?.all&&textPlay.id===id)setTimeout(()=>{if(voice===u&&textPlay?.all)textSpeak(id,i+1,true)},350)
  else{textPlay=null;textMark(-1)}
 }
 u.onerror=e=>{if(voice===u&&!['interrupted','canceled'].includes(e.error)){$('msg').textContent='Wiedergabe fehlgeschlagen. Prüfe Lautstärke und Mandarin-Stimme.';textStop()}}
 playSpeech(u)
}
// Übernahme: Die Lernliste geht in die gewohnte Importvorschau mit Hörproben. Ein Tipp legt die Lektion an.
function textRows(t){return (t.liste||[]).filter(e=>e.on&&e.p.trim()&&e.d.trim())}
async function textToLesson(id){
 const t=textStore()[id];if(!t)return
 const inL=textKnown(id),rows=textRows(t).filter(e=>!inL(e))
 if(!rows.length){$('msg').textContent=textRows(t).length?'Alle ausgewählten Einträge sind schon in der Lektion.':'Bitte ergänze für die ausgewählten Einträge eine deutsche Bedeutung.';scrollTo(0,0);return}
 const q=s=>'"'+String(s).replaceAll('"','""')+'"'
 imports()
 // Sprechtext Base64-kodiert, damit im Eingabefeld keine Schriftzeichen erscheinen.
 $('raw').value=rows.map(e=>[q(e.p),q(e.d),e.a?toBase64(e.a):''].join('\t')).join('\n')
 textPending=id
 await preview(false,t.titel)
 $('preview')?.scrollIntoView?.({block:'start'})
}
function linkText(lessonId){
 if(textPending&&textStore()[textPending]&&db.lessons?.[lessonId])db.lessons[lessonId].text=textPending
 textPending=''
}
function fileName(s){return String(s).replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,80)||'Text'}
// CSV für andere Programme: UTF-8 mit BOM, Semikolon, Pinyin;Deutsch;Sprechtext.
function textCsvData(t){
 const cell=s=>/[;"\n\r]/.test(s)?'"'+s.replaceAll('"','""')+'"':s
 return '\ufeff'+textRows(t).map(e=>[e.p,e.d,e.a].map(cell).join(';')).join('\r\n')
}
function textCsv(id){
 const t=textStore()[id];if(!t)return
 if(!textRows(t).length){$('msg').textContent='Die Lernliste ist leer oder ohne Bedeutungen.';return}
 fileOut(textCsvData(t),'text/csv;charset=utf-8',fileName(t.titel)+'.csv')
}
function textDocx(t){
 const base='http://schemas.openxmlformats.org/',W=base+'wordprocessingml/2006/main',files={}
 const add=(name,body)=>files[name]=fflate.strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+body)
 add('_rels/.rels',`<Relationships xmlns="${base}package/2006/relationships"><Relationship Id="rId1" Type="${base}officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`)
 add('[Content_Types].xml',`<Types xmlns="${base}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`)
 const run=(text,bold)=>`<w:r><w:rPr>${bold?'<w:b/>':''}<w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${xmlText(text)}</w:t></w:r>`
 const cell=(runs,fill)=>`<w:tc><w:tcPr><w:tcW w:w="4800" w:type="dxa"/>${fill?`<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>`:''}</w:tcPr><w:p><w:pPr><w:spacing w:before="60" w:after="60"/></w:pPr>${runs}</w:p></w:tc>`
 const name=(s,right)=>s?run(right?s:s.replace(/\?+$/,''),true)+run(' · ',false):''
 const lines=textLines(t)
 const rows=[`<w:tr><w:trPr><w:tblHeader/></w:trPr>${cell(run('Pinyin'),'E3EEEA')}${cell(run('Deutsch'),'E3EEEA')}</w:tr>`,...lines.map(L=>`<w:tr><w:trPr><w:cantSplit/></w:trPr>${cell(name(L.s,false)+run(L.p))}${cell(name(L.s,true)+run(L.d))}</w:tr>`)]
 const notes=[t.anmerkung,...Object.keys(t.teile).sort((a,b)=>a-b).map(n=>t.teile[n].anmerkung)].filter(Boolean)
 const border=['top','left','bottom','right','insideH','insideV'].map(k=>`<w:${k} w:val="single" w:sz="4" w:space="0" w:color="BFD2CC"/>`).join('')
 add('word/document.xml',`<w:document xmlns:w="${W}"><w:body><w:p><w:pPr><w:spacing w:after="200"/></w:pPr><w:r><w:rPr><w:sz w:val="36"/></w:rPr><w:t xml:space="preserve">${xmlText(t.titel+' · Transkript')}</w:t></w:r></w:p><w:tbl><w:tblPr><w:tblW w:w="9600" w:type="dxa"/><w:tblBorders>${border}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="4800"/><w:gridCol w:w="4800"/></w:tblGrid>${rows.join('')}</w:tbl>${notes.map(n=>`<w:p><w:pPr><w:spacing w:before="200"/></w:pPr>${run('Anmerkung: '+n)}</w:p>`).join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`)
 return fflate.zipSync(files,{level:6})
}
function textWord(id){
 const t=textStore()[id];if(!t)return
 fileOut(textDocx(t),'application/vnd.openxmlformats-officedocument.wordprocessingml.document',fileName(t.titel)+' Transkript.docx')
}
function textRemove(id){
 const t=textStore()[id];if(!t)return
 if(!confirm('Text „'+t.titel+'“ entfernen? Angelegte Lektionen und Karten bleiben erhalten.'))return
 if(t.sha&&ghConfig()){t.removed=true;t.dirty=true}else delete textStore()[id]
 textSave();topMenu();texts()
}
// Abgleich über texte/<id>.json im Daten-Repository. Aus dem Repository kommen alle Teile, die hier nicht geändert wurden.
function remoteForm(t){return {manman:'text',v:1,id:t.id,titel:t.titel,quelle:t.quelle||'',gesamt:t.gesamt,teile:t.teile,sprecher:t.sprecher||{}}}
function fromRemote(o,old,sha){
 if(!o||o.manman!=='text'||!/^[a-z0-9-]{1,60}$/.test(o.id||'')||!o.teile||typeof o.teile!=='object')return old
 const t=old||{id:o.id,liste:[],t:Date.now()},own=old?.dirty&&old.eigen,all=old?.dirty&&!old.eigen
 const teile={}
 for(const [n,part] of Object.entries(o.teile))if(/^\d+$/.test(n)&&Array.isArray(part?.zeilen))teile[n]=part
 if(own){
  // Auch das andere Gerät hat diesen Teil geändert: Die hiesige Fassung gilt, der Text zeigt einen Hinweis.
  own.doppelt=Object.keys(own.teile).filter(n=>teile[n]&&![own.teile[n],stringify(old.teile[n])].includes(stringify(teile[n])))
  for(const n of Object.keys(own.teile))if(old.teile[n])teile[n]=old.teile[n]
 }
 t.teile={...teile,...(all?old.teile:{})}
 t.titel=String(own?.titel||o.titel||t.titel||'Text').slice(0,80);t.quelle=String(own?.quelle||o.quelle||'');t.gesamt=Math.max(Number(o.gesamt)||1,old?.gesamt||1)
 t.sprecher={...(o.sprecher&&typeof o.sprecher==='object'?o.sprecher:{}),...(all?old.sprecher:own?own.sprecher:{})}
 t.sha=sha
 return t
}
async function ghDeleteFile(path,sha,message){
 const r=await ghFetch('/contents/'+path,{method:'DELETE',headers:{'Content-Type':'application/json'},body:stringify({message,sha})})
 if(!r.ok&&r.status!==404)throw Error(r.status)
}
async function ghPutFile(path,text,message,sha){
 const r=await ghFetch('/contents/'+path,{method:'PUT',headers:{'Content-Type':'application/json'},body:stringify({message,content:toBase64(text),...(sha?{sha}:{})})})
 if(!r.ok)throw Error(r.status)
 return r.json()
}
// Stand des Textabgleichs, getrennt vom Lernstand. textFailed: Der letzte Versuch ist nicht vollständig gelungen.
let textFailed=false,textAgain=false,textTried=0
function textOpen(){return !!ghConfig()&&(textFailed||Object.values(textStore()).some(t=>t.dirty))}
function textSyncBox(id=''){
 if(!ghConfig())return ''
 const last=Number(deviceOption('textSync')),t=textStore()[id]
 const when=last?new Date(last).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'}):''
 return (textFailed?`<p class="notice">Textabgleich ausstehend. Deine Änderungen sind auf diesem Gerät gespeichert.${when?' Zuletzt abgeglichen: '+when+'.':''} <button onclick="textRetry(this)">Erneut versuchen</button></p>`:when?`<small>Texte abgeglichen · ${when}</small>`:'')+
  (t?.doppelt?.length?`<p class="notice">Teil ${t.doppelt.join(', ')} wurde auch auf einem anderen Gerät geändert. Es gilt die Fassung, die hier eingefügt wurde. Die andere steht in der Historie deines Daten-Repositorys. <button onclick="textSeen('${id}')">Verstanden</button></p>`:'')
}
function textSyncShow(){
 if($('txSync'))$('txSync').innerHTML=textSyncBox(currentMenu?.view===textView?currentMenu.arg:'')
 if(syncText)statusText(syncText)
}
function textSeen(id){const t=textStore()[id];if(t){delete t.doppelt;textSave()}textSyncShow()}
async function textRetry(btn){btn.disabled=true;await textSync();textSyncShow()}
// Ein Durchgang. „again“: Ein anderes Gerät war schneller (veraltete Dateiversion), der Durchgang wird wiederholt.
async function textPass(){
 let changed=false,failed=false,again=false
 const all=textStore(),fail=e=>{if(['409','422'].includes(e.message))again=true;else failed=true}
 const remote=new Map((await ghList('texte')).filter(f=>/^[a-z0-9-]{1,60}\.json$/.test(f.name)).map(f=>[f.name.slice(0,-5),f.sha]))
 // Kurz nach dem Senden kann GitHub noch die alte Liste liefern. Sie darf den eigenen Stand nicht ersetzen.
 const young=t=>Date.now()-(t?.sent||0)<60000
 for(const [id,sha] of remote){
  const now=all[id]
  if(now?.removed||now?.sha===sha||young(now)&&now.old===sha)continue
  try{
   const o=JSON.parse(await ghText('texte/'+id+'.json',sha)),t=all[id]
   if(t?.removed)continue
   const next=fromRemote(o,t,sha);if(next){all[id]=next;changed=true}
  }catch(e){fail(e);remote.set(id,null)}
 }
 for(const t of Object.values(all)){
  const path='texte/'+t.id+'.json',sha=remote.get(t.id)
  if(sha===null)continue
  try{
   if(t.removed){if(sha)await ghDeleteFile(path,sha,'Text entfernt · '+t.titel);delete all[t.id];changed=true}
   else if(t.dirty){
    const sent=stringify(remoteForm(t)),use=young(t)&&t.old===sha?t.sha:sha
    const r=await ghPutFile(path,sent,'Text · '+t.titel+' · '+textLines(t).length+' Zeilen',use)
    t.old=use;t.sha=r.content.sha;t.sent=Date.now();changed=true
    if(t.eigen?.doppelt?.length)t.doppelt=[...new Set([...(t.doppelt||[]),...t.eigen.doppelt])]
    // Während der Übertragung geändert: offen lassen, die gesendete Fassung ist die neue gemeinsame.
    if(stringify(remoteForm(t))===sent){t.dirty=false;delete t.eigen}
    else{again=true;if(t.eigen){const base=JSON.parse(sent).teile;for(const n of Object.keys(t.eigen.teile))t.eigen.teile[n]=base[n]?stringify(base[n]):'';delete t.eigen.doppelt}}
   }
   else if(t.sha&&!remote.has(t.id)&&!young(t)){delete all[t.id];changed=true}
  }catch(e){fail(e)}
 }
 return {changed,failed,again}
}
async function textSync(){
 if(!ghConfig())return false
 if(textBusy){textAgain=true;return false}
 textBusy=true;textTried=Date.now()
 let changed=false,failed=false
 try{
  for(let n=0;n<4;n++){
   textAgain=false
   const r=await textPass();changed||=r.changed;failed=r.failed||r.again
   if(!r.again&&!textAgain)break
  }
 }catch{failed=true}
 finally{textBusy=false}
 if(changed&&!textSave())failed=true
 textFailed=failed
 if(!failed)try{localStorage.setItem('manman-textSync',String(Date.now()))}catch{}
 if(changed&&currentMenu?.view===texts&&!$('txRaw')?.value)texts()
 textSyncShow()
 return changed
}

// KI-Stimmen (Kokoro A–D): jede Person bekommt eine feste Stimme. Weiblich A und C, männlich B und D.
function textCodes(t){
 const lines=textLines(t),names=[],codes={},count={w:0,m:0,x:0},pick={w:'AC',m:'BD',x:'ACBD'}
 let last=''
 return lines.map(L=>{
  const s=(L.s||last).replace(/\?+$/,'');last=s
  if(!(s in codes)){const g=t.sprecher?.[s]||'x';codes[s]=pick[g][count[g]++%pick[g].length];names.push(s)}
  return codes[s]
 })
}
function textRecorded(h,code,p){return !!h&&codesFor(h,p).includes(code)}
function textAudioLines(){
 const out=[]
 for(const t of Object.values(textStore()))if(!t.removed)for(const L of textLines(t))if(L.h)out.push(L.h)
 return out
}
function textAudioItems(t){
 const codes=textCodes(t),items=new Map()
 textLines(t).forEach((L,i)=>{
  if(!L.h||textRecorded(L.h,codes[i],L.p))return
  const id=audioKey('',L.h,L.p)
  const item=items.get(id)||{a:L.h,p:L.p,voices:''}
  if(!item.voices.includes(codes[i]))item.voices+=codes[i]
  items.set(id,item)
 })
 return [...items.values()]
}
function textAudioPanel(t){
 const lines=textLines(t).filter(L=>L.h),codes=textCodes(t),done=textLines(t).filter((L,i)=>L.h&&textRecorded(L.h,codes[i],L.p)).length
 const names=[...new Map(textLines(t).map((L,i)=>[(L.s||'').replace(/\?+$/,''),codes[i]])).entries()].filter(([s])=>s)
 const voice=k=>aiVoices.find(([v])=>v==='ai:'+k)?.[1]||k
 return `<section class="panel"><h3>KI-Stimmen</h3><p>${done} von ${lines.length} Zeilen mit KI-Aufnahme. Ohne Aufnahme spricht die Stimme des Geräts.</p>
 <details><summary>Stimmen der Personen</summary><p>${names.map(([s,k])=>esc(s)+' · '+esc(voice(k))).join('<br>')}</p></details>
 ${done<lines.length?(ghConfig()?`<button class="wide" onclick="textAudioSend('${t.id}',this)">KI-Stimmen anfordern</button>`:`<button class="wide" onclick="textAudioFile('${t.id}')">Audioauftrag als Datei speichern</button>`):''}
 ${ghConfig()?`<button class="wide" onclick="pullPacks(this).then(()=>textAudioRefresh('${t.id}'))">Neue Aufnahmen laden</button>`:`<label class="file wide">Audiopaket laden<input type="file" hidden accept=".json" onchange="importAudio(this).then(()=>textAudioRefresh('${t.id}'))"></label>`}
 <p id="packNote" role="status"></p></section>`
}
function textAudioRefresh(id){if(currentMenu?.view===textView&&currentMenu.arg===id){const note=$('packNote').textContent;textView(id);$('packNote').textContent=note}}
async function textAudioSend(id,btn){
 const t=textStore()[id],note=$('packNote');if(!t)return
 const items=textAudioItems(t)
 if(!items.length){note.textContent='Alle Zeilen haben bereits eine KI-Aufnahme.';return}
 btn.disabled=true;note.textContent='Auftrag wird gesendet …'
 try{
  await ghPut('audio/auftraege/Text-'+id+'-'+Date.now()+'.json',stringify({type:'manman-request-1',items}),'Audioauftrag · '+t.titel+' · '+items.length+' Zeilen')
  note.textContent=items.length+' Zeilen an GitHub gesendet. Die Aufnahmen sind in etwa 5 bis 20 Minuten bereit. Dann „Neue Aufnahmen laden“ tippen.'
 }catch{note.textContent='Senden nicht möglich. Prüfe Verbindung und Schlüssel.'}
 finally{btn.disabled=false}
}
function textAudioFile(id){
 const t=textStore()[id];if(!t)return
 const items=textAudioItems(t)
 if(items.length)fileOut(stringify({type:'manman-request-1',items}),'application/json','Text-'+id+'.json')
 $('packNote').textContent=items.length?items.length+' Zeilen für Windows vorbereitet.':'Alle Zeilen haben bereits eine KI-Aufnahme.'
}
// Von einer Karte zurück zum Satz: Texte der Lektionen dieser Karte, erste Zeile mit diesem Pinyin.
function textFind(c){
 const key=glossKey(c.p);if(!key)return null
 for(const g of c.groups||[]){
  const id=db.lessons?.[g]?.text,t=id&&textStore()[id]
  if(!t||t.removed)continue
  const i=textLines(t).findIndex(L=>L.p===c.p||(' '+glossKey(L.p)+' ').includes(' '+key+' '))
  if(i>=0)return [id,i]
 }
 return null
}
function textJump(i){const hit=textFind(db.cards[i]);if(hit)textView(...hit)}

// Suche im Text: Pinyin ohne Tonzeichen und Leerzeichen, Deutsch ohne Groß-/Kleinschreibung.
function textFold(c){return c.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('de').replace(/ß/g,'ss')}
// Liefert die gefaltete Zeichenkette und zu jedem Zeichen die Position im Original.
function textFoldMap(s,dropSpace){
 let out='';const at=[]
 for(let i=0;i<s.length;i++){
  const f=textFold(s[i]).replace(dropSpace?/[^\p{L}\p{N}]/gu:/\s+/g,dropSpace?'':' ')
  for(const ch of f){out+=ch;at.push(i)}
 }
 return {out,at}
}
function textRanges(s,q,pin){
 const f=textFoldMap(s,pin),n=textFoldMap(q,pin).out.trim(),r=[]
 if(!n)return r
 for(let k=f.out.indexOf(n);k>=0;k=f.out.indexOf(n,k+n.length))r.push([f.at[k],f.at[k+n.length-1]+1])
 return r
}
function textHits(t,q){
 const hits=[]
 textLines(t).forEach((L,i)=>{const p=textRanges(L.p,q,true),d=textRanges(L.d,q,false);if(p.length||d.length)hits.push({i,p,d})})
 return hits
}
function textMarkup(s,r){
 let out='',k=0
 for(const [a,b] of r){if(a<k)continue;out+=esc(s.slice(k,a))+'<mark>'+esc(s.slice(a,b))+'</mark>';k=b}
 return out+esc(s.slice(k))
}
function textQa(el,sel){return el?.querySelectorAll?.(sel)||[]}
function textSearch(id,q){
 const t=textStore()[id],box=$('txTable');if(!t||!box)return
 const lines=textLines(t)
 for(const r of textQa(box,'.txRow.hit')){
  r.classList.remove('hit','cur')
  const L=lines[r.dataset.i],de=r.querySelector?.('.txDe');if(L&&de?.querySelector('mark'))de.innerHTML=speakerLabel(L.s,true)+esc(L.d)
 }
 for(const x of textQa(box,'.w.hit'))x.classList.remove('hit')
 textQ=textFoldMap(q||'',true).out.length>=2?{id,q,hits:textHits(t,q),k:-1}:null
 if(textQ)for(const h of textQ.hits){
  const row=box.querySelector?.(`[data-i="${h.i}"]`),L=lines[h.i];if(!row)continue
  row.classList.add('hit')
  if(h.d.length)row.querySelector('.txDe').innerHTML=speakerLabel(L.s,true)+textMarkup(L.d,h.d)
  if(h.p.length){
   let pos=0;const words=L.p.split(/(\s+)/)
   const spans=[];for(const w of words){if(/\S/.test(w))spans.push([pos,pos+w.length]);pos+=w.length}
   const toks=textTokens(L.p)
   toks.forEach((x,j)=>{if(x.ok&&h.p.some(([a,b])=>a<spans[j][1]&&b>spans[j][0]))row.querySelector(`.w[data-w="${j}"]`)?.classList.add('hit')})
  }
 }
 textHit(1)
}
function textHit(dir){
 const c=$('txCount');if(!textQ||textQ.id!==currentMenu?.arg){if(c)c.textContent='';return}
 const box=$('txTable'),n=textQ.hits.length
 for(const r of textQa(box,'.txRow.cur'))r.classList.remove('cur')
 if(!n){c.textContent='Kein Treffer';return}
 textQ.k=(textQ.k+dir+n)%n
 c.textContent=(textQ.k+1)+' von '+n
 const row=box.querySelector?.(`[data-i="${textQ.hits[textQ.k].i}"]`)
 if(row){row.classList.add('cur');row.scrollIntoView?.({block:'center',behavior:'smooth'})}
}
function textHitPlay(){
 const id=currentMenu?.arg
 if(!textQ?.hits?.length||textQ.id!==id){$('msg').textContent='Suche zuerst ein Wort im Text.';return}
 textSpeak(id,textQ.hits[Math.max(0,textQ.k)].i,false)
}
