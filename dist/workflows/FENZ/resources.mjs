import {coach} from '../../mentor/feedback.mjs';
export const labels={pumps:'Pumps',tankers:'Tankers',ladders:'Turntable ladders'};
export const services=['Police','Ambulance','Power'];
const alarms=['','first','second','third','fourth','fifth'];
export const total=(s,type)=>s.ops.units.filter(u=>u.type===type).length;
export function initialUnits(){
 return [{id:'771',type:'pumps',crew:1,status:'Assigned'},{id:'757',type:'pumps',crew:2,status:'Assigned'}];
}
function addUnit(s,type,note){
 const number=total(s,type)+1;
 const service=services.includes(type);
 const id=service?type:({pumps:'Pump ',tankers:'Tanker ',ladders:'Ladder '})[type]+number;
 const lead=s.policy.response.travel[type]/10+(s.cfg.level==='Hard'?18:0);
 const u={type,id,status:'Requested',t:s.t,due:s.t+lead+Math.max(0,number-(type==='pumps'?3:1))*6};
 if(type==='pumps'){
  if(number===3){u.crew=3;s.crew[3].name=id}
  else u.crew=s.crew.push({name:id,here:false,job:null,place:0,since:0})-1;
 }
 s.ops.units.push(u);
 note(s,'FireCom',id+' requested. Awaiting assignment.');
}
export function requestResources(s,a,note){
 const ops=s.ops,level=+a.alarm||ops.alarm;
 const message=[];
 const raised=level>ops.alarm&&!!alarms[level];
 if(a.recognition&&a.recognition!==ops.recognition){
  ops.recognition=a.recognition;
  if(a.recognition==='Working fire'&&ops.working==null)ops.working=s.t;
  note(s,'Officer',a.recognition+'. '+(a.reason||'No assessment recorded.'));
 }
 if(raised){
  ops.alarm=level;
  ops.alarms.push({t:s.t,level});
  message.push('Transmit '+alarms[level]+' alarm');
 }
 for(const type of Object.keys(labels)){
  const target=+a[type],assigned=total(s,type);
  const alarmTotal=type==='pumps'?s.policy.response.pumpsByAlarm[ops.alarm]:0;
  if(Number.isInteger(target)&&target>0&&target<=8){
   message.push('Make '+(type==='ladders'?'turntable ladder':type)+' '+target);
   if(target<=assigned)note(s,'FireCom',assigned+' '+labels[type].toLowerCase()+' already attached or requested. No extra unit.');
  }
  const need=Math.max(alarmTotal,Number.isInteger(target)&&target<=8?target:0);
  for(let i=assigned;i<need;i++)addUnit(s,type,note);
 }
 for(const type of services){
  if(!a[type])continue;
  const reason=a[type+'Reason']?.trim();
  if(!reason){coach(s,'K11','ask','State what you need '+type+' for. Request pending.');continue}
  message.push('K11 '+type+' for '+reason);
  if(!total(s,type))addUnit(s,type,note);
 }
 if(a.reason?.trim())message.push(a.reason.trim());
 if(message.length)note(s,'To FireCom',message.join('. '));
 if(a.escalating&&!raised)
  coach(s,'Escalation','ask','What alarm level is in force? Specific resources alone do not change the notification level.');
 else if(ops.recognition==='Working fire'&&!s.wild&&ops.alarm<2)
  coach(s,'Escalation','ask','Working house fire reported. Review a second alarm now against the response already assigned.');
 else if(ops.recognition==='Small and contained')
  coach(s,'Escalation','ask','What confirms containment? Revisit the alarm if you see spread.');
 else if(message.length)coach(s,'Resources','good','Request recorded. Check actual attendance before giving orders.');
 updateETAs(s);
}
function updateETAs(s){
 const next=type=>s.ops.units.find(u=>u.type===type&&u.due!=null);
 s.tanker=next('tankers')?.due??null;
 s.extra=s.ops.units.find(u=>u.crew===3)?.due??null;
}
export function atScene(s,note){
 const [first,second]=s.ops.units;
 first.status='On scene';second.due=s.nextSupport;
 s.crew[2].name='757 crew';
 if(s.ops.vehicle==='4×4'){
  // The officer still attends. The appliance carrying the pump crew follows.
  first.status='Responding';first.due=s.t+12;
  for(const team of s.crew)if(team.here)team.here=false;
  note(s,'Driver','4×4 on scene. The pump and its crew are two minutes behind.');
 }
 if(s.ops.vehicle==='Both')note(s,'Driver','Both vehicles here. Confirm who remains available for orders.');
 advanceUnits(s,note);
}
export function advanceUnits(s,note){
 for(const u of s.ops.units){
  if(u.due==null)continue;
  if(u.t!=null){
   if(u.status==='Requested'&&s.t>u.t){u.status='Assigned';note(s,'FireCom',u.id+' assigned.')}
   if(u.status==='Assigned'&&s.t>=u.t+3){u.status='Responding';note(s,u.id,'Responding.')}
  }
  if(s.phase!=='scene'||u.due>s.t)continue;
  u.status='On scene';u.due=null;
  if(u.crew!=null){
   s.crew[u.crew].here=true;
   if(u.crew===1){s.crew[0].here=true;const pair=s.crew.find(c=>c.name==='Support pair');if(pair)pair.here=true}
   if(u.crew===2)s.nextSupport=null;
  }
  if(u.type==='tankers'){s.water=2;note(s,u.id,'Supplementary supply connected. Exercise feed established.')}
  else if(u.type==='Power')note(s,u.id,'On scene. Isolation unconfirmed. Arrange an isolation check.');
  else note(s,u.id,u.crew===2?'757 is K2.':'On scene. Awaiting tasking.');
 }
 updateETAs(s);
}
