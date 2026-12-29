import {test} from "node:test";
import assert from "node:assert/strict";
import {routines,template,week} from "./app/dashboard/routines.mjs";
import {arrange} from "./app/dashboard/schedule.mjs";
import {publish} from "./app/api/calendar/sync.mjs";

const tue="2026-12-29",wed="2026-12-30";
const r={id:"335485b3-d9b2-48ef-b001-610fe12ff0aa",title:"Read a chapter",days:week,mode:"any",minutes:0,start:tue};
const save=changes=>template({...r,...changes},"owner",tue);
const plan=(tasks,day=tue,busy=[])=>arrange(day,[],tasks,[],busy);
const routine=(tasks,day=tue)=>plan(tasks,day).find(x=>x.series===r.id);

test("weekday selection, start date, skip a single date and restore",()=>{
 const rule=save({days:[2,4]});
 assert.ok(routine([rule]));assert.ok(!routine([rule],wed));
 assert.ok(!routine([save({start:wed})]));
 const skipped=save({skip:tue});
 assert.ok(!routine([skipped]));assert.ok(routine([skipped],wed));
 assert.ok(routine([save({skip:""})]));
});
test("anytime rows consume no time and have independent daily completions",()=>{
 const rule=save({}),item=routine([rule]);
 assert.equal(item.s,null);assert.equal(item.minutes,0);
 assert.deepEqual(plan([rule]).filter(x=>!x.anytime),plan([]));
 const done={...item,completed_at:tue,planned_date:tue,minutes:1};
 assert.equal(routine([rule,done]).completed_at,tue);
 assert.equal(routine([rule,done],wed).completed_at,null);
 assert.equal(routine([done]),undefined);
});
test("time blocks reserve a slot, conflicts are visible, flexible tasks move",()=>{
 const fixed=save({mode:"fixed",at:480,minutes:30});
 assert.equal(routine([fixed]).s,480);
 assert.equal(plan([fixed]).find(x=>x.title==="Read the newspaper").s,510);
 assert.equal(plan([fixed],tue,[[485,500]]).find(x=>x.series===r.id).conflict,true);
 const flex=save({mode:"flex",minutes:15});
 const s=routine([flex]).s;
 assert.ok(plan([flex],tue,[[s,s+20]]).find(x=>x.series===r.id).s>=s+20);
});
test("default edits and removal persist without affecting other users or imported lessons",()=>{
 for(const item of routines([])){
  const deleted=template({...item,disabled:true},"owner",tue);
  assert.ok(!routines([deleted]).some(x=>x.id===item.id));
  assert.ok(routines([]).some(x=>x.id===item.id));
 }
 const paper=routines([])[0],item=template({...paper,title:"News",days:[2]},"owner",tue);
 assert.equal(plan([item]).find(x=>x.title==="News").id,"00000000-0000-4000-8000-202612290000");
 assert.ok(!plan([item],wed).some(x=>x.title==="News"));
 const ims=template({...routines([]).find(x=>x.ims),disabled:true},"owner",tue);
 const day=arrange(tue,[],[ims],[{title:"Special class",starts_at:tue+"T11:00Z",ends_at:tue+"T13:00Z"}]);
 assert.ok(day.some(x=>x.title==="Special class"));
});
test("reject missing days and times over midnight",()=>{
 assert.throws(()=>save({days:[]}));
 assert.throws(()=>save({mode:"fixed",minutes:30,at:1430}));
});
test("Calendar never posts anytime items, updates timed routines and removes future deleted events",async()=>{
 const events=new Map();let k=0;
 const api=async(path,method="GET",body)=>{
  if(path==="freeBusy")return {calendars:{primary:{busy:[]}}};
  if(method==="GET")return {items:[...events.values()]};
  const id=method==="POST"?String(++k):path.split("/").pop();
  if(method==="DELETE")events.delete(id);else events.set(id,{...body,id});
 };
 const run=tasks=>publish(api,"test",tue,[],tasks,[],Date.parse(tue+"T00:00:00+05:30"));
 await run([save({})]);assert.equal(events.size,3);
 const timed=save({mode:"fixed",at:360,minutes:15});
 await run([timed]);await run([timed]);assert.equal(events.size,4);
 await run([save({mode:"fixed",at:350,minutes:15})]);assert.equal(events.size,4);
 await run([]);assert.equal(events.size,3);
});
