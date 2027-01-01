// Pre-rendered speech for use when device speech is unavailable.
const fs=require('node:fs'),os=require('node:os'),cp=require('node:child_process'),path=require('node:path');
const read=name=>fs.readFileSync('dist/'+name+'.js','utf8');
const {calls,textForSound,audioKey}=Function(read('incidents')+'\n'+read('engine')+'\nreturn {calls,textForSound,audioKey}')();
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'exercise-')),files=new Map();
fs.mkdirSync('dist/sound',{recursive:true});
function record(a,kind='event',idx=0){
 let file=audioKey(a.c,kind,a,idx);
 if(files.has(file))return;
 let text=textForSound(a.c,kind,a,idx)
 .replaceAll('FireCom','Fire com').replaceAll('PPE','P P E').replaceAll('BA ','B A ').replaceAll('AED','A E D')
 .replaceAll('·',',').replaceAll('–',',').replaceAll('SITREP','sit rep').replaceAll('LACES','laces')
 .replaceAll('Kōwhai','Kaw fie').replaceAll('Ōmokoroa','Oh maw kaw raw ah').replaceAll('Whakamārama','Fah kah maa rah mah').replaceAll('Katikati','Kah tee kah tee')
 .replaceAll('Te Puna','Teh Poo nah').replaceAll('Kauri','Cow ree').replaceAll('whānau','fah know')
 .replaceAll('’',"'").replaceAll('decon','dee con').replaceAll('hazmat','haz mat');
 files.set(file,text);
}
for(const [c,s] of calls.entries()){
 record({c},'turnout');
 for(let i=0;i<11;i++){
 for(let branch of [0,1])record({c,i,path:branch,variant:branch});
 if(i===6||i===9)record({c,i},'sample');
 if(i===4)for(let idx=0;idx<4;idx++)record({c,i},'view',idx)
 }
}
try{
 let rendered=0;
 for(let [file,text] of files){
 if(process.argv.includes('--workflow')&&!/-(call|[0136]|6-sample)$/.test(file))continue;
 const input=path.join(dir,'message.txt');
 fs.writeFileSync(input,text);
 const opts=['-nostdin','-loglevel','error','-y','-f','lavfi','-i','flite=voice=slt:textfile='+input,'-af','highpass=f=100,lowpass=f=6300,acompressor=threshold=-22dB:ratio=2:attack=6:release=80:makeup=1.7,alimiter=limit=0.9:latency=1,apad=pad_dur=0.15','-ac','1','-ar','16000','-codec:a','libmp3lame','-b:a','40k','dist/sound/'+file+'.mp3'];
 cp.execFileSync('ffmpeg',opts);
 rendered++;
 }
 console.log(rendered+' narration clips rendered.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
