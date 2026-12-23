// Distribute applied mass between fuel, airborne droplets and bypass/runoff.
// The fraction reaching a target is an exercise assumption, not a nozzle test.
export const revision='1.0';
export const clamp=(x,hi=1)=>Math.max(0,Math.min(hi,x));
export function distribute(line,nozzle,pattern,distance,obstruction,wind){
 const reach=nozzle.reachM*pattern.range*Math.sqrt(line.kPa/nozzle.ratedKpa);
 const hit=clamp(reach/Math.max(distance,1))**2*(1-obstruction)/(1+.035*wind*pattern.area);
 const kgps=line.lpm/60, fuel=kgps*pattern.contact*hit, mist=kgps*pattern.mist*hit;
 return {fuel,mist,runoff:kgps-fuel-mist,air:kgps*pattern.entrainment,area:pattern.area};
}
export function aggregate(streams){
 const totals={fuel:0,mist:0,air:0};
 for(const stream of streams) for(const k in totals)totals[k]+=stream[k];
 return totals;
}
// Limited by sensible heat in excess of boiling. kJ, kg.
export function evaporate(kg,availableKJ,ambient){
 const enthalpy=2257+4.18*(100-ambient);
 const mass=Math.min(kg,Math.max(0,availableKJ)/enthalpy);
 return {mass,kJ:mass*enthalpy};
}
