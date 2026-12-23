'use strict';
(()=>{
const H=House,$=s=>document.querySelector(s),root=$('#work'),modal=$('#panel'),KEY='firstDue.house.2';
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
let db={cfg:{...H.defaults},locks:[],mentor:true,pace:0,history:[],active:null},storage=true;
try{Object.assign(db,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{storage=false}
let s=null,view=1,tab='crew',map=false,zoom=1,play=0,review=null,spot='Near side',tickTimer,noticeTimer,mic=null,voiceID='',coachOff=-1;
let initialMentor=true,activeKey='',loose=null;
const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;
function toast(t){$('#notice').textContent=t;$('#notice').className='on';clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').className='',4600)}
function persist(){
 try{localStorage.setItem(KEY,JSON.stringify(db))}catch{if(storage)toast('Storage full or unavailable. This session will stay in this tab only.');storage=false}
}
function record(){return {cfg:s.cfg,mentor:initialMentor,id:activeKey,inputs:s.inputs}}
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
 if(location.hash)history.replaceState(null,'',location.pathname);
 root.innerHTML=`<div class="landing">
 ${db.active?`<div class="resume"><div>${icon('pause')}<span><b>Exercise in progress</b><small>Kōwhai Rise · ${db.active.inputs.length} recorded actions</small></span></div>${b('resume','Resume','play','primary')}</div>`:''}
 <div class="cover"><canvas id="hero" aria-label="Example of the street view" width="836" height="470"></canvas>
 <div class="covercopy">${cap('Station officer exercise','radio')}<h1>Residential fire</h1>
 <p>Take command of a house fire in Ōmokoroa. Read the scene, direct your crews and see how the incident develops.</p>
 ${row(b('start','Receive turnout','play','primary big'),b('blind','Surprise me','dice','soft big'))}
 </div></div>
 <div class="setuprow"><section class="card">
 ${cap('Exercise settings','settings')}
 <div class="modegrid">${select('level','Difficulty',choices(H.fields.level.slice(1)),db.cfg.level)}
 ${select('pace','Clock',{0:'Learning',1:'Real time',4:'4× speed'},db.pace)}
 <button id="mentorPill" class="mentog" data-run="toggle" aria-pressed="${db.mentor}">Mentor <i></i></button></div>
 <p class="muted" id="paceinfo"></p>
 </section>
 <section class="card">${cap('Scene conditions','wind')}<h2 class="weatherline">${esc(db.cfg.start)} &nbsp; ${db.cfg.sky} · ${db.cfg.speed==='Calm'?'Calm':db.cfg.speed+' from '+db.cfg.wind}</h2>
 ${row(b('config','Customise','settings'),b('roll','Randomise unlocked','dice','light'))}
 </section></div>
 <div class="smallinfo">${icon('dice',18)} Surprise me hides all incident settings until the debrief. Clock and mentor preferences stay as selected.</div>
 ${!storage?hint('Storage unavailable. Progress stays in this tab only.'):''}</div>`;
 paceNote();const sample=H.create({...H.defaults,start:'19:20',origin:'Lounge',wind:'W'});H.act(sample,{kind:'mobile'});const v=H.observation(sample,1);
 HouseArt.animate($('#hero'),()=>[v,sample,true]);
}
function paceNote(){const e=$('#paceinfo');if(e)e.textContent=(!db.pace?'Actions advance the clock. Take time to think.':'Time runs continuously on scene until paused.')+(db.mentor?' Mentor gives feedback after decisions.':' Feedback waits for the debrief.')}
function config(){
 let d=db.cfg;
 panel('Scene conditions',hint('Choose your own conditions. Lock any value to keep it when you randomise the others. Surprise me overrides all locks.')+
 '<div class="options">'+Object.entries(H.fields).map(([k,f])=>`<div class="lockrow">${k==='start'?`<label class="fld">Turnout time<input required id="start" name="start" type="time" value="${d.start}"></label>`:select('opt'+k,f[0],choices(f.slice(1)),d[k],`data-param="${k}"`)}
 <label class="lockbox" title="Lock ${f[0]}"><input type="checkbox" aria-label="Lock ${f[0]}" name="lock${k}" ${db.locks.includes(k)?'checked':''}>${icon('lock',17)}</label></div>`).join('')+'</div>'+
 hint('Difficulty changes the complications. You can set demanding starting conditions at any level.')+
 row(b('reroll','Randomise unlocked','dice'),b('reset','Reset','','light'),submit('Save conditions')),'config',true)
}
function fromConfig(){
 const f=new FormData(modal.querySelector('form'));const cfg={},locks=[];
 for(const k in H.fields){cfg[k]=f.get(k==='start'?'start':'opt'+k);if(f.has('lock'+k))locks.push(k)}
 return {cfg,locks}
}
function setup(kind){
 if(db.active)return panel('Replace the paused exercise?',hint('Starting a new turnout replaces your unfinished residential exercise. Completed debriefs stay in the training log.')+row(b('resume','Resume instead'),b('replace','Replace & start','play','primary',kind)));
 begin(kind)
}
function begin(kind){
 const cfg=kind==='blind'?H.randomise(db.cfg):{...db.cfg};
 enter({id:Date.now(),cfg,mentor:db.mentor,inputs:[]});
}
function enter(rec){
 close();initialMentor=rec.mentor;activeKey=rec.id;s=H.replay(rec.cfg,rec.mentor,rec.inputs);
 spot='Near side';tab='crew';view=s.place||1;map=false;zoom=1;review=null;coachOff=s.feedback.length-1;
 header(true);setPace(0);saveActive();focusTop();draw()
}
function controls(){
 return '<div class="runtools">'+b('timeline','Log','log','light')+b('mentor','Mentor <i></i>','','mentog','',`aria-pressed="${s.mentor}"`)+'</div>'
}
function top(title){
 return `<div class="runbar"><div><div class="hc">Kōwhai Rise</div><h1>${title}</h1></div>
 <div class="timebox">${icon('clock',19)}<time id="ctime">${H.clock(s)}</time></div>${controls()}</div>`
}
function draw(){
 if(s.phase==='done')return finish();
 if(s.phase==='scene')return live();
 const first=s.phase==='turnout';
 root.innerHTML=top(first?'Turnout':'En route')+`<div class="board"><div>
 <section class="card call">${cap(first?'FireCom · Turnout message':'FireCom · Approach','radio')}
 <h2>18 Kōwhai Rise, Ōmokoroa</h2><p>${esc(first?s.dispatch:s.log.at(-1).msg)}</p>
 ${row(b('read','Listen','sound','light'),first?b('premap',map?'Hide map':'Scene map','map','light'):'')}</section>
 ${!first||map?`<div class="card chart">${HouseArt.map(s,spot)}${hint('Schematic only. North is up. H marks a mapped hydrant. Water flow is unconfirmed.')}</div>`:''}
 <div class="wx">${weather()}</div></div>
 <div><div id="mentorzone">${feedback()}</div>
 <form class="card prep" data-form="${first?'mobile':'arrive'}">
 ${first?`<h2>Brief your crew</h2><p>${s.cfg.crew}. Driver and ${s.cfg.crew.endsWith('5')?'two pairs':'one pair'} available. The second pump is due about ${s.cfg.support} after you.</p>
 ${memo('brief','Your turnout brief','Say it aloud or note your first priorities…')}
 ${voice('brief')}${tick('checked','I checked crew capability and briefed the crew.')}${tick('extra','Request an additional pump now.')}
 ${submit('Make mobile','radio')}`:`<h2>Position the first pump</h2><p>Give your driver a position. Consider access, a way out and the next appliance.</p>
 ${select('spot','Pump position',choices(['Near side','Drive','Far side']),spot)}
 ${s.extra?'':tick('extra','Request an additional pump on approach.')}
 ${submit('Arrive on scene','pin')}`}</form></div></div>`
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
 root.innerHTML=top('Residential fire')+
 '<div id="urgent" aria-live="assertive"></div><div class="board"><div class="visual"><section class="card sceneview" id="viewport"></section><div id="lastmsg" aria-live="polite"></div></div><div class="desk"><div id="mentorzone" aria-live="polite"></div><section class="card instruments"><div id="tabs"></div><div id="command"></div></section></div></div><div id="clocktray"></div>';
 renderLive(true)
}
function viewport(force){
 let o=s.views[view-1],r=s.reports[view-1],here=view===s.place;
 let target=$('#viewport');
 if(!target)return;
 const caption=map?'Scene map':'Sector '+view+' · '+H.sectors[view-1];
 const media=map?`<div class="mapScroll">${HouseArt.map(s,view,zoom)}</div>
 <div class="controlsmap">${b('zoom',zoom===1?'Zoom in':'Reset zoom','focus','light')}${b('mark','Mark S'+view,'pin','light')}${b('move','Move pump','car','light')}</div>`:
 o?`<div class="elevation"><canvas id="plate" role="img" aria-label="${esc(o.info)}" width="836" height="470"></canvas><span class="filmchip ${here?'current':''}">${here?'Live view':'Last seen · '+H.clock(s,o.t)}</span></div>`:
 `<div class="unseen">${icon('eye',36)}<h2>Outside your view</h2><p>You’re at Sector ${s.place}. Walk to a safe viewpoint or ask a crew to report.</p></div>`;
 if(force||!$('#obs')||map){
  const [x,y]=[$('.mapScroll')?.scrollLeft||0,$('.mapScroll')?.scrollTop||0];
  target.innerHTML=`<div class="vhead"><h2>${caption}</h2>${b('map',map?'Sector view':'Scene map',map?'eye':'map','soft')}</div>
   <div class="views">${H.sectors.map((a,i)=>b('sector',`<b>${i+1}</b> ${a}`,'','vtab',i+1,`aria-pressed="${i+1===view}"`)).join('')}</div>
   ${media}<div id="obs"></div>`;
  if(map){$('.mapScroll').scrollLeft=x;$('.mapScroll').scrollTop=y}
  else if(o)HouseArt.animate($('#plate'),()=>[s.views[view-1],s,here]);
 }
 const dist=Math.abs(view-s.place),sec=Math.min(dist,4-dist)*30;
 if(o&&$('#plate'))$('#plate').setAttribute('aria-label',o.info);
 const active=r&&(!o||r.t>o.t);
 $('#obs').innerHTML=(map?`<p class="muted">Officer S${s.place} · Pump ${s.park.toLowerCase()} · H hydrant. Tap a sector to inspect it.</p>
 <div class="mapreports">${H.sectors.map((label,i)=>{const r=H.latest(s,i+1);return '<span>S'+(i+1)+' · '+(i+1===s.place?'Live':!r?'Unseen':(r.who?'Radio ':'Seen ')+H.clock(s,r.t))+'</span>'}).join('')}</div>
 ${s.crew.map((c,i)=>c.job&&c.place?'<p>'+['D','1','2','3','S'][i]+' · '+c.name+' assigned to S'+c.place+'</p>':'').join('')}
 ${Object.entries(s.marks).map(([n,m])=>m?'<p>S'+n+' · '+esc(m)+'</p>':'').join('')}`:
 `<div class="wx">${ico('wind',s.cfg.speed==='Calm'?'Calm':s.cfg.speed+' from '+s.wind)}${ico('eye',s.cfg.sky)}
 ${ico('clock',here?'Now':active?'Report · '+age(r.t):o?age(o.t):'Unseen')}</div>
 ${active?'<p><b class="reportlabel">Radio · '+r.who+' · '+H.clock(s,r.t)+'</b> '+r.info+'</p>':o?'<p>'+o.info+'</p>':''}
 ${s.marks[view]?'<p class="amber">Marked · '+esc(s.marks[view])+'</p>':''}`)+
 (!here?row(b('walk','Walk to S'+view+' · '+sec+'s','pin'),b('observe','Request report','radio','light')):'')
}
function job(c){
 const j=c.job;if(!j)return 'Available';
 return (H.tasks[j.task]||({standby:'BA cover',distress:'Mayday'})[j.task])+' · S'+j.num+' · '+(j.dry?'No flow':j.start>s.t?'Setting up':j.end?H.duration(j.end-s.t)+' left':'Committed')
}
function crewPanel(){
 return '<div class="statbar">'+ico('water',s.water?s.water+' line'+(s.water>1?'s':'')+' supplied':s.tank?'Tank only':'No flow')+ico('crew',s.people)+'</div>'+
 s.crew.map((c,i)=>{const eta=i===2?s.nextSupport:s.extra;
  if(!c.here&&!eta)return '';
  return b('order',`<span><b>${c.name}</b><small class="${c.job?'':'ready'}">${c.here?esc(job(c)):'Responding · '+H.duration(eta-s.t)}</small></span>${icon(c.job?'settings':c.here?'plus':'clock',18)}`,'','person',i,c.here?'':'disabled')
 }).join('')+
 '<div class="cmdpair">'+b('order','Give order','mic','primary')+b('resource','Resources','plus')+'</div>'+
 (s.tanker?hint('Water carrier ETA '+H.duration(s.tanker-s.t)):'')
}
function taskButton(k,label,done,ic){return b(k,label,done?'check':ic,'action'+(done?' complete':''))}
function panelBody(){
 const o=s.office;
 if(tab==='crew')return crewPanel();
 if(tab==='cmd')return `<h2>Command</h2>${hint('Reports from '+H.areaCount(s)+' of 4 sectors. '+(s.knownDamage?'Structural hazard reported.':''))}
 ${taskButton('plan','Brief an action plan',o.plan,'note')}${taskButton('review','Reassess and record risk',o.review,'focus')}${taskButton('account','Account for crews',o.accounted,'crew')}
 ${taskButton('withdraw','Order withdrawal',false,'haz')}${taskButton('emergency','Mayday response',s.incident?.ack,'radio')}`;
 if(tab==='radio')return `<h2>FireCom</h2>${taskButton('arrival','Send arrival status',o.arrival,'radio')}${taskButton('sit','Give SITREP',o.sit,'mic')}${taskButton('resource','Request resources',false,'plus')}${taskButton('timeline','All radio traffic',false,'log')}
 ${hint('Fictional radio only. Record an update or speak and check it before transmission.')}`;
 return `<h2>Make safe</h2>${hint('Coordinate remaining work before handing over. You decide when to finish.')}${[['verify','Confirm residents',s.people==='Accounted for'||s.people==='With ambulance'||s.people==='Outside'],['cordon','Control public access',o.cordon],['isolate','Arrange isolation',o.power],['heat','Check residual heat',o.heat]].map(([k,title,done])=>b('assign',title,done?'check':'crew','action'+(done?' complete':''),k)).join('')}${taskButton('account','Crew accountability',o.accounted,'crew')}
 ${b('handover','Handover & finish','note','primary commit')}`
}
function renderLive(force=false){
 if(!s||s.phase!=='scene'||!$('#command'))return;
 $('#ctime').textContent=H.clock(s);
 const alert=s.alerts.at(-1);
 $('#urgent').innerHTML=s.incident?
 `<div class="alarm">MAYDAY · ${s.crew[s.incident.id].name}, S${s.incident.num}${b('emergency','Respond','radio','soft')}</div>`:
 alert?`<div class="alarm">${esc(alert.msg)}${b('review','Reassess','focus','soft')}</div>`:'';
 viewport(force);
 const last=s.log.at(-1);
 $('#lastmsg').innerHTML=`<div class="bulletin"><div class="between">${cap(esc(last.from)+' · '+H.clock(s,last.t),'radio')}${b('read','Listen','sound','light')}</div><p>${esc(last.msg)}</p></div>`;
 $('#mentorzone').innerHTML=feedback();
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
 close();H.act(s,a);saveActive();
 if(a.kind==='arrive'){view=1;tab='radio';map=false;setPace(db.pace);focusTop()}
 if(a.kind==='walk'){map=false;view=s.place}
 if(a.kind==='order')tab='crew';
 if(a.kind==='radio')tab='crew';
 if(s.incident&&!s.incident.ack)setPace(0);
 if(s.phase==='done')return finish();
 if(s.phase==='scene'&&$('#command'))renderLive(force);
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
  if(Array.from(el.options).some(x=>x.value===String(v)&&!x.disabled)){el.value=v;edits++}
  else absent=true
 }
 $('#heard').textContent=(absent?'Requested resource unavailable. ':'')+(edits?edits+' fields matched. Check all fields, including any that stayed unchanged.':'No match. Set the fields below.');
 orderWarning()
}
function orderWarning(){
 const c=s.crew[+$('#crew').value],k=$('#task').value;
 $('#jobnote').textContent=c?.job?'Current task · '+job(c)+'. Sending a new task replaces this one.':c&&c.name==='Driver'&&['attack','protect','search','control','rescue'].includes(k)?'A separate team will be needed for this task.':'';
}
function orderPanel(id='',k='observe'){
 let idx=id!==''?+id:s.crew.findIndex((c,i)=>i&&c.here&&!c.job);
 if(idx<0)idx=1;
 const candidates=Object.fromEntries(s.crew.map((c,i)=>[i,c.here?c.name+(c.job?' · busy':''):null]).filter(x=>x[1]));
 panel('Give a crew order',`<label class="fld">Spoken or typed order<input id="phrase" autocomplete="off" placeholder="Second crew, check Sector 3 from outside…" maxlength="400"></label>
 <div class="orderbar">${b('voice','Speak','mic','soft','phrase')}${b('match','Use wording','','light')}<span class="dictate" role="status">${Rec?'Tap or hold Speak. Browser speech services may process audio.':'Voice unavailable. Type or use touch.'}</span></div>
 <div id="heard" class="muted" role="status">Check the fields before sending.</div>
 ${grid(select('crew','Crew',candidates,idx),select('num','Location',Object.fromEntries(H.sectors.map((x,i)=>[i+1,'S'+(i+1)+' · '+x])),view))}
 ${select('task','Task',H.tasks,k)}
 <p class="amber" id="jobnote"></p>
 ${grid(select('limit','Limits',H.limits,0),select('report','Report',H.reports,0))}
 ${submit('Send order','radio')}`,'order');
 orderWarning()
}
function radioForm(arrival){
 panel(arrival?'Arrival status':'SITREP to FireCom',hint('Include immediate risks and resource needs. '+(arrival?'Confirm the situation you can see.':'HAULET · Height, area, use, location, equipment and tactical mode.'))+
 (arrival?select('code','Status',choices(['K77 · Nothing showing','K88 · Small property fire','K99 · Well involved','Voice update only']),'Voice update only'):'')+
 grid(select('flame','Visible fire',choices(['Unconfirmed','No flame reported','Flame reported']),'Unconfirmed'),select('life','Occupants',choices(['Not confirmed','Persons reported','Everyone accounted for']),'Not confirmed'))+
 memo('message','Voice message','Exercise Pump One, Kōwhai Rise…')+voice('message')+submit('Transmit','radio'),arrival?'arrival':'sit')
}
function resource(){
 panel('Request resources',hint('A second appliance is assigned at turnout. Extra resources take time to arrive.')+
 (s.crew[3].here?hint('Additional pump on scene.'):s.extra?hint('Additional pump ETA '+H.duration(s.extra-s.t)):b('request','Additional pump','car','action','extra'))+
 (s.tanker?hint('Water carrier ETA '+H.duration(s.tanker-s.t)):b('request','Water carrier','water','action','tanker'))+
 b('sit','Other needs via SITREP','radio','action')+hint('Other requests are recorded for discussion only.'))
}
function emergency(){
 if(!s.incident)return panel('Mayday response',hint('No active Mayday. Review current FENZ procedures for emergency arrangements. A distress call in this exercise needs a deployed crew and deteriorating conditions.'))
 const j=s.incident;
 panel('Mayday · Sector '+j.num,hint(s.crew[j.id].name+' needs assistance. This compressed command exercise represents several actions together.')+
 (!j.ack?b('ack','Acknowledge, alert FireCom and Safety, restrict radio traffic','radio','action'):
 s.crew.some(c=>c.job?.task==='rescue')?hint('Rescue coordination under way. Monitor progress and reassess.'):b('rescue','Assign rescue coordination','crew','action'))+
 b('withdraw','Withdraw other crews','haz','action')+b('resource','More resources','plus','action')+b('review','Review risk and plan','focus','action'))
}
function handover(){
 panel('Handover & crew readiness',hint('Record who accepts responsibility and how any remaining work will be managed. You can finish with outstanding risks. They will appear in the debrief.')+
 select('owner','Acceptance confirmed by',{'':'No one confirmed','Relieving officer':'Relieving officer','Investigator':'Investigator','Occupier':'Occupier','Responsible agency':'Responsible agency'},'')+
 memo('handover','Handover and closing message','Condition, hazards, controls, owners and FireCom update…')+voice('handover')+
 tick('evidence','Investigation arranged and evidence protected.')+tick('welfare','Exposures, decontamination, welfare and equipment reviewed.')+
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
 root.innerHTML=`<div class="rev"><div class="between"><h1>Residential fire log</h1>${b('home','Setup','settings')}</div>
 ${hint('Up to 30 debriefs on this browser. Use fictional details only.')}
 ${common.length?'<div class="card"><h2>Recurring practice points</h2>'+common.slice(0,4).map(([n,x])=>'<p>'+esc(n)+' · '+x.miss+' runs to revisit in the last '+Math.min(db.history.length,10)+'</p>').join('')+'</div>':''}
 ${db.history.length?db.history.map((r,i)=>b('openlog',`<span><b>${stamp(r.ended)} · ${r.cfg.level}</b><small>${r.gaps} outstanding items${r.habit?' · '+esc(r.habit):''}</small></span>`,'log','past',i)).join(''):'<div class="card">No completed residential exercises yet.</div>'}</div>`
}
function rewindLabel(a){
 if(a.kind==='order')return s.crew[a.crew].name+' · '+H.tasks[a.task]+' · S'+a.num;
 return ({walk:'Observe S'+a.num,review:'Reassess',plan:'Brief plan',radio:a.type,arrive:'Position · '+a.park,request:'Request '+(a.key==='extra'?'pump':'water carrier'),mobile:'Make mobile',close:'Handover',account:'Account for crews',withdraw:'Withdraw',emergency:'Mayday response',mark:'Mark S'+a.num,repark:'Reposition pump'})[a.kind]||a.kind
}
function truthFrame(i){
 const m=s.trail[i];
 return cap('Inside the house · '+H.clock(s,m.t),'clock')+
 '<div class="floor">'+[3,2,4,0,1].map(k=>{
  let [f,sm,h]=m.r[k];return `<div class="room ${k===4?'hall':''}" style="--fire:${f*.70};--haze:${sm*.45}">
  <b>${H.rooms[k]}</b><small>${f>.01?'Burning':h>.35?'Hot':'No flame'} · ${sm>.6?'Dense smoke':sm>.08?'Smoke':'Clear'}</small></div>`
 }).join('')+'</div><div class="street">Front · Kōwhai Rise</div>'
}
function debrief(rec){
 close();header();review=rec;s=H.replay(rec.cfg,rec.mentor,rec.inputs);focusTop();
 const gaps=H.gaps(s),f=s.feedback.filter(x=>!x.closing),end=s.trail.length-1;
 root.innerHTML=`<div class="rev">
 <div class="between"><h1>Hot debrief</h1>${b('home','New turnout','radio')}</div>
 <div class="smallinfo">${stamp(rec.ended)} · ${esc(rec.cfg.level)} · ${H.duration(s.t)} elapsed</div>
 <section class="card"><h2>${gaps.length?gaps.length+' outstanding at handover':'Exercise checks complete'}</h2>
 ${gaps.length?'<ul>'+gaps.map(g=>'<li>'+g[2]+'</li>').join('')+'</ul>':hint('All tracked checks are recorded. Review the quality of your decisions with an instructor.')}
 ${hint('These checks cover simulated actions only. Free text and spoken reasoning are for your own review.')}
 <label class="fld">One habit for next time<input id="habit" maxlength="220" placeholder="What will you do unprompted next time?" value="${esc(rec.habit)}"></label>
 ${row(b('repeat','Replay same fire','play','primary'),b('export','Save debrief','export'))}
 </section>
 <section class="card"><h2>How the fire developed</h2>${hint('Drag to compare hidden conditions with the reports available at the time. Times are simulated.')}
 <div id="frame">${truthFrame(end)}</div>
 <input id="scrub" type="range" min="0" max="${end}" value="${end}" aria-label="Incident time">
 <div class="between"><small>Turnout</small><small>Handover</small></div><div id="known">${known(end)}</div>
 <details><summary>Starting conditions</summary><div class="pairs">${Object.entries(H.fields).map(([k,x])=>'<div>'+x[0]+'<b>'+esc(s.cfg[k])+'</b></div>').join('')}</div></details>
 <details><summary>Fire timeline</summary>${logList(s.truth)}</details>
 </section>
 <section class="card"><h2>Decision review</h2>${hint('Choose a decision to restart immediately before it. Your original debrief stays here.')}
 <div class="progresslist">${Object.entries(s.habits).map(([label,h])=>`<div><b>${esc(label)}</b><span>${h.good?h.good.helped?'After a prompt':h.gap&&h.gap.time<h.good.time?'Self-corrected':'Independent':'Revisit'}</span></div>`).join('')}</div>
 ${f.map(e=>`<div class="reflection"><small>${H.clock(s,e.t)} · ${e.shown?'Mentor':'For review'}</small><p>${esc(e.text)}</p></div>`).join('')}
 <details open><summary>Replay from a decision</summary>${s.inputs.map((a,i)=>['mentor','wait'].includes(a.kind)?'':b('fork',H.clock(s,a.at)+' · '+esc(rewindLabel(a)),'log','action',i)).join('')}</details>
 <details><summary>All messages</summary>${logList(s.log)}</details>
 </section>
 ${row(b('log','Training log','log'),b('delete','Delete debrief','','light'))}</div>`
}
function known(i){
 const r=s.log.filter(x=>x.t<=s.trail[i].t).at(-1);
 return r?'<p><b>Last message · '+H.clock(s,r.t)+'</b> '+esc(r.from)+' — '+esc(r.msg)+'</p>':''
}
function exportLog(){
 const text=['First Due • Residential fire exercise',stamp(review.ended),'Habit to practise — '+review.habit,'',...Object.entries(s.cfg).map(([k,v])=>H.fields[k][0]+' — '+v),'','Outstanding checks',...H.gaps(s).map(g=>g[2]),'','Incident log',...s.log.map(e=>H.clock(s,e.t)+' '+e.from+' — '+e.msg),'','Development',...s.truth.map(e=>H.clock(s,e.t)+' '+e.msg),'','Decision feedback',...s.feedback.map(e=>H.clock(s,e.t)+' '+e.key+' — '+e.text),'','Training approximation only.'].join('\n');
 const u=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));let el=document.createElement('a');el.href=u;el.download='First-Due-house-fire-'+review.id+'.txt';el.click();setTimeout(()=>URL.revokeObjectURL(u),2000);
}
function fork(i){
 loose={...review,id:Date.now(),inputs:review.inputs.slice(0,i)};
 if(db.active)return panel('Replace the paused exercise?',hint('The unfinished run will be replaced. Your debrief remains available.')+b('acceptfork','Start replay','play','primary'));
 enter(loose)
}
function guide(){
 panel('Residential fire practice',`<h3>Take command</h3>
 <p>Receive a turnout, brief your crew and select a pump position. Surprise me hides all starting settings until debrief. In setup, customise and lock particular conditions for a focused drill.</p>
 <h3>On scene</h3><p>Use the four sectors and map. Only your current view is live. A walk takes time. A crew report updates the written evidence. Tap a crew to brief it or replace its task. Reassign or withdraw a committed line when you no longer need it.</p>
 <p>Use Radio for arrival, SITREPs and resources. Command records your plan and risk reviews. Close lets you arrange final checks, hand over or end with outstanding actions.</p>
 <h3>Clock and coaching</h3><p>Action time advances on orders, movement and waits. Tap the clock setting below the scene for continuous time or to pause it. Hiding the app pauses the live clock. Mentor comments follow your decisions. They never block a choice.</p>
 <h3>Voice</h3><p>Use a short order with crew, task, sector, limit and report trigger. Check the fields before sending. Voice input depends on browser support. Your browser may use an online speech service. Orders have touch alternatives. Notes are stored on this device.</p>
 <h3>Training limits</h3><p>Fictional site, simplified crew capacity, BA arrangements, fire spread, water use and time. No operational predictions. Wind and ventilation influence the model. Weather affects visibility. The model does not assess actual safety, voice content, clinical outcomes or competence.</p>
 <p>Exercise prompts draw on the Incident Response Guide (2024, pp. 4, 6, 51, 68–74), E3-2 RG (2026, pp. 18–23) and <a href="https://portal.fireandemergency.nz/assets/FENZ-documents/Response-capability/IS1-SOPa-Operational-safety-procedure.pdf" target="_blank" rel="noopener">FENZ operational safety procedure</a>. Use current local instructions and qualified supervision.</p>`)
}
function submitForm(e){
 e.preventDefault();let f=e.target,values=Object.fromEntries(new FormData(f)),key=f.dataset.form;
 if(!key)return;
 if(key==='order'&&$('#phrase').value.trim()&&$('#phrase').dataset.parsed!==$('#phrase').value){fillOrder($('#phrase').value);return}
 if(key==='config'){Object.assign(db,fromConfig());persist();home();return}
 if(mic){stopVoice();const el=f.querySelector('.dictate');if(el)el.textContent='Check the fields, then send again.';return}
 switch(key){
 case 'order':return execute({kind:key,task:values.task,num:+values.num,crew:+values.crew,limit:+values.limit,report:+values.report});
 case 'arrive':if(values.extra)H.act(s,{kind:'request',key:'extra'});return execute({kind:'arrive',park:values.spot});
 case 'arrival':case 'sit':return execute({kind:'radio',type:key==='arrival'?'Arrival':'SITREP',flame:values.flame,life:values.life,message:[values.code,values.message].filter(Boolean).join(' · ')});
 case 'mark':return execute({kind:'mark',num:view,text:values.text.trim()});
 case 'repark':return execute({kind:'repark',park:values.parking});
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
 if(t.id==='pace'){db.pace=+t.value;paceNote();persist()}
 if(t.id==='level'){db.cfg.level=t.value;persist()}
 
 if(t.id==='spot'){spot=t.value;$('.chart').querySelector('svg').outerHTML=HouseArt.map(s,spot)}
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
 case 'home':return home();
 case 'toggle':db.mentor=!db.mentor;el.setAttribute('aria-pressed',db.mentor);paceNote();return persist();
 case 'guide':return guide();
 case 'config':return config();
 case 'roll':db.cfg=H.randomise(db.cfg,db.locks);persist();home();return toast('Unlocked settings randomised. Open Customise to review.');
 case 'reroll':{
   const {cfg,locks}=fromConfig(),values=H.randomise(cfg,locks);
   for(const [p,x] of Object.entries(values))$('#'+(p==='start'?'start':'opt'+p)).value=x;
   return
 }
 case 'reset':for(const [p,x] of Object.entries(H.defaults)){$('#'+(p==='start'?'start':'opt'+p)).value=x;modal.querySelector('[name=lock'+p+']').checked=false}return;
 case 'dismiss':return close();
 case 'premap':{let f=$('form[data-form=mobile]'),v=f?Object.fromEntries(new FormData(f)):null;map=!map;draw();if(v){$('#brief').value=v.brief;$('#checked').checked=!!v.checked;$('#extra').checked=!!v.extra}return}
 case 'spot':spot=v;if($('#spot')){$('#spot').value=v;$('.chart').querySelector('svg').outerHTML=HouseArt.map(s,spot)}return;
 case 'read':return say(s.log.at(-1).msg);
 case 'timeline':return panel('Incident log',logList(s.log.slice().reverse()));
 case 'mentor':H.act(s,{kind:'mentor',on:!s.mentor});saveActive();coachOff=s.feedback.length-1;el.setAttribute('aria-pressed',s.mentor);$('#mentorzone').innerHTML='';return toast('Mentor '+(s.mentor?'on. Feedback follows your next decision.':'off. Review decisions at debrief.'));
 case 'hidecoach':coachOff=s.feedback.length-1;$('#mentorzone').innerHTML='';return;
 case 'map':case 'quickmap':map=!map;zoom=1;viewport(true);$('#clocktray [data-run=quickmap]').innerHTML=icon(map?'eye':'map',18)+(map?'View':'Map');if(k==='quickmap')$('#viewport').scrollIntoView({block:'start'});return;
 case 'sector':view=n;map=false;renderLive(true);return;
 case 'zoom':zoom=zoom===1?1.72:1;return viewport(true);
 case 'mark':return panel('Mark Sector '+view,`<label class="fld">Hazard or control<input name="text" maxlength="85" value="${esc(s.marks[view])}" placeholder="Clear this field to remove the mark"></label>`+submit('Save mark'),'mark');
 case 'move':return panel('Reposition pump',select('parking','Alternative position',choices(['Near side','Far side']),'Near side')+submit('Move pump · 30s'),'repark');
 case 'walk':return execute({kind:'walk',num:view});
 case 'wait':return execute({kind:'wait',ticks:n},false);
 case 'speed':if(play){setPace(0);return renderLive()}return panel('Simulation clock',hint('Action time lets you think between decisions. In live mode, time runs while you give orders. Switch back to action time to pause.')+row(b('setpace','Action time','','soft',0),b('setpace','1× live','','soft',1),b('setpace','4× live','','soft',4)));
 case 'setpace':setPace(n);close();return renderLive();
 case 'tab':tab=v;return renderLive(true);
 case 'order':case 'quickorder':case 'observe':return orderPanel(v);
 case 'assign':return orderPanel('',v);
 case 'voice':if(Date.now()>suppressClick)beginMic(el);suppressClick=0;return;
 case 'match':return fillOrder($('#phrase').value);
 case 'resource':return resource();
 case 'request':return execute({kind:'request',key:v});
 case 'arrival':case 'sit':return radioForm(k==='arrival');
 case 'plan':case 'review':{
  const plan=k==='plan';
  return panel(plan?'Brief the action plan':'Reassess and record',hint(plan?'Name the aim, strategy and tactics. Give individual crew tasks through Orders.':'What has changed? Assess risk, controls, who needs the update and when you’ll check again.')+
  memo('message',plan?'Briefing':'Risk assessment',plan?'Our aim is…':'New information, decision and review point…','','required')+voice('message')+submit(plan?'Brief crew':'Record review'),k)
 }
 case 'emergency':return emergency();
 case 'ack':return execute({kind:'emergency'});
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
window.addEventListener('pagehide',()=>{stopVoice();setPace(0)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&play){setPace(0);renderLive()}});
if(location.hash==='#log')trainingLog();else home()
})();
