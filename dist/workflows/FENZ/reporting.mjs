// FireCom practice. Use only information available to the officer and the exercise clock.
import {coach} from '../../mentor/feedback.mjs';
export function fields(wild){
 return wild?[['area','Area burning'],['fuel','Vegetation, fuel and terrain'],['location','Location of fire'],['equipment','Equipment in use'],['mode','Tactical mode']]:
  [['height','Height in storeys'],['area','Area · length × width'],['use','Used as'],['location','Location of fire'],['equipment','Equipment in use'],['mode','Tactical mode']];
}
export function startReporting(s){
 const p=s.policy.reporting;
 if(!p)return;
 const mips=s.cfg.radio==='MIPS',rural=s.wild&&s.cfg.radio==='Rural Level One';
 s.comms={mips,rural,requested:false,due:mips?null:s.activeAt+p.first/10,
  interval:(rural?p.rural:p.repeat)/10,late:[],sent:[],changes:[],address:'',sfp:'',oic:'',
  equipment:'',warned:false,called:false,hold:null};
}
export const pending=s=>s.comms?.changes.filter(c=>c.sent==null)||[];
export function changed(s,what){
 const c=s.comms,label=s.policy.reporting?.changes[what];
 if(!c||!label||c.mips||s.mayday||pending(s).some(ch=>ch.what===what))return;
 c.changes.push({t:s.t,what,label,sent:null});
 s.office.sit=false;
 coach(s,'SITREP update','ask',label+'. What does FireCom need to know now?');
}
export function holdRoutine(s,on){
 const c=s.comms;
 if(!c)return;
 if(on&&c.hold==null)c.hold=s.t;
 if(!on&&c.hold!=null){
  if(c.due!=null)c.due+=s.t-c.hold;
  c.hold=null;
 }
}
export function monitorRadio(s,note){
 const c=s.comms;
 if(!c||s.phase!=='scene'||s.mayday)return;
 const p=s.policy.reporting;
 const equipment=s.crew.map(t=>t.job).filter(j=>j?.line&&j.start<=s.t&&!j.dry)
  .map(j=>[j.num,j.line.branch,j.line.flow,j.line.pattern].join('/')).sort().join(',');
 if(c.equipment!==equipment){c.equipment=equipment;changed(s,'equipment')}
 if(c.due==null)return;
 const left=(c.due-s.t)*10;
 if(left<=p.lead&&!c.warned){
  c.warned=true;
  if(s.mentor)coach(s,'FireCom clock','ask',(c.sent.length?'Next':'First')+' SITREP due in '+Math.max(0,left)+' seconds.');
 }
 if(left<0&&c.late.at(-1)?.due!==c.due){
  c.late.push({due:c.due,sent:null});s.office.sit=false;
  coach(s,'SITREP timing','fix','SITREP overdue. Review the last update and the current picture.');
 }
 if(!c.called&&left<=-p.callAfter){
  c.called=true;note(s,'FireCom','Officer in charge, send a current situation report when able.');
 }
}
export function locationUpdate(s,a,note){
 const c=s.comms,parts=[];
 for(const [key,label] of [['address','Correct incident address to '],['sfp','Safe Forward Point at ']]){
  const value=a[key]?.trim();
  if(value){c[key]=value;parts.push(label+value)}
 }
 if(a.clearSfp&&!a.sfp?.trim()){c.sfp='';parts.push('Previous Safe Forward Point withdrawn')}
 if(!parts.length)return '';
 const msg=parts.join('. ')+'.';
 if(note)note(s,'To FireCom',msg);
 return msg;
}
export function transmit(s,a,note,conflict){
 const c=s.comms,first=!c.sent.length,full=first||a.format!=='Update';
 if(s.mayday||c.mips&&!c.requested){
  note(s,'Radio',s.mayday?'Mayday traffic has priority. Use the Mayday controls.':'MIPS declared. Await a FireCom request for a SITREP.');
  return false;
 }
 const oic=[a.rank,a.surname].map(x=>x?.trim()).filter(Boolean).join(' ');
 const body=full?fields(s.wild).map(([id])=>a[id]?.trim()).filter(Boolean):[];
 const message=a.message?.trim();
 if(!message&&!body.length){note(s,'Radio','No situation report sent.');return false}
 const missing=full?fields(s.wild).filter(([k])=>!a[k]?.trim()).map(([,label])=>label):[];
 if(!a.rank?.trim()||!a.surname?.trim())missing.unshift('OIC rank and surname');
 const updates=locationUpdate(s,a);
 const fire=a.flame==='Unconfirmed'?'':a.flame;
 const people=a.life==='Not confirmed'?'People unconfirmed':a.life;
 const text=[oic,...body,message,fire,people,updates].filter(Boolean).map(x=>x.replace(/\.+$/,'')).join('. ')+'.';
 note(s,'To FireCom',text);
 const due=c.due,late=due!=null&&s.t>due;
 if(late&&c.late.at(-1)?.due===due)c.late.at(-1).sent=s.t;
 // A report can be timely but incomplete. Keep both outcomes for the debrief.
 const entry={t:s.t,due,late,full,missing,conflict,text};
 c.sent.push(entry);
 if(full&&a.mode)c.reportedMode=a.mode;
 if(oic){c.oic=oic;c.rank=a.rank||'';c.surname=a.surname||''}
 c.requested=false;c.due=c.mips?null:s.t+c.interval;
 c.warned=false;c.called=false;
 const outstanding=pending(s);
 if(!conflict&&!missing.length){
  for(const event of outstanding){
   if(a.confirmChanges||full&&!missing.length)event.sent=s.t;
  }
 }
 c.complete=(!conflict&&!missing.length&&full)||c.complete||false;
 s.office.sit=!!(c.complete&&!missing.length&&!conflict&&!pending(s).length);
 if(conflict)coach(s,'Situation report','fix',conflict);
 else if(missing.length)coach(s,'Situation report','ask','Check the wording against these fields · '+missing.join(', ')+'. Free speech needs human review.');
 else if(!c.complete)coach(s,'Situation report','ask','The first report had gaps. Give a full report to establish the picture.');
 else if(pending(s).length)coach(s,'SITREP update','ask','Which outstanding changes have you passed to FireCom?');
 else coach(s,'Situation report','good','Report sent. '+(late?'Check the timing in debrief.':'Reassess when conditions change.'));
 return true;
}
export function summary(s,clock){
 const c=s.comms;if(!c)return [];
 const words=[];
 const at=t=>clock(s,t);
 if(c.mips)words.push('MIPS · routine reports suspended'+(c.requested?' · requested report outstanding':''));
 if(c.rural)words.push('Rural Level One exercise · hourly follow-up');
 for(const x of c.sent){
  words.push(at(x.t)+' · '+(x.full?'Full SITREP':'Update')+' · '+(x.due==null?'Requested':(x.late?'Late':'On time')+' · due '+at(x.due))+
   (x.missing.length?' · Check '+x.missing.join(', '):'')+(x.conflict?' · '+x.conflict:''));
 }
 if(!c.sent.length&&!c.mips)words.push('No SITREP recorded · first due '+at(c.due));
 if(c.hold!=null)words.push('Mayday in progress · routine clock paused');
 if(c.due!=null&&c.hold==null&&s.t>c.due)words.push('Missed report · due '+at(c.due));
 for(const x of c.changes)words.push(at(x.t)+' · '+x.label+' · '+(x.sent==null?'Update outstanding':'Updated '+at(x.sent)+' ('+((x.sent-x.t)*10)+' s later)'));
 return words;
}
