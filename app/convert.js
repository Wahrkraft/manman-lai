let lexicon=null,loading=null
function loadModel(){
 if(lexicon)return Promise.resolve(lexicon)
 return loading??=fetch('mandarin-v1.txt').then(async r=>{
 if(!r.ok)throw Error()
 let raw=await r.text()
 if(!raw.includes('\n#\n'))throw Error()
 return lexicon=prepareModel(raw)
 }).catch(()=>{loading=null;return null})
}
function prepareModel(raw){
 let [terms,pairs]=raw.replaceAll('\r','').split('\n#\n'),lex=new Map(),big=new Map()
 for(let row of pairs.split('\n'))big.set(row.slice(0,2),Number(row.slice(2)))
 function put(p,w,d,f){
 let choices=lex.get(p)||[]
 let same=choices.find(v=>v.w===w)
 if(same){same.f=Math.max(same.f,f);same.d+=' '+d}
 else choices.push({w,d,f})
 lex.set(p,choices)
 }
 for(let line of terms.split('\n')){let [p,w,d,f]=line.split('|');put(p,w,d,+f)}
 for(let line of extras.split('\n')){let [p,w,d='']=line.split('|');put(p,w,d,52)}
 return {lex,big}
}
const extras=`xiūxi|休息|pause ausruhen
fūrén|夫人|frau gattin madame dame
rào|绕|umweg umwege herum
bǐrú|比如|beispielsweise beispiel
lìzi|例子|beispiel
jǔ|举|geben gebe nennen
bú|不|nicht
yì|一|eins eine ein
yí|一|eins eine ein
ge|个|zählwort
gè|个|zählwort
ma|吗|fragepartikel
ne|呢|fragepartikel
de|的|zugehörigkeitspartikel
le|了|veränderung abschluss
ba|吧
men|们
bu|不
me|么
zi|子
shì|试|versuchen ausprobieren probieren
shì|是|sein bin ist sind seid bist war waren
zài|再|nochmals nochmal erneut wieder
zài|在|befinden bin ist bist wohnst
zuò|做|machen tun mache machst
huà|话|worte äußerung
cí|词|wort wörter
jùzi|句子|satz
gēn|跟|mit folgen
yǒu|有|haben gibt
yī|一|eins
nǎr|哪儿|wo
zhèr|这儿|hier
nàr|那儿|dort
yíhuìr|一会儿|weile
yìdiǎn|一点|bisschen etwas
yíxià|一下|kurz
yíge|一个|ein eine
yíbiàn|一遍|einmal
yícì|一次|einmal
zhège|这个|dieses
nàge|那个|jenes
zěnmeyàng|怎么样|wie
shénme|什么|was
wǒmen|我们|wir
tā|他|er ihm ihn
tā|她|sie ihr
tā|它|es
tāmen|他们|sie
déyǔ|德语|deutsch
hànyǔ|汉语|chinesisch
pǔtōnghuà|普通话|standardmandarin mandarin
pīnyīn|拼音|pinyin
shēngcí|生词|vokabeln
yìsi|意思|bedeutung
shuō|说|sprechen sagen
shá|啥|was
tīngdǒng|听懂|verstehen
zhīdào|知道|wissen
rènshi|认识|kennen kennenlernen
gōngzuò|工作|arbeit arbeiten
xuésheng|学生|schüler student
xiàozhǎng|校长|schulleiter
fùzérén|负责人|leiter verantwortliche
jiàoyùbù|教育部|bildungsministerium
bāfálìyà|巴伐利亚|bayern
zhōu|州|bundesstaat bundesland
yǎnjing|眼睛|augen
zuǒbian|左边|links
yòubian|右边|rechts
guānxi|关系|beziehung
mànsù|慢速|langsam
mànmàn|慢慢|langsam
zhěnglǐ|整理|ordnen
màn|慢|langsam langsamer
dǒng|懂|verstehen verstehe
cháng|长|lang
cháng|常|oft häufig
biàn|遍|durchgang einmal
dì|第|erste ersten zweite zweiten dritte dritten
jiéshù|结束|beenden ende
jiǎndān|简单|einfach
shíjiān|时间|zeit
zàijiàn|再见|wiedersehen
huǒchēzhàn|火车站|bahnhof
zhōngguó|中国|china
xiǎng|想|möchte möchtest
zuò|坐|sitzen sitze sitzt
shàngkè|上课|unterricht
xièxie|谢谢|danke
shí|十|zehn
bā|八|acht
jiǔ|九|neun
chá|茶|tee
shuǐ|水|wasser
mǎ|马|pferd
mā|妈|mama
nǚ|女|frau
lǜ|绿|grün`
function infer(p,d,model=lexicon){
 if(!model||p.length>500)return ''
 let {lex,big}=model
 let de=new Set(d.toLowerCase().normalize().match(/[a-zäöüß]+/g)||[])
 let words=p.toLowerCase().normalize().replace(/[’'–-]/g,' ').match(/[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹḿ]+|[.,?!;:…，。？！]|[^\s]/gu)||[]
 let out='',prev=''
 for(let token of words){
 let punct={'.':'。',',':'，','?':'？','!':'！',';':'；',':':'：','…':'……'}
 if(punct[token]||'，。？！'.includes(token)){out+=punct[token]||token;prev='';continue}
 if(!/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹḿ]/.test(token)&&!lex.has(token))return ''
 let paths=[{v:0,w:''}]
 for(let i=0;i<token.length;i++){
 if(!paths[i])continue
 for(let j=i+1;j<=Math.min(i+24,token.length);j++){
 let opts=lex.get(token.slice(i,j))
 if(!opts)continue
 for(let opt of opts){
 let hit=0
 for(let t of opt.d.split(' '))if(t&&de.has(t))hit=Math.max(hit,t.length>=4?12:6)
 let before=paths[i].w.slice(-1)||prev
 let v=paths[i].v-11+opt.f/12+hit+(big.get(before+opt.w[0])||0)/18+(i===0&&j===token.length?10:0)
 if(!paths[j]||paths[j].v<v)paths[j]={v,w:paths[i].w+opt.w}
 }
 }
 }
 let w=paths[token.length]?.w
 if(!w)return ''
 if(token==='dì'&&/dì\s+(yī|èr|sān|sì|wǔ|liù|qī|bā|jiǔ|shí)/i.test(p))w='第'
 if(token==='de'&&prev==='说'&&/shuō\s+de\s+hěn/i.test(p))w='得'
 if(token==='zài'&&/zài\s+shuō/i.test(p)&&/noch|wieder|erneut/i.test(d))w='再'
 out+=w;prev=w.slice(-1)
 }
 return han.test(out)?out:''
}
