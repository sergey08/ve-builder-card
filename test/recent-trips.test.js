import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {tripsEnabled,tripCount,tripDays,buildTrips,renderRecentTrips} from '../src/trips.js';
import {translate,missingTranslations} from '../src/i18n.js';
import {exportCard,inspectCardImport} from '../src/transfer.js';

const T=Date.parse('2026-12-14T18:46:00Z');
const min=60000;
const rows=(...entries)=>entries.map(([offset,state])=>({s:String(state),lu:(T+offset*min)/1000}));
// XPeng-like history: 31 km trip, SOC 44 -> 37, max 130 km/h.
const history={
  'sensor.shift':rows([0,'P'],[1,'D'],[38,'P'],[180,'D'],[185,'P']),
  'sensor.odometer':rows([0,22000],[10,22010],[20,22020],[38,22031],[180,22031],[185,22034]),
  'sensor.soc':rows([0,44],[38,37],[180,37],[185,36]),
  'sensor.speed':rows([1,0],[2,50],[7,90],[12,130],[17,110],[22,80],[27,60],[32,40],[37,0],[181,53],[184,0])
};
const options={enabled:true,odometer_entity:'sensor.odometer',soc_entity:'sensor.soc',
  speed_entity:'sensor.speed',shift_entity:'sensor.shift',usable_battery_kwh:87.5};

test('recent trips are opt-in and old configurations stay untouched',()=>{
  assert.equal(tripsEnabled({type:'statistics'}),false);
  assert.equal(tripsEnabled({statistics:{distance_entity:'sensor.odo'}}),false);
  assert.equal(tripsEnabled({statistics:{trips:{enabled:true}}}),false);
  assert.equal(tripsEnabled({statistics:{trips:{odometer_entity:'sensor.odo'}}}),true);
  assert.equal(tripsEnabled({statistics:{trips:{enabled:false,odometer_entity:'sensor.odo'}}}),false);
  assert.equal(tripCount({statistics:{trips:{}}}),5);
  assert.equal(tripCount({statistics:{trips:{count:99}}}),20);
  assert.equal(tripDays({statistics:{trips:{}}}),10);
  assert.equal(tripDays({statistics:{trips:{days:99}}}),30);
});

test('gear D to P segments rebuild trips with distance, speed and SOC',()=>{
  const trips=buildTrips(history,options,{odometer:'km',speed:'km/h'});
  assert.equal(trips.length,2);
  const [short,long]=trips;
  assert.equal(long.start,T+1*min);
  assert.equal(long.end,T+38*min);
  assert.equal(long.distance,31);
  assert.equal(long.maxSpeed,130);
  assert.ok(long.movingMinutes>=30&&long.movingMinutes<=37,long.movingMinutes);
  assert.equal(long.socStart,44);
  assert.equal(long.socEnd,37);
  // 7 % of 87.5 kWh over 31 km.
  assert.ok(Math.abs(long.consumption-7/100*87.5/31*100)<1e-9);
  assert.equal(short.distance,3);
  assert.equal(short.maxSpeed,53);
  assert.equal(short.socStart,37);
  assert.equal(short.socEnd,36);
});

test('brief stops merge into one trip and empty fragments are dropped',()=>{
  // Real-world shape: one journey split by two short stops in P, the
  // middle leg with no odometer delta, plus an isolated D->P fragment
  // with neither distance nor movement that must not be listed.
  const fragmented={
    'sensor.shift':rows([0,'P'],[1,'D'],[21,'P'],[26,'D'],[31,'P'],[36,'D'],[56,'P'],
      [200,'D'],[202,'P'],[400,'D'],[430,'P']),
    'sensor.odometer':rows([0,100],[21,110],[31,110],[56,125],[200,125],[202,125],[400,125],[430,145]),
    'sensor.soc':rows([0,56],[21,52],[31,52],[56,49],[200,49],[202,49],[400,49],[430,44]),
    'sensor.speed':rows([2,60],[10,108],[20,0],[27,30],[30,0],[37,80],[50,90],[55,0],
      [200,0],[202,0],[401,70],[420,100],[429,0])
  };
  const trips=buildTrips(fragmented,options,{odometer:'km',speed:'km/h'});
  assert.equal(trips.length,2);
  const [later,merged]=trips;
  assert.equal(merged.start,T+1*min);
  assert.equal(merged.end,T+56*min);
  assert.equal(merged.distance,25);
  assert.equal(merged.maxSpeed,108);
  assert.ok(merged.movingMinutes>30,merged.movingMinutes);
  assert.equal(merged.socStart,56);
  assert.equal(merged.socEnd,49);
  assert.ok(Math.abs(merged.consumption-7/100*87.5/25*100)<1e-9);
  assert.equal(later.distance,20);
  // The main figure must not wrap ("19,8 kWh/100" / "km" on two lines).
  const card={lang:'es',_hass:{config:{time_zone:'UTC'}},
    t:value=>translate(value,'es'),
    _recentTrips:new Map([['stats',{trips}]])};
  const html=renderRecentTrips(card,{id:'stats',type:'statistics',statistics:{trips:options}});
  assert.match(html,/\.ve-recent-trips \.ve-recent-amount\{[^}]*white-space:nowrap/);
});

