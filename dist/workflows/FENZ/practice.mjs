// Local training rubric. References are study material, not an approval or policy revision.
// Edit this data and bump revision for content, triggers and assessment changes.
const ref={
 command:'Incident Management – Command and Control, sections 3–5 (transition edition)',
 report:'Incident Response Guide 2024-11, pp. 2, 4 and 6',
 timing:'FENZ F5-03, section 4.1, p. 4 · IRG p. 75 · Rural Fire Management Handbook 5.2.1',
 emergency:'IRG p. 68 · E3-2 RG 2026, pp. 44–45',
 rural:'Incident Response Guide 2024-11, p. 5 and Rural Fire Management Handbook, section 1',
 close:'Incident Response Guide 2024-11, pp. 68–74',
 local:'First Due exercise assumption'
};
// id, phase/trigger, name, expected action, reference key, priority, dependencies.
const rules=[
 ['turnout','mobile','Turnout','Choose appliances, PPE, equipment, crew and approach','command','early',[]],
 ['routeBrief','mobile','En route brief','Confirm call, address, plans and crew roles on the way','local','early',[]],
 ['cabBrief','arrive','Cab brief','Brief the immediate tasks, limits and meeting point','local','early',[]],
 ['position','arrive','Position','Explain the pump position and keep the approach clear','local','early',[]],
 ['arrival','arrive','Arrival','Record the initial status and urgent information','report','early',[]],
 ['people','scene','Life risk','Confirm the status of anyone at risk','command','urgent',[]],
 ['sectors','scene','Size-up','Check outstanding sectors or record access limits','command','early',[]],
 ['plan','scene','Action plan','Communicate the aim, strategy and tactics','command','early',[]],
 ['command','scene','Command','Record command, ICP, reporting lines and the communications plan','command','normal',[]],
 ['sit','scene','Situation report','Give FireCom a clear picture, including any significant changes','report','normal',[]],
 ['timing','scene','SITREP timing','Review the overdue FireCom reports in the timeline','timing','normal',[]],
 ['emergency','scene','Mayday','Review emergency communications, rescue, command and conclusion','emergency','urgent',[]],
 ['review','change','Reassessment','Record a risk review after significant changes','command','urgent',[]],
 ['control','close','Fire control','Review remaining active fire','local','urgent',[]],
 ['cordon','close','Public safety','Confirm control of public access','command','normal',[]],
 ['power','close','Isolation','Confirm outstanding isolation needs','command','normal',[]],
 ['heat','close','Residual heat','Confirm a current residual heat check','local','normal',['control']],
 ['accounted','close','Accountability','Confirm all teams and resolve any emergency','command','urgent',[]],
 ['evidence','close','Investigation','Arrange investigation and protect evidence','close','normal',[]],
 ['owner','close','Handover','Confirm the recipient and record the handover','close','normal',[]],
 ['closing','close','Final message','Transmit a progress or stop message to FireCom','close','normal',[]],
 ['welfare','close','Welfare','Check crew wellbeing and support','close','normal',[]],
 ['decon','close','Decontamination','Confirm decontamination and exposure reporting','close','normal',[]],
 ['kit','close','Equipment','Restore equipment and report defects','close','normal',[]],
 ['ready','close','Readiness','Record the crew readiness decision and follow-up','close','normal',[]]
];
export const additional=['followup','close','Follow-up','Record who will review the remaining controls','local','normal',['owner']];
export const practice={
 revision:'2.0',title:'Officer practice',ref,rules,
 // All time limits are exercise seconds. The controller advances in ten-second steps.
 reporting:{first:300,repeat:1800,rural:3600,lead:60,callAfter:30,
  changes:{shift:'Wind or access changed',pressure:'Supply dropped',dry:'Water lost',damage:'Structural change',
   rescue:'Rescue outcome',people:'Life risk changed',hazard:'Crew conditions deteriorated',
   exposure:'Exposure threatened',boundary:'Fire at the map boundary',equipment:'Equipment in use changed',
   mode:'Tactical mode changed',conditions:'Visible fire conditions changed',other:'Significant change reported'}},
 // Illustrative staffing and travel only. Alarm notifications are not inferred from crew counts.
 response:{pumpsByAlarm:[0,2,3,4,5,6],travel:{pumps:360,tankers:300,ladders:540,Police:360,Ambulance:420,Power:600}},
 arrivalCodes:['K55 · Special service','K66 · Non-property fire','K77 · Nothing showing','K88 · Small property fire','K99 · Property fire well involved','Voice update only'],
 property:'HAULET · Height, area, use, location, equipment and tactical mode.',
 vegetation:'Area, vegetation, fuel and terrain, location, equipment and tactical mode.',
 plan:'Name the aim, strategy and tactics. Assign individual tasks through Orders.',
 review:'What changed? Consider controls, communications and your next review.',
 checks:{evidence:'Investigation arranged and evidence protected.',welfare:'Crew welfare and support checked.',decon:'Decontamination and exposure reporting addressed.',kit:'Kit restored and defects reported.'},
 reminders:[
  {id:'people',after:180,name:'Life risk',prompt:'Who is verifying the information about people at risk?'},
  {id:'review',after:360,name:'Reassessment',prompt:'What has changed? Who needs to know?'}
 ],
 staleSeconds:180,
 invalidatesReview:['shift','pressure','dry','damage','rescue','people','hazard','exposure','mayday','boundary'],
 signals:{
  release:['Water','ask','That change releases the person setting up water. Who now owns supply?'],
  supply:['Water','good','A second supply has arrived. Check line commitments against available flow.'],
  unavailable:['Water','ask','The hydrant is unavailable. What other source can support working crews?'],
  entry:['BA arrangements','fix','The search team cannot proceed. Review access, risk, entry control and emergency cover.']
 },
 searchNeedsCover:true, requireAck:true
};
export function policy(wild,extended=false){
 const p=structuredClone(practice);
 if(wild){
  p.rules=p.rules.filter(r=>r[0]!=='power');
  p.rules.splice(5,0,['laces','scene','LACES','Record lookouts, awareness and anchor points, communications, escape routes and safety zones','rural','urgent',[]]);
  p.plan+=' Include LACES and changing weather.';
 }
 if(extended){
  p.rules.push(additional);p.checks.followup='A person has agreed to review remaining controls.';
  p.title='Additional handover practice';p.revision+='-extended';
 }
 return p;
}
