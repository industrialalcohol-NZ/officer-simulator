import {revision as structure} from '../physics/structure.mjs';
import {revision as vegetation} from '../physics/vegetation.mjs';
import {revision as hydraulics} from '../physics/hydraulics.mjs';
import {revision as suppression} from '../physics/suppression.mjs';
import {revision as mentor} from '../mentor/feedback.mjs';
import {catalogue} from '../equipment/catalogue.mjs';
export const revisions=(s,scene)=>({
 app:s.policy.reporting?'4.0.0':'3.8.0',controller:'1.0',graphics:'1.2',replay:'1.0',mentor,hydraulics,suppression,
 [s.wild?'vegetation':'structure']:s.wild?vegetation:structure,
 site:s.site.id+'@'+s.site.revision,scenario:scene.id+'@'+scene.revision,equipment:catalogue.revision,workflow:s.policy.revision
});
export function compatible(a,b){
 return Object.entries(a).every(([k,v])=>['mentor','workflow','graphics','app'].includes(k)||v===b[k]);
}
export function snapshot(s){
 const round=x=>Math.round(x*100)/100;
 const p={t:s.t,wind:s.wind,damage:round(s.damage),tank:Math.round(s.tank),used:Math.round(s.used),
  flow:Math.round(s.draw),hrr:Math.round(s.wild?s.world.hrr:s.rooms.reduce((acc,r)=>acc+r.hrr,0))};
 if(!s.wild){
  p.r=s.rooms.map(r=>[round(r.burn),round(r.smoke),round(r.heat),round(r.fuel),Math.round(r.upper),Math.round(r.lower),round(r.layer),round(r.oxygen*100)]);
  p.temp=Math.max(...p.r.map(x=>x[4]));p.area=p.r.filter(row=>row[0]>0).length;
 }else{
  p.grid=s.world.cells.map(c=>c.track?'t':c.burning?'f':c.water>.15?'w':c.hot>.08?'h':c.initial>c.fuel?'b':c.scrub?'s':'g').join('');
  p.area=s.world.burnt;p.intensity=Math.round(s.world.intensity);
 }
 if(s.trail.at(-1)?.t===s.t)s.trail.pop();
 s.trail.push(p);
}
export function comparable(a,b){
 return !!(a&&b&&a.id!==b.id&&a.cfg.seed===b.cfg.seed&&
   JSON.stringify(a.cfg)===JSON.stringify(b.cfg)&&compatible(a.versions,b.versions));
}
export function recordInput(s,a){
 const before=s.inputs.at(-1),entry={...a,at:s.t};
 if(a.kind==='wait'&&before?.kind==='wait'&&s.incident?.t!==s.t)before.ticks+=a.ticks;
 else s.inputs.push(entry);
}
