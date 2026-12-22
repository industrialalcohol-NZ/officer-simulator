// Original illustrated incident settings. Run with Node and sharp from the site root.
const sharp = require('sharp');
let out='',defs='', seed=8086, uid=0;
function r(min=0,max=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return min+(max-min)*seed/4294967296}
function pick(ar){return ar[Math.floor(r(0,ar.length))]}
const rep=(n,fn)=>{for(let i=0;i<n;i++)fn(i)},fill=c=>c[0]=='@'?'url(#'+c.slice(1)+')':c=='none'?c:'#'+c;
function path(d,c,op=1){out+=`<path d="${d}" fill="${fill(c)}" opacity="${op}"/>`}
function line(d,c,w=1,op=1){out+=`<path d="${d}" stroke="${fill(c)}" fill="none" stroke-width="${w}" opacity="${op}"/>`}
function box(x,y,w,h,c,op=1,r=0){out+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill(c)}" opacity="${op}" rx="${r}"/>`}
function oval(x,y,w,h,c,op=1){out+=`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${fill(c)}" opacity="${op}"/>`}
function group(tr,fn,op=1){out+=`<g transform="${tr}" opacity="${op}">`;fn();out+='</g>'}
function at(x,y,scale,fn,op=1){group(`translate(${x} ${y}) scale(${scale})`,fn,op)}
function gradient(name,...colors){defs+=`<linearGradient id="${name}" x1="0" x2="0" y1="0" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`}
function glow(x,y,w,h,c,op=1){
 if(!defs.includes('id="rg'+c+'"'))defs+=`<radialGradient id="rg${c}"><stop stop-color="#${c}"/><stop offset=".43" stop-color="#${c}" stop-opacity=".5"/><stop offset="1" stop-color="#${c}" stop-opacity="0"/></radialGradient>`
 oval(x,y,w,h,'@rg'+c,op)
}
function hill(y,a,c,b=0){let d='M-10 540V'+y;let noise=0;for(let i=0;i<=1020;i+=4){noise=.91*noise+r(-2,2);d+=`L${i} ${y+a*(Math.sin(i*.007+b)+.45*Math.sin(i*.015-b))+noise+r(-1,1)}`}path(d+'V540Z',c)}
function pine(x,y,h,c){let d=`M${x} ${y-h}`;for(let i=1;i<=15;i++){let b=i/15;d+=`l${-h*r(.035,.12)*b} ${h*.068}l${h*r(.032,.1)*b} 0`} // angular branches
 d='M0 -100';for(let i=1;i<16;i++){let w=i*r(.65,1.35);d+=`L${-w} ${-100+6*i}l${w*.62} -1.5`}d+='L-2 -8V0H2V-8';for(let i=15;i>0;i--){let w=i*r(.65,1.25);d+=`L${w} ${-100+6*i}l${-w*.5} -2`}at(x,y,h/100,()=>path(d+'Z',c))}
