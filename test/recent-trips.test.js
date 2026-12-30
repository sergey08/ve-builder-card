import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {tripsEnabled,tripCount,tripDays,tripSummaryDays,tripsSummary,buildTrips,renderRecentTrips,tripRouteSource,tripRouteKey,routePointsFromHistory,routePointsFromCoordinateHistory,decimateRoutePoints,routeMapLayout,tripDayPickerEnabled,tripDayWindow,validTripDay,tripsForDay,tripsDaySummary,tripDayCacheKey,tripLocalDate,clampRouteMapView,zoomRouteMapView,panRouteMapView,ROUTE_MAP_MODAL_WIDTH,ROUTE_MAP_MODAL_HEIGHT} from '../src/trips.js';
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

test('sparse polling does not pull odometer trip starts hours early (issue #23)',()=>{
  // Skoda-like history from issue #23, anonymised to minute offsets:
  // the car polls every ~10 minutes while driving and stays silent
  // parked, so the reading before the first increment is the window
  // seed two hours earlier, and the last poll before a 42-minute
  // park precedes the return departure. Real trips: 0-53 and
  // 95-175 minutes. The old code showed starts at -120 and 55.
  const sparse={
    'sensor.odometer':rows([-120,1000],[-110,1000],[10,1001],[20,1007],
      [30,1018],[40,1031],[50,1043],[55,1045],[100,1052],[110,1065],
      [115,1066],[130,1070],[140,1081],[145,1082],[165,1083]),
    'sensor.soc':rows([-120,80],[0,81],[10,80],[30,75],[50,70],
      [105,65],[115,64],[145,61],[165,60]),
    'sensor.speed':rows([52,0],[54,4],[56,0],[58,0],[95,72],[97,83],
      [110,68],[115,0],[128,68],[132,86],[164,40],[175,11],[179,14])
  };
  const {shift_entity,...noShift}=options;
  const trips=buildTrips(sparse,noShift,{odometer:'km',speed:'km/h'});
  assert.equal(trips.length,2);
  const [back,out]=trips;
  // Wake-up reading after the silence, not the window seed.
  assert.equal(out.start,T);
  assert.equal(out.distance,45);
  // First moving speed reading after the park, not the last poll
  // before it; end extends to the last moving reading.
  assert.equal(back.start,T+95*min);
  assert.equal(back.end,T+179*min);
  assert.equal(back.distance,38);
  // Without a speed sensor the return starts at its first
  // increment instead of before the park.
  const {speed_entity,...noSpeed}=noShift;
  const bare=buildTrips(sparse,noSpeed,{odometer:'km'});
  assert.equal(bare[1].start,T);
  assert.equal(bare[0].start,T+100*min);
  assert.equal(bare[0].end,T+165*min);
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
  const config={blocks:[{id:'stats',type:'statistics',statistics:{trips:{...options,show_summary:false,summary_days:30,show_day_picker:false,location_entity:'device_tracker.car',latitude_entity:'sensor.latitude_car',longitude_entity:'sensor.longitude_car'}}}]};
  const {config:imported}=inspectCardImport(exportCard(config));
  assert.equal(imported.blocks[0].statistics.trips.odometer_entity,'sensor.odometer');
  assert.equal(imported.blocks[0].statistics.trips.usable_battery_kwh,87.5);
  assert.equal(imported.blocks[0].statistics.trips.show_summary,false);
  assert.equal(imported.blocks[0].statistics.trips.summary_days,30);
  assert.equal(imported.blocks[0].statistics.trips.show_day_picker,false);
  assert.equal(imported.blocks[0].statistics.trips.location_entity,'device_tracker.car');
  assert.equal(imported.blocks[0].statistics.trips.latitude_entity,'sensor.latitude_car');
  assert.equal(imported.blocks[0].statistics.trips.longitude_entity,'sensor.longitude_car');
  const shared=JSON.parse(exportCard(config,{includeEntities:false}));
  assert.equal(shared.card.blocks[0].statistics.trips.odometer_entity,'');
  assert.equal(shared.card.blocks[0].statistics.trips.shift_entity,'');
  assert.equal(shared.card.blocks[0].statistics.trips.location_entity,'');
  assert.equal(shared.card.blocks[0].statistics.trips.latitude_entity,'');
  assert.equal(shared.card.blocks[0].statistics.trips.longitude_entity,'');
});

