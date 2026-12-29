import test from "node:test";
import assert from "node:assert/strict";
import {phase,tick,toggle,advance} from "./app/dashboard/clock.mjs";
test("reload and pause preserve elapsed time",()=>{
 const running=toggle(phase(),1000);
 const paused=toggle(JSON.parse(JSON.stringify(running)),61000);
 assert.equal(paused.left,1440);
 assert.equal(tick(paused,90000),paused);
 assert.equal(toggle(paused,100000).end,1540000);
});
test("sleep advances once and waits for next start",()=>{
 const next=tick(toggle(phase(),1),9999999);
 assert.equal(next.left,300);
 assert.equal(next.round,1);
 assert.equal(tick(next,10000000),next);
});
test("four sessions earn a long break; skips do not count",()=>{
 let s=phase();
 for(let i=0;i<4;i++){
 assert.equal(advance(s).round,i);
 const rest=tick(toggle(s,1),1500001);
 assert.equal(rest.left,i===3?900:300);
 s=tick(toggle(rest,1),900001);
 assert.equal(s.mode,0);
 }
 assert.equal(s.round,0);
});
test("task duration survives breaks",()=>{
 const s=phase(0,0,{minutes:40});
 assert.equal(advance(advance(s)).left,2400);
});