function bush(x,y,w,h,c,light=''){rep(Math.round(w*1.4),()=>{let a=r(-1,1),k=Math.sqrt(1-a*a),z=r(.03,1);let px=x+w*a,py=y-k*h*z,size=r(.04,.14)*w;oval(px,py,size,size*r(.48,1.2),z>.9&&light?light:c);if(light)rep(4,()=>oval(px+r(-8,8),py+r(-7,7),r(.3,3),r(.3,2),light,.62))});oval(x,y,w*.85,h*.57,c)}
function cabbage(x,y,s,c){at(x,y,s,()=>{path('M-6 0L-4 -82L-22 -139L-14 -144L0 -95L19 -182L24 -180L4 -81L7 0Z',c);for(let [a,b] of [[-19,-144],[23,-181],[5,-111]])rep(92,()=>{let t=r(-3.15,3.15),dx=Math.sin(t)*r(22,56),dy=Math.cos(t)*r(16,53);path(`M${a} ${b}q${dx*.6-3} ${dy*.9-10} ${dx} ${dy}q${-dx*.5} ${-dy*.35-6} ${-dx} ${-dy}`,c)})})}
function sky(cols,mists,trees){
 gradient('sky',...cols);box(0,0,1000,525,'@sky');
 rep(33,()=>{let x=r(-200,1100),y=r(0,210),w=r(10,245);path(`M${x-w} ${y}l${w*.8} ${-w*.08}l${w*.52} 2l${w*.8} ${w*.07}l${-w} 1Z`,pick(mists),r(.055,.24))})
 hill(227,38,trees[0],1);hill(268,18,trees[1],4);
 rep(140,i=>pine(i*8,345,r(40,114)+20*Math.sin(i*.1),trees[2]));box(0,330,1000,195,trees[2])
}
function pole(x,y,s,c){at(x,y,s,()=>{path('M-6 370L-3 -14H3L8 370ZM-52 0H46V6H-52Z',c);[-46,-28,24,41].forEach(a=>{box(a,-8,4,10,c);box(a-1,-6,6,2,c);line(`M${a} -7Q${a-350} 97 ${a-820} -106M${a} -7Q${a+130} 28 ${a+350} -74`,c,1.5)});line('M-41 5L0 42L37 6',c,2.5);box(-10,66,17,24,c)})}
function reflection(x,y,w,h,c,op=1){glow(x,y+h*.33,w*1.8,h*1.18,c,op*.35);rep(95,()=>{let dy=r(0,h),a=r(-1,1),ww=r(1.3,w*.68);box(x+a*w*(.45+dy/h*.8)-ww*.5,y+dy,ww,r(.45,2.5),c,op*r(.09,.75)*(1-dy/h))})}
function road(base='121e2e',y=407){gradient('road',base,'233141','111925');box(0,y,1000,525-y,'@road');rep(550,()=>box(r(-3,1000),r(y,525),r(2,72),r(.4,1.5),pick(['08101d','44526a','111724']),r(.08,.38)))}
function fire(x,y,w,h){
 glow(x,y-h*.46,w*1.8,h*1.5,'ff3400',.68);glow(x,y-h*.46,w,h,'ff740b',.87)
 for(let [i,c] of ['fb3a07','ff7915','ffbd3d','fff8a4'].entries())rep(17,()=>{let dx=r(-.48,.48)*w, ht=r(.36,1.21)*h*(1-i*.17)*(1-.55*Math.abs(dx/w)),ww=r(.08,.21)*w; at(x+dx,y,1,()=>path(`M${-ww/2} 0 C${-ww} ${-ht*.35},${ww*.4} ${-ht*.61},${-ww*.39} ${-ht} C${ww*1.29} ${-ht*.39},${-ww*.3} ${-ht*.5},${ww*.5} 0Z`,c,.89))});
 glow(x,y,w*1.33,h*.56,'ffd541',.62)
}
function billow(x,y,w,h,c,l,opacity=1){at(x,y,1,()=>{oval(0,0,w*.87,h*.9,c);rep(50,()=>{let a=r(0,6.28),dx=Math.sin(a),dy=Math.cos(a);let R=r(.05,.34);oval(dx*w*.81,dy*h*.82,R*w,R*h,c);if(dy>0)oval(dx*w*.82,dy*h*.9,R*w,R*h,l,.1)})},opacity)}
function smoke(x,y,s,dir,colors){at(x,y,s,()=>{
 for(let i=23;i>=0;i--){
 let h=i*12,w=24+h*.42;let x1=dir*h*(.3+h*.0025)+r(-17,17);
 billow(x1,-h,w,w*.69,colors[i%3],colors[3],.92)
 }
 glow(0,0,195,150,colors[3],.72)
})}
function windowPane(x,y,w,h,burning=false,lit=false){
 box(x-5,y-6,w+10,h+12,'141927');box(x-2,y-3,w+4,h+7,burning?'ffb33d':lit?'ecd2aa':'68839a');box(x,y,w,h,burning?'ea420b':lit?'ffc57c':'152536');
 if(burning){fire(x+w*.46,y+h-1,w*.86,h*.99);glow(x+w/2,y+h*.36,w*1.57,h*1.43,'ff5200',.8)}
 if(lit){glow(x+w/2,y+h*.36,w*1.4,h*1.43,'ff9c50',.66)}
 for(let i=1;i<3;i++)box(x+i*w/3-2,y,4,h,burning?'722413':'213446')
 box(x,y+h*.25,w,4,burning?'91290d':'2c4354');box(x-7,y+h+3,w+14,4,burning?'ffb459':'708499')
}
function fence(x,y,n,col,edge){at(x,y,1,()=>{box(0,-30,n*14,8,col);box(0,-9,n*14,7,col);rep(n,i=>{let h=r(35,42);box(i*14,-h,13,h,col);box(i*14,-h,13,1.5,edge);box(i*14,-h,1,h,edge,.38)})})}
function home(){
 sky(['172840','475e79','f29966','df794f'],['617ea0','bec5d4'],['375268','283e55','112437']);
 glow(643,224,505,242,'ff652e',.66);
 rep(50,i=>pine(i*20,345,r(146,274)*(i>18&&i<40?.64:1),'102134'));
 bush(329,315,120,150,'192433','364050');bush(967,332,139,212,'0d1d2c','192a3c')
 // Nearby roofs and the smoke column from a rear extension
 path('M116 252H281L337 312V375H93V269Z','182431');path('M819 325L893 248H1020V380H850Z','202839')
 smoke(681,225,.98,1,['232536','2b2b39','34303c','f05b24']);smoke(634,221,.74,.55,['262635','36303a','3b3239','fa6321'])
 glow(692,215,215,162,'fa3904',.59);fire(699,241,105,99);fire(634,230,62,76);
 // Verandah and gabled bungalow
 gradient('boards','192733','344453','303443');box(330,254,510,105,'@boards');
 path('M330 256L415 185L554 256V357H330Z','455360');
 for(let i=0;i<23;i++)line(`M${i<10?415-i*8.1:330} ${190+i*7.5}H${i<10?416+i*11.2:838}`,'121e2b',1.6,.73)
 path('M314 266L414 171L602 170L659 263H545L418 193L337 266Z','14212e');
 path('M511 269L568 201H768L849 270Z','111c2d');
 for(let i=0;i<33;i++){let x=456+i*4.2;line(`M${x} 174l110 84`,'41506a',.73,.65)}
 for(let i=0;i<40;i++){let x=575+i*5;line(`M${x} 205l${(x-659)*.55} 57`,'475468',1.24,.44)}
 path('M316 263L413 173L547 264L544 272L413 185L319 272Z','94a0a4');
 path('M541 264H851V273H543Z','67707b');box(325,349,515,14,'101a26')
 box(407,211,23,17,'192331');rep(4,i=>box(408,213+i*4,20,1,'79838d'))
 windowPane(357,278,111,53);windowPane(655,277,74,57,true);windowPane(758,280,54,48,true)
 box(512,277,57,77,'0a1523');box(520,283,39,68,'202b35');box(526,286,27,36,'ec974e');box(518,316,45,4,'371e18')
 glow(545,298,91,90,'f8922b',.46);box(493,268,7,86,'748291');box(592,268,6,85,'ac826b');
 path('M481 256H588L613 278H469Z','1b2730');box(468,275,148,4,'c8b4a0')
 for(let i=0;i<3;i++)box(497-i*3,352+i*4,88+i*6,3,'655858')
 glow(719,286,209,136,'ff4900',.5)
 line('M601 203L769 203L854 269','fa7538',2.5);line('M462 171H603L619 199','de613d',2);
 rep(148,()=>{let y=r(13,263),x=r(596,811)+(201-y)*.59;line(`M${x} ${y}l${r(0,5)} ${r(-5,2)}`,pick(['f7511b','ffa545','ffe370']),r(.37,1.88),r(.12,.83))})
 box(0,365,1000,64,'101821');path('M503 364H578L727 416H336Z','394151')
 bush(389,371,88,44,'122132','412934');bush(621,374,59,36,'1b1f28','913626');bush(845,368,81,38,'271b26','cb4420')
 cabbage(310,372,1.3,'0a1825');cabbage(868,382,.84,'111724')
 fence(100,405,24,'172132','6f7484');fence(654,405,26,'301821','c6633e')
 for(let x of [435,655]){box(x-7,346,14,63,'182130');box(x-9,343,18,5,'966461');box(x-2,365,21,15,'8a4338');box(x,367,17,2,'150e15')}
 road('172534',412);line('M0 409H1000','586578',3,.74)
 reflection(713,413,98,124,'ff5d1b',.98);reflection(538,406,44,87,'fed278',.44)
 glow(399,357,212,155,'077aea',.52);reflection(376,414,88,122,'2485ef',.65)
 glow(923,369,165,152,'ff2007',.67);reflection(924,412,88,125,'fb1709',.84)
 pole(920,41,1.0,'0b1522');line('M921 110Q727 185 497 189','101825',1.5)
 bush(985,409,75,86,'0c1a28','341d24');
 path('M0 489L895 470L711 483L0 503Z','99a3a8',.27);
 rep(60,()=>{let x=r(0,1060),y=r(61,510);line(`M${x} ${y}l-7 18`,'d3e4ef',.78,.11)})
}


