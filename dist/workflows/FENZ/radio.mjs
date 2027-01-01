import {coach} from '../../mentor/feedback.mjs';
import {transmit} from './reporting.mjs';
function discrepancy(s,a,seen,clock){
 const stale=(s.policy.staleSeconds/10);
 const fresh=seen.filter(r=>s.t-r.t<stale);
 const flame=fresh.find(r=>/flame|fire at neighbouring/i.test(r.info));
 if(a.type==='Arrival'){
  const code=a.message?.slice(0,3);
  if(code==='K77'&&fresh.some(r=>/smoke|flame|fire at neighbouring/i.test(r.info)))return 'Nothing showing conflicts with recent smoke or flame. Reassess and correct your status.';
  if((s.wild&&['K88','K99'].includes(code))||(!s.wild&&code==='K66')||code==='K55')return 'Check the status against the incident type and what is showing.';
 }
 if(a.flame==='No flame reported'&&flame)return 'A recent flame report at '+clock(s,flame.t)+' conflicts with your message. Reconcile the reports.';
 if(a.flame==='No flame reported'&&seen.some(r=>/flame/i.test(r.info)&&s.t-r.t>=stale))return 'The last flame report is stale. Verify what has changed.';
 if(a.life==='Everyone accounted for'&&!['Accounted for','With ambulance'].includes(s.people))return 'People still need verification. Distinguish reports from confirmation.';
 if(a.type==='SITREP'&&s.office.mode&&a.mode&&s.office.mode!==a.mode)return 'The transmitted mode differs from your action plan. Check which is current.';
 return '';
}
export function radio(s,a,{note,latest,sectors,clock}){
 if(s.comms){
  const conflict=discrepancy(s,a,sectors.map((_,i)=>latest(s,i+1)).filter(Boolean),clock);
  if(a.type==='SITREP')return transmit(s,a,note,conflict);
  if(a.type!=='Arrival')return;
  const recorded=!!a.message?.trim()&&a.message!=='Voice update only';
  if(recorded)note(s,'To FireCom',[a.type,a.message,a.flame,a.life].filter(Boolean).join('. '));
  s.office.arrival=recorded&&!conflict;
  coach(s,'Arrival',conflict?'fix':recorded?'good':'ask',conflict||(recorded?'Arrival status sent. Keep your first SITREP separate.':'What can you see? Send your arrival status.'));
  return;
 }
 const freshness=s.policy.staleSeconds/10;
 const o=s.office;
 note(s,'To FireCom',[a.type,a.flame,a.life,a.message].filter(Boolean).join('. '));
 const arrival=a.type==='Arrival';
 const name=arrival?'Arrival':'Situation report';
 const recorded=!!a.message?.trim()&&a.message!=='Voice update only';
 o[arrival?'arrival':'sit']=recorded;
 const seen=sectors.map((_,i)=>latest(s,i+1)).filter(Boolean);
 const found=seen.find(r=>r.info.includes('flame')&&s.t-r.t<freshness);
 const stale=seen.some(r=>s.t-r.t>=freshness&&r.info.includes('flame'));
 if(arrival&&a.message?.startsWith('K77')&&seen.some(r=>s.t-r.t<freshness&&/smoke|Smoke|flame/.test(r.info)))coach(s,name,'fix','Your arrival status conflicts with a report of smoke or flame. Recheck your observations and update FireCom.');
 else if(a.flame==='No flame reported'&&!found&&stale)coach(s,name,'ask','Your last flame report is out of date. What has confirmed that conditions have changed?');
 else if(a.flame==='No flame reported'&&found)coach(s,name,'fix','Your report conflicts with a recent flame report at '+clock(s,found.t)+'. Reconcile the source and correct the update.');
 else if(a.life==='Everyone accounted for'&&['Unknown','Reported inside'].includes(s.people))coach(s,name,'fix','The occupant check is outstanding. State what is known and what still needs verification.');
 else if(!recorded)coach(s,name,'ask',arrival?'You recorded arrival without a status or voice message. What can you confirm?':'Which details would help FireCom understand your location, equipment, tactical mode and needs?');
 else if(arrival)coach(s,name,'good','You passed an arrival report. Keep FireCom updated as the picture changes.');
 else if(a.type!=='Arrival')coach(s,'Situation report','good','You updated FireCom. Keep location, resources and tactical mode aligned with current reports.');
}
