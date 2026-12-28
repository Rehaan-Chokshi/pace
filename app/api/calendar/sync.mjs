import {arrange,steps} from "../../dashboard/schedule.mjs";
export async function publish(api,id,day,catalog,tasks,lessons,now){
 const base=Date.parse(day+"T00:00:00+05:30"),iso=m=>new Date(base+m*60000).toISOString();
 const timeMin=iso(0),timeMax=iso(1440);
 const result=await api("freeBusy","POST",{timeMin,timeMax,items:[{id:"primary"}]});
 const primary=result.calendars?.primary;
 if(!primary?.busy||primary.errors?.length)throw Error("permission");
 const busy=primary.busy.map(x=>[Math.max(0,Math.floor((Date.parse(x.start)-base)/60000)),Math.min(1440,Math.ceil((Date.parse(x.end)-base)/60000))]);
 const rows=arrange(day,catalog,tasks,lessons,busy);
 const url="calendars/"+encodeURIComponent(id)+"/events";
 const query=new URLSearchParams({timeMin,timeMax,privateExtendedProperty:"paceDay="+day,maxResults:"2500"});
 const list=await api(url+"?"+query);
 if(list.nextPageToken)throw Error("limit");
 const existing=(list.items||[]).filter(e=>e.extendedProperties?.private?.paceKey);
 let count=0;
 for(const x of rows){
  if(x.fixed||x.completed_at||x.s===null||base+x.s*60000<=now)continue;
  const key=x.chapter?x.chapter+"-"+x.step:x.id;
  const event={summary:x.title+(x.step?" · "+steps[x.step-1]:""),start:{dateTime:iso(x.s)},end:{dateTime:iso(x.e)},extendedProperties:{private:{paceDay:day,paceKey:key}},reminders:{useDefault:false,overrides:[{method:"popup",minutes:10}]}};
  const ix=existing.findIndex(e=>e.extendedProperties.private.paceKey===key);
  if(ix<0)await api(url,"POST",event);
  else{
   const old=existing.splice(ix,1)[0];
   if(old.summary!==event.summary||Date.parse(old.start.dateTime)!==Date.parse(iso(x.s))||Date.parse(old.end.dateTime)!==Date.parse(iso(x.e)))await api(url+"/"+encodeURIComponent(old.id),"PATCH",event);
  }
  count++;
 }
 for(const e of existing)if(Date.parse(e.start.dateTime)>now)await api(url+"/"+encodeURIComponent(e.id),"DELETE");
 return {busy,count};
}
