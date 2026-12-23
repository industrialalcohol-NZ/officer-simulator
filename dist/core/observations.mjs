import {sectors,restricted} from '../maps/sites.mjs';
const round=n=>Math.round(n*100)/100;
function vegetationView(s,num){
 const cells=s.world.cells.filter(c=>c.sector===num);
 const count=cells.filter(c=>c.burning).length,smoke=Math.max(...cells.map(c=>c.smoke));
 const blocked=restricted(s.cfg,num);
 const info=(count?(count>9?'A continuous flame front is visible.':'Patches of flame showing.'):'No visible burning.')+
   (smoke>.52?' Dense smoke.':smoke>.08?' Light smoke.':'')+
   (s.world.escaped?' Fire has reached the boundary.': '')+(blocked?' Access restricted.':'');
 return {t:s.t,num,wind:s.wind,level:0,blocked,info,
  plot:cells.map(c=>[c.x,c.z,c.burning?1:0,round(c.smoke),c.fuel<c.initial]),sky:smoke};
}
export function observation(s,num){
 if(s.wild)return vegetationView(s,num);
 const rr=s.site.elevations[num-1].map(i=>s.rooms[i]);
 const win=rr.map(r=>({f:round(r.burn),m:round(r.smoke),v:r.vent,d:r.char>13}));
 const level=s.failed?2:s.damage>.61?1:0;
 const blocked=restricted(s.cfg,num);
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
// The live walker may see a second wall around a corner. Do not mark a full
// sector check until the officer actually reaches that sector.
export function walkView(s){
 const obs=s.views[s.place-1];
 if(s.wild)return obs;
 const {x,z}=s.camera;
 const edges={};
 for(const [i,d] of [z-s.site.depth/2,-x-s.site.width/2,-z-s.site.depth/2,x-s.site.width/2].entries()){
  if(d>0&&i+1!==s.place)edges[i]=observation(s,i+1).win;
 }
 return {...obs,edges};
}
export function latest(s,i){const v=s.views[i-1],r=s.reports[i-1];return !r||v?.t>=r.t?v:r}
export function areaCount(s){return sectors.filter((_,i)=>latest(s,i+1)).length}
