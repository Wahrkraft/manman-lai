async function wordText(file){
 if(file.size>25000000)throw Error('Die Word-Datei ist größer als 25 MB.')
 const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer)
 const short=i=>view.getUint16(i,true),long=i=>view.getUint32(i,true)
 let end=bytes.length-22
 while(end>=0&&end>=bytes.length-65557&&long(end)!==0x06054b50)end--
 if(end<0||long(end)!==0x06054b50)throw Error()
 let pos=long(end+16),xml
 for(let j=0;j<short(end+10);j++){
 if(long(pos)!==0x02014b50)throw Error()
 let name=new TextDecoder().decode(bytes.subarray(pos+46,pos+46+short(pos+28)))
 if(name==='word/document.xml'){
 let off=long(pos+42),size=long(pos+24),method=short(pos+10)
 if(long(off)!==0x04034b50||size>12000000||short(pos+8)&1)throw Error()
 let start=off+30+short(off+26)+short(off+28),data=bytes.subarray(start,start+long(pos+20))
 if(method===8){
 let reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
 let output=new Uint8Array(size),n=0
 try{while(true){let {done,value}=await reader.read();if(done)break;output.set(value,n);n+=value.length}}finally{await reader.cancel()}
 if(n!==size)throw Error()
 data=output
 }else if(method!==0)throw Error()
 xml=new TextDecoder('utf-8',{fatal:true}).decode(data);break
 }
 pos+=46+short(pos+28)+short(pos+30)+short(pos+32)
 }
 if(!xml||/<!DOCTYPE/i.test(xml))throw Error()
 let doc=new DOMParser().parseFromString(xml,'application/xml')
 let ns=doc.documentElement.namespaceURI
 let tags=(el,n)=>Array.from(el.getElementsByTagNameNS(ns,n))
 let lines=[]
 for(let row of tags(doc,'tr')){
 let cells=tags(row,'tc').filter(c=>c.parentNode===row).map(c=>tags(c,'p').map(p=>tags(p,'t').map(t=>t.textContent).join('')).join(' ').replace(/\s+/g,' ').trim().normalize())
 if(cells.length<2||!cells[0]||!cells[1]||isHeading(...cells))continue
 if(cells.length===3&&decode(cells[2]))cells[2]=btoa(Array.from(new TextEncoder().encode(decode(cells[2])),b=>String.fromCharCode(b)).join(''))
 else cells=cells.slice(0,2)
 lines.push(cells.map(x=>x.includes('"')?'"'+x.replaceAll('"','""')+'"':x).join('\t'))
 }
 if(!lines.length)throw Error('Keine Tabelle gefunden. Links muss Pinyin stehen, rechts die deutsche Übersetzung.')
 return lines.join('\n')
}
function isHeading(p,d){
 return /^(pinyin|chinesisch|mandarin)/i.test(norm(p||'').trim())&&/^(deutsch|ubersetzung|bedeutung)/i.test(norm(d||'').trim())
}
async function readList(el){
 let file=el.files[0];if(!file)return
 let raw=$('raw'),box=$('preview'),word=/\.docx$/i.test(file.name)
 clearPreview();box.textContent='Datei wird gelesen …'
 try{
 let input=word?await wordText(file):new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
 if(raw!==$('raw'))return
 raw.value=input;await preview(false,file.name.replace(/\.[^.]+$/,'').replaceAll('_',' ').slice(0,80))
 }catch(e){box.textContent=/^(Keine Tabelle|Die Word-Datei)/.test(e.message)?e.message:word?'Diese Word-Datei konnte nicht gelesen werden. Kopiere die beiden Tabellenspalten direkt in das Feld.':'Speichere die Textdatei bitte mit der Codierung UTF-8.'}
 finally{el.value=''}
}
