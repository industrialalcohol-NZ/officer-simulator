// Lightweight perspective renderer. Geometry is in world metres. Clip polygons
// against the near plane before projection. No simulation updates in draw().
import {vehicleX} from '../maps/sites.mjs';
import {cameraSpace,focalRatio,nearPlane,plotPosition,spawn} from '../core/walk.mjs';
const tau=Math.PI*2;
const azimuth=['N','NE','E','SE','S','SW','W','NW'];
const wave=n=>Math.sin(n*45.37)*.5+.5;

export function frame(canvas,scene,obs,camera,t,art){
 const g=canvas.getContext('2d'),{site}=scene,{width:W,height:H}=canvas;
 const {x:cx,z:cz,yaw:a}=camera,cs=Math.cos(a),sn=Math.sin(a),f=W*focalRatio;
 const h=Number(scene.cfg.start.slice(0,2))+Number(scene.cfg.start.slice(3))/60+obs.t/360;
 const night=h%24<6||h%24>=20;
 const mid=H*(site.wild?.51:.57);
 const dx=site.width/2,dz=site.depth/2;
 const elev=(x,z)=>site.wild?-site.slope*z:0;
 const eye=elev(cx,cz)+(site.wild?2.3:1.67);
 const local=cameraSpace(site,camera);
 const project=([x,y,z])=>[W/2+x*f/z,mid-y*f/z,f/z];
 function point(x,y,z){
  const v=local([x,y,z]);return v[2]>nearPlane?project(v):null;
 }
 function poly(points,colour,stroke){
  const q=points.map(local),out=[];
  for(let i=0;i<q.length;i++){
   const A=q[i],B=q[(i+1)%q.length];
   if(A[2]>=.1)out.push(project(A));
   if((A[2]>=.1)!==(B[2]>=.1)){
    const r=(.1-A[2])/(B[2]-A[2]);
    out.push(project([A[0]+r*(B[0]-A[0]),A[1]+r*(B[1]-A[1]),.1]));
   }
  }
  if(out.length<3)return;
  g.beginPath();out.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
  g.fillStyle=colour;g.fill();if(stroke){g.strokeStyle=stroke;g.stroke()}
 }
 function floor(x0,z0,x1,z1,c){
  poly([[x0,0,z0],[x1,0,z0],[x1,0,z1],[x0,0,z1]],c);
 }
 function grad(y,end,A,B){const v=g.createLinearGradient(0,y,0,end);v.addColorStop(0,A);v.addColorStop(1,B);return v}
 g.fillStyle=grad(0,mid,'#6688a3','#f6e7d0');g.fillRect(0,0,W,H);
 const van=mid-f*site.slope*cs;
 for(let j=0;j<3;j++){
  g.fillStyle=['#879aa0','#647c7d','#4a665d'][j];
  g.beginPath();g.moveTo(0,H);
  for(let x=0;x<=W+8;x+=8){
   const angle=a+Math.atan((x-W/2)/f);
   g.lineTo(x,van-62+j*22+Math.cos(angle*5+j)*18+Math.sin(angle*17+j*7)*9+Math.sin(angle*63)*2);
  }
  g.lineTo(W,H);g.fill();
 }
 g.fillStyle=grad(van,H,'#899460','#475e38');g.fillRect(0,van,W,H-van);
 floor(-160,dz+9,160,dz+15,'#626869');floor(-160,dz+8.1,160,dz+8.9,'#b2aca0');
 for(let x=-70;x<70;x+=6)floor(x,dz+12,x+3,dz+12.11,'#eee1bb');
 if(!site.wild){
  floor(-.76,dz,.76,dz+8.15,'#bcb8a7');floor(3.1,dz,6.4,dz+9,'#a5a79d');
  for(let z=0;z<8;z+=1.3)floor(-.76,dz+z,.76,dz+z+.025,'#8d8c83');
 }else{
  const lane=-dx+site.track*site.cell;
  floor(lane,dz,lane+site.cell,dz+9,'#c8b699');
 }
 function tree(x,z,r){
  const p=point(x,0,z);if(!p)return;
  const [X,Y,k]=p;if(X<-k*r||X>W+k*r)return;
  g.fillStyle='#493f33';g.fillRect(X-k*r*.06,Y-k*r*1.84,k*r*.12,k*r*1.84);
  for(let i=0;i<18;i++){
   const l=r*k;
   g.fillStyle=['#233e38','#314f3a','#436646','#597445','#6d834a'][i%5];
   g.beginPath();g.arc(X+Math.sin(i*14)*l*.52,Y-l*(1.44+i%5*.21),l*(.37+.23*wave(i)),0,tau);g.fill();
  }
 }
 for(let i=0;i<110;i++){const r=dx+23+wave(i)*27;tree(Math.sin(i*56)*r,Math.cos(i*56)*r,2+wave(i+1)*3)}
 function box(x,z,l,d,base,ht,col,side){
  const left=x-l/2,right=x+l/2,front=z+d/2,rear=z-d/2,top=base+ht;
  const u=cx<x?left:right,v=cz<z?rear:front;
  if(Math.abs(cx-x)>l/2)poly([[u,base,rear],[u,base,front],[u,top,front],[u,top,rear]],side||col);
  if(Math.abs(cz-z)>d/2)poly([[left,base,v],[right,base,v],[right,top,v],[left,top,v]],col);
  if(eye>top+elev(x,z))poly([[left,top,front],[right,top,front],[right,top,rear],[left,top,rear]],side||col);
 }
 function roadItems(){
 const pump=vehicleX[scene.park];
 if(pump!=null){
  const z=dz+11;
  box(pump,z,6.25,2.4,.42,2,'#c9392b','#b43229');
  box(pump,z,6.32,2.44,1.16,.21,'#ffe68c');
  box(pump+2,z,1.45,2.47,1.64,.66,'#31495b','#405867');
  box(pump-1,z,3.9,2.47,1.54,.75,'#a6adb1');
  box(pump+1.9,z,.46,1.9,2.45,.17,'#4eb5fd');
  for(const v of [-2,2])box(pump+v,z,1,2.5,.03,.69,'#242933');
 }
 const [hx,hz]=site.hydrant;box(hx,hz,.58,.55,0,.14,'#f5dc4d');
 }
 if(cz<=dz)roadItems();
 const sprites=[];
 function firefx(x,y,z,flame,smoke,wide=1){
  const p=point(x,y,z);if(!p||p[0]<-240||p[0]>W+240)return;
  sprites.push({p,flame,smoke,wide});
 }
 if(!site.wild){
  for(const side of [-1,1]){
   box(side*24,0,11,10,0,3.1,'#bfb8a3','#a39984');box(side*24,0,12,11,3.1,.46,'#525761');
   for(let i=-15;i<12;i+=2)box(side*17,i,.15,1.98,0,1.4,'#917459','#887458');
   tree(side*16,-9,2.2);
  }
  if(obs.neighbour)firefx(site.exposureSector===2?-18.5:18.5,3,0,.8,.9,2);
  floor(-dx-1.1,-dz-1,dx+2,dz+1,'#30392166');
  const e=site.ceiling+.56,peak=e+(obs.level===2?.28:obs.level?1.05:1.75);
  for(const [i,nx,nz,L,D] of [[0,0,1,dx,dz],[1,-1,0,dz,dx],[2,0,-1,dx,dz],[3,1,0,dz,dx]]){
   if(cx*nx+cz*nz<D)continue;
   const pos=(x,y,off=0)=>[nx*(D+off)+nz*x,y,nz*(D+off)-nx*x];
   function face(l,r,b,h,col,off=0){poly([pos(l,b,off),pos(r,b,off),pos(r,h,off),pos(l,h,off)],col)}
   face(-L,L,0,e,site.cladding);
   for(let y=.38;y<e;y+=.17)face(-L,L,y,y+.017,'#4b493d40');
   face(-L,L,0,.3,'#636363');face(-L,L,e-.39,e,'#40392d4f');
   if(i%2)face(-L,L,0,e,'#34425d42');
   face(-L,-L+.11,.26,e,'#f5ead3');face(L-.11,L,.26,e,'#f5ead3');
   if(i===0||i===2){
    face(-.68,.68,.22,2.54,'#fff4da');face(-.55,.55,.24,2.42,'#495f62');
    face(-.39,.39,1.46,2.27,'#79919e');face(.32,.41,1.18,1.26,'#f8cb83');
    face(-1.03,1.03,.08,.28,'#83817b',.42);
    face(-1,1,2.55,2.67,'#e4dbc7',.6);
    face(-1.02,1.02,2.66,2.74,'#394950',.65);
    face(-.94,-.87,.22,2.6,'#ece8e0',.52);
    face(.87,.94,.22,2.6,'#ece8e0',.52);
    if(i===0){
     const tag=point(...pos(-1.3,1.8,.02));
     if(tag){g.font='bold '+Math.min(36,tag[2]*.21)+'px sans-serif';g.fillStyle='#22303b';g.textAlign='center';g.fillText(site.number,tag[0],tag[1])}
    }
   }
   for(const j of [0,1]){
    const x=(j?1:-1)*L*.54,b=i%2?.8:1.12;
    const w=obs.num===i+1?obs.win[j]:obs.edges?.[i]?.[j];
    face(x-b-.12,x+b+.12,.87,2.47,'#fdf2dc');
    face(x-b,x+b,.98,2.38,w?.d?'#171c1b':'#24414a');
    if(!w?.v)face(x-b,x+b,1.48,2.38,'#567484');
    if(w?.m)face(x-b,x+b,2.38-w.m*1.4,2.38,'#262423c9');
    if(w?.f>.12)face(x-b,x+b,.98,1.37,'#f17831');
    face(x-b-.17,x+b+.17,.83,.91,'#fff6de',.06);
    if(!w?.v){face(x-.036,x+.036,.98,2.38,'#fdf3df');face(x-b,x+b,2.01,2.08,'#fdf3df')}
    if(w)firefx(...pos(x,1.03,.12),w.f,w.m*(w.v?1:.45),b*1.9);
   }
   const l=L+.36;
   if(i%2)poly([pos(-l,e),pos(l,e),pos(0,peak)],'#707973');
   else{
    poly([pos(-l,e,.42),pos(l,e,.42),pos(l,peak,-D),pos(-l,peak,-D)],'#46525b');
    for(let x=-l;x<l-.15;x+=.24)poly([pos(x,e,.42),pos(x+.035,e,.42),pos(x+.035,peak,-D),pos(x,peak,-D)],'#6f7880');
   }
   face(-l,l,e-.14,e+.06,'#e8ece9',.39);
   face(-l,l,e+.05,e+.16,'#414849',.39);
  }
  // A row of low shrubs adds parallax along the porch.
  if(cz>dz+.4)for(let i=0;i<23;i++){
   const x=-dx+.36+i*.35;if(x>-1.45&&x<1.5)continue;
   const p=point(x,.38+wave(i)*.14,dz+.45);if(!p)continue;
   const [X,Y,k]=p;
   for(let j=0;j<7;j++){
    g.fillStyle=['#253f33','#355238','#587334','#657f40'][j%4];
    g.beginPath();g.ellipse(X+k*.24*Math.cos(j*13+i),Y-k*.17*Math.sin(j*45),k*.21,k*.19,0,0,tau);g.fill();
   }
  }
  if(obs.sky>.19)firefx(0,peak,0,0,obs.sky);
 }else{
  floor(-dx,-dz,dx,dz,'#9f9558');
  const lane=-dx+site.track*site.cell;
  floor(lane,0,lane+site.cell,dz,'#c8b699');
  const terrain=[];
  for(let i=0;i<site.grid**2;i++){
   const x=i%site.grid,z=Math.floor(i/site.grid);
   if(x===site.track&&z>=site.grid/2)continue;
   const [X,,Z]=plotPosition(site,x,z);
   const p=point(X,0,Z);if(p&&p[0]>-100&&p[0]<W+100)terrain.push({p,i});
  }
  const lookup=new Map(obs.plot.map(v=>[v[1]*site.grid+v[0],v]));
  for(const {p:[x,y,k],i} of terrain.sort((a,b)=>a.p[2]-b.p[2])){
   const c=lookup.get(i),bush=scene.terrain[i];
   for(let j=0;j<5;j++){
    g.fillStyle=c?.[4]?'#373b32':bush?['#535f35','#5e7447','#697841'][j%3]:['#b9a05e','#bfa769','#9b884d'][j%3];
    g.beginPath();g.ellipse(x+k*(wave(j*46+i)-.5)*3,y-k*.27,k*.85,k*(c?.[4]?.2:bush?.79:.36),0,0,tau);g.fill();
   }
  }
  // Smoke can drift over the bare track. It is independent of plant geometry.
  for(const [x,z,flame,smoke] of obs.plot){
   if(!flame&&!smoke)continue;
   const [X,,Z]=plotPosition(site,x,z);
   firefx(X,.4,Z,flame,smoke,site.cell*.9);
  }
 }
 if(cz>dz)roadItems();
 if(night||scene.cfg.sky!=='Fine'){g.fillStyle=night?'#001633a8':scene.cfg.sky==='Mist'?'#ccd6dd50':'#2132552d';g.fillRect(0,0,W,H)}
 const drift=((obs.wind==='W'?1:obs.wind==='E'?-1:0)*cs+(obs.wind==='N'?1:obs.wind==='S'?-1:0)*sn)*(scene.cfg.speed==='Calm'?0:scene.cfg.speed==='Strong'?1:.48);
 // Budget detailed particles, never the presence of an observed fire.
 const ordered=sprites.sort((a,b)=>a.p[2]-b.p[2]);
 const detailedFlames=new Set(ordered.filter(v=>v.flame>.12).slice(-6));
 const plumeStride=Math.max(1,Math.ceil(ordered.filter(v=>v.smoke>.06).length/10));
 let count=0,smokeIndex=0;
 for(const sprite of ordered){
  const {p:[x,y,k],flame,smoke,wide}=sprite;
  const w=Math.min(440,k*wide);
  if(smoke>.06){
   if(!site.wild||smokeIndex++%plumeStride===0)art.plume(g,t+count,x,y-w*.53,smoke,drift,flame>.24||smoke>.44,k<22);
   else art.haze(g,x,y-w,w,w*1.8,'67,68,69',smoke*.8);
  }
  if(flame>.12){
   art.haze(g,x,y-w*.38,w*1.2,w,'255,121,32',.45);
   if(!site.wild||detailedFlames.has(sprite))art.flames(g,x-w*.5,y,w,w*1.48,flame,t+count*.23);
   else for(let j=0;j<7;j++){
    const k=wave(count+j*15+t*1.7);
    art.haze(g,x+w*(j-3)*.105,y-w*.22,w*.14,w*(.21+.51*k),'255,'+Math.floor(105+105*k)+',22',.96);
   }
  }
  count++;
 }
 if(scene.cfg.sky==='Rain'){
  g.strokeStyle='#daecff77';g.beginPath();
  for(let i=0;i<128;i++){const x=i*37%W,y=(i*89+t*650)%H;g.moveTo(x,y);g.lineTo(x+2,y+14)}g.stroke();
 }
}
export function mount(canvas,get,art,send){
 const manual=!!send,keys=new Set(),pad=canvas.closest('.walker'),compass=pad?.querySelector('output');
 const controller=new AbortController(),signal=controller.signal;
 const on=(target,k,f)=>target.addEventListener(k,f,{signal});
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let drag=null,angle=0,last=0,drawn=-1,dirty=true;
 if(manual){
  on(canvas,'pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX;canvas.focus({preventScroll:true})});
  on(canvas,'pointermove',e=>{if(drag!==null){angle+=(e.clientX-drag)*.006;drag=e.clientX}});
  on(canvas,'lostpointercapture',()=>drag=null);
  const valid=['w','a','s','d','arrowleft','arrowright','arrowdown','arrowup'];
  on(window,'keydown',e=>{
   if(document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey)return;
   const k=e.key.toLowerCase();if(valid.includes(k)){e.preventDefault();keys.add(k)}
  });
  on(window,'keyup',e=>keys.delete(e.key.toLowerCase()));
  on(window,'blur',()=>keys.clear());
  for(const b of pad.querySelectorAll('[data-motion]')){
   const k=b.dataset.motion;
   let started;
   on(b,'pointerdown',e=>{b.setPointerCapture(e.pointerId);started=performance.now();keys.add(k)});
   on(b,'lostpointercapture',()=>{
    const held=performance.now()-started;
    if(held>150)keys.delete(k);
    else setTimeout(()=>{if(performance.now()-started>=140)keys.delete(k)},160-held);
   });
   on(b,'click',e=>{if(e.detail===0){keys.add(k);setTimeout(()=>keys.delete(k),210)}});
  }
 }
 function draw(ms){
  if(!canvas.isConnected){controller.abort();return}
  requestAnimationFrame(draw);
  const dt=Math.min(.1,(ms-last)/1000);
  if(dt<.05&&last)return;
  last=ms;
  if(document.hidden){keys.clear();return}
  const [scene,o,live]=get();
  if(!o)return;
  if(manual&&document.querySelector('dialog[open]'))keys.clear();
  if(manual&&(keys.size||angle)){
   const down=(...ks)=>Number(ks.some(k=>keys.has(k)));
   const z=down('w','arrowup')-down('s','arrowdown'),x=down('d')-down('a');
   const yaw=scene.camera.yaw+angle+(down('arrowright')-down('arrowleft'))*dt*1.8;
   const v=dt*(scene.wild?7.5:3.6)/Math.max(1,Math.hypot(x,z));
   angle=0;
   send({kind:'move3',dx:v*(z*Math.sin(yaw)+x*Math.cos(yaw)),dz:v*(x*Math.sin(yaw)-z*Math.cos(yaw)),yaw});
   dirty=true;
  }
  if(!dirty&&(reduced||!live)&&drawn===o.t)return;
  const p=manual?scene.camera:spawn(scene,o.num);
  frame(canvas,scene,manual&&dirty?get()[1]:o,p,reduced||!live?1:ms/1000,art);
  if(compass)compass.textContent='S'+scene.place+' · '+azimuth[(Math.round(p.yaw*8/tau)%8+8)%8];
  drawn=o.t;dirty=false;
 }
 requestAnimationFrame(draw);
}
