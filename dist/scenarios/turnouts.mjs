import {houses,blocks,rooms} from '../maps/sites.mjs';
import {catalogue} from '../equipment/catalogue.mjs';
export const windDirs=['N','E','S','W'];
export const windPower=s=>({Calm:0,Breeze:.48,Strong:1}[s.cfg.speed]);
export function weather(s){
 return {wind:s.wind,ms:windPower(s)*8,rain:s.cfg.sky==='Rain',ambient:s.cfg.sky==='Rain'?14:20};
}
const changes={
 Easy:{shift:Infinity,drop:Infinity,distress:false,delay:0},
 Medium:{shift:29,drop:Infinity,distress:false,delay:0},
 Hard:{shift:18,drop:42,distress:true,delay:18}
};
export function conditions(s){
 const elapsed=s.t-s.activeAt,profile=changes[s.cfg.level];
 return {shift:elapsed===profile.shift,drop:elapsed===profile.drop,distress:profile.distress,delay:profile.delay};
}
export function seeded(seed){
 let x=seed>>>0;
 return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296};
}
export function scenario(wild=false){
 const maps=wild?blocks:houses;
 const fields={
  site:['Location',...Object.keys(maps)],
  level:['Difficulty','Easy','Medium','Hard'],
  start:['Turnout time','02:14','07:30','14:20','17:45','21:10'],
  sky:['Weather','Fine','Overcast','Rain','Mist'],
  wind:['Wind from',...windDirs],speed:['Wind speed','Calm','Breeze','Strong'],
  origin:['Ignition',...(wild?['Roadside','Centre','Upper slope','Western edge']:rooms.slice(0,4))],
  fuel:['Fuel load','Low','Typical','High'],
  ...(wild?{cover:['Vegetation','Grass','Scrub','Mixed'],moisture:['Fine fuel moisture','Dry','Moderate','Damp']}:
     {door:['Door to hall','Shut','Ajar','Open'],pane:['Origin window','Closed','Open']}),
  age:['Before the call','1 min','3 min','6 min','10 min'],
  people:['Occupants',...(wild?['All outside','Unconfirmed']:['All outside','Unconfirmed','Missing at rear'])],
  crew:['First pump','Officer + 3','Officer + 5'],appliance:['Appliance',...Object.keys(catalogue.appliances)],
  pressure:['Pump setting (kPa)',...catalogue.pressures.map(String)],
  water:['Hydrant','Reliable','Low flow','Unavailable'],
  support:['Second pump lag','1 min','4 min','8 min'],
  approach:['Route','Clear','Main road closed'],
  intelligence:['Caller update','No further details',...(wild?['Fire spreading']:['Working fire reported','Pot fire reported'])],
  radio:['Radio conditions','Standard','MIPS',...(wild?['Rural Level One']:[])],
  access:['Side access','Both clear','Left gate locked','Drive blocked']
 };
 const defaults=Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,f[1]]));
 Object.assign(defaults,{level:'Medium',start:'17:45',sky:'Overcast',wind:'W',speed:'Breeze',fuel:'Typical',age:'3 min',
  people:'Unconfirmed',support:'4 min',pressure:'650'},wild?{origin:'Centre',cover:'Mixed',moisture:'Moderate',appliance:'Rural pump'}:{origin:'Kitchen',door:'Ajar',pane:'Open'});
 function randomise(base,locked=[],rand=Math.random){
  const out={...defaults,...base};
  for(const [k,f] of Object.entries(fields))if(!locked.includes(k))out[k]=f[1+Math.floor(rand()*(f.length-1))];
  return out;
 }
 function dispatch(s){
  const life=s.inside?'A flatmate may still be in the rear bedroom.':s.people==='Outside'?'Caller reports everyone is clear.':'Occupants unconfirmed.';
  if(s.ops)return ['771  757',wild?'Vegetation fire':'Structure fire',s.site.address,'XStr '+s.site.cross,
   (wild?'Fire near the farm track. ':'Smoke from a single-storey house. ')+life].join('\n');
  return 'Exercise Pump One. '+s.site.address+'. '+(wild?'Vegetation fire reported near a farm access track. ':'Smoke reported at a single-storey house. ')+life+' Second pump assigned.';
 }
 return {wild,maps,fields,defaults,randomise,dispatch,revision:'1.0',id:wild?'vegetation':'residential'};
}
