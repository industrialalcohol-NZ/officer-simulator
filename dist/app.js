'use strict';
const $=s=>document.querySelector(s), root=$('#main'),modal=$('#sheet');
Turnout.bind(root);
const KEY='firstDueNZ.1',defaults={selected:0,mode:'recall',active:null,history:[],last:{},speed:1};
let state=defaults,stored=true;
try{state={...defaults,...JSON.parse(localStorage.getItem(KEY)||'{}')};localStorage.setItem(KEY,JSON.stringify(state))}catch{stored=false}
let page='start',reviewing=null,attempt=null,slot=null,reading=null,timer,voicePlay=null;
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const btn=(action,label,ico='',cl='soft',attrs='')=>`<button type="button" data-do="${action}" class="${cl}" ${attrs}>${ico?icon(ico):''}${label}</button>`;
const listen=(name,tag='Listen')=>btn('speak',tag,'sound','audio','data-read="'+name+'"');
const meta=(ico,text)=>`<span>${icon(ico,17)}${text}</span>`;
const tip=(label,copy,ico='bulb')=>`<div class="tip">${icon(ico)}<div><b>${label}</b>${copy?' '+copy:''}</div></div>`;
const datestamp=n=>new Date(n).toLocaleString('en-NZ',{dateStyle:'medium',timeStyle:'short'});
const modeName=m=>m==='recall'?'Free recall':'Guided';
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));stored=true}catch{if(stored)toast('Browser storage unavailable. Progress is held in this tab only.');stored=false}}
function toast(s){clearTimeout(timer);$('#notice').innerText=s;$('#notice').className='on';timer=setTimeout(()=>$('#notice').className='',4600)}
function current(){return attempt||state.active}
function shell(){
 const active=page==='log'||page==='review'?'log':'start';
 $('#bar').innerHTML=`<div class="wrap nav">
 <button class="brand" data-do="home" aria-label="First Due home"><img src="mark.svg" width="40" height="40" alt="">First Due</button>
 <nav aria-label="Main">${btn('home','Simulator','radio','navitem',active==='start'?'aria-current="page"':'')}
 ${btn('log','Training log','log','navitem',active==='log'?'aria-current="page"':'')}
 ${btn('guide','Reference','book','navitem')}</nav>
 <div class="navend">${btn('help','<span>How it works</span>','help','light','aria-label="How it works"')}</div></div>`;
 $('#foot').innerHTML=`<div class="wrap foot"><span>${icon('haz',17)} Unofficial practice only. Follow current FENZ procedures at incidents.</span>${btn('sources','Training sources','book','light')}</div>`;
}
function resetPage(){
 if(modal.open)modal.close();
 stopSpeech();shell();window.scrollTo(0,0);root.focus({preventScroll:true});
}
function startPage(){
 page='start';attempt=null;reviewing=null;slot=null;resetPage();drawLobby();
}
function houseLink(log=false){
 return '<div class="firelinks">'+['residential','vegetation'].map((key,i)=>{
  let active=false;
  try{active=!!JSON.parse(localStorage.getItem('firstDue.'+key+'.3')||'{}').active}catch{}
  const label=i?'Vegetation':'Residential';
  return `<a class="house-open" href="house.html${i?'?scene=vegetation':''}${log?'#log':''}"><div class="house-mini ${i?'pasture':''}"></div>
   <span><b>${label} fire ${log?'debriefs':'simulator'}</b>
   <small>${log?'Review decisions and compare runs.':i?'Wind, terrain and a moving fire front.':'3D walk, crew orders and live water supply.'}</small></span>
   <strong>${log?'View log':active?'Resume':'Open'}</strong></a>`
 }).join('')+'</div>';
}
function drawLobby(){
 const s=calls[state.selected],a=state.active;
 root.innerHTML=`<div class="wrap lobby">
 <div class="topline"><h1>Station officer simulator</h1>${btn('random','<span>Random<span class="wideword"> turnout</span></span>','dice','soft rand','aria-label="Random turnout"')}</div>
 ${houseLink()}
 ${!stored?tip('Storage unavailable.','Progress lasts for this tab only.','haz'):''}
 ${a?`<div class="resume"><div>${icon('pause')}<span><b>${calls[a.c].name}</b><small>${question(a).title} · Stage ${a.i+1} of ${phases.length}</small></span></div>${btn('resume','Resume','play','soft')}</div>`:''}
 <section class="hero" aria-label="Selected incident">
 ${ResponseView.cover('hero-art')}
 <div class="hero-content">
 <div class="eyebrow orange">${icon('radio',21)} On station · Scenario preview</div>
 <h2>${s.title}</h2>
 <div class="meta">${meta('clock',s.time)}${meta('appliance',turnoutLines(s)[0])}</div>
 <p>${s.place} · XStr ${turnoutLines(s)[3].slice(5)}<br>${s.dispatch}</p>
 <div class="controls">${btn('start','Start simulation','play','primary big') + listen('turnout','Play turnout')}</div>
 </div>
 </section>
 <div class="subheading"><h2>Choose a scenario</h2><div class="togglebox">
 ${btn('settings','Mode','settings','light adjust','aria-label="Explain training modes"')}
 <div class="seg" role="group" aria-label="Training mode">${['recall','guided'].map(m=>btn('mode',modeName(m),'','mode',`data-id="${m}" aria-pressed="${state.mode===m}"`)).join('')}</div></div></div>
 <div class="scenarios">${calls.map((s,i)=>`<button type="button" class="scene" aria-pressed="${state.selected===i}" data-do="choose" data-id="${i}">
 <img src="art/${s.id}.webp" alt="">${state.selected===i?`<span class="tick">${icon('select',15)}</span>`:''}
 <span class="scenename">${icon(s.icon,19)}${s.name}</span></button>`).join('')}</div>
 <div class="modenote">${icon(state.mode==='recall'?'mic':'bulb',17)}<span>${state.mode==='recall'?'Say your decision aloud before revealing the options. No microphone needed.':'See prompts and options as you go. You can pause at any stage.'}</span></div></div>`;
}
function promptStart(c,variant=null,retry=false){
 if(state.active){confirmModal('Replace paused exercise?',`Starting another call will discard the unfinished ${calls[state.active.c].name.toLowerCase()} exercise. Completed debriefs will stay in your training log.`,'Replace and start',()=>begin(c,variant,retry));return}
 begin(c,variant,retry)
}
function begin(c,variant,retry){
 let last=state.last[c];variant=variant??(last==null?0:1-last);
 state.last[c]=variant;state.selected=c;state.active=initRun(c,state.mode,variant);attempt=null;save();exercise()
}
function rail(a){
 return `<div class="barline">${phases.map((p,i)=>`<span class="${i<a.i?'done':i===a.i?'current':''}"></span>`).join('')}</div>`
}
function logText(a,until=a.i){
 return Array.from({length:until},(_,i)=>{
 const q=question(a,i),rec=a.records.find(r=>r.i===i);
 return `<div class="past"><b>${q.time} &nbsp; ${q.title}</b><p>${q.info}</p>
 ${q.extra?`<p>${q.extra}</p>`:''}
 ${q.views?q.views.filter((v,i)=>a.drill||rec?.views.includes(i)).map(([n,t])=>`<p><b>${n}</b> · ${t}</p>`).join(''):''}
 ${rec?.attempts.length?`<div>Decision · ${q.options[rec.attempts.at(-1)].label}</div>`:''}
 ${rec?.risk?`<div class="ink">Reassessment · ${esc(rec.risk)}</div>`:''}
 ${rec?.note?`<div class="ink">${esc(rec.note)}</div>`:''}</div>`
 }).reverse().join('')
}
function left(a,q){
 const s=calls[a.c];
 return `<aside class="sceneinfo">
 <div class="incident">
 ${ResponseView.drill(a.i,s.id,q.time,true)}
 <div class="update">
 <div class="infoheader"><span class="eyebrow ${a.i===7?'urgent':'orange'}">${icon(a.i===7?'haz':'radio',19)}${q.from}</span><span class="time">${q.time}</span></div>
 <p class="lead">${q.info}</p>${q.extra?`<p class="extra">${q.extra}</p>`:''}
 <div class="mini">${listen('event','Read aloud') + btn('timeline','Incident log','log','light')}</div></div></div>
 </aside>`
}
function field(a,q){
 let d=a.draft, text=q.i===6||q.i===9?'Your message':q.i===0?'Your turnout decisions':'Your reasoning';
 if(q.plan)return `<div class="plan">${['Aim','Strategy','Tactics','Tasking'].map((label,i)=>`<label>${label}<textarea rows="${i===3?2:1}" maxlength="600" data-plan="${i}" placeholder="${a.mode==='guided'?['What outcome?','What approach?','How will it be achieved?','Who, where, limits and report back?'][i]:'Optional'}">${esc(d.plan[i])}</textarea></label>`).join('')}</div>`;
 return `<label class="write"><span>${text} <em>Optional</em></span><textarea maxlength="1600" rows="${[0,6,9].includes(a.i)?3:2}" data-note placeholder="Speak aloud or type here…">${esc(d.note)}</textarea></label>`;
}
function viewArea(q,d){
 return `<div class="observations"><div class="cap">Request a report <span>${d.views.length} of ${q.views.length}</span></div>
 <div class="reports">${q.views.map(([name],i)=>btn('look',name,d.views.includes(i)?'check':'eye',d.views.includes(i)?'seen report':'report',`data-id="${i}" aria-pressed="${slot===i}"`)).join('')}</div>
 <div id="reporttext" aria-live="polite">${slot!=null?`<div class="intel"><b>${q.views[slot][0]}</b><p>${q.views[slot][1]}</p>${listen('view','Listen')}</div>`:'<p class="sub">Use crew reports, witnesses and safe observation points.</p>'}</div></div>`;
}
function questionArea(a,q,d){
 let hasChoices=d.shown||a.mode==='guided';
 let b=`<div class="eyebrow quiet">${q.kind==='talk'?'Say it aloud':q.i===5?'Brief your crew':'Your decision'}</div>
 <h2>${q.q}</h2>${q.prompt?`<p class="sub">${q.prompt}</p>`:''}
 ${a.mode==='guided'?tip('',q.hint):''}
 ${q.views?viewArea(q,d):''}`;
 if(!d.shown||q.kind==='talk')b+=field(a,q);
 if(q.kind==='talk')b+=btn('compare','Check my response','check','primary block');
 else if(!hasChoices)b+=btn('reveal','Show options','eye','primary block');
 else b+=options(a,q,d);
 return b;
}
function options(a,q,d){
 return `<div class="choices ${q.kind==='code'?'codes':''}">${d.order.map((idx,j)=>{
 let v=q.options[idx],wrong=d.attempts.includes(idx)&&!v.ok;
 return btn('pick',`${q.kind==='code'?'':`<span class="choiceletter">${String.fromCharCode(j+65)}</span>`}<span>${v.label}${q.kind==='code'&&a.mode==='guided'?`<small>${v.value}</small>`:''}</span>`,'','choice',`data-id="${idx}" ${wrong?'disabled':''}`)}).join('')}</div>`
}
function myWords(d){let txt=[d.note,...d.plan.map((v,i)=>v?['Aim','Strategy','Tactics','Tasking'][i]+' — '+v:'')].filter(Boolean).join('\n');return txt?`<details class="fold" open><summary>Your response</summary><div class="ink">${esc(txt)}</div></details>`:''}
function compare(q,d){
 return `<div class="eyebrow orange">${icon('mic',17)} Self-review</div><h2>What did you cover?</h2>
 <p class="sub">Tick only the points you said or wrote. Unticked points go into your debrief.</p>
 ${myWords(d)}
 <div class="checklist">${q.checks.map((txt,i)=>`<label><input type="checkbox" data-count="${i}" ${d.checked.includes(i)?'checked':''}><span>${txt}</span></label>`).join('')}</div>
 ${q.sample?sample(q):''}${citation(q)}`
}
function sample(q){return `<div class="sample"><div class="cap">Example wording ${listen('sample')}</div><p>${q.sample}</p>${q.more?`<small>${q.more}</small>`:''}</div>`}
function citation(q){let refs=[...new Set(q.ref.split(' · '))].join(' · ');return `<div class="cite">${icon('book',16)} <span>${refs}</span></div>`}
function feedback(a,q,d,idx){
 const v=q.options[idx];
 return `<div role="status" class="feedback ${v.ok?'clear':'hold'}">
 <div class="eyebrow">${icon(v.ok?(q.kind==='path'?'radio':'check'):'haz')} ${v.ok?(q.kind==='path'?'FireCom · Response':d.attempts.length>1?'Decision revised':'Decision confirmed'):'Pause and reassess'}</div>
 <h2>${v.label}</h2><p>${v.reason}</p></div>
 ${q.views&&d.views.length<4&&v.ok?tip('Reports not requested.',q.views.filter((x,i)=>!d.views.includes(i)).map(x=>x[0]).join(' · '),'eye'):''}
 ${q.plan&&v.ok?`<details class="fold" open><summary>Example crew brief</summary>${q.plan.map((v,i)=>`<p><b>${['Aim','Strategy','Tactics','Tasking'][i]}</b> · ${v}</p>`).join('')}</details>${myWords(d)}`:''}
 ${v.ok&&q.i===3?trafficPanel(a,d):v.ok&&q.i===7?riskPanel(a,d):''}
 ${citation(q)}`
}
function right(a,q){
 let d=a.draft,idx=d.attempts.at(-1),show=idx!=null&&!d.retry;
 let comp=d.comparing;
 const done=q.i===10||a.drill;
 return `<div id="decision" class="decision" tabindex="-1">
 ${comp?compare(q,d):show?feedback(a,q,d,idx):questionArea(a,q,d)}
 ${comp||show?show&&!q.options[idx].ok?btn('retry','Try again','log','primary block'):q.i===3&&d.traffic?.at(-1)!==traffic[a.c][1]?'':btn('next',done?a.drill?'Finish practice':'View debrief':a.i===0?'K1 · Make mobile':'Continue',done?'check':a.i===0?'radio':'play','primary block'):''}
 </div>`
}
function exercise(){
 page='exercise';resetPage();let a=current(),q=question(a),s=calls[a.c];
 if(a.i===0){
  const callout=Turnout.render({lines:turnoutLines(s),started:a.started,time:q.time,kind:s.id});
  const header=`<div class="runhead"><div>
   <div class="runcap">${a.drill?'Single decision':'Stage 01 / '+phases.length} · ${modeName(a.mode)}</div>
   <h1>On station</h1></div>
   ${btn(a.drill?'backreview':'pause',a.drill?'End drill':'Pause',a.drill?'close':'pause','soft compact')}</div>`;
  root.innerHTML=`<div class="wrap run turnout-layout">${callout}
   <section class="turnout-station" tabindex="-1" aria-label="On station">
    ${ResponseView.stationHeader(q.time,['crash','wild','spill'].includes(s.id),header)}
    ${a.drill?'':rail(a)}
    <p class="turnout-brief">${esc(q.extra)}</p>
    ${right(a,q)}
    ${btn('guide','Reference','book','light')}
   </section></div>`;
  return;
 }
 root.innerHTML=`<div class="wrap run">
 <div class="runhead"><div><div class="runcap">${a.drill?'Single decision':`Stage ${pad(a.i+1)} / 11`} <span>·</span> ${modeName(a.mode)} <span>·</span> ${s.name}</div>
 <h1>${q.title}</h1><div class="address">${meta('pin',s.place)}</div></div>
 ${btn(a.drill?'backreview':'pause',a.drill?'End drill':'Pause',a.drill?'close':'pause','soft compact')}</div>
 ${!a.drill?rail(a):''}
 <div class="workspace">${left(a,q)}${right(a,q)}</div></div>`;
}
function refreshDecision(focus=true){
 const a=current();stopSpeech();$('#decision').outerHTML=right(a,question(a));
 const box=$('#decision');if(focus){box.focus({preventScroll:true});if(box.getBoundingClientRect().top<0||box.getBoundingClientRect().top>innerHeight*.58)box.scrollIntoView({block:'start'})}
}


