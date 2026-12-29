export const labels=["Focus","Short break","Long break"];
export function phase(mode=0,round=0,task=null){
 const seconds=(mode===0?task?.minutes||25:mode===1?5:15)*60;
 return {mode,round,task,seconds,left:seconds,end:0,ready:false};
}
export function tick(s,now){
 if(!s.end)return s;
 const left=Math.max(0,Math.ceil((s.end-now)/1000));
 if(left)return left===s.left?s:{...s,left};
 return advance(s,true);
}
export function advance(s,finished=false){
 const round=s.round+Number(finished&&s.mode===0);
 return {...phase(s.mode?0:round>=4?2:1,round%4,s.task),ready:finished};
}
export function toggle(s,now){
 return s.end?{...tick(s,now),end:0}:{...s,end:now+s.left*1000,ready:false};
}
