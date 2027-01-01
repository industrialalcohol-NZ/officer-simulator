// Reduced-order compartment model. Two well-mixed thermal layers per room.
// One-second explicit substeps. Heat rates in kW, mass in kg, time in s.
// Coefficients are illustrative. This is not a CFAST implementation.
import {aggregate,clamp,evaporate} from './suppression.mjs';
export const revision='1.0';
export const energyPerKg=17500;
export function initialise(site,origin,parameters,weather){
 const {load,aperture,window}=parameters;
 const rooms=site.areas.map((area,i)=>{
  const volume=area*site.ceiling;
  return {name:site.rooms[i],volume,area,upper:weather.ambient,lower:weather.ambient,
   layer:site.ceiling*.85,oxygen:.209,soot:0,steam:0,wet:0,
   fuel:area*load*(i===site.hall?.42:1),heat:0,smoke:0,loss:0,
   burn:0,hrr:0,char:0,hot:0,dose:0,age:i===origin?26:0,
   aperture:i===origin?aperture:site.doors[i]??1,vent:i===origin&&window};
 });
 return {rooms,load,damage:0,failed:false,exposure:0,neighbour:false,vapour:0,runoff:0,waterIn:0};
}
export function evolve(w,site,weather,streams,seconds){
 const events=[],{ambient,wind,ms}=weather;
 const from=[2,3,0,1][['N','E','S','W'].indexOf(wind)];
 const facing=site.elevations[from];
 const byRoom=w.rooms.map((_,i)=>aggregate(streams.filter(j=>j.target===i)));
 const cover=aggregate(streams.filter(j=>j.target==='exposure'));
 const report=(at,msg)=>events.push({at,msg});
 for(let at=1;at<=seconds;at++){
  const old=w.rooms.map(r=>({...r}));
  const exchange=old.map(()=>({power:0,smoke:0,oxygen:0,flux:0}));
  for(const [a,b,type] of site.links){
   const A=old[a], B=old[b], doorway=type==='door';
   const aperture=doorway?A.aperture:0;
   const mass=aperture*(.28+1.45*Math.sqrt(Math.abs(A.upper-B.upper)/500)+
    (A.vent&&facing.includes(a)?.16*ms:0));
   const conductance=doorway?.018:Math.max(A.char,B.char)>12?.165:.016;
   const power=(mass+conductance)*(A.upper-B.upper);
   const smoke=mass*(A.soot/A.volume-B.soot/B.volume);
   const oxygen=mass*(A.oxygen-B.oxygen);
   for(const [i,sign] of [[a,-1],[b,1]]){
    exchange[i].power+=sign*power;
    exchange[i].smoke+=sign*smoke;
    exchange[i].oxygen+=sign*oxygen;
    exchange[i].flux+=Math.max(0,sign*power);
   }
  }
  let stress=0;
  w.rooms.forEach((r,i)=>{
   const b=old[i], ext=exchange[i], water=byRoom[i];
   const opening=b.vent?(1.45+(facing.includes(i)?.21:.06)*ms):0;
   const fresh=.043+opening+(i===site.hall?.62:.43*b.aperture)+water.air*.19;
   const oxygenAvailable=clamp((b.oxygen-.095)/.06);
   const growth=.019*Math.pow(w.load/12,.55)*b.age*b.age;
   const fuelLimit=Math.min(b.area*196,b.fuel*energyPerKg/24);
   const ventLimit=315+fresh*1750+Math.max(0,ext.oxygen)*5000;
   const burning=b.age>0&&b.fuel>.001;
   // Larger fuel beds require a larger retained dose. Hot surfaces can dry
   // while a weak stream is still operating.
   const filmCapacity=b.area*(1.55+.055*w.load);
   const suppression=clamp(1-(b.wet+water.fuel)/filmCapacity);
   r.hrr=burning?Math.min(growth,fuelLimit,ventLimit)*oxygenAvailable*suppression:0;
   const consumed=r.hrr/energyPerKg;
   r.fuel=Math.max(0,b.fuel-consumed);
   r.char+=consumed;
   r.oxygen=clamp(b.oxygen+(fresh*(.209-b.oxygen)+ext.oxygen-r.hrr/13100)/(b.volume*1.2),.209);
   const hotVolume=b.volume*(1-b.layer/site.ceiling);
   const capacity=hotVolume*.88+1.65*b.area; // gas and thermally responsive lining
   const mixing=.46+water.air*.45;
   const upperLoss=(b.upper-ambient)*(.85*fresh+site.losses*b.area*.051)+mixing*(b.upper-b.lower);
   const flux=.78*r.hrr+ext.power-upperLoss;
   const available=capacity*(b.upper-100)+flux;
   const vapour=evaporate(water.mist+.09*water.fuel+.002*b.wet,available,ambient);
   r.upper=Math.max(ambient,b.upper+(flux-vapour.kJ)/capacity);
   r.lower=Math.max(ambient,b.lower+(mixing*(b.upper-b.lower)-(.6+fresh)*(b.lower-ambient))/(b.volume*1.8));
   const stored=b.wet+water.fuel+water.mist-vapour.mass;
   r.wet=clamp(stored*.995,filmCapacity*1.16);
   w.vapour+=vapour.mass;
   w.runoff+=stored-r.wet;
   w.waterIn+=water.fuel+water.mist;
   r.steam=b.steam*Math.exp(-(.018+fresh/b.volume))+vapour.mass;
   r.soot=Math.max(0,b.soot+consumed*(.033+.055*(1-oxygenAvailable))+ext.smoke-b.soot*fresh/b.volume);
   const filled=clamp(.12+.76*(1-Math.exp(-r.soot*215/b.volume))+.1*clamp((r.upper-ambient)/500),.96);
   r.layer=site.ceiling*(1-filled);
   r.smoke=clamp(1-Math.exp(-(r.soot*310+r.steam*.65)/b.volume));
   r.heat=clamp((r.upper-ambient)/555,1.32);
   r.hot+=Math.max(0,r.upper-310)/310;
   r.dose=Math.max(0,b.dose+Math.max(0,r.upper-225)/170+ext.flux/700-.07-water.fuel*7);
   if(burning){
    r.age=Math.max(0,b.age+1-water.fuel*(b.age*.014+1));
    if(r.wet>filmCapacity*.90||r.fuel<=.001||r.age<1){
     r.age=0;r.hrr=0;r.dose*=.18;
     report(at,'Visible burning ceased in '+r.name.toLowerCase());
    }
   }else if(b.fuel>.01&&r.dose>136&&r.wet<.5&&r.upper>108){
    r.age=46;r.dose=0;
    report(at,r.name+(r.char>0?' reignited':' became involved'));
   }
   r.burn=r.age?clamp(Math.max(.012,r.hrr/3300)):0;
   if(i!==site.hall&&!r.vent&&r.hot>32){
    r.vent=true;report(at,r.name+' window failed');
   }
   stress+=Math.max(0,r.upper-360)/350;
  });
  w.damage=clamp(w.damage+stress/555,1.2);
  if(w.damage>=1&&!w.failed){w.failed=true;report(at,'Partial roof failure')}
  const exposed=Math.max(...site.exposure.map(i=>w.rooms[i].vent?w.rooms[i].hrr:0));
  w.exposure=clamp(w.exposure+Math.max(0,exposed-1670)/950000*(wind===(site.exposureSector===2?'E':'W')?1+ms*.11:1)-.00035-cover.fuel*.013);
  if(w.exposure>=1&&!w.neighbour){w.neighbour=true;report(at,'Fire reached the neighbouring eaves')}
  if(cover.fuel&&w.neighbour&&w.exposure<.1){w.neighbour=false;report(at,'Neighbouring eaves protected')}
 }
 return events;
}
