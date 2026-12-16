// Pure helpers for the visual editor: accent-insensitive search and
// automatic entity detection from hass.states. Detection only ever
// *suggests* candidates for empty fields; nothing is filled in until
// the user taps a suggestion, and the saved configuration schema is
// unchanged. The wizard in core.js keeps its device-restricted,
// unambiguous-only behaviour; this module complements it for fields
// edited one by one, where showing a short ranked list is useful.

export function foldText(value){
  return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/[_-]+/g,' ').replace(/\s+/g,' ').trim();
}

// Every whitespace-separated token of the query must appear in the
// (already folded or raw) text, ignoring case and accents.
export function matchesSearch(query,text){
  const tokens=foldText(query).split(' ').filter(Boolean);
  if(!tokens.length)return true;
  const haystack=foldText(text);
  return tokens.every(token=>haystack.includes(token));
}

// Session memory of which editor panels are open, so re-renders do
// not lose the user's place. Kept outside the saved configuration.
export function rememberPanelState(state,key,open){
  state.set(key,!!open);
  return state;
}
export function panelOpenState(state,key,fallback=false){
  return state.has(key)?state.get(key):fallback;
}

const DISTANCE_UNITS=['km','mi'];
const ENERGY_UNITS=['kwh','wh','mwh'];
const POWER_UNITS=['w','kw'];
const SPEED_UNITS=['km/h','mph','m/s'];