test('odometer increments segment trips when there is no gear sensor',()=>{
  const {shift_entity,...noShift}=options;
  const trips=buildTrips(history,noShift,{odometer:'km',speed:'km/h'});
  assert.equal(trips.length,2);
  assert.equal(trips[1].distance,31);
  assert.equal(trips[1].start,T);
  assert.equal(trips[0].distance,3);
  // Increments closer than 30 minutes stay in the same trip.
  const merged=buildTrips({'sensor.odometer':rows([0,100],[5,102],[34,104],[90,107])},
    {odometer_entity:'sensor.odometer'},{});
  assert.deepEqual(merged.map(trip=>trip.distance),[3,4]);
});

test('missing sources omit figures instead of showing fictitious zeros',()=>{
  const bare=buildTrips({'sensor.odometer':history['sensor.odometer']},
    {odometer_entity:'sensor.odometer'},{});
  assert.equal(bare.length,2);
  for(const trip of bare){
    assert.equal(trip.movingMinutes,undefined);
    assert.equal(trip.maxSpeed,undefined);
    assert.equal(trip.socStart,undefined);
    assert.equal(trip.consumption,undefined);
  }
  // No usable capacity, no SOC drop or no distance: no consumption.
  const {usable_battery_kwh,...noCapacity}=options;
  assert.equal(buildTrips(history,noCapacity,{})[1].consumption,undefined);
  const charged={...history,'sensor.soc':rows([0,37],[38,44])};
  assert.equal(buildTrips(charged,options,{})[1].consumption,undefined);
  const shiftOnly=buildTrips(history,{shift_entity:'sensor.shift'},{});
  assert.equal(shiftOnly[1].distance,undefined);
  assert.equal(shiftOnly[1].consumption,undefined);
});

test('miles and mph units are respected',()=>{
  const trips=buildTrips(history,options,{odometer:'mi',speed:'mph'});
  assert.equal(trips[1].distanceUnit,'mi');
  assert.equal(trips[1].speedUnit,'mph');
  const card={lang:'en',_hass:{config:{time_zone:'UTC'}},
    t:value=>translate(value,'en'),
    _recentTrips:new Map([['stats',{trips}]])};
  const block={id:'stats',type:'statistics',statistics:{trips:options}};
  const html=renderRecentTrips(card,block);
  assert.match(html,/Recent trips/);
  assert.match(html,/31\.0 mi/);
  assert.match(html,/130 mph max/);
  assert.match(html,/kWh\/100 mi/);
  assert.match(html,/44 % → 37 %/);
  assert.match(html,/Consumption estimated from the battery drop\./);
});

test('rendered list honours count and reports empty or loading states',()=>{
  const trips=buildTrips(history,options,{odometer:'km',speed:'km/h'});
  const fake=(entry,count)=>({lang:'es',_hass:{config:{time_zone:'UTC'}},
    t:value=>translate(value,'es'),
    _recentTrips:new Map([['stats',entry]])});
  const block=count=>({id:'stats',type:'statistics',
    statistics:{trips:{...options,count}}});
  assert.equal((renderRecentTrips(fake({trips}),block(1)).match(/<li>/g)??[]).length,1);
  const html=renderRecentTrips(fake({trips}),block(5));
  assert.match(html,/Viajes recientes/);
  // Collapsible like Recent charges, closed by default with the last
  // trip in the summary, same row structure and palette.
  assert.match(html,/<details class="ve-recent-trips" data-recent-trips="stats">/);
  assert.match(html,/Último viaje/);
  assert.match(html,/ve-recent-amount/);
  assert.match(html,/ve-trip-soc/);
  assert.match(html,/--success-color/);
  const open=renderRecentTrips({...fake({trips}),_recentTripsOpen:new Set(['stats'])},block(5));
  assert.match(open,/data-recent-trips="stats" open>/);
  assert.match(renderRecentTrips(fake({trips:[]}),block(5)),/No hay viajes en este periodo\./);
  assert.match(renderRecentTrips(fake({loading:true,trips:[]}),block(5)),/Cargando viajes…/);
  assert.equal(renderRecentTrips(fake({trips}),{id:'stats',statistics:{}}),'');
});

test('trips configuration survives export and clears entities when sharing',()=>{
  const config={blocks:[{id:'stats',type:'statistics',statistics:{trips:options}}]};
  const {config:imported}=inspectCardImport(exportCard(config));
  assert.equal(imported.blocks[0].statistics.trips.odometer_entity,'sensor.odometer');
  assert.equal(imported.blocks[0].statistics.trips.usable_battery_kwh,87.5);
  const shared=JSON.parse(exportCard(config,{includeEntities:false}));
  assert.equal(shared.card.blocks[0].statistics.trips.odometer_entity,'');
  assert.equal(shared.card.blocks[0].statistics.trips.shift_entity,'');
});

