import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {isNoChargeSession,visibleChargeSessions,lastChargeSession,NO_CHARGE_MAX_KWH} from '../src/core.js';
import {translate} from '../src/i18n.js';

const hour=3600000;
const session=(start,energy,extra={})=>({start,end:start+4*hour,energy,cost:0,...extra});

test('no-charge threshold is below 0.05 kWh and unknown energy never counts',()=>{
  assert.equal(NO_CHARGE_MAX_KWH,0.05);
  assert.equal(isNoChargeSession(session(0,0)),true);
  assert.equal(isNoChargeSession(session(0,0.04)),true);
  assert.equal(isNoChargeSession(session(0,0.05)),false);
  assert.equal(isNoChargeSession(session(0,25.36)),false);
  assert.equal(isNoChargeSession(session(0,undefined)),false);
  assert.equal(isNoChargeSession({}),false);
  // Unit normalisation: 40 Wh is no charge, 60 Wh is a (tiny) real charge.
  assert.equal(isNoChargeSession(session(0,40),'Wh'),true);
  assert.equal(isNoChargeSession(session(0,60),'Wh'),false);
});

test('hide option filters no-charge sessions and last charge skips them',()=>{
  const sessions=[session(300,0),session(200,0),session(100,25.36,{cost:1.99,chargeType:'AC'})];
  assert.equal(visibleChargeSessions(sessions,false).length,3);
  assert.deepEqual(visibleChargeSessions(sessions,true),[sessions[2]]);
  assert.equal(lastChargeSession(sessions),sessions[2]);
  assert.equal(lastChargeSession([session(0,0)]),undefined);
  assert.equal(lastChargeSession([]),undefined);
});

test('no-charge label and editor option are translated in all seven languages',()=>{
  const label='Sin carga · esperando excedentes';
  const option='Ocultar sesiones sin carga';
  for(const lang of ['en','pt','fr','de','it','nl']){
    assert.notEqual(translate(label,lang),label,lang);
    assert.notEqual(translate(option,lang),option,lang);
  }
  assert.equal(translate(label,'es'),label);
});

function renderCard(recentCharges){
  execFileSync(process.execPath,['scripts/build.mjs']);
  const registry=new Map();
  class Element{attachShadow(){this.shadowRoot={innerHTML:'',querySelector:()=>null,querySelectorAll:()=>[]};}}
  vm.runInNewContext(readFileSync('dist/ve-builder-card.js','utf8'),
    {HTMLElement:Element,customElements:{get:k=>registry.get(k),define:(k,v)=>registry.set(k,v)},
     window:{},console:{info(){}},structuredClone});
  const card=new (registry.get('ve-builder-card'))();
  card.setConfig({title:'Test',language:'es',blocks:[{id:'exp',type:'expenses',prices:[],groups:[],
    recent_charges:{connector_entity:'binary_sensor.connector',charged_entity:'sensor.charged',
      cost_entity:'sensor.cost',...recentCharges}}]});
  card.hass={language:'es',config:{time_zone:'Europe/Madrid'},states:{
    'binary_sensor.connector':{state:'off',attributes:{}},
    'sensor.charged':{state:'100',attributes:{unit_of_measurement:'kWh'}},
    'sensor.cost':{state:'10',attributes:{unit_of_measurement:'€'}}}};
  const start=Date.parse('2026-12-23T13:24:00Z');
  card._recentCharges=new Map([['exp',{sessions:[
    session(start+6*hour,0,{chargeType:'AC'}),
    session(start,25.36,{cost:1.99,chargeType:'AC'}),
  ]}]]);
  card._dirty=true;
  card.render();
  return card.shadowRoot.innerHTML;
}

test('rendered card labels a 0 kWh session instead of a fictitious charge',()=>{
  const html=renderCard({});
  assert.match(html,/Sin carga · esperando excedentes/);
  assert.doesNotMatch(html,/0,00 kWh/);
  assert.doesNotMatch(html,/Coste de carga · 0,00/);
  // The real charge is intact, with its AC badge and cost.
  assert.match(html,/25,36 kWh/);
  assert.match(html,/Coste de carga · 1,99 €/);
  assert.match(html,/ve-charge-type-ac/);
  // Last charge points at the real charge, not the newer no-charge session.
  const last=html.match(/<span class="ve-charge-last">([^<]+)<\/span>/)?.[1]??'';
  assert.match(last,/Última carga/);
  assert.match(last,/25,36 kWh/);
});

test('rendered card hides no-charge sessions when the option is on',()=>{
  const html=renderCard({hide_no_charge_sessions:true});
  assert.doesNotMatch(html,/Sin carga · esperando excedentes/);
  assert.match(html,/25,36 kWh/);
  const last=html.match(/<span class="ve-charge-last">([^<]+)<\/span>/)?.[1]??'';
  assert.match(last,/25,36 kWh/);
});
