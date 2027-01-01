// Distances in metres. x east, z south. S1 is at the street (south).
export const sectors = ['Front','Left','Rear','Right'];
export const rooms = ['Lounge','Front bedroom','Kitchen','Rear bedroom','Hall'];
export const elevations = [[0,1],[3,0],[2,3],[1,2]];
function house(id, street, number, width, depth, ceiling, cladding, losses, doors, slope) {
  const area=width*depth;
  return {
    id, revision:'1.0', street, cross:id==='bungalow'?'Tui Road':'Kauri Way', number, address:number+' '+street+', Ōmokoroa',
    width,depth,ceiling,cladding,losses,doors,rooms,elevations,
    // Each link carries heat. Door links also transfer gases.
    links:[[0,4,'door'],[1,4,'door'],[2,4,'door'],[3,4,'door'],
           [0,1,'wall'],[1,2,'wall'],[2,3,'wall'],[3,0,'wall']],
    areas:[.26,.19,.25,.18,.12].map(f=>area*f),
    hall:4, exposure:[1,2],exposureSector:4, slope, hydrant:[-10,10],
    spots:[[0,depth/2+7],[-width/2-7,0],[0,-depth/2-7],[width/2+7,0]]
  };
}
export const houses={
 'Bungalow':house('bungalow','Kōwhai Rise',18,12,8,2.45,'#e3d5b8',1,[.82,.38,.95,.22],0),
 'Bungalow · Sector 2 exposure':{
  ...house('bungalow-west','Kōwhai Rise',20,12,8,2.45,'#e3d5b8',1,[.82,.38,.95,.22],0),
  cross:'Tui Road',exposure:[3,0],exposureSector:2
 },
 'Cottage':house('cottage','Pōhutukawa Lane',7,9,7.5,3,'#a3c6c5',1.18,[.62,.23,.58,.12],.13)
};
function block(id,street,number,slope,grid,cell,track){
  const width=grid*cell, edge=width/2+7;
  return {id,street,number,cross:id==='hill'?'Valley Lane':'Hill Road',address:number+' '+street+', Ōmokoroa',revision:'1.0',
    wild:true,grid,cell,width,depth:width,slope,track,hydrant:[-10,edge+1],
    spots:[[0,edge],[-edge,0],[0,-edge],[edge,0]]};
}
export const blocks={
 'Hillside':block('hill','Rimu Valley Road',43,.22,20,4,5),
 'Flat paddock':block('flat','Kauri Flats Road',12,0,20,4,15)
};
export const vehicleX={'Near side':-8,'Drive':5,'Far side':11};
export function restricted(cfg,n){
 return n===2&&cfg.access==='Left gate locked'||n===4&&cfg.access==='Drive blocked';
}
export function sectorAt(site,x,z){
 return Math.abs(x)/(site.width/2)>Math.abs(z)/(site.depth/2)?x<0?2:4:z<0?3:1;
}
