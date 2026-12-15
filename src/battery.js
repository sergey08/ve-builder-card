import {escape,format,number,percentage,stateText} from './core.js';
import {standardLabel} from './i18n.js';
import {batteryChassis} from './battery-image.js';

export function isBatteryBlock(block){
  if(block.type==='battery')return true;
  if(block.type!=='modes'||block.battery?.enabled===false)return false;
  return block.battery?.enabled===true||standardLabel(block.title,'es')==='Modos de carga';
}

export function batterySources(block,blocks,states){
  const options=block.battery??{};
  const start=blocks.find(item=>item.type==='start');
  const automatic=blocks.find(isBatteryBlock)===block;
  const linked=(kind)=>{
    const candidates=blocks.filter(item=>item.type===kind);
    if(options[kind+'_block']==='none')return undefined;
    if(options[kind+'_block'])return candidates.find(item=>item.id===options[kind+'_block']);
    return automatic&&candidates.length===1?candidates[0]:undefined;
  };
  const powerBlock=linked('power'),limitsBlock=linked('limits');
  const fields=start?.fields??[];
  const byUnit=(list,unit)=>list?.find(field=>(field.unit||states[field.entity]?.attributes?.unit_of_measurement)===unit)?.entity;
  const byLabel=label=>fields.find(field=>standardLabel(field.name,'es')===label)?.entity;
  const primary=powerBlock?.fields?.find(field=>field.display==='bar')??powerBlock?.fields?.[0];
  return {
    powerBlock,limitsBlock,
    chargerLimit:options.charger_limit_entity||byUnit(limitsBlock?.fields,'%'),
    energyLimit:options.energy_limit_entity||byUnit(limitsBlock?.fields,'kWh'),
    level:options.level_entity||byLabel('Batería')||byUnit(fields,'%'),
    range:options.range_entity||byLabel('Autonomía')||byUnit(fields,'km')||byUnit(fields,'mi'),
    connector:options.connector_entity||start?.connector_entity,
    charging:options.charging_entity||start?.charging_entity,
    chargingValue:options.charging_value||(options.charging_entity?'on':start?.charging_value??'Charging'),
    power:options.power_entity||start?.power_entity||primary?.entity,
    intensity:options.intensity_entity||byUnit(powerBlock?.fields,'A')||powerBlock?.fields?.find(field=>standardLabel(field.name,'es')==='Intensidad configurada')?.entity
  };
}

export function batteryPreheatAction(block,hass,operation){
  if(!['start','stop'].includes(operation))return;
  const options=block.battery??{};
  if(options.show_preheating!==true||!options.preheat_target_entity)return;
  const status=hass.states?.[options.preheat_state_entity]?.state;
  if(status!==(operation==='start'?'off':'on'))return;
  const serviceId=options[operation+'_service']??('xpeng.'+operation+'_battery_preheating');
  const match=typeof serviceId==='string'&&serviceId.match(/^([a-z0-9_]+)\.([a-z0-9_]+)$/);
  if(!match||!hass.services?.[match[1]]?.[match[2]])return;
  const [ ,domain,service]=match;
  if(domain==='xpeng')return {domain,service,data:{vehicle_entity_id:options.preheat_target_entity}};
  return {domain,service,target:{entity_id:options.preheat_target_entity}};
}

export function batteryVehicleLimitField(block){
  const entity=block.battery?.vehicle_limit_entity;
  if(typeof entity!=='string'||!entity)return;
  return {id:block.id+':vehicle-limit',name:'Máximo en el coche',entity,unit:'%',decimals:0,
    read_only:!['number','input_number'].includes(entity.split('.')[0])};
}

export function batteryChargeSummary(sources,vehicleEntity,states){
  const activeLimits=[
    [vehicleEntity,'Límite del coche'],
    [sources.chargerLimit,'Límite del cargador']
  ].filter(([entity])=>entity).map(([entity,label])=>[number(states[entity]?.state),label]);
  let target,source;
  if(activeLimits.length&&activeLimits.every(([value])=>value!==null&&value>=0&&value<=100)){
    target=Math.min(...activeLimits.map(([value])=>value));
    const matching=activeLimits.filter(([value])=>value===target);
    source=matching.length>1?'Límite del coche y del cargador':matching[0][1];
  }
  const amount=number(states[sources.energyLimit]?.state);
  return {target,source,energy:amount!==null&&amount>=0?amount:undefined};
}

