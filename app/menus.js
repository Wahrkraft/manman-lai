// Nur Menüs als Rückziele behalten. Einzelne Aufgaben, Lösungen und Formulare
// werden nie erneut gestartet. Keine DOM-Kopien oder Daten im Browser-Verlauf.
let menuTrail=[],currentMenu=null
function selectionHome(){home(selectionHome)}
function redrawToday(){home(currentMenu?.view===selectionHome?selectionHome:home)}
const menuNames=new Map([[home,'Heute'],[selectionHome,'Tagestraining'],[practice,'Üben'],[library,'Wortschatz'],[overview,'Lektionen'],
  [preferences,'Einstellungen'],[stats,'Fortschritt'],[openTutor,'Tutor'],[planner,'Unterricht planen'],
  [audit,'Wortschatz prüfen'],[dictionary,'Wörterbuch'],[examples,'Beispiele'],[imports,'Import'],
  [studioMenu,'Sprechtraining'],[trainingHub,'Meine Baustellen'],[audioSettings,'Audiomodus'],
  [voluntary,'Freie Runde'],[texts,'Texte'],[textView,'Text']])
const menuName=view=>menuNames.get(view)
function rememberMenu(m){
 const value=id=>$(id)?.value||''
 m.y=globalThis.scrollY||0
 const active=document.activeElement
 if(active&&$('app').contains?.(active))m.trigger=active.getAttribute('onclick')
 m.open=Array.from($('app').querySelectorAll?.('details')||[],d=>d.open)
 if(m.view===library)m.list=[value('groupSelect'),value('tagSelect'),value('query')]
 if(m.view===dictionary)m.arg=value('wordQuery')
 if(m.view===imports)m.raw=value('raw')
 if(m.view===planner)m.plan=[profileKey,{...draft}]
 return m
}
function menuPath(route){
 const [view,arg]=Array.isArray(route)?route:[route]
 const prev=currentMenu
 currentMenu={view,arg}
 if(view===home||view===swapVersion){menuTrail=[];return ''}
 if(prev&&prev.view!==home&&menuName(prev.view)&&prev.view!==view){
  menuTrail.push(rememberMenu(prev))
 }
 const index=menuTrail.findIndex(m=>m.view===view&&(view!==library||m.list[0]===libGroup&&m.list[1]===libTag))
 if(index>=0)menuTrail.length=index
 if(menuTrail.length>20)menuTrail.shift()
 if(!menuTrail.length&&tabRoots.includes(view)||focusViews.includes(view))return ''
 const name=menuName(menuTrail.at(-1)?.view||home)
 return `<button type="button" class="menuBack" aria-label="Zurück zu ${name}" onclick="menuBack()"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4m7-7-7 7 7 7"/></svg>${name}</button>`
}
function menuChanged(){
 const v=currentMenu?.view
 const changed=id=>{const el=$(id);return el&&el.value!==el.defaultValue}
 if(v===change)return changed('pin')||changed('de')
 if(v===oneOpen)return $('onePin').value||$('oneDe').value||$('oneTopic').value
 if(v===imports)return $('raw').value.trim()||!!$('confirmList')
 if(v===manageLesson)return changed('rename')
 if(v===assignGroup)return $('newName').value||$('assign').value
 if(v===editGoal)return changed('countGoal')||changed('timeGoal')||$('kind').value!==targets().type
 return false
}
function menuBack(){
 if(menuChanged()&&!confirm('Ungespeicherte Eingaben verwerfen und zurückgehen?'))return
 if((studio?.url||studio?.stream)&&!confirm('Sprechtraining verlassen und die aktuelle Aufnahme verwerfen?'))return
 return returnMenu()
}
function returnMenu(){
 if(menuTrail.length)stopRun()
 if(currentMenu?.view===oneOpen)oneTicket++
 if(currentMenu?.view===imports)clearPending()
 currentMenu=null
 let m=menuTrail.pop()
 if(!m)return home()
 const {view,arg}=m
 if(view===library){
  ;[libGroup,libTag,libQuery]=m.list
  if(!groups().some(([k])=>k===libGroup))libGroup=''
  library()
 }else if(view===examples||view===imports){
  const i=arg?db.cards.findIndex(c=>pair(c)===arg):-1
  if(arg&&i<0)return returnMenu()
  view(i)
  if(view===imports&&m.raw)$('raw').value=m.raw
 }else{
  if(view===planner)[profileKey,draft]=m.plan
  view(arg)
 }
 const app=$('app')
 app.querySelectorAll?.('details').forEach((el,i)=>{if(i<m.open.length)el.open=m.open[i]})
 scrollTo(0,m.y)
 const button=m.trigger&&Array.from(app.querySelectorAll('button')).find(b=>b.getAttribute('onclick')===m.trigger)
 const focus=button||app.querySelector?.('.menuBack')
 focus?.focus({preventScroll:true})
}
function topMenu(){
 currentMenu=null;menuTrail=[]
}
