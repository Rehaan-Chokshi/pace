import {test} from "node:test";
import assert from "node:assert/strict";
import {arrange,nextStep} from "./app/dashboard/schedule.mjs";
const day="2026-12-29";
const c={module:1,subject:"QA",title:"Percentages",code:"QA-1.5"};
const record=step=>({step,chapter:c.code,kind:"chapter",title:c.title,minutes:40,planned_date:"2026-12-28",completed_at:"2026-12-29T00:00:00Z"});
const plan=tasks=>arrange(day,[c],tasks,[]).filter(x=>x.chapter);
test("complete out of order, reopen and reset",()=>{
 const all=Array.from({length:7},(_,i)=>record(i+1));
 assert.equal(plan([record(5)])[0].step,1);
 assert.equal(plan(all).length,0);
 assert.equal(nextStep(c.code,all),0);
 assert.equal(plan(all.filter(t=>t.step!==3))[0].step,3);
 assert.equal(plan([])[0].step,1);
});
test("extra work logged today doesn't consume a future slot or duplicate itself",()=>{
 const manual={...record(5),planned_date:day,starts_at:day+"T04:00:00Z"};
 const rows=plan([manual]);
 assert.equal(rows.length,1);assert.equal(rows[0].logged,true);
 assert.equal(rows[0].s,null);
});
test("recording progress opens an untaught module without changing the IMS timetable",()=>{
 const catalog=[{...c,module:3}];
 assert.equal(arrange(day,catalog,[],[]).some(x=>x.chapter),false);
 assert.equal(arrange(day,catalog,[record(1)],[]).find(x=>x.chapter).step,2);
});