// Parked consumption ("Consumo en estacionamiento") is opt-in per Battery
// block: block.battery.parked = {enabled, entity, yesterday_entity,
// soc_entity, initial_soc_entity, parked_since_entity,
// parked_duration_entity, wakeups_entity, soh_entity,
// odometer_entity, shift_entity, position}. It works with any integration that exposes a parked-energy
// sensor (kWh, optionally Wh/MWh). Native attributes are preferred over
// derived values (e.g. XPengTK yesterday_kwh / soc_drop_percent_today);
// anything unavailable is omitted instead of shown as a fictitious zero.
export function parkedOptions(block){
  const options=block?.battery?.parked;
  return options&&typeof options==='object'&&!Array.isArray(options)?options:{};
}
export function parkedHistoryDays(block){
  const value=number(parkedOptions(block).history_days);
  if(value===null)return 7;
  return Math.max(0,Math.min(30,Math.round(value)));
}
// Mean of complete days only: today is partial and would drag the average.
export function parkedDailyAverage(days){
  const complete=(days??[]).filter(day=>!day.today&&Number.isFinite(day.kwh));
  return complete.length?complete.reduce((sum,day)=>sum+day.kwh,0)/complete.length:undefined;
}
export function parkedEnabled(block){
  const options=parkedOptions(block);
  return options.enabled!==false&&typeof options.entity==='string'&&options.entity.trim()!=='';
}
const parkedState=(states,id)=>id?states?.[id]:undefined;
const parkedNumber=(states,id)=>{
  const state=parkedState(states,id);
  return !state||['unknown','unavailable'].includes(state.state)?null:number(state.state);
};
const parkedAttr=(states,id,name)=>{
  const value=parkedState(states,id)?.attributes?.[name];
  return value===undefined||value===null||['unknown','unavailable'].includes(value)?null:number(value);
};
function parkedEnergyKwh(states,id){
  const value=parkedNumber(states,id);
  if(value===null||value<0)return undefined;
  const unit=parkedState(states,id)?.attributes?.unit_of_measurement;
  if(unit==='Wh')return value/1000;
  if(unit==='MWh')return value*1000;
  return value;
}
export function parkedSinceMs(block,states){
  const raw=parkedState(states,parkedOptions(block).parked_since_entity)?.state;
  if(raw===undefined||raw===null||['unknown','unavailable',''].includes(String(raw).trim()))return undefined;
  const numeric=number(raw);
  const ms=numeric!==null?(numeric>=1e12?numeric:numeric>=1e9?numeric*1000:NaN)
    :Date.parse(String(raw).trim().replace(' ','T'));
  return Number.isFinite(ms)?ms:undefined;
}
function parkedHours(block,states,now){
  const options=parkedOptions(block);
  const duration=parkedState(states,options.parked_duration_entity);
  if(duration&&!['unknown','unavailable'].includes(duration.state)){
    const clock=String(duration.state).trim().match(/^(-?\d+):([0-5]?\d)(?::([0-5]?\d))?$/);
    let hours;
    if(clock)hours=Number(clock[1])+Number(clock[2])/60+Number(clock[3]??0)/3600;
    else{
      const value=number(duration.state),unit=duration.attributes?.unit_of_measurement;
      const scale={s:1/3600,sec:1/3600,seconds:1/3600,min:1/60,mins:1/60,minutes:1/60,h:1,hr:1,hours:1,d:24,days:24}[unit];
      // A unit-less numeric duration is read as hours (documented in README).
      hours=value===null?NaN:value*(scale??1);
    }
    if(Number.isFinite(hours)&&hours>0&&hours<=24*31)return hours;
  }
  const since=parkedSinceMs(block,states);
  if(since!==undefined&&since<=now){
    const hours=(now-since)/3600000;
    if(hours>0&&hours<=24*31)return hours;
  }
  return undefined;
}

