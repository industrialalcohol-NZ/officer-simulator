// Run from the source root with node design/test.cjs
const fs=require('node:fs');
const assert=require('node:assert/strict');
const read=name=>fs.readFileSync('dist/'+name+'.js','utf8');
const {calls,phases,question,commit,initRun,traffic,dynamicChecks,audioKey,textForSound}=Function(read('incidents')+'\n'+read('engine')+'\nreturn {calls,phases,question,commit,initRun,traffic,dynamicChecks,audioKey,textForSound}')();
const clips=new Set(),steps=new Set();
let runs=0,drills=0,checks=0;
function clip(c,kind,a,j){
 const file=audioKey(c,kind,a,j);
 assert(textForSound(c,kind,a,j).length>=8);
 if(clips.has(file))return;
 const path='dist/sound/'+file+'.mp3';
 assert(fs.statSync(path).size>4000,path);
 clips.add(file);
}
function test(a,branch,errors){
 const c=a.c,i=a.i,q=question(a),d=a.draft;
 assert(q.time&&q.title&&q.info&&q.q&&q.ref);
 assert(!JSON.stringify(q).includes('undefined'));
 assert(!q.extra?.includes('undefined'));
 assert.equal(commit(a),false);
 clip(c,'event',a);
 if(q.sample)clip(c,'sample',a);
 if(q.views){
   assert.equal(q.views.length,4);
   d.views=errors?[0,2]:[0,1,2,3];
   q.views.forEach((v,j)=>clip(c,'view',a,j));
 }
 if(q.kind==='talk'){assert(q.checks.length>=3);d.comparing=true}
 if(q.kind==='talk'||i===7)d.checked=(i===7?dynamicChecks[c]:q.checks).map((_,i)=>i).slice(errors?1:0);
 if(q.options){
   assert.equal(q.options.length,d.order.length);
   assert.equal(q.options.length,new Set(d.order).size);
   assert.equal(q.options.filter(x=>x.ok).length,i===1?2:1);
   for(let j=0;j<q.options.length;j++){
     const opt=q.options[j];
     assert(opt.label&&opt.reason);
     if(!opt.ok){
       let backup=structuredClone(a);
       backup.draft.attempts.push(j);
       assert(!commit(backup));checks++;
       if(errors)d.attempts.push(j);
     }
   }
   d.attempts.push(i===1?branch:q.options.findIndex(x=>x.ok));
   if(i===3){
     assert.equal(commit(a),false);
     d.traffic=[traffic[c][1]==='P'?'R':'P'];
     assert.equal(commit(a),false);
     if(!errors)d.traffic=[];
     d.traffic.push(traffic[c][1]);
   }
 }
 assert(commit(a));steps.add(c+'/'+i);
 const last=a.records.at(-1);
 assert.equal(last.needs,errors&&i!==1);
 if(i===1)assert.equal(a.path,branch);
 if(i===4)assert.equal(last.unread.length,errors?2:0);
 if(i===7)assert.equal(last.gaps.length,errors?1:0);
}
for(let c=0;c<calls.length;c++){
 clip(c,'turnout',null);
 for(let mode of ['recall','guided'])for(let branch of [0,1])for(let variant of [0,1])for(let errors of [true,false]){
  let a=initRun(c,mode,variant);
  for(let i=0;i<phases.length;i++){
   assert.equal(a.i,i);
   test(a,branch,errors);
   a=JSON.parse(JSON.stringify(a));
  }
  assert(a.ended&&a.records.length===11);
  runs++;
  for(let i=0;i<11;i++){
    const drill=initRun(c,mode,variant,i,branch,true);
    test(drill,branch,errors);assert(drill.ended&&drill.records.length===1);
    drills++;
  }
 }
 assert.notDeepEqual(question(initRun(c,'guided',0,5,0)).options,question(initRun(c,'guided',0,5,1)).options);
 assert.notEqual(question(initRun(c,'guided',0,7,1)).info,question(initRun(c,'guided',1,7,1)).info);
}
console.log({runs,drills,blockedChoices:checks,stages:steps.size,narrations:clips.size});

