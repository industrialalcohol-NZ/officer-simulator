// Training data only. All pump, hose and spray performance values are assumptions.
// The four selector markings are nominal values of a matching 5-bar QuadraCup variant.
export const catalogue={
 revision:'1.0',
 appliances:{
   'Pump 1':{tankL:1000,maxLpm:1450,droopKpa:155},
   'Rural pump':{tankL:2200,maxLpm:1050,droopKpa:205}
 },
 branches:{
   '45 mm selectable':{diameterMm:45,friction:.024,ratedKpa:500,settings:[110,230,360,470],reachM:24},
   '25 mm reel':{diameterMm:25,friction:.029,ratedKpa:700,settings:[60,90,120],reachM:16}
 },
 patterns:{
   'Jet':{contact:.55,mist:.08,range:1,area:1.0,entrainment:.04},
   'Spray':{contact:.35,mist:.28,range:.58,area:1.7,entrainment:.19},
   'Wide fog':{contact:.14,mist:.48,range:.34,area:2.9,entrainment:.37}
 },
 supplies:[0,275,900],lengths:[25,50,75,100],pressures:[450,650,850,1050]
};
export function lineSpec(input,config,kit=catalogue){
 const branch=Object.hasOwn(kit.branches,input.branch)?input.branch:'45 mm selectable';
 const spec=kit.branches[branch];
 return {branch,flow:spec.settings.includes(+input.flow)?+input.flow:spec.settings[branch==='25 mm reel'?1:2],
   pattern:Object.hasOwn(kit.patterns,input.pattern)?input.pattern:'Jet',
   length:kit.lengths.includes(+input.length)?+input.length:50};
}
