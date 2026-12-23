export function parse(text){
 const p=text.toLowerCase().replace(/[.,!?:;-]/g,' '),a={};
 let n=p.match(/(?:sector|side|s)\s*(one|two|three|four|[1-4])\b/);
 if(n)a.num=Number(n[1])||['','one','two','three','four'].indexOf(n[1]);
 else for(const [i,re] of [/\bfront\b/,/\bleft\b/,/\brear\b|\bback of\b/,/\bright\b/].entries())if(re.test(p))a.num=i+1;
 const crew=[/\bdriver\b/,/\b(first (crew|team)|crew (one|1)|pump (one|1))\b/,/\b(second (crew|team)|crew (two|2)|pump (two|2))\b/,/\b(extra|third) (crew|team)|crew (three|3)\b/,/support pair/];
 const id=crew.findIndex(r=>r.test(p));if(id!==-1)a.crew=id;
 const verb={rescue:/mayday|rescue group/,relief:/relie(ve|f)|withdraw|stand down/,control:/entry control|ba control|emergency cover/,search:/search/,heat:/residual|hot ?spots?|heat check|check.*heat/,isolate:/isolat|power/,verify:/resident|account for.*(people|occupants)|verify.*occupant/,supply:/supply|water|hydrant/,protect:/protect|exposure/,attack:/suppress|attack|extinguish|line on/,cordon:/set.*cordon|establish.*cordon/,observe:/report|observe|recon|check|assess|inspect/};
 const k=Object.keys(verb).find(k=>verb[k].test(p));if(k)a.task=k;
 if(/outside.*cordon|beyond.*cordon/.test(p))a.limit=2;
 else if(/external|outside|safe position|from safety|exterior only/.test(p))a.limit=1;
 else if(/ba limits|ba controls/.test(p))a.limit=3;
 if(/every minute|each minute/.test(p))a.report=2;
 else if(/chang|straight away|immediat|deteriorat/.test(p))a.report=1;
 else if(/report|on completion/.test(p))a.report=0;
 if(/\breel\b/.test(p))a.branch='25 mm reel';
 else if(/\b45 ?mm\b/.test(p))a.branch='45 mm selectable';
 const flow=p.match(/\b(60|90|110|120|230|360|470)\s*(?:l\b|lpm|litres|liters|litre)/);
 if(flow)a.flow=Number(flow[1]);
 if(/\bfog\b/.test(p))a.pattern='Wide fog';
 else if(/\bspray\b/.test(p))a.pattern='Spray';
 else if(/\bjet\b/.test(p))a.pattern='Jet';
 return a
}
