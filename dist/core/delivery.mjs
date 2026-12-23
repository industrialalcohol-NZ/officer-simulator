import {catalogue as kit} from '../equipment/catalogue.mjs';
import {solve} from '../physics/hydraulics.mjs';
import {distribute} from '../physics/suppression.mjs';
import {weather} from '../scenarios/turnouts.mjs';
import {restricted} from '../maps/sites.mjs';

function selectTarget(s,j,assigned){
 if(s.wild){
  let best=-Infinity,target=null;
  s.world.cells.forEach((c,i)=>{
   if(c.sector!==j.num||(!c.burning&&c.hot<.04))return;
   const score=Number(c.burning)*10+c.hot+c.fuel*.001-(assigned.has(i)?12:0);
   if(score>best){target=i;best=score}
  });
  return target;
 }
 if(j.task==='protect')return 'exposure';
 const options=[...s.site.elevations[j.num-1],s.site.hall];
 const score=i=>s.rooms[i].burn*2+s.rooms[i].heat-(i===s.site.hall?.55:0);
 const idx=options.sort((a,b)=>score(b)-score(a))[0];
 return s.rooms[idx].age||s.rooms[idx].heat>.05?idx:null;
}
export function deliver(s,note){
 const teams=s.crew.filter(c=>['attack','protect'].includes(c.job?.task)&&c.job.start<=s.t);
 const legs=teams.map(({job:j})=>({
  ...j.line,nozzle:kit.branches[j.line.branch],rise:s.site.slope*(s.site.depth/2-s.site.spots[j.num-1][1])
 }));
 const water=solve(legs,kit.appliances[s.cfg.appliance],s.pressure,kit.supplies[s.water],s.tank,10);
 const reserve=kit.appliances[s.cfg.appliance].tankL*.25;
 if(s.tank>reserve&&water.tank<=reserve)note(s,'Driver','Tank below a quarter. Check sustained supply.',true);
 s.tank=water.tank;s.draw=water.total;s.used+=water.used;s.external+=water.fromSource;
 const aimed=new Set(),streams=[];
 teams.forEach((c,i)=>{
  const j=c.job,line=water.lines[i],leg=legs[i];
  j.actual=Math.round(line.lpm);j.nozzleKpa=Math.round(line.kPa);
  if(line.lpm<.01){
   if(!j.dry){note(s,c.name,'Line has lost supply. Holding clear. Water needed.',true);j.dry=true}
   return;
  }
  if(j.dry){j.dry=false;note(s,c.name,'Water restored. Resuming assignment.')}
  const target=selectTarget(s,j,aimed);
  if(target===null){
   s.waste+=line.lpm/6;
   if(!j.clear){j.clear=true;note(s,c.name,'No visible work left in Sector '+j.num+'. Line still flowing. Reassess or relieve the team.')}
   return;
  }
  j.clear=false;aimed.add(target);
  let distance=7, obstruction=0;
  if(s.wild){
   const cell=s.world.cells[target],n=s.site.grid;
   distance=5+Math.min(cell.x,cell.z,n-1-cell.x,n-1-cell.z)*s.site.cell;
  }else if(target!=='exposure'){
   const r=s.rooms[target];
   obstruction=r.vent?0:target===s.site.hall?.59:.42;
  }
  if(restricted(s.cfg,j.num))distance+=7;
  const spray=distribute(line,leg.nozzle,kit.patterns[leg.pattern],distance,obstruction,weather(s).ms);
  s.waste+=spray.runoff*10;
  streams.push({...spray,target});
 });
 if(!s.water&&!s.tank){
  s.draw=0;
  for(const c of teams)if(!c.job.dry){c.job.dry=true;c.job.actual=0;c.job.nozzleKpa=0;note(s,c.name,"Tank empty. Water supply lost.",true)}
 }
 return streams;
}
