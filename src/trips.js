import {escape,format,number} from './core.js';

// Recent trips ("Viajes recientes") is opt-in per Statistics block:
// block.statistics.trips = {enabled, odometer_entity, soc_entity,
// speed_entity, shift_entity, count, days, usable_battery_kwh,
// show_summary, summary_days}. The summary (last `summary_days`,
// 7 by default, or fewer when `days` is smaller) is shown unless
// show_summary is false.
// Integrations rarely expose trip entities, so trips are rebuilt from
// Recorder history: gear D/R -> P segments when a shift entity is
// configured, otherwise odometer increments separated by idle gaps.
// Every figure is optional and omitted when its source is missing,
// never shown as a fictitious zero. The list is limited by how much
// state history Recorder retains.
export function tripOptions(block){
  const options=block?.statistics?.trips;
  return options&&typeof options==='object'&&!Array.isArray(options)?options:{};
}
export function tripsEnabled(block){
  const options=tripOptions(block);
  return options.enabled!==false&&Boolean(options.odometer_entity||options.shift_entity);
}
export function tripCount(block){
  const value=number(tripOptions(block).count);
  return value===null?5:Math.max(1,Math.min(20,Math.round(value)));
}
export function tripDays(block){
  const value=number(tripOptions(block).days);
  return value===null?10:Math.max(1,Math.min(30,Math.round(value)));
}
export function tripSummaryDays(block){
  const value=number(tripOptions(block).summary_days);
  const requested=value===null?7:Math.max(1,Math.min(30,Math.round(value)));
  // The summary can only cover history that was actually loaded.
  return Math.min(requested,tripDays(block));
}
// Summary over every rebuilt trip in the period, not just the visible
// `count`: total distance, trip count, distance-weighted mean
// consumption (estimated energy over the distance with a valid
// consumption figure) and the longest trip. Figures without a source
// stay undefined instead of becoming fictitious zeros.
export function tripsSummary(trips,days=7,now=Date.now()){
  const period=Math.max(1,Math.min(30,Math.round(number(days)??7)));
  const cutoff=now-period*86400000;
  const inPeriod=(trips??[]).filter(trip=>trip.start>=cutoff&&trip.start<=now);
  if(!inPeriod.length)return null;
  const withDistance=inPeriod.filter(trip=>trip.distance>0);
  const withConsumption=withDistance.filter(trip=>Number.isFinite(trip.consumption));
  const consumptionDistance=withConsumption.reduce((sum,trip)=>sum+trip.distance,0);
  return {
    days:period,
    count:inPeriod.length,
    distance:withDistance.length
      ?withDistance.reduce((sum,trip)=>sum+trip.distance,0):undefined,
    distanceUnit:withDistance[0]?.distanceUnit||inPeriod[0].distanceUnit||'km',
    consumption:consumptionDistance>0
      ?withConsumption.reduce((sum,trip)=>sum+trip.consumption*trip.distance,0)/consumptionDistance
      :undefined,
    longest:withDistance.length
      ?withDistance.reduce((best,trip)=>trip.distance>best.distance?trip:best):undefined
  };
}

const tripReadings=rows=>(rows??[]).map(row=>{
  const timestamp=row.lu??row.last_updated;
  return {state:row.s??row.state,time:typeof timestamp==='number'?timestamp*1000:Date.parse(timestamp)};
}).filter(row=>Number.isFinite(row.time)).sort((a,b)=>a.time-b.time);
const tripNumbers=rows=>tripReadings(rows)
  .map(row=>({value:number(row.state),time:row.time}))
  .filter(row=>row.value!==null);
