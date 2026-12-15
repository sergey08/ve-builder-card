import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {parkedEnabled,parkedConsumption,parkedHistoryDays,parkedDailyAverage,renderBattery,renderParkedConsumption,batteryStyles,parkedTodayFromHistory,parkedDrivenWarning} from '../src/battery.js';
import {translate,missingTranslations} from '../src/i18n.js';
import {exportCard,inspectCardImport} from '../src/transfer.js';

const NOW=Date.parse('2026-12-15T08:00:00Z');
// Real XPengTK 0.7.13 readings reported by the user.
const xpengState={
  'sensor.parked_consumption_xpeng_135818':{state:'2.625',attributes:{
    state_class:'total',soc_drop_percent_today:3,yesterday_kwh:4.375,
    usable_battery_kwh:87.5,tracking:true,unit_of_measurement:'kWh',device_class:'energy'}},
  'sensor.soc':{state:'71',attributes:{unit_of_measurement:'%'}},
  'sensor.parked_since':{state:new Date(NOW-10*3600000).toISOString()},
  'sensor.wakeups':{state:'4'}
};
const xpengBlock={id:'bat',type:'battery',battery:{parked:{
  enabled:true,entity:'sensor.parked_consumption_xpeng_135818',
  parked_since_entity:'sensor.parked_since',wakeups_entity:'sensor.wakeups',soh_entity:'sensor.soh'}}};
const fakeCard=(state,extra={})=>({state,_hass:{states:state},lang:'es',
  t:value=>translate(value,'es'),label:value=>value,controls:()=>'',...extra});

test('parked consumption is opt-in and old configurations stay untouched',()=>{
  assert.equal(parkedEnabled({type:'battery'}),false);
  assert.equal(parkedEnabled({battery:{parked:{enabled:true}}}),false);
  assert.equal(parkedEnabled({battery:{parked:{entity:'sensor.parked'}}}),true);
  assert.equal(parkedEnabled({battery:{parked:{enabled:false,entity:'sensor.parked'}}}),false);
  const card=fakeCard(xpengState);
  assert.doesNotMatch(renderBattery(card,{id:'bat',type:'battery'},{level:'sensor.soc'},()=>''),/parked-consumption/);
  assert.equal(renderParkedConsumption(card,{id:'bat',battery:{parked:{enabled:false,entity:'sensor.parked_consumption_xpeng_135818'}}},{level:'sensor.soc'}),'');
});

test('XPengTK native attributes are reused without duplicating its calculations',()=>{
  const data=parkedConsumption(xpengBlock,{level:'sensor.soc'},xpengState,NOW);
  assert.equal(data.todayKwh,2.625);
  assert.equal(data.yesterdayKwh,4.375);
  assert.equal(data.socDrop,3);
  assert.equal(data.currentSoc,71);
  assert.equal(data.initialSoc,74);
  assert.equal(data.parkedHours,10);
  assert.equal(data.phantomW,262.5);
  assert.equal(data.per24hKwh,6.3);
  assert.equal(data.wakeups,4);
});

test('closed section shows the estimated loss and opens with every available row',()=>{
  const liveState={...xpengState,'sensor.parked_since':{state:new Date(Date.now()-10*3600000).toISOString()}};
  const card=fakeCard({...liveState,'sensor.soh':{state:'100',attributes:{unit_of_measurement:'%'}}});
  const closed=renderBattery(card,xpengBlock,{level:'sensor.soc'},()=>'');
  assert.match(closed,/<details class="parked-consumption" data-parked-consumption="bat">/);
  assert.match(closed,/Consumo en estacionamiento/);
  assert.match(closed,/Energía perdida estimada: <strong>2,63 kWh<\/strong>/);
  for(const row of ['Energía perdida estimada hoy','Energía perdida estimada ayer','Tiempo estacionado',
    'Batería inicial','Batería actual','Batería perdida','Consumo fantasma estimado',
    'Pérdida equivalente en 24 horas','Despertares del vehículo','Salud de la batería'])
    assert.ok(closed.includes(row),row);
  assert.match(closed,/<strong>4,38 kWh<\/strong>/);
  assert.match(closed,/<strong>10 h/);
  assert.match(closed,/<strong>74 %<\/strong>/);
  assert.match(closed,/<strong>6,30 kWh<\/strong>/);
  assert.match(closed,/<strong>100 %<\/strong>/);
  assert.match(closed,/no toda la pérdida es consumo fantasma/);
  const open=renderBattery(fakeCard(xpengState,{_parkedOpen:new Set(['bat'])}),xpengBlock,{level:'sensor.soc'},()=>'');
  assert.match(open,/data-parked-consumption="bat" open>/);
  // Boxed like Recent trips / Recent charges, closed and open alike.
  assert.match(batteryStyles,/\.parked-consumption\{padding:8px;border:1px solid var\(--divider-color\);border-radius:10px\}/);
});

