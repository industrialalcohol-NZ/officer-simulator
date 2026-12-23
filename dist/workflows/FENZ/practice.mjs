// Local training rubric. References are study material, not an approval or policy revision.
// Edit this data and bump revision for content, triggers and assessment changes.
const ref={
 command:'Incident Management – Command and Control, sections 3–5 (transition edition)',
 report:'Incident Response Guide 2024-11, p. 4',
 rural:'Incident Response Guide 2024-11, p. 5 and Rural Fire Management Handbook, section 1',
 close:'Incident Response Guide 2024-11, pp. 68–74',
 local:'First Due exercise assumption'
};
// id, phase/trigger, name, expected action, reference key, priority, dependencies.
const rules=[
 ['turnout','mobile','Turnout','Record a crew capability check and brief','command','early',[]],
 ['position','arrive','Position','Keep the approach clear','local','early',[]],
 ['arrival','arrive','Arrival','Record the initial status and urgent information','report','early',[]],
 ['people','scene','Life risk','Confirm the status of anyone at risk','command','urgent',[]],
 ['sectors','scene','Size-up','Check outstanding sectors or record access limits','command','early',[]],
 ['plan','scene','Action plan','Communicate the aim, strategy and tactics','command','early',[]],
 ['sit','scene','Situation report','Send a situation update to FireCom','report','normal',[]],
 ['review','change','Reassessment','Record a risk review after significant changes','command','urgent',[]],
 ['control','close','Fire control','Review remaining active fire','local','urgent',[]],
 ['cordon','close','Public safety','Confirm control of public access','command','normal',[]],
 ['power','close','Isolation','Confirm outstanding isolation needs','command','normal',[]],
 ['heat','close','Residual heat','Confirm a current residual heat check','local','normal',['control']],
 ['accounted','close','Accountability','Confirm all teams and resolve any emergency','command','urgent',[]],
 ['evidence','close','Investigation','Arrange investigation and protect evidence','close','normal',[]],
 ['owner','close','Handover','Confirm the recipient and record the handover','close','normal',[]],
 ['welfare','close','Readiness','Review exposure, decontamination, welfare and equipment','close','normal',[]]
];
export const additional=['followup','close','Follow-up','Record who will review the remaining controls','local','normal',['owner']];
export const practice={
 revision:'1.0',title:'Officer practice',ref,rules,
 arrivalCodes:['K77 · Nothing showing','K88 · Small property fire','K99 · Well involved','Voice update only'],
 property:'HAULET · Height, area, use, location, equipment and tactical mode.',
 vegetation:'Include location, direction of spread, exposures and resources needed.',
 plan:'Name the aim, strategy and tactics. Assign individual tasks through Orders.',
 review:'What changed? Consider controls, communications and your next review.',
 checks:{evidence:'Investigation arranged and evidence protected.',welfare:'Exposure, decontamination, welfare and equipment reviewed.'},
 reminders:[
  {id:'people',after:180,name:'Life risk',prompt:'Who is verifying the information about people at risk?'},
  {id:'sit',after:240,name:'Situation report',prompt:'What picture does FireCom have of the incident now?'},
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
  p.arrivalCodes=['Vegetation fire showing','Nothing showing','Voice update only'];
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
