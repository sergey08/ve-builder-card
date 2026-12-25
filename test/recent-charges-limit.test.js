import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {recentChargeWindowDays} from '../src/core.js';
import {translate} from '../src/i18n.js';

const hour=3600000, day=24*hour;
const session=(start,energy)=>({start,end:start+4*hour,energy,cost:1,chargeType:'AC'});

test('history window grows with the requested session count',()=>{
  assert.equal(recentChargeWindowDays(5),10);
  assert.equal(recentChargeWindowDays(10),31);
  assert.equal(recentChargeWindowDays(20),62);
  assert.equal(recentChargeWindowDays(undefined),10);
});

test('short-history note is translated in all seven languages',()=>{
  const note='Solo hay {count} sesiones visibles en el historial disponible.';
  for(const lang of ['en','pt','fr','de','it','nl'])
    assert.notEqual(translate(note,lang),note,lang);
});

function buildCard({sessions,limit,hide=false}){
  execFileSync(process.execPath,['scripts/build.mjs']);
  const registry=new Map();
  class Element{attachShadow(){this.shadowRoot={innerHTML:'',querySelector:()=>null,querySelectorAll:()=>[]};}}
  vm.runInNewContext(readFileSync('dist/ve-builder-card.js','utf8'),
    {HTMLElement:Element,customElements:{get:k=>registry.get(k),define:(k,v)=>registry.set(k,v)},
     window:{},console:{info(){}},structuredClone});
  const card=new (registry.get('ve-builder-card'))();
  card.setConfig({title:'Test',language:'es',blocks:[{id:'exp',type:'expenses',prices:[],groups:[],
    recent_charges:{connector_entity:'binary_sensor.connector',charged_entity:'sensor.charged',
      cost_entity:'sensor.cost',hide_no_charge_sessions:hide}}]});
  const calls=[];
  if(sessions)card._recentCharges=new Map([['exp',{sessions}]]);
  if(limit)card._recentChargeLimits=new Map([['exp',limit]]);
  card.hass={language:'es',config:{time_zone:'Europe/Madrid'},states:{
    'binary_sensor.connector':{state:'off',attributes:{}},
    'sensor.charged':{state:'100',attributes:{unit_of_measurement:'kWh'}},
    'sensor.cost':{state:'10',attributes:{unit_of_measurement:'€'}}},
    callWS:msg=>{calls.push(msg);return Promise.resolve({});}};
  // The first render starts a history read and replaces the entry; restore
  // the fixture sessions so the assertions render against known data.
  if(sessions){
    const key=JSON.stringify(['binary_sensor.connector',
      {energy:'sensor.charged',cost:'sensor.cost'},undefined,undefined,undefined,
      recentChargeWindowDays(limit??5),'Europe/Madrid']);
    card._recentCharges=new Map([['exp',{sessions,key,checked:Date.now()}]]);
  }
  card._dirty=true;
  card.render();
  return {card,html:card.shadowRoot.innerHTML,calls};
}
const rows=html=>(html.match(/<li>/g)??[]).length;
const base=Date.parse('2026-12-23T13:24:00Z');
const twelve=Array.from({length:12},(_,i)=>session(base-i*2*day,10+i));

test('asking for 10 sessions shows 10, asking for 5 shows 5',()=>{
  assert.equal(rows(buildCard({sessions:twelve,limit:10}).html),10);
  assert.equal(rows(buildCard({sessions:twelve,limit:5}).html),5);
  assert.equal(rows(buildCard({sessions:twelve}).html),5);
});

test('limit applies over visible sessions when no-charge ones are hidden',()=>{
  const mixed=[session(base,0),session(base-day,0),
    ...Array.from({length:10},(_,i)=>session(base-(i+2)*day,10+i))];
  assert.equal(rows(buildCard({sessions:mixed,limit:10,hide:true}).html),10);
  assert.equal(rows(buildCard({sessions:mixed,limit:10,hide:false}).html),10);
});

test('fewer sessions than requested says so instead of silently doing nothing',()=>{
  const five=twelve.slice(0,5);
  const html=buildCard({sessions:five,limit:10}).html;
  assert.equal(rows(html),5);
  assert.match(html,/Solo hay 5 sesiones visibles en el historial disponible\./);
  // Enough sessions: no note.
  assert.doesNotMatch(buildCard({sessions:twelve,limit:10}).html,/Solo hay/);
});

test('changing the limit re-reads history with the wider window',()=>{
  const {calls}=buildCard({limit:10});
  const history=calls.find(call=>call.type==='history/history_during_period');
  assert.ok(history,'history requested');
  const span=Date.parse(history.end_time)-Date.parse(history.start_time);
  assert.ok(Math.abs(span-31*day)<60000,`window was ${span/day} days`);
  const five=buildCard({limit:5}).calls.find(call=>call.type==='history/history_during_period');
  const span5=Date.parse(five.end_time)-Date.parse(five.start_time);
  assert.ok(Math.abs(span5-10*day)<60000,`window was ${span5/day} days`);
});