test('trip strings are translated in every supported language',()=>{
  for(const code of ['fr','pt','de','it','nl'])assert.deepEqual(missingTranslations(code),[]);
  const keys=['Viajes recientes','en movimiento','Cargando viajes…','Viajes no disponibles.',
    'No hay viajes en este periodo.','Consumo estimado según la caída de batería.','Última carga',
    'Mostrar viajes recientes','Sensor de velocidad (opcional)','Sensor de marcha (opcional)',
    'Viajes a mostrar','Días hacia atrás','Capacidad útil de la batería · kWh (opcional)','Último viaje'];
  // A Portuguese cognate is legitimately identical to Spanish.
  const identical={pt:['Sensor de marcha (opcional)']};
  for(const lang of ['en','pt','fr','de','it','nl'])
    for(const key of keys)if(!identical[lang]?.includes(translate(key,lang)))
      assert.notEqual(translate(key,lang),key,`${lang}: ${key}`);
});

test('recent charges collapses and keeps its open state across updates',()=>{
  execFileSync(process.execPath,['scripts/build.mjs']);
  const registry=new Map();
  class Element{attachShadow(){
    const summary={handlers:{},addEventListener(event,fn){this.handlers[event]=fn;}};
    const details={dataset:{recentCharges:'exp'},open:false,handlers:{},summary,
      querySelector:()=>summary,
      addEventListener(event,fn){this.handlers[event]=fn;}};
    this.shadowRoot={innerHTML:'',details,
      querySelector:()=>null,
      querySelectorAll:selector=>selector.includes('recent-charges')?[details]:[]};
  }}
  vm.runInNewContext(readFileSync('dist/ve-builder-card.js','utf8'),
    {HTMLElement:Element,customElements:{get:k=>registry.get(k),define:(k,v)=>registry.set(k,v)},
     window:{},console:{info(){}},structuredClone});
  const Card=registry.get('ve-builder-card');
  const card=new Card();
  card.setConfig({title:'Test',blocks:[{id:'exp',type:'expenses',prices:[],groups:[],
    recent_charges:{connector_entity:'binary_sensor.connector'}}]});
  const hass=state=>({language:'es',states:{
    'binary_sensor.connector':{state,attributes:{}}}});
  card.hass=hass('off');
  assert.match(card.shadowRoot.innerHTML,/<details class="ve-recent-charges" data-recent-charges="exp">/);
  assert.match(card.shadowRoot.innerHTML,/Cargas recientes/);
  const details=card.shadowRoot.details;
  details.open=true;
  details.handlers.toggle();
  card.hass=hass('on');
  assert.match(card.shadowRoot.innerHTML,/data-recent-charges="exp" open>/);
  // Closing records the intent on summary click, so a sensor update that
  // re-renders before the async toggle event cannot reopen the section.
  details.summary.handlers.click();
  card.hass=hass('off');
  assert.match(card.shadowRoot.innerHTML,/data-recent-charges="exp">/);
  assert.doesNotMatch(card.shadowRoot.innerHTML,/data-recent-charges="exp" open>/);
});

test('recent trips collapses and keeps its open state across updates',()=>{
  execFileSync(process.execPath,['scripts/build.mjs']);
  const registry=new Map();
  class Element{attachShadow(){
    const summary={handlers:{},addEventListener(event,fn){this.handlers[event]=fn;}};
    const details={dataset:{recentTrips:'stats'},open:false,handlers:{},summary,
      querySelector:()=>summary,
      addEventListener(event,fn){this.handlers[event]=fn;}};
    this.shadowRoot={innerHTML:'',details,
      querySelector:()=>null,
      querySelectorAll:selector=>selector.includes('recent-trips')?[details]:[]};
  }}
  vm.runInNewContext(readFileSync('dist/ve-builder-card.js','utf8'),
    {HTMLElement:Element,customElements:{get:k=>registry.get(k),define:(k,v)=>registry.set(k,v)},
     window:{},console:{info(){}},structuredClone});
  const Card=registry.get('ve-builder-card');
  const card=new Card();
  card.setConfig({title:'Test',blocks:[{id:'stats',type:'statistics',
    statistics:{trips:{enabled:true,odometer_entity:'sensor.odometer'}}}]});
  const hass=value=>({language:'es',states:{
    'sensor.odometer':{state:value,attributes:{unit_of_measurement:'km'}}}});
  card.hass=hass('22079');
  assert.match(card.shadowRoot.innerHTML,/<details class="ve-recent-trips" data-recent-trips="stats">/);
  assert.match(card.shadowRoot.innerHTML,/Viajes recientes/);
  const details=card.shadowRoot.details;
  details.open=true;
  details.handlers.toggle();
  card.hass=hass('22080');
  assert.match(card.shadowRoot.innerHTML,/data-recent-trips="stats" open>/);
  details.summary.handlers.click();
  card.hass=hass('22081');
  assert.match(card.shadowRoot.innerHTML,/data-recent-trips="stats">/);
  assert.doesNotMatch(card.shadowRoot.innerHTML,/data-recent-trips="stats" open>/);
});
