import {operations} from './operations.mjs';
import {responses} from '../workflows/FENZ/command.mjs';
import {coverage} from '../workflows/FENZ/evaluate.mjs';
import {summary as radioSummary} from '../workflows/FENZ/reporting.mjs';
import {presets} from '../scenarios/presets.mjs';
import {walkView} from '../core/observations.mjs';
import {simulator} from '../core/incident.mjs';
import {catalogue as kit} from '../equipment/catalogue.mjs';
import {artwork} from '../graphics/art.mjs';
import {mount} from '../graphics/walk.mjs';
import {policy} from '../workflows/FENZ/practice.mjs';
import {gridView,measures,matches,plots} from './review.mjs';
import {lineControls,lineReport} from './controls.mjs';

(()=>{
const wild=new URLSearchParams(location.search).get('scene')==='vegetation';
const title=wild?'Vegetation fire':'Residential fire',H=simulator(wild),HouseArt=artwork(H);
document.title=title+' · First Due';
let walking=false;
const $=s=>document.querySelector(s),root=$('#work'),modal=$('#panel'),KEY='firstDue.'+H.scene.id+'.3';
Object.assign(icons,{
 map:'<path d="m3 5 6-3 6 3 6-3v17l-6 3-6-3-6 3ZM9 2v17M15 5v17"/>',
 water:'<path d="M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13Z"/>',
 wind:'<path d="M2 8h11a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M2 16h7a3 3 0 1 1-3 3"/>',
 plus:'<path d="M4 12h16M12 4v16"/>',
});
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const b=(k,label,ico='',css='soft',value='',attrs='')=>`<button type="button" class="${css}" data-run="${k}" data-val="${esc(value)}" ${attrs}>${ico?icon(ico,18):''}${label}</button>`;
const grid=(...a)=>'<div class="grid">'+a.join('')+'</div>';
const row=(...a)=>'<div class="hrow">'+a.join('')+'</div>';
const cap=(t,ic='')=>`<div class="hc">${ic?icon(ic,17):''}${t}</div>`;
const stamp=ms=>new Date(ms).toLocaleString('en-NZ',{dateStyle:'medium',timeStyle:'short'});
const opt=(opts,val)=>Object.entries(opts).map(([key,x])=>`<option value="${esc(key)}" ${String(val)===key?'selected':''}>${esc(x)}</option>`).join('');
const choices=a=>Object.fromEntries(a.map(x=>[x,x]));
const select=(k,title,opts,val,attrs='')=>`<label class="fld">${title}<select id="${k}" name="${k}" ${attrs}>${opt(opts,val)}</select></label>`;
const tick=(k,title,yes=false)=>`<label class="htick"><input type="checkbox" name="${k}" id="${k}" ${yes?'checked':''}>${title}</label>`;
const memo=(k,label,ph='',val='',req='')=>`<label class="fld">${label}<textarea name="${k}" id="${k}" rows="2" maxlength="700" placeholder="${esc(ph)}" ${req}>${esc(val)}</textarea></label>`;
const ico=(name,label)=>`<span class="ic">${icon(name,17)}${label}</span>`;
const hint=t=>'<p class="muted">'+t+'</p>';
const submit=(t,ic='check')=>`<button type="submit" class="primary commit">${icon(ic,19)}${t}</button>`;
const ops=operations({H,esc,b,grid,row,cap,hint,select,tick,memo,submit,choices,voice,panel,taskButton});
let db={cfg:{...H.defaults},locks:[],mentor:true,pace:0,history:[],active:null},storage=true;
try{Object.assign(db,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{storage=false}
db.cfg={...H.defaults,...db.cfg};
let s=null,view=1,tab='crew',map=false,zoom=1,play=0,review=null,spot='Near side',tickTimer,noticeTimer,mic=null,voiceID='',coachOff=-1;
let initialMentor=true,activeKey='',loose=null;
Turnout.bind(root);
const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;
function toast(t){$('#notice').textContent=t;$('#notice').className='on';clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').className='',4600)}
function persist(){
 try{localStorage.setItem(KEY,JSON.stringify(db))}catch{if(storage)toast('Storage full or unavailable. This session will stay in this tab only.');storage=false}
}
function record(){return {cfg:s.cfg,policy:s.policy,versions:s.versions,mentor:initialMentor,id:activeKey,inputs:s.inputs}}
function playRecord(r){
 try{return H.replay(r.cfg,r.mentor,r.inputs,r.policy,r.versions)}
 catch(err){panel('Recording unavailable',hint('This recording needs its original simulation revision. Your saved entry has been kept.'));return null}
}
function saveActive(){db.active=record();persist()}
function focusTop(){scrollTo(0,0);root.focus({preventScroll:true})}
function stopVoice(){const r=mic;mic=null;if(r)try{r.abort()}catch{};window.speechSynthesis?.cancel()}
function panel(title,content,form='',wide=false){
 stopVoice();modal.className=wide?'wide':'';
 modal.innerHTML=`<div class="dialoghead"><h2 id="paneltitle">${title}</h2>${b('dismiss','','close','light','','aria-label="Close"')}</div><${form?'form':'div'} class="inside" data-form="${form}">${content}</${form?'form':'div'}>`;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function close(){stopVoice();if(modal.open)modal.close()}
modal.addEventListener('close',stopVoice);
function say(text){
 if(!window.speechSynthesis)return toast('Use the written report. Audio is unavailable in this browser.');
 stopVoice();let u=new SpeechSynthesisUtterance(text);u.lang='en-NZ';u.rate=.94;u.onerror=e=>{if(e.error!=='canceled'&&e.error!=='interrupted')toast('Audio unavailable. The report is shown in full.')};speechSynthesis.speak(u)
}
function header(inRun=false){
 $('#toptools').innerHTML=(inRun?b('home','Save & exit','pause','light'):b('log','Training log','log','light'))+b('guide','<span>Help</span>','help','light','','aria-label="How to play"');
}
function setPace(n){
 play=n;clearInterval(tickTimer);
 if(n)tickTimer=setInterval(()=>{
   if(!s||document.hidden||s.phase!=='scene')return;
   const old=s.alerts.length;
   H.act(s,{kind:'wait',ticks:1});saveActive();
   if(s.incident&&!s.incident.ack&&s.alerts.length>old){close();setPace(0)}
   renderLive();
 },10000/n)
}
function home(){
 close();s=null;review=null;setPace(0);header();focusTop();
 if(location.hash)history.replaceState(null,'',location.pathname+location.search);
 root.innerHTML=`<div class="landing">
 <nav class="scenechoose" aria-label="Fire simulator"><a aria-current="${!wild}" href="house.html">${icon('fire',18)} Residential</a><a aria-current="${wild}" href="house.html?scene=vegetation">${icon('tree',18)} Vegetation</a></nav>
 ${db.active?`<div class="resume"><div>${icon('pause')}<span><b>Exercise in progress</b><small>${esc(db.active.cfg.site)} · ${db.active.inputs.length} recorded actions</small></span></div>${b('resume','Resume','play','primary')}</div>`:''}
 <div class="cover">${ResponseView.cover('cover-bay')}
 <div class="covercopy">${cap('On station · v4.0','bay')}<h1>${title}</h1>
 <p>${wild?'Read the wind and terrain, track a moving fire front and manage limited water.':'Walk around the house in 3D, direct your crews and see the effect of each decision.'}</p>
 ${row(b('start','Receive turnout','play','primary big'),b('blind','Surprise me','dice','soft big'))}
 </div></div>
 <div class="setuprow"><section class="card">
 ${cap('Exercise settings','settings')}
 <div class="modegrid">${select('level','Difficulty',choices(H.fields.level.slice(1)),db.cfg.level)}
 ${select('pace','Clock',{0:'Learning',1:'Real time',4:'4× speed'},db.pace)}
 <button id="mentorPill" class="mentog" data-run="toggle" aria-pressed="${db.mentor}">Mentor <i></i></button></div>
 <p class="muted" id="paceinfo"></p>${tick('extended','Include additional handover practice',db.extended)}
 </section>
 <section class="card">${cap('Scene conditions','wind')}<h2 class="weatherline">${esc(db.cfg.site)} · ${esc(db.cfg.start)} &nbsp; ${db.cfg.sky} · ${db.cfg.speed==='Calm'?'Calm':db.cfg.speed+' from '+db.cfg.wind}</h2>
 ${row(b('config','Customise','settings'),b('roll','Randomise unlocked','dice','light'))}
 </section></div>
 <div class="smallinfo">${icon('dice',18)} Surprise me hides all incident settings until the debrief. Clock and mentor preferences stay as selected.</div>
 <div class="smallinfo limits">${icon('book',18)}<span>Fictional exercise. Estimated fire behaviour and flows. Use current FENZ training for operational decisions.</span>${wild?'':'<a href="v2.html">Previous version & saves</a>'}</div>
 ${!storage?hint('Storage unavailable. Progress stays in this tab only.'):''}</div>`;
 paceNote();
}
function paceNote(){const e=$('#paceinfo');if(e)e.textContent=(!db.pace?'Actions advance the clock. Take time to think.':'Time runs continuously on scene until paused.')+(db.mentor?' Mentor gives feedback after decisions.':' Feedback waits for the debrief.')}
function config(){
 let d=db.cfg;
 panel('Scene conditions',hint('Choose your own conditions. Lock any value to keep it when you randomise the others. Surprise me overrides all locks.')+
 select('scenario','Practice scenario',{'':'Custom conditions',...choices(Object.keys(presets(wild)))},'')+
 hint('Apply a scenario to unlocked fields. Your choice of location stays the same.')+
 '<div class="options">'+Object.entries(H.fields).map(([k,f])=>`<div class="lockrow">${k==='start'?`<label class="fld">Turnout time<input required id="start" name="start" type="time" value="${d.start}"></label>`:select('opt'+k,f[0],choices(f.slice(1)),d[k],`data-param="${k}"`)}
 <label class="lockbox" title="Lock ${f[0]}"><input type="checkbox" aria-label="Lock ${f[0]}" name="lock${k}" ${db.locks.includes(k)?'checked':''}>${icon('lock',17)}</label></div>`).join('')+'</div>'+
 hint('Easy keeps conditions steady. Medium introduces a change. Hard can interrupt supply or trigger crew distress during a building search. Fire behaviour always depends on the physical conditions.')+
 row(b('reroll','Randomise unlocked','dice'),b('reset','Reset','','light'),submit('Save conditions')),'config',true)
}
function fromConfig(){
 const f=new FormData(modal.querySelector('form'));const cfg={},locks=[];
 for(const k in H.fields){cfg[k]=f.get(k==='start'?'start':'opt'+k);if(f.has('lock'+k))locks.push(k)}
 return {cfg,locks}
}
function setup(kind){
 if(db.active)return panel('Replace the paused exercise?',hint('Starting a new turnout replaces your unfinished exercise. Completed debriefs stay in the training log.')+row(b('resume','Resume instead'),b('replace','Replace & start','play','primary',kind)));
 begin(kind)
}
function begin(kind){
 const cfg=kind==='blind'?H.randomise(db.cfg):{...db.cfg};
 cfg.seed=crypto.getRandomValues(new Uint32Array(1))[0];
 enter({id:Date.now(),cfg,mentor:db.mentor,policy:policy(wild,db.extended),inputs:[]});
}
function enter(rec){
 // Upgrade a resumed run or fork. Completed 3.x logs still replay with their saved rubric.
 if(rec.policy&&!rec.policy.reporting){
  rec={...rec,policy:policy(wild,!!rec.policy.checks.followup)};
  toast('Resumed with the new workflow. Review any checks that were previously combined.');
 }
 const next=playRecord(rec);if(!next)return;
 close();initialMentor=rec.mentor;activeKey=rec.id;s=next;walking=false;
 spot=next.park||next.ops.provisional||'Near side';tab='crew';view=s.place||1;map=false;zoom=1;review=null;coachOff=s.feedback.length-1;
 header(true);setPace(0);saveActive();focusTop();draw()
}
function controls(){
 return '<div class="runtools">'+b('timeline','Log','log','light')+b('mentor','Mentor <i></i>','','mentog','',`aria-pressed="${s.mentor}"`)+'</div>'
}
function top(){
 const context=s.phase==='scene'?esc(s.site.street):title;
 return ResponseView.header(s.phase,context,H.clock(s),controls())
}
function draw(){
 if(s.phase==='done')return finish();
 if(s.phase==='scene')return live();
 const first=s.phase==='turnout';
 const form=`<div id="mentorzone">${feedback()}</div>
  <form class="card prep" data-form="${first?'mobile':'arrive'}">${ops.prep(s,first)}</form>`;
 if(first){
  const callout=Turnout.render({lines:s.dispatch.split('\n'),started:activeKey,time:s.cfg.start,
   kind:wild?'wild':'home',crew:s.cfg.crew==='Officer + 5'?5:3,live:true});
  root.innerHTML=`<div class="turnout-layout">${callout}
   <section class="turnout-station" tabindex="-1" aria-label="On station">
    ${ResponseView.stationHeader(H.clock(s),s.wild,top())}
    <div class="wx">${weather()}</div>${form}
   </section></div>`;
 }else{
  const view=ResponseView.dispatch(s.phase,H.clock(s),s.wild,s.cfg.sky,
   esc(s.site.address),esc(s.ops.approach),b('read','Listen','sound','light'),weather());
  root.innerHTML=top()+`<div class="board">${view}<div>${form}</div></div>`;
 }
 for(const [name,value] of Object.entries(s.ops.draft||{})){
  const input=root.querySelector('.prep')?.elements.namedItem(name);
  if(input)input.value=value;
 }
}
function weather(){return ico('wind',s.cfg.speed==='Calm'?'Calm':s.cfg.speed+' from '+s.wind)+ico('eye',s.cfg.sky)+ico('crew',s.cfg.crew)}
function feedback(){
 if(!s.mentor)return '';
 const end=s.feedback.at(-1);
 const current=s.feedback.slice(coachOff+1).filter(a=>a.shown&&a.t===end?.t);
 const f=current.find(a=>a.kind==='fix')||current.find(a=>a.kind==='ask')||current.at(-1);if(!f?.shown||s.feedback.length<=coachOff+1||s.incident&&!s.incident.ack)return '';
 return `<div class="coach ${f.kind}"><div class="between">${cap('Mentor · '+({good:'Reinforce',ask:'Consider',fix:'Correction'})[f.kind],'bulb')}${b('hidecoach','','close','bare','','aria-label="Hide feedback"')}</div><p>${esc(f.text)}</p></div>`
}

function age(t){return s.t===t?'Just now':H.duration(s.t-t)+' ago'}
function live(){
 root.innerHTML=top()+
 '<div id="urgent" aria-live="assertive"></div><div class="board"><div class="visual"><section class="card sceneview" id="viewport"></section><div id="lastmsg" aria-live="polite"></div></div><div class="desk"><div id="mentorzone" aria-live="polite"></div><section class="card instruments"><div id="tabs"></div><div id="command"></div></section></div></div><div id="clocktray"></div>';
 renderLive(true)
}
function viewport(force){
 let o=walking&&wild?walkView(s):s.views[view-1],r=s.reports[view-1],here=view===s.place;
 let target=$('#viewport');
 if(!target)return;
 const caption=map?'Scene map':!s.park&&!walking&&here&&view===1?'First look · From the cab':walking?'3D walk':'Sector '+view+' · '+H.sectors[view-1];
 const media=walking&&!map?`<div class="walker"><div class="elevation"><canvas tabindex="0" id="walkscene" width="836" height="470" aria-label="3D perimeter walk. WASD moves, left and right arrows turn."></canvas><output class="filmchip current"></output></div>
 <div class="motion">${[['arrowleft','Turn left'],['a','Left'],['w','Walk'],['s','Back'],['d','Right'],['arrowright','Turn right']].map(([v,l])=>'<button type="button" class="soft" data-motion="'+v+'">'+l+'</button>').join('')}</div>
 <small>Drag to look. Hold controls or use WASD and arrow keys. Walking advances time.</small></div>`:
 map?`<div class="mapScroll">${HouseArt.map(s,view,zoom)}</div>
 <div class="controlsmap">${b('zoom',zoom===1?'Zoom in':'Reset zoom','focus','light')}${b('mark','Mark S'+view,'pin','light')}${b('move','Move pump','car','light')}</div>`:
 o?`<div class="elevation"><canvas id="plate" role="img" aria-label="${esc(o.info)}" width="836" height="470"></canvas><span class="filmchip ${here?'current':''}">${here?'Live view':'Last seen · '+H.clock(s,o.t)}</span></div>`:
 `<div class="unseen">${icon('eye',36)}<h2>Outside your view</h2><p>You’re at Sector ${s.place}. Walk to a safe viewpoint or ask a crew to report.</p></div>`;
 if(force||!$('#obs')||map){
  const [x,y]=[$('.mapScroll')?.scrollLeft||0,$('.mapScroll')?.scrollTop||0];
  target.innerHTML=`<div class="vhead"><h2>${caption}</h2><div class="viewactions">${b('walkmode',walking?'Sectors':'3D walk','pin','soft')}${b('map',map?'Sectors':'Map',map?'eye':'map','soft')}</div></div>
   <div class="views">${H.sectors.map((a,i)=>b('sector',`<b>${i+1}</b> ${a}`,'','vtab',i+1,`aria-pressed="${i+1===view}"`)).join('')}</div>
   ${media}<div id="obs"></div>`;
  if(map){$('.mapScroll').scrollLeft=x;$('.mapScroll').scrollTop=y}
  else if(walking)mount($('#walkscene'),()=>[s,walkView(s),true],HouseArt,move3);
  else if(o&&wild)mount($('#plate'),()=>[s,s.views[view-1],here],HouseArt);
  else if(o)HouseArt.animate($('#plate'),()=>[s.views[view-1],s,here]);
 }
 const dist=Math.abs(view-s.place),sec=Math.min(dist,4-dist)*(wild?70:30);
 if(o&&$('#plate'))$('#plate').setAttribute('aria-label',o.info);
 const active=r&&(!o||r.t>o.t||r.t===o.t&&r.alternative);
 $('#obs').innerHTML=(map?`<p class="muted">Officer S${s.place} · Pump ${s.park.toLowerCase()||'position pending'} · H hydrant. Tap a sector to inspect it.</p>
 ${ops.locations(s)}${b('location','Update location','pin','light')}<div class="mapreports">${H.sectors.map((label,i)=>{const r=H.latest(s,i+1);return '<span>S'+(i+1)+' · '+(coverage(s,i)==='Checked'?(i+1===s.place?'Live':(r.who?'Radio ':'Seen ')+H.clock(s,r.t)):coverage(s,i))+'</span>'}).join('')}</div>
 ${s.crew.map((c,i)=>c.job&&c.place?'<p>'+(i?i:'D')+' · '+c.name+' assigned to S'+c.place+'</p>':'').join('')}
 ${Object.entries(s.marks).map(([n,m])=>m?'<p>S'+n+' · '+esc(m)+'</p>':'').join('')}`:
 `<div class="wx">${ico('wind',s.cfg.speed==='Calm'?'Calm':s.cfg.speed+' from '+s.wind)}${ico('eye',s.cfg.sky)}
 ${ico('clock',here?'Now':active?'Report · '+age(r.t):o?age(o.t):'Unseen')}</div>
 ${active?'<p><b class="reportlabel">Radio · '+esc(r.who)+' · '+H.clock(s,r.t)+'</b> '+esc(r.info)+'</p>':o?'<p id="viewInfo">'+o.info+'</p>':''}
 ${['Stale','Restricted'].includes(coverage(s,view-1))?'<p class="amber">'+coverage(s,view-1)+' view · check another source.</p>':''}
 ${s.marks[view]?'<p class="amber">Marked · '+esc(s.marks[view])+'</p>':''}`)+
 (!here?row(b('walk','Walk to S'+view+' · '+sec+'s','pin'),b('observe','Request report','radio','light')):'')
}
let checkpoint=0;
function move3(action){
 if(!walking||map||s?.phase!=='scene'||modal.open)return;
 const old=s.place,t=s.t;
 H.act(s,{...action,live:!!play});
 if(s.incident&&!s.incident.ack)setPace(0);
 view=s.place;
 if(view!==old||s.t!==t){
  for(const b of document.querySelectorAll('.vtab'))b.setAttribute('aria-pressed',Number(b.dataset.val)===view);
  renderLive(false);saveActive();
 }else{
  if(wild){
   const caption=$('#viewInfo'),info=walkView(s).info;
   if(caption&&caption.textContent!==info)caption.textContent=info;
  }
  if(++checkpoint%16===0)saveActive();
 }
}
function job(c){
 const j=c.job;if(!j)return 'Available';
 return (H.tasks[j.task]||({standby:'BA cover',distress:'Mayday'})[j.task])+' · S'+j.num+' · '+(j.dry?'No flow':j.start>s.t?'Setting up':j.end?H.duration(j.end-s.t)+' left':'Committed')
}
function crewPanel(){
 return '<div class="statbar">'+ico('water',s.water?'Feed '+kit.supplies[s.water]+' L/min':s.tank?'Tank only':'No flow')+ico('crew',s.people)+'</div>'+lineReport(s)+b('pump','Pump & water','water','light')+
 s.crew.map((c,i)=>{const attached=s.ops.units.find(u=>u.crew===i),eta=attached?.due;
  if(!c.here&&!eta)return '';
  return b('order',`<span><b>${c.name}</b><small class="${c.job?'':'ready'}">${c.here?esc(job(c)):esc(attached.status)+' · '+H.duration(eta-s.t)}</small></span>${icon(c.job?'settings':c.here?'plus':'clock',18)}`,'','person',i,c.here?'':'disabled')
 }).join('')+
 (s.crew[2].here?b('support','Reply to 757 · K2','radio','action'):'')+
 '<div class="cmdpair">'+b('order','Give order','mic','primary')+b('resource','Resources','plus')+'</div>'+
 (s.tanker?hint('Water carrier ETA '+H.duration(s.tanker-s.t)):'')
}
function taskButton(k,label,done,ic){return b(k,label,done?'check':ic,'action'+(done?' complete':''))}
function panelBody(){
 const o=s.office;
 if(tab==='crew')return crewPanel();
 if(tab==='cmd')return ops.command(s);
 if(tab==='radio')return ops.radio(s);
  return `<h2>Make safe</h2>${hint('Coordinate remaining work before handing over. You decide when to finish.')}${[['verify',wild?'Account for people':'Confirm residents',s.people==='Accounted for'||s.people==='With ambulance'],['cordon','Control public access',o.cordon],...(wild?[]:[['isolate','Arrange isolation',o.power]]),['heat','Check residual heat',o.heat]].map(([k,title,done])=>b('assign',title,done?'check':'crew','action'+(done?' complete':''),k)).join('')}${taskButton('account','Crew accountability',o.accounted,'crew')}
 ${taskButton('closing','FireCom progress or stop',o.closing,'radio')}
 ${b('handover','Handover & finish','note','primary commit')}`
}
function renderLive(force=false){
 if(!s||s.phase!=='scene'||!$('#command'))return;
 $('#ctime').textContent=H.clock(s);
 const alert=s.alerts.at(-1);
 $('#urgent').innerHTML=s.mayday?
 `<div class="alarm">MAYDAY · ${s.crew[s.mayday.id].name}, S${s.mayday.num}${s.mayday.recovered?' · Recovered':''}${b('emergency','Respond','radio','soft')}</div>`:
 alert?`<div class="alarm">${esc(alert.msg)}${b('review','Reassess','focus','soft')}</div>`:'';
 viewport(force);
 const last=s.log.at(-1);
 $('#lastmsg').innerHTML=`<div class="bulletin"><div class="between">${cap(esc(last.from)+' · '+H.clock(s,last.t),'radio')}${b('read','Listen','sound','light')}</div><p>${esc(last.msg)}</p></div>`;
 $('#mentorzone').innerHTML=ops.banner(s)+feedback();
 const a=document.activeElement;
 const active=a?.closest('#command, #clocktray, #tabs')?{k:a.dataset.run,v:a.dataset.val}:null;
 if(force||!$('.htab'))$('#tabs').innerHTML=Object.entries({crew:'Crews',cmd:'Command',radio:'Radio',end:'Close'}).map(([k,t])=>b('tab',t,'','htab',k,`aria-pressed="${tab===k}"`)).join('');
 $('#command').innerHTML=panelBody();
 $('#clocktray').innerHTML=`<div class="trayinner">
 <div class="pace">${b('speed',play?play+'× live':'Action time',play?'pause':'clock','bare')}<span>+${H.duration(s.t)}</span></div>
 ${b('wait','+30 s','','soft',3)}${b('wait','+2 min','','soft',12)}${b('quickmap',map?'View':'Map',map?'eye':'map','soft')}
 ${b('quickorder','Order','mic','primary')}
 </div>`;
 if(active)document.querySelector(`[data-run="${active.k}"][data-val="${active.v}"]`)?.focus({preventScroll:true});
}
function execute(a,force=true){
 const preserve=s.phase!=='scene'&&!['mobile','arrive'].includes(a.kind);
 if(preserve){
  const draft=Object.fromEntries(new FormData(root.querySelector('.prep')));
  H.act(s,{kind:'draft',draft,spot});
 }
 close();H.act(s,a);saveActive();
 if(preserve)toast(s.log.at(-1).msg);
 if(a.kind==='arrive'){view=1;tab='radio';map=false;setPace(db.pace);focusTop()}
 if(a.kind==='walk'){map=false;walking=false;view=s.place}
 if(a.kind==='order')tab='crew';
 if(a.kind==='radio')tab=a.type==='Arrival'&&!s.office.cabBrief||!s.park?'radio':'crew';
 if(a.kind==='cabBrief')tab='crew';
 if(s.incident&&!s.incident.ack)setPace(0);
 if(s.phase==='done')return finish();
 if(s.phase==='scene'&&$('#command'))renderLive(force||a.kind==='position');
 else draw()
}
function voice(k){
 return `<div class="vcontrols">${b('voice','Speak','mic','soft',k)}
 <span class="dictate" role="status">${Rec?'Tap to speak or hold while talking. Check before sending.':'Voice unavailable here. Type or use touch controls.'}</span></div>
 ${Rec?'<small class="vsmall">Your browser may send speech to its recognition service. Use fictional details.</small>':''}`
}
function showDictation(e,t){e.parentElement.querySelector('.dictate').textContent=t}
function beginMic(el){
 if(mic){mic.stop();return}
 if(!Rec){showDictation(el,'Use keyboard dictation, type or select the fields.');return}
 stopVoice();
 let rec=new Rec();mic=rec;voiceID=el.dataset.val;
 const field=$('#'+voiceID),existing=voiceID==='phrase'?'':field.value.trim();
 rec.lang='en-NZ';rec.continuous=false;rec.interimResults=true;
 let fault=false;
 rec.onresult=ev=>{
   if(mic!==rec)return;
   const text=Array.from(ev.results,x=>x[0].transcript).join(' ');
   field.value=(existing?existing+' ':'')+text;
   if(voiceID==='phrase'&&ev.results[ev.results.length-1].isFinal)fillOrder(field.value)
 };
 rec.onerror=()=>{if(mic===rec){fault=true;showDictation(el,'Could not hear you. Check permission or use the fields below.')}};
 rec.onend=()=>{if(mic===rec){mic=null;el.innerHTML=icon('mic',18)+'Speak';if(!fault)showDictation(el,'Check the wording and fields before sending.')}};
 try{rec.start();showDictation(el,'Listening… Tap again to stop.');el.innerHTML=icon('stop',18)+'Stop'}
 catch{mic=null;showDictation(el,'Speech unavailable. Use the fields.')}
}
function fillOrder(text){
 const out=H.parse(text);$('#phrase').dataset.parsed=text;let edits=0,absent=false;
 for(let [k,v] of Object.entries(out)){
  const el=modal.querySelector('#'+k);if(!el)continue;
  if(Array.from(el.options).some(x=>x.value===String(v)&&!x.disabled)){el.value=v;if(k==='branch')el.dispatchEvent(new Event('change',{bubbles:true}));edits++}
  else absent=true
 }
 $('#heard').textContent=(absent?'Requested resource unavailable. ':'')+(edits?edits+' fields matched. Check all fields, including any that stayed unchanged.':'No match. Set the fields below.');
 orderWarning()
}
function orderWarning(){
 const c=s.crew[+$('#crew').value],k=$('#task').value;
 $('#entryBox').hidden=k!=='search';
 $('#lineControls').hidden=!['attack','protect'].includes(k);
 $('#jobnote').textContent=c?.job?'Current task · '+job(c)+'. Sending a new task replaces this one.':c&&c.name==='Driver'&&['attack','protect','search','control','rescue'].includes(k)?'A separate team will be needed for this task.':'';
}
function orderPanel(id='',k='observe'){
 if(!s.crew.some(c=>c.here))return panel('Crews responding',hint('No pump crew on scene yet. Review ETA and urgent needs.')+b('resource','Resources','plus'));
 let idx=id!==''?+id:s.crew.findIndex((c,i)=>i&&c.here&&!c.job);
 if(idx<0)idx=s.crew.findIndex((c,i)=>i&&c.here&&c.job?.task!=='distress');
 if(idx<0)idx=s.crew.findIndex(c=>c.here);
 const candidates=Object.fromEntries(s.crew.map((c,i)=>[i,c.here?c.name+(c.job?' · busy':''):null]).filter(x=>x[1]));
 panel('Give a crew order',`<label class="fld">Spoken or typed order<input id="phrase" autocomplete="off" placeholder="Second crew, check Sector 3 from outside…" maxlength="400"></label>
 <div class="orderbar">${b('voice','Speak','mic','soft','phrase')}${b('match','Use wording','','light')}<span class="dictate" role="status">${Rec?'Tap or hold Speak. Browser speech services may process audio.':'Voice unavailable. Type or use touch.'}</span></div>
 <div id="heard" class="muted" role="status">Check the fields before sending.</div>
 ${grid(select('crew','Crew',candidates,idx),select('num','Location',Object.fromEntries(H.sectors.map((x,i)=>[i+1,'S'+(i+1)+' · '+x])),view))}
 ${select('task','Task',H.tasks,k)}
 <div id="entryBox" hidden>${tick('entry','Entry authority confirmed after checking conditions, BA readiness and cover.')}</div>
 ${lineControls(s.crew[idx].job?.line,{grid,select,choices})}
 <p class="amber" id="jobnote"></p>
 ${grid(select('limit','Limits',H.limits,0),select('report','Report',H.reports,0))}
 ${submit('Send order','radio')}`,'order');
 orderWarning()
}
function arrivalForm(){
 panel('Arrival status',hint('Send the status that fits your first view. Pass urgent needs separately.')+
 select('code','Status',choices(s.policy.arrivalCodes),'Voice update only')+ops.statuses(s)+
 memo('message','Voice message','771, '+s.site.street+'…')+voice('message')+submit('Transmit','radio'),'arrival');
}
function handover(){
 panel('Handover & crew readiness',hint('Record who accepts responsibility and how any remaining work will be managed. You can finish with outstanding risks. They will appear in the debrief.')+
 select('owner','Acceptance confirmed by',{'':'No one confirmed','Investigator':'Investigator','Occupier':'Occupier','Responsible agency':'Responsible agency'},'')+
 memo('handover','Site handover','Remaining hazards, restrictions, rechecks and who accepts…')+voice('handover')+
 Object.entries(s.policy.checks).map(([k,label])=>tick(k,label)).join('')+
 select('ready','Return to readiness',choices(['Not ready','Ready']))+
 memo('followupNote','Hot debrief and follow-up','What to repeat or change? Who will follow up?')+
 submit('End exercise & debrief','check'),'close')
}

function logList(events){
 return '<div class="logbook">'+events.map(e=>`<article><small class="${e.urgent?'amber':''}">${H.clock(s,e.t)} · ${esc(e.from||'Fire development')}</small><p>${esc(e.msg)}</p></article>`).join('')+'</div>'
}
function finish(){
 setPace(0);const rec={...record(),ended:Date.now(),habit:'',gaps:H.gaps(s).length,habits:s.habits};
 db.history=[rec,...db.history].slice(0,30);db.active=null;persist();debrief(rec)
}
function trainingLog(){
 close();setPace(0);s=null;header();focusTop();
 const tally={};
 for(const rec of db.history.slice(0,10))for(const [name,h] of Object.entries(rec.habits)){
   const a=tally[name]??={count:0,miss:0};a.count++;if(h.gap)a.miss++
 }
 let common=Object.entries(tally).filter(([,v])=>v.miss>=2).sort((a,b)=>b[1].miss-a[1].miss);
 root.innerHTML=`<div class="rev"><div class="between"><h1>${title} log</h1>${b('home','Setup','settings')}</div>
 ${hint('Up to 30 debriefs on this browser. Use fictional details only.')}
 ${common.length?'<div class="card"><h2>Recurring practice points</h2>'+common.slice(0,4).map(([n,x])=>'<p>'+esc(n)+' · '+x.miss+' runs to revisit in the last '+Math.min(db.history.length,10)+'</p>').join('')+'</div>':''}
 ${db.history.length?db.history.map((r,i)=>b('openlog',`<span><b>${stamp(r.ended)} · ${r.cfg.level}</b><small>${r.gaps} outstanding items${r.habit?' · '+esc(r.habit):''}</small></span>`,'log','past',i)).join(''):'<div class="card">No completed exercises yet.</div>'}</div>`
}
function rewindLabel(a){
 if(a.kind==='pressure')return 'Pump · '+a.value+' kPa';
 if(a.kind==='order')return s.crew[a.crew].name+' · '+H.tasks[a.task]+' · S'+a.num+(a.flow&&['attack','protect'].includes(a.task)?' · '+a.flow+' L/min':'');
 return ({walk:'Observe S'+a.num,review:'Reassess',plan:'Brief plan',radio:a.type,arrive:'First look',position:'Position · '+a.park,cabBrief:'Cab brief',resources:'Alarms and resources',support:'757 reply',witness:'Witness questions',location:'Location update',alternative:'Sector report',closing:'Final traffic',relief:'Transfer command',request:'Request '+(a.key==='extra'?'pump':'water carrier'),mobile:'Make mobile',close:'Handover',account:'Account for crews',withdraw:'Withdraw',emergency:'Mayday response',mark:'Mark S'+a.num,repark:'Reposition pump'})[a.kind]||a.kind
}
function truthFrame(i){
 const m=s.trail[i];
 if(wild)return cap('Fire perimeter · '+H.clock(s,m.t),'clock')+measures(m,true)+gridView(s.site,m);
 return cap('Inside the house · '+H.clock(s,m.t),'clock')+measures(m,false)+
 '<div class="floor">'+[3,2,4,0,1].map(k=>{
  let [f,sm,h,,u,l,height,oxygen]=m.r[k];return `<div class="room ${k===4?'hall':''}" style="--fire:${f*.70};--haze:${sm*.45}">
  <b>${H.rooms[k]}</b><small>${f>.01?'Burning':h>.35?'Hot':'No flame'} · ${sm>.6?'Dense smoke':sm>.08?'Smoke':'Clear'}</small><small>Upper ${u} °C · Lower ${l} °C<br>Layer ${height} m · O₂ ${oxygen}%</small></div>`
 }).join('')+'</div><div class="street">Front · '+s.site.street+'</div>'
}
function debrief(rec){
 const next=playRecord(rec);if(!next)return;
 close();header();review=rec;s=next;focusTop();
 const options=matches(rec,db.history);
 const gaps=H.gaps(s),f=s.feedback.filter(x=>!x.closing),end=s.trail.length-1;
 root.innerHTML=`<div class="rev">
 <div class="between"><h1>Hot debrief</h1>${b('home','New turnout','radio')}</div>
 <div class="smallinfo">${stamp(rec.ended)} · ${esc(rec.cfg.level)} · ${H.duration(s.t)} elapsed</div>
 <section class="card"><h2>${gaps.length?gaps.length+' outstanding at handover':'Exercise checks complete'}</h2>
 ${gaps.length?'<ul>'+gaps.map(g=>'<li>'+esc(g[2])+'<small class="ref">'+esc(g[3])+'</small></li>').join('')+'</ul>':hint('All tracked checks are recorded. Review the quality of your decisions with an instructor.')}
 ${hint('These checks cover simulated actions only. Free text and spoken reasoning are for your own review.')}
 <label class="fld">One habit for next time<input id="habit" maxlength="220" placeholder="What will you do unprompted next time?" value="${esc(rec.habit)}"></label>
 ${row(b('repeat','Replay same fire','play','primary'),b('export','Save debrief','export'))}
 </section>
 ${ops.review(s)}
 <section class="card"><h2>Compare decisions</h2>
 ${options.length?select('compare','Same starting conditions',{'0':'Show this run',...Object.fromEntries(options.map((r,i)=>[i+1,stamp(r.ended)+' · '+r.inputs.filter(a=>a.kind==='order').length+' orders · '+r.gaps+' gaps']))},1):hint('Replay this fire and change one decision. Finish both runs to compare their curves here.')}
 <div id="curves">${plots(s,options[0]?playRecord(options[0]):null,H)}</div>
 ${hint('Illustrative estimates only. Both curves start at turnout and end at their own handover.')}
 </section>
 <section class="card"><h2>How the fire developed</h2>${hint('Drag to compare hidden conditions with the reports available at the time. Times are simulated.')}
 <div id="frame">${truthFrame(end)}</div>
 <input id="scrub" type="range" min="0" max="${end}" value="${end}" aria-label="Incident time">
 <div class="between"><small>Turnout</small><small>Handover</small></div><div id="known">${known(end)}</div>
 <details><summary>Starting conditions</summary><div class="pairs">${Object.entries(H.fields).map(([k,x])=>'<div>'+x[0]+'<b>'+esc(s.cfg[k])+'</b></div>').join('')}</div></details>
 <details><summary>Revisions & assessment</summary>
 <p>Seed ${s.seed} · ${esc(s.policy.title)}</p>
 <div class="pairs">${Object.entries(s.versions).map(([k,v])=>'<div>'+esc(k)+'<b>'+esc(v)+'</b></div>').join('')}</div>
 ${select('reassess','Review the same decisions against',{saved:'Recorded workflow',current:'Current practice',extended:'Additional handover practice'},'saved')}
 <div id="assessment">${assessment(s.policy)}</div></details>
 <details><summary>Fire timeline</summary>${logList(s.truth)}</details>
 </section>
 <section class="card"><h2>Decision review</h2>${hint('Choose a decision to restart immediately before it. Your original debrief stays here.')}
 <div class="progresslist">${Object.entries(s.habits).map(([label,h])=>`<div><b>${esc(label)}</b><span>${h.good?h.good.helped?'After a prompt':h.gap&&h.gap.time<h.good.time?'Self-corrected':'Independent':'Revisit'}</span></div>`).join('')}</div>
 ${f.map(e=>`<div class="reflection"><small>${H.clock(s,e.t)} · ${e.shown?'Mentor':'For review'}</small><p>${esc(e.text)}</p></div>`).join('')}
 <details open><summary>Replay from a decision</summary>${s.inputs.map((a,i)=>['mentor','wait','move3','draft'].includes(a.kind)?'':b('fork',H.clock(s,a.at)+' · '+esc(rewindLabel(a)),'log','action',i)).join('')}</details>
 <details><summary>All messages</summary>${logList(s.log)}</details>
 </section>
 ${row(b('log','Training log','log'),b('delete','Delete debrief','','light'))}</div>`
}
function assessment(p){
 const misses=new Set(H.gaps(s,p).map(g=>g[5]));
 return '<p>Workflow '+esc(p.revision)+' · '+misses.size+' outstanding. This review leaves the original run unchanged.</p>'+
 p.rules.map(([id,phase,name,expected,ref])=>'<p><b>'+esc(name)+'</b> · '+(misses.has(id)?'Revisit':'Recorded')+'<br>'+esc(expected)+'<small class="ref">'+esc(p.ref[ref])+'</small></p>').join('');
}
function known(i){
 const r=s.log.filter(x=>x.t<=s.trail[i].t).at(-1);
 return r?'<p><b>Last message · '+H.clock(s,r.t)+'</b> '+esc(r.from)+' — '+esc(r.msg)+'</p>':''
}
function exportLog(){
 const text=['First Due • '+title+' exercise',JSON.stringify(s.versions),stamp(review.ended),'Habit to practise — '+review.habit,'',...Object.entries(s.cfg).map(([k,v])=>(H.fields[k]?.[0]||k)+' — '+v),'','Outstanding checks',...H.gaps(s).map(g=>g[2]),'','SITREP review',...radioSummary(s,H.clock),'','Incident log',...s.log.map(e=>H.clock(s,e.t)+' '+e.from+' — '+e.msg),'','Development',...s.truth.map(e=>H.clock(s,e.t)+' '+e.msg),'','Time, kW, L/min, tank L, used L',...s.trail.map(p=>[H.clock(s,p.t),p.hrr,p.flow,p.tank,p.used].join(', ')),'','Decision feedback',...s.feedback.map(e=>H.clock(s,e.t)+' '+e.key+' — '+e.text),'','Training approximation only.'].join('\n');
 const u=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));let el=document.createElement('a');el.href=u;el.download='First-Due-'+H.scene.id+'-'+review.id+'.txt';el.click();setTimeout(()=>URL.revokeObjectURL(u),2000);
}
function fork(i){
 loose={...review,id:Date.now(),inputs:review.inputs.slice(0,i)};
 if(db.active)return panel('Replace the paused exercise?',hint('The unfinished run will be replaced. Your debrief remains available.')+b('acceptfork','Start replay','play','primary'));
 enter(loose)
}
function guide(){
 panel(title+' practice',`<h3>Take command</h3>
 <p>Choose appliances, PPE, crew and access on station. Give the first brief en route. The tablet lets you plan a position. Take a first look, confirm parking, send arrival status and brief immediate tasks. Revisit the brief in Command after size-up. Surprise me hides all starting settings until debrief. In setup, customise and lock particular conditions for a focused drill.</p>
 <h3>On scene</h3><p>Use the four sectors and map. Only your current view is live. A walk takes time. A crew report updates the written evidence. Tap a crew to brief it or replace its task. Reassign or withdraw a committed line when you no longer need it.</p>
 <p>Use Radio for arrival, SITREPs and resources. Command records your plan and risk reviews. Close lets you arrange final checks, hand over or end with outstanding actions.</p>
 <h3>FireCom</h3><p>The standard exercise starts the first report clock on arrival. Allow up to 5 minutes, then up to 30 minutes between reports. A significant change can need an earlier update. Rank and surname open the exercise message. Use a fictional name. Short updates are available after your first report.</p>
 <p>Customise radio conditions to practise MIPS (only on request) or an optional rural Level One hourly follow-up. Mayday actions take priority. Routine reminders pause during the simulated emergency. These are training settings for local review.</p>
 <h3>Resources</h3><p>Ask for a greater alarm when demand outgrows the response. Make specific resources up to a total. Confirm who is on scene before assigning work. Staffing, alarm complements and delays are exercise assumptions. No real notifications are sent.</p>
 <h3>Clock and coaching</h3><p>Action time advances on orders, movement and waits. Tap the clock setting below the scene for continuous time or to pause it. Hiding the app pauses the live clock. Mentor comments follow your decisions. They never block a choice.</p>
 <h3>3D walk and water</h3><p>Choose 3D walk. Drag to turn, then hold Walk, Back, Left or Right. On a keyboard use WASD and the arrow keys. Each 10 m of movement advances 10 seconds in action time. The view is limited to the exterior. Use the sector controls for a timed walk to a fixed viewpoint.</p>
 <p>Order suppression to select a branch, pattern, flow and length. Pump & water changes the simulated pump setting. A committed line keeps flowing until relieved. Equipment and fire calculations use estimates. They are unsuitable for selecting operational settings.</p>
 <h3>Repeat and compare</h3><p>At debrief, replay the same fire or branch from a decision. Complete the second run for aligned graphs. Open Revisions & assessment to review the recorded decisions against another practice checklist.</p>
 <h3>Voice</h3><p>Use a short order with crew, task, sector, limit and report trigger. Check the fields before sending. Voice input depends on browser support. Your browser may use an online speech service. Orders have touch alternatives. Notes are stored on this device.</p>
 <h3>Training limits</h3><p>Fictional site, simplified crew capacity, BA arrangements, fire spread, water use and time. Vegetation spread stops at the mapped boundary. Escaped fire cannot be declared controlled by the model. No operational predictions. Wind and ventilation influence the model. Weather affects visibility. The model does not assess actual safety, voice content, clinical outcomes or competence.</p>
 <p>Exercise timing draws on <a target="_blank" rel="noopener" href="https://www.fireandemergency.nz/assets/Documents/Business-and-Landlords/Building-and-designing-for-fire-safety/F5-03-GD-FFO-on-radio-communications.pdf#page=7">FENZ F5-03, section 4.1</a>, IRG page 75 and Rural Fire Management Handbook section 5.2.1.</p>
 <p>Exercise prompts draw on the Incident Response Guide (2024, pp. 4, 6, 51, 68–74), E3-2 RG (2026, pp. 18–23) and <a href="https://portal.fireandemergency.nz/assets/FENZ-documents/Response-capability/IS1-SOPa-Operational-safety-procedure.pdf" target="_blank" rel="noopener">FENZ operational safety procedure</a>. Use current local instructions and qualified supervision.</p>`)
}
function submitForm(e){
 e.preventDefault();let f=e.target,values=Object.fromEntries(new FormData(f)),key=f.dataset.form;
 if(!key)return;
 if(key==='order'&&$('#phrase').value.trim()&&$('#phrase').dataset.parsed!==$('#phrase').value){fillOrder($('#phrase').value);return}
 if(key==='config'){Object.assign(db,fromConfig());persist();home();return}
 if(mic){stopVoice();const el=f.querySelector('.dictate');if(el)el.textContent='Check the fields, then send again.';return}
 switch(key){
 case 'pump':return execute({kind:'pressure',value:+values.pressure});
 case 'order':return execute({kind:key,entry:!!values.entry,...(['attack','protect'].includes(values.task)?{flow:+values.flow,branch:values.branch,pattern:values.pattern,length:+values.length}:{}),task:values.task,num:+values.num,crew:+values.crew,limit:+values.limit,report:+values.report});
 case 'location':
  if(!values.address.trim()&&!values.sfp.trim()&&!values.clearSfp){$('#address').focus();return toast('Enter a correction or withdraw the previous SFP.')}
  if(values.sfp.trim()&&values.clearSfp){$('#sfp').focus();return toast('Choose a new SFP or withdraw the previous one.')}
  break;
 case 'arrive':return execute({kind:'arrive',...values,provisional:spot});
 case 'resources':
  for(const service of ['Police','Ambulance','Power'])if(values[service]&&!values[service+'Reason']?.trim()){
   $('#'+service+'Reason').focus();return toast('Give a reason for '+service+'.');
  }
  break;
 case 'emergency':return execute({kind:'emergency',...values});
 case 'arrival':case 'sit':
  if(key==='sit'&&!values.message.trim()&&!['height','area','fuel','location','equipment','mode','use'].some(k=>values[k]?.trim())){
   $('#message').focus();return toast('Include a situation update before transmitting.');
  }
  return execute({kind:'radio',type:key==='arrival'?'Arrival':'SITREP',...values,message:[values.code,values.message].filter(Boolean).join(' · ')});
 case 'mark':return execute({kind:'mark',num:view,text:values.text.trim()});
 case 'repark':return execute({kind:'repark',...values});
 case 'plan':case 'review':if(!values.message.trim()){f.querySelector('textarea').focus();return}break
 }
 const action={kind:key,...values};execute(action);
 if(key==='mobile')focusTop();
}
document.addEventListener('submit',submitForm);
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='scrub'){$('#frame').innerHTML=truthFrame(+t.value);$('#known').innerHTML=known(+t.value)}
 if(t.id==='habit'){review.habit=t.value;persist()}
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='scenario'&&t.value){
  const {locks}=fromConfig();
  const preset=presets(wild)[t.value];
  for(const [key,v] of Object.entries({...H.defaults,...preset})){
   if(key!=='site'&&!locks.includes(key))$('#'+(key==='start'?key:'opt'+key)).value=v;
  }
 }
 if((t.dataset.param&&t.dataset.param!=='site'||t.id==='start')&&$('#scenario'))$('#scenario').value='';
 if(t.id==='compare'){
  const other=matches(review,db.history)[+t.value-1];
  $('#curves').innerHTML=plots(s,other?playRecord(other):null,H);
 }
 if(t.id==='extended'){db.extended=t.checked;persist()}
 if(t.id==='reassess')$('#assessment').innerHTML=assessment(t.value==='saved'?s.policy:policy(wild,t.value==='extended'));
 if(t.id==='branch'){
  const flows=kit.branches[t.value].settings;
  $('#flow').innerHTML=opt(choices(flows),flows[Math.floor(flows.length/2)]);
 }
 if(t.id==='pace'){db.pace=+t.value;paceNote();persist()}
 if(t.id==='level'){db.cfg.level=t.value;persist()}

 if(t.id==='format'){
  const short=t.value==='Update';$('#fullReport').hidden=short;
  $('#fullReport fieldset').disabled=short;
 }
 if(['Police','Ambulance','Power'].includes(t.id)){
  $('#'+t.id+'Detail').hidden=!t.checked;
  $('#'+t.id+'Reason').required=t.checked;
 }
 if(t.id==='task'||t.id==='crew')orderWarning()
});
let held=0,suppressClick=0;
document.addEventListener('pointerdown',e=>{
 const el=e.target.closest('[data-run="voice"]');if(!el||mic||!Rec)return;
 held=setTimeout(()=>{held=0;suppressClick=Date.now()+7000;beginMic(el)},320)
});
function release(){
 if(held){clearTimeout(held);held=0}
 else if(suppressClick&&mic){suppressClick=Date.now()+400;try{mic.stop()}catch{}}
}
document.addEventListener('pointerup',release);document.addEventListener('pointercancel',release);
document.addEventListener('keydown',e=>{if(e.target.matches('svg [data-run]')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-run]');if(!el||el.disabled)return;
 const k=el.dataset.run,v=el.dataset.val,n=+v;
 switch(k){
 case 'start':case 'blind':return setup(k);
 case 'replace':return begin(v);
 case 'resume':return enter(db.active);
 case 'home':
  if(s&&s.phase!=='done'){
   if(root.querySelector('.prep'))H.act(s,{kind:'draft',draft:Object.fromEntries(new FormData(root.querySelector('.prep'))),spot});
   saveActive();
  }return home();
 case 'toggle':db.mentor=!db.mentor;el.setAttribute('aria-pressed',db.mentor);paceNote();return persist();
 case 'guide':return guide();
 case 'config':return config();
 case 'roll':db.cfg=H.randomise(db.cfg,db.locks);persist();home();return toast('Unlocked settings randomised. Open Customise to review.');
 case 'reroll':{
   const {cfg,locks}=fromConfig(),values=H.randomise(cfg,locks);$('#scenario').value='';
   for(const [p,x] of Object.entries(values))$('#'+(p==='start'?'start':'opt'+p)).value=x;
   return
 }
 case 'reset':$('#scenario').value='';for(const [p,x] of Object.entries(H.defaults)){$('#'+(p==='start'?'start':'opt'+p)).value=x;modal.querySelector('[name=lock'+p+']').checked=false}return;
 case 'dismiss':return close();
 case 'premap':
  return panel('Scene map',ResponseView.mapPanel(s.phase,HouseArt.map(s,spot),spot),'',true);
 case 'spot':
  spot=v;
  if(s.phase==='scene')return ops.show(s,'position',spot);
  if($('#spot'))$('#spot').value=spot;
  ResponseView.updateMap(modal,HouseArt.map(s,spot),spot);
  return;
 case 'read':return say(s.phase==='turnout'?s.dispatch:s.phase==='route'?s.ops.approach:s.log.at(-1).msg);
 case 'timeline':return panel('Incident log · '+Turnout.reference(activeKey),logList(s.log.slice().reverse()));
 case 'mentor':H.act(s,{kind:'mentor',on:!s.mentor});saveActive();coachOff=s.feedback.length-1;el.setAttribute('aria-pressed',s.mentor);$('#mentorzone').innerHTML=s.comms?ops.banner(s):'';return toast('Mentor '+(s.mentor?'on. Feedback follows your next decision.':'off. Review decisions at debrief.'));
 case 'hidecoach':coachOff=s.feedback.length-1;$('#mentorzone').innerHTML=s.comms?ops.banner(s):'';return;
 case 'walkmode':walking=!walking;map=false;view=s.place;return renderLive(true);
 case 'map':case 'quickmap':walking=false;map=!map;zoom=1;viewport(true);$('#clocktray [data-run=quickmap]').innerHTML=icon(map?'eye':'map',18)+(map?'View':'Map');if(k==='quickmap')$('#viewport').scrollIntoView({block:'start'});return;
 case 'sector':if(s.phase!=='scene')return;walking=false;view=n;map=false;renderLive(true);return;
 case 'zoom':zoom=zoom===1?1.72:1;return viewport(true);
 case 'mark':return panel('Mark Sector '+view,`<label class="fld">Hazard or control<input name="text" maxlength="85" value="${esc(s.marks[view])}" placeholder="Clear this field to remove the mark"></label>`+submit('Save mark'),'mark');
 case 'move':return ops.show(s,s.park?'repark':'position',spot);
 case 'walk':return execute({kind:'walk',num:view});
 case 'wait':return execute({kind:'wait',ticks:n},false);
 case 'speed':if(play){setPace(0);return renderLive()}return panel('Simulation clock',hint('Action time lets you think between decisions. In live mode, time runs while you give orders. Switch back to action time to pause.')+row(b('setpace','Action time','','soft',0),b('setpace','1× live','','soft',1),b('setpace','4× live','','soft',4)));
 case 'setpace':setPace(n);close();return renderLive();
 case 'tab':tab=v;return renderLive(true);
 case 'order':case 'quickorder':case 'observe':return orderPanel(v);
 case 'assign':return orderPanel('',v);
 case 'voice':if(Date.now()>suppressClick)beginMic(el);suppressClick=0;return;
 case 'match':return fillOrder($('#phrase').value);
 case 'pump':return panel('Pump & water',lineReport(s)+
  hint('Approximate exercise values. Total discharged '+Math.round(s.used)+' L. External supply '+kit.supplies[s.water]+' L/min. Pump and branch pressures differ.')+
  select('pressure','Pump setting (kPa)',choices(kit.pressures),s.pressure)+submit('Set pump'),'pump');
 case 'arrival':return arrivalForm();
 case 'solicit':return execute({kind:'solicit'});
 case 'step':{
  if(['wider','lead','outcome'].includes(v))return panel(responses[v],'<input type="hidden" name="step" value="'+v+'">'+memo('message',v==='outcome'?'Team status and location':'Who is responsible?','','','required')+submit('Confirm'),'emergency');
  execute({kind:'emergency',step:v});
  if(s.mayday)ops.show(s,'emergency');
  return;
 }
 case 'position':case 'resource':case 'sit':case 'plan':case 'review':case 'emergency':
 case 'priority':case 'cabBrief':case 'location':case 'witness':case 'alternative':
 case 'change':case 'command':case 'relief':case 'support':case 'closing':
  return ops.show(s,k,spot);
 case 'rescue':view=s.incident.num;return orderPanel('','rescue');
 case 'account':case 'withdraw':return execute({kind:k});
 case 'handover':return handover();
 case 'log':return trainingLog();
 case 'openlog':return debrief(db.history[n]);
 case 'export':return exportLog();
 case 'repeat':return fork(0);
 case 'fork':return fork(n);
 case 'acceptfork':return enter(loose);
 case 'delete':return panel('Delete this debrief?',hint('This will remove this exercise and its notes from this browser.')+b('remove','Delete debrief','','primary'));
 case 'remove':db.history=db.history.filter(h=>h!==review);persist();return trainingLog()
 }
});
window.addEventListener('pagehide',()=>{if(s&&s.phase!=='done')saveActive();stopVoice();setPace(0)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&play){setPace(0);renderLive()}});
if(location.hash==='#log')trainingLog();else home()
})();
