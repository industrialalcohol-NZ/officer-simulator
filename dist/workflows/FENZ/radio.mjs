import {coach} from '../../mentor/feedback.mjs';
export function radio(s,a,{note,latest,sectors,clock}){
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