test('unavailable data is omitted, never shown as a fictitious zero',()=>{
  const block={id:'bat',battery:{parked:{entity:'sensor.parked'}}};
  const state={'sensor.parked':{state:'1.2',attributes:{unit_of_measurement:'kWh'}}};
  const html=renderParkedConsumption(fakeCard(state),block,{});
  assert.match(html,/Energía perdida estimada: <strong>1,20 kWh<\/strong>/);
  for(const row of ['ayer','Tiempo estacionado','Batería inicial','Batería actual','Batería perdida',
    'Consumo fantasma','24 horas','Despertares'])assert.ok(!html.includes(row),row);
  assert.doesNotMatch(html,/Salud de la batería/);
  const unknown=renderParkedConsumption(fakeCard({'sensor.parked':{state:'unavailable'}}),block,{});
  assert.match(unknown,/Energía perdida estimada: <strong>Sin datos<\/strong>/);
  assert.doesNotMatch(unknown,/0,00 kWh/);
});

test('generic entities from any brand drive every derived figure',()=>{
  const block={id:'bat',battery:{parked:{
    entity:'sensor.ev_standby_loss',yesterday_entity:'sensor.ev_standby_yesterday',
    soc_entity:'sensor.ev_soc',initial_soc_entity:'sensor.ev_soc_start',
    parked_duration_entity:'sensor.ev_parked_for',wakeups_entity:'counter.ev_wakes',
    position:'before_limits'}}};
  const state={
    'sensor.ev_standby_loss':{state:'960',attributes:{unit_of_measurement:'Wh'}},
    'sensor.ev_standby_yesterday':{state:'1.44',attributes:{unit_of_measurement:'kWh'}},
    'sensor.ev_soc':{state:'80',attributes:{unit_of_measurement:'%'}},
    'sensor.ev_soc_start':{state:'82',attributes:{unit_of_measurement:'%'}},
    'sensor.ev_parked_for':{state:'480',attributes:{unit_of_measurement:'min',device_class:'duration'}},
    'counter.ev_wakes':{state:'2'}
  };
  const data=parkedConsumption(block,{},state,NOW);
  assert.equal(data.todayKwh,0.96);
  assert.equal(data.yesterdayKwh,1.44);
  assert.equal(data.socDrop,2);
  assert.equal(data.initialSoc,82);
  assert.equal(data.parkedHours,8);
  assert.equal(data.phantomW,120);
  assert.equal(data.per24hKwh,2.88);
  assert.equal(data.wakeups,2);
  assert.equal(data.position,'before_limits');
  const html=renderParkedConsumption(fakeCard(state),block,{});
  assert.doesNotMatch(html,/Salud de la batería/);
});

test('phantom drain needs a meaningful parked period and coherent SOC',()=>{
  const block={id:'bat',battery:{parked:{entity:'sensor.parked',parked_duration_entity:'sensor.for'}}};
  const state={'sensor.parked':{state:'0.5',attributes:{unit_of_measurement:'kWh',soc_drop_percent_today:99}},
    'sensor.for':{state:'5',attributes:{unit_of_measurement:'min'}},
    'sensor.soc':{state:'50',attributes:{unit_of_measurement:'%'}}};
  const data=parkedConsumption(block,{level:'sensor.soc'},state,NOW);
  assert.equal(data.phantomW,undefined);
  assert.equal(data.per24hKwh,undefined);
  assert.equal(data.initialSoc,undefined);
  state['sensor.for']={state:'02:30:00'};
  assert.equal(parkedConsumption(block,{level:'sensor.soc'},state,NOW).parkedHours,2.5);
  state['sensor.for']={state:'unknown'};
  assert.equal(parkedConsumption(block,{level:'sensor.soc'},state,NOW).parkedHours,undefined);
});

