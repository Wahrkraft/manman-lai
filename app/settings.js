// Einstellungen als kurze Liste mit Unterseiten.
function prefRow(go,title,value='',warn=false){return `<button class="pickRow" onclick="${go}"><span><b>${title}</b></span>${value!==''?`<em${warn?' class="warn"':''}>${esc(String(value))}</em>`:''}<i aria-hidden="true">›</i></button>`}
function goalText(){const g=targets(),n=newLimit();return (g.type==='time'?g.minutes+' min':g.type==='cards'?g.cards+' Karten':g.cards+' Karten · '+g.minutes+' min')+' · '+(n===Infinity?'neu ohne Limit':n+' neu')}
function preferences(){
 const ai=aiChoice(),v=mandarin(),size=({large:'Größer',pinyin:'Pinyin extra groß'})[deviceOption('size')]||'Standard',look=themes.find(([k])=>k===deviceOption('theme'))?.[1]||'Hell',gh=ghConfig(),{percent}=syncSize()
 page(preferences,'settings',`<div class="study"><h1>Einstellungen</h1>
 <h2 class="pickHead">Ton</h2><section class="panel pickGroup single">${prefRow('prefSound()','Stimmen und Tempo',(ai?ai[1].split(' · ')[0]:v?voiceName(v,0).split(' · ')[0]:'Automatisch')+' · '+(speeds[prefs.speed]||''))}${prefRow('prefAudio()','KI-Audio verwalten',(packCount().match(/^\d+/)||['0'])[0]+' Karten')}</section>
 <h2 class="pickHead">Lernen</h2><section class="panel pickGroup single">${prefRow('editGoal()','Tagesziel',goalText())}${prefRow('prefDisplay()','Anzeige',look+' · Schrift '+size)}</section>
 <h2 class="pickHead">Daten</h2><section class="panel pickGroup single">${prefRow('prefSync()','Abgleich zwischen Geräten',gh?'Verbunden':'Aus',!gh)}${prefRow('vault()','Sicherungen und Export')}${prefRow('prefSync()','Speicher',Math.floor(percent)+' %')}</section></div>`)
 refreshVoices()
}
function prefSound(){page(prefSound,'settings',`<div class="study"><h1>Stimmen und Tempo</h1>${soundPanel()}</div>`);refreshVoices()}
function prefAudio(){page(prefAudio,'settings',`<div class="study"><h1>KI-Audio</h1>${packPanel()}</div>`)}
const themes=[['','Hell'],['dark','Dunkel'],['auto','Wie das Gerät']]
function prefDisplay(){page(prefDisplay,'settings',`<div class="study"><h1>Anzeige</h1><section class="panel"><label class="choice">Ansicht<select id="pickTheme" onchange="saveOption('theme',this.value)">${options(themes,deviceOption('theme'))}</select></label><label class="choice">Schrift<select onchange="saveOption('size',this.value)">${options([['','Standard'],['large','Größer'],['pinyin','Pinyin extra groß']],deviceOption('size'))}</select></label></section></div>`)}
function prefSync(){page(prefSync,'settings',`<div class="study"><h1>Abgleich und Speicher</h1>${syncPanel()}<section class="panel"><h2>Speicher</h2>${storagePanel()}<button class="wide" onclick="vault()">Sicherungen und Export</button></section></div>`)}
for(const [view,name] of [[prefSound,'Stimmen und Tempo'],[prefAudio,'KI-Audio'],[prefDisplay,'Anzeige'],[prefSync,'Abgleich']])menuNames.set(view,name)
