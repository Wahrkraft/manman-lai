// Letzte Bewertung zurücknehmen. Der Schnappschuss gilt nur für die Karte direkt nach der Bewertung oder das
// Rundenende und nur, solange die Bewertung noch nicht abgeglichen ist: merge übernimmt immer die neuere
// Bewertung, eine schon gesendete käme sonst beim nächsten Abgleich zurück.
let lastRating=null
function noteRating(){
 const q=queue[0],c=db.cards[q.i]
 return {q,c,s:c.s[q.m],keep:{pause:c.pause,finishedAt:c.finishedAt},queue:queue.slice(),total,miss:miss.slice(),seen,again,day:today()}
}
const undoable=()=>!!lastRating&&lastRating.next===queue
function forgetRating(){
 lastRating=null
 const btn=$('undoLast');if(btn)btn.hidden=true
}
function undoButton(long=false){
 return undoable()?`<button id="undoLast" class="undoLast${long?' long':''}" aria-label="Letzte Bewertung zurücknehmen" onclick="undoRating()">↶ ${long?'Letzte Bewertung zurücknehmen':'Zurück'}</button>`:''
}
function undoRating(){
 if(!undoable())return
 const u=lastRating,{c,q}=u
 lastRating=null
 c.s[q.m]=u.s
 for(const [k,v] of Object.entries(u.keep))if(v===undefined)delete c[k];else c[k]=v
 for(const x of Object.values(db.sessions||{})){const j=x.events.lastIndexOf(u.event);if(j>=0){x.events.splice(j,1);x.v++;break}}
 for(const days of [db.counts[device],db.log])if(days?.[u.day]&&!--days[u.day])delete days[u.day]
 u.run.ratings[u.r]--
 if(u.r<2)u.run.bad.pop()
 if(!run)clockStart=Date.now()
 run=u.run
 queue=u.queue;total=u.total;miss=u.miss;seen=u.seen;again=u.again
 save();card(true)
}
