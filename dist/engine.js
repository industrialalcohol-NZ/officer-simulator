// Scenario engine. Simulated time advances by event, never by reading speed.
const phases=['Turnout','En route','Positioning','Arrival','Size-up','Action plan','Situation report','Reassessment','Make safe','Handover','Crew readiness'];
// The first look starts the arrival clock. Later scenes are time jumps in these short drills.
const clocks=[[0,3,7,8,9,11,12,19,48,77,85],[0,3,8,9,10,12,13,22,46,58,63],[0,5,13,14,15,17,18,54,180,247,254],[0,4,9,10,11,13,14,42,95,126,139],[0,2,5,6,7,9,10,11,23,30,36]];
const turnoutLines=s=>{
 const [attached,type,cross]={
  home:['771  757','Structure fire','Tui Road'],crash:['771  Rescue 1','MVA','Wharf Lane'],
  wild:['771  Rural 1','Vegetation fire','Valley Road'],spill:['771','Hazardous materials','Orchard Road'],
  medical:['771','Medical response','Hall Lane']
 }[s.id];
 return [attached,type,s.place,'XStr '+cross,s.dispatch];
};
const arrivalCodes={K55:'Special service',K66:'Non-property fire',K77:'Nothing showing',K88:'Small property fire',K99:'Property fire well involved'};
const hints=[
 'What is confirmed? Who is coming? What can your crew do, and what needs passing on immediately?',
 'Think one step ahead. Which resource or liaison takes time to organise? What happens while you wait?',
 'Give your driver an actual position. Check hazards, a way out and access for the next crew.',
 'Give the arrival status and urgent information. Delegate radio work if immediate action is needed.',
 'Build a 360 from safe observations and reports. Identify the threat to life, hazards, access, resources and potential escalation.',
 'Name the aim, strategy and tactics separately. Task one team with a location, limits, reporting trigger and confirmation.',
 'Use verified facts. Be clear, accurate, relevant and timely. Distinguish the listener and the purpose of the message.',
 'What changed? Consider likelihood, consequence and whether the controls still work. Who must hear and acknowledge the change?',
 'Check residual risks and ownership before reducing resources. What would make you hold the scene?',
 'Separate the update to FireCom from the briefing to the person accepting responsibility. What remains unsafe?',
 'Think about your people, exposures, equipment, documentation, welfare and the next call.'
];
function atTime(a,i){
 let [h,m]=calls[a.c].time.split(':').map(Number),v=h*60+m+clocks[a.c][i];
 return [Math.floor(v/60)%24,v%60].map(x=>String(x).padStart(2,'0')).join(':')
}
function question(a,i=a.i){
 const s=calls[a.c],early=a.path===0;
 let e={title:phases[i],i,time:atTime(a,i),hint:hints[i],ref:s.refs,from:'Crew update',kind:'pick'};
 const stage=(from,info,q,ref)=>Object.assign(e,{from,info,q,ref:ref||e.ref});
 function choice(from,info,arr,ref){stage(from,info,arr[0],ref);e.options=arr.slice(1).map(([label,reason],j)=>({label,reason,ok:j===0}));}
 function talk(from,info,q,checks,sample,ref){stage(from,info,q,ref);Object.assign(e,{kind:'talk',checks,sample})}
 switch(i){
 case 0:
 talk('FireCom · Turnout',turnoutLines(s).join('\n'),'What do you say and do before you roll?',
 ['Check attached appliances, extra needs and which vehicles can be crewed.','Select PPE and extra equipment. Consider specialist skills and local knowledge.','Check the route with the driver, blocked roads and access to the incident.',s.brief],null,'IRG p. 2 · IS1 SOPa pp. 1–2 · SO Incident Ground Supervision p. 22');
 e.extra=s.crew;break;
 case 1:
 stage('FireCom · Update',s.route,'When will you arrange support?','IRG p. 2 · M1 TM §§3.2.15–17, 4.6');
 e.extra='Confirm the call, address and approach with the crew. Check plans and water, then brief roles and equipment.';e.prompt=s.request[0];e.kind='path';e.options=[{label:s.request[1],reason:'Request made. '+(a.c===4?'The warden confirms they are heading to meet ambulance.':'FireCom confirms the request is being actioned. Count resources as available only once they report ready.'),ok:true},{label:s.request[2],reason:s.wait,ok:true}];break;
 case 2:
 choice('Driver · Approaching',s.approach,s.park);break;
 case 3:
 stage('First view',s.arrival,'What arrival status do you send?',
 'IRG pp. 2, 6 · Exercise codes from the supplied November 2024 guide');
 e.kind='code';e.options=Object.entries(arrivalCodes).map(([label,value])=>({label,value,ok:label===s.k,reason:(label===s.k?label+' means '+value.toLowerCase()+'. '+s.send:label+' indicates “'+value.toLowerCase()+'”. That does not match the confirmed scene. Check the latest report, then try again.')}));e.extra='Pass urgent needs first. Give the crew initial tasks, limits and a regroup point from the cab.';break;
 case 4:
 choice('Incident ground','You are managing the first response. Immediate warnings and support requests are out. '+(['One person is still unaccounted for.','You are coordinating traffic protection.','Police are checking the homes.','Responders are holding upwind.','The trained team is providing care.'][a.c])+' Gather information without delaying urgent action.',s.size,'M1 TM §§3.2.6–17 · IS1 SOPa p. 2 · '+s.refs);
 e.views=s.observations;break;
 case 5:
 choice('Resources · '+(early?'Early request':'Arrival plan'),s.plan,s.tactics||(early?s.earlyTask:s.lateTask),'SO Incident Ground Supervision pp. 10–14 · IS1 SOPa p. 2 · '+s.refs);
 e.extra=s.support[a.path];e.plan=s.aim;break;
 case 6:
 e.title=s.audience?'SITREP and clinical handover':'Situation report';
 talk('FireCom · SITREP',s.sit,s.audience?'Give a FireCom SITREP, then a separate handover to Ambulance.':'Send your situation report to FireCom.',
  ['Open with the OIC’s rank and surname.',...s.radio,'Correct the address and update the Safe Forward Point if needed.'],s.example,
  'IRG pp. 2, 4'+(s.audience?', 31':'')+' · SO Incident Ground Supervision p. 22');
 e.hint='Begin with rank and surname. '+[
  'HAULET · Height, area, use, location of fire, equipment and tactical mode.',
  'Describe the crash, number of patients, status of each and entrapment or self-extrication.',
  'Area, vegetation, fuel and terrain, location, equipment and tactical mode.',
  'Describe the release, exposure, controls and needs.',
  'Age, sex, assessed status (0–4) and chief complaint. Say unknown if uncertain. Use CHAT separately with Ambulance.'
 ][a.c];break;
 case 7:
 const change=s.changes[a.variant];
 choice('Conditions changed',change[0],change.slice(1),'IS1 SOPa pp. 2–3 · IS1 GD pp. 3–4 · '+s.refs);break;
 case 8:choice('Progress report',s.outcome,s.safe,'M1 TM §4.5 · IRG p. 74 · '+s.refs);break;
 case 9:
 talk('Scene status',s.finish,'What goes to FireCom, and what do you hand over?',s.transfer,s.ending,'M1 TM §§4.5.1–3 · IRG pp. 4, 74 · '+s.refs);
 e.extra='Give a stop or progress message as appropriate, then brief the receiving party. State any work still outstanding.';e.more='Rehearse the actual handover in your own words. The sample is a summary. Use the current local stop-message format.';break;
 case 10:
 talk('Crew check',s.welfare,'What needs to happen before you report ready?',
 ['Account for people and equipment. Check wellbeing privately and arrange follow-up.',s.restore,'Review significant exposures, reporting and any defects. Confirm actual readiness before updating status.','Hold a hot debrief. Ask what worked, what changed and who will follow up each improvement.'],null,'IRG pp. 71–74 · IS1 SOPa pp. 2–3 · IS1 POP pp. 4–5');
 e.extra='Scene handover is complete. The crew is still under your care.';break;
 }
 return e;
}
function shuffled(list){const l=[...list];for(let i=l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l}
function nextItem(a){
 const q=question(a);
 let indices=(q.options||[]).map((o,i)=>i);
 a.draft={note:'',plan:['','','',''],views:[],attempts:[],checked:[],shown:false,comparing:false,order:q.kind==='pick'?shuffled(indices):indices};
}
function initRun(c,mode,variant=0,start=0,path=null,drill=false){
 let a={c,mode,variant,i:start,path,started:Date.now(),drill,records:[]};nextItem(a);return a;
}
function commit(a){
 let q=question(a),d=a.draft;
 if(q.kind==='talk'&&!d.comparing)return false;
 if(q.options&&(!d.attempts.length||!q.options[d.attempts[d.attempts.length-1]]?.ok))return false;
 if(q.i===3&&d.traffic?.at(-1)!==traffic[a.c][1])return false;
 if(q.kind==='path')a.path=d.attempts[0];
 const gaps=(q.checks||(q.i===7?dynamicChecks[a.c]:[])).filter((_,i)=>!d.checked.includes(i));
 const unread=(q.views||[]).filter((_,i)=>!d.views.includes(i)).map(x=>x[0]);
 let needs=gaps.length>0||unread.length>0||d.attempts.length>1||d.traffic?.length>1;
 a.records.push({...d,i:a.i,gaps,unread,needs});
 if(a.drill||a.i===phases.length-1){a.ended=Date.now();delete a.draft;return true}
 a.i++;nextItem(a);return true;
}


// The status code and the voice message are separate radio tasks.
const traffic=[
 ['A witness has just reported a person who may still be inside. Pass this on to FireCom.','P','The report of a possible person inside needs urgent attention. Say what is confirmed and what is reported.'],
 ['An occupant is trapped. Ambulance has not received the urgent request for another clinical crew.','P','This is an urgent request for another service. Include patient numbers and the safe approach.'],
 ['Ask for the urgent response of additional appliances to the threatened ridge.','P','Urgent appliance reinforcement needs priority traffic. Include the safe forward point.'],
 ['Urgently request additional ambulance support for the exposed worker.','P','Urgent help for an exposure takes priority. Protect the ambulance approach from contamination.'],
 ['Ambulance has the safe route. FireCom asks you to confirm the hall entrance name for the log when available.','R','This confirmation has no immediate safety consequence. Keep urgent traffic clear.']
];
const dynamicChecks=[
 ['Identify the new collapse risk and who is now exposed.','Verify the warning, crew count and exclusion boundary.','Record the revised positions and what will trigger another withdrawal.'],
 ['Name the failed control and who needs protection, including the patient.','Verify that all responders have acknowledged the change and are accounted for.','Agree and record who checks fresh protection before work resumes.'],
 ['Name what has changed for the flank crew and the public.','Confirm crew locations, communications, escape routes and safety zones.','Record the revised plan and the next weather or fire behaviour trigger.'],
 ['Identify who may be exposed and which boundary or approach has changed.','Confirm the warning reached everyone, including partner agencies.','Record the new controls and who verifies them before any further work.'],
 ['Describe the new risk to patient, whānau and responders.','Verify everyone heard the change and knows who is leading each action.','Record the change, agreed controls and what will prompt another update.']
];
function audioKey(c,kind,a,idx){
 if(kind==='turnout')return c+'-call';
 const i=a.i,stem=c+'-'+i;
 if(kind==='view')return stem+'-view'+idx;
 if(kind==='sample')return stem+'-sample';
 return stem+(i===5?'-'+a.path:i===7?'-'+a.variant:'');
}
function textForSound(c,kind,a,idx){
 const s=calls[c];
 if(kind==='turnout')return 'Exercise only. '+turnoutLines(s).join('. ');
 const q=question(a);
 if(kind==='view')return q.views[idx].join('. ');
 if(kind==='sample')return q.sample;
 return [q.from+'.',q.info,q.extra,q.q].filter(Boolean).join(' ');
}
