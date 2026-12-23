import {catalogue as kit} from '../equipment/catalogue.mjs';
export function lineControls(line,{grid,select,choices}){
 const branch=line?.branch||Object.keys(kit.branches)[0];
 return '<fieldset id="lineControls" hidden><legend>Water delivery</legend>'+
 grid(select('branch','Branch',choices(Object.keys(kit.branches)),branch),select('flow','Rated flow (L/min)',choices(kit.branches[branch].settings),line?.flow||360))+
 grid(select('pattern','Pattern',choices(Object.keys(kit.patterns)),line?.pattern),select('length','Hose length (m)',choices(kit.lengths),line?.length||50))+
 '<small>Actual flow depends on supply, hose and pump. Illustrative data.</small></fieldset>';
}
export function lineReport(s){
 const p=kit.appliances[s.cfg.appliance];
 return '<div class="waterboard"><div class="between"><b>'+s.cfg.appliance+'</b><b>'+Math.round(s.draw)+' L/min</b></div>'+
 '<meter aria-label="Tank" min="0" low="'+p.tankL*.25+'" high="'+p.tankL*.65+'" optimum="'+p.tankL+'" max="'+p.tankL+'" value="'+s.tank+'"></meter>'+
 '<div class="between"><span>Tank '+Math.round(s.tank)+' / '+p.tankL+' L</span><span>'+s.pressure+' kPa</span></div>'+
 s.crew.filter(c=>c.job?.line).map(c=>'<p>'+c.name+' · S'+c.job.num+' · '+c.job.line.branch+' · '+c.job.line.pattern+'<br>'+c.job.line.flow+' L/min selected · '+(c.job.actual===undefined?'Setting up':c.job.actual+' L/min at '+c.job.nozzleKpa+' kPa')+'</p>').join('')+'</div>';
}