test('wake-ups come from a counter entity or a native attribute only',()=>{
  const block={id:'bat',battery:{parked:{entity:'sensor.parked'}}};
  assert.equal(parkedConsumption(block,{},{'sensor.parked':{state:'1',attributes:{}}},NOW).wakeups,undefined);
  assert.equal(parkedConsumption(block,{},{'sensor.parked':{state:'1',attributes:{wake_count:7}}},NOW).wakeups,7);
});

test('section position slots place it inside Battery as configured',()=>{
  const limits={id:'limits',type:'limits',fields:[]};
  for(const [position,before,after]of [
    ['before_modes','parked-consumption','mode-grid'],
    ['before_limits','mode-grid','parked-consumption'],
    ['bottom','battery-adjustments','parked-consumption']]){
    const block={...xpengBlock,fields:[{id:'mode',entity:'input_boolean.eco'}],
      battery:{parked:{...xpengBlock.battery.parked,position}}};
    const card=fakeCard(xpengState,{controls:()=>'<div class="mode-grid"></div>'});
    const html=renderBattery(card,block,{level:'sensor.soc',limitsBlock:limits},()=>'<div class="charge-limits"></div>');
    assert.ok(html.indexOf(before)<html.indexOf(after),position);
  }
});

test('open state survives sensor updates in the distributed bundle',()=>{
  execFileSync(process.execPath,['scripts/build.mjs']);
  const registry=new Map();
  class Element{attachShadow(){
    const summary={handlers:{},addEventListener(event,fn){this.handlers[event]=fn;}};
    const details={dataset:{parkedConsumption:'bat'},open:false,handlers:{},summary,
      querySelector:()=>summary,
      addEventListener(event,fn){this.handlers[event]=fn;}};
    this.shadowRoot={innerHTML:'',details,
      querySelector:()=>null,
      querySelectorAll:selector=>selector.includes('parked')?[details]:[]};
  }}
  vm.runInNewContext(readFileSync('dist/ve-builder-card.js','utf8'),
    {HTMLElement:Element,customElements:{get:k=>registry.get(k),define:(k,v)=>registry.set(k,v)},
     window:{},console:{info(){}},structuredClone});
  const Card=registry.get('ve-builder-card');
  const card=new Card();
  card.setConfig({title:'Test',blocks:[{id:'bat',type:'battery',fields:[],
    battery:{level_entity:'sensor.soc',parked:{enabled:true,entity:'sensor.parked'}}}]});
  const hass=value=>({language:'es',states:{
    'sensor.soc':{state:'71',attributes:{unit_of_measurement:'%'}},
    'sensor.parked':{state:value,attributes:{unit_of_measurement:'kWh'}}}});
  card.hass=hass('2.625');
  assert.match(card.shadowRoot.innerHTML,/data-parked-consumption="bat">/);
  assert.match(card.shadowRoot.innerHTML,/2,63 kWh/);
  const details=card.shadowRoot.details;
  details.open=true;
  details.handlers.toggle();
  card.hass=hass('2.750');
  assert.match(card.shadowRoot.innerHTML,/data-parked-consumption="bat" open>/);
  assert.match(card.shadowRoot.innerHTML,/2,75 kWh/);
  // Closing records the intent on summary click, so a sensor update that
  // re-renders before the async toggle event cannot reopen the section.
  details.summary.handlers.click();
  card.hass=hass('2.800');
  assert.match(card.shadowRoot.innerHTML,/data-parked-consumption="bat">/);
  assert.doesNotMatch(card.shadowRoot.innerHTML,/data-parked-consumption="bat" open>/);
});

