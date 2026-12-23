// Adapter from a resolved scenario to unit-bearing solver inputs.
import * as structure from '../physics/structure.mjs';
import * as vegetation from '../physics/vegetation.mjs';
import {weather,seeded} from '../scenarios/turnouts.mjs';
import {sectorAt} from '../maps/sites.mjs';
export const isBurning=s=>s.wild?s.world.cells.some(c=>c.burning):s.rooms.some(r=>r.age>0);
export const involved=s=>s.wild?s.world.cells.filter(c=>c.burning).length:s.rooms.filter(r=>r.burn>.06).length;
export function initWorld(s){
 const {site,cfg:c}=s;
 if(!s.wild){
  s.origin=site.rooms.indexOf(c.origin);
  s.world=structure.initialise(site,s.origin,{load:{Low:7,Typical:12,High:19}[c.fuel],
    aperture:{Shut:.025,Ajar:.35,Open:1}[c.door],window:c.pane==='Open'},weather(s));
  s.rooms=s.world.rooms;
 }else{
  const n=site.grid;
  const [x,z]={'Roadside':[.5,.8],Centre:[.5,.5],'Upper slope':[.55,.33],'Western edge':[.23,.6]}[c.origin];
  s.origin=Math.floor(x*n)+Math.floor(z*n)*n;
  s.world=vegetation.initialise(site,s.origin,{load:{Low:.65,Typical:1,High:1.35}[c.fuel],
    cover:c.cover,moisture:{Dry:.055,Moderate:.125,Damp:.21}[c.moisture],rand:seeded(s.seed)});
  s.world.cells.forEach(c=>c.sector=sectorAt(site,c.x+.5-n/2,c.z+.5-n/2));
  s.terrain=s.world.cells.map(c=>c.scrub);
  s.rooms=[];
 }
}
export function fire(s,streams){
 const events=(s.wild?vegetation:structure).evolve(s.world,s.site,weather(s),streams,10);
 if(!s.wild){
  const {damage,failed,exposure,neighbour}=s.world;
  Object.assign(s,{damage,failed,exposure,neighbour});
 }
 for(const {msg} of events)s.truth.push({t:s.t,msg});
}
