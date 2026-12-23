// SVG lines use the same elapsed-time axis and vertical scale for both runs.
import {comparable} from '../replay/records.mjs';
export function gridView(site,m){
 const paint={f:'#ff693a',w:'#5dbef1',h:'#f5b452',b:'#493f3f',g:'#a69c58',s:'#487451',t:'#dfcca8'};
 const n=site.grid;
 return '<svg class="burngrid" viewBox="0 0 '+n+' '+n+'" role="img" aria-label="Heat and spread across the site, north up">'+
 Array.from(m.grid,(ch,i)=>'<rect x="'+i%n+'" y="'+Math.floor(i/n)+'" width="1" height="1" fill="'+paint[ch]+'"/>').join('')+
 '</svg><p class="legend">Orange flames · Gold hot spots · Blue wet · Charcoal burnt · Green scrub · Cream track</p>';
}
export const matches=(review,history)=>history.filter(r=>comparable(r,review));
export function plots(s,other,H){
 const a=s.trail,b=other?.trail||[],end=Math.max(1,s.t,other?.t||0);
 const lines=[['hrr','Heat release','kW'],['flow','Flow','L/min'],['tank','Tank','L'],['area',s.wild?'Area affected':'Rooms burning',s.wild?'m²':''],
  s.wild?['intensity','Front intensity','kW/m']:['temp','Hottest upper layer','°C']];
 const val=n=>Math.round(n).toLocaleString('en-NZ');
 return '<p class="legend"><b>Current run</b> · '+val(s.used)+' L discharged'+(other?' &nbsp; <strong>Comparison</strong> · '+val(other.used)+' L':'')+'</p>'+
 '<div class="plots">'+lines.map(([key,title,unit])=>{
  const extreme=key==='tank'?Math.min:Math.max;
  const max=Math.max(1,...a.map(v=>v[key]),...b.map(v=>v[key]));
  const series=(arr,col,dash)=>'<polyline fill="none" stroke="'+col+'" stroke-width="2.4" stroke-linejoin="round" '+(dash?'stroke-dasharray="5 4"':'')+' points="'+arr.map(v=>[2+v.t/end*286,81-v[key]/max*75].join(',')).join(' ')+'"/>';
  return '<div class="plot"><h3>'+title+'</h3><small>'+(key==='tank'?'Minimum ':'Peak ')+val(extreme(...a.map(v=>v[key])))+(other?' / '+val(extreme(...b.map(v=>v[key]))):'')+' '+unit+'</small>'+
   '<svg aria-label="'+title+' over time" role="img" viewBox="0 0 290 86"><path stroke="#394556" d="M2 6H288M2 43H288M2 81H288"/>'+series(a,'#ff966b',false)+series(b,'#89ddc6',true)+'</svg><div class="between"><small>Turnout</small><small>+'+H.duration(end)+'</small></div></div>';
 }).join('')+'</div>';
}
export function measures(m,wild){
 return '<div class="meters">'+[['Heat release',m.hrr+' kW'],['Flow',m.flow+' L/min'],['Water used',m.used+' L'],['Tank',m.tank+' L'],wild?['Burnt',m.area+' m²']:['Upper layer',m.temp+' °C'],['Wind from',m.wind]].map(([name,x])=>'<div><small>'+name+'</small><b>'+x+'</b></div>').join('')+'</div>';
}
