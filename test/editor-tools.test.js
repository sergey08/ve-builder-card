import {test} from 'node:test';
import assert from 'node:assert/strict';
import {detectEntities,foldText,matchesSearch,panelOpenState,rememberPanelState,roleForEditorField,roleForFieldLabel} from '../src/editor-tools.js';

test('editor search ignores case and accents and requires every token',()=>{
  assert.equal(foldText('Odómetro · Batería'),'odometro · bateria');
  assert.equal(matchesSearch('odometro','Consumo en estacionamiento Odómetro (opcional)'),true);
  assert.equal(matchesSearch('BATERÍA salud','Sensor de salud de la batería (opcional)'),true);
  assert.equal(matchesSearch('viajes odometro','Viajes recientes Odómetro'),true);
  assert.equal(matchesSearch('viajes bateria','Viajes recientes Odómetro'),false);
  assert.equal(matchesSearch('','anything'),true);
  assert.equal(matchesSearch('  ','anything'),true);
});

test('panel open state is remembered for the editing session',()=>{
  const state=new Map();
  assert.equal(panelOpenState(state,'battery',false),false);
  rememberPanelState(state,'battery',true);
  assert.equal(panelOpenState(state,'battery',false),true);
  rememberPanelState(state,'battery',false);
  assert.equal(panelOpenState(state,'battery',true),false);
  assert.equal(panelOpenState(state,'other',true),true);
});

const state=(value,unit,friendly)=>({state:value,attributes:{unit_of_measurement:unit,friendly_name:friendly}});
const xpengStates={
  'sensor.odometer_xpeng_135818':state('22079','km','Odometro'),
  'sensor.shift_state_xpeng_135818':state('P',undefined,'Shift state'),
  'sensor.parked_consumption_xpeng_135818':state('2.625','kWh','XPENG Parked consumption'),
  'sensor.xpeng_g6_long_range_state_of_health':state('100','%','Estado bateria'),
  'sensor.nivel_bateria_xpeng':state('28','%','Bateria Xpeng'),
  'sensor.speed_xpeng_135818':state('0','km/h','Speed'),
  'sensor.range_xpeng_135818':state('148','km','Range'),
  'sensor.charge_power_xpeng_135818':state('0','kW','Charge power'),
  'binary_sensor.plugged_in_xpeng_135818':state('on',undefined,'Plugged in'),
  'sensor.charging_state_xpeng_135818':state('Connected',undefined,'Charging state'),
  'sensor.battery_temperature_xpeng':state('21','°C','Battery temperature'),
  'sensor.auxiliary_battery_voltage':state('12.4','V','Auxiliary battery voltage'),
  'sensor.fan_speed':state('3',undefined,'Fan speed'),
  'sensor.tyre_pressure_front_left_xpeng':state('2.4','bar','Tyre pressure front left'),
  'sensor.tyre_pressure_rear_right_xpeng':state('2.6','bar','Tyre pressure rear right'),
  'sensor.unavailable_odometer':state('unavailable','km','Unavailable odometer'),
  'sensor.kitchen_temperature':state('22','°C','Kitchen temperature')
};

test('detection finds XPengTK-style entities by role in one pass',()=>{
  const found=detectEntities(xpengStates);
  assert.equal(found.odometer[0],'sensor.odometer_xpeng_135818');
  assert.equal(found.shift[0],'sensor.shift_state_xpeng_135818');
  assert.equal(found.parked[0],'sensor.parked_consumption_xpeng_135818');
  assert.equal(found.soh[0],'sensor.xpeng_g6_long_range_state_of_health');
  assert.equal(found.soc[0],'sensor.nivel_bateria_xpeng');
  assert.equal(found.speed[0],'sensor.speed_xpeng_135818');
  assert.equal(found.range[0],'sensor.range_xpeng_135818');
  assert.equal(found.charging_power[0],'sensor.charge_power_xpeng_135818');
  assert.equal(found.connector[0],'binary_sensor.plugged_in_xpeng_135818');
  assert.equal(found.charging_state[0],'sensor.charging_state_xpeng_135818');
  assert.equal(found.pressure_front_left[0],'sensor.tyre_pressure_front_left_xpeng');
  assert.equal(found.pressure_rear_right[0],'sensor.tyre_pressure_rear_right_xpeng');
  // Exclusions and incompatible units never leak into suggestions.
  assert.ok(!found.soc.includes('sensor.battery_temperature_xpeng'));
  assert.ok(!found.soc.includes('sensor.auxiliary_battery_voltage'));
  assert.ok(!found.soc.includes('sensor.xpeng_g6_long_range_state_of_health'));
  assert.ok(!found.speed.includes('sensor.fan_speed'));
  // Available candidates hide unavailable ones entirely.
  assert.ok(!found.odometer.includes('sensor.unavailable_odometer'));
  assert.deepEqual(detectEntities({}),{});
  assert.deepEqual(detectEntities(null),{});
});

test('unavailable entities are only suggested when nothing else exists',()=>{
  const found=detectEntities({'sensor.odometer_old':state('unavailable','km','Odometer')});
  assert.deepEqual(found.odometer,['sensor.odometer_old']);
});

