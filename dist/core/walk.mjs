import {sectorAt,vehicleX,restricted} from '../maps/sites.mjs';
// Shared by sector observations and the perspective renderer. Positions
// are in metres. The focal length is expressed as a fraction of canvas width.
export const focalRatio=.53,nearPlane=.16;
export function cameraSpace(site,camera){
 const {x:cx,z:cz,yaw}=camera,cs=Math.cos(yaw),sn=Math.sin(yaw);
 const slope=site.wild?site.slope:0,eye=site.wild?2.3:1.67;
 return ([x,y,z])=>[(x-cx)*cs+(z-cz)*sn,y-eye-slope*(z-cz),(x-cx)*sn-(z-cz)*cs];
}
export function plotPosition(site,x,z){
 return [(x+.5)*site.cell-site.width/2,0,(z+.5)*site.cell-site.depth/2];
}
export function spawn(s,num){
 const [x,z]=s.site.spots[num-1];
 return {x,z,yaw:Math.atan2(-x,z),stride:0};
}
// Continuous motion sampled into repeatable short segments. Ten metres of walking
// take one sim tick in action time. Real time advances separately.
export function move(s,a){
 const p=s.camera,site=s.site,margin=site.wild?3:1.2,half=site.width/2,depth=site.depth/2;
 let dist=0;
 p.yaw=a.yaw;
 const steps=Math.max(1,Math.ceil(Math.hypot(a.dx,a.dz)/.24));
 for(let i=0;i<steps;i++){
  const x=p.x+a.dx/steps,z=p.z+a.dz/steps;
  const side=sectorAt(site,x,z);
  if(Math.abs(x)>half+10||Math.abs(z)>depth+15)break;
  if(Math.abs(x)<half+margin&&Math.abs(z)<depth+margin)break;
  if(Math.abs(x-vehicleX[s.park])<3.7&&Math.abs(z-(depth+11))<1.75)break;
  if(restricted(s.cfg,side)&&Math.abs(x)<half+5)break;
  dist+=Math.hypot(x-p.x,z-p.z);p.x=x;p.z=z;
 }
 if(!a.live)p.stride+=dist;
 const ticks=Math.floor(p.stride/10);
 p.stride-=ticks*10;
 return {num:sectorAt(site,p.x,p.z),ticks};
}
