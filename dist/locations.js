'use strict';
// Shared presentation for the fire exercises and short drills. Only the
// officer's phase, clock and reported conditions feed the pre-arrival views.
const ResponseView=(()=>{
 const phases={
  turnout:{title:'On station',icon:'bay'},
  route:{title:'En route',icon:'appliance'},
  scene:{title:'On scene',icon:'pin'}
 };
 Object.assign(icons,{
  bay:'<path d="M2 21V8l10-5 10 5v13M1 21h22M6 21V10h12v11M6 14h12M6 17.5h12M12 4V1"/>',
  appliance:'<path d="M3 17H2V8h12v9H9m5-7h5l3 4v3h-1.5M14 17h1.5M3 5h10m3 2h2M5 11h6M5 14h6M17 10v4h5"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/>'
 });
 const station='art/appliance-bay.webp';
 const stationAlt='A red pump appliance beside the helmets and turnout gear in the station bay';
 function header(phase,context,clock,controls){
  const {title,icon:mark}=phases[phase];
  return `<div class="runbar location-bar" data-location="${phase}">
   <div class="place-title"><div class="place-mark">${icon(mark,27)}</div>
    <div><div class="hc">${context}</div><h1>${phase==='route'?'K1 · ':''}${title}</h1></div></div>
   <div class="timebox">${icon('clock',19)}<time id="ctime">${clock}</time></div>${controls}</div>`;
 }
 function cover(css){
  return `<img class="${css}" src="${station}" alt="${stationAlt}" width="1536" height="768" fetchpriority="high">`;
 }
 function picture(phase,clock,rural,sky){
  const hour=Number(clock.split(':')[0]);
  const light=hour<6||hour>=20?'night':'day';
  const cab='art/cab-'+(rural?'rural':'town')+'-'+light+'.webp';
  if(phase==='turnout'){
   // Warm just the likely cab image while the officer briefs the crew.
   // Re-evaluate light at K1 in case the exercise crossed dawn or dusk.
   return `<span class="station-view ${light}">${cover('bay-view')}</span>
    <link rel="preload" as="image" fetchpriority="low" href="${cab}">`;
  }
  const twilight=hour===6||hour===19;
  const weather=({Overcast:'cloud',Mist:'mist',Rain:'rain'})[sky]||'fine';
  const description=`View from the officer’s seat along a ${rural?'country road':'residential street'} by ${light}`;
  return `<span class="cab-view ${light} ${weather}${twilight?' twilight':''}">
    <img src="${cab}" width="834" height="468" alt="${description}" fetchpriority="high">
    <span class="windscreen" aria-hidden="true"></span></span>`;
 }
 function stationHeader(clock,rural,header){
  return `<div class="location-art turnout-bay" data-location="turnout">
   ${picture('turnout',clock,rural)}
   ${header}
  </div>`;
 }
 function dispatch(phase,clock,rural,sky,address,message,listen,conditions){
  const first=phase==='turnout';
  return `<section class="card dispatch-view" data-location="${phase}">
   <div class="location-art">
    ${picture(phase,clock,rural,sky)}
    <button class="location-map" type="button" data-run="premap" aria-haspopup="dialog">
     <span>${icon('map',18)} Scene map</span>
    </button>
   </div>
   <div class="call">
    <div class="between"><div class="hc">${icon('radio',18)}FireCom · ${first?'Turnout':'Approach'}</div>${listen}</div>
    ${first&&message.includes('\n')?'<div class="turnout-slip">'+message.split('\n').map(line=>'<span>'+line+'</span>').join('')+'</div>':'<h2>'+address+'</h2><p>'+message+'</p>'}
    <div class="wx">${conditions}</div>
   </div>
  </section>`;
 }
 function drill(i,id,clock,firstLook=false){
  // Arrival is the first sight of the incident. Once the incident is under
  // control, don't present the original fire as a current observation.
  if(i>=8)return '';
  const phase=i===0?'turnout':i<(firstLook?2:3)?'route':'scene';
  const rural=['crash','wild','spill'].includes(id);
  const art=phase==='scene'?`<img src="art/${id}.webp" alt="Incident illustration">`:
   picture(phase,clock,rural,id==='crash'?'Rain':'Fine');
  return `<div class="location-art drill-view" data-location="${phase}">${art}
   <span class="place-tag">${icon(phases[phase].icon,17)}${phase==='route'?'K1 · ':''}${phases[phase].title}</span></div>`;
 }
 // Keep the dispatch and form mounted behind the map. The position is
 // provisional until the officer submits the arrival decision.
 function mapPanel(phase,svg,spot){
  return `<div class="position-map">${svg}</div>
   <p class="muted">North is up. H marks a mapped hydrant. Water flow is unconfirmed. Select a pump position on the road.</p>
   <div class="map-spots" role="group" aria-label="Pump position">
    ${['Near side','Drive','Far side'].map(name=>`<button type="button" data-run="spot" data-val="${name}" aria-pressed="${name===spot}">${name}</button>`).join('')}
   </div>
   <div class="map-choice"><span>Pump position · <b aria-live="polite">${spot}</b></span>
    <button type="button" data-run="dismiss" class="primary">${phase==='turnout'?'Back to station':'Back to cab'}</button></div>`;
 }
 function updateMap(modal,svg,spot){
  const map=modal.querySelector('.position-map');
  const refocus=map.contains(document.activeElement);
  map.innerHTML=svg;
  for(const button of modal.querySelectorAll('.map-spots button')){
   button.setAttribute('aria-pressed',button.dataset.val===spot);
  }
  modal.querySelector('.map-choice b').textContent=spot;
  if(refocus)map.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
 }
 return {header,cover,stationHeader,dispatch,drill,mapPanel,updateMap};
})();
