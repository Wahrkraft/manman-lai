let oneFrom=-1,oneTicket=0,oneReady=null
const vowels=['aāáǎà','eēéěè','iīíǐì','oōóǒò','uūúǔù','üǖǘǚǜ']
function toneEntry(p){
 return p.normalize().replace(/([a-zü:]+)([1-5])/gi,(full,base,t)=>{
 let b=base.replace(/u:|v/gi,m=>m[0]===m[0].toUpperCase()?'Ü':'ü'),s=b.toLowerCase()
 let j=s.indexOf('a')
 if(j<0)j=s.indexOf('e')
 if(j<0)j=s.indexOf('ou')
 if(j<0)j=Math.max(...vowels.map(v=>s.lastIndexOf(v[0])))
 if(j<0)return full
 if(t==='5')return b
 let mark=vowels.find(v=>v[0]===s[j])[+t]
 return b.slice(0,j)+(b[j]===s[j]?mark:mark.toUpperCase())+b.slice(j+1)
 })
}
function oneOpen(index=-1,group=''){
 oneFrom=index;oneTicket++;oneReady=null
 let source=db.cards[index],isExample=!source||norm(source.p)==='biru'
 let items=[['','Eigene Vokabeln'],['new','Neues Thema anlegen'],...lessons().filter(([k,l])=>l.name!=='Eigene Vokabeln').map(([k,l])=>[k,l.name])]
 let selected=items.some(([k])=>k===group)?group:''
 page(oneOpen,2,`<div class="study single"><div class="strip"><h2>${source?'Verwandten Satz ergänzen':'Wort oder Satz hinzufügen'}</h2></div>
 ${source?`<section class="panel"><div class="tag">Ausgangskarte</div><h2>${esc(source.p)}</h2><p>${esc(source.d)}</p>Beide Karten werden im Thema „${esc(topicName(source))}“ zusammengefasst. Sie behalten eigene Lernstände.</section>`:''}
 <form class="panel" onsubmit="event.preventDefault();oneCheck()">
 <label>Pinyin<input id="onePin" required maxlength="500" spellcheck="false" autocorrect="off" autocapitalize="off" placeholder="Wǒ jǔ ge lìzi." oninput="oneReset()" onblur="this.value=toneEntry(this.value)"></label>
 <small>Tippe Tonzeichen direkt oder die Tasten 1 bis 4 nach jeder Silbe. Die 5 steht für den neutralen Ton. Die App wandelt die Eingabe in Pinyin um.</small>
 <details><summary>Tonzeichen einfügen</summary><div class="vowelKeys">${vowels.flatMap(v=>Array.from(v.slice(1))).concat('ü').map(v=>`<button type="button" onmousedown="event.preventDefault()" onclick="oneInsert('${v}')">${v}</button>`).join('')}</div></details>
 <label>Deutsch<input id="oneDe" required maxlength="500" placeholder="Ich gebe ein Beispiel." oninput="oneReset()"></label>
 ${isExample?'<button class="plain" type="button" onclick="oneExample()">Beispiel einsetzen · Wǒ jǔ ge lìzi.</button>':''}
 <label>${source?'Zusätzliche Zuordnung':'Lektion oder Thema'}<select id="oneLesson" class="lessonChoice" onchange="$('oneTopic').hidden=this.value!=='new'">${options(items,selected)}</select></label>
 <input id="oneTopic" hidden maxlength="80" placeholder="Name des Themas" aria-label="Name des Themas">
 <label class="choice">Für Tutor merken<input type="checkbox" id="oneTutor"></label>
 <button class="wide" type="submit">Aussprache prüfen</button>
 <div id="oneResult" aria-live="polite"></div></form></div>`)
 loadModel()
}
function topicName(c){return ('Rund um '+c.p).slice(0,80)}
function oneReset(){oneTicket++;oneReady=null;$('oneResult').innerHTML='';stopSpeech()}
function oneInsert(v){let el=$('onePin');el.setRangeText(v,el.selectionStart,el.selectionEnd,'end');el.focus();oneReset()}
function oneExample(){$('onePin').value='Wǒ jǔ ge lìzi.';$('oneDe').value='Ich gebe ein Beispiel.';oneReset();oneCheck()}
function oneValues(){return make([toneEntry($('onePin').value).trim().replace(/\s+/g,' '),$('oneDe').value.trim().normalize().replace(/\s+/g,' ')])}
function oneSuggest(p,d,model){
 if(!model||!/^[a-zü]+$/i.test(p)||p.length>30||model.lex.has(p.toLowerCase()))return []
 let words=norm(d).split(/[^a-z]+/),res=[]
 for(let [key,opts] of model.lex){
 if(norm(key)!==norm(p))continue
 let score=Math.max(...opts.map(o=>o.f+(o.d.split(' ').some(x=>x.length>1&&words.includes(norm(x)))?200:0)))
 res.push({key,score})
 }
 return res.sort((a,b)=>b.score-a.score).slice(0,6)
}
async function oneCheck(){
 oneReset();let seq=oneTicket,box=$('oneResult'),c=oneValues()
 $('onePin').value=c.p
 if(!valid(c)||/[0-9|]/.test(c.p)||c.d.includes('|')){box.textContent='Bitte prüfe Pinyin und Übersetzung. Verwende Tonzeichen und keine Trennstriche „|“.';return}
 box.textContent='Aussprache wird vorbereitet …'
 let old=db.cards.find(x=>pair(x)===pair(c))
 let model=await loadModel()
 if(seq!==oneTicket||box!==$('oneResult'))return
 let alternatives=oneSuggest(c.p,c.d,model)
 if(alternatives.length){
 box.innerHTML='<p>Welches Pinyin meinst du? Bitte wähle die passenden Töne.</p><div class="row">'+alternatives.map(({key})=>'<button type="button" onclick="oneChoose(this)">'+esc(key)+'</button>').join('')+'</div>'
 return
 }
 c.a=old?.a||infer(c.p,c.d,model)
 oneReady=c
 let note=/\bjǔ\s+g[èe]\s+bǐrú/i.test(c.p)?'<p class="notice">„Bǐrú“ bedeutet „zum Beispiel“. Für „Ich gebe ein Beispiel“ passt „Wǒ jǔ ge lìzi.“.</p><button type="button" onclick="oneExample()">Formulierung übernehmen</button>':''
 box.innerHTML=`<hr><h2>${esc(c.p)}</h2><p>${esc(c.d)}</p>${note}
 ${old?'<p>Schon vorhanden. Du kannst die Zuordnung ergänzen. Der Lernstand bleibt erhalten.</p>':''}
 ${c.a?'<div class="row"><button type="button" onclick="onePlay(false)">Hörprobe</button><button type="button" onclick="onePlay(true)">Langsam</button></div>':'<p class="notice">Keine Aussprache gefunden. Prüfe die Tonzeichen oder speichere die Karte ohne Audio.</p>'}
 <button type="button" class="primary wide" onclick="oneSave()">${old?'Zuordnung speichern':c.a?'Karte speichern':'Ohne Audio speichern'}</button>`
}
function oneChoose(btn){$('onePin').value=btn.textContent;oneCheck()}
function onePlay(slow){
 if(!oneReady?.a)return
 if(!canSpeak())return alert(voiceText())
 voice=null;stopSpeech()
 let u=voice=utterance(oneReady.a,oneReady.p)
 setLanguage(u,true);u.rate=slow?.65:Number(prefs.speed)
 u.onerror=e=>{if(voice===u&&!['interrupted','canceled'].includes(e.error))alert('Bitte prüfe die Mandarin-Stimme deines Geräts.')}
 playSpeech(u)
}
function oneSave(){
 if(!oneReady||pair(oneReady)!==pair(oneValues()))return oneCheck()
 let source=db.cards[oneFrom],c=db.cards.find(x=>pair(x)===pair(oneReady)),id=$('oneLesson').value
 if(source&&source===c)return alert('Bitte gib einen neuen Satz zur Ausgangskarte ein.')
 let name=id==='new'?$('oneTopic').value.trim():'Eigene Vokabeln'
 if(!id||id==='new'){
 if(!name)return alert('Gib bitte einen Themennamen ein.')
 id=lessons().find(([k,l])=>!l.imported&&l.name===name)?.[0]||newGroup(name,false)
 }
 if(!c){c={...oneReady,t:Date.now(),groups:[]};db.cards.push(c)}
 else if(!c.a&&oneReady.a)c.a=oneReady.a
 prioritize(c,Date.now())
 attach(c,id)
 if($('oneTutor').checked)c.tutor={on:true,t:Date.now()}
 let related=''
 if(source){
 related=setExamples(oneFrom,[db.cards.indexOf(c),...selectedExamples(oneFrom)])
 }
 oneReady=null;save()
 let i=db.cards.indexOf(c)
 page(oneSave,2,`<section class="panel center"><div class="tag">Im Wortschatz gespeichert</div><h2>${esc(c.p)}</h2><p>${esc(c.d)}</p>
 <div class="row">${c.a?`<button onclick="speak(${i})">Anhören</button>`:''}
 <button class="primary" onclick="oneOpen(${oneFrom},'${id}')">Weitere Karte</button>
 <button onclick="showLibrary('${related||id}')">${source?'Gemeinsames Thema':'Zur Lektion'}</button>
 <button onclick="selectTraining('${related||id}')">Trainieren</button></div></section>`)
}