test('editor field names and standard labels map to detection roles',()=>{
  assert.equal(roleForEditorField('odometer_entity'),'odometer');
  assert.equal(roleForEditorField('level_entity'),'soc');
  assert.equal(roleForEditorField('soh_entity'),'soh');
  assert.equal(roleForEditorField('entity','parked'),'parked');
  assert.equal(roleForEditorField('entity'),null);
  assert.equal(roleForEditorField('title'),null);
  assert.equal(roleForFieldLabel('Odómetro'),'odometer');
  assert.equal(roleForFieldLabel('Batería'),'soc');
  assert.equal(roleForFieldLabel('Potencia de carga'),'charging_power');
  assert.equal(roleForFieldLabel('Mi campo personalizado'),null);
});

test('suggestions only appear for empty fields and fill through the change callback',async()=>{
  globalThis.HTMLElement=class {};
  globalThis.customElements={get:()=>true,define:()=>{}};
  const {VEBuilderEditor}=await import('../src/editor.js');
  const editor=new VEBuilderEditor();
  editor._hass={states:xpengStates};
  editor._detected=detectEntities(xpengStates);
  const makeParent=()=>({children:[],append(...nodes){this.children.push(...nodes);}});
  const realDocument=globalThis.document;
  globalThis.document={createElement:()=>({children:[],append(...nodes){this.children.push(...nodes);},set textContent(v){this._text=v;},get textContent(){return this._text;}})};
  try{
    const parent=makeParent();
    let patch=null;
    editor.suggestions(parent,{odometer_entity:''},[{name:'odometer_entity',selector:{entity:{}}}],p=>{patch=p;});
    assert.equal(parent.children.length,1);
    const buttons=parent.children[0].children.filter(node=>node.onclick);
    assert.ok(buttons.length>=1);
    editor.render=()=>{};
    buttons[0].onclick();
    assert.deepEqual(patch,{odometer_entity:'sensor.odometer_xpeng_135818'});
    // A filled field gets no suggestions, and config is untouched.
    const filled=makeParent();
    editor.suggestions(filled,{odometer_entity:'sensor.already_set'},[{name:'odometer_entity',selector:{entity:{}}}],()=>{throw new Error('must not change');});
    assert.equal(filled.children.length,0);
  }finally{
    globalThis.document=realDocument;
  }
});

test('location detection ranks named trackers with coordinates first',()=>{
  const tracker=(value,attributes)=>({state:value,attributes});
  const found=detectEntities({
    'device_tracker.location_car':tracker('not_home',{latitude:40,longitude:-3,friendly_name:'Location'}),
    'device_tracker.cryptic':tracker('not_home',{latitude:40,longitude:-3}),
    'device_tracker.phone':tracker('home',{latitude:40,longitude:-3,friendly_name:'Phone'}),
    'device_tracker.no_coords':tracker('home',{friendly_name:'Garage'}),
    'sensor.latitude_car':tracker('40',{unit_of_measurement:'°'})
  });
  assert.equal(found.location[0],'device_tracker.location_car');
  assert.ok(found.location.includes('device_tracker.cryptic'));
  assert.ok(!found.location.includes('device_tracker.phone'));
  assert.ok(!found.location.includes('device_tracker.no_coords'));
  assert.ok(!found.location.includes('sensor.latitude_car'));
  assert.equal(roleForEditorField('location_entity'),'location');
  // Separate coordinate sensors are detected for the route fields,
  // each without matching the other.
  const coordinates=detectEntities({
    'sensor.latitude_car':tracker('40.0',{unit_of_measurement:'°',friendly_name:'Latitude'}),
    'sensor.longitude_car':tracker('-3.0',{unit_of_measurement:'°',friendly_name:'Longitude'}),
    'sensor.latitud_coche':tracker('40.0',{friendly_name:'Latitud'}),
    'sensor.longitud_coche':tracker('-3.0',{friendly_name:'Longitud'}),
    'sensor.temperature':tracker('20',{unit_of_measurement:'°C',friendly_name:'Temperature'})
  });
  assert.ok(coordinates.latitude.includes('sensor.latitude_car'));
  assert.ok(coordinates.latitude.includes('sensor.latitud_coche'));
  assert.ok(!coordinates.latitude.includes('sensor.longitude_car'));
  assert.ok(!coordinates.latitude.includes('sensor.longitud_coche'));
  assert.ok(!coordinates.latitude.includes('sensor.temperature'));
  assert.ok(coordinates.longitude.includes('sensor.longitude_car'));
  assert.ok(coordinates.longitude.includes('sensor.longitud_coche'));
  assert.ok(!coordinates.longitude.includes('sensor.latitude_car'));
  assert.equal(roleForEditorField('latitude_entity'),'latitude');
  assert.equal(roleForEditorField('longitude_entity'),'longitude');
  assert.equal(roleForFieldLabel('Sensor de latitud para rutas (opcional)'),'latitude');
  assert.equal(roleForFieldLabel('Sensor de longitud para rutas (opcional)'),'longitude');
  assert.equal(roleForFieldLabel('Entidad de ubicación para rutas (opcional)'),'location');
});
