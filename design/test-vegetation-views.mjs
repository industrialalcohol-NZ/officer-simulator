import assert from 'node:assert/strict';
import {simulator} from '../dist/core/incident.mjs';
import {walkView} from '../dist/core/observations.mjs';
import {spawn} from '../dist/core/walk.mjs';
import {frame} from '../dist/graphics/walk.mjs';
import {deliver} from '../dist/core/delivery.mjs';

const rural=simulator(true);
function arrive(site,seed,ticks=0){
 const s=rural.create({site,seed,level:'Easy',wind:'W',speed:'Breeze',cover:'Grass',moisture:'Moderate',age:'3 min'});
 rural.act(s,{kind:'mobile',checked:true});
 rural.act(s,{kind:'arrive',park:'Near side'});
 if(ticks)rural.act(s,{kind:'wait',ticks});
 return s;
}
// Probe the actual effects emitted by the renderer, independently of report text.
function effects(s,obs,camera=spawn(s,obs.num)){
 const noop=()=>{};
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop});
 const calls={plume:[],flames:[]};
 const art={haze:noop,plume:(_g,_t,x)=>calls.plume.push(x),flames:(_g,x,_y,w)=>calls.flames.push(x+w/2)};
 frame({width:836,height:470,getContext:()=>ctx},s,obs,camera,2,art);
 return calls;
}
function clear(s){
 for(const c of s.world.cells)Object.assign(c,{burning:false,smoke:0,hot:0,fuel:c.initial});
}
for(const [site,seed,ticks] of [['Hillside',847291,0],['Flat paddock',2,12]]){
 const s=arrive(site,seed,ticks);
 const front=s.views[0],right=rural.observation(s,4);
 assert(!s.world.cells.some(c=>c.sector===1&&c.burning));
 assert(right.plot.some(v=>v[2]));
 assert(front.plot.some(v=>v[2]),site+' hides a clear line of sight from S1 to S4');
 assert.match(front.info,/flame/);
 assert.match(front.info,/smoke/);
 assert(effects(s,front).flames.length&&effects(s,front).plume.length);
 assert.equal(rural.areaCount(s),1);
 assert.equal(s.views[3],null);
 const report=structuredClone(s);
 rural.act(report,{kind:'order',crew:1,num:2,task:'observe',limit:0,report:1});
 rural.act(report,{kind:'wait',ticks:2});
 assert(report.reports[1]?.info);
 assert.equal(report.views[1],null,'a radio report must not create a live picture');
 assert(report.log.some(e=>e.msg.startsWith('View from Sector 2.')));
 const before=structuredClone(front);
 rural.act(s,{kind:'walk',num:4});
 rural.act(s,{kind:'wait',ticks:10});
 assert.deepEqual(s.views[0],before,'a past view must stay at its observation time');
 assert.deepEqual(effects(s,s.views[0]),effects(s,before));
 assert.equal(rural.areaCount(s),2);

 clear(s);
 const target=s.world.cells[9*s.site.grid+14];
 assert.equal(target.sector,4);
 Object.assign(target,{burning:true,smoke:.92,hot:1});
 const views=[1,2,3,4].map(n=>rural.observation(s,n));
 for(const view of views){
  const drawn=effects(s,view);
  assert(drawn.flames.length&&drawn.plume.length,'missing effects from S'+view.num);
  assert.match(view.info,/flame/);
 }
 assert(effects(s,views[0]).flames[0]>418);
 assert(effects(s,views[2]).flames[0]<418);
 s.camera=spawn(s,4);
 s.camera.yaw+=Math.PI;
 const away=walkView(s);
 assert.equal(effects(s,away,s.camera).flames.length,0);
 assert.doesNotMatch(away.info,/flame|smoke/);
 s.camera=spawn(s,1);
 s.place=1;
 const here=walkView(s);
 assert(effects(s,here,s.camera).flames.length);
 // Seeing a fire does not transfer the target to the observing crew's sector.
 const line={branch:'45 mm selectable',flow:360,length:50,pattern:'Jet'};
 s.crew[1].job={task:'attack',start:s.t,num:1,line};
 assert.equal(deliver(s,()=>{}).length,0);
 s.crew[1].job.num=4;
 assert.equal(deliver(s,()=>{})[0].target,s.world.cells.indexOf(target));
 clear(s);
 const track=s.world.cells[12*s.site.grid+s.site.track];
 assert(track.track);
 track.smoke=.11;
 const smokeOnly=rural.observation(s,1);
 assert.match(smokeOnly.info,/Light smoke/);
 assert(effects(s,smokeOnly).plume.length,'smoke can drift over a track');
 assert.equal(effects(s,smokeOnly).flames.length,0);
 clear(s);
 for(const c of s.world.cells)if(c.z>=11)c.smoke=.65;
 target.burning=true;
 assert(effects(s,rural.observation(s,1)).flames.length,'nearby smoke must not discard distant flames');
}
console.log('Passed two cross-sector reproductions, fixed and walking views, smoke drift, stale evidence and crew targeting.');