// Each role: allowed domains, strong/medium name patterns (matched on
// the folded "entity_id friendly_name" text), exclusions, and the
// units that confirm (bonus) or disqualify (reject when present and
// different) a candidate.
const SPECS={
  odometer:{domains:['sensor'],units:DISTANCE_UNITS,
    strong:/odometer|odometro|mileage|kilometerstand|kilometrestand|compteur kilometrique|contachilometri|kilometerteller/,
    exclude:/trip|daily|today|range|autonomia|remaining/},
  distance:{domains:['sensor'],units:DISTANCE_UNITS,
    strong:/odometer|odometro|mileage|distance travelled|distance traveled|distancia recorrida|total distance|kilometerstand|compteur kilometrique|contachilometri|kilometerteller/,
    exclude:/trip|daily|today|range|autonomia|remaining/},
  soc:{domains:['sensor'],units:['%'],
    strong:/state of charge|\bsoc\b|battery level|nivel de bateria|charge level|battery percent|porcentaje de bateria|niveau de batterie|batteriestand|livello batteria|batterijniveau/,
    medium:/battery|bateria|batterie|batteria|batterij|accu/,
    exclude:/health|salud|soh|temperature|temperatura|12 ?v|auxiliary|auxiliar|voltage|voltaje|power|potencia|current|corriente|capacity|capacidad|parked|estacionamiento|limit|limite|charging|charg|carga/},
  speed:{domains:['sensor'],units:SPEED_UNITS,
    strong:/vehicle speed|speed|velocidad|geschwindigkeit|vitesse|velocita|snelheid/,
    exclude:/fan|ventilador|wind|viento|charging|charge rate|network|download|upload|rotation|rpm/},
  shift:{domains:['sensor','select'],
    strong:/shift|gear|marcha|rapport|gang|marcia|versnelling/,
    exclude:/landing|steering|volante/},
  parked:{domains:['sensor'],units:ENERGY_UNITS,
    strong:/parked consumption|consumo.*estacionamiento|phantom|vampire|vampiro|standby consumption|parked energy|energia perdida|energy lost.*park|sluipverbruik/,
    exclude:/yesterday|ayer/},
  parked_yesterday:{domains:['sensor'],units:ENERGY_UNITS,
    strong:/(parked|estacionamiento|phantom).*(yesterday|ayer)|(yesterday|ayer).*(parked|estacionamiento|phantom)/},
  soh:{domains:['sensor'],units:['%'],
    strong:/state of health|\bsoh\b|battery health|salud de la bateria|sante de la batterie|batteriegesundheit|salute della batteria|batterijconditie|battery condition/},
  range:{domains:['sensor'],units:DISTANCE_UNITS,
    strong:/\brange\b|autonomia|remaining distance|reichweite|autonomie|actieradius/,
    exclude:/added|anadida|fast charge|carga rapida|odometer|odometro|mileage/},
  charging_power:{domains:['sensor'],units:POWER_UNITS,
    strong:/charging power|charge power|potencia de carga|puissance de charge|ladeleistung|potenza di ricarica|laadvermogen/,
    medium:/charg.*power|power.*charg/,
    exclude:/limit|limite|maximum|maxima|energy|energia|cost|coste/},
  connector:{domains:['binary_sensor','input_boolean','sensor'],
    strong:/plug|connector|conector|charge port|charging cable|cable de carga|prise|stecker|spina|stekker/,
    exclude:/door|puerta|lock|cerradura/},
  charging_state:{domains:['sensor','binary_sensor','switch','input_boolean'],
    strong:/charging state|charge state|estado de carga|is charging|charging status|etat de charge|ladestatus|stato di ricarica|laadstatus/,
    medium:/\bcharging\b|cargando/,
    exclude:/power|potencia|energy|energia|cost|coste|limit|limite|schedule|programa|mode|modo|current|corriente|voltage|voltaje|added|anadida/},
  charged_energy:{domains:['sensor'],units:ENERGY_UNITS,
    strong:/charged energy|energy charged|energia cargada|charge energy|total charged|energie chargee|geladene energie|energia ricaricata|geladen energie/,
    exclude:/solar|cost|coste|price|precio|savings|ahorro/},
  solar_energy:{domains:['sensor'],units:ENERGY_UNITS,
    strong:/solar.*(energy|charged|charge|savings)|carga solar|energia solar|ahorro solar|energie solaire|solarenergie|energia solare|zonne energie/,
    exclude:/cost|coste|price|precio|power|potencia/},
  cost:{domains:['sensor'],
    strong:/charging cost|coste de carga|cost.*charg|cout de recharge|ladekosten|costo di ricarica|laadkosten/,
    exclude:/solar|savings|ahorro|price|precio/},
  solar_savings:{domains:['sensor'],
    strong:/solar savings|ahorro solar|economies solaires|solareinsparung|risparmio solare|zonne.*besparing/,
    exclude:/energy|energia|charged|cargada/},
  wakeups:{domains:['sensor','counter','input_number'],
    strong:/wake.*count|wakeup|wake up|despertares|reveils|aufwach|risvegli|ontwaking/},
  initial_soc:{domains:['sensor'],units:['%'],
    strong:/initial.*(soc|battery|charge)|bateria inicial|soc inicial/},
  parked_since:{domains:['sensor','input_datetime'],
    strong:/parked since|inicio del estacionamiento|parked start|stationne depuis|geparkt seit|parcheggiata da|geparkeerd sinds/},
  parked_duration:{domains:['sensor','input_number'],
    strong:/parked duration|parked time|tiempo estacionado|temps stationne|standzeit|tempo di sosta|parkeertijd/},
  intensity:{domains:['number','input_number','sensor'],units:['a'],
    strong:/charge current limit|charging current|intensidad|charge current| courant de charge|ladestrom|corrente di ricarica|laadstroom/,
    exclude:/voltage|voltaje|power|potencia/},
  preheat:{domains:['binary_sensor','input_boolean','switch','sensor'],
    strong:/battery preheat|precalentamiento|precondition|preconditionnement|vorkonditionierung|precondizionamento|voorverwarming/},
  // Separate coordinate sensors: their numeric state history is
  // what Recorder keeps, unlike tracker attributes.
  latitude:{domains:['sensor'],units:['°','deg','degrees','grados'],
    strong:/latitude|latitud|breitengrad|latitudine|breedtegraad|\blat\b/,
    exclude:/longitude|longitud|langengrad|longitudine|lengtegraad/},
  longitude:{domains:['sensor'],units:['°','deg','degrees','grados'],
    strong:/longitude|longitud|langengrad|longitudine|lengtegraad|\blon\b|\blng\b/,
    exclude:/latitude|latitud|breitengrad|latitudine|breedtegraad/},
  // Trackers are recognised by name and, stronger still, by actually
  // carrying latitude/longitude attributes (a vehicle tracker with a
  // cryptic name still qualifies; phones are excluded by name).
  location:{domains:['device_tracker','person'],coordinates:true,
    strong:/location|ubicacion|position|posicion|gps|localisation|standort|posizione|locatie|vehicle|vehiculo|car|coche|auto/,
    exclude:/phone|telefono|mobile|movil|smartphone/}
};

// Tyre pressure roles reuse the wizard's side/axle approach.
for(const pos of ['front_left','front_right','rear_left','rear_right']){
  const side=pos.endsWith('left')?'left|izquierd|gauche|links|sinistr':'right|derech|droite|rechts|destr';
  const axle=pos.startsWith('front')?'front|delanter|avant|vorne|anterior|voor':'rear|traser|arriere|hinten|posterior|achter';
  SPECS['pressure_'+pos]={domains:['sensor'],units:['bar','kpa','psi'],
    strong:new RegExp(`(pressure|presion|pression|druck|pressione|druk).*(?:${side}).*(?:${axle})|(?:${side}).*(?:${axle}).*(pressure|presion|pression|druck|pressione|druk)|(?:${axle}).*(?:${side}).*(pressure|presion|pression|druck|pressione|druk)`)};
}

export const DETECT_ROLES=Object.keys(SPECS);

