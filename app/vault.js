let recovering=false
function fileOut(data,mime,name){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:mime}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function rescueData(){try{return localStorage.getItem(key+'BeforeRestore')}catch{return null}}
function rescueFile(){const data=rescueData();if(data)fileOut(data,'application/json','Vor-Wiederherstellung-'+today()+'.json')}
async function vault(){
 page(vault,"settings",`<div class="study"><div class="strip"><h2>Sicherungen und Export</h2></div>
 <section class="panel">${storagePanel()}</section>
 <section class="panel"><div class="tag">${db.cards.length} Karten · gesamter Wortschatz</div><h2>Auf dem Gerät speichern</h2>
 <button class="wide" onclick="exportOffice('docx')">Word · Pinyin und Deutsch</button>
 <button class="wide" onclick="exportOffice('xlsx')">Excel · Wortschatz und Lernstände</button>
 <button class="wide" onclick="backup()">Lernstand als JSON</button>
 <p>Die JSON-Datei enthält Karten, Bewertungen, Lektionen, Unterrichtsprofile und Sprechtexte. Nicht enthalten sind deine Texte mit ihren Lernlisten, eigene KI-Aufnahmen und Geräteeinstellungen.${ghConfig()?' Abgeglichene Texte liegen in deinem GitHub-Repository.':''}</p>
 ${rescueData()?'<button class="wide" onclick="rescueFile()">Lokalen Stand vor der Wiederherstellung herunterladen</button>':''}
 <p>„Sicherung laden“ führt die JSON-Datei mit deinem aktuellen Lernstand zusammen. Bei gleichen Karten bleibt die neuere Bewertung erhalten.</p>
 <label class="file">Sicherung laden<input hidden type="file" accept=".json" onchange="restore(this)"></label></section>
 <section class="panel"><h2>Automatische Sicherungen</h2><p>Jeder Abgleich speichert eine Version in deinem GitHub-Repository. Hier siehst du die 40 jüngsten. Die Wiederherstellung ersetzt den gesamten Lernstand auf allen Geräten. Texte und Aufnahmen bleiben unverändert.</p><div id="versions">Lade Sicherungen …</div></section></div>`)
 let el=$('versions')
 try{
 if(!ghConfig()){el.textContent='Automatische Sicherungen gibt es, sobald der Abgleich über GitHub eingerichtet ist (Einstellungen).';return}
 let rows=await listBackups()
 el.innerHTML=rows.map(({rev,created,n,label},i)=>`<div class="entry"><div><b>${new Date(created).toLocaleString('de-DE')}</b><br><small>${n} Karten · ${esc(label)} · ${rev.slice(0,7)}</small></div>${i===0&&!dirty?'<small>Aktuell</small>':'<button onclick="recover(\''+rev+'\')">Wiederherstellen</button>'}</div>`).join('')||'Die erste Sicherung entsteht bei der nächsten synchronisierten Änderung.'
 }catch{el.textContent='Sicherungen derzeit nicht erreichbar. Bitte prüfe die Verbindung.'}
}
async function recover(rev){
 if(recovering||dirty||busy||version<1)return alert('Warte auf den Abgleich und öffne die Sicherungen erneut.')
 if(!confirm('Version '+rev+' auf allen Geräten wiederherstellen? Sie ersetzt den gesamten Lernstand, Texte und Aufnahmen bleiben unverändert. Der bisherige Online-Stand bleibt als Sicherung erhalten. Noch nicht synchronisierte Änderungen anderer Geräte werden nicht übernommen.'))return
 recovering=true;busy=true
 page(swapVersion,"settings",'<section class="panel">Wird wiederhergestellt …</section>')
 $('nav').inert=true
 try{
 let restored=await request('POST',stringify({rev:version,restoreRev:rev}))
 if(!restored?.data)throw Error()
 swapVersion(restored.data,restored.rev)
 }catch{alert('Wiederherstellung nicht bestätigt. Bitte erst synchronisieren und erneut prüfen.');home()}
 finally{recovering=false;busy=false;$('nav').inert=false;sync()}
}
function swapVersion(data,rev){
 if(dirty&&db.epoch!==data.epoch&&db.cards?.length)try{localStorage.setItem(key+'BeforeRestore',stringify(db))}catch{}
 run=null;lastRating=null;closeStudio();endAudio()
 db=upgrade(data);version=rev;changing++;dirty=false;persist()
 scope=tag=libTag=libGroup=libQuery=profileKey='';draft=null;lastHard=[];clearPending()
 home();$('msg').textContent='Wiederhergestellter Stand übernommen.';statusText('Synchronisiert')
}
function xmlText(value){return String(value).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
function officeData(fmt){
 let files={},word=fmt==='docx',path=word?'word/document.xml':'xl/workbook.xml',base='http://schemas.openxmlformats.org/',rel=base+'officeDocument/2006/relationships',types='application/vnd.openxmlformats-officedocument.'
 const add=(name,body)=>files[name]=fflate.strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+body)
 const relation=(kind,to)=>'<Relationships xmlns="'+base+'package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+kind+'" Target="'+to+'"/></Relationships>'
 add('_rels/.rels',relation('officeDocument',path))
 add('[Content_Types].xml','<Types xmlns="'+base+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/'+path+'" ContentType="'+types+(word?'wordprocessingml.document':'spreadsheetml.sheet')+'.main+xml"/>'+(word?'':'<Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+types+'spreadsheetml.worksheet+xml"/>')+'</Types>')
 if(word){
 let rows=[['Pinyin','Deutsch'],...db.cards.map(c=>[c.p,c.d])]
 add(path,`<w:document xmlns:w="${base}wordprocessingml/2006/main"><w:body><w:p><w:r><w:rPr><w:b/><w:color w:val="11675F"/><w:sz w:val="36"/></w:rPr><w:t>Mandarin · ${db.cards.length} Karten · ${today()}</w:t></w:r></w:p><w:tbl><w:tblPr><w:tblW w:w="9600" w:type="dxa"/></w:tblPr><w:tblGrid><w:gridCol w:w="4800"/><w:gridCol w:w="4800"/></w:tblGrid>${rows.map((row,i)=>'<w:tr><w:trPr><w:cantSplit/>'+(i?'':'<w:tblHeader/>')+'</w:trPr>'+row.map(x=>'<w:tc><w:tcPr><w:tcW w:w="4800" w:type="dxa"/><w:shd w:fill="'+(!i?'10645C':i%2?'EDF6F4':'FFFFFF')+'"/></w:tcPr><w:p><w:pPr><w:spacing w:before="90" w:after="90"/><w:ind w:left="100" w:right="90"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>'+(i?'':'<w:b/>')+'<w:color w:val="'+(i?'173936':'FFFFFF')+'"/><w:sz w:val="23"/></w:rPr><w:t>'+xmlText(x)+'</w:t></w:r></w:p></w:tc>').join('')+'</w:tr>').join('')}</w:tbl><w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:left="1100" w:right="1100" w:top="1080" w:bottom="1080"/></w:sectPr></w:body></w:document>`)
 }else{
 const main=base+'spreadsheetml/2006/main'
 add(path,`<workbook xmlns="${main}" xmlns:r="${rel}"><sheets><sheet name="Wortschatz" sheetId="1" r:id="rId1"/></sheets></workbook>`)
 add('xl/_rels/workbook.xml.rels',relation('worksheet','worksheets/sheet1.xml'))
 let rows=[['Pinyin','Deutsch','Lektionen','Markierungen','Audio','Sprechen · fällig','Hören · fällig','Pinyin · fällig','Aktiv','Passiv gehört','Passiv gelesen','Gefestigt']]
 let gr=groups().slice(1)
 for(let c of db.cards)rows.push([c.p,c.d,gr.filter(([k])=>inGroup(c,k)).map(x=>x[1]).join(' · '),badgesFor(c),c.a?'Ja':'Nein',...c.s.map(s=>s?new Date(s.due).toLocaleString('de-DE'):'Neu'),...abilities(c).slice(0,4).map(v=>v?'Ja':'–')])
 add('xl/worksheets/sheet1.xml',`<worksheet xmlns="${main}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${[44,54,38,34,11,24,24,24,12,19,19,18].map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')}</cols><sheetData>${rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((x,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t>'+xmlText(x)+'</t></is></c>').join('')+'</row>').join('')}</sheetData><autoFilter ref="A1:L${rows.length}"/></worksheet>`)
 }
 return fflate.zipSync(files,{level:5})
}
function exportOffice(fmt){fileOut(officeData(fmt),'application/vnd.openxmlformats-officedocument.'+(fmt==='docx'?'wordprocessingml.document':'spreadsheetml.sheet'),'Wortschatz-'+today()+'.'+fmt)}