test('editor reorder handle stores the section position',async()=>{
  globalThis.HTMLElement=class {};
  globalThis.customElements={get:()=>true,define:()=>{}};
  const {VEBuilderEditor}=await import('../src/editor.js');
  const editor=new VEBuilderEditor();
  let emitted=0;
  editor.emit=()=>emitted++;
  editor.render=()=>{};
  const stub=()=>{const el={handlers:{},classList:{add(){},remove(){}},
    addEventListener(event,fn){el.handlers[event]=fn;}};return el;};
  const handle=stub();
  const panel={querySelector:()=>handle};
  const modes=stub(),limits=stub();
  limits.getBoundingClientRect=()=>({top:100,height:100});
  const block={id:'bat',battery:{parked:{enabled:true,entity:'sensor.parked'}}};
  editor.parkedReorder(block,panel,[modes,limits]);
  assert.equal(handle.draggable,true);
  handle.handlers.keydown({altKey:true,key:'ArrowUp',preventDefault(){},stopPropagation(){}});
  assert.equal(block.battery.parked.position,'before_limits');
  handle.handlers.keydown({altKey:true,key:'ArrowUp',preventDefault(){},stopPropagation(){}});
  assert.equal(block.battery.parked.position,'before_modes');
  editor.dragItem={key:'bat-parked'};
  limits.handlers.drop({preventDefault(){},stopPropagation(){},clientY:190});
  assert.equal(block.battery.parked.position,'bottom');
  editor.dragItem={key:'bat-parked'};
  modes.handlers.drop({preventDefault(){},stopPropagation(){},clientY:0});
  assert.equal(block.battery.parked.position,'before_modes');
  assert.equal(emitted,4);
});

test('parked configuration survives export and clears entities when sharing',()=>{
  const config={blocks:[{id:'bat',type:'battery',battery:{parked:{
    enabled:true,entity:'sensor.parked',wakeups_entity:'counter.wakes',position:'before_modes'}}}]};
  const {config:imported}=inspectCardImport(exportCard(config));
  assert.equal(imported.blocks[0].battery.parked.entity,'sensor.parked');
  assert.equal(imported.blocks[0].battery.parked.position,'before_modes');
  const shared=JSON.parse(exportCard(config,{includeEntities:false}));
  assert.equal(shared.card.blocks[0].battery.parked.entity,'');
  assert.equal(shared.card.blocks[0].battery.parked.wakeups_entity,'');
  assert.equal(shared.card.blocks[0].battery.parked.enabled,true);
});

test('parked strings are translated in every supported language',()=>{
  for(const code of ['fr','pt','de','it','nl'])assert.deepEqual(missingTranslations(code),[]);
  const keys=['Consumo en estacionamiento','Energía perdida estimada','Energía perdida estimada hoy',
    'Energía perdida estimada ayer','Tiempo estacionado','Batería inicial','Batería actual',
    'Batería perdida','Consumo fantasma estimado','Pérdida equivalente en 24 horas',
    'Despertares del vehículo','Salud de la batería','Mostrar consumo en estacionamiento',
    'Sensor de energía perdida en estacionamiento','Contador de despertares (opcional)',
    'Mostrar gráfico de evolución','Posición del apartado','Al final de Batería'];
  // A few Portuguese cognates are legitimately identical to Spanish.
  const identical={pt:['Consumo fantasma estimado','Bateria inicial','Contador de despertares (opcional)']};
  for(const lang of ['en','pt','fr','de','it','nl'])
    for(const key of keys)if(!identical[lang]?.includes(translate(key,lang)))
      assert.notEqual(translate(key,lang),key,`${lang}: ${key}`);
});

test('daily history bars and average exclude the partial today',()=>{
  assert.equal(parkedHistoryDays(xpengBlock),7);
  assert.equal(parkedHistoryDays({battery:{parked:{history_days:0}}}),0);
  assert.equal(parkedHistoryDays({battery:{parked:{history_days:99}}}),30);
  const days=[{date:'2026-12-12',kwh:1},{date:'2026-12-13',kwh:2},
    {date:'2026-12-14',kwh:2.625},{date:'2026-12-15',kwh:0,today:true}];
  assert.equal(parkedDailyAverage(days),(1+2+2.625)/3);
  const card=fakeCard(xpengState,{_parkedOpen:new Set(['bat']),
    _parkedDaily:new Map([['bat',{days}]])});
  const html=renderParkedConsumption(card,xpengBlock,{level:'sensor.soc'});
  assert.match(html,/Histórico diario/);
  assert.match(html,/Media diaria/);
  assert.match(html,/1,88 kWh/);
  assert.match(html,/parked-today/);
  const off={...xpengBlock,battery:{parked:{...xpengBlock.battery.parked,history_days:0}}};
  assert.doesNotMatch(renderParkedConsumption(card,off,{level:'sensor.soc'}),/Histórico diario/);
});

