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
    setTimeout(){},Intl});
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
for(const f of ['newRecord','save','transaction','takeLots','dispense','recordPayment','invoiceAmounts','closeBill','returnable','receiveReturn','sell','admit','transition','reportData','register']){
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
console.log('PASS: 64 route mappings, 8 explicit gaps, 15 core functions '+(prior?'unchanged from baseline':'present (no baseline comparison)')+', synthetic name collision, VAT arithmetic, FEFO and role menu preview.');
