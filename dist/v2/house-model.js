/* A qualitative exercise model. All rates are fictional, dimensionless calibration
   values for this layout. One tick is ten scenario seconds. No frame or wall time
   enters the reducer. The recorded settings + ordered inputs reproduce a run. */
const House = (() => {
'use strict';
const fields = {
  level:['Difficulty','Easy','Medium','Hard'],
  start:['Turnout time','02:14','07:30','14:20','17:45','21:10'],
  sky:['Weather','Fine','Overcast','Rain','Mist'],
  wind:['Wind from','N','E','S','W'],
  speed:['Wind speed','Calm','Breeze','Strong'],
  origin:['Fire starts in','Lounge','Front bedroom','Kitchen','Rear bedroom'],
  fuel:['Fuel load','Low','Typical','High'],
  door:['Door to hall','Shut','Ajar','Open'],
  pane:['Origin window','Closed','Open'],
  age:['Before the call','1 min','3 min','6 min','10 min'],
  people:['Occupants','All outside','Unconfirmed','Missing at rear'],
  crew:['First pump','Officer + 3','Officer + 5'],
  water:['Hydrant','Reliable','Low flow','Unavailable'],
  support:['Second pump lag','1 min','4 min','8 min'],
  access:['Side access','Both clear','Left gate locked','Drive blocked']
};
const defaults={level:'Medium',start:'17:45',sky:'Overcast',wind:'W',speed:'Breeze',origin:'Kitchen',fuel:'Typical',door:'Ajar',pane:'Open',age:'3 min',people:'Unconfirmed',crew:'Officer + 3',water:'Reliable',support:'4 min',access:'Both clear'};
const sectors=['Front','Left','Rear','Right'];
// West is left when facing north from the street. Rear views look south.
const elevations=[[0,1],[3,0],[2,3],[1,2]];
const rooms=['Lounge','Front bedroom','Kitchen','Rear bedroom','Hall'];
const tasks={
  observe:'Check and report',supply:'Establish water',verify:'Account for residents',
  attack:'Exterior suppression',protect:'Protect next door',cordon:'Establish cordon',
  control:'Organise BA control and cover',search:'Request BA search',isolate:'Arrange isolation',
  heat:'Check residual heat',relief:'Withdraw and account',rescue:'Coordinate Mayday response'
};
const limits=['Unspecified','Safe external position','Outside cordon','BA controls and limits'];
const reports=['On completion','On change and completion','Every minute'];
const mins=n=>parseInt(n,10)*6;
const round=n=>Math.round(n*100)/100;
const cap=(n,max=1)=>Math.max(0,Math.min(n,max));
const windDirs=['N','E','S','W'];
const clock=(s,t=s.t)=>{const [h,m]=s.cfg.start.split(':').map(Number), sec=((h*60+m)*60+t*10+86400)%86400;return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(x=>String(x).padStart(2,'0')).join(':')};
const duration=n=>n<6?n*10+'s':Math.floor(n/6)+'m'+(n%6?' '+(n%6)*10+'s':'');
function randomise(base,locked=[],rand=Math.random){
 const out={...base};
 for(const [k,f] of Object.entries(fields)) if(!locked.includes(k))out[k]=f[1+Math.floor(rand()*(f.length-1))];
 return out;
}
function create(cfg=defaults,mentor=true){
 const c={...defaults,...cfg}, warm=mins(c.age), orig=rooms.indexOf(c.origin);
 const s={cfg:c,mentor,t:-warm,phase:'turnout',log:[],inputs:[],truth:[],trail:[],feedback:[],habits:{},flags:{},
   wind:c.wind,origin:orig,damage:0,failed:false,exposure:0,shifted:false,knownDamage:0,neighbour:false,
   place:0,park:'',views:[null,null,null,null],reports:[null,null,null,null],marks:{},water:0,tank:12,
   people:c.people==='All outside'?'Outside':'Unknown',inside:c.people==='Missing at rear',
   office:{},nextSupport:null,tanker:null,extra:null,incident:null,priority:false,crew:[],alerts:[],activeAt:null,
   rooms:rooms.map((name,i)=>({name,heat:i===orig?.23:0,smoke:i===orig?.13:0,burn:i===orig?.12:0,
    fuel:(i===4?24:({Low:49,Typical:85,High:135})[c.fuel]),vent:i===orig&&c.pane==='Open',dose:0,char:0,
    aperture:i===orig?({Shut:.025,Ajar:.35,Open:1})[c.door]:i===4?1:[.82,.38,.95,.22][i]}))};
 s.crew=[team('Driver',true),team('First crew',true),team('Second crew',false),team('Extra crew',false)];
 if(c.crew==='Officer + 5')s.crew.push(team('Support pair',true));
 s.truth.push({t:s.t,msg:rooms[orig]+' ignition'});
 while(s.t<0){fire(s,[]);s.t++}
 const life=c.people==='Missing at rear'?'A flatmate may still be in the rear bedroom.':c.people==='All outside'?'Caller says everyone is out.':'Occupants unconfirmed.';
 s.dispatch='Exercise Pump One. 18 Kōwhai Rise, Ōmokoroa. Smoke reported at a single-storey house. '+life+' Second pump assigned.';
 note(s,'FireCom',s.dispatch);
 snapshot(s);return s;
}
function team(name,here){return {name,here,job:null,place:0,since:0}}
function note(s,from,msg,urgent=false){
 s.log.push({t:s.t,from,msg,urgent});if(urgent)s.alerts.push({t:s.t,msg});
}
function change(s,msg){s.truth.push({t:s.t,msg})}
function coach(s,key,kind,text){
 if(s.t<0)return;
 const h=s.habits[key]??={};
 const positive=kind==='good';
 if(!positive && !h.gap)h.gap={time:s.t,text};
 if(positive && !h.good)h.good={time:s.t,text,helped:!!h.prompt};
 if(!positive&&s.mentor&&s.phase!=='done')h.prompt=true;
 const f={key,kind,text,t:s.t,shown:s.mentor&&s.phase!=='done',closing:s.phase==='done'};
 s.feedback.push(f);
}
function once(s,id,fn){if(!s.flags[id]){s.flags[id]=true;fn()}}
function snapshot(s){
 const b={t:s.t,r:s.rooms.map(r=>[round(r.burn),round(r.smoke),round(r.heat),round(r.fuel)]),damage:round(s.damage),wind:s.wind};
 if(s.trail.at(-1)?.t===s.t)s.trail.pop();
 s.trail.push(b);
}
function windPower(s){return {Calm:0,Breeze:.48,Strong:1}[s.cfg.speed]}
function isBurning(s){return s.rooms.some(r=>r.burn>.008)}
const involved=s=>s.rooms.filter(r=>r.burn>.06).length;
function fire(s,jets){
 const before=s.rooms.map(r=>({...r})),power=windPower(s);
 const from=[2,3,0,1][windDirs.indexOf(s.wind)];
 const load={Low:.82,Typical:1,High:1.16}[s.cfg.fuel];
 // Air and smoke can move through the hall without igniting a neighbouring room.
 // Spread depends on accumulated heating of fuel, even when no window is visible.
 const flow=before.slice(0,4).reduce((a,r)=>a+(r.vent?r.aperture:0),0);
 const ignition=[];
 s.rooms.forEach((r,i)=>{
  const b=before[i],hall=i===4,adj=hall?[0,1,2,3]:[4,(i+1)%4,(i+3)%4];
  let heatIn=0,smokeIn=0;
  for(const j of adj){
   const other=before[j],opening=hall?other.aperture:b.aperture;
   const route=hall||j===4;
   const link=route?opening*(1+power*(elevations[from].includes(j)&&other.vent?.52:0)):0;
   heatIn+=Math.max(0,other.heat-b.heat)*(route?.105*link:other.char>12?.017:.003);
   smokeIn+=(other.smoke-b.smoke)*(route?.155*link:.001);
  }
  const against=elevations[from].includes(i);
  const air=cap(.10+(b.vent?.81:0)+b.aperture*(.15+.44*flow)+(b.vent&&against?power*.28:0),1.25);
  const water=jets.filter(j=>j===i).length;
  const starving=b.burn>.12 && air<.48;
  const potential=Math.min(1,air*load,b.fuel*.12);
  let burn=b.burn;
  if(burn>0){
   burn+=potential>burn?.013*load+.044*burn*(potential-burn):.10*(potential-burn);
   if(b.fuel<=.05)burn-=.09;
  }
  r.burn=cap(burn-water*.149);
  if(r.burn<.009 || b.fuel<=0)r.burn=0;
  r.fuel=Math.max(0,b.fuel-r.burn);
  r.char+=r.burn;
  r.heat=cap(b.heat*.928+.085*r.burn+heatIn-water*.131,1.32);
  r.smoke=cap(b.smoke*(b.vent?.93-power*.021:.976)+smokeIn+r.burn*(starving?.32:.147)-water*.027);
  // Exposure dose builds while a room is hot. Cooling can arrest or reverse it.
  r.dose=Math.max(0,b.dose+Math.max(0,r.heat-.22)*.22+heatIn*.85-.014-water*.44);
  if(!r.burn && r.fuel>.3 && !water && r.dose>1 && r.heat>.30){
    r.burn=.072;r.dose=.3;ignition.push(i);change(s,r.name+(b.char>0?' reignited':' became involved'));
  }
  if(b.burn && !r.burn){change(s,'Visible burning ceased in '+r.name.toLowerCase());r.dose=0}
  if(!hall&&!b.vent&&r.heat>.56&&r.char>5){r.vent=true;change(s,r.name+' window failed')}
 });
 const stress=s.rooms.reduce((sum,r)=>sum+Math.max(0,r.heat-.55)*.009,0);
 s.damage=cap(s.damage+stress,1.2);
 if(s.damage>=1&&!s.failed){s.failed=true;change(s,'Partial roof failure')}
 const exposed=Math.max(...[1,2].map(i=>s.rooms[i].vent?s.rooms[i].burn:0));
 s.exposure=cap(s.exposure+Math.max(0,exposed-.38)*.023*(s.wind==='W'?1+power:1)-(s.covered?.065:.003));
 if(s.exposure>=1&&!s.neighbour){s.neighbour=true;change(s,'Fire reached the neighbouring eaves')}
 if(s.covered && s.neighbour && s.exposure<.1){s.neighbour=false;change(s,'Neighbouring eaves protected')}
 if(ignition.length||isBurning(s)||s.neighbour)s.office.heat=false;
}
function observation(s,num){
 const rr=elevations[num-1].map(i=>s.rooms[i]);
 const win=rr.map(r=>({f:round(r.burn),m:round(r.smoke),v:r.vent,d:r.char>13}));
 const level=s.failed?2:s.damage>.61?1:0;
 const blocked=num===2&&s.cfg.access==='Left gate locked'||num===4&&s.cfg.access==='Drive blocked';
 let info=win.map((w,i)=>{
   const side=i?'Right':'Left';
   let a=w.f>.64&&w.v?'flame venting':w.f>.16?'flame visible':w.m>.55?'dense smoke':w.m>.09?'light smoke':w.d?'fire damage':'nothing showing';
   if(w.f>.16&&w.m>.48)a+=' with heavy smoke';
   return side+' window, '+a+'.';
 }).join(' ');
 if(level)info+=level===2?' Part of the roof has fallen.':' Roof line visibly sagging.';
 if(num===4)info+=s.neighbour?' Fire at neighbouring eaves.':s.exposure>.4?' Heat affecting next door.':' Close exposure on this side.';
 if(blocked)info+=' '+s.cfg.access+'. View from boundary only.';
 const sky=Math.max(0,...s.rooms.map(r=>r.vent?r.smoke*.55:0));
 if(sky>.21 && win.every(w=>w.m<.09))info+=' Smoke rising beyond the roof.';
 return {t:s.t,num,win,level,wind:s.wind,sky,info,blocked,neighbour:num===4&&s.neighbour};
}
function see(s,num,who='',announce=true){
 const o=observation(s,num);s.knownDamage=Math.max(s.knownDamage,o.level);
 if(who){s.reports[num-1]={t:s.t,who,info:o.info};if(announce)note(s,who,'Sector '+num+'. '+o.info)}
 else {s.views[num-1]=o;if(announce)note(s,'Officer','Sector '+num+'. '+o.info)}
 if(o.level)once(s,'damage'+o.level,()=>{note(s,'Safety',o.level===2?'Partial collapse reported. Crew locations need checking.':'Visible roof deformation reported. Review crew locations.',true);s.office.accounted=false;s.office.review=false});
 if(num===4&&s.neighbour)once(s,'neighbour',()=>{note(s,'Sector 4','Fire reported at the neighbouring eaves.',true);s.office.review=false});
}
function latest(s,i){const v=s.views[i-1],r=s.reports[i-1];return !r||v?.t>=r.t?v:r}
function areaCount(s){return sectors.filter((_,i)=>latest(s,i+1)).length}
function setLocation(s,id){s.place=id;see(s,id)}
function arrival(s,k){
 if(s[k]!=null && s.t>=s[k]){
  if(k==='tanker'){s.water=2;coach(s,'Water','good','A second supply has arrived. Check line commitments against available flow.');note(s,'Water carrier','Supplementary supply connected. Two lines supported in this exercise.')}
  else{let c=s.crew[k==='extra'?3:2];c.here=true;note(s,c.name,'On scene and available. Awaiting tasking.')}
  s[k]=null;
 }
}
function jetsFor(s){
 const list=s.crew.filter(c=>['attack','protect'].includes(c.job?.task)&&c.job.start<=s.t);
 s.covered=false;const jets=[];
 let flow=s.water;
 for(const c of list){
  const j=c.job;
  if(!flow&&!s.tank){
    if(!j.dry){note(s,c.name,'Line has lost supply. Holding clear. Water needed.',true);s.office.review=false;j.dry=true}
    continue;
  }
  if(flow>0)flow--;else if(--s.tank===3)note(s,'Driver','Tank reserve low. Check sustained supply.',true);
  if(j.dry){j.dry=false;note(s,c.name,'Water restored. Resuming assignment.')}
  if(j.task==='protect'){s.covered=true;continue}
  const options=[...elevations[j.num-1],4];
  const score=i=>s.rooms[i].burn*2+s.rooms[i].heat-(i===4?.55:0);
  const target=options.sort((a,b)=>score(b)-score(a))[0];
  if(s.rooms[target].burn || s.rooms[target].heat>.05)jets.push(target);
  else if(!j.clear){j.clear=true;note(s,c.name,'No visible work left for this line in Sector '+j.num+'. Reassess before retasking.')}
 }
 return jets;
}

function finishTask(s,c){
 const j=c.job, k=j.task, n=j.num;
 let msg='';
 switch(k){
 case 'observe':see(s,n,c.name);break;
 case 'supply':
   s.water=Math.max(s.water,({Reliable:2,'Low flow':1,Unavailable:0})[s.cfg.water]);
   msg=['Hydrant unavailable. No sustained supply.','Restricted flow. One line supported.','Supply confirmed. Two lines supported.'][s.water];
   if(!s.water){s.office.review=false;coach(s,'Water','ask','The hydrant is unavailable. What other source can support working crews?')}
   break;
 case 'verify':
   if(s.inside){s.office.review=false;s.people='Reported inside';msg='Flatmate missing. Last reported in rear bedroom.'}
   else{if(s.people!=='With ambulance')s.people='Accounted for';msg='All residents accounted for away from the building.'}
   break;
 case 'cordon':s.office.cordon=true;msg='Public clear. Cordon established and access controlled.';break;
 case 'isolate':s.office.power=true;msg='Network representative confirms power isolated. Other hazards remain under review.';break;
 case 'control':s.office.ba=true;msg='Entry control and emergency cover arranged. This crew is committed to cover.';j.task='standby';j.end=null;break;
 case 'heat':
   if(isBurning(s)||s.neighbour)msg='Active fire remains. Residual checks incomplete.';
   else if(s.rooms.some(r=>r.heat>.35))msg='Heat persists. Hold the scene and recheck.';
   else {s.office.heat=true;msg='Specialist checks complete from safe positions. No further heat indicated. Maintain access controls.'}
   break;
 case 'search':
   if(s.inside&&n!==3&&n!==2){msg='No one found in our assigned area. Rear bedroom still unconfirmed.'}
   else if(s.inside){s.inside=false;s.people='With ambulance';msg='One resident located and removed. Patient handed to ambulance.';s.office.review=false}
   else {s.people=s.people==='With ambulance'?s.people:'Accounted for';msg='Search complete. No other residents found.'}
   s.office.accounted=true;break;
 case 'rescue':
   if(s.incident){const other=s.crew[s.incident.id];other.job=null;other.place=0;s.incident=null;s.office.accounted=false;
    msg='Rescue group reports the team recovered and in medical care. Confirm accountability and report the outcome to FireCom.';s.office.recovered=true}
   break;
 }
 if(msg)note(s,c.name,msg,(k==='supply'&&!s.water)||(k==='verify'&&s.inside));
 if(k!=='standby'&&j.task!=='standby'){c.job=null;c.place=0}
}
function advance(s,ticks){
 for(let z=0;z<ticks;z++){
  s.t++;
  if(s.phase==='scene'){
   ['nextSupport','tanker','extra'].forEach(k=>arrival(s,k));
   if(!s.shifted&&s.cfg.level!=='Easy'&&s.t-s.activeAt>= (s.cfg.level==='Medium'?29:18)){
    s.shifted=true;
    s.wind=windDirs[(windDirs.indexOf(s.wind)+1)%4];
    if(s.cfg.speed!=='Calm'){note(s,'Driver','Wind has shifted. Now from the '+s.wind+'. Smoke direction changing.',true);s.office.review=false}
    else note(s,'FireCom','A neighbour has come forward with new information about access. Check your cordon.');
   }
   if(s.cfg.level==='Hard'&&s.t-s.activeAt===42&&s.water>0){
    s.water--;note(s,'Driver','Pressure drop. '+(s.water?'Only one line supported.':'Supply lost. Check the tank and alternatives.'),true);s.office.review=false
   }
  }
  const wasBurning=isBurning(s);
  fire(s,jetsFor(s));
  if(s.phase==='scene'){
   s.crew.forEach((c,index)=>{
    const j=c.job;if(!j||j.task==='distress'||j.task==='standby')return;
    if(j.start===s.t){
     c.place=j.num;
     if(['attack','protect'].includes(j.task))note(s,c.name,j.dry?'Line set, waiting for water.':'Line working in Sector '+j.num+'.');
    }
    if(j.start<=s.t&&j.task==='search'&&!s.incident){
     const hazard=Math.max(...elevations[j.num-1].map(i=>s.rooms[i].heat),s.rooms[4].heat);
     if((s.damage>.64||hazard>.76)&&!j.warning){j.warning=true;note(s,c.name,'Conditions deteriorating along our route. Assessment needed.',true);s.office.review=false}
     if(j.warning&&(s.failed||hazard>.84)&&s.t-j.start>=5&&s.cfg.level==='Hard'){
       s.incident={id:index,num:j.num,t:s.t};j.task='distress';j.end=null;
       s.office.accounted=false;s.office.review=false;
       note(s,c.name,'MAYDAY. '+c.name+', Sector '+j.num+'. Route blocked. Team needs assistance.',true);return;
     }
     if(j.warning&&(s.failed||hazard>.93)&&s.cfg.level!=='Hard'){note(s,c.name,'Route untenable. Team has withdrawn. Search incomplete.',true);c.job=null;c.place=0;return}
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
   if(old&&old.info!==s.views[s.place-1].info)note(s,'Officer','Sector '+s.place+' changed. '+s.views[s.place-1].info);
   if(wasBurning&&!isBurning(s)&&s.crew.some(c=>c.job?.task==='attack'))note(s,'Crew update','No flame visible at our line. Check remaining sectors and residual heat.');
   if(s.t-s.activeAt>=18&&s.people==='Unknown')once(s,'lifeGap',()=>coach(s,'Life risk','ask','What do you know about the occupants? Who is verifying the report?'));
   if(s.t-s.activeAt>=24&&!s.office.sit)once(s,'sitgap',()=>coach(s,'Situation report','ask','Crews have been working for several minutes. What picture does FireCom have?'));
   if(s.t-s.activeAt>=36&&!s.office.review)once(s,'reviewgap',()=>coach(s,'Reassessment','ask','What has changed since your first assessment? Check who needs to know.'));
  }
  if(s.t%6===0||s.failed&&!s.flags.failure){snapshot(s);if(s.failed)s.flags.failure=true}
  if(s.incident?.t===s.t)break;
 }
}
function order(s,a){
 const c=s.crew[a.crew],n=Number(a.num),k=a.task;
 if(!c?.here||!tasks[k]||!sectors[n-1])return;
 if(c.job?.task==='distress'){note(s,'Control','That crew is in distress and cannot be assigned.');return}
 if(c.job?.task==='standby'&&s.crew.some(u=>['search','distress'].includes(u.job?.task))){note(s,'Entry control','Cover committed. Arrange relief before reassignment.');return}
 if(a.crew===0&&['search','attack','protect','control','rescue'].includes(k)){note(s,c.name,'I’m operating the pump. A separate team is needed.');return}
 if(k==='search'&&(!s.office.ba||c.job?.task==='standby'||s.failed||s.incident)){
  note(s,c.name,s.failed?'Route closed by structural failure. Holding outside.':s.incident?'Emergency in progress. Holding outside.':'Holding outside. BA entry control and cover not established.');
  coach(s,'BA arrangements','fix','The search team cannot proceed. Review access, risk, entry control and emergency cover.');return
 }
 if(k==='rescue'&&(!s.incident||!s.incident.ack)){note(s,c.name,'Confirm the active Mayday and coordination arrangements first.');return}
 if(k==='protect'&&n!==4){note(s,c.name,'Confirm the exposure location. The neighbouring house is on Sector 4. Holding.');return}
 if(k==='rescue'&&s.crew.some(u=>u.job?.task==='rescue')){note(s,c.name,'Rescue coordination already assigned.');return}
 if(c.job?.task==='standby')s.office.ba=false;
 if(c.job&&c.job.task==='supply'&&k!=='supply'&&!s.water)coach(s,'Water','ask','That change releases the person setting up water. Who now owns supply?');
 if(c.job)note(s,c.name,'Standing down from '+(tasks[c.job.task]||'BA cover').toLowerCase()+'.');
 c.job=null;c.place=0;
 if(k==='relief'){note(s,c.name,'Withdrawn and accounted for at the pump.');return}
 const blocked=(n===2&&s.cfg.access==='Left gate locked')||(n===4&&s.cfg.access==='Drive blocked');
 const secs={observe:6,supply:10,verify:7,cordon:6,attack:0,protect:0,control:8,search:18,isolate:14,heat:12,rescue:12};
 const lag=(n===3?4:n===1?1:2)+(blocked?4:0)+(s.park==='Drive'?2:0);
 const dur=k==='supply'?secs[k]+(s.park==='Far side'?3:0):secs[k]+lag;
 const start=s.t+(k==='observe'?Math.min(lag,3):lag);
 c.job={task:k,num:n,limit:a.limit,report:a.report,start,end:secs[k]?s.t+dur:null,lastInfo:''};
 if(k==='search'||k==='attack'||k==='protect'||k==='rescue')s.office.accounted=false;
 note(s,c.name,'Received. '+tasks[k]+', S'+n+'. '+limits[a.limit]+'. '+reports[a.report]+'.'+(blocked?' Access restricted. Working from the boundary.':''));
 if(!a.limit)coach(s,'Crew briefing','ask','What is the limit of this assignment? The crew has no explicit boundary.');
 else if(a.report)coach(s,'Crew briefing','good','You set a limit and a reporting trigger. The crew knows when to update you.');
 if(k==='supply')coach(s,'Water','good','You gave responsibility for supply to a specific person. Confirm the result before relying on it.');
 if(k==='attack'&&!s.water&&!s.crew.some(c=>c.job?.task==='supply')&&!s.tanker)
   coach(s,'Water','ask','Your line depends on the tank. Who is securing a sustained supply?');
 if(k==='observe'&&a.limit)coach(s,'Size-up','good','You delegated a check and kept command. Watch for the report before relying on that sector.');
 if(k==='verify')coach(s,'Life risk','good','You assigned someone to verify the occupant report. Keep the uncertainty visible until they reply.');
 if(k==='rescue'){c.job.num=s.incident.num;coach(s,'Mayday','good','A specific crew now coordinates rescue. Keep the rest of the incident and crew accountability under review.')}
}
function request(s,k){
 if(k==='extra'&&!s.crew[3].here&&!s.extra)s.extra=s.t+36+(s.cfg.level==='Hard'?18:0)+(s.park==='Drive'?9:0);
 else if(k==='tanker'&&!s.tanker)s.tanker=s.t+30;
 else return;
 note(s,'FireCom',(k==='extra'?'Additional pump':'Water carrier')+' assigned. ETA '+duration(s[k]-s.t)+'.');
}
function radio(s,a){
 const o=s.office;
 note(s,'To FireCom',[a.type,a.flame,a.life,a.message].filter(Boolean).join('. '));
 const arrival=a.type==='Arrival';
 const name=arrival?'Arrival':'Situation report';
 const recorded=!!a.message?.trim()&&a.message!=='Voice update only';
 o[arrival?'arrival':'sit']=recorded;
 const seen=sectors.map((_,i)=>latest(s,i+1)).filter(Boolean);
 const found=seen.find(r=>r.info.includes('flame')&&s.t-r.t<18);
 const stale=seen.some(r=>s.t-r.t>=18&&r.info.includes('flame'));
 if(arrival&&a.message?.startsWith('K77')&&seen.some(r=>s.t-r.t<18&&/smoke|Smoke|flame/.test(r.info)))coach(s,name,'fix','Your arrival status conflicts with a report of smoke or flame. Recheck your observations and update FireCom.');
 else if(a.flame==='No flame reported'&&!found&&stale)coach(s,name,'ask','Your last flame report is at least three minutes old. What has confirmed that conditions have changed?');
 else if(a.flame==='No flame reported'&&found)coach(s,name,'fix','Your report conflicts with a recent flame report at '+clock(s,found.t)+'. Reconcile the source and correct the update.');
 else if(a.life==='Everyone accounted for'&&['Unknown','Reported inside'].includes(s.people))coach(s,name,'fix','The occupant check is outstanding. State what is known and what still needs verification.');
 else if(!recorded)coach(s,name,'ask',arrival?'You recorded arrival without a status or voice message. What can you confirm?':'Which details would help FireCom understand your location, equipment, tactical mode and needs?');
 else if(arrival)coach(s,name,'good','You passed an arrival report. Keep FireCom updated as the picture changes.');
 else if(a.type!=='Arrival')coach(s,'Situation report','good','You updated FireCom. Keep location, resources and tactical mode aligned with current reports.');
}
function gaps(s){
 const o=s.office;
 return [
  [o.arrival,'Arrival','Initial status and urgent information'],
  [s.people==='With ambulance'||s.people==='Accounted for'||s.people==='Outside','Life risk','Confirm the status of all residents'],
  [areaCount(s)===4,'Size-up','Check outstanding sectors or record access limits'],
  [o.plan,'Action plan','Communicate an aim, strategy and assignment'],
  [o.sit,'Situation report','Update FireCom'],
  [o.review,'Reassessment','Record a current risk review'],
  [!isBurning(s)&&!s.neighbour,'Fire control','Active fire remains'],
  [o.cordon,'Public safety','Establish control of public access'],
  [o.power,'Isolation','Obtain confirmation of isolation'],
  [o.heat,'Residual heat','Confirm residual heat checks'],
  [!s.incident&&!s.crew.some(c=>['search','distress'].includes(c.job?.task))&&o.accounted,'Accountability','Confirm all teams and resolve any emergency'],
  [o.evidence,'Investigation','Arrange investigation and protect evidence'],
  [o.owner&&o.handover?.trim(),'Handover','Confirm an accepting person and remaining hazards'],
  [o.welfare,'Readiness','Review exposures, decontamination, welfare and equipment'],
 ].filter(r=>!r[0]);
}
function act(s,a){
 if(s.phase==='done')return;
 let o=s.office;
 const entry={...a,at:s.t};
 if(a.kind!=='wait'||s.inputs.at(-1)?.kind!=='wait'||s.incident?.t===s.t)s.inputs.push(entry);
 else s.inputs.at(-1).ticks+=a.ticks;
 switch(a.kind){
 case 'mentor':s.mentor=a.on;break;
 case 'wait':{let start=s.t;advance(s,a.ticks);s.inputs.at(-1).ticks-=a.ticks-(s.t-start);return}
 case 'mobile':
   s.phase='route';note(s,'Officer','Mobile. '+(a.brief||'No crew brief recorded.'));
   coach(s,'Turnout',a.checked?'good':'ask',a.checked?'You checked crew capability and shared the initial risk.':'How will you confirm the crew understands its roles and limits?');
   if(a.extra)request(s,'extra');
   advance(s,12);note(s,'FireCom','Approaching Kōwhai Rise. Hydrant marked on the near side. A single drive serves the address.');break;
 case 'arrive':
   advance(s,12);s.phase='scene';s.activeAt=s.t;s.park=a.park;
   s.nextSupport=s.t+mins(s.cfg.support)+(a.park==='Drive'?9:0);s.crew.filter(c=>c.here).forEach(c=>c.place=0);
   setLocation(s,1);
   if(a.park==='Drive'){note(s,'Driver','Drive obstructed by our pump. Second crew delayed.');coach(s,'Position','fix','The pump is blocking access. Consider repositioning and pass an approach update.')}
   else coach(s,'Position','good','You kept the drive clear for access. Keep checking your escape route and hazards.');
   break;
 case 'repark':
   if(s.park==='Drive'&&s.nextSupport)s.nextSupport=Math.max(s.t+1,s.nextSupport-9);
   s.park=a.park;advance(s,3);coach(s,'Position','good','You relocated the appliance and confirmed the access route.');note(s,'Driver','Pump relocated. '+s.park+'.');break;
 case 'request':request(s,a.key);break;
 case 'order':order(s,a);advance(s,1);break;
 case 'walk':{
   const d=Math.abs(s.place-a.num);
   s.walking=true;advance(s,Math.max(1,Math.min(d,4-d)*3));s.walking=false;setLocation(s,a.num);
   if(areaCount(s)===4)once(s,'circuit',()=>coach(s,'Size-up','good','You have observations from all four sides. Compare how recent they are and what could be obscured.'));break}
 case 'mark':s.marks[a.num]=a.text;note(s,'Map','S'+a.num+' · '+(a.text||'Mark cleared'));break;
 case 'radio':radio(s,a);advance(s,1);break;
 case 'plan':case 'review':{
   const plan=a.kind==='plan';o[a.kind]=true;
   note(s,plan?'Action plan':'Risk review',a.message);
   if(!plan)s.alerts=[];
   coach(s,plan?'Action plan':'Reassessment','good',plan?'You made your plan explicit. Check each crew understands its part.':'You recorded a reassessment. Keep checking whether the controls work.');advance(s,1);break}
 case 'emergency':
   if(s.incident){s.incident.ack=true;note(s,'Command','Mayday acknowledged. FireCom and Safety advised. Radio traffic restricted. Rescue coordination requested.');o.review=false}break;
 case 'withdraw':
   for(const c of s.crew)if(c.job&&!['distress','rescue','standby'].includes(c.job.task)){c.job=null;c.place=0}
   note(s,'Command','Withdrawal broadcast. Teams reporting to control. Check accountability.');o.accounted=false;break;
 case 'account':
   o.accounted=!s.incident&&!s.crew.some(c=>c.job?.task==='search');
   note(s,'Control',o.accounted?'All deployed personnel located. Accountability check complete.':'Outstanding team. Accountability incomplete.');
   if(o.accounted&&o.recovered){o.recovered=false;note(s,'To FireCom','Mayday operations concluded. Team accounted for and with ambulance.')}
   break;
 case 'close':
   Object.assign(o,{owner:a.owner,handover:a.handover,evidence:a.evidence,welfare:a.welfare});
   note(s,'Handover',(a.owner||'No recipient recorded')+' · '+(a.handover||'No briefing recorded'));
   s.phase='done';snapshot(s);
   for(const [,name,desc] of gaps(s))coach(s,name,'fix',desc+'.');
   break;
 }
}
function replay(cfg,mentor,inputs){const s=create(cfg,mentor);for(const item of inputs)act(s,{...item});return s}
// Parse only recognised fields. Sending is a separate, explicit user action.
function parse(text){
 const p=text.toLowerCase().replace(/[.,!?:;-]/g,' '),a={};
 let n=p.match(/(?:sector|side|s)\s*(one|two|three|four|[1-4])\b/);
 if(n)a.num=Number(n[1])||['','one','two','three','four'].indexOf(n[1]);
 else for(const [i,re] of [/\bfront\b/,/\bleft\b/,/\brear\b|\bback of\b/,/\bright\b/].entries())if(re.test(p))a.num=i+1;
 const crew=[/\bdriver\b/,/\b(first (crew|team)|crew (one|1)|pump (one|1))\b/,/\b(second (crew|team)|crew (two|2)|pump (two|2))\b/,/\b(extra|third) (crew|team)|crew (three|3)\b/,/support pair/];
 const id=crew.findIndex(r=>r.test(p));if(id!==-1)a.crew=id;
 const verb={rescue:/mayday|rescue group/,relief:/relie(ve|f)|withdraw|stand down/,control:/entry control|ba control|emergency cover/,search:/search/,heat:/residual|hot ?spots?|heat check|check.*heat/,isolate:/isolat|power/,verify:/resident|account for.*(people|occupants)|verify.*occupant/,supply:/supply|water|hydrant/,protect:/protect|exposure/,attack:/suppress|attack|extinguish|line on/,cordon:/set.*cordon|establish.*cordon/,observe:/report|observe|recon|check|assess|inspect/};
 const k=Object.keys(verb).find(k=>verb[k].test(p));if(k)a.task=k;
 if(/outside.*cordon|beyond.*cordon/.test(p))a.limit=2;
 else if(/external|outside|safe position|from safety|exterior only/.test(p))a.limit=1;
 else if(/ba limits|ba controls/.test(p))a.limit=3;
 if(/every minute|each minute/.test(p))a.report=2;
 else if(/chang|straight away|immediat|deteriorat/.test(p))a.report=1;
 else if(/report|on completion/.test(p))a.report=0;
 return a
}
return {parse,fields,defaults,rooms,sectors,elevations,tasks,limits,reports,create,act,randomise,clock,duration,latest,areaCount,observation,windPower,gaps,isBurning,replay,involved};
})();
if(typeof module!=='undefined')module.exports=House;