test('battery health sits below the battery illustration',()=>{
  const block={id:'bat',type:'battery',battery:{soh_entity:'sensor.soh'}};
  const state={'sensor.soc':{state:'71',attributes:{unit_of_measurement:'%'}},
    'sensor.soh':{state:'98.5',attributes:{unit_of_measurement:'%'}}};
  const html=renderBattery(fakeCard(state),block,{level:'sensor.soc'},()=>'');
  assert.ok(html.indexOf('battery-illustration')<html.indexOf('battery-soh'));
  assert.match(html,/Salud de la batería/);
  assert.match(html,/98,5 %/);
  const legacy={id:'bat',type:'battery',battery:{parked:{entity:'sensor.parked',soh_entity:'sensor.soh'}}};
  assert.match(renderBattery(fakeCard({...state,'sensor.parked':{state:'1'}}),legacy,{level:'sensor.soc'},()=>''),/battery-soh/);
});

// Window: local day 00:00-10:00 UTC for deterministic history maths.
const DAY={start:Date.parse('2026-12-15T00:00:00Z'),end:Date.parse('2026-12-15T10:00:00Z')};
const at=(hour,minute=0)=>DAY.start+(hour*60+minute)*60000;
const rows=(...entries)=>entries.map(([time,state])=>({s:String(state),lu:time/1000}));

test('driven-today warning follows odometer advance past a small threshold',()=>{
  const options={odometer_entity:'sensor.odo'};
  const driven=parkedTodayFromHistory({'sensor.odo':rows(
    [at(-1),22016],[at(7),22016],[at(7,37),22047],[at(9),22047])},options,DAY);
  assert.equal(driven.drivenDistance,31);
  assert.equal(parkedDrivenWarning(driven),driven);
  const still=parkedTodayFromHistory({'sensor.odo':rows([at(-1),22016],[at(9),22016])},options,DAY);
  assert.equal(still.drivenDistance,0);
  assert.equal(parkedDrivenWarning(still),undefined);
  const creep=parkedTodayFromHistory({'sensor.odo':rows([at(-1),22016],[at(9),22016.4])},options,DAY);
  assert.equal(parkedDrivenWarning(creep),undefined);
  // Miles use the equivalent threshold and keep their unit.
  const miles=parkedTodayFromHistory({'sensor.odo':rows([at(-1),100],[at(9),100.4])},
    options,DAY,{odometer_unit:'mi'});
  assert.equal(miles.drivenUnit,'mi');
  assert.ok(parkedDrivenWarning(miles));
  assert.equal(parkedDrivenWarning(undefined),undefined);
  assert.deepEqual(parkedTodayFromHistory({},options,DAY),{});
});

test('derived parked time from gear, odometer and charging exclusion',()=>{
  // Gear: P until 07:00, D 07:00-08:00, P after => 9 h parked.
  const gear=parkedTodayFromHistory({'sensor.shift':rows(
    [at(-1),'P'],[at(7),'D'],[at(8),'P'])},{shift_entity:'sensor.shift'},DAY);
  assert.equal(gear.derivedHours,9);
  // Odometer only: one 31 km increment reported at 07:37 caps the
  // driving interval at 30 minutes => 9.5 h parked.
  const odo=parkedTodayFromHistory({'sensor.odo':rows(
    [at(-1),22016],[at(7),22016],[at(7,37),22047],[at(9),22047])},
    {odometer_entity:'sensor.odo'},DAY);
  assert.equal(odo.derivedHours,9.5);
  // Charging 02:00-05:00 is not parked time either.
  const charging=parkedTodayFromHistory({
    'sensor.shift':rows([at(-1),'P']),
    'sensor.charging':rows([at(-1),'off'],[at(2),'on'],[at(5),'off'])},
    {shift_entity:'sensor.shift'},DAY,
    {charging_entity:'sensor.charging',charging_value:'on'});
  assert.equal(charging.derivedHours,7);
});

