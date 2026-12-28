import assert from 'node:assert/strict';
import {publish} from './app/api/calendar/sync.mjs';
const events=new Map();let n=0;
const day='2027-01-12';
let busy=[];
const api=async(path,method='GET',body)=>{
 if(path==='freeBusy')return {calendars:{primary:{busy}}};
 if(method==='GET')return {items:[...events.values()]};
 const id=method==='POST'?String(++n):path.split('/').pop();
 if(method==='DELETE')events.delete(id);else events.set(id,{...body,id});
};
const run=(tasks=[])=>publish(api,'test',day,[],tasks,[],Date.parse(day+'T00:00:00+05:30'));
await run();assert.equal(n,3);await run();assert.equal(n,3);
busy=[{start:day+'T08:00:00+05:30',end:day+'T09:00:00+05:30'}];
await run();assert.equal(n,3);
assert.ok([...events.values()].every(x=>Date.parse(x.start.dateTime)>=Date.parse(busy[0].end)&&x.reminders.overrides[0].minutes===10));
const id=events.get('1').extendedProperties.private.paceKey;
await run([{id,kind:"daily",completed_at:day,minutes:30}]);assert.equal(events.size,2);
busy=[{start:day+'T00:00:00+05:30',end:day+'T23:59:59+05:30'}];
await run();assert.equal(events.size,0);console.log('passed')
