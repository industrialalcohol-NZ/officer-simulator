import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {simulator} from '../dist/core/incident.mjs';

const read=name=>readFileSync('dist/'+name,'utf8');
const {view,calls,atTime}=Function(['icons.js','locations.js','incidents.js','engine.js'].map(read).join('\n')+
 '\nreturn {view:ResponseView,calls,atTime}')();
const paths=new Set();let tested=0;
function verifyImage(html,asset){
 const src=html.match(/<img src="([^"]+)"|<img class="[^"]+" src="([^"]+)"/);
 const path=src?.[1]||src?.[2];
 assert.equal(path,'art/'+asset+'.webp');
 if(!paths.has(path)){
  const buf=readFileSync('dist/'+path);
  assert.equal(buf.toString('ascii',8,12),'WEBP');
  paths.add(path);
 }
}
for(const html of ['index.html','house.html','v2.html']){
 const doc=read(html).replace(/\?v=[\w.-]+"/g,'"');
 assert(doc.includes('href="locations.css"'));
 assert(doc.includes('src="locations.js"'));
 assert(doc.indexOf('src="icons.js"')<doc.indexOf('src="locations.js"'));
}
for(const wild of [false,true]){
 const model=simulator(wild);
 for(const site of Object.keys(model.scene.maps)){
  for(const [start,light] of [['02:14','night'],['05:59','day'],['17:45','day'],['19:59','night'],['23:59','night']]){
   for(const [sky,glass] of Object.entries({Fine:'fine',Overcast:'cloud',Rain:'rain',Mist:'mist'})){
    tested++;
    const s=model.create({site,start,sky});
    const show=state=>view.dispatch(state.phase,model.clock(state),state.wild,state.cfg.sky,
      state.site.address,state.log.at(-1).msg,'Listen','');
    const turnout=show(s);
    verifyImage(turnout,'appliance-bay');
    assert.doesNotMatch(turnout,/<img [^>]*src="art\/cab-|id="plate"/);
    assert.match(turnout,/rel="preload" as="image"/);
    assert.match(turnout,/Scene map/);
    assert.match(view.header(s.phase,'',model.clock(s),''),/On station/);
    assert.equal(model.areaCount(s),0);
    model.act(s,{kind:'mobile',checked:true});
    const route=show(s);
    verifyImage(route,'cab-'+(wild?'rural':'town')+'-'+light);
    assert(route.includes('cab-view '+light+' '+glass));
    assert.match(view.header(s.phase,'',model.clock(s),''),/K1 · En route/);
    assert.equal(model.areaCount(s),0);
    // Pre-update recordings use the same phase and clock when resumed.
    const resumed=model.replay(s.cfg,s.mentor,s.inputs,s.policy,{...s.versions,app:'3.7.1',graphics:'1.1'});
    assert.equal(show(resumed),route);
    model.act(s,{kind:'arrive',park:'Far side'});
    assert.match(view.header(s.phase,'',model.clock(s),''),/On scene/);
    assert.equal(s.park,'Far side');
    assert.equal(model.areaCount(s),1);
    assert.equal(s.views[0].num,1);
   }
  }
 }
}
for(const [c,call] of calls.entries()){
 const render=i=>view.drill(i,call.id,atTime({c},i));
 verifyImage(render(0),'appliance-bay');
 for(const i of [1,2]){
  const html=render(i);
  assert.match(html,/K1 · En route/);
  assert.match(html,/art\/cab-(rural|town)-(day|night)\.webp/);
 }
 verifyImage(view.drill(2,call.id,atTime({c},2),true),call.id);
 for(let i=3;i<8;i++)verifyImage(render(i),call.id);
 for(let i=8;i<=10;i++)assert.equal(render(i),'');
}
assert.equal(paths.size,10);
console.log('Passed station, cab, arrival and resume checks for '+tested+' combinations and all five drills.');