test('trip strings are translated in every supported language',()=>{
  for(const code of ['fr','pt','de','it','nl'])assert.deepEqual(missingTranslations(code),[]);
  const keys=['Viajes recientes','en movimiento','Cargando viajes…','Viajes no disponibles.',
    'No hay viajes en este periodo.','Consumo estimado según la caída de batería.','Última carga',
    'Mostrar viajes recientes','Sensor de velocidad (opcional)','Sensor de marcha (opcional)',
    'Viajes a mostrar','Días hacia atrás','Capacidad útil de la batería · kWh (opcional)','Último viaje',
    'Resumen · últimos {days} días','Resumen · último día','Distancia total','Número de viajes',
    'Consumo medio','Viaje más largo','Mostrar resumen de viajes','Días del resumen de viajes',
    'Ver ruta','Ocultar ruta','Cargando ruta…','Ruta no disponible.',
    'Sin datos de ubicación para este viaje.','Mapa de la ruta del viaje',
    'Inicio de la ruta','Fin de la ruta','Entidad de ubicación para rutas (opcional)',
    'Sensor de latitud para rutas (opcional)','Sensor de longitud para rutas (opcional)','Buscar un día','Últimos días',
    'No hay viajes en este día.','Resumen del día','Mostrar selector de día',
    'Ampliar mapa de la ruta','Cerrar','Acercar','Alejar',
    'Arrastra para desplazar · rueda o pellizco para acercar'];
  // A Portuguese cognate is legitimately identical to Spanish.
  const identical={pt:['Sensor de marcha (opcional)'],it:['Consumo medio']};
  for(const lang of ['en','pt','fr','de','it','nl'])
    for(const key of keys)if(!identical[lang]?.includes(translate(key,lang)))
      assert.notEqual(translate(key,lang),key,`${lang}: ${key}`);
});


test('trip summary weights consumption by distance over the last 7 days',()=>{
  const now=T+30*24*60*min;
  const day=24*60*min;
  const trip=(start,distance,consumption)=>({start,distance,consumption,distanceUnit:'km'});
  const trips=[
    trip(now-1*day,100,10),
    trip(now-2*day,50,20),
    trip(now-3*day,50,undefined),
    trip(now-8*day,500,5),
    trip(now+day,500,5)
  ];
  const summary=tripsSummary(trips,7,now);
  assert.equal(summary.days,7);
  assert.equal(summary.count,3);
  assert.equal(summary.distance,200);
  // Weighted by the distance with a valid figure: (10*100+20*50)/150,
  // not the plain mean and not diluted by the trip without consumption.
  assert.ok(Math.abs(summary.consumption-2000/150)<1e-9);
  assert.equal(summary.longest.distance,100);
  assert.equal(summary.longest.start,now-1*day);
  // A shorter configured history shortens the period.
  const shorter=tripsSummary(trips,2,now);
  assert.equal(shorter.days,2);
  assert.equal(shorter.count,2);
  assert.equal(shorter.distance,150);
  assert.equal(tripSummaryDays({statistics:{trips:{days:3}}}),3);
  assert.equal(tripSummaryDays({statistics:{trips:{days:30}}}),7);
  assert.equal(tripSummaryDays({statistics:{trips:{}}}),7);
  // Configurable period, clamped to the loaded history and to 1-30.
  assert.equal(tripSummaryDays({statistics:{trips:{days:30,summary_days:30}}}),30);
  assert.equal(tripSummaryDays({statistics:{trips:{days:10,summary_days:30}}}),10);
  assert.equal(tripSummaryDays({statistics:{trips:{days:30,summary_days:1}}}),1);
  assert.equal(tripSummaryDays({statistics:{trips:{days:30,summary_days:99}}}),30);
  assert.equal(tripSummaryDays({statistics:{trips:{days:30,summary_days:'x'}}}),7);
  const month=tripsSummary(trips,30,now);
  assert.equal(month.days,30);
  assert.equal(month.count,4);
  assert.equal(month.distance,700);
});

test('trip summary omits figures without a source and keeps miles',()=>{
  const now=T+30*24*60*min;
  assert.equal(tripsSummary([],7,now),null);
  assert.equal(tripsSummary([{start:now-8*24*60*min,distance:10}],7,now),null);
  const noConsumption=tripsSummary([
    {start:now-60*min,distance:12.5,distanceUnit:'mi'},
    {start:now-120*min,distance:7.5,distanceUnit:'mi'}
  ],7,now);
  assert.equal(noConsumption.distance,20);
  assert.equal(noConsumption.distanceUnit,'mi');
  assert.equal(noConsumption.consumption,undefined);
  assert.equal(noConsumption.longest.distance,12.5);
  // Gear-only trips: count only, no fictitious distance or consumption.
  const gearOnly=tripsSummary([{start:now-60*min}],7,now);
  assert.equal(gearOnly.count,1);
  assert.equal(gearOnly.distance,undefined);
  assert.equal(gearOnly.consumption,undefined);
  assert.equal(gearOnly.longest,undefined);
});

