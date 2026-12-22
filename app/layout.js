// Ruhiges Layout: Übungen im Vollbild, kompakte Statusanzeige, Menüs ohne Doppelungen.
const focusViews=[card,toneQuestion]
const tabRoots=[practice,library,overview,dictionary,texts,openTutor,stats,preferences]

// Unsichtbare Fläche hinter einem offenen ••• oder ＋ Menü: Ein Tipp daneben schließt nur das Menü.
// Als echter Knopf, weil Safari auf dem iPhone Tipps auf leere Stellen nicht als Klick meldet.
const menuShade='<button type="button" class="menuShade" tabindex="-1" aria-label="Menü schließen" onclick="shutMenu(this.parentElement)"></button>'
function shutMenu(el){
 el.open=false
 el.querySelector('summary')?.focus({preventScroll:true})
}
document.addEventListener('keydown',e=>{
 const el=e.key==='Escape'&&document.querySelector('.runMore[open],.pop[open]')
 if(el)shutMenu(el)
})

function runBar(step,count,menu,exit='home()'){
 const close='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>'
 return `<div class="runBar"><button class="round runClose" aria-label="Runde beenden" onclick="${exit}">${close}</button><div class="progress"><div style="width:${step*100/count}%"></div></div><span class="runCount">${step}/${count}</span>${menu?`<details class="runMore"><summary aria-label="Weitere Aktionen">•••</summary>${menuShade}<div class="runMenu">${menu}</div></details>`:''}</div>`
}
function cardMenu(i){return tutorMark(i)+`<button class="deferCard" onclick="deferQuestion(${i},'card')">Zurückstellen</button>`}
