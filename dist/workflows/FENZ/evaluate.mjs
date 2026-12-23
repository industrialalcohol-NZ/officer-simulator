import {coach} from '../../mentor/feedback.mjs';
// The rubric receives observations and officer records. Hidden fire status is
// used only for physical task completion and post-exercise review.
export function checks(s){
 const o=s.office;
 return {...o,people:['Accounted for','With ambulance','Outside'].includes(s.people),
  sectors:s.views.every((v,i)=>v||s.reports[i]),control:!s.activeFire&&!s.neighbour&&!s.world.escaped,
  accounted:o.accounted&&!s.incident&&!s.crew.some(c=>['search','distress'].includes(c.job?.task)),
  owner:!!(o.owner&&o.handover?.trim())};
}
export function gaps(s,policy=s.policy){
 const facts=checks(s);
 return policy.rules.filter(([id,,,,,,requires])=>!facts[id]||requires.some(k=>!facts[k]))
  .map(([id,phase,name,desc,ref,priority])=>[false,name,desc,policy.ref[ref],priority,id]);
}
export function invalidate(s,event){
 if(s.policy.invalidatesReview.includes(event))s.office.review=false;
 if(['damage','mayday'].includes(event))s.office.accounted=false;
}
export function monitor(s){
 if(s.activeFire||s.neighbour)s.office.heat=false;
 if(s.phase!=='scene')return;
 const facts=checks(s);
 for(const r of s.policy.reminders){
  if((s.t-s.activeAt)*10<r.after||facts[r.id]||s.flags['prompt'+r.id])continue;
  s.flags['prompt'+r.id]=true;
  coach(s,r.name,'ask',r.prompt);
 }
}
export function evaluateAction(s,a){
 const o=s.office;
 switch(a.kind){
  case 'mobile':
   o.turnout=!!a.checked;coach(s,'Turnout',o.turnout?'good':'ask',o.turnout?'You checked crew capability and shared the initial risk.':'How will you confirm the crew understands its roles and limits?');break;
  case 'arrive':case 'repark':
   o.position=a.park!=='Drive';
   coach(s,'Position',o.position?'good':'fix',o.position?'Access for the next crew remains clear.':'The appliance is blocking access. Review parking and update incoming crews.');break;
  case 'walk':case 'move3':
   if(checks(s).sectors&&!s.flags.circuit){s.flags.circuit=true;coach(s,'Size-up','good','You have observations from all four sides. Compare how recent they are and what could be obscured.')}break;
  case 'plan':case 'review':{
   const plan=a.kind==='plan';
   if(plan&&s.wild)o.laces=!!a.laces;
   coach(s,plan?'Action plan':'Reassessment','good',plan?'You recorded a plan. Check each crew understands its part.':'You recorded a reassessment. Check whether the controls work.');
   if(plan&&s.wild&&!o.laces)coach(s,'LACES','ask','How will crews recognise and respond to changing escape conditions?');
   break;
  }
  case 'order':{
   const k=a.task;
   if(!a.limit)coach(s,'Crew briefing','ask','What limits apply to this assignment?');
   else if(a.report)coach(s,'Crew briefing','good','You set a limit and a reporting trigger.');
   if(k==='supply')coach(s,'Water','good','You assigned responsibility for supply. Confirm the result before relying on it.');
   if(k==='attack'&&!s.water&&!s.crew.some(c=>c.job?.task==='supply')&&!s.tanker)coach(s,'Water','ask','Your line depends on the tank. Who is securing a sustained supply?');
   if(k==='observe'&&a.limit)coach(s,'Size-up','good','You delegated an observation. Wait for the report before relying on that sector.');
   if(k==='verify')coach(s,'Life risk','good','You assigned someone to verify the report. Keep the uncertainty visible until they reply.');
   if(k==='rescue')coach(s,'Mayday','good','Rescue coordination is assigned. Keep the rest of the incident and crew accountability under review.');
   break;
  }
 }
}

export function signal(s,key){
 const message=s.policy.signals[key];
 if(message)coach(s,...message);
}
