import {initialUnits,requestResources} from './resources.mjs';
import {changed,holdRoutine,locationUpdate} from './reporting.mjs';
import {invalidate,evaluateAction} from './evaluate.mjs';
import {coach} from '../../mentor/feedback.mjs';
export function initCommand(s){
 if(!s.policy.reporting)return;
 s.ops={units:initialUnits(),alarm:1,alarms:[],briefs:{},emergencies:[],witness:{},roles:{},recognition:'',working:null};
 s.mayday=null;
}
const done=(a,keys)=>keys.every(k=>!!a[k]?.trim());
const summary=(a,keys)=>keys.map(k=>a[k]?.trim()).filter(Boolean).join(' · ');
export const briefFields={
 mobile:['vehicle','ppe','gear','skills','access'],
 routeBrief:['call','plans','brief'],
 cabBrief:['brief','limits','regroup'],
 plan:['risk','priority','aim','strategy','mode','tactics','tasks','message']
};
export function brief(s,a,note){
 const o=s.office,k=a.kind,keys=briefFields[k],text=summary(a,keys);
 s.ops.briefs[k]={t:s.t,text};
 if(k==='mobile'){
  s.ops.vehicle=a.vehicle;
  note(s,'On station',text||'No turnout decisions recorded.');
  s.ops.units.forEach(u=>{if(!u.t&&u.crew<=2)u.status='Responding'});
  if(a.vehicle==='Both'&&s.cfg.crew==='Officer + 3')coach(s,'Crewing','ask','Can you staff both vehicles and still field a crew? Check your available drivers.');
  return;
 }
 o[k]=done(a,keys);
 if(k==='plan'){
  const previous=o.mode||s.comms.reportedMode;
  if(previous&&a.mode&&a.mode!==previous)changed(s,'mode');
  o.mode=a.mode||o.mode||'';
  if(a.priority&&a.priority!=='Life risk'&&s.people==='Reported inside')
   coach(s,'RECEO','ask','A person is reported inside. Who is addressing that risk now?');
 }
 if(k==='cabBrief'){
  o.donned=!!a.donned;o.started=!!a.started&&o.donned;
  if(a.started&&!a.donned)coach(s,'BA preparation','ask','Check donning before recording a start. Entry is a separate decision.');
 }
 const who={routeBrief:'En route brief',cabBrief:'Cab brief',plan:'Plan and crew brief'}[k];
 note(s,who,(text||'No briefing recorded.')+(k==='cabBrief'&&!s.wild?' · BA '+(o.started?'started':o.donned?'donned':'not confirmed'):''));
 if(k!=='plan')coach(s,who,o[k]?'good':'ask',o[k]?'Brief recorded. Confirm understanding with the crew.':'What does each crew member need to know now?');
}
export function startMayday(s){
 if(!s.ops)return;
 const m={id:s.incident.id,num:s.incident.num,t:s.t,actions:{},complete:false};
 s.ops.emergencies.push(m);s.mayday=m;holdRoutine(s,true);
}
export const responses={
 ack:'Acknowledge the Mayday',lead:'Confirm who leads rescue',notify:'Advise FireCom of Mayday',
 restrict:'Restrict radio traffic',safety:'Advise Safety Officer',wider:'Assign wider incident supervision',
 outcome:'Advise FireCom of team status and location',end:'Broadcast conclusion'
};
function emergency(s,a,note){
 const m=s.mayday,k=a.step;
 if(!m||!Object.hasOwn(responses,k)||m.actions[k]!=null)return;
 if(['lead','wider','outcome'].includes(k)&&!a.message?.trim())return;
 if(['outcome','end'].includes(k)&&(!m.recovered||!s.office.accounted)){
  note(s,'Command','Await team recovery and an accountability check.');return;
 }
 if(k==='ack'&&s.incident)s.incident.ack=true;
 m.actions[k]=s.t;
 note(s,k==='notify'||k==='outcome'?'Priority · FireCom':'Command',responses[k]+'. '+(a.message||''));
 if(k==='end'){
  const missed=Object.keys(responses).filter(id=>m.actions[id]==null);
  if(!m.review)missed.push('risk review');
  if(m.rescue==null)missed.push('rescue coordination');
  m.complete=!missed.length;
  if(missed.length)coach(s,'Mayday','fix','Review outstanding steps · '+missed.map(x=>responses[x]||x).join(', '));
  s.mayday=null;holdRoutine(s,false);
  s.alerts=s.alerts.filter(x=>!x.msg.startsWith('MAYDAY'));
  s.office.recovered=false;
  changed(s,'rescue');
 }
}
function witness(s,a,note){
 const reports=s.wild?{
  people:'Farm worker · No headcount yet. Check people in the path of spread.',
  fire:'Farm worker · Smoke seen along the farm track. The far edge is out of view.',
  alerts:'Farm worker · One track in and out. Check fencing and escape routes.'
 }:{
  people:s.inside?'Flatmate · One person may still be in the rear bedroom.':s.cfg.people==='All outside'?'Neighbour · Caller says everyone is outside. I have not checked.':'Neighbour · I cannot confirm who is home. A car was parked outside.',
  fire:'Neighbour · First saw smoke near the '+s.cfg.origin.toLowerCase()+'. I cannot see inside now.',
  alerts:s.cfg.access==='Both clear'?'Neighbour · There may be gas cylinders on site. Location unconfirmed.':'Neighbour · '+s.cfg.access+'. Check access before committing.'
 };
 for(const key of Object.keys(reports))if(a[key]){
  const text=reports[key];s.ops.witness[key]={text,t:s.t};
  note(s,'Witness · reported',text);
  if(key==='people'&&s.inside&&s.people!=='Reported inside'){
   s.people='Reported inside';invalidate(s,'people');
   coach(s,'Life risk','ask','Where was the person last seen? Pass the life risk and review priorities now.');
  }
 }
}
function assign757(s,a,note,order){
 const team=s.crew[2],o=s.ops;
 if(!team.here)return;
 if(a.eco==='Confirmed'&&o.eco!=='Pending'&&o.eco!=='Confirmed'){
  note(s,'757','Request an ECO handover before confirming acceptance.');return;
 }
 if(a.eco)o.eco=a.eco;
 if(a.sector)o.roles.sector=a.sector;
 if(a.accepted&&o.roles.sector)o.roles.accepted=o.roles.sector;
 if(o.roles.sector!==o.roles.accepted)o.roles.accepted='';
 note(s,'To 757',summary(a,['eco','sector','assignment','message'])||'Awaiting instructions.');
 if(o.roles.accepted)note(s,'757','Accepted · '+o.roles.accepted);
 if(a.assignment){
  if(team.job&&!a.revise){note(s,'757','Crew committed. Confirm a revised order before changing the assignment.');return}
  order(s,{kind:'order',crew:2,num:a.assignment==='protect'?s.site.exposureSector:+a.sectorNo||1,task:a.assignment,limit:1,report:1});
 }
}
export function command(s,a,{note,order}){
 const o=s.office,ops=s.ops;
 switch(a.kind){
  case 'resources':requestResources(s,a,note);break;
  case 'cabBrief':case 'routeBrief':brief(s,a,note);break;
  case 'witness':witness(s,a,note);break;
  case 'support':assign757(s,a,note,order);break;
  case 'location':locationUpdate(s,a,note);break;
  case 'priority':note(s,'Priority · FireCom',a.message);break;
  case 'solicit':
   if(s.comms?.mips&&!s.mayday){s.comms.requested=true;note(s,'FireCom','Send a situation report when able.')}
   break;
  case 'change':
   changed(s,'other');o.review=false;if(s.wild)o.laces=false;
   note(s,'Officer',a.message,true);break;
  case 'alternative':
   if(!a.source?.trim()||!a.message?.trim())return true;
   s.reports[a.num-1]={t:s.t,who:a.source,info:a.message,alternative:true};
   note(s,'Sector '+a.num+' · '+a.source,a.message);break;
  case 'command':
   for(const key of ['ic','icp','comms','lines','safety','sectorPlan'])ops.roles[key]=a[key]?.trim()||'';
   ops.roles.safetyAccepted=!!a.safetyAccepted;
   o.command=done(a,['ic','icp','comms','lines']);
   note(s,'Command',summary(a,['ic','icp','comms','lines','safety','sectorPlan']));
   if(a.safety&&!a.safetyAccepted)coach(s,'Safety','ask','Check competence, release from other duties and acceptance.');
   break;
  case 'relief':
   ops.relief={name:a.name,brief:a.message,accepted:!!a.accepted,announced:!!a.announced};
   if(a.accepted&&a.announced&&done(a,['name','message'])){
    ops.roles.ic=a.name;
    // Require the new OIC to identify themselves on the next report.
    s.comms.rank='';s.comms.surname='';s.comms.oic='';
    note(s,'Command','Command transferred to '+a.name+'. '+a.message);
   }else note(s,'Command','Relief pending. Confirm briefing, acceptance and announcement. '+(a.message||''));
   break;
  case 'review':
   o.review=!!(a.message?.trim()&&a.passed&&a.verified&&(!s.wild||a.laces));
   if(o.review){
    s.alerts=[];
    if(s.mayday)s.mayday.review=true;
   }
   note(s,'Risk review',a.message+(a.passed?' · Briefed':'')+(a.verified?' · Controls checked':''));
   evaluateAction(s,a);break;
  case 'emergency':emergency(s,a,note);break;
  case 'closing':
   o.closing=done(a,['status','message']);
   if(o.closing)note(s,'To FireCom',a.status+' · '+a.message);
   break;
  default:return false;
 }
 return true;
}
