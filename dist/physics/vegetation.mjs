// Finite cells with a directional spread rate, fuel consumption, deposited water
// and residual heat. No perimeter extrapolation outside the mapped plot.
import {clamp} from './suppression.mjs';
export const revision='1.0';
export function initialise(site,origin,{load,cover,moisture,rand}){
 const n=site.grid, area=site.cell**2;
 const cells=Array.from({length:n*n},(_,i)=>{
  const x=i%n,z=Math.floor(i/n);
  const scrub=cover==='Scrub'||(cover==='Mixed'&&rand()<.38);
  const track=x===site.track&&z>n*.48;
  const mass=track?0:area*(scrub?1.62:.57)*load*(.77+rand()*.46);
  return {x,z,scrub,track,fuel:mass,initial:mass,water:0,charge:0,hot:0,burning:false,rate:0,smoke:0};
 });
 const c=cells[origin];c.burning=true;c.hot=1;
 return {cells,moisture,burnt:0,hrr:0,intensity:0,escaped:false,runoff:0};
}
export function evolve(w,site,weather,streams,seconds){
 const events=[],n=site.grid,L=site.cell,area=L*L;
 const [dx,dz]=({N:[0,1],E:[-1,0],S:[0,-1],W:[1,0]})[weather.wind];
 for(const jet of streams){
  const target=w.cells[jet.target];if(!target)continue;
  const dose=(jet.fuel+jet.mist*.27)*seconds;
  const ring=w.cells.filter(c=>Math.abs(c.x-target.x)+Math.abs(c.z-target.z)===1);
  const share=ring.length?(1-1/jet.area):0;
  target.water+=dose*(1-share)/area;
  for(const c of ring)c.water+=dose*share/(ring.length*area);
 }
 let intensity=0,hrr=0,burnt=0;
 const charges=new Float64Array(n*n),plume=new Float64Array(n*n);
 for(const c of w.cells){
  const {x,z}=c;
  const wash=c.water+(weather.rain?.0005*seconds:0);
  w.runoff+=Math.max(0,wash-4)*area;
  c.water=Math.min(4,wash)*Math.exp(-seconds*(.0008+.004*c.hot));
  c.hot=clamp(c.hot*Math.exp(-seconds/205)-c.water*.42);
  c.rate=0;
  const nx=x+dx,nz=z+dz;
  if(nx>=0&&nz>=0&&nx<n&&nz<n)plume[nz*n+nx]+=c.smoke*clamp(weather.ms*.048);
  if(!c.burning)continue;
  if(c.water>.68||c.fuel<.001){c.burning=false;c.charge=0;continue}
  const mass=Math.min(c.fuel,c.initial*seconds/(c.scrub?245:115)*clamp(1-c.water*1.25));
  c.fuel-=mass;c.hot=clamp(1-c.water);hrr+=mass*18000/seconds;
  if(!w.escaped&&(x===0||z===0||x===n-1||z===n-1)){
   w.escaped=true;events.push({msg:'Burning reached the edge of the modelled block.'});
  }
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
   if(!u&&!v||x+u<0||x+u>=n||z+v<0||z+v>=n)continue;
   const j=(z+v)*n+x+u,other=w.cells[j];
   if(other.burning||other.fuel<=.001)continue;
   const d=Math.hypot(u,v),alignment=(u*dx+v*dz)/d;
   const wind=Math.exp(.185*weather.ms*alignment);
   const slope=Math.exp(-3.1*site.slope*v/d);
   const dry=clamp(1-3.35*w.moisture-other.water);
   const speed=(c.scrub?.029:.043)*wind*slope*dry*(1-c.water)*Math.sqrt(other.initial/area);
   c.rate=Math.max(c.rate,speed);
   charges[j]=Math.max(charges[j],speed*seconds/(L*d));
  }
  intensity=Math.max(intensity,c.rate*c.initial/area*18000);
 }
 w.cells.forEach((c,i)=>{
  c.smoke=clamp(c.smoke*Math.exp(-seconds*(.025+.009*weather.ms))+plume[i]+(c.burning?.34:0));
  if(c.initial>c.fuel)burnt+=area;
  if(c.burning||c.fuel<.001)return;
  c.charge=clamp(c.charge+(charges[i]||-.02)-c.water*.85+(c.hot>.42&&c.water<.14?.16:0));
  if(c.charge>=1){c.burning=true;c.hot=1;c.charge=0}
 });
 w.hrr=hrr;w.burnt=burnt;w.intensity=intensity;
 return events;
}