test('derived parked time fills the gap, explicit source wins, 15 min rule holds',()=>{
  const block={id:'bat',battery:{parked:{entity:'sensor.parked',
    odometer_entity:'sensor.odo',shift_entity:'sensor.shift'}}};
  const state={'sensor.parked':{state:'2.625',attributes:{unit_of_measurement:'kWh'}}};
  const today={drivenDistance:31,drivenUnit:'km',derivedHours:9};
  const data=parkedConsumption(block,{},state,NOW,today);
  assert.equal(data.parkedHours,9);
  assert.equal(data.parkedDerived,true);
  assert.ok(Math.abs(data.phantomW-2625/9)<0.01);
  assert.ok(Math.abs(data.per24hKwh-2625/9*24/1000)<0.001);
  assert.equal(data.drivenWarning,today);
  // Explicit parked-since beats the derived estimate.
  const explicit={...block,battery:{parked:{...block.battery.parked,
    parked_since_entity:'sensor.since'}}};
  const withSince={...state,'sensor.since':{state:new Date(NOW-2*3600000).toISOString()}};
  const explicitData=parkedConsumption(explicit,{},withSince,NOW,today);
  assert.equal(explicitData.parkedHours,2);
  assert.equal(explicitData.parkedDerived,false);
  // Below 15 derived minutes there is no phantom estimate.
  const brief=parkedConsumption(block,{},state,NOW,{derivedHours:0.2});
  assert.equal(brief.parkedHours,0.2);
  assert.equal(brief.phantomW,undefined);
  assert.equal(brief.per24hKwh,undefined);
  // No history data: previous behaviour, nothing derived or warned.
  const plain=parkedConsumption(block,{},state,NOW);
  assert.equal(plain.parkedHours,undefined);
  assert.equal(plain.drivenWarning,undefined);
});

test('warning and estimated parked time render inside the box, translated',()=>{
  const block={id:'bat',battery:{parked:{entity:'sensor.parked',
    odometer_entity:'sensor.odo',shift_entity:'sensor.shift'}}};
  const state={'sensor.parked':{state:'2.625',attributes:{unit_of_measurement:'kWh'}}};
  const card=fakeCard(state,{_parkedOpen:new Set(['bat']),
    _parkedToday:new Map([['bat',{today:{drivenDistance:31,drivenUnit:'km',derivedHours:9}}]])});
  const html=renderParkedConsumption(card,block,{});
  assert.match(html,/parked-warning/);
  assert.match(html,/mdi:alert-outline/);
  assert.match(html,/Hoy se han recorrido 31,0 km/);
  assert.match(html,/Tiempo estacionado \(estimado\)/);
  assert.match(html,/Consumo fantasma estimado/);
  const quiet=fakeCard(state,{_parkedOpen:new Set(['bat']),
    _parkedToday:new Map([['bat',{today:{drivenDistance:0,drivenUnit:'km',derivedHours:10}}]])});
  assert.doesNotMatch(renderParkedConsumption(quiet,block,{}),/parked-warning/);
  // Portuguese 'Odómetro (opcional)' is legitimately identical.
  for(const lang of ['en','pt','fr','de','it','nl'])
    for(const key of ['Tiempo estacionado (estimado)','Odómetro (opcional)',
      'Hoy se han recorrido {distance}: parte de esta pérdida puede ser conducción mal atribuida por la integración.'])
      if(!(lang==='pt'&&key.startsWith('Odómetro')))
        assert.notEqual(translate(key,lang),key,`${lang}: ${key}`);
});

test('parked odometer and shift entities survive export and clear when sharing',()=>{
  const config={type:'custom:ve-builder-card',blocks:[{id:'bat',type:'battery',
    battery:{parked:{entity:'sensor.parked',odometer_entity:'sensor.odo',
      shift_entity:'sensor.shift'}}}]};
  const imported=inspectCardImport(exportCard(config),{});
  assert.equal(imported.config.blocks[0].battery.parked.odometer_entity,'sensor.odo');
  assert.equal(imported.config.blocks[0].battery.parked.shift_entity,'sensor.shift');
  const shared=JSON.parse(exportCard(config,{includeEntities:false}));
  assert.equal(shared.card.blocks[0].battery.parked.odometer_entity,'');
  assert.equal(shared.card.blocks[0].battery.parked.shift_entity,'');
});
