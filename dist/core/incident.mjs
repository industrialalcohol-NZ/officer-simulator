import {sectors,rooms,elevations,restricted} from '../maps/sites.mjs';
import {scenario,windDirs,conditions,windPower} from '../scenarios/turnouts.mjs';
import {catalogue,lineSpec} from '../equipment/catalogue.mjs';
import {policy} from '../workflows/FENZ/practice.mjs';
import {evaluateAction,gaps,monitor,invalidate,signal} from '../workflows/FENZ/evaluate.mjs';
import {initCommand,command,brief,startMayday} from '../workflows/FENZ/command.mjs';
import {requestResources,atScene,advanceUnits} from '../workflows/FENZ/resources.mjs';
import {startReporting,monitorRadio,changed} from '../workflows/FENZ/reporting.mjs';
import {radio} from '../workflows/FENZ/radio.mjs';
import {coach} from '../mentor/feedback.mjs';
import {revisions,snapshot,recordInput,compatible} from '../replay/records.mjs';
import {parse} from '../interface/parse.mjs';
import {isBurning,involved,fire,initWorld} from './world.mjs';
import {deliver} from './delivery.mjs';
import {spawn,move} from './walk.mjs';
import {observation,latest,areaCount} from './observations.mjs';
export function simulator(wild=false){
 const scene=scenario(wild);
 const {fields,defaults,randomise}=scene;
const tasks={
  observe:'Check and report',supply:'Establish water',verify:'Account for residents',
  attack:'Exterior suppression',protect:'Protect next door',cordon:'Establish cordon',
  extend:'Extend delivery, then prepare BA cover',control:'Organise BA control and cover',search:'Request BA search',isolate:'Arrange isolation',
  heat:'Check residual heat',relief:'Withdraw and account',rescue:'Coordinate Mayday response'
};
const limits=['Unspecified','Safe external position','Outside cordon','BA controls and limits'];
const reports=['On completion','On change and completion','Every minute'];
const mins=n=>parseInt(n,10)*6;

if(wild){
 for(const k of ['protect','control','search','rescue','isolate','extend'])delete tasks[k];
 Object.assign(tasks,{attack:'Suppress vegetation',verify:'Account for people',heat:'Check for hot spots'});
}
const clock=(s,t=s.t)=>{const [h,m]=s.cfg.start.split(':').map(Number), sec=((h*60+m)*60+t*10+86400)%86400;return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(x=>String(x).padStart(2,'0')).join(':')};
const duration=n=>n<6?n*10+'s':Math.floor(n/6)+'m'+(n%6?' '+(n%6)*10+'s':'');

function create(cfg=defaults,mentor=true,rubric=policy(wild)){
 const c={...defaults,seed:847291,...cfg}, warm=mins(c.age);
 const site=scene.maps[c.site];
 if(!site)throw Error('Unknown exercise site');
 const s={cfg:c,mentor,t:-warm,phase:'turnout',log:[],inputs:[],truth:[],trail:[],feedback:[],habits:{},flags:{},
   wind:c.wind,origin:0,damage:0,failed:false,exposure:0,shifted:false,knownDamage:0,neighbour:false,
   place:0,park:'',views:[null,null,null,null],reports:[null,null,null,null],marks:{},water:0,tank:catalogue.appliances[c.appliance].tankL,
   people:c.people==='All outside'?'Outside':'Unknown',inside:c.people==='Missing at rear',
   office:{},nextSupport:null,tanker:null,extra:null,incident:null,priority:false,crew:[],alerts:[],activeAt:null,

   site,policy:rubric,wild,seed:c.seed,pressure:Number(c.pressure),draw:0,used:0,external:0,waste:0,activeFire:true};
 s.versions=revisions(s,scene);
 initWorld(s);
 s.crew=[team('Driver',true),team('First crew',true),team('Second crew',false),team('Extra crew',false)];
 if(c.crew==='Officer + 5')s.crew.push(team('Support pair',true));

 s.truth.push({t:s.t,msg:c.origin+' ignition'});
 while(s.t<0){s.t++;fire(s,[])}
 s.activeFire=isBurning(s);
 initCommand(s);
 s.dispatch=scene.dispatch(s);
 if(s.ops&&s.inside)s.people='Reported inside';
 if(s.ops&&s.people==='Outside')s.people='Reported clear';
 note(s,'FireCom',s.dispatch);
 snapshot(s);return s;
}
function team(name,here){return {name,here,job:null,place:0,since:0}}
function note(s,from,msg,urgent=false){
 s.log.push({t:s.t,from,msg,urgent});if(urgent)s.alerts.push({t:s.t,msg});
}
function once(s,id,fn){if(!s.flags[id]){s.flags[id]=true;fn()}}
function see(s,num,who='',announce=true){
 const previous=latest(s,num);
 const o=observation(s,num);
 const severity=info=>/flame|fire at neighbouring/i.test(info)?2:/smoke/i.test(info)?1:0;
 if(previous&&severity(previous.info)!==severity(o.info)){
  changed(s,'conditions');
  if(s.ops&&severity(o.info)>severity(previous.info))s.office.review=false;
 }
 s.knownDamage=Math.max(s.knownDamage,o.level);
 if(who)s.reports[num-1]={t:s.t,who,info:o.info,blocked:o.blocked};
 else s.views[num-1]=o;
 if(announce)note(s,who||'Officer',(wild?'View from Sector ':'Sector ')+num+'. '+o.info);
 if(o.level)once(s,'damage'+o.level,()=>{note(s,'Safety',o.level===2?'Partial collapse reported. Crew locations need checking.':'Visible roof deformation reported. Review crew locations.',true);invalidate(s,'damage')});
 if(num===s.site.exposureSector&&s.neighbour)once(s,'neighbour',()=>{note(s,'Sector '+num,'Fire reported at the neighbouring eaves.',true);invalidate(s,'exposure')});
}
function setLocation(s,id){s.place=id;s.camera=spawn(s,id);see(s,id)}
function arrival(s,k){
 if(s[k]!=null && s.t>=s[k]){
  if(k==='tanker'){s.water=2;signal(s,'supply');note(s,'Water carrier','Supplementary supply connected. Exercise feed established.')}
  else{let c=s.crew[k==='extra'?3:2];c.here=true;note(s,c.name,'On scene and available. Awaiting tasking.')}
  s[k]=null;
 }
}
function finishTask(s,c){
 const j=c.job, k=j.task, n=j.num;
 let msg='';
 switch(k){
 case 'observe':see(s,n,c.name);break;
 case 'supply':
   s.water=Math.max(s.water,({Reliable:2,'Low flow':1,Unavailable:0})[s.cfg.water]);
   msg=s.water?'Supply confirmed, up to '+catalogue.supplies[s.water]+' L/min.':'Hydrant unavailable. No sustained supply.';
   if(!s.water){invalidate(s,'dry');signal(s,'unavailable')}
   break;
 case 'verify':
   if(s.inside){invalidate(s,'people');s.people='Reported inside';msg='Flatmate missing. Last reported in rear bedroom.'}
   else{if(s.people!=='With ambulance')s.people='Accounted for';msg='All residents accounted for clear of the incident.'}
   break;
 case 'cordon':s.office.cordon=true;msg='Public clear. Cordon established and access controlled.';break;
 case 'isolate':
   if(s.ops&&!s.ops.units.some(u=>u.type==='Power'&&u.status==='On scene')){
    msg='Supply authority confirmation outstanding. Check the Power request and arrange a recheck.';break;
   }
   s.office.power=true;msg='Network representative confirms power isolated. Other hazards remain under review.';break;
 case 'extend':
   j.task='control';j.start=s.t;j.end=s.t+8;
   note(s,c.name,'Delivery extended. Preparing BA emergency cover. Not ready yet.');return;
 case 'control':s.office.ba=true;msg='Entry control and emergency cover arranged. This crew is committed to cover.';j.task='standby';j.end=null;break;
 case 'heat':
   if(s.world.escaped)msg='The fire has reached the model boundary. Checks beyond the mapped area cannot be confirmed.';
   else if(isBurning(s)||s.neighbour)msg='Active fire remains. Residual checks incomplete.';
   else if(s.wild?s.world.cells.some(c=>c.hot>.14):s.rooms.some(r=>r.heat>.35))msg='Heat persists. Hold the scene and recheck.';
   else {s.office.heat=true;msg='Specialist checks complete from safe positions. No further heat indicated. Maintain access controls.'}
   break;
 case 'search':
   if(s.inside&&n!==3&&n!==2){msg='No one found in our assigned area. Rear bedroom still unconfirmed.'}
   else if(s.inside){s.inside=false;s.people='With ambulance';msg='One resident located and removed. Patient handed to ambulance.';invalidate(s,'people')}
   else {s.people=s.people==='With ambulance'?s.people:'Accounted for';msg='Search complete. No other residents found.'}
   s.office.accounted=true;break;
 case 'rescue':
   if(s.incident){const other=s.crew[s.incident.id];other.job=null;other.place=0;s.incident=null;s.office.accounted=false;
    msg='Rescue group reports the team recovered and in medical care. Confirm accountability and report the outcome to FireCom.';s.office.recovered=true;
    if(s.mayday)s.mayday.recovered=true}
   break;
 }
 if(msg)note(s,c.name,msg,(k==='supply'&&!s.water)||(k==='verify'&&s.inside));
 if(k!=='standby'&&j.task!=='standby'){c.job=null;c.place=0}
}
function advance(s,ticks){
 for(let z=0;z<ticks;z++){
  s.t++;
  const event=conditions(s);
  if(s.ops)advanceUnits(s,note);
  if(s.phase==='scene'){
   if(!s.ops)['nextSupport','tanker','extra'].forEach(k=>arrival(s,k));
   if(!s.shifted&&event.shift){
    s.shifted=true;
    s.wind=windDirs[(windDirs.indexOf(s.wind)+1)%4];
    if(s.cfg.speed!=='Calm'){note(s,'Driver','Wind has shifted. Now from the '+s.wind+'. Smoke direction changing.',true);invalidate(s,'shift')}
    else {note(s,'FireCom','A neighbour has come forward with new information about access. Check your cordon.');if(s.ops)invalidate(s,'shift')}
   }
   if(event.drop&&s.water>0){
    s.water--;note(s,'Driver','Supply drop. '+(s.water?'Restricted flow.':'Supply lost. Check the tank and alternatives.'),true);invalidate(s,'pressure');
   }
  }
  const wasBurning=s.activeFire,wasEscaped=s.world.escaped;
  const streams=deliver(s,note);
  const lostLine=s.crew.some(c=>c.job?.dry);
  if(lostLine&&!s.flags.dry)invalidate(s,'dry');
  s.flags.dry=lostLine;
  fire(s,streams);
  s.activeFire=isBurning(s);
  if(s.world.escaped&&!wasEscaped){note(s,'Lookout','Flame at the edge of the mapped block. Fire beyond this boundary is unknown.',true);invalidate(s,'boundary')}
  if(s.phase==='scene'){
   s.crew.forEach((c,index)=>{
    const j=c.job;if(!j||j.task==='distress'||j.task==='standby')return;
    if(j.start===s.t){
     c.place=j.num;
     if(['attack','protect'].includes(j.task))note(s,c.name,j.dry?'Line set, waiting for water.':'Line working in Sector '+j.num+'.');
    }
    if(j.start<=s.t&&j.task==='search'&&!s.incident){
     const hazard=Math.max(...s.site.elevations[j.num-1].map(i=>s.rooms[i].heat),s.rooms[s.site.hall].heat);
     if((s.damage>.64||hazard>.76)&&!j.warning){j.warning=true;note(s,c.name,'Conditions deteriorating along our route. Assessment needed.',true);invalidate(s,'hazard')}
     if(j.warning&&(s.failed||hazard>.84)&&s.t-j.start>=5&&event.distress){
       s.incident={id:index,num:j.num,t:s.t};j.task='distress';j.end=null;
       startMayday(s);
       invalidate(s,'mayday');
       note(s,c.name,'MAYDAY. '+c.name+', Sector '+j.num+'. Route blocked. Team needs assistance.',true);return;
     }
     if(j.warning&&(s.failed||hazard>.93)&&!event.distress){note(s,c.name,'Route untenable. Team has withdrawn. Search incomplete.',true);c.job=null;c.place=0;return}
    }
    if(j.end!==null&&s.t>=j.end){finishTask(s,c);return}
    if(j.start<=s.t && ['attack','protect','observe'].includes(j.task)){
     const info=observation(s,j.num).info;
     if((j.report===2&&(s.t-j.start)%6===0)||(j.report===1&&j.lastInfo!==info)){
       see(s,j.num,c.name);j.lastInfo=info;
     }
    }
   });
   const old=s.views[s.place-1];if(!s.walking)see(s,s.place,'',false);
   if(old&&old.info!==s.views[s.place-1].info)note(s,'Officer',(wild?'View from Sector ':'Sector ')+s.place+' changed. '+s.views[s.place-1].info);
   if(wasBurning&&!isBurning(s)&&!s.world.escaped&&s.crew.some(c=>c.job?.task==='attack'))note(s,'Crew update','No flame visible at our line. Check remaining sectors and residual heat.');
  }
  monitor(s);
  monitorRadio(s,note);
  snapshot(s);
  if(s.incident?.t===s.t)break;
 }
}
function order(s,a){
 const c=s.crew[a.crew],n=Number(a.num),k=a.task;
 if(!c?.here||!tasks[k]||!sectors[n-1])return;
 if(k==='rescue'&&s.incident&&n!==s.incident.num){note(s,'Command','Confirm the sector of the team in distress.');return}
 if(c.job?.task==='distress'){note(s,'Control','That crew is in distress and cannot be assigned.');return}
 if(c.job?.task==='standby'&&k!=='rescue'&&s.crew.some(u=>['search','distress'].includes(u.job?.task))){note(s,'Entry control','Cover committed. Arrange relief before reassignment.');return}
 if(a.crew===0&&['extend','search','attack','protect','control','rescue'].includes(k)){note(s,c.name,'I’m operating the pump. A separate team is needed.');return}
 if(k==='search'&&s.ops&&(!a.entry||!s.office.started)){
  note(s,c.name,'Holding outside. BA preparation and entry authority must be confirmed separately.');signal(s,'entry');return;
 }
 if(k==='search'&&(s.policy.searchNeedsCover&&!s.office.ba||c.job?.task==='standby'||s.failed||s.incident||s.mayday)){
  note(s,c.name,s.failed?'Route closed by structural failure. Holding outside.':s.incident?'Emergency in progress. Holding outside.':'Holding outside. BA entry control and cover not established.');
  signal(s,'entry');return
 }
 if(k==='rescue'&&(!s.incident||s.policy.requireAck&&!s.incident.ack)){note(s,c.name,'Confirm the active Mayday and coordination arrangements first.');return}
 if(k==='protect'&&n!==s.site.exposureSector){note(s,c.name,'Confirm the exposure location. The neighbouring house is on Sector '+s.site.exposureSector+'. Holding.');return}
 if(k==='rescue'&&s.crew.some(u=>u.job?.task==='rescue')){note(s,c.name,'Rescue coordination already assigned.');return}
 if(c.job?.task==='standby')s.office.ba=s.crew.some(other=>other!==c&&other.job?.task==='standby');
 if(c.job&&c.job.task==='supply'&&k!=='supply'&&!s.water)signal(s,'release');
 if(c.job)note(s,c.name,'Standing down from '+(tasks[c.job.task]||'BA cover').toLowerCase()+'.');
 c.job=null;c.place=0;
 if(k==='relief'){note(s,c.name,'Withdrawn and accounted for at the pump.');return}
 const blocked=restricted(s.cfg,n);
 const secs={extend:5,observe:6,supply:10,verify:7,cordon:6,attack:0,protect:0,control:8,search:18,isolate:14,heat:12,rescue:12};
 const lag=(n===3?4:n===1?1:2)+(blocked?4:0)+(s.park==='Drive'?2:0);
 const dur=k==='supply'?secs[k]+(s.park==='Far side'?3:0):secs[k]+lag;
 const start=s.t+(k==='observe'?Math.min(lag,3):lag);
 c.job={task:k,num:n,limit:a.limit,report:a.report,start,end:secs[k]?s.t+dur:null,lastInfo:''};
 if(k==='attack'||k==='protect')c.job.line=lineSpec(a,s.cfg);
 if(k==='search'||k==='attack'||k==='protect'||k==='rescue')s.office.accounted=false;
 note(s,c.name,'Received. '+tasks[k]+', S'+n+'. '+limits[a.limit]+'. '+reports[a.report]+'.'+(blocked?' Access restricted. Working from the boundary.':''));

 if(k==='rescue'){c.job.num=s.incident.num;if(s.mayday)s.mayday.rescue=s.t}
 evaluateAction(s,a);
}
function request(s,k){
 if(s.ops)return requestResources(s,k==='extra'?{pumps:3}:{tankers:1},note);
 if(k==='extra'&&!s.crew[3].here&&!s.extra)s.extra=s.t+36+conditions(s).delay+(s.park==='Drive'?9:0);
 else if(k==='tanker'&&!s.tanker)s.tanker=s.t+30;
 else return;
 note(s,'FireCom',(k==='extra'?'Additional pump':'Water carrier')+' assigned. ETA '+duration(s[k]-s.t)+'.');
}
function act(s,a){
 if(s.phase==='done')return;
 let o=s.office;

 recordInput(s,a);
 if(s.ops&&command(s,a,{note,order})){
  if(s.phase==='scene'&&['review','witness','support','cabBrief','alternative'].includes(a.kind))advance(s,1);
  return;
 }
 switch(a.kind){
 case 'draft':s.ops.draft=a.draft;s.ops.provisional=a.spot;break;
 case 'mentor':s.mentor=a.on;break;
 case 'wait':{let start=s.t;advance(s,a.ticks);s.inputs.at(-1).ticks-=a.ticks-(s.t-start);return}
 case 'mobile':
   s.phase='route';
   if(s.ops){s.ops.draft={};brief(s,a,note);note(s,'Officer','771 is K1.')}
   else note(s,'Officer','Mobile. '+(a.brief||'No crew brief recorded.'));
   evaluateAction(s,a);
   if(a.extra)request(s,'extra');
   advance(s,12);
   if(s.ops){
    s.ops.approach=[s.cfg.approach==='Main road closed'?'Main road blocked. Use the diversion past '+s.site.cross+'.':'Approach via '+s.site.cross+'.',
     s.cfg.water==='Unavailable'?'Unreticulated area reported.':'Mapped hydrant. Flow unconfirmed.',
     s.cfg.intelligence==='No further details'?'':s.cfg.intelligence+'. Caller information only.',
     s.cfg.radio==='MIPS'?'MIPS declared.':''].filter(Boolean).join(' ');
    note(s,'FireCom',s.ops.approach);
   }else note(s,'FireCom','Approaching '+s.site.street+'. Hydrant marked on the near side. A single drive serves the address.');
   break;
 case 'arrive':
   if(s.ops){s.ops.draft={};s.ops.provisional=a.provisional||s.ops.provisional||'Near side'}
   if(s.ops&&a.call!==undefined)brief(s,{...a,kind:'routeBrief'},note);
   advance(s,s.cfg.approach==='Main road closed'?18:12);
   s.phase='scene';s.activeAt=s.t;s.park=a.park||'';
   startReporting(s);
   s.nextSupport=s.t+mins(s.cfg.support)+(a.park==='Drive'?9:0);s.crew.filter(c=>c.here).forEach(c=>c.place=0);
   if(s.ops){
    atScene(s,note);
    if(s.cfg.radio==='MIPS')note(s,'FireCom','MIPS remains active. Routine SITREPs only on request.');
   }
   setLocation(s,1);
   if(s.world.escaped){
    note(s,'Lookout','Fire reached the edge of the mapped block before arrival. Conditions beyond it are unknown.',true);
    if(s.ops)invalidate(s,'boundary');
   }

   if(a.park==='Drive')note(s,'Driver','Drive obstructed by our pump. Second crew delayed.');
   if(a.park)evaluateAction(s,a);break;
 case 'position':
   if(!s.park&&s.nextSupport&&a.park==='Drive'){
    s.nextSupport+=9;s.ops.units[1].due=s.nextSupport;
    note(s,'Driver','Drive obstructed. Second pump delayed.');
   }
   s.park=a.park;note(s,'Position',a.park+' · '+(a.reason||'Reason not recorded'));
   evaluateAction(s,{...a,kind:'arrive'});break;
 case 'repark':
   if(s.park==='Drive'&&s.nextSupport)s.nextSupport=Math.max(s.t+1,s.nextSupport-9);
   if(s.ops)s.ops.units[1].due=s.nextSupport;
   s.park=a.park;advance(s,3);evaluateAction(s,a);note(s,'Driver','Pump relocated. '+s.park+'.');break;
 case 'request':request(s,a.key);break;
 case 'order':order(s,a);advance(s,1);break;
 case 'walk':{
   const d=Math.abs(s.place-a.num);
   s.walking=true;advance(s,Math.max(1,Math.min(d,4-d)*(wild?7:3)));s.walking=false;setLocation(s,a.num);

   evaluateAction(s,a);break}
 case 'move3':{
   const prev=s.place,step=move(s,a);
   s.walking=true;advance(s,step.ticks);s.walking=false;
   s.place=step.num;
   if(prev!==s.place){see(s,s.place);evaluateAction(s,a)}
   else see(s,s.place,'',false);
   break}
 case 'pressure':
   if(catalogue.pressures.includes(a.value)){
    s.pressure=a.value;note(s,'Driver','Pump setting changed to '+a.value+' kPa.');advance(s,1);
   }break;
 case 'mark':s.marks[a.num]=a.text;note(s,'Map','S'+a.num+' · '+(a.text||'Mark cleared'));break;
 case 'radio':radio(s,a,{note,latest,sectors,clock});advance(s,1);break;
 case 'plan':case 'review':{
   const plan=a.kind==='plan';o[a.kind]=true;
   if(!plan)s.alerts=[];
   if(s.ops)brief(s,a,note);
   else note(s,plan?'Action plan':'Risk review',a.message);

   evaluateAction(s,a);advance(s,1);break}
 // Only pre-4.0 histories use the former combined action.
 case 'emergency':
   if(s.incident){s.incident.ack=true;note(s,'Command','Mayday acknowledged. FireCom and Safety advised. Radio traffic restricted. Rescue coordination requested.');o.review=false}break;
 case 'withdraw':
   for(const c of s.crew)if(c.job&&!['distress','rescue','standby'].includes(c.job.task)){c.job=null;c.place=0}
   s.draw=0;note(s,'Command','Withdrawal broadcast. Teams reporting to control. Check accountability.');o.accounted=false;break;
 case 'account':
   o.accounted=!s.incident&&!s.crew.some(c=>c.job?.task==='search');
   note(s,'Control',o.accounted?'All deployed personnel located. Accountability check complete.':'Outstanding team. Accountability incomplete.');
   if(!s.ops&&o.accounted&&o.recovered){o.recovered=false;note(s,'To FireCom','Mayday operations concluded. Team accounted for and with ambulance.')}
   break;
 case 'close':
   if(s.ops){
    o.ready=a.ready==='Ready';o.followupNote=a.followupNote;
    note(s,'Crew readiness',(a.ready||'Unconfirmed')+' · '+(a.followupNote||'No follow-up recorded'));
   }
   o.owner=a.owner;o.handover=a.handover;for(const id in s.policy.checks)o[id]=!!a[id];
   note(s,'Handover',(a.owner||'No recipient recorded')+' · '+(a.handover||'No briefing recorded'));
   s.phase='done';snapshot(s);
   for(const [,name,desc] of gaps(s))coach(s,name,'fix',desc+'.');
   break;
 }
}

function replay(cfg,mentor,inputs,rubric,versions){
 const s=create(cfg,mentor,rubric);
 if(versions&&!compatible(versions,s.versions))throw Error('This recording requires a previous simulator revision.');
 for(const item of inputs)act(s,{...item});
 return s;
}
return {parse,scene,fields,defaults,rooms,sectors,elevations,tasks,limits,reports,create,act,randomise,clock,duration,latest,areaCount,observation,windPower,gaps,isBurning,replay,involved};
}
