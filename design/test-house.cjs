'use strict';
const assert=require('node:assert/strict');
(async()=>{
const H=(await import('../dist/core/incident.mjs')).simulator();
const act=(s,kind,props={})=>H.act(s,{kind,...props});
const wait=(s,ticks)=>act(s,'wait',{ticks});
const task=(s,crew,task,num=1,limit=1,report=1)=>act(s,'order',{crew,task,num,limit,report,...(task==='search'?{entry:true}:{})});
const haul={type:'SITREP',rank:'Station Officer',surname:'Taylor',height:'One storey',area:'12 by 8 metres',use:'Residential',location:'Rear',equipment:'No lines working',mode:'Defensive'};
function arrived(cfg={},mentor=true,park='Near side',power=false){
 const s=H.create(cfg,mentor);
 if(power)act(s,'resources',{Power:true,PowerReason:'Network isolation'});
 act(s,'mobile',{vehicle:'Pump',ppe:'Structural',gear:'Camera',skills:'Driver and BA',access:'Cross street'});
 act(s,'arrive',{park,reason:'Protect the approach',call:'House fire, Kōwhai Rise',plans:'Mapped water',brief:'Check people and access'});
 return s
}
function same(s,initial=true){
 const copy=H.replay(s.cfg,initial,JSON.parse(JSON.stringify(s.inputs)));
 assert.deepEqual(copy,s,'event replay must reproduce the entire state')
}
let sample=H.randomise(H.defaults,['origin','door'],()=>.99999);
assert.equal(sample.door,H.defaults.door);assert.equal(sample.origin,H.defaults.origin);
assert.equal(sample.sky,'Mist');
assert.equal(H.clock(arrived({start:'23:59'})),'00:03:00');
const phrase='Second crew, from a safe position outside, check Sector 3. Report back on the rear windows and let me know straight away if conditions change.';
assert.deepEqual(H.parse(phrase),{crew:2,num:3,task:'observe',limit:1,report:1});
let typed=arrived(),spoken=arrived();
wait(typed,24);wait(spoken,24);task(typed,2,'observe',3);act(spoken,'order',H.parse(phrase));
wait(typed,20);wait(spoken,20);assert.deepEqual(typed,spoken);
assert.ok(typed.reports[2]);assert.equal(typed.views[2],null);
let s=arrived();
assert.equal(s.views.filter(Boolean).length,1);
act(s,'walk',{num:3});const seen=JSON.stringify(s.views[2]);act(s,'walk',{num:1});wait(s,24);
assert.equal(seen,JSON.stringify(s.views[2]));act(s,'walk',{num:3});assert.notEqual(seen,JSON.stringify(s.views[2]));
same(s);
for(const [i,pair] of [[0,1],[3,0],[2,3],[1,2]].entries()){
 for(const r of pair){
   const cfg={origin:H.rooms[r],door:'Shut',age:'3 min'};
   const t=arrived(cfg);
   assert.equal(H.observation(t,i+1).win[pair.indexOf(r)].f,+t.rooms[r].burn.toFixed(2));
   task(t,1,'attack',i+1);wait(t,10);
   assert(t.rooms[r].burn<.1,'line should reach its assigned sector '+(i+1));
   same(t)
 }
}
let open=arrived({door:'Open'}),shut=arrived({door:'Shut'});
wait(open,32);wait(shut,32);
assert(open.rooms[4].heat>shut.rooms[4].heat);
assert(open.rooms[4].burn>shut.rooms[4].burn);
assert.equal(shut.rooms[4].burn,0);assert(shut.rooms[4].smoke>0);
let loss=arrived({water:'Unavailable'});
task(loss,0,'supply');task(loss,1,'attack',3);wait(loss,20);
assert.equal(loss.water,0);assert.equal(loss.tank,0);assert(loss.crew[1].job.dry);
act(loss,'request',{key:'tanker'});wait(loss,29);assert.equal(loss.water,0);wait(loss,1);assert.equal(loss.water,2);
assert(!loss.crew[1].job.dry);
let late=arrived({},true,'Drive');assert.equal(late.nextSupport,57);
act(late,'repark',{park:'Far side'});assert.equal(late.nextSupport,48);
let severe={level:'Hard',age:'10 min',fuel:'High',crew:'Officer + 5',door:'Open'};
let hard=arrived(severe);wait(hard,130);
assert(hard.failed);assert(!hard.incident,'no Mayday without deployment');
let search=arrived(severe);act(search,'cabBrief',{donned:true,started:true});task(search,1,'control');wait(search,10);
task(search,1,'search',3,3);assert.equal(search.crew[1].job.task,'standby','cover cannot deploy itself');
task(search,4,'search',3,3);wait(search,24);assert(search.incident,'hard mode mayday from real team');
wait(search,3);same(search);act(search,'emergency',{step:'ack'});assert.equal(search.mayday.actions.notify,undefined);wait(search,12);
task(search,2,'rescue',3,3);wait(search,16);assert(!search.incident);act(search,'account');assert(search.office.accounted);assert(search.mayday,'accounting alone cannot conclude Mayday operations');same(search);
let rescue=arrived({people:'Missing at rear',crew:'Officer + 5',origin:'Lounge',door:'Shut'});
act(rescue,'cabBrief',{donned:true,started:true});task(rescue,1,'control');wait(rescue,10);task(rescue,4,'search',3,3);wait(rescue,24);
assert.equal(rescue.people,'With ambulance');assert(!rescue.inside);
const p=arrived();act(p,'radio',{type:'SITREP',flame:'No flame reported',life:'Everyone accounted for',message:'Initial report.'});
assert(p.feedback.at(-1).kind==='fix');act(p,'radio',{...haul,flame:'Unconfirmed',life:'Not confirmed',message:'Update.'});
assert(p.habits['Situation report'].good.helped);
const noHelp=H.replay(p.cfg,false,p.inputs);assert(noHelp.feedback.every(f=>!f.shown));
assert.deepEqual(noHelp.rooms,p.rooms);assert.deepEqual(noHelp.log,p.log);
act(p,'close',{owner:'',handover:''});assert(H.gaps(p).some(g=>g[1]==='Fire control'));same(p);
// Complete the whole job, with concurrent tasks, before relying on a safe-state check.
const good=arrived({level:'Medium'},true,'Near side',true);
act(good,'cabBrief',{brief:'Driver water, pair exterior delivery',limits:'Outside',regroup:'Front'});
act(good,'command',{ic:'SO Taylor',icp:'Pump',comms:'FireCom and IGC',lines:'Crews report changes to IC'});
act(good,'radio',{type:'Arrival',message:'Voice update at Kōwhai Rise.'});
task(good,0,'supply');task(good,1,'attack',3);
act(good,'plan',{priority:'Life risk',risk:'No entry',aim:'Confirm life safety',strategy:'External',mode:'Defensive',tactics:'Exterior line',tasks:'First crew S3',message:'Verify residents and protect the neighbouring house.'});
for(const num of [2,3,4,1])act(good,'walk',{num});
act(good,'radio',{...haul,equipment:'Exterior delivery S3'});
assert(!H.isBurning(good));
task(good,1,'verify');wait(good,10);
task(good,1,'cordon');task(good,2,'isolate',4);wait(good,18);
task(good,2,'heat');wait(good,15);
for(const num of [2,3,4,1])act(good,'walk',{num});
act(good,'account');act(good,'radio',{...haul,message:'Crews, conditions and remaining work reported.'});
act(good,'review',{passed:true,verified:true,message:'Reassessed current hazards, working limits and people.'});
act(good,'closing',{status:'Stop',message:'Control and teams confirmed, site arrangements in place.'});
act(good,'close',{owner:'Occupier',handover:'Responsibility accepted for residual controls.',evidence:true,welfare:true,decon:true,kit:true,ready:'Ready',followupNote:'Officer to review access.'});
assert.deepEqual(H.gaps(good),[]);same(good);
let cases=0;
for(const origin of H.rooms.slice(0,4))for(const door of ['Open','Ajar','Shut'])for(const pane of ['Open','Closed'])for(const wind of ['N','S','E','W'])for(const fuel of ['Low','Typical','High']){
 let a=arrived({origin,door,pane,wind,fuel,age:'6 min',level:'Hard'});
 task(a,1,'attack',(cases%4)+1);wait(a,24);act(a,'withdraw');wait(a,180);
 for(const r of a.rooms){
  assert(r.fuel>=0&&r.heat>=0&&r.heat<=1.32&&r.burn>=0&&r.burn<=1&&r.smoke>=0&&r.smoke<=1);
 }
 if(cases%10===0)same(a);
 cases++;
}
console.log('Passed all house fire checks, including '+cases+' configuration combinations.');

})().catch(error=>{console.error(error);process.exitCode=1});