test('rendered summary covers the whole period, not just visible trips',()=>{
  const now=Date.now();
  const day=86400000;
  const trip=(ageDays,distance,consumption)=>({start:now-ageDays*day,end:now-ageDays*day+3600000,
    distance,distanceUnit:'km',consumption,socStart:50,socEnd:45});
  const trips=[trip(0,10,20),trip(1,100,10),trip(2,50,20),trip(9,500,5)];
  const card={lang:'es',_hass:{config:{time_zone:'UTC'}},
    t:value=>translate(value,'es'),
    _recentTrips:new Map([['stats',{trips}]])};
  const block=patch=>({id:'stats',type:'statistics',
    statistics:{trips:{...options,count:1,...patch}}});
  const html=renderRecentTrips(card,block({}));
  // Only one trip row is visible, but the summary totals all three
  // trips inside 7 days and excludes the 9-day-old one.
  assert.equal((html.match(/<li>/g)??[]).length,1);
  assert.match(html,/Resumen · últimos 7 días/);
  assert.match(html,/Distancia total/);
  assert.match(html,/160,0 km/);
  assert.match(html,/Número de viajes/);
  assert.match(html,/Consumo medio/);
  assert.match(html,/13,8 kWh\/100 km/);
  assert.match(html,/Viaje más largo/);
  assert.match(html,/100,0 km/);
  assert.match(html,/\.ve-trip-summary dd\{[^}]*white-space:nowrap/);
  // Opt-out hides it; a shorter history labels the real period.
  assert.doesNotMatch(renderRecentTrips(card,block({show_summary:false})),/class="ve-trip-summary"/);
  const shorter=renderRecentTrips(card,block({days:2}));
  assert.match(shorter,/Resumen · últimos 2 días/);
  assert.match(shorter,/110,0 km/);
  // A 30-day summary includes the 9-day-old trip when history covers
  // it, and the label is trimmed to the loaded days otherwise.
  const month=renderRecentTrips(card,block({days:30,summary_days:30}));
  assert.match(month,/Resumen · últimos 30 días/);
  assert.match(month,/660,0 km/);
  const trimmed=renderRecentTrips(card,block({days:10,summary_days:30}));
  assert.match(trimmed,/Resumen · últimos 10 días/);
  const oneDay=renderRecentTrips(card,block({days:30,summary_days:1}));
  assert.match(oneDay,/Resumen · último día/);
  // No trips in the period: no summary, just the empty message.
  const empty=renderRecentTrips({...card,_recentTrips:new Map([['stats',{trips:[trip(9,500,5)]}]])},
    block({}));
  assert.doesNotMatch(empty,/class="ve-trip-summary"/);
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

// Synthetic coordinates only: no real location ever enters the tests.
const routeRows=(...entries)=>entries.map(([offset,lat,lon])=>({
  s:'not_home',lu:(T+offset*min)/1000,
  ...(lat===undefined?{}:{a:{latitude:lat,longitude:lon}})
}));

test('route points parse compressed attribute history with carry-forward',()=>{
  // minimal_response shape: attributes only appear when they change,
  // so a row without `a` keeps the last known position.
  const points=routePointsFromHistory(routeRows(
    [-30,40.000,-3.000],[-5,40.001,-3.001],[2,40.010,-3.010],[4],
    [10,40.020,-3.005],[10,40.020,-3.005],[20,40.030,-3.000],
    [45,40.031,-3.000],[90,41.000,-4.000]
  ),{start:T,end:T+38*min});
  // Nearest point before the start and after the end are kept, the
  // far-away ones are not, and duplicates collapse.
  assert.deepEqual(points.map(point=>[point.lat,point.lon]),[
    [40.001,-3.001],[40.010,-3.010],[40.020,-3.005],[40.030,-3.000],[40.031,-3.000]
  ]);
  // Full (non-minimal) rows work too.
  const full=routePointsFromHistory([
    {state:'home',attributes:{latitude:40,longitude:-3},last_updated:new Date(T).toISOString()},
    {state:'not_home',attributes:{latitude:40.01,longitude:-3.01},last_updated:new Date(T+10*min).toISOString()}
  ],{start:T,end:T+38*min});
  assert.equal(full.length,2);
  // A lone GPS jump far from both neighbours is dropped.
  const glitch=routePointsFromHistory(routeRows(
    [0,40.000,-3.000],[5,41.500,-4.500],[10,40.010,-3.010]
  ),{start:T,end:T+38*min});
  assert.equal(glitch.length,2);
  // No usable positions: empty, never fictitious points.
  assert.deepEqual(routePointsFromHistory(routeRows([0],[5]),{start:T,end:T+38*min}),[]);
  assert.deepEqual(routePointsFromHistory(undefined,{start:T,end:T+38*min}),[]);
  assert.equal(routePointsFromHistory(routeRows([0,40,-3],[5,40,-3]),
    {start:T,end:T+38*min}).length,1);
});

test('route points pair latitude and longitude sensor histories by time',()=>{
  const latitude=rows([-5,40.000],[0,40.010],[10,40.020],[20,40.030],[40,40.031]);
  // Longitude reports at different times than latitude.
  const longitude=rows([-4,-3.000],[3,-3.010],[13,-3.005],[23,-3.000],[41,-3.000]);
  const points=routePointsFromCoordinateHistory(latitude,longitude,
    {start:T,end:T+38*min});
  // Each timestamp uses the other sensor's last known value; the
  // nearest point before the start and after the end are kept.
  assert.deepEqual(points.map(point=>[point.lat,point.lon]),[
    [40.000,-3.000],[40.010,-3.000],[40.010,-3.010],[40.020,-3.010],
    [40.020,-3.005],[40.030,-3.005],[40.030,-3.000],[40.031,-3.000]
  ]);
  // Full (non-minimal) rows and unavailable states are handled.
  const full=routePointsFromCoordinateHistory(
    [{state:'40.0',last_updated:new Date(T).toISOString()},
     {state:'unavailable',last_updated:new Date(T+5*min).toISOString()},
     {state:'40.01',last_updated:new Date(T+10*min).toISOString()}],
    [{state:'-3.0',last_updated:new Date(T).toISOString()},
     {state:'-3.01',last_updated:new Date(T+10*min).toISOString()}],
    {start:T,end:T+38*min});
  assert.deepEqual(full.map(point=>[point.lat,point.lon]),
    [[40,-3],[40.01,-3.01]]);
  // Out-of-range readings never become points.
  assert.deepEqual(routePointsFromCoordinateHistory(
    rows([0,140],[10,150]),rows([0,-3],[10,-3.01]),
    {start:T,end:T+38*min}),[]);
  // A lone coordinate sensor yields no route.
  assert.deepEqual(routePointsFromCoordinateHistory(latitude,undefined,
    {start:T,end:T+38*min}),[]);
  assert.deepEqual(routePointsFromCoordinateHistory(undefined,longitude,
    {start:T,end:T+38*min}),[]);
  assert.deepEqual(routePointsFromCoordinateHistory([],[],
    {start:T,end:T+38*min}),[]);
});

test('latitude/longitude sensors take priority over the tracker',()=>{
  const both={latitude_entity:'sensor.lat',longitude_entity:'sensor.lon',
    location_entity:'device_tracker.car'};
  assert.deepEqual(tripRouteSource(both),
    {kind:'coordinates',latitude:'sensor.lat',longitude:'sensor.lon'});
  assert.deepEqual(tripRouteSource({location_entity:'device_tracker.car'}),
    {kind:'tracker',location:'device_tracker.car'});
  // Half a coordinate pair is not a route source on its own, and
  // does not block the tracker fallback.
  assert.equal(tripRouteSource({latitude_entity:'sensor.lat'}),null);
  assert.equal(tripRouteSource({longitude_entity:'sensor.lon'}),null);
  assert.deepEqual(tripRouteSource({latitude_entity:'sensor.lat',
    location_entity:'device_tracker.car'}),
    {kind:'tracker',location:'device_tracker.car'});
  assert.equal(tripRouteSource({}),null);
  assert.equal(tripRouteSource(),null);
  // Cache keys differ per source, so switching sources refetches.
  const trip={start:T,end:T+38*min};
  assert.notEqual(tripRouteKey('stats',tripRouteSource(both),trip),
    tripRouteKey('stats',tripRouteSource({location_entity:'device_tracker.car'}),trip));
  // The button renders with coordinate sensors alone (no tracker).
  const trips=buildTrips(history,options,{odometer:'km',speed:'km/h'});
  const block={id:'stats',type:'statistics',statistics:{trips:
    {...options,latitude_entity:'sensor.lat',longitude_entity:'sensor.lon'}}};
  const card={lang:'es',_hass:{config:{time_zone:'UTC'}},
    t:value=>translate(value,'es'),
    _recentTrips:new Map([['stats',{trips}]])};
  assert.match(renderRecentTrips(card,block),/Ver ruta/);
  const latOnly={id:'stats',type:'statistics',statistics:{trips:
    {...options,latitude_entity:'sensor.lat'}}};
  assert.doesNotMatch(renderRecentTrips(card,latOnly),/Ver ruta/);
});

test('route decimation keeps the shape and the endpoints',()=>{
  const many=Array.from({length:5000},(_,index)=>({
    lat:40+index*0.0001+Math.sin(index/50)*0.01,
    lon:-3+index*0.0001,
    time:T+index*1000
  }));
  const decimated=decimateRoutePoints(many,500);
  assert.ok(decimated.length<=500,decimated.length);
  assert.ok(decimated.length>10,decimated.length);
  assert.equal(decimated[0],many[0]);
  assert.equal(decimated.at(-1),many.at(-1));
  // The sine peaks survive simplification.
  const peak=Math.max(...many.map(point=>point.lat-(40+(point.lon+3))));
  const keptPeak=Math.max(...decimated.map(point=>point.lat-(40+(point.lon+3))));
  assert.ok(keptPeak>peak*0.8,`${keptPeak} vs ${peak}`);
  assert.deepEqual(decimateRoutePoints(many.slice(0,3),500),many.slice(0,3));
});

test('route map layout fits the route over OpenTopoMap tiles',()=>{
  const points=[
    {lat:40.40,lon:-3.70,time:T},{lat:40.45,lon:-3.65,time:T+min},
    {lat:40.50,lon:-3.60,time:T+2*min}
  ];
  const layout=routeMapLayout(points);
  assert.ok(layout.zoom>=10&&layout.zoom<=16,layout.zoom);
  assert.ok(layout.tiles.length>=1&&layout.tiles.length<=30);
  for(const tile of layout.tiles)
    assert.match(tile.url,new RegExp(`^https://[abc]\\.tile\\.opentopomap\\.org/${layout.zoom}/\\d+/\\d+\\.png$`));
  // A street-level route never asks past the provider's zoom 17.
  const close=routeMapLayout([{lat:40.4000,lon:-3.7000},{lat:40.4005,lon:-3.6995}]);
  assert.ok(close.zoom<=17,close.zoom);
  for(const point of layout.points){
    assert.ok(point.x>=20&&point.x<=620,point.x);
    assert.ok(point.y>=20&&point.y<=340,point.y);
  }
  assert.deepEqual(layout.start,layout.points[0]);
  assert.deepEqual(layout.end,layout.points.at(-1));
  // A country-scale route zooms out instead of flooding tiles.
  const long=routeMapLayout([{lat:36,lon:-6},{lat:43.5,lon:3}]);
  assert.ok(long.zoom<layout.zoom);
  assert.ok(long.tiles.length<=30);
  // Fewer than two points: no map.
  assert.equal(routeMapLayout([{lat:40,lon:-3}]),null);
  assert.equal(routeMapLayout([]),null);
});

test('route button and map render only with a location entity',()=>{
  const trips=buildTrips(history,options,{odometer:'km',speed:'km/h'});
  const trip=trips[0];
  const withLocation={...options,location_entity:'device_tracker.car'};
  const block=tripsOptions=>({id:'stats',type:'statistics',statistics:{trips:tripsOptions}});
  const card=extra=>({lang:'es',_hass:{config:{time_zone:'UTC'}},
    t:value=>translate(value,'es'),
    _recentTrips:new Map([['stats',{trips}]]),...extra});
  // Without location_entity the list is exactly as before.
  const plain=renderRecentTrips(card({}),block(options));
  assert.doesNotMatch(plain,/Ver ruta|data-trip-route|tile\.opentopomap/);
  const closed=renderRecentTrips(card({}),block(withLocation));
  assert.match(closed,/data-trip-route="stats"/);
  assert.match(closed,/Ver ruta/);
  assert.doesNotMatch(closed,/tile\.opentopomap/);
  // Open with cached points: tiles, route, markers and attribution.
  const points=routePointsFromHistory(routeRows(
    [180,40.40,-3.70],[182,40.45,-3.65],[185,40.50,-3.60]
  ),{start:trip.start,end:trip.end});
  const open=renderRecentTrips(card({
    _tripRouteOpen:new Map([['stats',trip.start]]),
    _tripRoutes:new Map([[tripRouteKey('stats','device_tracker.car',trip),{points}]])
  }),block(withLocation));
  assert.match(open,/Ocultar ruta/);
  assert.match(open,/aria-expanded="true"/);
  assert.match(open,/<svg viewBox="0 0 640 360"/);
  assert.match(open,/[abc]\.tile\.opentopomap\.org\/\d+\/\d+\/\d+\.png/);
  assert.doesNotMatch(open,/tile\.openstreetmap\.org/);
  // Tiles carry the class the card uses to drop failed tiles.
  assert.match(open,/class="ve-trip-route-tile"/);
  assert.match(open,/ve-trip-route-line/);
  assert.match(open,/ve-trip-route-start/);
  assert.match(open,/ve-trip-route-end/);
  assert.match(open,/© OpenStreetMap contributors/);
  assert.match(open,/© OpenTopoMap/);
  assert.match(open,/CC-BY-SA/);
  // Loading, error and no-data states stay discreet.
  const state=entry=>renderRecentTrips(card({
    _tripRouteOpen:new Map([['stats',trip.start]]),
    _tripRoutes:new Map([[tripRouteKey('stats','device_tracker.car',trip),entry]])
  }),block(withLocation));
  assert.match(state({loading:true}),/Cargando ruta…/);
  assert.match(state({error:true}),/Ruta no disponible\./);
  assert.match(state({points:[{lat:40,lon:-3,time:T}]}),
    /Sin datos de ubicación para este viaje\./);
});

test('route map modal view zooms and pans within bounds',()=>{
  const points=[
    {lat:40.40,lon:-3.70,time:T},{lat:40.45,lon:-3.65,time:T+min},
    {lat:40.50,lon:-3.60,time:T+2*min}
  ];
  const fitted=routeMapLayout(points,
    {width:ROUTE_MAP_MODAL_WIDTH,height:ROUTE_MAP_MODAL_HEIGHT});
  const view={zoom:fitted.zoom,center:fitted.center};
  // Zoom in/out by whole levels, clamped to the provider range.
  const zoomed=zoomRouteMapView(view,1);
  assert.equal(zoomed.zoom,view.zoom+1);
  assert.equal(zoomRouteMapView(zoomed,-1).zoom,view.zoom);
  assert.equal(zoomRouteMapView({zoom:17,center:{x:.5,y:.5}},1).zoom,17);
  assert.equal(zoomRouteMapView({zoom:2,center:{x:.5,y:.5}},-1).zoom,2);
  assert.equal(clampRouteMapView({zoom:99,center:{x:.5,y:.5}}).zoom,17);
  assert.equal(clampRouteMapView({zoom:0,center:{x:.5,y:.5}}).zoom,2);
  // Zooming around an anchor keeps the anchored place in place:
  // the route start stays at the same viewport pixel.
  const anchor={x:fitted.start.x,y:fitted.start.y};
  const anchored=zoomRouteMapView(view,2,
    ROUTE_MAP_MODAL_WIDTH,ROUTE_MAP_MODAL_HEIGHT,anchor);
  const relayout=routeMapLayout(points,{width:ROUTE_MAP_MODAL_WIDTH,
    height:ROUTE_MAP_MODAL_HEIGHT,zoom:anchored.zoom,center:anchored.center});
  assert.ok(Math.abs(relayout.start.x-anchor.x)<1,relayout.start.x);
  assert.ok(Math.abs(relayout.start.y-anchor.y)<1,relayout.start.y);
  // Tiles follow the zoom level and stay capped.
  for(const tile of relayout.tiles)
    assert.match(tile.url,new RegExp(
      `^https://[abc]\\.tile\\.opentopomap\\.org/${anchored.zoom}/\\d+/\\d+\\.png$`));
  assert.ok(relayout.tiles.length<=30);
  // Panning follows the drag and stops at the world edges.
  const panned=panRouteMapView(view,120,-60);
  assert.ok(panned.center.x<view.center.x);
  assert.ok(panned.center.y>view.center.y);
  const world=256*2**view.zoom;
  assert.ok(Math.abs((view.center.x-panned.center.x)-120/world)<1e-12);
  const edge=panRouteMapView({zoom:10,center:{x:.5,y:.5}},1e9,1e9);
  const marginX=ROUTE_MAP_MODAL_WIDTH/2/(256*2**10);
  const marginY=ROUTE_MAP_MODAL_HEIGHT/2/(256*2**10);
  assert.ok(Math.abs(edge.center.x-marginX)<1e-12,edge.center.x);
  assert.ok(Math.abs(edge.center.y-marginY)<1e-12,edge.center.y);
  const otherEdge=panRouteMapView({zoom:10,center:{x:.5,y:.5}},-1e9,-1e9);
  assert.ok(Math.abs(otherEdge.center.x-(1-marginX))<1e-12);
  assert.ok(Math.abs(otherEdge.center.y-(1-marginY))<1e-12);
});

test('route map opens enlarged in a modal and closes back',()=>{
  const trips=buildTrips(history,options,{odometer:'km',speed:'km/h'});
  const trip=trips[0];
  const block={id:'stats',type:'statistics',statistics:{trips:
    {...options,location_entity:'device_tracker.car'}}};
  const points=routePointsFromHistory(routeRows(
    [180,40.40,-3.70],[182,40.45,-3.65],[185,40.50,-3.60]
  ),{start:trip.start,end:trip.end});
  const card=extra=>({lang:'es',_hass:{config:{time_zone:'UTC'}},
    t:value=>translate(value,'es'),
    _recentTrips:new Map([['stats',{trips}]]),
    _tripRouteOpen:new Map([['stats',trip.start]]),
    _tripRoutes:new Map([[tripRouteKey('stats','device_tracker.car',trip),{points}]]),
    ...extra});
  // The inline map is a button that opens the enlarged view.
  const inline=renderRecentTrips(card({}),block);
  assert.match(inline,/data-trip-route-map="stats"/);
  assert.match(inline,/aria-label="Ampliar mapa de la ruta"/);
  assert.doesNotMatch(inline,/data-trip-route-modal/);
  // Open modal: dialog, title with distance, close and zoom
  // controls, big map, legend and attribution; the inline route
  // and its open state are still there underneath.
  const fitted=routeMapLayout(points,
    {width:ROUTE_MAP_MODAL_WIDTH,height:ROUTE_MAP_MODAL_HEIGHT});
  const modal={blockId:'stats',start:trip.start,end:trip.end,
    distance:trip.distance,distanceUnit:trip.distanceUnit,points,
    view:{zoom:fitted.zoom,center:fitted.center}};
  const open=renderRecentTrips(card({_tripRouteModal:modal}),block);
  assert.match(open,/data-trip-route-modal="stats"/);
  assert.match(open,/role="dialog" aria-modal="true"/);
  assert.match(open,/data-trip-route-close/);
  assert.match(open,/aria-label="Cerrar"/);
  assert.match(open,/data-trip-route-zoom="1"/);
  assert.match(open,/data-trip-route-zoom="-1"/);
  assert.match(open,/aria-label="Acercar"/);
  assert.match(open,/aria-label="Alejar"/);
  // Standard Home Assistant icons, not text glyphs.
  assert.match(open,/<ha-icon icon="mdi:close"/);
  assert.match(open,/<ha-icon icon="mdi:plus"/);
  assert.match(open,/<ha-icon icon="mdi:minus"/);
  assert.doesNotMatch(open,/>×<\/>/);
  assert.match(open,/ve-trip-route-icon-button/);
  assert.match(inline,/<ha-icon icon="mdi:map-marker-path"/);
  assert.match(open,new RegExp(
    `<svg viewBox="0 0 ${ROUTE_MAP_MODAL_WIDTH} ${ROUTE_MAP_MODAL_HEIGHT}"`));
  assert.match(open,/Inicio de la ruta/);
  assert.match(open,/© OpenTopoMap/);
  assert.match(open,/Ocultar ruta/);
  // Zoom buttons disable at the provider limits.
  const maxed=renderRecentTrips(card({_tripRouteModal:
    {...modal,view:{zoom:17,center:{x:.5,y:.5}}}}),block);
  assert.match(maxed,/data-trip-route-zoom="1"[^>]* disabled/);
  assert.doesNotMatch(maxed,/data-trip-route-zoom="-1"[^>]* disabled/);
  const mined=renderRecentTrips(card({_tripRouteModal:
    {...modal,view:{zoom:2,center:{x:.5,y:.5}}}}),block);
  assert.match(mined,/data-trip-route-zoom="-1"[^>]* disabled/);
  // A modal for another block does not render here, and closing
  // (no modal state) returns to the inline map alone.
  assert.doesNotMatch(renderRecentTrips(card({_tripRouteModal:
    {...modal,blockId:'other'}}),block),/data-trip-route-modal/);
  assert.doesNotMatch(inline,/role="dialog"/);
});

test('a calendar day is bounded in the Home Assistant time zone',()=>{
  const madrid=tripDayWindow('2026-12-14','Europe/Madrid');
  assert.equal(new Date(madrid.start).toISOString(),'2026-12-13T23:00:00.000Z');
  assert.equal(new Date(madrid.end).toISOString(),'2026-12-14T23:00:00.000Z');
  // DST spring-forward day has 23 hours, fall-back day 25.
  const spring=tripDayWindow('2026-03-29','Europe/Madrid');
  assert.equal(spring.end-spring.start,23*3600000);
  const autumn=tripDayWindow('2026-10-25','Europe/Madrid');
  assert.equal(autumn.end-autumn.start,25*3600000);
  // A trip belongs to the day it started, in that zone: 23:30 UTC is
  // already the next day in Madrid.
  const late={start:Date.parse('2026-12-14T23:30:00Z'),distance:5,distanceUnit:'km'};
  const early={start:Date.parse('2026-12-14T10:00:00Z'),distance:9,distanceUnit:'km'};
  assert.deepEqual(tripsForDay([late,early],madrid),[early]);
  assert.deepEqual(tripsForDay([late,early],
    tripDayWindow('2026-12-15','Europe/Madrid')),[late]);
  // Invalid and future dates are rejected.
  const now=Date.parse('2026-12-16T12:00:00Z');
  assert.equal(validTripDay('2026-12-17','Europe/Madrid',now),null);
  assert.equal(validTripDay('2026-02-30','Europe/Madrid',now),null);
  assert.equal(validTripDay('14/12/2026','Europe/Madrid',now),null);
  assert.equal(validTripDay('','Europe/Madrid',now),null);
  assert.equal(validTripDay('2026-12-16','Europe/Madrid',now).date,'2026-12-16');
  assert.equal(tripLocalDate(now,'Europe/Madrid'),'2026-12-16');
  // Day summary reuses the weighted calculation.
  const summary=tripsDaySummary([
    {start:madrid.start+3600000,distance:100,consumption:10,distanceUnit:'km'},
    {start:madrid.start+7200000,distance:50,consumption:20,distanceUnit:'km'},
    {start:madrid.start+10800000,distance:50,distanceUnit:'km'}
  ]);
  assert.equal(summary.count,3);
  assert.equal(summary.distance,200);
  assert.ok(Math.abs(summary.consumption-2000/150)<1e-9);
  assert.equal(summary.longest.distance,100);
  assert.equal(tripsDaySummary([]),null);
  assert.equal(tripDayPickerEnabled({statistics:{trips:{}}}),true);
  assert.equal(tripDayPickerEnabled({statistics:{trips:{show_day_picker:false}}}),false);
});

test('day picker renders the chosen day, its summary and route',()=>{
  const window=tripDayWindow('2026-12-14','Europe/Madrid');
  const dayTrip={start:window.start+10*3600000,end:window.start+10*3600000+37*min,
    distance:31,distanceUnit:'km',movingMinutes:37,maxSpeed:132,speedUnit:'km/h',
    socStart:44,socEnd:37,consumption:19.8};
  const recentTrip={...dayTrip,start:Date.now()-3600000,distance:3};
  const block=patch=>({id:'stats',type:'statistics',statistics:{trips:
    {...options,location_entity:'device_tracker.car',...patch}}});
  const card=extra=>({lang:'es',_hass:{config:{time_zone:'Europe/Madrid'}},
    t:value=>translate(value,'es'),
    _recentTrips:new Map([['stats',{trips:[recentTrip]}]]),...extra});
  // Default: picker present, capped at today in the HA zone, no clear
  // button until a day is chosen. Opt-out removes it entirely.
  const plain=renderRecentTrips(card({}),block({}));
  assert.match(plain,/Buscar un día/);
  assert.match(plain,new RegExp(`data-trip-day="stats" max="${tripLocalDate(Date.now(),'Europe/Madrid')}"`));
  assert.doesNotMatch(plain,/data-trip-day-clear/);
  assert.doesNotMatch(renderRecentTrips(card({}),block({show_day_picker:false})),
    /data-trip-day/);
  // Chosen day: only that day's trips, its summary, clear button and
  // the route map still working from the cached points.
  const points=[{lat:40.40,lon:-3.70,time:dayTrip.start},
    {lat:40.45,lon:-3.65,time:dayTrip.start+10*min},
    {lat:40.50,lon:-3.60,time:dayTrip.end}];
  const chosen=renderRecentTrips(card({
    _tripDaySelected:new Map([['stats','2026-12-14']]),
    _tripDays:new Map([[tripDayCacheKey(block({}),'2026-12-14','Europe/Madrid'),
      {trips:[dayTrip]}]]),
    _tripRouteOpen:new Map([['stats',dayTrip.start]]),
    _tripRoutes:new Map([[tripRouteKey('stats','device_tracker.car',dayTrip),{points}]])
  }),block({}));
  assert.match(chosen,/Resumen del día/);
  assert.match(chosen,/31,0 km/);
  assert.match(chosen,/19,8 kWh\/100 km/);
  assert.match(chosen,/data-trip-day-clear="stats"/);
  assert.match(chosen,/Últimos días/);
  assert.match(chosen,/value="2026-12-14"/);
  assert.match(chosen,/tile\.opentopomap\.org/);
  assert.equal((chosen.match(/<li>/g)??[]).length,1);
  // Empty day and loading day stay discreet; a future selection falls
  // back to the recent list instead of looking anything up.
  const empty=renderRecentTrips(card({
    _tripDaySelected:new Map([['stats','2026-12-14']]),
    _tripDays:new Map([[tripDayCacheKey(block({}),'2026-12-14','Europe/Madrid'),
      {trips:[]}]])
  }),block({}));
  assert.match(empty,/No hay viajes en este día\./);
  assert.doesNotMatch(empty,/class="ve-trip-summary"/);
  const loading=renderRecentTrips(card({
    _tripDaySelected:new Map([['stats','2026-12-14']])
  }),block({}));
  assert.match(loading,/Cargando viajes…/);
  const future=renderRecentTrips(card({
    _tripDaySelected:new Map([['stats','2999-01-01']])
  }),block({}));
  assert.doesNotMatch(future,/Resumen del día|No hay viajes en este día/);
  assert.match(future,/3,0 km/);
});

test('day lookup reuses loaded history, caches older days and clears back',async()=>{
  execFileSync(process.execPath,['scripts/build.mjs']);
  const registry=new Map();
  class Element{attachShadow(){
    this.shadowRoot={innerHTML:'',querySelector:()=>null,querySelectorAll:()=>[]};
  }}
  vm.runInNewContext(readFileSync('dist/ve-builder-card.js','utf8'),
    {HTMLElement:Element,customElements:{get:k=>registry.get(k),define:(k,v)=>registry.set(k,v)},
     window:{},console:{info(){}},structuredClone});
  const Card=registry.get('ve-builder-card');
  const card=new Card();
  card.setConfig({title:'Test',blocks:[{id:'stats',type:'statistics',
    statistics:{trips:{...options,days:2}}}]});
  const zone='Europe/Madrid';
  const today=tripLocalDate(Date.now(),zone);
  const shiftDay=(date,days)=>{
    const base=new Date(date+'T12:00:00Z');
    base.setUTCDate(base.getUTCDate()+days);
    return base.toISOString().slice(0,10);
  };
  const yesterday=shiftDay(today,-1),older=shiftDay(today,-20);
  const dayHistory=date=>{
    const start=tripDayWindow(date,zone).start+10*3600000;
    const at=(offset,state)=>({s:String(state),lu:(start+offset*min)/1000});
    return {
      'sensor.shift':[at(0,'P'),at(1,'D'),at(38,'P')],
      'sensor.odometer':[at(0,22000),at(38,22031)],
      'sensor.soc':[at(0,44),at(38,37)],
      'sensor.speed':[at(2,50),at(20,130),at(37,0)]
    };
  };
  let calls=0;
  const hass=value=>({language:'es',config:{time_zone:zone},
    states:Object.fromEntries(['sensor.odometer','sensor.soc','sensor.speed','sensor.shift']
      .map(id=>[id,{state:value,attributes:{unit_of_measurement:'km'}}])),
    callWS:async request=>{
      calls++;
      const start=Date.parse(request.start_time);
      // The recent window covers yesterday; the older day is fetched
      // from its own local midnight.
      if(start===tripDayWindow(older,zone).start)return dayHistory(older);
      return dayHistory(yesterday);
    }});
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  card.hass=hass('22079');
  await tick();await tick();
  assert.equal(calls,1);
  // Yesterday is inside the loaded 2 days: filtered, no new request.
  card._tripDaySelected=new Map([['stats',yesterday]]);
  card._dirty=true;card.render();
  await tick();
  assert.equal(calls,1);
  assert.match(card.shadowRoot.innerHTML,/Resumen del día/);
  assert.match(card.shadowRoot.innerHTML,/31,0 km/);
  // An older day is fetched once and then cached across updates.
  card._tripDaySelected.set('stats',older);
  card._dirty=true;card.render();
  await tick();await tick();
  assert.equal(calls,2);
  assert.match(card.shadowRoot.innerHTML,/Resumen del día/);
  card.hass=hass('22080');
  card.hass=hass('22081');
  await tick();
  assert.equal(calls,2);
  // Clearing returns to the last-days list and its period summary.
  card._tripDaySelected.delete('stats');
  card._dirty=true;card.render();
  assert.doesNotMatch(card.shadowRoot.innerHTML,/Resumen del día/);
  assert.match(card.shadowRoot.innerHTML,/Resumen · últimos 2 días/);
  // Choosing the cached older day again still asks nothing.
  card._tripDaySelected.set('stats',older);
  card._dirty=true;card.render();
  await tick();
  assert.equal(calls,2);
});
