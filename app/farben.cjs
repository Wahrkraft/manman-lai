// Dunkle Ansicht: Ersetzt beim Bauen jede Farbe der Stylesheets durch eine Variable und berechnet ihren dunklen Wert.
// Neue Farben im CSS brauchen deshalb nichts weiter. Ausnahmen stehen unten in `fest` und in dunkel.css.
const fest={
 'bg-f5f7f3':'0e1614','bg-f6f8f6':'0e1614', // Seite
 'bg-ffffff':'182320',                      // Karten und Leisten
 'bg-08685e':'0f776b',                      // Hauptknöpfe mit weißer Schrift
 'bg-ffd877':'6b4f00','bg-ffe2a8':'70500f','bg-ffeec2':'4a3a12','bg-fff8e6':'2c2718', // Fundstellen im Text
 'bg-d6e8fa':'24496a',                      // Wörter der Lektion im Text
 'line-ffffff':'182320'
}
const roles=[[/^(background|background-color|accent-color|box-shadow)$/,'bg'],[/^(border|border-(top|right|bottom|left|color)|outline)$/,'line'],[/^(color|fill|stroke)$/,'fg']]
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,gam=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055
function toLab(hex){
 const [r,g,b]=[0,2,4].map(i=>lin(parseInt(hex.slice(i,i+2),16)/255))
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b)
 return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]
}
function toHex([L,a,b]){
 const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3
 return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]
  .map(v=>Math.round(255*gam(Math.min(1,Math.max(0,v)))).toString(16).padStart(2,'0')).join('')
}
// Helle Flächen werden dunkel, dunkle Schrift wird hell. Farbton bleibt, kräftige Flächen und helle Schrift bleiben unverändert.
function dark(role,hex){
 if(fest[role+'-'+hex])return fest[role+'-'+hex]
 const [L,a,b]=toLab(hex)
 if(role==='fg')return L>.72?hex:toHex([Math.min(.93,1.08-.55*L),a,b])
 if(L<.84)return hex
 return toHex([Math.min(.42,(role==='bg'?.25:.29)+(1-L)*.95),a*1.1,b*1.1])
}
// Liefert das CSS mit Variablen; die Definitionen für hell und dunkel stehen am Anfang.
function themed(css,extra=''){
 const used=new Map()
 const body=css.replace(/(^|[{;\s])([a-z-]+):([^;{}]+)/g,(all,before,prop,value)=>{
  const role=roles.find(([r])=>r.test(prop))?.[1]
  if(!role)return all
  return before+prop+':'+value.replace(/#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})\b|\bwhite\b/gi,(c,h)=>{
   if(!h)h='ffffff'
   if(h.length===3)h=[...h].map(x=>x+x).join('')
   h=h.toLowerCase()
   const kind=role==='fg'&&prop!=='color'&&toLab(h.slice(0,6))[0]>.72?'line':role
   // Durchscheinende Schatten bleiben dunkel.
   if(prop==='box-shadow'&&h.length===8)return c
   const name=kind+'-'+h
   used.set(name,[h,dark(kind,h.slice(0,6))+h.slice(6)])
   return `var(--${name})`
  })
 })
 const list=k=>[...used].map(([n,v])=>`--${n}:#${v[k]}`).join(';')
 return `:root{color-scheme:light;${list(0)}}html.dark{color-scheme:dark;${list(1)}}\n${body}\n${extra}`
}
module.exports={themed,dark,toLab}
