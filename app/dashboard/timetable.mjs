// Extract text only. Never inject uploaded markup or follow homework links.
const months="jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const pad=n=>String(n).padStart(2,"0");
function text(html){
 return html.replace(/<[^>]*>/g," ").replace(/&(amp|nbsp|ndash|mdash|quot|apos|#\d+|#x[\da-f]+);/gi,(_,v)=>{
  if(v.startsWith("#")){
   const n=Number(v.slice(1).replace(/^x/i,"0x"));
   return n<=1114111?String.fromCodePoint(n):" ";
  }
  return {amp:"&",nbsp:" ",ndash:"–",mdash:"—",quot:'"',apos:"'"}[v.toLowerCase()];
 }).replace(/\s+/g," ").trim();
}
function norm(t){return t.toLowerCase().replace(/&/g," and ").replace(/[^a-z0-9]+/g," ").trim()}
const alias={
 "polynomials and algebraic formulas":"Polynomials",
 "surds and indices":"Indices and Surds",
 "sequence and series":"Sequences and Series",
 "lines angles triangles i":"Triangles I",
 "lines angles triangles ii":"Triangles II"
};
function chapterFor(title,chapters){
 const code=title.match(/\b(?:QA|LR|DI|VA)\s*-\s*(?:Intro|\d+\.\d+)\b/i)?.[0]?.replace(/\s/g,"").toUpperCase();
 if(code)return chapters.find(c=>c.code.toUpperCase()===code)?.code||"";
 const key=norm(title).replace(/ part [a-z0-9]+$/,"");
 const matches=chapters.filter(c=>norm(c.title)===norm(alias[key]||key));
 return matches.length===1?matches[0].code:"";
}
function times(s){
 const pair=[...s.matchAll(/\b(\d{1,2}):([0-5]\d)\s*([ap]\.?m\.?)?/ig)];
 if(pair.length!==2)return [];
 return pair.map(([,h,m,ap])=>{
  if(ap?(+h<1||+h>12):+h>23)return "";
  return pad(ap?+h%12+(/^p/i.test(ap)?12:0):+h)+":"+m;
 });
}
function date(y,m,d){
 if(!y||!m||!d)return "";
 const s=[y,pad(m),pad(d)].join("-");
 return Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s)?s:"";
}
function fullDate(s){
 const a=s.match(/\b(20\d\d)[-/.](\d\d?)[-/.](\d\d?)\b/);
 if(a)return date(+a[1],+a[2],+a[3]);
 const b=s.match(/\b(\d\d?)[-/. ]([a-z]{3,9}|\d\d?)[-/. ](20\d\d|\d\d)\b/i);
 if(!b)return "";
 return date(+b[3]<100?2000+Number(b[3]):+b[3],+b[2]||months.indexOf(b[2].toLowerCase().slice(0,3))+1,+b[1]);
}
export function parseTimetable(source,catalog,batch="27CA03"){
 if(source.length>2000000)throw Error("Use an HTML file smaller than 2 MB.");
 const html=source.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi," ");
 const header=text(html.split(/<main\b|<details\b|<table\b/i)[0]);
 const mainBatch=header.match(/\b\d{2}CA\d{2}\b/i)?.[0];
 const filter=batch.trim().toUpperCase();
 if(filter&&mainBatch&&mainBatch.toUpperCase()!==filter)throw Error("This schedule is for "+mainBatch+". Check your batch.");
 const month=header.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(20\d\d)\b/i);
 const rows=[];let skipped=0;
 function push(title,d,range,location="",weekday=""){
  const [start,end]=times(range);
  if(!title||!d||!start||!end||start>=end){skipped++;return}
  if(weekday&&weekday.toLowerCase()!==["sun","mon","tue","wed","thu","fri","sat"][new Date(d).getUTCDay()]){skipped++;return}
  if(rows.length>=150)throw Error("Use one month at a time.");
  rows.push({title:title.slice(0,180),date:d,start,end,location:location.slice(0,100),chapter:chapterFor(title,catalog)});
 }
 const cards=html.split(/<div\b[^>]*\bclass\s*=\s*["']c["'][^>]*>/i).slice(1);
 for(const card of cards){
  const field=k=>text(card.match(new RegExp('<div[^>]*class=["\x27]'+k+'["\x27][^>]*>([\\s\\S]*?)</div>','i'))?.[1]||"");
  const day=field("d").match(/^(\d{1,2})\s*([a-z]{3})?/i);
  const [range,room]=field("m").split("·");
  if(!month||!day){skipped++;continue}
  push(field("t"),date(+month[2],months.indexOf(month[1].toLowerCase())+1,+day[1]),range,room?.trim(),day[2]);
 }
 // Also accept simple tables with a date, topic, and start/end times per row.
 if(!cards.length){
  let topic=-1;
  for(const row of html.split(/<tr\b[^>]*>/i).slice(1)){
   const cells=[...row.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(m=>text(m[1]));
   const line=cells.join(" ");
   if(!/\d/.test(line)){topic=cells.findIndex(x=>/topic|chapter|session|subject/i.test(x));continue}
   if(filter&&/\b\d{2}CA\d{2}\b/i.test(line)&&!line.toUpperCase().includes(filter))continue;
   const t=cells[topic]||cells.find(x=>chapterFor(x,catalog))||cells.find(x=>/[a-z]{3}/i.test(x)&&!fullDate(x)&&!x.includes(":"));
   push(t,fullDate(line),line);
  }
 }
 if(!rows.length)throw Error("No matching classes found. Check the batch, dates and HTML format.");
 return {rows,skipped,batch:mainBatch||filter};
}
export function record(row,uid){
 return {user_id:uid,chapter:row.chapter||null,title:"IMS · "+row.title+(row.location?" · "+row.location:""),
 starts_at:row.date+"T"+row.start+":00+05:30",ends_at:row.date+"T"+row.end+":00+05:30"};
}
export function overlaps(a,b){
 return Date.parse(a.starts_at)<Date.parse(b.ends_at)&&Date.parse(b.starts_at)<Date.parse(a.ends_at);
}
