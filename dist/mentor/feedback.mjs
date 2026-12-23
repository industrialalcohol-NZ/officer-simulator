// Mentor reads the same evidence with prompts enabled or muted.
export const revision='1.0';
export function coach(s,key,kind,text){
 if(s.t<0)return;
 const h=s.habits[key]??={};
 const positive=kind==='good';
 if(!positive&&!h.gap)h.gap={time:s.t,text};
 if(positive&&!h.good)h.good={time:s.t,text,helped:!!h.prompt};
 if(!positive&&s.mentor&&s.phase!=='done')h.prompt=true;
 s.feedback.push({key,kind,text,t:s.t,shown:s.mentor&&s.phase!=='done',closing:s.phase==='done'});
}
