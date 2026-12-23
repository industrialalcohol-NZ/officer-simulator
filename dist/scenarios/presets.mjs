// Exercise overlays. Choosing a new map preserves the incident conditions.
const house={
 'Kitchen at dinner time':{origin:'Kitchen',start:'17:45',door:'Ajar',pane:'Open',age:'3 min',fuel:'Typical',people:'Unconfirmed',speed:'Breeze',wind:'W'},
 'Bedroom at night':{origin:'Rear bedroom',start:'02:14',door:'Shut',pane:'Closed',age:'6 min',fuel:'High',people:'Missing at rear',speed:'Calm',sky:'Mist'},
 'Lounge with delayed support':{origin:'Lounge',start:'07:30',door:'Open',pane:'Open',age:'6 min',fuel:'High',water:'Low flow',support:'8 min',people:'All outside',speed:'Strong',wind:'S'},
 'Fire with a search team available':{origin:'Kitchen',start:'21:10',door:'Open',pane:'Open',age:'10 min',fuel:'High',crew:'Officer + 5',level:'Hard',people:'Missing at rear'}
};
const wild={
 'Roadside grass':{origin:'Roadside',start:'14:20',cover:'Grass',moisture:'Dry',sky:'Fine',wind:'S',speed:'Breeze',age:'1 min'},
 'Scrub in a breeze':{origin:'Centre',start:'17:45',cover:'Scrub',moisture:'Moderate',sky:'Overcast',wind:'W',speed:'Breeze',age:'3 min'},
 'Dry vegetation without a hydrant':{origin:'Western edge',start:'14:20',cover:'Mixed',fuel:'High',moisture:'Dry',sky:'Fine',wind:'W',speed:'Strong',age:'1 min',water:'Unavailable'}
};
export const presets=vegetation=>vegetation?wild:house;