// --- Today's driving / derived parked time from Recorder history ---
// Some integrations misattribute driving to parked consumption when
// their vehicle-mode sensor never leaves standby, and many expose no
// parked-time source at all. With an odometer and/or gear sensor the
// card can warn about kilometres driven today and derive today's
// parked time, excluding driving (and charging, when the Battery
// block already knows a charging entity).
const parkedReadings=rows=>(rows??[]).map(row=>{
  const timestamp=row.lu??row.last_updated;
  return {state:row.s??row.state,time:typeof timestamp==='number'?timestamp*1000:Date.parse(timestamp)};
}).filter(row=>Number.isFinite(row.time)).sort((a,b)=>a.time-b.time);
const PARKED_GEAR=['p','park','parked'];
const PARKED_DRIVING=['d','r','drive','driving','forward','reverse','sport'];
// Intervals where `active(state)` holds, clipped to [start,end]. The
// state before the first reading is taken from that reading: history
// responses normally include the state at the window start.
function parkedActiveIntervals(rows,start,end,active){
  const readings=parkedReadings(rows);
  if(!readings.length)return [];
  const intervals=[];
  let state=readings[0].state,from=start;
  for(const row of readings){
    if(row.time<=start){state=row.state;continue;}
    if(row.time>=end)break;
    if(active(state))intervals.push([from,row.time]);
    state=row.state;from=row.time;
  }
  if(active(state))intervals.push([from,end]);
  return intervals;
}
function parkedBusyMs(intervals,start,end){
  const clipped=intervals.map(([a,b])=>[Math.max(a,start),Math.min(b,end)])
    .filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
  let total=0,from=null,to=null;
  for(const [a,b] of clipped){
    if(from===null){from=a;to=b;}
    else if(a<=to)to=Math.max(to,b);
    else{total+=to-from;from=a;to=b;}
  }
  if(from!==null)total+=to-from;
  return total;
}
export function parkedTodayFromHistory(history,options={},window={},extra={}){
  const start=window.start,end=window.end;
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return {};
  const odometer=parkedReadings(history?.[options.odometer_entity])
    .map(row=>({value:number(row.state),time:row.time})).filter(row=>row.value!==null);
  const shiftRows=history?.[options.shift_entity];
  const hasShift=parkedReadings(shiftRows).length>0;
  if(!odometer.length&&!hasShift)return {};
  // Distance driven today: sum of positive odometer increments after
  // local midnight, from the last reading at or before it.
  let drivenDistance,drivingIntervals=[];
  if(odometer.length){
    let previous=odometer.filter(row=>row.time<=start).at(-1)??odometer[0];
    let distance=0;
    for(const row of odometer){
      if(row.time<=start||row.time>end)continue;
      if(row.value>previous.value){
        distance+=row.value-previous.value;
        // The increment happened somewhere since the previous
        // reading; cap the driving interval at 30 minutes ending at
        // this reading so a sparse odometer does not turn a long
        // park into driving time.
        drivingIntervals.push([Math.max(previous.time,row.time-30*60000),row.time]);
      }
      if(row.value>=previous.value)previous=row;
    }
    drivenDistance=distance;
  }
  const busy=[...drivingIntervals];
  if(hasShift){
    // Anything that is not P (including unknown states) is not
    // counted as parked.
    busy.push(...parkedActiveIntervals(shiftRows,start,end,
      state=>!PARKED_GEAR.includes(String(state??'').trim().toLowerCase())));
  }
  if(extra.charging_entity){
    const wanted=String(extra.charging_value??'on').toLowerCase();
    busy.push(...parkedActiveIntervals(history?.[extra.charging_entity],start,end,
      state=>String(state??'').trim().toLowerCase()===wanted));
  }
  const parkedMs=Math.max(0,(end-start)-parkedBusyMs(busy,start,end));
  return {
    drivenDistance,
    drivenUnit:extra.odometer_unit||'km',
    derivedHours:parkedMs>0?parkedMs/3600000:undefined
  };
}
export function parkedDrivenWarning(today){
  if(!today||today.drivenDistance===undefined)return undefined;
  // Threshold in the odometer's own unit: 0.5 km, or the mile
  // equivalent when the sensor reports miles.
  const threshold=String(today.drivenUnit).toLowerCase().startsWith('mi')?0.3:0.5;
  return today.drivenDistance>threshold?today:undefined;
}
export function parkedConsumption(block,sources,states,now=Date.now(),today=undefined){
  if(!parkedEnabled(block))return null;
  const options=parkedOptions(block),entity=options.entity;
  const todayKwh=parkedEnergyKwh(states,entity);
  const yesterdayKwh=options.yesterday_entity
    ?parkedEnergyKwh(states,options.yesterday_entity)
    :(()=>{const value=parkedAttr(states,entity,'yesterday_kwh');return value!==null&&value>=0?value:undefined;})();
  const soc=id=>{const value=parkedNumber(states,id);return value!==null&&value>=0&&value<=100?value:undefined;};
  const currentSoc=soc(options.soc_entity||sources?.level);
  const configuredInitial=soc(options.initial_soc_entity);
  const attrDrop=parkedAttr(states,entity,'soc_drop_percent_today');
  let socDrop=attrDrop!==null&&attrDrop>=0&&attrDrop<=100?attrDrop:undefined;
  if(socDrop===undefined&&configuredInitial!==undefined&&currentSoc!==undefined&&configuredInitial>=currentSoc)
    socDrop=configuredInitial-currentSoc;
  const initialSoc=configuredInitial
    ??(currentSoc!==undefined&&socDrop!==undefined&&currentSoc+socDrop<=100?currentSoc+socDrop:undefined);
  const explicitHours=parkedHours(block,states,now);
  // An explicitly configured parked-time source always wins; the
  // history-derived estimate only fills the gap.
  const derived=explicitHours===undefined&&today?.derivedHours>0;
  const hours=derived?today.derivedHours:explicitHours;
  // Phantom power needs a meaningful parked period; below 15 minutes the
  // estimate would be noise, so it (and the 24 h equivalent) is omitted.
  const phantomW=todayKwh!==undefined&&hours!==undefined&&hours>=0.25?todayKwh*1000/hours:undefined;
  let wakeups=parkedNumber(states,options.wakeups_entity);
  if(wakeups===null){
    for(const name of ['wake_count_today','wake_count','wakeups_today','wakeups','despertares']){
      wakeups=parkedAttr(states,entity,name);
      if(wakeups!==null)break;
    }
  }
  return {
    entity,todayKwh,yesterdayKwh,parkedHours:hours,initialSoc,currentSoc,socDrop,
    phantomW,per24hKwh:phantomW!==undefined?phantomW*24/1000:undefined,
    wakeups:wakeups!==null&&wakeups>=0?Math.round(wakeups):undefined,
    soh:soc(options.soh_entity),historyDays:parkedHistoryDays(block),
    parkedDerived:!!derived,drivenWarning:parkedDrivenWarning(today),
    position:['before_modes','before_limits'].includes(options.position)?options.position:'bottom'
  };
}
function parkedDurationText(hours,lang){
  const minutes=Math.round(hours*60);
  if(minutes<60)return format(minutes,0,lang)+' min';
  const days=Math.floor(minutes/1440),rest=minutes-days*1440;
  const parts=[days?format(days,0,lang)+' d':'',Math.floor(rest/60)?format(Math.floor(rest/60),0,lang)+' h':'',rest%60?format(rest%60,0,lang)+' min':''].filter(Boolean);
  return parts.join(' ')||format(0,0,lang)+' min';
}
function parkedDaily(card,block,data){
  if(!data.historyDays)return '';
  const entry=card._parkedDaily?.get(block.id);
  const days=(entry?.days??[]).filter(day=>Number.isFinite(day.kwh));
  if(days.length<2)return '';
  const max=Math.max(...days.map(day=>day.kwh),0.001);
  const weekday=new Intl.DateTimeFormat(card.lang,{weekday:'narrow',timeZone:'UTC'});
  const full=new Intl.DateTimeFormat(card.lang,{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
  const bars=days.map(day=>{
    const date=new Date(day.date+'T00:00:00Z');
    const label=`${full.format(date)}: ${format(day.kwh,2,card.lang)} kWh`;
    return `<div class="parked-day${day.today?' parked-today':''}" title="${escape(label)}"><span class="parked-bar" style="height:${Math.max(3,day.kwh/max*100).toFixed(1)}%"></span><small>${escape(weekday.format(date))}</small></div>`;
  }).join('');
  const average=parkedDailyAverage(days);
  const averageRow=average!==undefined
    ?`<div class="parked-row"><span>${escape(card.t('Media diaria'))}</span><strong>${escape(format(average,2,card.lang)+' kWh')}</strong></div>`:'';
  return `<figure class="parked-daily"><figcaption>${escape(card.t('Histórico diario'))}</figcaption>
    <div class="parked-days" role="img" aria-label="${escape(card.t('Histórico diario'))}">${bars}</div>${averageRow}</figure>`;
}
export function renderParkedConsumption(card,block,sources){
  const data=parkedConsumption(block,sources,card.state,Date.now(),card._parkedToday?.get(block.id)?.today);
  if(!data)return '';
  const t=label=>escape(card.t(label));
  const kwh=value=>format(value,2,card.lang)+' kWh';
  const pct=value=>format(value,Number.isInteger(value)?0:1,card.lang)+' %';
  const summary=data.todayKwh!==undefined?kwh(data.todayKwh):t('Sin datos');
  const row=(label,value)=>value===undefined?'':`<div class="parked-row"><span>${t(label)}</span><strong>${escape(value)}</strong></div>`;
  const rows=[
    row('Energía perdida estimada hoy',data.todayKwh!==undefined?kwh(data.todayKwh):undefined),
    row('Energía perdida estimada ayer',data.yesterdayKwh!==undefined?kwh(data.yesterdayKwh):undefined),
    row(data.parkedDerived?'Tiempo estacionado (estimado)':'Tiempo estacionado',data.parkedHours!==undefined?parkedDurationText(data.parkedHours,card.lang):undefined),
    row('Batería inicial',data.initialSoc!==undefined?pct(data.initialSoc):undefined),
    row('Batería actual',data.currentSoc!==undefined?pct(data.currentSoc):undefined),
    row('Batería perdida',data.socDrop!==undefined?pct(data.socDrop):undefined),
    row('Consumo fantasma estimado',data.phantomW!==undefined?format(data.phantomW,data.phantomW>=10?0:1,card.lang)+' W':undefined),
    row('Pérdida equivalente en 24 horas',data.per24hKwh!==undefined?kwh(data.per24hKwh):undefined),
    row('Despertares del vehículo',data.wakeups!==undefined?format(data.wakeups,0,card.lang):undefined)
  ].join('');
  const warning=data.drivenWarning?`<p class="parked-warning" role="note"><ha-icon icon="mdi:alert-outline"></ha-icon><span>${escape(card.t('Hoy se han recorrido {distance}: parte de esta pérdida puede ser conducción mal atribuida por la integración.').replace('{distance}',format(data.drivenWarning.drivenDistance,1,card.lang)+' '+data.drivenWarning.drivenUnit))}</span></p>`:'';
  return `<details class="parked-consumption" data-parked-consumption="${escape(block.id)}"${card._parkedOpen?.has(block.id)?' open':''}>
    <summary><span>${t('Consumo en estacionamiento')}</span><span class="parked-summary">${t('Energía perdida estimada')}: <strong>${escape(summary)}</strong></span></summary>
    <div class="parked-body">${warning}${rows}${parkedDaily(card,block,data)}
    <p class="parked-note">${t('Estimación según el sensor configurado. El acumulado de hoy puede incluir varias sesiones de estacionamiento y no toda la pérdida es consumo fantasma.')}</p></div>
  </details>`;
}

export function renderBattery(card,block,sources,renderSection){
  const t=label=>escape(card.t(label)),state=card.state;
  const reading=(id,decimals)=>escape(stateText(state[id],{decimals},card.lang));
  const infoTarget=id=>state[id]?` data-entity="${escape(id)}"`:' disabled';
  const metric=(id,icon,label)=>`<button type="button" class="battery-metric"${infoTarget(id)}><ha-icon icon="mdi:${icon}"></ha-icon><span><strong>${reading(id,0)}</strong><small>${t(label)}</small></span></button>`;
  const options=block.battery??{};
  const powerBlock=sources.powerBlock;
  const powerFields=(powerBlock?.fields??[]).filter(field=>field.entity!==sources.power&&field.entity!==sources.intensity);
  const vehicleLimit=batteryVehicleLimitField(block);
  const limits=sources.limitsBlock;
  const limitControls=vehicleLimit
    ? {...(limits??{id:block.id+':limits',title:t('Límites de carga'),type:'limits'}),fields:[...(limits?.fields??[]),vehicleLimit]}
    : limits;
  const level=percentage(state[sources.level]?.state);
  const power=number(state[sources.power]?.state);
  const connector=state[sources.connector]?.state;
  const connected=connector==='on';
  const charging=power!==null?power>0:state[sources.charging]?.state===sources.chargingValue;
  const status=options.show_preheating===true?state[options.preheat_state_entity]?.state:undefined;
  const heatLabel=({on:'Activo',off:'Apagado',unknown:'Desconocido',unavailable:'No disponible'})[status]??'Sin datos';
  const summary=batteryChargeSummary(sources,vehicleLimit?.entity,state);
  const reason=connected&&power===0&&!charging?state[options.wait_reason_entity]?.state?.trim():undefined;
  const wait=connected&&power===0&&!charging
    ? reason&&!['unknown','unavailable'].includes(reason)?reason:card.t('En espera')
    : undefined;
  const liveLabel=charging?'Cargando':connected?'Conectado':connector==='off'?'Desconectado':'Sin datos';
  const pct=level===null?'—':format(level,0,card.lang)+' %';
  const heatButton=(op,icon,label)=>`<button type="button" data-battery-heat="${op}" ${batteryPreheatAction(block,card._hass,op)?'':'disabled'}><ha-icon icon="mdi:${icon}"></ha-icon>${t(label)}</button>`;
  const sohRaw=number(state[options.soh_entity||options.parked?.soh_entity]?.state);
  const soh=sohRaw!==null&&sohRaw>=0&&sohRaw<=100?sohRaw:undefined;
  const parked=renderParkedConsumption(card,block,sources);
  const parkedPosition=parkedOptions(block).position;
  const parkedAt=slot=>parked&&(parkedPosition===slot||(slot==='bottom'&&!['before_modes','before_limits'].includes(parkedPosition)))?parked:'';
  return `<div class="battery-panel">
    <div class="battery-metrics">
      ${metric(sources.range,'road-variant','Autonomía')}
      ${metric(sources.power,'lightning-bolt-outline','Potencia de carga')}
      <span class="battery-connector ${connected||charging?'battery-connected':''}"><ha-icon icon="mdi:power-plug-outline"></ha-icon>${t(liveLabel)}</span>
    </div>
    ${sources.intensity||powerFields.length?`<div class="battery-power">
      ${sources.intensity?`<span><small>${t('Intensidad configurada')}</small><strong>${reading(sources.intensity,0)}</strong></span>`:''}
      ${powerFields.map(field=>`<button type="button" class="battery-power-reading" data-field="${escape(field.id)}"><small>${escape(card.label(field.name)||state[field.entity]?.attributes?.friendly_name||field.entity)}</small><strong>${escape(stateText(state[field.entity],field,card.lang))}</strong></button>`).join('')}
    </div>`:''}
    <div class="battery-top">
      <button type="button" class="battery-illustration ${charging?'battery-charging':''} ${status==='on'?'battery-heating':''}" aria-label="${t('Batería')} · ${level===null?t('Sin datos'):escape(pct)}"${infoTarget(sources.level)}>
        <img src="${batteryChassis}" alt="" width="960" height="436">
        <span class="battery-pack"><span class="battery-glow" style="width:${level??0}%"></span>${charging?`<span class="battery-flow" style="animation-delay:-${Date.now()%1800}ms"></span>`:''}</span>
        <strong class="battery-soc" aria-hidden="true">${escape(pct)}</strong>
      </button>
      ${soh!==undefined?`<div class="battery-soh"><ha-icon icon="mdi:heart-pulse"></ha-icon><span>${t('Salud de la batería')}</span><strong>${escape(format(soh,Number.isInteger(soh)?0:1,card.lang)+' %')}</strong></div>`:''}
      ${options.show_preheating===true?`<div class="battery-preheat ${status==='on'?'battery-heat-active':''}"><div><ha-icon icon="mdi:thermometer"></ha-icon><strong>${t('Precalentamiento')}</strong><span role="status">${t(heatLabel)}</span></div><div class="battery-preheat-buttons">${heatButton('start','heat-wave','Iniciar')}${heatButton('stop','stop-circle-outline','Detener')}</div></div>`:''}
    </div>
    ${summary.target!==undefined||summary.energy!==undefined||wait?`<div class="battery-summary">
      ${summary.target!==undefined?`<span>${t('Objetivo de carga')} <strong>${format(summary.target,Number.isInteger(summary.target)?0:1,card.lang)} %</strong> · ${t(summary.source)}</span>`:''}
      ${summary.energy!==undefined?`<span>${t('Tope de energía')} <strong>${format(summary.energy,Number.isInteger(summary.energy)?0:2,card.lang)} kWh</strong></span>`:''}
      ${wait?`<span><ha-icon icon="mdi:timer-outline"></ha-icon>${escape(wait)}</span>`:''}
    </div>`:''}
    ${parkedAt('before_modes')}
    ${block.fields?.length?card.controls(block,true):''}
    ${parkedAt('before_limits')}
    ${limitControls?`<div class="battery-adjustments">
      ${limitControls?`<div class="battery-limits">${renderSection(limitControls)}</div>`:''}
    </div>`:''}
    ${parkedAt('bottom')}
  </div>`;
}

export const batteryStyles=`
.battery-panel{display:grid;gap:8px;padding:4px 12px 10px;container-type:inline-size}
.battery-metrics{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
.battery-metrics>span,.battery-metric,.battery-preheat>div{display:flex;align-items:center;gap:6px}
.battery-panel .battery-metric,.battery-panel .battery-illustration{padding:0;border:0;font:inherit}
.battery-metric{background:transparent;color:inherit;text-align:start}
.battery-panel .battery-metric strong{font-size:20px;line-height:1.15;color:var(--primary-text-color)}
.battery-metric ha-icon{color:var(--primary-color)}
.battery-metrics .battery-connector{font-weight:600}
.battery-panel :is(.battery-metric,.battery-illustration):disabled{opacity:1;cursor:default}
.battery-panel :is(.battery-metric,.battery-illustration):focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
.battery-metrics ha-icon,.battery-preheat ha-icon{--mdc-icon-size:19px}
.battery-metrics small{display:block;color:var(--secondary-text-color)}
.battery-connector,.battery-preheat [role=status]{border:1px solid var(--divider-color);border-radius:20px;padding:3px 8px}
.battery-metrics .battery-connected{border-color:var(--primary-color);color:var(--primary-text-color)}
.battery-connected ha-icon{color:var(--primary-color)}
.battery-summary{display:flex;flex-wrap:wrap;gap:6px 14px;color:var(--secondary-text-color);font-size:12px}
.battery-summary>span{display:inline-flex;align-items:center;flex-wrap:wrap;gap:4px}
.battery-panel .battery-summary strong{color:var(--primary-text-color);font-size:13px;line-height:1.25;font-weight:700}
.battery-summary ha-icon{--mdc-icon-size:16px}
.battery-top{display:grid;align-items:center;gap:8px}
.battery-soh{display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;color:var(--secondary-text-color)}
.battery-soh strong{color:var(--primary-text-color);font-variant-numeric:tabular-nums}
.battery-illustration{display:block;width:100%;position:relative;isolation:isolate;overflow:hidden;border-radius:10px;background:transparent}
.battery-illustration img{display:block;width:100%;height:auto}
.battery-pack{position:absolute;inset:29.5% 22.5% 21.5% 25.1%;clip-path:polygon(7% 0,93% 0,97% 11%,100% 84%,98% 100%,2% 100%,0% 87%,4% 12%);mix-blend-mode:screen}
.battery-glow{display:block;height:100%;background:linear-gradient(90deg,#13de22a6,#09f32ba6 94%,#7dff8d);box-shadow:0 0 12px #56ff60;transition:width .28s}
.battery-glow[style="width:0%"]{box-shadow:none}
.battery-flow{position:absolute;inset:0;pointer-events:none;--flow-color:#6bff7fc9;background:linear-gradient(103deg,transparent 22%,var(--flow-color) 52%,transparent 78%) repeat-x;background-size:33.333% 100%;animation:battery-charge-flow 1800ms linear infinite}
.battery-heating .battery-flow{--flow-color:#ffbd68cb}
.battery-heating .battery-glow{background:linear-gradient(90deg,#ff830066,#ffa126a8 95%,#ffd375);box-shadow:0 0 12px #ffa126}
.battery-heating .battery-soc{color:#ffe1ac}
.battery-soc{position:absolute;inset:0;display:grid;place-items:center;color:white;font-size:clamp(26px,10cqw,52px);text-shadow:0 2px 8px black}
@keyframes battery-charge-flow{from{background-position:0 0}to{background-position:100% 0}}
@media(prefers-reduced-motion:reduce){.battery-glow{transition:none}.battery-flow{display:none}}
.battery-preheat{display:grid;gap:3px;border:1px solid var(--divider-color);border-radius:8px;padding:4px 6px}
.battery-panel .battery-preheat strong{font-size:14px;line-height:1.2}
.battery-preheat ha-icon{--mdc-icon-size:15px}
.battery-preheat>div{flex-wrap:wrap}
.battery-preheat>.battery-preheat-buttons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch}
.battery-preheat [role=status]{font-size:11px;line-height:1.2;padding:2px 6px}
.battery-heat-active{border-color:var(--warning-color,#f79e21)}
.battery-heat-active [role=status]{background:var(--warning-color,#f79e21);color:#231605;border-color:transparent}
.battery-panel button[data-battery-heat]{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:44px;border:1px solid var(--divider-color);border-radius:8px;background:var(--secondary-background-color);color:var(--primary-text-color)}
.battery-panel button[data-battery-heat]{min-height:34px;padding:2px 5px;font-size:12px}
.battery-panel button:disabled{opacity:.48}
.battery-panel .mode-grid{margin:0;padding:0;gap:6px;grid-template-columns:repeat(2,minmax(0,1fr))}
.battery-panel .mode-button{margin:0}
.battery-panel .mode-button small{display:none}
.battery-panel .mode-button:disabled small{display:block}
.battery-adjustments{border-top:1px solid var(--divider-color);padding-top:6px}
.battery-adjustments{display:grid;align-items:center;gap:8px}
.battery-adjustments section>header{padding:2px 0;font-size:14px}
.battery-power{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 8px}
.battery-power>span,.battery-panel .battery-power-reading{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:2px 5px;text-align:start;overflow-wrap:anywhere;min-width:0}
.battery-panel .battery-power-reading{min-height:30px;border:0;background:transparent;color:inherit}
.battery-panel .battery-power-reading:focus-visible{outline:2px solid var(--primary-color);outline-offset:1px}
.battery-panel .battery-power-reading:hover strong{color:var(--primary-color)}
.battery-power small{color:var(--secondary-text-color);font-size:11px;line-height:1.2}
.battery-panel .battery-power strong{font-size:12px;line-height:1.2;text-align:end;flex-shrink:0;max-width:55%;color:var(--primary-text-color)}
.battery-adjustments .charge-limits{margin:0;padding:4px 6px;display:grid;gap:0}
.battery-adjustments .limit-row{margin:0;min-width:0}
.battery-panel .limit-heading strong{font-size:15px;line-height:1.3}
.battery-adjustments .limit-row input{margin:0;min-height:24px}
.battery-adjustments .limit-row+.limit-row{border-top:1px solid var(--divider-color);padding-top:3px}
@container (min-width:440px){.battery-adjustments .charge-limits{grid-template-columns:repeat(auto-fit,minmax(min(100%,110px),1fr));gap:8px}.battery-adjustments .limit-row+.limit-row{border-top:0;padding-top:0}.battery-power{grid-template-columns:repeat(auto-fit,minmax(155px,1fr))}}
@container (min-width:540px){.battery-top:has(.battery-preheat){grid-template-columns:minmax(0,2.6fr) minmax(0,1fr)}}
.parked-consumption{padding:8px;border:1px solid var(--divider-color);border-radius:10px}
.parked-consumption summary{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 12px;cursor:pointer;min-height:32px;padding:4px 2px;font-weight:600}
.parked-consumption summary:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
.parked-summary{color:var(--secondary-text-color);font-size:12px;font-weight:400}
.parked-summary strong{color:var(--primary-text-color);font-size:13px}
.parked-body{display:grid;gap:2px;padding:2px 2px 4px}
.parked-row{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:2px 0;font-size:13px}
.parked-row span{color:var(--secondary-text-color)}
.parked-row strong{color:var(--primary-text-color);font-variant-numeric:tabular-nums;text-align:end}
.parked-daily{margin:8px 0 2px}
.parked-daily figcaption{color:var(--secondary-text-color);font-size:12px;margin-bottom:4px}
.parked-days{display:flex;align-items:flex-end;gap:4px;height:64px}
.parked-day{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:2px}
.parked-bar{display:block;width:100%;max-width:28px;border-radius:3px 3px 0 0;background:var(--primary-color);opacity:.75}
.parked-today .parked-bar{opacity:.35}
.parked-day small{color:var(--secondary-text-color);font-size:10px;line-height:1}
.parked-warning{display:flex;gap:6px;align-items:flex-start;margin:2px 0 6px;color:var(--warning-color,#f59e0b);font-size:12px;line-height:1.4}
.parked-warning ha-icon{flex-shrink:0;--mdc-icon-size:16px}
.parked-note{margin:4px 0 0;color:var(--secondary-text-color);font-size:11px;line-height:1.4}
`;