// One pass over hass.states: each entity is folded once and tested
// against every role, so thousands of entities stay cheap. Returns
// {role: [entity_id, ...]} ranked best first, at most `limit` each.
// Available entities always rank above unknown/unavailable ones,
// which are only suggested when nothing better exists.
export function detectEntities(states={},limit=3){
  const found=new Map();
  for(const [entityId,state] of Object.entries(states??{})){
    if(!state||typeof state!=='object')continue;
    const domain=entityId.split('.')[0];
    const name=foldText(entityId+' '+(state.attributes?.friendly_name??''));
    const unit=foldText(state.attributes?.unit_of_measurement??'');
    const available=!['unknown','unavailable',''].includes(String(state.state??'').toLowerCase());
    for(const [role,spec] of Object.entries(SPECS)){
      if(!spec.domains.includes(domain))continue;
      if(spec.exclude?.test(name))continue;
      let score=0;
      if(spec.strong.test(name))score=3;
      else if(spec.medium?.test(name))score=1;
      const hasCoordinates=spec.coordinates
        &&state.attributes?.latitude!==null&&state.attributes?.latitude!==undefined
        &&state.attributes?.longitude!==null&&state.attributes?.longitude!==undefined
        &&Number.isFinite(Number(state.attributes.latitude))
        &&Number.isFinite(Number(state.attributes.longitude));
      if(hasCoordinates)score=score?score+2:2;
      if(!score)continue;
      if(spec.units){
        if(unit&&spec.units.includes(unit))score+=2;
        else if(unit)continue; // a known, incompatible unit disqualifies
      }
      if(role==='shift'&&['p','r','n','d'].includes(String(state.state).toLowerCase()))score+=2;
      if(!available)score-=10;
      if(!found.has(role))found.set(role,[]);
      found.get(role).push({entityId,score,available});
    }
  }
  const result={};
  for(const [role,list] of found){
    list.sort((a,b)=>b.score-a.score||a.entityId.length-b.entityId.length||a.entityId.localeCompare(b.entityId));
    const available=list.filter(item=>item.available);
    result[role]=(available.length?available:list).slice(0,limit).map(item=>item.entityId);
  }
  return result;
}

// Editor field name -> detection role. `hint` disambiguates generic
// names such as the parked section's plain `entity`.
const FIELD_ROLES={
  level_entity:'soc',soc_entity:'soc',vehicle_battery_entity:'soc',
  soh_entity:'soh',range_entity:'range',odometer_entity:'odometer',
  speed_entity:'speed',shift_entity:'shift',gear_entity:'shift',
  yesterday_entity:'parked_yesterday',initial_soc_entity:'initial_soc',
  parked_since_entity:'parked_since',parked_duration_entity:'parked_duration',
  wakeups_entity:'wakeups',connector_entity:'connector',
  charging_entity:'charging_state',power_entity:'charging_power',
  intensity_entity:'intensity',preheat_state_entity:'preheat',
  distance_entity:'distance',charged_entity:'charged_energy',
  solar_entity:'solar_energy',cost_entity:'cost',
  solar_savings_entity:'solar_savings',location_entity:'location',
  latitude_entity:'latitude',longitude_entity:'longitude',
  front_left:'pressure_front_left',front_right:'pressure_front_right',
  rear_left:'pressure_rear_left',rear_right:'pressure_rear_right'
};
export function roleForEditorField(name,hint){
  return FIELD_ROLES[name]??hint??null;
}

// Generic fields carry a user-visible name instead of a fixed key;
// map the standard names (any supported language, folded) to roles.
const LABEL_ROLES=[
  [/latitud|latitude|breitengrad|latitudine|breedtegraad/,'latitude'],
  [/longitud|longitude|langengrad|longitudine|lengtegraad/,'longitude'],
  [/ubicacion|location|localisation|standort|posizione|locatie|gps/,'location'],
  [/odometro|odometer|mileage|kilometerstand|compteur kilometrique|contachilometri|kilometerteller/,'odometer'],
  [/autonomia|range|reichweite|autonomie|actieradius/,'range'],
  [/potencia de carga|charging power|puissance de charge|ladeleistung|potenza di ricarica|laadvermogen/,'charging_power'],
  [/intensidad|charge current|ladestrom/,'intensity'],
  [/salud|state of health|battery health|\bsoh\b/,'soh'],
  [/velocidad|speed|geschwindigkeit|vitesse|snelheid/,'speed'],
  [/marcha|gear|shift|rapport|gang|marcia|versnelling/,'shift'],
  [/bateria|battery|batterie|batteria|batterij|accu|\bsoc\b/,'soc']
];
export function roleForFieldLabel(label){
  const folded=foldText(label);
  if(!folded)return null;
  for(const [pattern,role] of LABEL_ROLES)if(pattern.test(folded))return role;
  return null;
}
