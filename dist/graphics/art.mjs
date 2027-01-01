// Four fixed camera plates. Every visible effect is driven by a public observation.
export function artwork(House){
const photo=new Image();photo.src='art/elevations.webp';
const panes=[
 [[175,187,171,86],[554,188,82,74]],
 [[253,190,98,87],[511,190,92,87]],
 [[205,184,140,88],[526,184,84,71]],
 [[267,193,91,85],[516,193,89,84]]
];
let raf=0,last=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const C=(v,min=0,max=1)=>Math.max(min,Math.min(v,max));
function haze(g,x,y,rx,ry,colour,a){
 g.save();g.translate(x,y);g.scale(rx,ry);const grd=g.createRadialGradient(0,0,0,0,0,1);
 grd.addColorStop(0,'rgba('+colour+','+a+')');grd.addColorStop(.5,'rgba('+colour+','+a*.7+')');grd.addColorStop(1,'rgba('+colour+',0)');
 g.fillStyle=grd;g.fillRect(-1,-1,2,2);g.restore()
}
function plume(g,t,x,y,volume,drift,strong,sky=false){
 if(volume<.06)return;
 g.save();
 const base=sky?Math.max(12,volume*47):12+volume*31;
 for(let i=0;i<55;i++){
  const u=((i*.618034+t*(.105+.105*volume))%1), h=u*(y+48),spread=base*(.64+u*1.3);
  const dx=drift*(12*Math.sqrt(u)+u*u*127)+Math.sin(14*u+t+i*33.1)*spread*.57;
  const tint=Math.round((strong?52:105)+(1-volume)*68+Math.sin(i)*15+u*26);
  haze(g,x+dx,y-h,spread*1.2,spread,tint+','+(tint-2)+','+(tint-5),(.48+volume*.29)*Math.sqrt(volume)*(1-u*.77));
 }
 g.restore()
}
// Advection in a small noise field, projected onto the specific opening.
// Reuse one low-resolution surface so extra particles never slow the incident clock.
const texture=document.createElement('canvas');
texture.width=96;texture.height=112;
const tg=texture.getContext('2d'),image=tg.createImageData(96,112);
const noiseTable=Float32Array.from({length:65536},(_,i)=>{const v=Math.sin((i+1)*138.121)*2359.33;return v-Math.floor(v)});
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),a=(i+256*j)&65535;
 let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
 return (1-v)*((1-u)*noiseTable[a]+u*noiseTable[(a+1)&65535])+v*((1-u)*noiseTable[(a+256)&65535]+u*noiseTable[(a+257)&65535]);
}
function flames(g,x,y,w,h,v,t){
 if(v<=.15)return;
 const px=image.data;
 for(let j=0;j<112;j++){
  const up=1-j/112,clock=t*2.28+up*3.6,distort=(noise(1.3,clock*.8)-.5)*up*.48;
  for(let i=0;i<96;i++){
   const u=i/96-.5,wind=u+distort+(noise(u*6+35,clock*2.5)-.5)*.16;
   const broad=noise(wind*6+18,clock+3);
   const detail=noise(58+wind*18,clock*2.4)*.31+noise(wind*41,clock*5.4)*.13;
   const core=(.53+.53*broad+detail*.76)-Math.abs(wind)*(.97+up*.45);
   const power=(core-up*1.1)*1.55-.06;
   const k=(j*96+i)*4;
   px[k]=245+power*70;px[k+1]=30+power*214;px[k+2]=4+Math.pow(Math.max(0,power),3)*82;
   px[k+3]=235*C(power*3.2)*C((.5-Math.abs(u))*11)*C(up*7);
  }
 }
 tg.putImageData(image,0,0);
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.74;
 const ht=h*Math.pow(v,.7);
 g.drawImage(texture,x,y-ht,w,ht);
 g.restore()
}
function draw(canvas,o,s,t){
 if(!canvas||!photo.naturalWidth||!o)return;
 const g=canvas.getContext('2d'),num=o.num,i=num-1;
 const h=+House.clock(s,o.t).slice(0,2);
 const night=h<6||h>=20, dusk=h===6||h===19;
 const drift=([0,1,0,-1][i]*({N:1,S:-1}[o.wind]||0)+[1,0,-1,0][i]*({W:1,E:-1}[o.wind]||0))*House.windPower(s);
 const sky=s.cfg.sky;
 g.filter='none';g.globalAlpha=1;g.globalCompositeOperation='source-over';
 g.drawImage(photo,(i%2)*836+1,(i>1?471:0)+1,834,468,0,0,836,470);
 g.fillStyle=night?'#031025bf':dusk?'#59263e70':sky==='Fine'?'#ffde9119':sky==='Rain'?'#1c355749':'#21304212';g.fillRect(0,0,836,470);
 if(night)haze(g,415,324,395,212,'222,221,191',.23);
 if(o.sky>.19){
  g.save();g.beginPath();g.moveTo(50,155);g.lineTo(393,79);g.lineTo(720,150);g.lineTo(950,150);g.lineTo(950,-10);g.lineTo(-10,-10);g.lineTo(-10,155);g.clip();
  plume(g,t,420,119,o.sky,drift,false,true);g.restore();
 }
 if(o.level){
  g.fillStyle=o.level===2?'#252426':'#352e2c9c';
  g.beginPath();g.moveTo(253,111);g.lineTo(331,128);g.lineTo(412,o.level===2?177:144);g.lineTo(514,115);g.lineTo(566,162);g.lineTo(267,155);g.fill();
  g.lineWidth=5;g.strokeStyle='#675245';for(let b=0;b<5;b++){g.beginPath();g.moveTo(277+42*b,130);g.lineTo(367+37*b,147+24*(b%2));g.stroke()}
 }
 o.win.forEach(({f,m,v,d},index)=>{
  const [x,y,w,height]=panes[i][index],cx=x+w*.5;
  if(i===2&&index===0&&!v&&!d){
   g.fillStyle='#454449';g.fillRect(x-15,y-6,74,39);g.strokeStyle='#c8c9be';g.lineWidth=5;g.strokeRect(x-6,y-4,62,35)
  }
  g.save();g.beginPath();g.rect(x,y,w,height);g.clip();
  g.fillStyle='rgba(22,19,18,'+(d?.85:Math.min(.77,m))+')';g.fillRect(x,y,w,height*(d?1:Math.min(1,m+.1)));
  if(f>.15){haze(g,cx,y+height,w,height*1.7,'255,88,5',.37+f*.5);flames(g,x,y+height+13,w,height*1.62,f,t+index)}
  if(!v){g.fillStyle='#756b60';g.fillRect(cx-3,y,5,height)}
  g.restore();
  if(f>.15){
   g.globalCompositeOperation='screen';haze(g,cx,y+height*.55,w*1.34,122,'250,78,5',(.39+.05*Math.sin(t*12))*f);g.globalCompositeOperation='source-over'
  }
  if(d){g.fillStyle='#1a161265';g.fillRect(x-4,y-25,w+8,26)}
  if(v||m>.09){
    const sm=m*(v?.95:.35);
    const outlet=cx-(num===3&&!index?30:0);
    plume(g,t+index*14,outlet,v?y+10:y-9,sm,drift,f>.38);
    if(sm>.5)plume(g,t+index*14+6,outlet+16,y+8,sm*.6,drift+.20,f>.55)
  }
  if(f>.64&&v)flames(g,cx-w*.45,y+53,w*.85,137,f,t+1.5)
 });
 if(o.neighbour)flames(g,num===2?8:718,437,110,238,.86,t);
 if(sky==='Mist'){g.fillStyle='#d4dce750';g.fillRect(0,0,836,470)}
 if(sky==='Rain'){g.strokeStyle='#c8e1fa6a';g.lineWidth=1.15;g.beginPath();for(let j=0;j<162;j++){
   let x=(j*53.351+838+t*80*drift)%838,y=(j*123.47+640*t)%500;g.moveTo(x,y);g.lineTo(x+3*drift,y+15)
  }g.stroke()}
}
function animate(canvas,get){
 cancelAnimationFrame(raf);if(!canvas)return;
 function step(now){
  if(!canvas.isConnected)return;
  if(!document.hidden&&(now-last>=58||!now||reduced.matches)){
    const [o,s,live]=get();draw(canvas,o,s,live&&!reduced.matches?now/1000:3);last=now;
    if(!live||reduced.matches)return
  }
  raf=requestAnimationFrame(step)
 }
 if(photo.complete&&photo.naturalWidth)step(0);else photo.addEventListener('load',()=>step(0),{once:true})
}
function map(s,sel,zoom=1){
 const scene=s.phase==='scene'||s.phase==='done';
 const pump={ 'Near side':135,'Drive':475,'Far side':640 }[s.park];
 const spots=[[388,369],[187,207],[388,51],[574,207]];
 const pin=(n,x,y)=>{
  const r=House.latest(s,n),col=s.place===n?'#ff7847':r?'#8ae2cb':'#f0f5f7';
  return `<g class="hit" transform="translate(${x},${y})" role="button" tabindex="0" data-run="sector" data-val="${n}" aria-label="Sector ${n} ${House.sectors[n-1]}">
  <rect x="-54" y="-26" width="108" height="52" fill="#14222e" stroke="${col}" stroke-width="${sel===n?5:2}" rx="12"/>
  <text fill="${col}" y="7">S${n} ${s.marks[n]?'⚠':s.place===n?'•':r?'·':''}</text></g>`
 };
 const trees=[[70,60,52],[131,123,23],[105,260,36],[66,322,55],[621,40,24],[532,55,37],[742,59,55],[696,355,35],[746,310,47],[214,75,24]];
 return `<svg viewBox="0 0 780 500" class="siteplan" style="width:${zoom*100}%" role="group" aria-label="Scene map with north at top">
 <defs><pattern id="tiles" width="8" height="8" patternUnits="userSpaceOnUse"><path stroke="#a9bacb44" d="M2 0V8"/></pattern></defs>
 <path fill="#263c39" d="M0 0H780V500H0Z"/><path fill="#36564b" d="M141 0H633V410H141Z"/>
 <path stroke="#a7b8a299" stroke-width="3" fill="none" d="M142 30H632V410H141Z"/>
 <path fill="#788584" d="M359 304H399V420H359ZM474 305H551V430H474Z"/>
 <rect y="412" width="780" height="88" fill="#394552"/><path stroke="#96a79e" stroke-width="5" d="M0 410H780"/><path stroke="#dde2d980" stroke-width="2" stroke-dasharray="22 19" d="M0 473H780"/>
 ${trees.map(([x,y,r])=>`<circle cx="${x+5}" cy="${y+7}" r="${r}" fill="#142e2c"/><circle cx="${x}" cy="${y}" r="${r}" fill="#386354" stroke="#517963" stroke-width="3"/><circle cx="${x-6}" cy="${y-6}" r="${r*.71}" fill="#457459"/>`).join('')}
 ${s.wild?`<rect x="245" y="101" width="280" height="200" fill="#728451" stroke="#d1d589" stroke-width="3"/>
 <path d="M${245+14*s.site.track} 210v105" stroke="#d3bd95" stroke-width="11"/>
 <text x="385" y="157">${s.site.width} m block</text>
 <text x="385" y="192">${s.site.slope?'Rises north':'Flat pasture'}</text>
 <text x="385" y="255">Farm track</text>`:` <rect x="-103" y="100" width="178" height="144" fill="#55636c"/><rect x="645" y="116" width="213" height="161" fill="#627179"/><text x="${s.site.exposureSector===2?40:712}" y="206">No. ${s.site.number+(s.site.exposureSector===2?-2:2)}</text>
 <rect x="255" y="118" width="282" height="194" fill="#14271f77"/><rect x="244" y="106" width="282" height="194" fill="#748494"/><rect x="244" y="106" width="282" height="194" fill="url(#tiles)"/>
 <path fill="#10223340" d="M244 106L334 201H436L526 106V300L436 201H334L244 300Z"/><path fill="none" d="M244 106L334 201H436L526 106M244 300L334 201H436L526 300" stroke="#bac7d4" stroke-width="3"/>
 <rect x="302" y="172" width="163" height="61" rx="6" fill="#25333e"/><text x="383" y="196">No. ${s.site.number}</text><text x="383" y="220" style="font-size:18px">${s.site.width} × ${s.site.depth} m</text>
`}
 ${scene&&s.camera?`<g transform="translate(${385+s.camera.x*141/(s.site.width/2+7)},${201+s.camera.z*103/(s.site.depth/2+7)}) rotate(${s.camera.yaw*180/Math.PI})"><path fill="#ffd879" d="M0 -18L10 11L0 6L-10 11Z" stroke="#0e1823" stroke-width="2"/></g>`:''}
 ${s.office.cordon?'<rect x="150" y="36" width="470" height="350" fill="none" stroke-dasharray="15 8" stroke="#ffd15f" stroke-width="4"/>':''}
 <circle cx="200" cy="391" r="15" fill="#d8be5d"/><text x="200" y="399" style="fill:#1b282b">H</text>
 ${scene?spots.map(([x,y],i)=>pin(i+1,x,y)).join(''):''}
 ${scene?s.crew.map((c,j)=>c.job&&c.place?`<g transform="translate(${spots[c.place-1][0]-48+j*24},${spots[c.place-1][1]+33})"><circle r="13" fill="#102333" stroke="#64deea"/><text y="7" style="font-size:17px">${(j?j:'D')}</text></g>`:'').join(''):''}
 <text x="388" y="493" style="font-size:18px">${s.site.street.toUpperCase()}</text>
 ${pump?`<g transform="translate(${pump},440)"><rect x="-54" y="-17" width="108" height="35" fill="#ba302b" stroke="#f99d7e" stroke-width="2" rx="5"/><path stroke="#ddd" stroke-width="5" d="M-38 -16V15M29 -16V15"/><text x="-3" y="7">P1</text></g>`:['Near side','Drive','Far side'].map((k,i)=>`<g role="button" tabindex="0" class="hit" aria-pressed="${sel===k}" data-run="spot" data-val="${k}" transform="translate(${[135,475,641][i]},440)"><rect x="-71" y="-21" width="142" height="42" rx="9" fill="${sel===k?'#af4826':'#152431'}" stroke="#ced6dc"/><text y="7">${k}</text></g>`).join('')}
 <g transform="translate(708 54)"><rect x="-65" y="-28" width="130" height="55" rx="8" fill="#162835"/>
 <text y="7" style="font-size:18px">${s.cfg.speed==='Calm'?'Calm':'Wind from '+s.wind}</text></g>
 <g transform="translate(42 37)"><circle r="29" fill="#162835"/><path fill="#fd8455" d="M0 -26L7 -5H-7Z"/><text y="18">N</text></g>
 </svg>`
}
return {map,animate,flames,haze,plume};
}
