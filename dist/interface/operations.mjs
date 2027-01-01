import {fields,pending,summary} from '../workflows/FENZ/reporting.mjs';
import {total,labels,services} from '../workflows/FENZ/resources.mjs';
import {responses} from '../workflows/FENZ/command.mjs';
import {coverage} from '../workflows/FENZ/evaluate.mjs';

// UI only. Every decision is sent through the same replayable controller.
export function operations(ui){
 const {H,esc,b,grid,row,cap,hint,select,tick,memo,submit,choices,voice,panel,taskButton}=ui;
 const field=(id,label,ph='',value='',required=false)=>`<label class="fld">${label}<input type="text" maxlength="170" name="${id}" id="${id}" value="${esc(value)}" placeholder="${esc(ph)}" ${required?'required':''}></label>`;
 const choose=(id,label,options,val='')=>select(id,label,{'':'Choose…',...choices(options)},val);
 const box=(name,...html)=>`<fieldset class="opsbox"><legend>${name}</legend>${html.join('')}</fieldset>`;
 const statuses=()=>grid(select('flame','Visible fire',choices(['Unconfirmed','No flame reported','Flame reported'])),select('life','People',choices(['Not confirmed','Persons reported','Everyone accounted for'])));
 const locationFields=()=>field('address','Corrected incident address','Number, street and locality')+field('sfp','New or moved Safe Forward Point','Location and approach');
 const locations=s=>`<dl class="locations"><dt>Turnout</dt><dd>${esc(s.site.address)}</dd><dt>Confirmed</dt><dd>${esc(s.comms.address||'No update')}</dd><dt>SFP</dt><dd>${esc(s.comms.sfp||'Not set')}</dd></dl>`;
 function prep(s,first){
  const buttons=row(b('resource','Resources','plus'),b('priority','Priority call','radio','light'));
  return (first?`<h2>Turnout decisions</h2>
  ${hint(esc(s.cfg.crew)+' · 771 and 757 attached. Second pump due about '+esc(s.cfg.support)+' after you.')}
  ${grid(choose('vehicle','Appliances',['Pump','4×4','Both']),choose('ppe','PPE',['Structural','Wildfire','Weather event']))}
  ${field('gear','Extra station equipment','What else will you take?')}
  ${field('skills','Crew and skills','Experience, drivers and local knowledge')}
  ${field('access','Route and access','Can we get right to the incident?')}
  ${buttons}${submit('K1 · Make mobile','radio')}`:
  `<h2>En route brief</h2>
  ${field('call','Confirm call and address','Tell the crew where you’re going')}
  ${field('plans','Tactical plans and approach','Access, water and route changes')}
  ${memo('brief','Crew brief','Who, where, equipment and limits…')+voice('brief')}
  ${buttons}${submit('Arrive · First look','pin')}
  ${hint('Use the tablet to plan your approach. Confirm parking after you see the scene.')}`);
 }
 function banner(s){
  const c=s.comms;
  if(!c||s.mayday)return '';
  if(c.mips)return `<div class="radio-clock"><strong>MIPS</strong>${c.requested?b('sit','FireCom requests a SITREP','radio'): 'Routine reports suspended'}</div>`;
  if(!s.mentor)return c.called?b('sit','FireCom requests a SITREP','radio','radio-clock'):'';
  const remaining=c.due-s.t;
  const text=remaining<0?'Overdue by '+H.duration(-remaining):remaining===0?'Due now':'Due '+H.clock(s,c.due);
  return `<button type="button" data-run="sit" class="radio-clock ${remaining<=s.policy.reporting.lead/10?'near':''}"><span>${pending(s).length?'Change to report':c.sent.length?'Next SITREP':'First SITREP'}</span><strong>${pending(s).length?'Routine · ':''}${text}</strong></button>`;
 }
 function radio(s){
  const c=s.comms,o=s.office;
  return '<h2>FireCom</h2>'+
    (!s.park?taskButton('position','Position the appliance',false,'car'):'')+
    taskButton('arrival','Send arrival status',o.arrival,'radio')+
    taskButton('cabBrief','Give first tasks in the cab',o.cabBrief,'crew')+
    (c.mips&&!c.requested?taskButton('solicit','Simulate a FireCom request',false,'mic'):taskButton('sit',c.sent.length?'Update SITREP':'Give SITREP',o.sit,'mic'))+
    taskButton('location','Address and safe forward point',false,'pin')+
    taskButton('resource','Alarms and resources',false,'plus')+
    taskButton('priority','Priority message',false,'radio')+
    (s.crew[2].here?taskButton('support','Reply to 757 · K2',false,'radio'):'')+
    taskButton('timeline','All radio traffic',false,'log')+
    (c.sent.length?hint('Last SITREP · '+H.clock(s,c.sent.at(-1).t)):'');
 }
 function command(s){
  const o=s.office;
  return '<h2>Command</h2>'+hint('Command · '+esc(s.ops.roles.ic||'First officer')+' · Alarm '+s.ops.alarm)+
   taskButton('witness',s.wild?'Ask witnesses':'Question witnesses · PFA',Object.keys(s.ops.witness).length===3,'mic')+
   taskButton('alternative','360 and sector reports',s.views.every((_,i)=>coverage(s,i)==='Checked'),'eye')+
   taskButton('plan','Brief the action plan',o.plan&&(!s.wild||o.laces),'note')+
   taskButton('command','Roles, ICP and communications',o.command,'crew')+
   taskButton('review',s.wild?'Reassess risk and LACES':'Reassess risk and controls',o.review,'focus')+
   taskButton('change','Report a change in conditions',false,'radio')+
   taskButton('account','Account for crews',o.accounted,'crew')+
   taskButton('withdraw','Order withdrawal',false,'haz')+
   (s.wild?'':taskButton('emergency','Mayday response',false,'radio'))+
   taskButton('relief','Transfer command',false,'crew');
 }
 function sit(s){
  const c=s.comms;
  if(s.mayday)return show(s,'emergency');
  if(c.mips&&!c.requested)return panel('MIPS declared',hint('Routine situation reports are suspended. Urgent and assistance messages remain available.')+b('priority','Priority message','radio'));
  const first=!c.sent.length;
  const parts=fields(s.wild).map(([id,label])=>id==='mode'?modes('mode',label):field(id,label));
  const outstanding=pending(s);
  panel('SITREP to FireCom',
   grid(choose('rank','OIC rank',['Station Officer','Senior Station Officer','Chief Fire Officer','Deputy Chief Fire Officer','Senior Firefighter','Group Manager','Assistant Commander','Commander'],c.rank),field('surname','Surname','Fictional name',c.surname))+
   (first?'':select('format','Report type',choices(['Update','Full report']),c.complete?'Update':'Full report'))+
   (outstanding.length&&s.mentor?hint(outstanding.map(x=>esc(x.label)).join(' · ')):'')+
   `<div id="fullReport" ${!first&&c.complete?'hidden':''}>${box(s.wild?'Vegetation report':'Structure · HAULET','<div class="grid">'+parts.join('')+'</div>')}</div>`+
   statuses(s)+memo('message',first?'Further details or spoken report':'What has changed?','Known facts, uncertainties and needs…')+voice('message')+
   (!first?tick('confirmChanges','I included the outstanding changes.'):'')+
   '<details class="extra-fields"><summary>Update address or Safe Forward Point</summary>'+locations(s)+locationFields()+'</details>'+
   submit('Transmit SITREP','radio'),'sit',true);
 }
 const modes=(id,label)=>choose(id,label,['Offensive','Defensive','Under review']);
 function resources(s){
  const a=s.ops.alarm;
  const list=s.ops.units.map(u=>`<div><b>${esc(u.id)}</b><span>${esc(u.status)}${u.due>s.t?' · '+H.duration(u.due-s.t):''}</span></div>`).join('');
  panel('Alarms and resources',
   cap('Alarm '+a+' · Exercise response','radio')+
   '<div class="units">'+list+'</div>'+
   hint('Appliance totals include attached units. Alarm notifications are separate and unconfirmed.')+
   grid(select('alarm','Greater alarm',{'':'Keep current level',...Object.fromEntries(['Second','Third','Fourth','Fifth'].map((x,i)=>[i+2,x+' alarm']).filter(([k])=>k>a))},''),
    choose('recognition','Assessment',s.wild?['Working fire','Spread likely','Small and contained']:['Working fire','Small and contained','Unconfirmed'],s.ops.recognition))+
   tick('escalating','Work or potential spread exceeds the response.')+
   box('Make up to a total','<div class="totals">'+Object.entries(labels).map(([k,name])=>select(k,name,{'':'No change',...choices(Array.from({length:8},(_,i)=>i+1))},'')).join('')+'</div>')+
   box('K11 · Request a service',services.map(k=>tick(k,k)+'<div id="'+k+'Detail" hidden>'+field(k+'Reason','Reason for '+k,'What do you need them for?')+'</div>').join(''))+
   memo('reason','Reason or priority information','What has changed?')+voice('reason')+
   submit('Send to FireCom','radio'),'resources',true);
 }
 function emergency(s){
  const m=s.mayday;
  if(!m)return panel('Mayday response',hint('No active Mayday. A deployed team can report distress in deteriorating conditions on Hard.'));
  const action=k=>b('step',responses[k],m.actions[k]!=null?'check':'radio','action'+(m.actions[k]!=null?' complete':''),k,m.actions[k]!=null?'disabled':'');
  panel('Mayday · Sector '+m.num,
   hint(s.crew[m.id].name+(m.recovered?' recovered. Check accountability and communicate the outcome.':' requires assistance. Routine reporting is on hold.'))+
   ['ack','lead','notify','restrict','safety','wider'].map(action).join('')+
   (m.recovered?taskButton('account','Check accountability',s.office.accounted,'crew'):
    s.crew.some(c=>c.job?.task==='rescue')?hint('Rescue coordination assigned.'):taskButton('rescue','Assign rescue coordination',false,'crew'))+
   taskButton('review','Review risk, tactics and communications',m.review,'focus')+
   row(b('withdraw','Withdraw others','haz'),b('resource','Resources','plus'),b('priority','Priority call','radio'))+
   (m.recovered&&s.office.accounted?action('outcome')+action('end'):''));
 }
 function show(s,key,spot){
  const o=s.office,ops=s.ops;
  const form=(title,body,submitText,wide=false)=>panel(title,body+submit(submitText),key,wide);
  const laces=s.wild?tick('laces','Confirm lookouts, awareness, anchor points, communications, escape routes and safety zones.'):'';
  switch(key){
   case 'resource':return resources(s);
   case 'sit':return sit(s);
   case 'emergency':return emergency(s);
   case 'priority':return form('Priority message',memo('message','To FireCom','Urgent information or assistance…','','required')+voice('message'),'Transmit priority');
   case 'location':return form('Location update',locations(s)+locationFields()+tick('clearSfp','Withdraw the previous SFP.')+hint('Confirm changes with incoming crews.'),'Transmit update');
   case 'position':case 'repark':return form(key==='position'?'Position the appliance':'Move the appliance',
    hint('Check protection, access for other services, water and your way out.')+
    select('park','Position',choices(key==='position'?['Near side','Drive','Far side']:['Near side','Far side']),spot)+field('reason','Reason for this position'),'Confirm position');
   case 'cabBrief':return form('First tasks · In the cab',
    memo('brief','Who, where and equipment','Driver, crew and officer…')+voice('brief')+grid(field('limits','Limits and hazards'),field('regroup','Regroup and report'))+
    (s.wild?'':box('BA preparation',tick('donned','BA donned',o.donned)+tick('started','BA started',o.started)))+
    hint('Record your brief, then use Orders to commit crews. Entry authority is separate.'),'Brief crew');
   case 'witness':return form(s.wild?'Witness reports':'People, fire and alerts',
    Object.entries({people:'People · Is everyone out? Who and where?',fire:'Fire · What is burning and where?',alerts:'Alerts · What could hurt us?'}).map(([k,label])=>{
     const r=ops.witness[k];return tick(k,label)+(r?hint(H.clock(s,r.t)+' · '+esc(r.text)):'');
    }).join('')+hint('Witness answers remain unconfirmed. Use a crew order to check people.'),'Ask selected questions');
   case 'alternative':return form('360 · Evidence',
    s.views.map((v,i)=>{const r=H.latest(s,i+1);return '<p><b>S'+(i+1)+' · '+coverage(s,i)+'</b> '+(r?esc(r.who||'Officer')+' · '+H.clock(s,r.t)+'<br>'+esc(r.info):'')+'</p>'}).join('')+
    hint('Check life risk, signs of occupancy, hazards, behaviour, access, water and spread. For a blind spot, record an alternative observation only when received.')+
    grid(select('num','Sector',choices([1,2,3,4])),field('source','Source','Who checked?', '',true))+
    memo('message','Confirmed observation','What could they see safely?','','required'),'Record report');
   case 'plan':return form('Brief the action plan',
    hint('Risk to life, exposures, containment, extinguishment and overhaul. Revisit priorities as information changes.')+
    memo('risk','Dynamic risk assessment','What can still be saved? Weigh likelihood, consequences and controls.')+
    grid(choose('priority','Priority',['Life risk','Exposures','Containment','Extinguishment','Overhaul']),modes('mode','Tactical mode'))+
    grid(field('aim','Aim','Outcome'),field('strategy','Strategy','Broad approach'))+
    field('tactics','Tactics','Methods and controls')+field('tasks','Tasks','Who, where, limits and reporting')+
    memo('message','Confirm the plan','What continues, changes or stops? Check understanding.')+voice('message')+laces+
    hint('Use Orders for assignments. '+s.crew.filter(c=>c.job).map(c=>esc(c.name)+' · '+esc(H.tasks[c.job.task]||c.job.task)).join(' / ')),'Brief crew',true);
   case 'review':return form('Reassess risk',
    s.alerts.slice(-3).map(x=>hint(esc(x.msg))).join('')+
    memo('message','Change, decision and next review','Continue, change or withdraw?','','required')+voice('message')+laces+
    tick('passed','I briefed the affected crews and checked understanding.')+tick('verified','I checked the revised controls.'),'Record review');
   case 'change':return form('Change in conditions',memo('message','What changed?','Record your observation…','','required')+hint('Update FireCom separately through Radio.'),'Record change');
   case 'command':return form('Command and communications',
    grid(field('ic','Incident Controller','',ops.roles.ic),field('icp','Incident Control Point','',ops.roles.icp))+
    field('comms','Channels and audiences','FireCom, incident ground, sectors',ops.roles.comms)+
    field('lines','Reporting lines and triggers','Who reports to whom and when?',ops.roles.lines)+
    field('sectorPlan','Sector OICs and assignments','',ops.roles.sectorPlan)+
    field('safety','Safety Officer','Name or outstanding need',ops.roles.safety)+
    tick('safetyAccepted','Competence, release and acceptance confirmed.',ops.roles.safetyAccepted),'Record command',true);
   case 'relief':return form('Relief during operations',
    field('name','Relieving officer','Fictional rank and name',ops.relief?.name,true)+
    memo('message','Handover · SHURTS','Size-up, hazards, using, requirements, tactics and structure',ops.relief?.brief,'required')+
    tick('accepted','Relieving officer accepts command.')+tick('announced','Change announced to crews and FireCom.'),'Record and continue');
   case 'support':return form('757 is K2',
    hint('Driver, crew and officer have separate roles. Who will cover the pump, BA emergencies and any unseen sectors?')+
    (s.wild?'':select('eco','Entry Control Officer',{'':'Keep current arrangements',Pending:'Ask driver to take over',...(ops.eco?{Confirmed:'Confirm handover accepted'}:{})},ops.eco))+
    grid(choose('sector','Officer role',['OIC Fire Attack','OIC Sector 1','OIC Sector 2','OIC Sector 3','OIC Sector 4','Safety Officer'],ops.roles.sector),
     select('assignment','757 crew',{'':'Hold current task',observe:'Check and report',supply:'Establish water',...(s.wild?{}:{extend:'Extend delivery, then BA cover',control:'Prepare BA cover',protect:'Monitor · protect S'+s.site.exposureSector})}))+
    select('sectorNo',s.wild?'Task location':'Location · monitor fixed at S'+s.site.exposureSector,choices([1,2,3,4]))+
    (s.wild?'':hint('The exercise approximates a monitor with one exterior line. Report the effect and check who covers BA emergencies.'))+
    memo('message','Radio reply','Priorities, limits and reporting…')+voice('message')+
    tick('accepted','Officer accepted the role.')+(s.crew[2].job?tick('revise','Replace the current crew assignment.'):'')+
    hint('ECO · '+esc(ops.eco||'Unchanged')+' · Accepted role · '+esc(ops.roles.accepted||'None')),'Send to 757');
   case 'closing':return form('Message to FireCom',select('status','Message',choices(['Progress','Stop']))+memo('message','Current situation and remaining work','','','required')+voice('message'),'Transmit');
  }
 }
 function review(s){
  if(!s.ops)return '';
  const entries=summary(s,H.clock);
  const alarm=s.ops.alarms[0];
  return `<section class="card"><h2>FireCom and command</h2>
  <p>${entries.map(x=>esc(x)).join('<br>')}</p>
  ${locations(s)}
  <p>Alarm ${s.ops.alarm} · ${total(s,'pumps')} pumps attached or requested. ${s.ops.working==null?'':'Working fire recognised '+H.clock(s,s.ops.working)+'.'} ${alarm?'First escalation '+H.clock(s,alarm.t)+'.':''}</p>
  ${s.crew[2].here?'<p>757 · '+(s.wild?'':'ECO '+esc(s.ops.eco||'not recorded')+' · ')+'Officer role '+esc(s.ops.roles.accepted||'unconfirmed')+'</p>':''}
  <details><summary>Compare the three crew briefs</summary>
  ${['routeBrief','cabBrief','plan'].map((id,i)=>{const x=s.ops.briefs[id];return '<p><b>'+['En route','In the cab','Action plan'][i]+'</b> · '+(x?H.clock(s,x.t)+' · '+esc(x.text):'Not recorded')+'</p>'}).join('')}</details>
  ${s.ops.emergencies.map(m=>'<p>Mayday · '+H.clock(s,m.t)+' · '+(m.complete?'Concluded':'Review required')+'</p>'+Object.entries(responses).map(([id,label])=>hint((m.actions[id]==null?'Missing':H.clock(s,m.actions[id]))+' · '+label)).join('')).join('')}
  </section>`;
 }
 return {prep,banner,radio,command,show,locations,review,statuses};
}