// Last reading at or before `time`, else the first one after it: gear and
// SOC sensors often report the trip boundary a little late.
function tripValueAt(rows,time){
  let before;
  for(const row of rows){
    if(row.time>time)return before??row.value;
    before=row.value;
  }
  return before;
}
const TRIP_DRIVING=['d','r','drive','driving','forward','reverse','sport'];
const TRIP_PARKED=['p','park','parked'];
function tripSegmentsByShift(rows){
  const segments=[];
  let start=null;
  for(const row of tripReadings(rows)){
    const state=String(row.state??'').trim().toLowerCase();
    if(TRIP_DRIVING.includes(state)&&start===null)start=row.time;
    else if(TRIP_PARKED.includes(state)&&start!==null){
      segments.push({start,end:row.time});
      start=null;
    }
  }
  if(start!==null)segments.push({start,end:null,ongoing:true});
  return segments;
}
function tripSegmentsByOdometer(rows){
  // A trip is a run of odometer increments; a gap over 30 minutes
  // between increments means the vehicle was parked in between.
  const readings=tripNumbers(rows);
  const segments=[];
  let current=null,previous=null;
  for(const row of readings){
    if(previous&&row.value>previous.value){
      if(!current||row.time-current.end>30*60000){
        if(current)segments.push(current);
        current={start:previous.time,end:row.time,startValue:previous.value,endValue:row.value};
      }else{
        current.end=row.time;
        current.endValue=row.value;
      }
    }
    if(!previous||row.value>=previous.value)previous=row;
  }
  if(current)segments.push(current);
  return segments;
}
// Brief stops in P (fuel, a gate, dropping someone off) must not split
// one journey into fragments: merge segments separated by up to
// 15 minutes into a single trip spanning the first start to the last end.
function tripMergeSegments(segments){
  const merged=[];
  for(const segment of segments){
    const previous=merged.at(-1);
    if(previous&&previous.end!==null&&previous.end!==undefined
      &&segment.start-previous.end<=15*60000){
      previous.end=segment.end;
      previous.ongoing=!!segment.ongoing;
      if(segment.endValue!==undefined)previous.endValue=segment.endValue;
    }else merged.push({...segment});
  }
  return merged;
}
export function buildTrips(history,options={},units={}){
  const odometer=tripNumbers(history?.[options.odometer_entity]);
  const soc=tripNumbers(history?.[options.soc_entity])
    .filter(row=>row.value>=0&&row.value<=100);
  const speed=tripNumbers(history?.[options.speed_entity])
    .filter(row=>row.value>=0);
  // Odometer segmentation already merges increments up to 30 minutes
  // apart; the 15-minute merge is for gear segments split by brief stops.
  const segments=options.shift_entity
    ?tripMergeSegments(tripSegmentsByShift(history?.[options.shift_entity]))
    :tripSegmentsByOdometer(history?.[options.odometer_entity]);
  const usable=number(options.usable_battery_kwh);
  const trips=segments.map(segment=>{
    const end=segment.end??Math.max(segment.start,
      odometer.at(-1)?.time??segment.start,speed.at(-1)?.time??segment.start);
    const startValue=segment.startValue??(odometer.length?tripValueAt(odometer,segment.start):undefined);
    const endValue=segment.endValue??(odometer.length?tripValueAt(odometer,end):undefined);
    const distance=startValue!==undefined&&endValue!==undefined&&endValue>startValue
      ?endValue-startValue:undefined;
    const speedRows=speed.filter(row=>row.time>=segment.start&&row.time<=end);
    let movingMs=0;
    speedRows.forEach((row,index)=>{
      if(row.value<=0)return;
      const next=speedRows[index+1]?.time??end;
      // Cap each interval: a stale speed reading must not turn a long
      // park into moving time.
      movingMs+=Math.max(0,Math.min(next-row.time,10*60000));
    });
    const socStart=soc.length?tripValueAt(soc,segment.start):undefined;
    const socEnd=soc.length?tripValueAt(soc,end):undefined;
    const socDrop=socStart!==undefined&&socEnd!==undefined&&socStart>socEnd
      ?socStart-socEnd:undefined;
    const consumption=usable!==null&&usable>0&&socDrop!==undefined&&distance>0
      ?socDrop/100*usable/distance*100:undefined;
    return {
      start:segment.start,end,ongoing:!!segment.ongoing,distance,
      distanceUnit:units.odometer||'km',
      movingMinutes:speedRows.length?Math.round(movingMs/60000):undefined,
      maxSpeed:speedRows.length?Math.max(...speedRows.map(row=>row.value)):undefined,
      speedUnit:units.speed||'km/h',
      socStart,socEnd,consumption
    };
  }).filter(trip=>{
    // Drop fragments with neither distance nor movement (e.g. a brief
    // D->P with no odometer delta). Without odometer or speed sources
    // there is no evidence either way, so gear-only trips are kept.
    if(trip.distance>0||trip.movingMinutes>0||trip.maxSpeed>0)return true;
    return !options.odometer_entity&&!options.speed_entity;
  });
  return trips.reverse();
}
function tripDurationText(minutes,lang){
  if(minutes<60)return format(minutes,0,lang)+' min';
  const rest=minutes%60;
  return format(Math.floor(minutes/60),0,lang)+' h'+(rest?' '+format(rest,0,lang)+' min':'');
}
export function renderRecentTrips(card,block){
  if(!tripsEnabled(block))return '';
  const entry=card._recentTrips?.get(block.id);
  const timeZone=card._hass?.config?.time_zone;
  const date=new Intl.DateTimeFormat(card.lang,{timeZone,weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  const trips=(entry?.trips??[]).slice(0,tripCount(block));
  const pct=value=>format(value,Number.isInteger(value)?0:1,card.lang)+' %';
  // Same structure and palette as Recent charges: bold date on the
  // left with a muted detail line under it, main figure on the right
  // with a coloured secondary line under it (green, like solar
  // savings), same spacing, separators and typography.
  const rows=trips.map(trip=>{
    const details=[
      trip.distance!==undefined?format(trip.distance,1,card.lang)+' '+trip.distanceUnit:'',
      trip.movingMinutes!==undefined?tripDurationText(trip.movingMinutes,card.lang)+' '+card.t('en movimiento'):'',
      trip.maxSpeed!==undefined?format(trip.maxSpeed,0,card.lang)+' '+trip.speedUnit+' max':''
    ].filter(Boolean).join(' · ');
    const consumption=trip.consumption!==undefined
      ?format(trip.consumption,1,card.lang)+' kWh/100 '+trip.distanceUnit:'';
    const soc=trip.socStart!==undefined&&trip.socEnd!==undefined
      ?pct(trip.socStart)+' → '+pct(trip.socEnd):'';
    return `<li><div><b>${escape(date.format(trip.start))}</b>${details?`<small>${escape(details)}</small>`:''}</div><div class="ve-recent-amount"><b>${escape(consumption)}</b>${soc?`<small class="ve-trip-soc">${escape(soc)}</small>`:''}</div></li>`;
  }).join('');
  const summary=tripOptions(block).show_summary===false
    ?null:tripsSummary(entry?.trips??[],tripSummaryDays(block));
  const shortDate=new Intl.DateTimeFormat(card.lang,{timeZone,weekday:'short',day:'numeric',month:'short'});
  const summaryTitle=summary
    ?(summary.days===1?card.t('Resumen · último día')
      :card.t('Resumen · últimos {days} días').replace('{days}',format(summary.days,0,card.lang))):'';
  const summaryCells=summary?[
    summary.distance!==undefined
      ?`<div><dt>${escape(card.t('Distancia total'))}</dt><dd>${escape(format(summary.distance,1,card.lang)+' '+summary.distanceUnit)}</dd></div>`:'',
    `<div><dt>${escape(card.t('Número de viajes'))}</dt><dd>${escape(format(summary.count,0,card.lang))}</dd></div>`,
    summary.consumption!==undefined
      ?`<div><dt>${escape(card.t('Consumo medio'))}</dt><dd>${escape(format(summary.consumption,1,card.lang)+' kWh/100 '+summary.distanceUnit)}</dd></div>`:'',
    summary.longest
      ?`<div><dt>${escape(card.t('Viaje más largo'))}</dt><dd>${escape(format(summary.longest.distance,1,card.lang)+' '+summary.distanceUnit)}<small>${escape(shortDate.format(summary.longest.start))}</small></dd></div>`:''
  ].filter(Boolean).join(''):'';
  const summaryHtml=summary
    ?`<div class="ve-trip-summary"><p class="ve-trip-summary-title">${escape(summaryTitle)}</p><dl>${summaryCells}</dl></div>`:'';
  const message=entry?.loading?'Cargando viajes…':entry?.error?'Viajes no disponibles.':'No hay viajes en este periodo.';
  const last=trips[0];
  const lastSummary=last?[card.t('Último viaje'),date.format(last.start),
    last.distance!==undefined?format(last.distance,1,card.lang)+' '+last.distanceUnit:''].filter(Boolean).join(' · '):'';
  return `<style>
    .ve-recent-trips{margin:8px 12px;padding:8px;border:1px solid var(--divider-color);border-radius:10px}
    .ve-recent-trips .ve-recent-amount{text-align:end;white-space:nowrap;flex-shrink:0}
    .ve-recent-trips>summary{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 12px;cursor:pointer;min-height:32px;padding:4px 2px}
    .ve-recent-trips>summary:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
    .ve-trip-last{color:var(--secondary-text-color);font-size:12px}
    .ve-recent-trips .ve-trip-soc{color:var(--success-color,#43a047)}
    .ve-recent-trips h3,.ve-recent-trips ul{margin:0;padding:0}
    .ve-recent-trips h3{font-size:1em}
    .ve-recent-trips li{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--divider-color);list-style:none}
    .ve-recent-trips li:last-child{border-bottom:0;padding-bottom:0}
    .ve-recent-trips small{display:block;color:var(--secondary-text-color);margin-top:1px;line-height:1.25}
    .ve-trip-note{margin:6px 0 0;color:var(--secondary-text-color);font-size:11px;line-height:1.4}
    .ve-trip-summary{padding:2px 2px 8px;border-bottom:1px solid var(--divider-color);margin-bottom:2px}
    .ve-trip-summary-title{margin:0 0 6px;font-size:12px;font-weight:600;color:var(--secondary-text-color)}
    .ve-trip-summary dl{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;margin:0}
    .ve-trip-summary dt{color:var(--secondary-text-color);font-size:11px;line-height:1.25}
    .ve-trip-summary dd{margin:1px 0 0;font-size:15px;font-weight:700;white-space:nowrap}
    .ve-trip-summary dd small{font-weight:400}
  </style><details class="ve-recent-trips" data-recent-trips="${escape(block.id)}"${card._recentTripsOpen?.has(block.id)?' open':''}><summary><h3>${escape(card.t('Viajes recientes'))}</h3>${lastSummary?`<span class="ve-trip-last">${escape(lastSummary)}</span>`:''}</summary>
    ${summaryHtml}
    ${rows?`<ul>${rows}</ul>`:`<small role="status">${escape(card.t(message))}</small>`}
    ${(trips.some(trip=>trip.consumption!==undefined)||summary?.consumption!==undefined)?`<p class="ve-trip-note">${escape(card.t('Consumo estimado según la caída de batería.'))}</p>`:''}</details>`;
}
