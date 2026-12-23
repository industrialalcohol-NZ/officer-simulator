// Algebraic network. Common manifold, parallel hose legs, atmospheric discharge.
// kPa, L/min, metres, seconds. No policy, crew or scenario knowledge.
export const revision='1.0';
export function delivery(leg,p){
 const {nozzle:n,length,rise,flow}=leg, d=n.diameterMm/1000;
 const velocity=flow/60000/(Math.PI*d*d/4);
 const friction=n.friction*(length/d)*velocity**2/2;
 const ratio=Math.max(0,p-9.81*rise)/(n.ratedKpa+friction);
 return {lpm:flow*Math.sqrt(ratio),kPa:n.ratedKpa*ratio,loss:friction*ratio};
}
export function solve(legs,pump,setpoint,source,tank,dt){
 const budget=Math.min(pump.maxLpm,source+tank*60/dt);
 let lo=0,hi=setpoint;
 for(let i=0;i<22;i++){
  const p=(lo+hi)/2;
  const draw=legs.reduce((v,line)=>v+delivery(line,p).lpm,0);
  if(draw>budget||p>setpoint-pump.droopKpa*(draw/pump.maxLpm)**2)hi=p;
  else lo=p;
 }
 const lines=legs.map(l=>delivery(l,lo));
 // Even a downhill leg cannot siphon more than the available volume.
 // When the source runs dry part-way through a step, report time-averaged
 // delivery. Model pressure and friction vary with the square of flow.
 const wanted=lines.reduce((v,line)=>v+line.lpm,0);
 const scale=wanted>budget?budget/wanted:1;
 if(scale<1)for(const l of lines){l.lpm*=scale;l.kPa*=scale**2;l.loss*=scale**2}
 const total=Math.min(wanted,budget);
 const used=total*dt/60;
 const fromTank=Math.min(tank,Math.max(0,(total-source)*dt/60));
 return {lines,total,used,fromTank,fromSource:used-fromTank,manifold:lo,tank:Math.max(0,tank-fromTank)<.001?0:tank-fromTank};
}
