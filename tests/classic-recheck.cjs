'use strict';
// Node smoke checks for existing UAT business functions + Classic adapter.
// Does not run start(), network requests, browser storage, or live clinic code.
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
function contextFor(file){
  const html=fs.readFileSync(file,'utf8');
  const script=html.match(/<script>\s*([\s\S]*?)\s*<\/script>/)[1].replace(/start\(\);\s*$/,'');
  const nodes=new Map();
  const ctx=vm.createContext({console,location:{pathname:'/vet_flow_trial/',protocol:'https:'},
    document:{getElementById(id){if(!nodes.has(id))nodes.set(id,{});return nodes.get(id)}},
    localStorage:{getItem(){return null},setItem(){}},crypto:require('node:crypto').webcrypto,
    setTimeout(){},structuredClone,Intl});
  vm.runInContext(script,ctx,{timeout:3000});
  return ctx;
}
const test=contextFor(process.argv[2]||'index.html');
const prior=process.argv[3]?contextFor(process.argv[3]):null;
const value=(ctx,code)=>JSON.parse(vm.runInContext('JSON.stringify('+code+')',ctx,{timeout:2000}));
let ids=value(test,"Object.keys(classicScreens).sort()");
assert.equal(ids.length,64);assert.equal(ids[0],'00');assert.equal(ids[63],'63');
assert.equal(value(test,"Object.values(classicScreens).filter(m=>m.gap).length"),8);
assert.deepEqual(value(test,"Object.values(classicScreens).filter(m=>!views[m.view]).map(m=>m.view)"),[]);
assert.deepEqual(value(test,"Object.values(classicScreens).filter(m=>m.preset&&((m.view==='analytics'&&!Object.hasOwn(reportKinds,m.preset))||(m.view==='settings'&&!Object.hasOwn(references,m.preset))))"),[]);
assert.equal(value(test,"classicFind('opd')"),'02');
assert.equal(value(test,"classicFind('history')"),'18');
assert.equal(value(test,"classicRoute('24')"),'stock');
assert.equal(value(test,"classicRoute('62')"),'analytics');
assert.equal(value(test,"classicId"),'00');
for(const f of ['newRecord','save','transaction','takeLots','dispense','recordPayment','invoiceAmounts','closeBill','returnable','receiveReturn','admit','transition','reportData']){
  if(prior)assert.equal(vm.runInContext(f+'.toString()',test),vm.runInContext(f+'.toString()',prior),f+' differs from baseline');
  else assert.equal(vm.runInContext('typeof '+f,test),'function',f+' missing');
}
vm.runInContext('state=upgradeData(seed())',test);
assert.equal(value(test,"animals().filter(p=>classicPetMatches(p,'เต่า')).length"),2);
assert.equal(value(test,"state.visits.filter(v=>v.hn.startsWith('DEMO-T')&&active(v)).length"),0);
assert.equal(value(test,"classicPetMatches(animals().find(p=>p.hn==='DEMO-T001'),'DEMO-T001')"),true);
assert.equal(value(test,"invoiceAmounts({charges:[{cents:10000}],payments:[],taxRate:700,taxInclusive:false}).total"),10700);
const stock=value(test,"(()=>{const s=upgradeData(seed());const before=s.lots.filter(l=>l.item==='A'&&l.expiry>=day()).reduce((a,l)=>a+l.quantity,0);const fills=takeLots(s,'A',2,'TEST','TEST','ขายหน้าร้าน');return [before,s.lots.filter(l=>l.item==='A'&&l.expiry>=day()).reduce((a,l)=>a+l.quantity,0),fills[0].lot,s.movements.length]})()");
assert.deepEqual(stock,[28,26,'LOT-A01',1]);
vm.runInContext("currentRole='counter'",test);
assert.equal(value(test,"classicAllowed('01')"),true);
assert.equal(value(test,"classicAllowed('51')"),false);
assert.equal(value(test,"classicAllowed('00')"),true);
console.log('PASS: 64 route mappings, 8 explicit gaps, 13 core functions '+(prior?'unchanged from baseline':'present (no baseline comparison)')+', synthetic name collision, VAT arithmetic, FEFO and role menu preview.');
const run=(code)=>vm.runInContext(code,test,{timeout:2000});
function check(name,fn){fn();console.log('PASS: '+name)}
check('allocate unique HN and item code; skip existing code',()=>{
  assert.deepEqual(value(test,`(()=>{const s=upgradeData(seed());s.animals.push({hn:'HN-UAT-000001'});s.products['ITM-000001']={};return [allocateClassicCode(s,'hn'),allocateClassicCode(s,'hn'),allocateClassicCode(s,'item'),allocateClassicCode(s,'item')]})()`),['HN-UAT-000002','HN-UAT-000003','ITM-000002','ITM-000003']);
});
check('registration request idempotent (no duplicate owner, pet, visit)',()=>{
  assert.deepEqual(value(test,`(()=>{const s=upgradeData(seed()),n=s.visits.length,o=s.owners.length,a=s.animals.length;const request={identity:{name:'TEST',phone:'',details:{}},petData:{pet:'TEST PET',species:'แมว',profile:{}},requestId:'test',openVisit:true,triage:{vet:'รอจัดสรร',room:'รอจัดห้อง'}};const x=commitClassicRegistration(s,request),y=commitClassicRegistration(s,request);return [x.hn,x.visitId===y.visitId,s.owners.length-o,s.animals.length-a,s.visits.length-n]})()`),['HN-UAT-000001',true,1,1,1]);
});
check('duplicate active OPD and stale registration blocked',()=>{
  assert.throws(()=>run(`(()=>{state=upgradeData(seed());const p=animals().find(a=>a.hn==='DEMO-T001');const q={pet:p,openVisit:true,triage:{vet:'รอจัดสรร',room:'รอจัดห้อง'},requestId:'a'};commitClassicRegistration(state,q);commitClassicRegistration(state,{...q,requestId:'b'})})()`),/มีเคสเปิดอยู่/);
});
check('merge owner preserves animals and archives owner',()=>{
  assert.deepEqual(value(test,`(()=>{const s=upgradeData(seed());const a=addOwner(s,'Test A',''),b=addOwner(s,'Test B','');s.animals.push({hn:'M1',ownerId:a.id,version:0,pet:'Test',species:'แมว'});mergeRegistry(s,'owner',a.id,b.id,'duplicate',s.revision,'manager');return [a.mergedInto===b.id,s.animals.find(r=>r.hn==='M1').ownerId===b.id,s.registryMerges.length]})()`),[true,true,1]);
});
check('merge pet archives old HN; retains historical references; combines allergies',()=>{
  assert.deepEqual(value(test,`(()=>{const s=upgradeData(seed());const a=addOwner(s,'TEST','');s.animals.push({hn:'M1',ownerId:a.id,version:0,pet:'Test',species:'แมว',profile:{allergy:'A'}},{hn:'M2',ownerId:a.id,version:0,pet:'Test',species:'แมว',profile:{allergy:'B'}});mergeRegistry(s,'pet','M1','M2','duplicate',s.revision,'manager');state=s;return [canonicalHn(s,'M1'),animals().some(p=>p.hn==='M1'),classicPetMatches(animals().find(p=>p.hn==='M2'),'M1'),allergyOf('M1'),s.registryMerges.length]})()`),['M2',false,true,'A / B',1]);
});
check('merge with different species rejected',()=>{
  assert.throws(()=>run(`(()=>{const s=upgradeData(seed());const a=addOwner(s,'TEST','');s.animals.push({hn:'M1',ownerId:a.id,version:0,pet:'Test',species:'แมว'},{hn:'M2',ownerId:a.id,version:0,pet:'Test',species:'สุนัข'});mergeRegistry(s,'pet','M1','M2','duplicate',s.revision,'manager')})()`),/ชนิดสัตว์ต่างกัน/);
});
check('latest history uses newest timestamp',()=>{
  assert.equal(value(test,`latestExam({events:[{time:300,exam:{diagnosis:'new'}},{time:100,exam:{diagnosis:'old'}}]}).diagnosis`),'new');
});
check('appointment create, overlap, stale reschedule, future date focus',()=>{
  run(`state=upgradeData(seed());route='appointment';form=(title,fields,label,onSubmit)=>{globalThis.submitBooking=onSubmit};input=()=>({});save=(change,message,after)=>{change(state);after?.()};globalThis.testPet=animals().find(p=>p.hn==='DEMO-T001');book(testPet,null,{date:day()});`);
  run(`globalThis.testForm=new Map([['date',day(Date.now()+86400000*2)],['time','10:00'],['duration','30'],['vet','ยังไม่ระบุ'],['type','วัคซีน'],['reason','TEST']]);submitBooking(testForm)`);
  assert.equal(value(test,`state.appointments.at(-1).hn`),'DEMO-T001');
  assert.equal(value(test,`calendarDate===testForm.get('date')&&visitDay===testForm.get('date')`),true);
  assert.throws(()=>run(`submitBooking(testForm)`),/เวลานัดซ้อน/);
  run(`globalThis.oldAppointment=structuredClone(state.appointments.at(-1));book(testPet,oldAppointment);testForm.set('time','11:00');submitBooking(testForm)`);
  assert.equal(value(test,`state.appointments.at(-1).time`),'11:00');
  assert.throws(()=>run(`submitBooking(testForm)`),/นัดนี้ถูกแก้ไขแล้ว/);
});