async function render(fn){
 defs='';out='';seed=8086;fn()
 const buf=Buffer.from(`<svg width="1800" height="945" viewBox="0 0 1000 525" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${out}</svg>`)
 await sharp(buf).webp({quality:93}).toFile('dist/art/'+fn.name+'.webp')
}


function wheel(x,y,s){at(x,y,s,()=>{for(let [a,c] of [[36,'0c111d'],[27,'141b27'],[23,'a1b0ba'],[20,'465165'],[8,'8d9eab']])oval(0,0,a,a,c);rep(7,i=>group('rotate('+(i*51.4)+')',()=>path('M-2 -7L-5 -18H5L2 -7Z','202737')))})}
function car(x,y,s,red=false){
 at(x,y,s,()=>{let c=red?'ac3427':'879bab',d=red?'662730':'3c5267';
 oval(0,9,198,14,'0c1521',.9)
 path('M-190 -35L-189 -76L-152 -127L-15 -128L72 -84L101 -82L140 -48L180 -59L191 -32L174 -12H-171Z',d)
 path('M-192 -64L-164 -121L-148 -133L-17 -134L1 -129L75 -87L115 -86L138 -56L166 -78L181 -72L163 -44L5 -46L-182 -39Z',c)
 path('M-169 -82L-147 -124H-28L-6 -118L54 -82Z','142134')
 path('M-155 -85L-144 -120H-80L-72 -105ZM-67 -119H-25L21 -95L-16 -101L-66 -88Z','3b546d')
 line('M-75 -125L-72 -80M-135 -78L-98 -23M-74 -80L-68 -19M38 -80L48 -24','344253',4)
 line('M-200 -69L67 -77L112 -81L144 -53L167 -71','d5dddf',2.4,.73);box(-64,-69,24,4,'182438');box(-121,-69,22,4,'182438')
 wheel(-116,-24,1);wheel(102,-20,.96)
 path('M-190 -77L-164 -78L-160 -59H-192ZM-195 -43H-168L-181 -37H-196Z','ff421e');glow(-184,-67,85,55,'f93512',.92);box(-188,-69,20,5,'ffc283')
 path('M146 -53L165 -65L184 -49L154 -41Z','f8e49e');glow(162,-54,53,36,'fdeea9',.68)
 path('M-184 -26L-182 -17L-146 -16L-163 -31ZM144 -42L139 -22L187 -30Z','1b2633');box(39,-84,24,11,d,1,6)
 line('M41 -85L-7 -117L19 -89L-11 -94L28 -83M-12 -107L-34 -125','8da4b6',1.4)
 },1)
}
function crash(){
 sky(['152641','607287','c2acab','627483'],['9eaeba','819ab2'],['475d6b','354f5e','213042'])
 hill(303,24,'162833',1)
 road('425364',321);
 path('M0 333Q420 309 945 365L1058 376V305H-10Z','1d333c')
 path('M0 360Q88 303 441 311Q94 316 0 378Z','6e8086')
 line('M1000 409Q529 310 135 326','d6dbcf',3,.7)
 line('M19 506Q167 381 327 338','dcdac3',6,.87)
 path('M41 500L91 468L144 466L94 493ZM217 401L244 391L268 391L240 401Z','e9c693')
 pole(325,91,.72,'172432')
 rep(19,i=>{box(i*60,289+i*1.65,9,47,'3b4953');box(i*60,292+i*1.65,6,8,i%4?'babab6':'e74d22')});path('M-4 289L1008 317V335L-4 300Z','536576');line('M0 289L1000 317','b5c0c3',3)
 pine(935,345,343,'101d27');pine(879,318,224,'132331')
 at(800,281,.89,()=>{box(-4,-97,9,131,'22333c');path('M-53 -91L0 -144L53 -91L0 -38Z','dfac21');line('M-48 -91L0 -139L48 -91L0 -43Z','382623',3);path('M-16 -63V-79Q-16 -98 6 -101L6 -115L29 -96L6 -78L6 -89Q-4 -88 -4 -80V-63Z','172638')})
 reflection(432,369,74,155,'ff2719',.92);reflection(858,391,70,171,'db230a',.89)
 reflection(668,364,66,148,'ffd584',.73);reflection(297,353,51,132,'3685ef',.85)
 group('translate(745 369) scale(-.8 .8) rotate(-4)',()=>car(0,0,1,true))
 group('translate(521 378) rotate(4)',()=>car(0,0,1.02))
 glow(327,277,194,178,'0e66ee',.52);glow(922,304,145,120,'ff3519',.55)
 rep(66,()=>{let x=r(601,818),y=r(379,448);path(`M${x} ${y}l${r(1,9)} -3l-1 4Z`,pick(['192333','151f2c','5c6974','a9b1b4']))})
 rep(390,()=>{let x=r(0,1060),y=r(0,510);line(`M${x} ${y}l-5 19`,'d3e4ef',.9,r(.03,.27))})
}
function wild(){
 sky(['44566c','dc9a58','ffdd8e','bf9367'],['edaf86','ffcb89'],['9b6462','805156','483e43'])
 glow(462,139,297,234,'ffe6a0',.9);oval(460,140,37,37,'fff5cf',.84)
 hill(270,60,'684344',2);hill(302,45,'4a3a3e',2)
 for(let i=0;i<5;i++)smoke(493+i*70,307-i*19,r(1,1.6),.9,['51444a','5e4946','403c43','db6321'])
 glow(630,258,348,194,'ff6b00',.65)
 for(let i=0;i<32;i++){let x=r(408,820);fire(x,329-(x-430)*.18,r(19,63),r(28,93))}
 for(let i=0;i<52;i++){let x=r(300,940);pine(x,368-(x-395)*.19,r(28,97)+Math.max(0,x-760)*.48,'382a31')}
 hill(367,38,'906038',2)
 path('M0 317L336 365L590 396L801 369L1000 346V525H0Z','695036')
 path('M0 348Q450 378 635 409L0 514Z','93612d')
 path('M303 525Q860 378 615 371Q993 372 686 525Z','bf8f5b')
 path('M416 525Q902 375 634 372Q924 372 542 525Z','745438')
 at(458,339,.88,()=>{path('M-82 9V-33L-11 -67L58 -32V15Z','302933');path('M-15 -66H87L150 -28V15H49V-26Z','413438')
 path('M-91 -28L-20 -70H88L157 -27H49L-18 -62L-88 -22Z','a75b34');box(-55,-18,73,33,'221d27');box(76,-17,19,16,'ffc276')})
 rep(2400,()=>{let x=r(30,1070),y=r(363,536);if(x>736-(y-411)*2.8&&x<834-(y-411)*1.37)return;line(`M${x} ${y}l${r(-7,15)} ${-r(1,22)*(y-307)*.006}`,pick(['e0a644','ba8133','1b2526','7e4424']),r(1,3),.64)})
 pine(943,414,396,'28242a');pine(903,431,336,'2f2629');cabbage(309,435,1.24,'261e2b')
 for(let i=0;i<7;i++){let a=691+i*i*10,b=387+i*i*3;box(a,b-35-i*i*.72,5+i*i*.25,39+i*i*.72,'291f28');if(i)line(`M${a} ${b-31-i*i*.72}l${-(i*2-1)*10} ${-2.28*(i*2-1)}`,'201824',2.2)}
 for(let i=0;i<8;i++){let a=549-i*i*10,b=379+i*i*3;box(a,b-35-i*i*.94,5+i*i*.25,39+i*i*.94,'291f28');if(i)line(`M${a} ${b-31-i*i*.94}l${(i*2-1)*10} ${-2.06*(i*2-1)}`,'201824',2.2)}
}
function drum(x,y,s){
 at(x,y,s,()=>{box(-26,-67,52,67,'782b29',1,5);box(-20,-65,28,64,'c74222');box(-13,-65,6,64,'f06133');oval(0,-66,26,5,'d26135');oval(0,-66,22,3.2,'75292c')
 for(let b of [-64,-46,-15,-3]){box(-27,b,54,4,'431f29');box(-23,b,37,1,'ff9860')}
 path('M-14 -32L0 -46L14 -32L0 -18Z','f5e2c8');path('M0 -41L3 -30H-2ZM-2 -28H2V-24H-2Z','141c2e')})
}
function spill(){
 sky(['15324c','697d88','fac788','123a48'],['9eaeba','819ab2'],['435869','364860','213042'])
 pole(242,66,.91,'172432');road('48606b',331)
 path('M113 333V169H329L411 331Z','253f50')
 path('M282 341V162L478 70H833L982 173V341Z','344b57')
 path('M258 160L474 61H836L1002 160Z','1b3243')
 path('M286 341V160L476 62L634 156V341Z','4b626d')
 line('M267 162L475 62L644 161H995','758895',7)
 rep(81,i=>{let x=293+i*8.4;line('M'+x+' 340V'+(x>=636?165:160-(x<478?x-288:636-x)*.5),'122632',1.7,.5)})
 for(let i of [352,686,842]){box(i,200,125,139,'182738');box(i+4,204,117,130,'22394c');if(i!=686)rep(23,k=>box(i+4,206+k*5.6,117,2,'456271'))
 box(i+43,180,40,4,'ffdda3');glow(i+62,186,92,91,'ffc16b',.72);path(`M${i+40} 185l-67 140h180l-66 -140Z`,'ffcc8d',.08)}
 box(519,247,54,92,'243947');box(525,252,40,41,'edbe83');glow(546,266,48,85,'ffc484',.36)
 box(588,239,27,41,'ecd9be');path('M590 263L601 242L613 263Z','282430')
 rep(3,i=>line(`M0 ${420+55*i}L466 342M1000 ${419+64*i}L855 342`,'f2b94f',3,.62))
 reflection(782,353,65,138,'ff8012',.55)
 rep(11,i=>oval(r(526,788),r(390,429),r(40,120),r(4,14),pick(['93afb2','142932','274754']),.64))
 for(let x of [637,826,931]){box(x,281,11,61,'fcb72d',1,4);box(x,302,11,13,'111d24')}
 drum(610,378,1.44);drum(551,394,1.46);drum(663,388,1.26)
 group('translate(759 393) rotate(-81)',()=>drum(0,0,1.56))
 oval(757,390,7,32,'852d25');oval(757,390,5,27,'441c22')
 for(let i=0;i<9;i++)billow(769+i*38,396-i*7,69,21,'caddb9','ffffdc',.19)
 glow(863,378,207,96,'cada96',.42);glow(395,325,196,167,'206fee',.48);glow(996,330,190,135,'ff211f',.46)
}
function medical(){
 sky(['2f395d','d78977','ffe194','5d688c'],['e2b591','ef94a8'],['574968','3e4155','21354b'])
 glow(323,137,220,190,'ffaf6f',.6)
 path('M196 362V200H904V369Z','525e6a');path('M175 208L290 123H861L929 208Z','1e2b40')
 for(let x=215;x<890;x+=82)windowPane(x,237,58,91,false,true)
 path('M427 359V160L589 58L750 160V359Z','7d7472');
 path('M406 172L587 46L771 172H754L588 65L417 181Z','142537')
 line('M410 169L587 47L767 170','f8cca3',3)
 for(let i=0;i<27;i++){let w=Math.min(161,5+i*16);line(`M${587-w} ${75+i*10.7}h${2*w}`,'363d4b',1.5,.58)}
 box(484,182,214,174,'1e2e40');box(496,202,187,145,'feb978')
 for(let x of [506,550,595,639,680])box(x,196,5,156,'243749')
 box(490,238,203,7,'192c40');path('M554 248H637V351H554Z','6e4748');path('M554 248H637L598 264V349H554Z','392c3c')
 oval(588,123,24,24,'182f47');oval(588,123,19,19,'ffcd8a');line('M586 108V123L603 130','36314b',3)
 box(470,174,232,13,'152237');box(480,186,213,6,'ac9080')
 glow(585,272,142,152,'f79a57',.51)
 road('3e4059',369)
 for(let i=0;i<6;i++){box(474-i*7,351+i*6,220+i*14,6,'1f2b3c');box(474-i*7,351+i*6,220+i*14,2,'878997')}
 path('M557 387H639L698 525H378Z','fcbd8e',.14)
 reflection(576,388,119,140,'ffb662',.67)
 bush(816,356,115,68,'172536','563c45');bush(300,351,99,66,'152031','47424d');cabbage(818,368,1.45,'101c2b');cabbage(368,363,.99,'172134')
 // public defibrillator cabinet at the hall
 at(759,413,1.08,()=>{box(-7,-130,14,130,'152031');box(-42,-145,86,86,'133543',1,8);box(-40,-145,80,80,'258477',1,5);box(-36,-141,72,72,'e9ffef',1,4);box(-33,-138,66,66,'137264',1,3)
 path('M0 -82C-61 -125 -14 -143 0 -121C16 -143 60 -125 0 -82Z','f5ffea');path('M4 -124L-9 -101H0L-6 -87L11 -110H2L9 -124Z','157364')})
 glow(283,316,225,212,'235cc7',.64);glow(961,368,223,208,'f33417',.58)
 reflection(890,370,127,172,'e3382c',.77);reflection(369,373,98,168,'3377d4',.67)
}
(async()=>{for(let art of [home,crash,wild,spill,medical]) if(!process.argv[2]||art.name===process.argv[2])await render(art)})()

