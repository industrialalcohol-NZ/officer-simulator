import assert from 'node:assert/strict';
import {simulator} from '../dist/core/incident.mjs';
import {coverage,checks} from '../dist/workflows/FENZ/evaluate.mjs';
import {policy} from '../dist/workflows/FENZ/practice.mjs';
import {pending,summary,fields} from '../dist/workflows/FENZ/reporting.mjs';
import {total} from '../dist/workflows/FENZ/resources.mjs';
import {operations} from '../dist/interface/operations.mjs';
import {presets} from '../dist/scenarios/presets.mjs';
import {readFileSync} from 'node:fs';

const first={vehicle:'Pump',ppe:'Structural',gear:'Camera',skills:'Driver, BA pair',access:'Tui Rd'};
const route={call:'771 K1, address confirmed',plans:'Hydrant check',brief:'Check access and prepare delivery'};
const full={type:'SITREP',rank:'Station Officer',surname:'Taylor',height:'One storey',area:'12 by 8 metres',
 use:'House',location:'Front room',equipment:'One line',mode:'Defensive'};
const update={type:'SITREP',format:'Update',rank:full.rank,surname:'Taylor',message:'Change confirmed',confirmChanges:true};
const controller=(cfg={},wild=false,mentor=true,practice)=>{
 const H=simulator(wild),s=H.create({level:'Easy',...cfg},mentor,practice);
 const doIt=(kind,args={})=>H.act(s,{kind,...args});
 const replay=()=>{
  const r=JSON.parse(JSON.stringify({cfg:s.cfg,inputs:s.inputs,policy:s.policy,versions:s.versions}));
  assert.deepEqual(H.replay(r.cfg,mentor,r.inputs,r.policy,r.versions),s);
 };
 return {H,s,doIt,replay,arrive(){doIt('mobile',first);doIt('arrive',route)},wait(ticks){if(ticks)doIt('wait',{ticks})}};
};
function started(...args){const r=controller(...args);r.arrive();return r}
{
 const {s,doIt,wait,replay}=started({people:'All outside',start:'23:55'});
 assert.equal(s.dispatch.split('\n').length,5);
 assert.equal(s.activeAt,24);assert.equal(s.park,'');assert(s.views[0]);
 assert.equal(s.comms.due,54);assert(!checks(s).people);assert(s.office.routeBrief);
 doIt('position',{park:'Near side',reason:'Access'});
 doIt('radio',{type:'Arrival',message:'K77'});
 assert(!s.office.arrival);assert.equal(s.comms.due,54);
 doIt('radio',{type:'Arrival',message:'K88'});assert(s.office.arrival);
 doIt('location',{address:'12 Test Lane',sfp:'Gate 4'});
 assert.equal(s.comms.address,'12 Test Lane');assert(s.dispatch.includes(s.site.address));
 doIt('location',{sfp:'Gate 3'});assert.equal(s.comms.address,'12 Test Lane');
 wait(54-s.t);assert.equal(s.comms.late.length,0);
 doIt('radio',full);assert(s.comms.sent[0].text.startsWith('Station Officer Taylor.'));
 assert(!s.comms.sent[0].late);assert.equal(s.comms.due,234);
 wait(234-s.t);
 assert.equal(s.comms.late.length,0);
 doIt('radio',update);assert.equal(s.comms.due,414);
 wait(414-s.t+3);assert.equal(s.comms.late.length,1);
 assert.equal(s.log.filter(e=>/officer in charge, send/i.test(e.msg)).length,1);
 doIt('radio',update);assert.equal(s.comms.sent[2].late,true);
 assert.equal(s.comms.due,597);assert(!checks(s).timing);
 assert(s.feedback.filter(e=>e.key==='FireCom clock').length>=3);replay();
}
{
 const {s,H,wait,doIt,replay}=started({},false,false);
 wait(33);
 assert(s.feedback.every(f=>!f.shown));
 assert.equal(s.comms.late.length,1);
 assert(s.log.some(e=>e.from==='FireCom'&&e.msg.includes('situation report')));
 doIt('radio',{type:'SITREP',message:' '});assert.equal(s.comms.sent.length,0);
 doIt('radio',{type:'SITREP',message:'Smoke showing'});assert(!s.office.sit);
 assert(s.comms.sent[0].missing.includes('OIC rank and surname'));
 doIt('radio',{...full,life:'Everyone accounted for'});assert(!s.office.sit);
 assert(s.comms.sent[1].conflict);
 doIt('radio',full);assert(s.office.sit);
 doIt('priority',{message:'Persons reported'});assert.equal(s.comms.sent.length,3);
 doIt('close',{owner:'Occupier',handover:'Agreed'});
 assert(summary(s,H.clock).some(w=>w.includes('Late')));assert(!checks(s).closing);assert(checks(s).owner);
 assert(s.feedback.every(f=>!f.shown));replay();
}
{
 const {s,doIt,wait,H,replay}=started({radio:'MIPS'});
 wait(120);assert.equal(s.comms.due,null);assert(checks(s).sit);assert.equal(s.comms.late.length,0);
 doIt('radio',full);assert.equal(s.comms.sent.length,0);
 doIt('solicit');assert(!checks(s).sit);
 doIt('radio',full);assert(checks(s).sit);assert.equal(s.comms.sent.length,1);
 assert.equal(s.comms.due,null);assert(summary(s,H.clock).join().includes('MIPS'));
 doIt('resources',{tankers:2});assert.equal(total(s,'tankers'),2);replay();
}
{
 const {s,doIt,wait,replay}=started({radio:'Rural Level One',level:'Medium'},true);
 assert.deepEqual(fields(true).map(f=>f[0]),['area','fuel','location','equipment','mode']);
 doIt('radio',{...full,fuel:'Grass and scrub on a steep slope'});
 assert(!s.comms.sent[0].text.includes('House'));assert.equal(s.comms.due,384);
 doIt('plan',{laces:true,mode:'Defensive',message:'Protect people'});assert(s.office.laces);
 wait(28);assert(!s.office.laces);assert(pending(s).some(e=>e.what==='shift'));
 doIt('review',{message:'Reposition'});assert(!s.office.review);assert(s.alerts.length);
 doIt('review',{message:'Change route',passed:true,verified:true,laces:true});assert(s.office.laces);
 assert.equal(s.alerts.length,0);doIt('radio',update);assert.equal(pending(s).length,0);
 doIt('plan',{mode:'Offensive',message:'Review'});assert(pending(s).some(x=>x.what==='mode'));
 replay();
}
{
 const {s,doIt,wait,replay}=controller({support:'1 min',approach:'Main road closed',access:'Left gate locked'});
 doIt('resources',{pumps:4,tankers:2,ladders:1,Power:true,PowerReason:'Isolation'});
 assert.equal(total(s,'pumps'),4);assert.equal(total(s,'Power'),1);assert.equal(s.ops.alarm,1);
 doIt('mobile',first);doIt('resources',{alarm:'2',pumps:4,tankers:2,recognition:'Working fire',Police:true});
 assert.equal(total(s,'Police'),0);assert.equal(total(s,'pumps'),4);
 assert.equal(s.ops.alarm,2);assert.equal(s.ops.working,12);assert.equal(total(s,'tankers'),2);
 doIt('arrive',route);assert.equal(s.activeAt,30);
 assert(!s.office.power);
 doIt('walk',{num:2});assert.equal(coverage(s,1),'Restricted');
 doIt('alternative',{num:2,source:'Observer',message:'Checked safely from adjacent property'});
 assert.equal(coverage(s,1),'Checked');
 wait(3);assert(s.log.some(x=>x.msg==='757 is K2.'));
 doIt('support',{eco:'Pending',assignment:'extend',sector:'OIC Fire Attack',accepted:true,sectorNo:1});
 assert.equal(s.ops.eco,'Pending');assert(!s.office.ba);
 doIt('support',{eco:'Confirmed'});assert.equal(s.ops.eco,'Confirmed');
 wait(5);assert.equal(s.crew[2].job.task,'control');assert(!s.office.ba);
 wait(9);assert.equal(s.crew[2].job.task,'standby');assert(s.office.ba);
 assert.equal(coverage(s,0),'Stale');
 assert(s.crew[3].here);assert(s.water>0);assert(!s.office.power);
 wait(22);assert(!s.office.power);doIt('order',{crew:1,num:1,task:'isolate',limit:1,report:1});
 wait(16);assert(s.office.power);replay();
}
{
 const {s,doIt,wait,replay}=started({site:'Bungalow · Sector 2 exposure',support:'1 min'});
 doIt('radio',full);wait(6);doIt('support',{assignment:'protect',sector:'OIC Sector 2',accepted:true});
 wait(2);assert.equal(s.crew[2].job.num,2);assert(s.draw>0);assert(pending(s).some(x=>x.what==='equipment'));
 doIt('support',{assignment:'extend'});assert.equal(s.crew[2].job.task,'protect');
 doIt('relief',{name:'Station Officer Brown',accepted:true,message:'Brief'});
 assert.equal(s.ops.roles.ic,undefined);
 doIt('relief',{name:'Station Officer Brown',accepted:true,announced:true,message:'Brief'});
 assert.equal(s.ops.roles.ic,'Station Officer Brown');assert.equal(s.phase,'scene');replay();
}
{
 const {s,doIt,wait,replay}=started(presets(false)['Fire with a search team available']);
 doIt('cabBrief',{donned:true,started:true,brief:'Water and search preparation',limits:'Hold',regroup:'Outside'});
 doIt('order',{task:'control',crew:4,num:1,limit:1,report:1});wait(10);
 const search={task:'search',crew:1,num:3,limit:3,report:1};
 doIt('order',search);assert.equal(s.crew[1].job,null);
 doIt('order',{...search,entry:true});wait(30);
 assert(s.mayday);assert(s.incident);assert.equal(s.comms.hold,s.t);
 const emergency=step=>doIt('emergency',{step,message:'Exercise role and location'});
 emergency('ack');assert(s.incident.ack);assert.equal(s.mayday.actions.notify,undefined);
 doIt('radio',full);assert.equal(s.comms.sent.length,0);
 emergency('end');assert(s.mayday);
 for(const step of ['lead','notify','restrict','safety','wider'])emergency(step);
 doIt('order',{task:'rescue',num:3,crew:4,limit:1,report:1});
 doIt('review',{message:'Check plan',passed:true,verified:true});wait(18);
 assert(!s.incident&&s.mayday.recovered);assert(!s.office.accounted);
 doIt('account');assert(s.mayday);emergency('outcome');emergency('end');
 assert(!s.mayday);assert(checks(s).emergency);assert.equal(s.comms.late.length,0);
 assert.equal(s.comms.hold,null);assert(s.comms.due>s.t);replay();
}
{
 const p=policy(false);p.reporting.first=120;p.reporting.repeat=600;
 const {s,doIt}=started({},false,true,p);
 assert.equal(s.comms.due,36);doIt('radio',full);assert.equal(s.comms.due,84);
 assert(!Object.keys(p.reporting.changes).some(x=>/injur/i.test(x)));
 const nothing=()=>'';
 const select=(key,label,options,choice)=>{
  if(key==='alarm')assert.equal(choice,'','Opening the form must not select an alarm');
  return '';
 };
 operations({H:simulator(),esc:String,b:nothing,grid:nothing,cap:nothing,hint:nothing,panel:nothing,
  memo:nothing,tick:nothing,submit:nothing,voice:nothing,choices:nothing,select}).show(s,'resource');
}
{
 const {calls,question,initRun}=Function(['incidents','engine'].map(x=>readFileSync('dist/'+x+'.js','utf8')).join('\n')+
  '\nreturn {calls,question,initRun}')();
 for(const [c,call] of calls.entries()){
  const a=initRun(c,'guided');
  assert.equal(question(a).info.split('\n').length,5);
  const msg=question(a,6);assert.match(msg.sample,/^Station Officer Taylor/);
  if(call.id==='crash')assert.match(msg.sample,/status two, trapped.*status four, self-extricated/);
  if(call.id==='medical')assert.match(msg.sample,/62 years, female, status two, collapse.*ambulance/i);
 }
}
console.log('Passed turnout, FireCom deadlines, changes, MIPS, rural, command, 757, Mayday, debrief and replay checks.');