function finish(a){
 if(a.drill){const needs=a.records[0].needs;attempt=null;showReview(reviewing);toast(needs?'Practice finished. Review the missed points again.':'Practice complete. Your original debrief is unchanged.');return}
 state.active=null;state.history.unshift(a);state.history=state.history.slice(0,30);save();showReview(a)
}
const badges=r=>r.gaps.length?`${r.gaps.length} to revisit`:(r.attempts.length>1||r.traffic?.length>1)?'Revised':r.unread.length?'Report missed':r.checked.length?'Self-checked':'Completed';
function reviewLine(a,r,idx){
 const q=question(a,r.i);if(r.i===7)q.checks=dynamicChecks[a.c];
 const picked=r.attempts.map(j=>q.options[j]);
 return `<details class="reviewrow" ${r.needs?'open':''}>
 <summary><span class="row-num">${pad(idx+1)}</span><b>${q.title}</b><span class="tag ${r.needs?'again':''}">${badges(r)}</span>${icon('down',16)}</summary>
 <section><p>${q.q}</p>${myWords(r)}
 ${picked.map(v=>`<p><strong>${v.ok?'Decision':'Reconsidered'} · </strong>${v.label}</p><p class="explain">${v.reason}</p>`).join('')}
 ${r.traffic?`<p><strong>Call type · ${r.traffic.join(' then ')}</strong> · ${traffic[a.c][2]}</p>`:''}
 ${r.risk?`<p><b>Reassessment</b> · ${esc(r.risk)}</p>`:''}
 ${q.views?`<ul class="plain">${q.views.map(([n,v],i)=>`<li class="${r.views.includes(i)?'':'missed'}">${r.views.includes(i)?'Read':'Missed'} · ${n} — ${v}</li>`).join('')}</ul>`:''}
 ${q.checks?`<ul class="plain">${q.checks.map((v,i)=>`<li class="${r.checked.includes(i)?'':'missed'}">${icon(r.checked.includes(i)?'check':'focus',17)}<span>${v}</span></li>`).join('')}</ul>`:''}
 ${q.sample?`<p>Example · ${q.sample}</p>`:''}
 ${q.plan?`<p>Example · ${q.plan.join(' ')}</p>`:''}
 ${citation(q)}
 ${btn('drill','Practise this stage','focus','soft compact',`data-id="${idx}"`)}</section></details>`
}
function showReview(a){
 attempt=null;reviewing=a;page='review';resetPage();
 const s=calls[a.c],again=a.records.filter(r=>r.needs),gaps=a.records.flatMap(r=>r.gaps),adjusted=a.records.filter(r=>(r.attempts.length>1||r.traffic?.length>1)).length;
 const focus=again.length?question(a,again[0].i):null;
 root.innerHTML=`<div class="wrap limited"><div class="topline"><h1>Hot debrief</h1>${btn('log','Training log','log')}</div>
 <div class="revhead"><img src="art/${s.id}.webp" alt=""><div><h2>${s.title}</h2><div class="sub">${datestamp(a.ended)} · ${modeName(a.mode)}</div>
 <p>11 stages completed · ${adjusted} revised after feedback · ${gaps.length} self-review points missed</p></div></div>
 <div class="recap">${focus?`<p><strong>Practise next · ${focus.title}</strong></p><p>${again[0].gaps[0]||(again[0].unread.length?'Review the reports you missed. '+again[0].unread.join(', '):focus.hint)}</p>${btn('drill','Practise this stage','focus','primary',`data-id="${focus.i}"`)}`:'<h2>All stages covered</h2><p>Try the same call with a different change in conditions. Explain what would make you stop or change your plan.</p>'}
 </div>
 <label class="write habit"><span>One habit for next time <em>${stored?'Saved on this browser':'This tab only'}</em></span><textarea data-habit rows="2" maxlength="900" placeholder="When I notice … I will …">${esc(a.habit)}</textarea></label>
 <div class="controls reviewbuttons">${btn('repeat','New variation','play','primary')+btn('same','Replay call','log')+btn('export','Save debrief','export')}</div>
 <h2>Decision review</h2><p class="sub">Self-checks reflect your own assessment. Practice results do not certify operational competence.</p>
 <div class="reviewlist">${a.records.map((r,i)=>reviewLine(a,r,i)).join('')}</div>
 <div class="controls end">${btn('home','Choose scenario','radio')+btn('delete','Delete debrief','','light')}</div></div>`
}
function showLog(){
 attempt=null;reviewing=null;page='log';resetPage();
 const a=state.active, h=state.history;
 let counts=phases.map((x,i)=>[x,h.slice(0,5).filter(a=>a.records[i].needs).length]).sort((a,b)=>b[1]-a[1]);
 root.innerHTML=`<div class="wrap limited"><div class="topline"><h1>Training log</h1>${btn('home','Simulator','radio')}</div>
 ${houseLink(true)}<p class="sub">${stored?'The last 30 debriefs are kept in this browser. Clearing browser data removes them.':'Browser storage is unavailable. Records last for this tab only.'}</p>
 ${a?`<div class="resume"><b>${calls[a.c].name} · ${question(a).title}</b>${btn('resume','Resume','play')}</div>`:''}
 ${counts[0][1]>1?tip('Recurring practice point.',`${counts[0][0]} came up for review in ${counts[0][1]} of your last ${Math.min(5,h.length)} calls.`,'focus'):''}
 ${h.length?`<div class="history">${h.map((a,i)=>`<button class="pastcall" data-do="review" data-id="${i}"><img src="art/${calls[a.c].id}.webp" alt=""><span><b>${calls[a.c].title}</b><small>${datestamp(a.ended)} · ${modeName(a.mode)}</small>${a.habit?`<small class="habitlog">${esc(a.habit)}</small>`:''}</span><span class="tag">${a.records.filter(r=>r.needs).length} to revisit</span></button>`).join('')}</div>`:
 `<div class="empty">${icon('log',38)}<h2>No completed calls yet</h2><p>Complete a call to review your decisions and practise the stages you missed.</p>${btn('home','Choose a scenario','radio','primary')}</div>`}</div>`
}
function exportReview(){
 const a=reviewing,s=calls[a.c];
 let lines=['FIRST DUE   /   TRAINING ONLY','Hot debrief — '+s.title,datestamp(a.ended)+' · '+modeName(a.mode),'Personal practice. Follow current FENZ procedures.','Next habit — '+(a.habit||'No note'),''];
 a.records.forEach(r=>{
 let q=question(a,r.i);if(r.i===7)q.checks=dynamicChecks[a.c];
 lines.push(pad(r.i+1)+'   '+q.title.toUpperCase()+'   /   '+badges(r),q.info,q.extra||'',q.q,r.note?'My response — '+r.note:'');
 r.plan.forEach((v,j)=>{if(v)lines.push(['Aim','Strategy','Tactics','Tasking'][j]+' — '+v)});
 r.attempts.forEach(j=>lines.push((q.options[j].ok?'Decision':'Reconsidered')+' — '+q.options[j].label,q.options[j].reason));
 if(r.traffic)lines.push('Voice priority — '+r.traffic.join(' then ')+' · '+traffic[a.c][2]);
 if(r.risk)lines.push('Reassessment — '+r.risk);
 q.checks?.forEach((v,j)=>lines.push((r.checked.includes(j)?'[Covered] ':'[Revisit] ')+v));
 q.views?.forEach(([n,t],j)=>lines.push((r.views.includes(j)?'[Read] ':'[Missed] ')+n+' — '+t));
 if(q.sample)lines.push('Example — '+q.sample);if(q.plan)lines.push('Example — '+q.plan.join(' '));
 lines.push(q.ref,'');
 });
 const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
 const el=document.createElement('a');el.href=url;el.download='First-Due-'+s.id+'-'+a.ended+'.txt';document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
}
let pending=null;
function sheet(title,contents){
 stopSpeech();$('#sheet-body').innerHTML=`<div class="dialoghead"><h2 id="dialog-title">${title}</h2>${btn('close','','close','light','aria-label="Close"')}</div><div class="bodycopy">${contents}</div>`;if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function confirmModal(title,text,act,fn){pending=fn;sheet(title,`<p>${text}</p><div class="controls">${btn('cancel','Cancel')+btn('accept',act,'','primary')}</div>`)}
const fold=(h,c)=>`<details class="fold"><summary>${h}</summary><p>${c}</p></details>`;
function help(){
 sheet('How it works',`<p>Take the first pump as station officer. Each turnout is fictional. You make the decisions, from the crew brief to making the scene safe.</p>
 <h3>Speak first</h3><p>Say your decision and the reason for it. In <b>Free recall</b>, reveal the options when ready. <b>Guided</b> gives you prompts straight away. Both use the same incidents.</p>
 <h3>Work the incident</h3><p>Request reports, brief your crew and give a SITREP. Press <b>Read aloud</b> to hear updates at a comfortable speed. The simulated clock advances with events. Real work often happens in parallel.</p>
 <h3>Review and repeat</h3><p>Choices have scripted consequences. Compare spoken answers yourself and tick only the points you covered. Use your debrief to practise one decision again or try the other change in conditions.</p>
 <p>These stage drills use no microphone. The separate residential simulator offers optional voice input. Typed notes stay in this browser. Use fictional details only. Scene art is illustrative. Base decisions on the reports.</p>
 ${btn('settings','Training modes and audio','settings')} ${btn('sources','Sources','book','light')}`)
}
function settings(){
 sheet('Training modes and audio',`<p>Mode changes apply to your next call. Your paused exercise keeps its original mode.</p>
 <div class="seg">${['recall','guided'].map(m=>btn('mode',modeName(m),'','mode',`data-id="${m}" aria-pressed="${state.mode===m}"`)).join('')}</div>
 <p><b>Free recall</b> · Say or type your plan before seeing options.</p><p><b>Guided</b> · Use hints and choices from the start.</p>
 <h3>Reading speed</h3><div class="seg">${[.8,1,1.2].map(n=>btn('rate',n+'×','','mode',`data-id="${n}" aria-pressed="${state.speed===n}"`)).join('')}</div>
 <p>Read-aloud uses your browser’s English voice or a built-in synthetic recording. Place names may sound different. The full message is always displayed. All exercise responses are text or self-review.</p>
 ${btn('close','Done','check','primary')}`)
}
function guide(){
 sheet('Practice reference',`<p>Memory prompts for the exercises. Check live procedures with your brigade. Urgent safety and life messages take priority.</p>
 ${fold('Arrival and FireCom',Object.entries(arrivalCodes).map(([k,v])=>'<b>'+k+'</b> · '+v).join('<br>')+'<br><br>Use priority for urgent traffic, including persons reported, greater alarms, urgent assistance and Mayday. Routine for non-urgent traffic. <br><br>IRG pp. 2, 6.')}
 ${fold('Size-up and escalation','Observe the whole incident where safe. Use other viewpoints when access is limited. Gather and verify information, identify hazards and anticipate escalation. What could get worse, how bad could that be, and what will you need?<br><br>For a building, number sides clockwise from the front. Sector 1 front, 2 left as you face the building, 3 rear, 4 right. Check people, access, water and utilities.<br><br>M1 TM §§3.2.6–17 · IRG pp. 2, 6.')}
 ${fold('Dynamic risk assessment','What can be saved? Identify objectives and hazards. Weigh likelihood and consequence. Select and assess a strategy, apply controls, communicate and task. Reassess and record changes. Withhold or stop unsafe work. Check Safety Officer appointment requirements in IS1 POP pp. 4–5.')}
 ${fold('Plan and task','<b>Aim</b> · Intended outcome.<br><b>Strategy</b> · Overall approach within your capacity.<br><b>Tactics</b> · The actions that make it work.<br><b>Tasking</b> · Who does what, where, limits, hazards and what to report back. Ask for confirmation.<br><br>SO Incident Ground Supervision pp. 10–14.')}
 ${fold('Radio and handover','In this exercise begin FireCom SITREPs with the OIC’s rank and surname. Include address or Safe Forward Point changes. The standard live exercise allows up to 5 minutes after arrival, then up to 30 minutes between reports. Reassess significant changes sooner.<br><br><b>SHURTS</b> · Incident ground or handover. Size-up, Hazards, Using, Requirements, Tactics, Structure.<br><br><b>HAULET</b> · FireCom property SITREP. Height, Area, Used as, Location of fire, Equipment in use, Tactical mode.<br><br><b>CAN</b> · Sector update. Conditions, Actions, Needs.<br><br><b>CHAT</b> · Clinical handover. Chief complaint, History, Assessment, Treatment.<br><br>IRG pp. 4, 31.')}
 ${fold('Fire, vegetation and hazmat','<b>RECEO</b> · Risk to life, Exposures, Containment, Extinguishment, Overhaul.<br><br><b>BSAHF</b> · Building, Smoke, Air track, Heat, Flame.<br><br><b>LACES</b> · Lookouts, Awareness and anchor points, Communications, Escape routes, Safety zones. Confirm more than one suitable escape route and safety zone.<br><br><b>RICIMD</b> · Risk to life, Isolate, Contain, Identify, Make safe, Decontaminate. Consider urgent decon early.<br><br>IS1 GD pp. 5–6.')}
 ${fold('Make safe and close','Check what is still hazardous, who may be exposed, what needs to stay in place, and who accepts responsibility. Preserve evidence and make the necessary notifications. Confirm and record handover, security and rechecks. Report actual resource status. Address exposure, decon, readiness, welfare and lessons.<br><br>M1 TM §4.5 · IRG pp. 69–74 · IS1 SOPa pp. 2–3.')}
 ${btn('sources','View training sources','book','soft')}`)
}


function sources(){
 sheet('Training sources',`<p>First Due is an independent rehearsal tool. It has no connection to dispatch systems and has not been endorsed or validated by Fire and Emergency New Zealand.</p>
 <h3>Supplied reference material</h3>
 <ul><li><b>IRG</b> · Incident Response Guide, November 2024 v1.0. Arrival codes and radio formats follow this edition.</li>
 <li><b>M1 TM</b> · Incident Management – Command and Control, sections 3, 4 and 6. The supplied transition copy contains legacy material.</li>
 <li>Station Officer Programme · Role Familiarisation, Incident Ground Supervision and Specific Incidents. Senior Firefighter Programme · Incident Ground Supervision.</li>
 <li>Respiratory protection equipment, E3-2 RG, section 3. BA operations require the full current procedures.</li></ul>
 <h3>Fire and Emergency NZ updates</h3>
 <p>Use current doctrine and local instructions ahead of older aids. The hazmat prompt includes decontamination as shown in the March 2026 IS1 guideline.</p>
 <ul>
 <li><a target="_blank" rel="noopener noreferrer" href="https://portal.fireandemergency.nz/documents/is1-operational-safety/">IS1 operational safety suite</a></li>
 <li><a target="_blank" rel="noopener noreferrer" href="https://portal.fireandemergency.nz/assets/FENZ-documents/Response-capability/IS1-SOPa-Operational-safety-procedure.pdf">IS1 SOPa · Operational safety procedure</a></li>
 <li><a target="_blank" rel="noopener noreferrer" href="https://portal.fireandemergency.nz/assets/FENZ-documents/Response-capability/IS1-GD-Operational-safety-guideline.pdf">IS1 GD · Operational safety guideline</a></li>
 <li><a target="_blank" rel="noopener noreferrer" href="https://portal.fireandemergency.nz/notices-news-and-events/news/keeping-safe-when-working-with-moving-vehicles-near-miss-reporting/">Working near moving vehicles</a></li>
 <li><a target="_blank" rel="noopener noreferrer" href="https://www.fireandemergency.nz/assets/Documents/OIA-responses/OIA19525-Policies-related-to-FENZ-staff-providing-medical-interventions-Appendix-One.pdf#page=18">Medical co-response · Scene assessment</a></li>
 </ul><h3>Exercise boundaries</h3><p>Addresses, messages, timing, available crews and consequences are fictional. The exercises simplify simultaneous work into decisions. Examples are discussion prompts. They do not prescribe entry, clinical care, tactical distances or authority to release a site. Validate your approach with a qualified trainer.</p>`)
}
function stopSpeech(){
 if(reading){reading.innerHTML=reading.dataset.prev;reading.classList.remove('speaking');reading=null}
 if(voicePlay?.pause)voicePlay.pause();
 voicePlay=null;
 if('speechSynthesis' in window)try{speechSynthesis.cancel()}catch{}
}
function speak(el){
 if(reading===el){stopSpeech();return}
 stopSpeech();const a=current(),kind=el.dataset.read,c=kind==='turnout'?state.selected:a.c;
 const t=textForSound(c,kind,a,slot);
 const noVoice=()=>{stopSpeech();toast('Audio unavailable. The full message is shown on screen.')};
 reading=el;el.dataset.prev=el.innerHTML;el.innerHTML=icon('stop')+'Stop';el.classList.add('speaking');
 const playClip=()=>{
   if(reading!==el)return;
   const clip=new Audio('sound/'+audioKey(c,kind,a,slot)+'.mp3');
   voicePlay=clip;clip.playbackRate=state.speed;
   clip.onended=()=>{if(voicePlay===clip)stopSpeech()};
   clip.play().catch(()=>{if(voicePlay===clip)noVoice()})
 };
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return playClip();
 try{
 const utter=new SpeechSynthesisUtterance(t.replaceAll('BA ','B A ').replaceAll('PPE','P P E').replaceAll('AED','A E D').replaceAll('FireCom','Fire com'));
 const voices=speechSynthesis.getVoices(),v=['en-NZ','en-AU','en-GB','en'].map(n=>voices.find(v=>v.lang.startsWith(n))).find(Boolean);
 if(!v)return playClip();
 utter.voice=v;utter.lang=v.lang;utter.rate=state.speed;utter.volume=.95;voicePlay=utter;
 utter.onend=()=>{if(voicePlay===utter)stopSpeech()};
 utter.onerror=()=>{if(voicePlay===utter)playClip()};
 speechSynthesis.speak(utter);
 setTimeout(()=>{if(voicePlay===utter&&!speechSynthesis.speaking)playClip()},2800)
 }catch{playClip()}
}
modal.addEventListener('close',()=>{pending=null;stopSpeech()});
modal.addEventListener('click',ev=>{if(ev.target===modal){const r=modal.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)modal.close()}});
document.addEventListener('input',ev=>{
 const el=ev.target,t=el.dataset,a=current();
 if(t.habit!=null&&reviewing){reviewing.habit=el.value;save();return}
 if(!a)return;
 if(t.risk!=null)a.draft.risk=el.value;
 if(t.note!=null)a.draft.note=el.value;
 if(t.plan!=null)a.draft.plan[Number(t.plan)]=el.value;
 if(t.count!=null){let n=Number(t.count);a.draft.checked=a.draft.checked.filter(x=>x!==n);if(el.checked)a.draft.checked.push(n)}
 save()
});
document.addEventListener('click',ev=>{
 const el=ev.target.closest('button[data-do]');if(!el||el.disabled)return;
 const act=el.dataset.do,id=el.dataset.id,i=Number(id),a=current(),d=a?.draft;
 switch(act){
 case 'speak':return speak(el);
 case 'home':case 'pause':return startPage();
 case 'log':return showLog();
 case 'resume':attempt=null;slot=null;return exercise();
 case 'review':return showReview(state.history[i]);
 case 'backreview':return showReview(reviewing);
 case 'guide':return guide();
 case 'help':return help();
 case 'settings':return settings();
 case 'sources':return sources();
 case 'rate':state.speed=i;save();return settings();
 case 'mode':stopSpeech();state.mode=id;save();if(page==='start')drawLobby();if(modal.open)settings();else document.querySelector('.mode[aria-pressed="true"]')?.focus({preventScroll:true});return;
 case 'choose':stopSpeech();state.selected=i;save();drawLobby();document.querySelector('.scene[aria-pressed="true"]')?.focus({preventScroll:true});if(innerWidth<720)document.querySelector('.hero').scrollIntoView({behavior:'smooth',block:'start'});return;
 case 'random':return promptStart(Math.floor(Math.random()*calls.length));
 case 'start':return promptStart(state.selected);
 case 'same':return promptStart(reviewing.c,reviewing.variant);
 case 'repeat':return promptStart(reviewing.c,1-reviewing.variant);
 case 'drill':slot=null;attempt=initRun(reviewing.c,'recall',reviewing.variant,i,reviewing.path,true);return exercise();
 case 'export':return exportReview();
 case 'delete':return confirmModal('Delete this debrief?','This removes the call and your notes from this browser.','Delete debrief',()=>{state.history=state.history.filter(h=>h!==reviewing);save();showLog()});
 case 'close':case 'cancel':return modal.close();
 case 'accept':{let fn=pending;modal.close();if(fn)fn();return}
 case 'turnoutmap':{
  const s=calls[a.c],lines=turnoutLines(s);
  return sheet('Exercise map',`<div class="turnout-map">${turnoutMap(lines,s.id)}</div>
    <p><b>${esc(lines[2])}</b><br>${esc(lines[3])}</p>
    <p>Fictional layout for practice only.</p>`);
 }
 case 'timeline':return sheet('Incident log · '+Turnout.reference(a.started),logText(a,Math.max(1,a.i)));
 case 'reveal':d.shown=true;break;
 case 'compare':d.comparing=true;break;
 case 'look':slot=i;if(!d.views.includes(i))d.views.push(i);save();refreshDecision(false);document.querySelector('[data-do="look"][data-id="'+i+'"]')?.focus({preventScroll:true});return;
 case 'traffic':(d.traffic??=[]).push(id);break;
 case 'pick':d.retry=false;d.attempts.push(i);break;
 case 'retry':d.retry=true;break;
 case 'next':if(!commit(a))return;slot=null;if(a.ended)return finish(a);save();return exercise();
 default:return;
 }
 save();refreshDecision()
});
window.addEventListener('pagehide',stopSpeech);
startPage();


function trafficPanel(a,d){
 let [message,correct,why]=traffic[a.c],answered=d.traffic?.at(-1);
 return `<div class="sample"><div class="cap">Voice message · FireCom</div><p>${message}</p>
 <b>Which call type would you use?</b>
 ${answered===correct?tip('Confirmed.',why,'check'):`<div class="choices codes">${['P','R'].map((s,i)=>btn('traffic',s+' · '+(i?'Routine':'Priority'),'','choice',`data-id="${s}"`)).join('')}</div>
 ${answered?tip('Reconsider.',why,'haz'):''}`}</div>`;
}
function riskPanel(a,d){
 return `<div class="sample"><div class="cap">Reassess and record</div><p>Once the immediate danger is addressed, brief the crew. Tick what you covered.</p>
 <div class="checklist">${dynamicChecks[a.c].map((txt,i)=>`<label><input type="checkbox" data-count="${i}" ${d.checked.includes(i)?'checked':''}><span>${txt}</span></label>`).join('')}</div>
 <label class="write"><span>Updated risk assessment <em>Optional</em></span>
 <textarea rows="3" maxlength="900" data-risk placeholder="Hazard, likelihood and consequence, controls, who checks and when…">${esc(d.risk)}</textarea></label></div>`;
}
