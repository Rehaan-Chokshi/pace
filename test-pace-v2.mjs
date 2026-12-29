import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { daily,authorized } from "./app/api/cron/daily/jobs.mjs";
import { parseTimetable,record,overlaps } from "./app/dashboard/timetable.mjs";
import { arrange,dateOf } from "./app/dashboard/schedule.mjs";
const cat=["Polynomials","Indices and Surds","Logarithms","Set Theory","Sequences and Series","Triangles I"].map((title,i)=>({title,subject:"QA",module:i===5?3:2,code:i===5?"QA-3.1":"QA-2."+(6+i)}));
const example='<header>27CA03 · December 2026</header><main><details><summary>28 Dec – 3 Jan</summary><div class="c"><div class="d"><b>31</b>Thu</div><div class="i"><div class="t">Lines, Angles, Triangles-I – Part A</div><div class="m">4:00 PM – 6:00 PM · Room · Quant</div></div></div></details></main>';
test("reject missing or wrong cron credentials",()=>{
 const secret="test-value-for-local-tests";
 assert.ok(!authorized(null,secret)&&!authorized("Bearer undefined",undefined)&&!authorized("Bearer "+secret+"x",secret));
 assert.ok(authorized("Bearer "+secret,secret));
});
test("IST rollover and isolation of expired accounts",async()=>{
 const d=dateOf("2026-12-30T19:00:00Z");
 assert.equal(d,"2026-12-31");
 let where=[],moved;
 const chain={update(arg){moved=arg;return this},eq(...x){where.push(x);return this},is(...x){where.push(x);return this},lt(...x){where.push(x);return {count:1}},select(){return this},order(){return this},limit(){return {data:[{user_id:"a"},{user_id:"b"},{user_id:"c"}]}}};
 const report=await daily({from:()=>chain},d,async ({uid})=>{if(uid==="a")throw Error("consent");if(uid==="b")throw Error("busy");return {connected:true}},Infinity);
 assert.deepEqual(moved,{planned_date:d});
 assert.deepEqual(where,[["kind","personal"],["important",false],["completed_at",null],["planned_date",d]]);
 assert.deepEqual(report,{day:d,moved:1,synced:1,failed:1,busy:1,partial:false});
});
test("batch filtering, overlap detection, chapter unlock and busy blocks",()=>{
 assert.throws(()=>parseTimetable(example,cat,"27CA04"));
 const r=parseTimetable(example,cat).rows[0],lesson=record(r,"demo");
 assert.equal(r.chapter,"QA-3.1");
 assert.ok(overlaps(lesson,{...lesson,starts_at:new Date(lesson.starts_at).toISOString()}));
 assert.ok(!arrange("2026-12-30",cat,[],[lesson]).some(x=>x.chapter===r.chapter));
 const exercise=busy=>arrange(r.date,cat,[],[lesson],busy).find(x=>x.chapter===r.chapter);
 assert.equal(exercise([]).s,1110);
 assert.equal(exercise([[1110,1140]]).s,1140);
 assert.equal(exercise([[1110,1440]]).s,null);
 assert.ok(exercise([]).important);
});
test("simple table, unknown classes, no invented dates",()=>{
 const table='<table><tr><th>Date</th><th>Topic</th><th>Time</th></tr><tr><td>12/01/2027</td><td>Extra class</td><td>10:30 AM – 12:30 PM</td></tr></table>';
 const r=parseTimetable(table,cat).rows[0];
 assert.equal(r.chapter,"");assert.equal(r.end,"12:30");
 assert.throws(()=>parseTimetable(table.replace("12/01","31/02"),cat));
});
if(process.argv[2])test("Vadodara December 2026 original HTML",()=>{
 const {rows,skipped}=parseTimetable(readFileSync(process.argv[2],"utf8"),cat);
 assert.equal(skipped,0);assert.equal(rows.length,10);
 assert.deepEqual(rows.map(x=>+x.date.slice(-2)),[1,3,11,17,19,20,22,24,26,31]);
 assert.equal(rows.filter(r=>r.chapter).length,7);
 assert.equal(rows[2].end,"21:00");assert.equal(rows[5].start,"10:30");
 assert.equal(rows[6].chapter,rows[7].chapter);assert.equal(rows.at(-1).chapter,"QA-3.1");
 const saved=rows.map(r=>record(r,"u"));
 assert.ok(rows.every(r=>saved.some(s=>overlaps(record(r,"u"),s))));
 const actual=arrange("2026-12-31",cat,[],[saved.at(-1)]);
 assert.equal(actual.find(x=>x.chapter==="QA-3.1").s,1110);
});
