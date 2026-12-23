let studio=null,studioEpoch=0,studioTimer=0,studioSound=null
function disposeClip(){
 let s=studio
 if(!s)return
 if(s.rec&&s.rec.state!=='inactive')s.rec.stop()
 s.stream?.getTracks().forEach(t=>t.stop())
 if(s.player){s.player.onended=null;s.player.pause();s.player.removeAttribute('src');s.player=null}
 if(s.url)URL.revokeObjectURL(s.url)
 s.url=null;s.rec=null;s.stream=null
}
function haltStudio(){
 studioEpoch++;clearTimeout(studioTimer);studioSound=null
 if(studio?.player)studio.player.pause()
 stopSpeech()
}
function closeStudio(){
 if(!studio)return
 haltStudio();disposeClip();studio=null
 if(run)stopRun()
}
function studioMessage(text){if(studio)$('studioHint').textContent=text}
function playLine(text,rate,then=()=>{}){
 let epoch=studioEpoch
 if(!canSpeak()){studioMessage('Sprachausgabe nicht verfügbar. Prüfe die Stimme in den Audioeinstellungen.');return}
 const failed=()=>{if(studio&&epoch===studioEpoch){haltStudio();studioMessage('Wiedergabe unterbrochen. Tippe auf „Anhören“ oder starte die Übung erneut.')}}
 try{
 let u=studioSound=utterance(text,studio?.ids[studio.i]?.p)
 setLanguage(u,true);u.rate=studio?.kind==='shadow'?rate:rate<.7?.65:Number(prefs.speed)
 u.onerror=failed
 u.onend=()=>{if(epoch!==studioEpoch||studioSound!==u)return;clearTimeout(studioTimer);studioSound=null;then()}
 studioTimer=setTimeout(failed,Math.max(20000,text.length*1200))
 playSpeech(u)
 }catch{failed()}
}
function studioStart(kind,items){
 let ids=items||list(1,true).slice(0,10).map(q=>db.cards[q.i])
 if(!ids.length)return alert('Keine aktiven Karten mit Audio in dieser Auswahl. Ändere bitte deine Filter.')
 page(studioStart,0,`<div class="study"><div class="strip"><h2>${studioNames[kind]}</h2><button onclick="home()">Beenden</button></div><div id="workout"></div></div>`)
 studio={kind,ids,i:0,done:0};startRun();studioRender()
}
function studioRender(){
 haltStudio();disposeClip()
 let s=studio,c=s.ids[s.i]
 s.revealed=false;s.completed=false
 $('workout').innerHTML=`<div class="strip"><b>${s.i+1} von ${s.ids.length}</b><small>${s.done} abgeschlossen</small></div><div class="progress"><div style="width:${(s.i+1)*100/s.ids.length}%"></div></div><section class="panel center workout">
 ${s.kind==='record'?recordView(c):s.kind==='shadow'?shadowView(c):s.kind==='variation'?variationView(c):dialogView(c)}
 <p id="studioHint" role="status"></p><div id="studioFoot" class="row"><button onclick="studioNext()">${s.i+1===s.ids.length?'Runde abschließen':'Weiter'}</button></div></section>`
 if(s.kind==='shadow')shadowPlay()
 if(s.kind==='dialog')dialogPlay()
}
function studioNext(){
 if(!studio)return
 tick()
 if(++studio.i<studio.ids.length)return studioRender()
 let {kind,done,ids}=studio
 tick(false)
 let time=duration(run.time)
 page(studioNext,0,`<div class="panel center"><div class="tag">${studioNames[kind]}</div><h1>Hěn hǎo!</h1><p>${done} von ${ids.length} abgeschlossen · ${time}</p><div class="row"><button onclick="home()">Übersicht</button><button onclick="studioMenu()">Weitere Übungen</button></div></div>`)
}
function completeStudio(){
 if(!studio||studio.completed)return
 studio.completed=true;studio.done++;tick()
 if(studio.kind==='record'||studio.kind==='shadow')finishRevisit(studio.ids[studio.i])
 let x=bucket();x.practice??={};x.practice[studio.kind]=(x.practice[studio.kind]||0)+1;save()
}
function studioListen(rate=.85){
 if(studio.rec?.state==='recording')return
 haltStudio();playLine(studio.ids[studio.i].a,rate)
}
function recordView(c){
 return `<div class="tutorBox">${questionActions(db.cards.indexOf(c),'studio')}</div><div class="big">${esc(c.p)}</div><p>${esc(c.d)}</p>
 <div class="row"><button id="listenRef" onclick="studioListen()">${icon('sound')} Anhören</button><button class="primary" id="micButton" onclick="microphone()">Aufnehmen</button></div>
 <div id="clipButtons" hidden><hr><div class="row"><button onclick="playClip()">Meine Aufnahme</button><button class="primary" onclick="compareClip()">Vergleichen</button><button onclick="deleteClip()">Löschen</button></div></div>
 <small>Maximal 30 Sekunden. Die App speichert die Aufnahme nur bis zum Kartenwechsel im Speicher dieses Geräts. Kein Upload.</small>`
}
function deleteClip(){haltStudio();disposeClip();$('clipButtons').hidden=true;$('micButton').textContent='Aufnehmen';studioMessage('Aufnahme gelöscht.')}
function micControls(active){
 $('listenRef').disabled=active;$('micButton').disabled=false
 $('micButton').textContent=active?'Aufnahme stoppen':'Aufnehmen'
 $('studioFoot').hidden=active
}
async function microphone(){
 let s=studio
 if(!s)return
 if(s.rec?.state==='recording'){
 clearTimeout(studioTimer);$('micButton').disabled=true;s.rec.stop();s.stream.getTracks().forEach(t=>t.stop());return
 }
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return studioMessage('Aufnahme wird hier nicht unterstützt. Öffne den privaten Link direkt im Browser.')
 haltStudio();disposeClip();$('clipButtons').hidden=true
 let epoch=studioEpoch
 $('micButton').disabled=true;$('listenRef').disabled=true
 studioMessage('Warte auf Mikrofonfreigabe …')
 try{
 let stream=await navigator.mediaDevices.getUserMedia({audio:true})
 if(epoch!==studioEpoch){stream.getTracks().forEach(t=>t.stop());return}
 s.stream=stream
 let rec=s.rec=new MediaRecorder(stream),parts=[]
 rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
 rec.onerror=()=>{if(epoch===studioEpoch){haltStudio();disposeClip();micControls(false);studioMessage('Aufnahme fehlgeschlagen. Versuche es erneut.')}}
 rec.onstop=()=>{
 stream.getTracks().forEach(t=>t.stop())
 if(epoch!==studioEpoch)return
 clearTimeout(studioTimer);micControls(false)
 if(!parts.length)return studioMessage('Kein Ton aufgenommen. Bitte erneut versuchen.')
 s.url=URL.createObjectURL(new Blob(parts,{type:rec.mimeType||parts[0].type}))
 s.player=new Audio(s.url);$('clipButtons').hidden=false
 studioMessage('Vergleichen spielt das Vorbild, deine Aufnahme und noch einmal das Vorbild.')
 completeStudio()
 }
 rec.start();micControls(true);studioMessage('Aufnahme läuft …')
 studioTimer=setTimeout(()=>{if(epoch===studioEpoch&&rec.state==='recording')microphone()},30000)
 }catch{if(epoch===studioEpoch){disposeClip();micControls(false);studioMessage('Kein Mikrofonzugriff. Erlaube das Mikrofon für diese Seite in den Browsereinstellungen.')}}
}
function playClip(after){
 if(!after)haltStudio()
 let s=studio,epoch=studioEpoch
 if(!s?.player)return
 s.player.currentTime=0
 studioMessage('Deine Aufnahme')
 s.player.onended=()=>{if(epoch===studioEpoch){if(after)after();else studioMessage('Du kannst die Aufnahme wiederholen.')}}
 s.player.play().catch(()=>{if(epoch===studioEpoch)studioMessage('Tippe auf „Meine Aufnahme“, um sie direkt abzuspielen.')})
}
function compareClip(){
 haltStudio();studioMessage('Mandarin · Vorbild')
 let c=studio.ids[studio.i]
 playLine(c.a,.85,()=>playClip(()=>{studioMessage('Mandarin · noch einmal');playLine(c.a,.85,()=>studioMessage('Vergleiche Töne und Rhythmus.'))}))
}
function suspendStudio(){
 if(!studio)return
 haltStudio();tick(false);save()
 if(studio.kind==='record'&&!studio.url){disposeClip();micControls(false)}
 if(studio.kind==='shadow'){$('shadowSwitch').textContent='Fortsetzen';studio.paused=true}
 studioMessage('Pausiert. Starte die Wiedergabe erneut.')
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendStudio();else if(studio)tick()})
addEventListener('pagehide',suspendStudio)
const shadowPhases=[
 ['Zuhören',.5],['Nachsprechen',.5],['Nachsprechen',.75],['Gleichzeitig mitsprechen',1],['Selbstständig sprechen',1]
]
function shadowView(c){
 studio.step=0;studio.paused=false
 return `<div class="tutorBox">${questionActions(db.cards.indexOf(c),'studio')}</div>
 <div class="tag" id="shadowPhase"></div><div class="big" id="shadowLine">${esc(c.p)}</div><p>${esc(c.d)}</p>
 <div class="row"><button id="shadowSwitch" class="primary" onclick="toggleShadow()">Pause</button><button onclick="studio.step=0;shadowPlay()">Von vorn</button><button onclick="repeatShadow()">Anhören</button></div>
 <small>Nach der fünften Phase folgt die nächste Karte automatisch.</small>`
}
function toggleShadow(){
 if(studio.paused){tick();return shadowPlay()}
 haltStudio();tick(false);studio.paused=true;$('shadowSwitch').textContent='Fortsetzen';studioMessage('Pausiert')
}
function repeatShadow(){
 if(!studio.paused)toggleShadow()
 studioListen(.68)
}
function shadowPlay(){
 haltStudio()
 let s=studio,c=s.ids[s.i],token=studioEpoch
 tick();s.paused=false;$('shadowSwitch').textContent='Pause'
 let j=s.step,[label,rate]=shadowPhases[j]
 $('shadowPhase').textContent=(j+1)+' / 5 · '+label+' · '+Math.round(rate*100)+' %'
 $('shadowLine').textContent=j===4?'…':c.p
 studioMessage(j===4?'Sag den Satz ohne Hilfe.':label)
 function wait(n,msg,done){
 if(token!==studioEpoch)return
 if(n<=0)return done()
 studioMessage(msg+' · '+n+' s');studioTimer=setTimeout(()=>wait(n-1,msg,done),1000)
 }
 function advance(){s.step++;shadowPlay()}
 let delay=Math.min(18,Math.max(4,Math.ceil(c.a.length*.65)+2))
 if(j===4)return wait(delay,'Jetzt du',()=>{
 $('shadowLine').textContent=c.p;studioMessage('Vergleiche mit dem Vorbild.')
 playLine(c.a,1,()=>{completeStudio();wait(3,'Geschafft',studioNext)})
 })
 playLine(c.a,rate,()=>j===1||j===2?wait(delay,'Jetzt nachsprechen',advance):wait(2,'Weiter',advance))
}
const studioNames={record:'Aufnehmen und vergleichen',shadow:'Shadowing',variation:'Sätze verändern',dialog:'Dialogtraining'}
const variations=[
 ['Wünsche','Wǒ xiǎng hē chá.','Ich möchte Tee trinken.','我想喝茶。',[
 ['Tausche das Getränk.','Ich möchte Kaffee trinken.','Wǒ xiǎng hē kāfēi.','我想喝咖啡。'],
 ['Verneine den Wunsch.','Ich möchte keinen Tee trinken.','Wǒ bù xiǎng hē chá.','我不想喝茶。'],
 ['Frag dein Gegenüber.','Möchtest du Tee trinken?','Nǐ xiǎng hē chá ma?','你想喝茶吗？'],
 ['Frag nach dem Getränk.','Was möchtest du trinken?','Nǐ xiǎng hē shénme?','你想喝什么？'],
 ['Sprich für euch beide.','Wir möchten Tee trinken.','Wǒmen xiǎng hē chá.','我们想喝茶。']]],
 ['Orte','Wǒ zài jiā.','Ich bin zu Hause.','我在家。',[
 ['Wechsle den Ort.','Ich bin in der Schule.','Wǒ zài xuéxiào.','我在学校。'],
 ['Verneine den Satz.','Ich bin nicht zu Hause.','Wǒ bú zài jiā.','我不在家。'],
 ['Stelle eine Frage.','Bist du zu Hause?','Nǐ zài jiā ma?','你在家吗？'],
 ['Frag nach dem Ort.','Wo bist du?','Nǐ zài nǎr?','你在哪儿？'],
 ['Ergänze die Zeit.','Wir sind jetzt zu Hause.','Wǒmen xiànzài zài jiā.','我们现在在家。']]],
 ['Zeit und Pläne','Wǒ jīntiān qù Běijīng.','Ich fahre heute nach Peking.','我今天去北京。',[
 ['Ändere den Tag.','Ich fahre morgen nach Peking.','Wǒ míngtiān qù Běijīng.','我明天去北京。'],
 ['Wähle ein anderes Ziel.','Ich fahre heute nach Shanghai.','Wǒ jīntiān qù Shànghǎi.','我今天去上海。'],
 ['Frag nach dem Ziel.','Wohin fährst du heute?','Nǐ jīntiān qù nǎr?','你今天去哪儿？'],
 ['Verneine den Plan.','Ich fahre heute nicht nach Peking.','Wǒ jīntiān bú qù Běijīng.','我今天不去北京。'],
 ['Frage nach dem Zeitpunkt.','Wann fährst du nach Peking?','Nǐ shénme shíhou qù Běijīng?','你什么时候去北京？']]],
 ['Einkaufen','Wǒ yào mǎi yí ge píngguǒ.','Ich möchte einen Apfel kaufen.','我要买一个苹果。',[
 ['Ändere die Menge.','Ich möchte zwei Äpfel kaufen.','Wǒ yào mǎi liǎng ge píngguǒ.','我要买两个苹果。'],
 ['Frag nach der Menge.','Wie viele Äpfel möchtest du kaufen?','Nǐ yào mǎi jǐ ge píngguǒ?','你要买几个苹果？'],
 ['Frage nach dem Einkauf.','Was möchtest du kaufen?','Nǐ yào mǎi shénme?','你要买什么？'],
 ['Ändere die Obstsorte.','Ich möchte eine Birne kaufen.','Wǒ yào mǎi yí ge lí.','我要买一个梨。'],
 ['Wechsle das Zählwort.','Ich möchte ein Buch kaufen.','Wǒ yào mǎi yì běn shū.','我要买一本书。']]],
 ['Erfahrungen','Wǒ qùguo Zhōngguó.','Ich war schon in China.','我去过中国。',[
 ['Stelle eine Frage.','Warst du schon in China?','Nǐ qùguo Zhōngguó ma?','你去过中国吗？'],
 ['Verneine die Erfahrung.','Ich war noch nie in China.','Wǒ méi qùguo Zhōngguó.','我没去过中国。'],
 ['Nenne einen anderen Ort.','Ich war schon in Shanghai.','Wǒ qùguo Shànghǎi.','我去过上海。'],
 ['Ergänze die Anzahl.','Ich war zweimal in China.','Wǒ qùguo liǎng cì Zhōngguó.','我去过两次中国。'],
 ['Übertrage die Struktur.','Hast du schon einmal Pekingente gegessen?','Nǐ chīguo Běijīng kǎoyā ma?','你吃过北京烤鸭吗？']]]
]
const dialogues=[
 ['Im Café','Bestelle einen Kaffee zum Mitnehmen.',[
 ['Nǐ xiǎng hē shénme?','你想喝什么？','Was möchtest du trinken?','Wǒ xiǎng hē yì bēi kāfēi.','我想喝一杯咖啡。','Ich möchte einen Kaffee trinken.'],
 ['Yào jiā táng ma?','要加糖吗？','Mit Zucker?','Bú yào táng, xièxie.','不要糖，谢谢。','Keinen Zucker, danke.'],
 ['Zài zhèr hē háishì dài zǒu?','在这儿喝还是带走？','Hier trinken oder mitnehmen?','Dài zǒu. Duōshao qián?','带走。多少钱？','Zum Mitnehmen. Wie viel kostet das?'],
 ['Shíwǔ kuài.','十五块。','15 Yuan.','Hǎo de, xièxie!','好的，谢谢！','Gut, danke!']]],
 ['Im Hotel','Du hast ein Zimmer für zwei Nächte reserviert.',[
 ['Nín yǒu yùdìng ma?','您有预订吗？','Haben Sie reserviert?','Yǒu, wǒ dìng le yí ge fángjiān.','有，我订了一个房间。','Ja, ich habe ein Zimmer gebucht.'],
 ['Nín zhù jǐ wǎn?','您住几晚？','Wie viele Nächte bleiben Sie?','Wǒ zhù liǎng wǎn.','我住两晚。','Ich bleibe zwei Nächte.'],
 ['Qǐng gěi wǒ kàn yíxià nín de hùzhào.','请给我看一下您的护照。','Zeigen Sie mir bitte Ihren Reisepass.','Hǎo de, gěi nín.','好的，给您。','Gerne, bitte sehr.']]],
 ['Am Markt','Kaufe zwei Äpfel und bezahle.',[
 ['Nǐ yào mǎi shénme?','你要买什么？','Was möchtest du kaufen?','Wǒ yào mǎi píngguǒ.','我要买苹果。','Ich möchte Äpfel kaufen.'],
 ['Yào jǐ ge?','要几个？','Wie viele?','Liǎng ge. Yígòng duōshao qián?','两个。一共多少钱？','Zwei. Wie viel macht das zusammen?'],
 ['Yígòng wǔ kuài.','一共五块。','Zusammen fünf Yuan.','Gěi nǐ wǔ kuài. Xièxie!','给你五块。谢谢！','Hier sind fünf Yuan. Danke!']]],
 ['Im Taxi','Fahre zum Bahnhof und frage nach der Fahrzeit.',[
 ['Nín qù nǎr?','您去哪儿？','Wohin möchten Sie?','Qǐng sòng wǒ qù huǒchēzhàn.','请送我去火车站。','Bitte fahren Sie mich zum Bahnhof.'],
 ['Nín gǎn shíjiān ma?','您赶时间吗？','Haben Sie es eilig?','Yǒu yìdiǎn. Yào duō jiǔ?','有一点。要多久？','Ein bisschen. Wie lange dauert es?'],
 ['Dàgài èrshí fēnzhōng.','大概二十分钟。','Ungefähr zwanzig Minuten.','Hǎo de, máfan nín le.','好的，麻烦您了。','Gut, danke für Ihre Mühe.']]],
 ['Kennenlernen','Stelle dich vor. Passe die Antworten an dein Leben an.',[
 ['Nǐ shì nǎ guó rén?','你是哪国人？','Aus welchem Land kommst du?','Wǒ shì Déguó rén.','我是德国人。','Ich komme aus Deutschland.'],
 ['Nǐ zài nǎr gōngzuò?','你在哪儿工作？','Wo arbeitest du?','Wǒ zài xuéxiào gōngzuò.','我在学校工作。','Ich arbeite in einer Schule.'],
 ['Nǐ xǐhuan zuò shénme?','你喜欢做什么？','Was machst du gern?','Wǒ xǐhuan xué Hànyǔ.','我喜欢学汉语。','Ich lerne gern Chinesisch.']]],
 ['Am Bahnhof','Kaufe eine Fahrkarte nach Shanghai für morgen.',[
 ['Nín yào qù nǎr?','您要去哪儿？','Wohin möchten Sie fahren?','Wǒ yào qù Shànghǎi.','我要去上海。','Ich möchte nach Shanghai fahren.'],
 ['Nín shénme shíhou zǒu?','您什么时候走？','Wann möchten Sie fahren?','Míngtiān shàngwǔ.','明天上午。','Morgen Vormittag.'],
 ['Jiǔ diǎn de chē kěyǐ ma?','九点的车可以吗？','Passt der Zug um neun?','Kěyǐ, wǒ yào yì zhāng piào.','可以，我要一张票。','Ja, ich möchte eine Fahrkarte.']]]
]
function studioMenu(){
 page(studioMenu,0,`<div class="study"><div class="strip"><h1>Sprechtraining</h1></div>
 <section class="panel"><div class="tag">Deine Auswahl · ${list(1,true).length} Audiokarten</div><h2>Aussprache und Rhythmus</h2>
 <p>Bis zu zehn Karten aus den Filtern der Startseite. Das Mikrofon wird nur bei „Aufnehmen“ aktiviert.</p>
 <button class="primary wide" onclick="studioStart('record')">${icon('mic')} Aufnehmen und vergleichen</button>
 <button class="wide" onclick="studioStart('shadow')">${icon('wave')} Shadowing starten</button>
 <p>Erst zuhören, dann bei 50 und 75 % nachsprechen, bei normalem Tempo mitsprechen und zuletzt frei formulieren. Die Geschwindigkeit hängt von der Stimme ab.</p></section>
 ${['variation','dialog'].map((k,j)=>`<section class="panel"><div class="tag">A1–A2 · Vorbereitete Übungen</div><h2>${studioNames[k]}</h2><p>${j?'Hör zu und antworte in deiner Rolle. Die Musterantwort ist eine von mehreren Möglichkeiten.':'Sprich fünf Varianten eines Satzes und vergleiche mit dem Beispiel.'}</p>
 ${(j?dialogues:variations).map(([name],i)=>`<button class="wide" onclick="openSet('${k}',${i})">${name}</button>`).join('')}</section>`).join('')}
 <p>Deine Übungszeit zählt zum Zeitziel. Diese Zusatzübungen ändern keine Kartenbewertungen oder Wiederholungstermine.</p></div>`)
}
function openSet(k,i){
 let group=(k==='dialog'?dialogues:variations)[i]
 studioStart(k,group.at(-1).map(row=>({row,group,a:k==='dialog'?row[1]:group[3]})))
}
function variationView(c){
 let [name,base,de]=c.group,[tip,task]=c.row
 return `<div class="tag">${name}</div><h2>${base}</h2><p>${de}</p><button class="mid" onclick="studioListen()">Ausgangssatz hören</button><hr><p>${tip}</p><h2>${task}</h2>${studioAnswerButton()}`
}
function dialogView(c){
 let [name,role]=c.group
 return `<div class="tag">${name}</div><h3>${role}</h3><div class="row"><button onclick="dialogPlay()">Anhören</button><button onclick="dialogPlay(.62)">Langsam</button></div>
 <details><summary>Gesprächspartner einblenden</summary><h2>${c.row[0]}</h2><p>${c.row[2]}</p></details><hr><p>Antworte laut auf Mandarin.</p>${studioAnswerButton()}`
}
function dialogPlay(rate=.85){studioListen(rate)}
function studioAnswerButton(){return '<button class="primary wide" onclick="exampleAnswer()">Musterantwort hören</button><div id="example"></div>'}
function exampleAnswer(){
 let c=studio.ids[studio.i],dialog=studio.kind==='dialog',p=c.row[dialog?3:2],a=c.row[dialog?4:3]
 $('example').innerHTML='<div class="big answer">'+p+'</div>'+(dialog?'<p>'+c.row[5]+'</p>':'')
 haltStudio();playLine(a,.82);completeStudio()
}
function studioLinks(){
 return `<button class="wide audioLink speechEntry" onclick="studioMenu()">${icon('mic')}<span>Sprechtraining<small>Aufnahme, Shadowing, Sätze und Dialoge</small></span>${icon('play')}</button>`
}
