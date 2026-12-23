import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {simulator} from '../dist/core/incident.mjs';
import {catalogue as kit} from '../dist/equipment/catalogue.mjs';
import {solve,delivery} from '../dist/physics/hydraulics.mjs';
import {distribute,evaporate} from '../dist/physics/suppression.mjs';
import {policy} from '../dist/workflows/FENZ/practice.mjs';
import {comparable} from '../dist/replay/records.mjs';
import {frame} from '../dist/graphics/walk.mjs';
import {seeded} from '../dist/scenarios/turnouts.mjs';
const home=simulator(),rural=simulator(true);
const near=(a,b,tol=.002)=>assert(Math.abs(a-b)<tol, [a,b].join(' vs '));
function run(H,cfg={},actions=[],rubric,mentor=true){
 const s=H.create(cfg,mentor,rubric);
 for(const a of [{kind:'mobile',checked:true},{kind:'arrive',park:'Near side'},...actions])H.act(s,a);
 return s;
}
const wait=ticks=>({kind:'wait',ticks});
const attack=(num,flow,extra={})=>({kind:'order',task:'attack',num,flow,crew:1,limit:1,report:1,...extra});
const plain=x=>JSON.parse(JSON.stringify(x));
function checkReplay(H,s){
 const log=plain({cfg:s.cfg,policy:s.policy,inputs:s.inputs,versions:s.versions});
 const result=H.replay(log.cfg,true,log.inputs,log.policy,log.versions);
 assert.deepEqual(result,s);
 assert.throws(()=>H.replay(log.cfg,true,log.inputs,log.policy,{...log.versions,controller:'future'}));
}
const physical=s=>({world:s.world,tank:s.tank,used:s.used,trail:s.trail,crew:s.crew});
const dir=new URL('../dist/physics/',import.meta.url);
for(const file of readdirSync(dir)){
 const solver=readFileSync(new URL(file,dir),'utf8');
 assert.doesNotMatch(solver,/\.\.\/|workflow|FENZ|document\.|Math\.random|Date\.now|\.office\b|\.mentor\b|\.level\b/);
}
const pump=kit.appliances['Pump 1'];
const leg={flow:360,nozzle:kit.branches['45 mm selectable'],rise:0,length:50};
const one=solve([leg],pump,650,900,1000,10);
const pair=solve([leg,leg],pump,650,900,1000,10);
near(delivery({...leg,length:0},500).lpm,360);
near(one.lines[0].kPa+one.lines[0].loss,one.manifold);
assert(one.total>pair.lines[0].lpm&&pair.total>one.total);
assert(delivery({...leg,rise:8},600).lpm<delivery(leg,600).lpm);
assert(delivery({...leg,length:100},600).lpm<delivery(leg,600).lpm);
assert.equal(delivery({...leg,rise:100},500).lpm,0);
let networks=0;
for(const rise of [-10,0,15])for(const source of kit.supplies)for(const tank of [0,3,1000])for(const pressure of kit.pressures)for(const count of [1,2,4]){
 const d=solve(Array.from({length:count},()=>({...leg,rise})),pump,pressure,source,tank,10);
 near(d.used,d.fromTank+d.fromSource);
 near(d.fromTank+d.tank,tank);
 near(d.lines.reduce((a,b)=>a+b.lpm,0),d.total);
 assert(d.total<=source+tank*6+.00001&&d.total<=pump.maxLpm);
 assert(d.tank>=0&&d.fromSource<=source/6+.00001);
 if(!source&&!tank)assert.equal(d.total,0);
 networks++;
}
for(const pattern of Object.values(kit.patterns)){
 const d=distribute(one.lines[0],leg.nozzle,pattern,7,.2,5);
 near(d.mist+d.runoff+d.fuel,one.total/60);
}
near(evaporate(1,0,20).mass,0);
near(evaporate(1,9999,20).mass,1);
const samples=leg.nozzle.settings.map(flow=>run(home,{},[attack(3,flow),wait(3)]));
for(let i=1;i<samples.length;i++){
 const a=samples[i-1],b=samples[i];
 assert(b.used>a.used&&b.rooms[2].hrr<a.rooms[2].hrr);
}
for(const s of samples){
 const w=s.world;
 near(w.waterIn,w.runoff+w.vapour+s.rooms.reduce((sum,r)=>sum+r.wet,0));
 near(w.waterIn+s.waste,s.used);
}
assert(run(home,{},[attack(3,360,{pattern:'Wide fog'}),wait(3)]).rooms[2].hrr>samples[2].rooms[2].hrr);
const reel=run(home,{},[attack(3,90,{branch:'25 mm reel'}),wait(6)]);
assert(reel.draw<samples[0].draw);
const cottage=run(home,{site:'Cottage'});
assert.notDeepEqual(cottage.rooms,run(home).rooms);
for(const H of [home,rural]){
 const wild=H===rural;
 const actions=[{kind:'plan',message:'Test',laces:true},attack(3,230),wait(27),{kind:'pressure',value:450},wait(8),{kind:'close',owner:'A',handover:'B'}];
 const s=run(H,{},actions);
 checkReplay(H,s);
 const alternate=policy(wild,true);
 alternate.reminders[0].after=10;
 alternate.reminders[0].prompt='Changed reminder';
 const updated=run(H,{},actions,alternate),muted=run(H,{},actions,undefined,false);
 assert.deepEqual(physical(s),physical(updated));
 assert.deepEqual(physical(s),physical(muted));
 assert(muted.feedback.every(x=>!x.shown));
 assert(updated.feedback.some(x=>x.text==='Changed reminder'));
 assert(H.gaps(s,alternate).some(g=>g[5]==='followup'));
 assert.equal(H.gaps(s,alternate).length,H.gaps(s).length+1);
 assert(!H.gaps(s).some(g=>g[5]==='followup'));
 assert(comparable({...s,id:1},{...updated,id:2}));
 assert(!comparable({...s,id:1},{...updated,id:2,cfg:{...s.cfg,seed:9000}}));
 assert.deepEqual(physical(run(H,{level:'Easy'})),physical(run(H,{level:'Hard'})));
 assert.notEqual(run(H,{level:'Easy'},[wait(30)]).wind,run(H,{level:'Medium'},[wait(30)]).wind);
 const w=run(H);
 H.act(w,{kind:'move3',dx:0,dz:-12,yaw:0});
 assert(w.camera.z>w.site.depth/2,'officer stays outside');
 H.act(w,{kind:'move3',dx:-w.site.width/2-6,dz:0,yaw:-1.5});
 H.act(w,{kind:'move3',dx:0,dz:-w.camera.z,yaw:1.5});
 assert.equal(w.place,2);assert(w.t>24);assert.equal(w.views[2],null);checkReplay(H,w);
 // Supply a no-op canvas, deep-freeze the model, exercise all view angles.
 const freeze=o=>{if(!o||typeof o!=='object'||Object.isFrozen(o))return;Object.freeze(o);Object.values(o).forEach(freeze)};
 const copy=structuredClone(w);freeze(copy);
 const noop=()=>{},art={flames:noop,plume:noop,haze:noop};
 const g=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop});
 for(let i=0;i<12;i++)frame({getContext:()=>g,width:836,height:470},copy,copy.views[1],{...copy.camera,yaw:i*.54},2,art);
 assert.deepEqual(copy,w);
}
const field=(cfg,flow)=>run(rural,{...cfg,origin:'Roadside'},[flow?attack(1,flow):wait(1),wait(42)]);
assert(field({},470).world.burnt<field({},110).world.burnt);
assert(field({},110).world.burnt<field({}).world.burnt);
assert(field({moisture:'Dry'}).world.burnt>field({moisture:'Damp'}).world.burnt);
assert.notEqual(field({wind:'N'}).world.burnt,field({wind:'S'}).world.burnt);
assert.notEqual(field({site:'Flat paddock'}).world.burnt,field({site:'Hillside'}).world.burnt);
let cases=0;
for(const H of [home,rural])for(let seed=0;seed<40;seed++){
 const cfg={...H.randomise(H.defaults,[],seeded(seed*1511)),seed};
 const s=run(H,cfg,[attack(1+seed%4,470),wait(62)]);
 near(s.tank+s.used-s.external,kit.appliances[s.cfg.appliance].tankL);
 for(const c of s.world.cells||s.rooms)assert(c.fuel>=0&&Number.isFinite(c.fuel));
 if(s.wild)assert(s.world.cells.every(c=>!c.track||!c.burning));
 else for(const r of s.rooms)assert(r.oxygen>=0&&r.oxygen<=.209&&r.lower>=0&&r.upper>=0&&r.layer>=0&&r.layer<=s.site.ceiling);
 assert(!s.trail.some(p=>!Number.isFinite(p.hrr)||!Number.isFinite(p.used)));
 checkReplay(H,s);cases++;
}
console.log('Passed v3 module, suppression, workflow, walk, render and replay checks, '+networks+' hydraulic networks and '+cases+' seeded runs.');
const {presets}=await import('../dist/scenarios/presets.mjs');
for(const H of [home,rural])for(const preset of Object.values(presets(H===rural))){
 for(const [name,value] of Object.entries(preset))assert(H.fields[name].includes(value));
 for(const site of Object.keys(H.scene.maps)){
  const example=run(H,{...preset,site},[wait(18),{kind:'close'}]);
  assert.equal(example.site,H.scene.maps[site]);checkReplay(H,example);
 }
}
assert.equal(home.parse('First crew, sector 3, attack, jet 230 litres per minute').flow,230);
console.log('Seven scenarios work on both compatible maps.');
