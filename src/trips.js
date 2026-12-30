import {escape,format,number} from './core.js';

// Recent trips ("Viajes recientes") is opt-in per Statistics block:
// block.statistics.trips = {enabled, odometer_entity, soc_entity,
// speed_entity, shift_entity, latitude_entity, longitude_entity,
// location_entity, count, days, usable_battery_kwh, show_summary,
// summary_days, show_day_picker}. The optional route entities add a per-trip route
// map: separate latitude/longitude sensors are preferred, because
// Recorder keeps their numeric state history, while a
// device_tracker's latitude/longitude attributes are not recorded
// by every integration (XPengTK, for one, only records its
// home/not_home state changes, so its tracker history has no
// positions at all). location_entity remains as a fallback for
// trackers whose attributes do reach Recorder. The summary (last `summary_days`,
// 7 by default, or fewer when `days` is smaller) is shown unless
// show_summary is false. Unless show_day_picker is false, the section
// also offers a date picker to look at one calendar day (in the Home
// Assistant time zone) instead of the last configured days; the chosen
// day is view state only and is never saved in the configuration.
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
  return summarizeTrips(inPeriod,period);
}
function summarizeTrips(inPeriod,days){
  if(!inPeriod.length)return null;
  const withDistance=inPeriod.filter(trip=>trip.distance>0);
  const withConsumption=withDistance.filter(trip=>Number.isFinite(trip.consumption));
  const consumptionDistance=withConsumption.reduce((sum,trip)=>sum+trip.distance,0);
  return {
    days,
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

// --- One calendar day ------------------------------------------------
// The day picker looks at a single calendar day in the Home Assistant
// time zone. A trip belongs to the day it started, the same rule the
// list and the period summary already use.
export function tripDayPickerEnabled(block){
  return tripOptions(block).show_day_picker!==false;
}
const tripDayParts=(time,timeZone)=>new Intl.DateTimeFormat('en-CA',{
  timeZone,year:'numeric',month:'2-digit',day:'2-digit',
  hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
}).formatToParts(new Date(time)).reduce((out,part)=>({...out,[part.type]:part.value}),{});
export function tripLocalDate(time=Date.now(),timeZone){
  const parts=tripDayParts(time,timeZone);
  return `${parts.year}-${parts.month}-${parts.day}`;
}
// Midnight at the start of a YYYY-MM-DD date in `timeZone`, as a UTC
// timestamp. The offset is derived from the zone itself and refined
// once, which also lands correctly on DST transition days.
function tripDayStart(year,month,day,timeZone){
  let guess=Date.UTC(year,month-1,day);
  for(let attempt=0;attempt<3;attempt++){
    const parts=tripDayParts(guess,timeZone);
    const asUtc=Date.UTC(+parts.year,+parts.month-1,+parts.day,
      +parts.hour,+parts.minute,+parts.second);
    const next=Date.UTC(year,month-1,day)-(asUtc-guess);
    if(next===guess)break;
    guess=next;
  }
  return guess;
}
export function tripDayWindow(value,timeZone){
  const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value??''));
  if(!match)return null;
  const [,year,month,day]=match.map(Number);
  const check=new Date(Date.UTC(year,month-1,day));
  if(check.getUTCFullYear()!==year||check.getUTCMonth()!==month-1
    ||check.getUTCDate()!==day)return null;
  const start=tripDayStart(year,month,day,timeZone);
  const next=new Date(Date.UTC(year,month-1,day+1));
  const end=tripDayStart(next.getUTCFullYear(),next.getUTCMonth()+1,
    next.getUTCDate(),timeZone);
  return {date:value,start,end};
}
// A picker value is only accepted when it is a real date that is not
// in the future in the Home Assistant time zone.
export function validTripDay(value,timeZone,now=Date.now()){
  const window=tripDayWindow(value,timeZone);
  if(!window||value>tripLocalDate(now,timeZone))return null;
  return window;
}
export function tripsForDay(trips,window){
  if(!window)return [];
  return (trips??[]).filter(trip=>trip.start>=window.start&&trip.start<window.end);
}
export function tripsDaySummary(trips){
  return summarizeTrips(trips??[],1);
}
// Cache identity for one looked-up day: the day, the zone and every
// configuration value that changes the rebuilt trips.
export function tripDayCacheKey(block,date,timeZone){
  const options=tripOptions(block);
  return JSON.stringify([block.id,date,timeZone??'',
    options.odometer_entity,options.soc_entity,options.speed_entity,
    options.shift_entity,options.usable_battery_kwh]);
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
        current={start:previous.time,end:row.time,startValue:previous.value,
          endValue:row.value,firstTime:row.time,previousTime:previous.time};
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
// Odometer-only boundaries are estimates, and sparse polling makes
// the naive ones wrong: the reading before the first increment can
// be the history window seed hours earlier, or the last poll before
// a long park, so the trip appeared to start long before departure
// (issue #23: a 09:00 departure shown at 07:00). Cars that poll
// every ~10 minutes while driving and stay silent parked leave a
// clear signature instead: activity (odometer, SOC or speed
// readings) resumes after a long silence shortly before the first
// increment. That wake-up reading is the honest start estimate.
// Without such a burst, the start is never claimed earlier than
// 30 minutes before the first increment. The end extends to the
// last moving speed reading shortly after the last increment,
// because the final poll can precede arrival by one interval.
function tripRefineOdometerSegments(segments,activity,speed){
  const times=[...new Set(activity.map(row=>row.time))].sort((a,b)=>a-b);
  return segments.map((segment,index)=>{
    const first=segment.firstTime??segment.start;
    let start=segment.start;
    let burst=null;
    for(let i=0;i<times.length;i++){
      if(times[i]>first)break;
      if(i>0&&times[i]-times[i-1]>20*60000)burst=times[i];
    }
    const previousEnd=segments[index-1]?.end??-Infinity;
    if(burst!==null&&burst>=first-45*60000&&burst>previousEnd)start=burst;
    else if(first-start>30*60000)start=first;
    let end=segment.end;
    const nextFirst=segments[index+1]?.firstTime??Infinity;
    for(const row of speed){
      if(row.value<=0||row.time<=end)continue;
      if(row.time>segment.end+20*60000||row.time>=nextFirst)break;
      if(row.time-end>20*60000)break;
      end=row.time;
    }
    return {...segment,start,end};
  });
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
    :tripRefineOdometerSegments(
      tripSegmentsByOdometer(history?.[options.odometer_entity]),
      [...odometer,...soc,...speed],speed);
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
// --- Trip route map -------------------------------------------------
// The route is rebuilt on demand from position history in the trip
// window. Two sources, in priority order:
// 1. latitude_entity + longitude_entity: numeric sensors whose
//    state history Recorder keeps. Their readings are paired by
//    time, carrying each sensor's last known value forward to the
//    other sensor's timestamps (Home Assistant states are piecewise
//    constant, so that is exactly what each sensor reported then).
// 2. location_entity: a device_tracker/person whose
//    latitude/longitude attributes reach Recorder. Home Assistant's
//    history/history_during_period with minimal_response and
//    significant_changes_only:false returns compressed rows
//    {s, a, lu} where `a` carries the attributes; the attributes may
//    only be present when they change, so the last known
//    latitude/longitude is carried forward across rows. Full rows
//    ({state, attributes, last_updated}) are accepted too.
// Coordinates only ever live in memory for rendering: they are
// never stored in the configuration or exported.
export function tripRouteSource(options={}){
  if(options.latitude_entity&&options.longitude_entity)
    return {kind:'coordinates',
      latitude:options.latitude_entity,longitude:options.longitude_entity};
  if(options.location_entity)
    return {kind:'tracker',location:options.location_entity};
  return null;
}
export function tripRouteKey(blockId,source,trip){
  const id=typeof source==='string'?source
    :source?.kind==='coordinates'?source.latitude+'+'+source.longitude
    :source?.location??'';
  return [blockId,id,trip?.start,trip?.end].join('|');
}
const routeDistanceM=(a,b)=>{
  const lat=(a.lat+b.lat)/2*Math.PI/180;
  const dx=(b.lon-a.lon)*Math.cos(lat)*111320;
  const dy=(b.lat-a.lat)*110540;
  return Math.hypot(dx,dy);
};
export function routePointsFromHistory(rows,window={}){
  const start=window.start??-Infinity,end=window.end??Infinity;
  const margin=window.marginMs??15*60000;
  let lat=null,lon=null;
  const all=[];
  const sorted=[...(rows??[])].map(row=>{
    const timestamp=row.lu??row.last_updated??row.lc??row.last_changed;
    return {row,time:typeof timestamp==='number'?timestamp*1000:Date.parse(timestamp)};
  }).filter(item=>Number.isFinite(item.time)).sort((a,b)=>a.time-b.time);
  for(const {row,time} of sorted){
    const attributes=row.a??row.attributes;
    if(attributes&&typeof attributes==='object'){
      const nextLat=number(attributes.latitude),nextLon=number(attributes.longitude);
      if(nextLat!==null)lat=nextLat;
      if(nextLon!==null)lon=nextLon;
    }
    if(lat===null||lon===null)continue;
    if(lat<-90||lat>90||lon<-180||lon>180)continue;
    all.push({lat,lon,time});
  }
  return cleanRoutePoints(all,{start,end,margin});
}
// Pair the latitude and longitude sensor histories by time: at every
// timestamp where either sensor reported, the point uses that
// reading plus the other sensor's last known value. A lone latitude
// or longitude sensor yields no route at all.
export function routePointsFromCoordinateHistory(latitudeRows,longitudeRows,window={}){
  const latitudes=tripNumbers(latitudeRows)
    .filter(row=>row.value>=-90&&row.value<=90);
  const longitudes=tripNumbers(longitudeRows)
    .filter(row=>row.value>=-180&&row.value<=180);
  if(!latitudes.length||!longitudes.length)return [];
  const all=[];
  let lat=null,lon=null,latIndex=0,lonIndex=0;
  while(latIndex<latitudes.length||lonIndex<longitudes.length){
    const nextLat=latitudes[latIndex],nextLon=longitudes[lonIndex];
    const time=Math.min(nextLat?.time??Infinity,nextLon?.time??Infinity);
    while(latitudes[latIndex]?.time===time)lat=latitudes[latIndex++].value;
    while(longitudes[lonIndex]?.time===time)lon=longitudes[lonIndex++].value;
    if(lat!==null&&lon!==null)all.push({lat,lon,time});
  }
  return cleanRoutePoints(all,window);
}
function cleanRoutePoints(all,window={}){
  const start=window.start??-Infinity,end=window.end??Infinity;
  const margin=window.marginMs??15*60000;
  // Points inside the trip, plus the nearest known position just
  // before the start and just after the end (integrations report
  // sparsely, so the exact boundary rarely has its own reading).
  const before=all.filter(point=>point.time<start&&point.time>=start-margin).at(-1);
  const inside=all.filter(point=>point.time>=start&&point.time<=end);
  const after=all.find(point=>point.time>end&&point.time<=end+margin);
  const selected=[before,...inside,after].filter(Boolean);
  // Drop a lone GPS jump far from both neighbours: it would wreck
  // the zoom even though the vehicle never went there.
  const cleaned=selected.filter((point,index)=>{
    const previous=selected[index-1],next=selected[index+1];
    if(!previous||!next)return true;
    const legs=routeDistanceM(previous,point)+routeDistanceM(point,next);
    return !(legs>3*routeDistanceM(previous,next)+5000
      &&routeDistanceM(previous,point)>2500&&routeDistanceM(point,next)>2500);
  });
  // Consecutive duplicates (parked readings) add nothing.
  return cleaned.filter((point,index)=>
    index===0||routeDistanceM(cleaned[index-1],point)>2);
}
// Douglas-Peucker simplification in local metres, with a growing
// tolerance until the route fits `maxPoints`; a plain stride is the
// last resort for pathological tracks. Endpoints always survive.
export function decimateRoutePoints(points,maxPoints=500){
  const list=[...(points??[])];
  if(list.length<=maxPoints)return list;
  const meanLat=list.reduce((sum,point)=>sum+point.lat,0)/list.length;
  const projected=list.map(point=>({
    point,
    x:point.lon*Math.cos(meanLat*Math.PI/180)*111320,
    y:point.lat*110540
  }));
  const simplify=epsilon=>{
    const keep=new Array(projected.length).fill(false);
    keep[0]=keep[projected.length-1]=true;
    const stack=[[0,projected.length-1]];
    while(stack.length){
      const [first,last]=stack.pop();
      const a=projected[first],b=projected[last];
      const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1;
      let worst=-1,worstDistance=epsilon;
      for(let index=first+1;index<last;index++){
        const item=projected[index];
        const distance=Math.abs(dy*item.x-dx*item.y+b.x*a.y-b.y*a.x)/length;
        if(distance>worstDistance){worstDistance=distance;worst=index;}
      }
      if(worst>0){keep[worst]=true;stack.push([first,worst],[worst,last]);}
    }
    return projected.filter((_,index)=>keep[index]).map(item=>item.point);
  };
  for(let epsilon=5;epsilon<=5120;epsilon*=2){
    const simplified=simplify(epsilon);
    if(simplified.length<=maxPoints)return simplified;
  }
  const stride=Math.ceil(list.length/maxPoints);
  const sampled=list.filter((_,index)=>index%stride===0);
  if(sampled.at(-1)!==list.at(-1))sampled.push(list.at(-1));
  return sampled;
}
// Web Mercator layout for an OpenTopoMap tile backdrop with an SVG
// route on top. No map library, no API key: OpenTopoMap allows
// embedding its tiles (CC-BY-SA, attribution below, subdomains
// a/b/c, zoom up to 17), unlike tile.openstreetmap.org, whose tile
// usage policy blocks this use with 403s, and CARTO, whose basemaps
// now need an API key. The tiles are plain <image> elements inside
// the SVG, so when they cannot load (no internet, provider error)
// each failed tile is removed and the route still renders over the
// neutral background. Zoom is the largest integer level whose
// bounds fit the viewport with padding, capped at the provider's
// maximum and so the tile count stays small.
export const ROUTE_MAP_MIN_ZOOM=2,ROUTE_MAP_MAX_ZOOM=17;
export const ROUTE_MAP_MODAL_WIDTH=960,ROUTE_MAP_MODAL_HEIGHT=600;
const clampRouteMapZoom=zoom=>Math.max(ROUTE_MAP_MIN_ZOOM,
  Math.min(ROUTE_MAP_MAX_ZOOM,Math.round(zoom)));
// A map view is an integer tile zoom plus the viewport centre in
// normalised Web Mercator coordinates (0..1 across the world). The
// centre is clamped so the viewport never leaves the world: panning
// stops at the edges instead of wandering into empty space.
export function clampRouteMapView(view,width=ROUTE_MAP_MODAL_WIDTH,height=ROUTE_MAP_MODAL_HEIGHT){
  const zoom=clampRouteMapZoom(view?.zoom??ROUTE_MAP_MIN_ZOOM);
  const world=256*2**zoom;
  const clampAxis=(value,half)=>{
    const margin=Math.min(half/world,0.5);
    return Math.max(margin,Math.min(1-margin,Number.isFinite(value)?value:0.5));
  };
  return {zoom,center:{x:clampAxis(view?.center?.x,width/2),
    y:clampAxis(view?.center?.y,height/2)}};
}
// Zoom by whole tile levels around an anchor point in viewport
// pixels (the cursor, the pinch midpoint, or the centre for the
// +/− buttons), keeping the anchored place under the anchor.
export function zoomRouteMapView(view,delta,width=ROUTE_MAP_MODAL_WIDTH,height=ROUTE_MAP_MODAL_HEIGHT,anchor){
  const current=clampRouteMapView(view,width,height);
  const zoom=clampRouteMapZoom(current.zoom+delta);
  if(zoom===current.zoom)return current;
  const point=anchor??{x:width/2,y:height/2};
  const before=256*2**current.zoom,after=256*2**zoom;
  const norm={x:current.center.x+(point.x-width/2)/before,
    y:current.center.y+(point.y-height/2)/before};
  return clampRouteMapView({zoom,center:{
    x:norm.x-(point.x-width/2)/after,
    y:norm.y-(point.y-height/2)/after}},width,height);
}
// Pan by a drag delta in viewport pixels: the map follows the
// pointer, so the centre moves the opposite way, bounded by
// clampRouteMapView.
export function panRouteMapView(view,dx,dy,width=ROUTE_MAP_MODAL_WIDTH,height=ROUTE_MAP_MODAL_HEIGHT){
  const current=clampRouteMapView(view,width,height);
  const world=256*2**current.zoom;
  return clampRouteMapView({zoom:current.zoom,center:{
    x:current.center.x-dx/world,y:current.center.y-dy/world}},width,height);
}
export function routeMapLayout(points,options={}){
  const width=options.width??640,height=options.height??360,padding=options.padding??28;
  const list=(points??[]).filter(point=>Number.isFinite(point?.lat)&&Number.isFinite(point?.lon));
  if(list.length<2)return null;
  const project=point=>{
    const lat=Math.max(-85.0511,Math.min(85.0511,point.lat))*Math.PI/180;
    return {x:(point.lon+180)/360,y:(1-Math.asinh(Math.tan(lat))/Math.PI)/2};
  };
  const projected=list.map(project);
  const minX=Math.min(...projected.map(p=>p.x)),maxX=Math.max(...projected.map(p=>p.x));
  const minY=Math.min(...projected.map(p=>p.y)),maxY=Math.max(...projected.map(p=>p.y));
  const boundsCenter={x:(minX+maxX)/2,y:(minY+maxY)/2};
  const tilesFor=(zoom,center)=>{
    const world=256*2**zoom;
    const originX=center.x*world-width/2,originY=center.y*world-height/2;
    const tileX0=Math.floor(originX/256),tileX1=Math.floor((originX+width-1)/256);
    const tileY0=Math.max(0,Math.floor(originY/256));
    const tileY1=Math.min(2**zoom-1,Math.floor((originY+height-1)/256));
    const tiles=[];
    for(let ty=tileY0;ty<=tileY1;ty++)for(let tx=tileX0;tx<=tileX1;tx++){
      const wrapped=((tx%2**zoom)+2**zoom)%2**zoom;
      tiles.push({x:wrapped,y:ty,left:tx*256-originX,top:ty*256-originY,
        url:`https://${'abc'[(wrapped+ty)%3]}.tile.opentopomap.org/${zoom}/${wrapped}/${ty}.png`});
    }
    return tiles;
  };
  let view;
  if(Number.isFinite(options.zoom)){
    // Explicit view (the enlarged modal): tiles are recalculated
    // for exactly this zoom and centre.
    view=clampRouteMapView({zoom:options.zoom,center:options.center??boundsCenter},
      width,height);
  }else{
    // Fit the whole route: largest zoom whose bounds fit with
    // padding and whose tile count stays capped.
    view={zoom:ROUTE_MAP_MIN_ZOOM,center:boundsCenter};
    for(let candidate=ROUTE_MAP_MAX_ZOOM;candidate>=ROUTE_MAP_MIN_ZOOM;candidate--){
      const world=256*2**candidate;
      if((maxX-minX)*world>width-2*padding||(maxY-minY)*world>height-2*padding)continue;
      const fitted=clampRouteMapView({zoom:candidate,center:boundsCenter},width,height);
      if(tilesFor(fitted.zoom,fitted.center).length>30)continue;
      view=fitted;
      break;
    }
    view=clampRouteMapView(view,width,height);
  }
  const {zoom,center}=view;
  const world=256*2**zoom;
  const originX=center.x*world-width/2,originY=center.y*world-height/2;
  const pixels=projected.map(p=>({x:p.x*world-originX,y:p.y*world-originY}));
  return {zoom,center,width,height,tiles:tilesFor(zoom,center),
    points:pixels,start:pixels[0],end:pixels.at(-1)};
}
// One SVG map for both the inline route and the enlarged modal.
// Exported so the card can redraw just the modal map while zooming
// or panning, without a full re-render losing the gesture.
export function routeMapSvg(card,points,view,width,height){
  const layout=routeMapLayout(points??[],
    view?{width,height,zoom:view.zoom,center:view.center}:{width,height});
  if(!layout)return '';
  const round=value=>Math.round(value*10)/10;
  const tiles=layout.tiles.map(tile=>
    `<image class="ve-trip-route-tile" href="${escape(tile.url)}" x="${round(tile.left)}" y="${round(tile.top)}" width="256" height="256" preserveAspectRatio="none"/>`).join('');
  const line=layout.points.map(point=>`${round(point.x)},${round(point.y)}`).join(' ');
  return `<svg viewBox="0 0 ${layout.width} ${layout.height}" role="img" aria-label="${escape(card.t('Mapa de la ruta del viaje'))}">
      <rect width="${layout.width}" height="${layout.height}" class="ve-trip-route-bg"/>
      ${tiles}
      <polyline points="${line}" class="ve-trip-route-casing"/>
      <polyline points="${line}" class="ve-trip-route-line"/>
      <circle cx="${round(layout.start.x)}" cy="${round(layout.start.y)}" r="7" class="ve-trip-route-start"/>
      <circle cx="${round(layout.end.x)}" cy="${round(layout.end.y)}" r="7" class="ve-trip-route-end"/>
    </svg>`;
}
function routeMapMeta(card){
  return `<div class="ve-trip-route-meta">
      <span><i class="ve-trip-route-dot ve-trip-route-dot-start"></i>${escape(card.t('Inicio de la ruta'))} · <i class="ve-trip-route-dot ve-trip-route-dot-end"></i>${escape(card.t('Fin de la ruta'))}</span>
      <span>Map data <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>, SRTM · Map style <a href="https://opentopomap.org" target="_blank" rel="noopener noreferrer">© OpenTopoMap</a> (CC-BY-SA)</span>
    </div>`;
}
function renderTripRoute(card,block,trip){
  const options=tripOptions(block);
  const entry=card._tripRoutes?.get(tripRouteKey(block.id,tripRouteSource(options),trip));
  if(!entry||entry.loading)
    return `<p class="ve-trip-route-status" role="status">${escape(card.t('Cargando ruta…'))}</p>`;
  if(entry.error)
    return `<p class="ve-trip-route-status" role="status">${escape(card.t('Ruta no disponible.'))}</p>`;
  if(!routeMapLayout(entry.points??[]))
    return `<p class="ve-trip-route-status" role="status">${escape(card.t('Sin datos de ubicación para este viaje.'))}</p>`;
  // The inline map is the trigger for the enlarged modal; the meta
  // line (with its attribution links) stays outside the button.
  return `<div class="ve-trip-route">
    <button type="button" class="ve-trip-route-map-button" data-trip-route-map="${escape(block.id)}" data-trip-start="${trip.start}" aria-label="${escape(card.t('Ampliar mapa de la ruta'))}" title="${escape(card.t('Ampliar mapa de la ruta'))}">${routeMapSvg(card,entry.points,null,640,360)}</button>
    ${routeMapMeta(card)}
  </div>`;
}
// Enlarged route map. The modal state (trip snapshot, already
// loaded points and the zoom/pan view) lives on the card, so
// sensor re-renders reproduce it exactly instead of closing it or
// resetting the view, and opening it never re-requests history.
function renderTripRouteModal(card,block,date){
  const modal=card._tripRouteModal;
  if(!modal||modal.blockId!==block.id)return '';
  const view=clampRouteMapView(modal.view,ROUTE_MAP_MODAL_WIDTH,ROUTE_MAP_MODAL_HEIGHT);
  const title=[date.format(modal.start),
    modal.distance!==undefined
      ?format(modal.distance,1,card.lang)+' '+modal.distanceUnit:''].filter(Boolean).join(' · ');
  return `<div class="ve-trip-route-backdrop" data-trip-route-modal="${escape(block.id)}">
    <div class="ve-trip-route-dialog" role="dialog" aria-modal="true" aria-label="${escape(card.t('Mapa de la ruta del viaje'))}">
      <div class="ve-trip-route-dialog-head">
        <b>${escape(title)}</b>
        <button type="button" class="ve-trip-route-icon-button ve-trip-route-close" data-trip-route-close aria-label="${escape(card.t('Cerrar'))}" title="${escape(card.t('Cerrar'))}"><ha-icon icon="mdi:close" aria-hidden="true"></ha-icon></button>
      </div>
      <div class="ve-trip-route-modal-map" data-trip-route-modal-map>
        ${routeMapSvg(card,modal.points,view,ROUTE_MAP_MODAL_WIDTH,ROUTE_MAP_MODAL_HEIGHT)}
        <div class="ve-trip-route-zoom">
          <button type="button" class="ve-trip-route-icon-button" data-trip-route-zoom="1" aria-label="${escape(card.t('Acercar'))}" title="${escape(card.t('Acercar'))}"${view.zoom>=ROUTE_MAP_MAX_ZOOM?' disabled':''}><ha-icon icon="mdi:plus" aria-hidden="true"></ha-icon></button>
          <button type="button" class="ve-trip-route-icon-button" data-trip-route-zoom="-1" aria-label="${escape(card.t('Alejar'))}" title="${escape(card.t('Alejar'))}"${view.zoom<=ROUTE_MAP_MIN_ZOOM?' disabled':''}><ha-icon icon="mdi:minus" aria-hidden="true"></ha-icon></button>
        </div>
      </div>
      ${routeMapMeta(card)}
      <p class="ve-trip-route-hint">${escape(card.t('Arrastra para desplazar · rueda o pellizco para acercar'))}</p>
    </div>
  </div>`;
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
  // One chosen calendar day replaces the last-days list; the choice
  // is view state on the card, never part of the configuration.
  const dayPicker=tripDayPickerEnabled(block);
  const selected=dayPicker?card._tripDaySelected?.get(block.id):undefined;
  const dayWindow=selected?validTripDay(selected,timeZone):null;
  const dayEntry=dayWindow
    ?card._tripDays?.get(tripDayCacheKey(block,dayWindow.date,timeZone)):undefined;
  const trips=dayWindow?(dayEntry?.trips??[])
    :(entry?.trips??[]).slice(0,tripCount(block));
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
    // Optional route map: only with a configured route source
    // (latitude/longitude sensors, or a location entity), toggled
    // per trip and kept open across sensor updates.
    const routeOpen=Boolean(tripRouteSource(tripOptions(block)))
      &&card._tripRouteOpen?.get(block.id)===trip.start;
    const routeButton=tripRouteSource(tripOptions(block))
      ?`<button type="button" class="ve-trip-route-button" data-trip-route="${escape(block.id)}" data-trip-start="${trip.start}" aria-expanded="${routeOpen}"><ha-icon icon="mdi:map-marker-path" aria-hidden="true"></ha-icon><span>${escape(card.t(routeOpen?'Ocultar ruta':'Ver ruta'))}</span></button>`:'';
    return `<li><div class="ve-trip-row"><div><b>${escape(date.format(trip.start))}</b>${details?`<small>${escape(details)}</small>`:''}${routeButton}</div><div class="ve-recent-amount"><b>${escape(consumption)}</b>${soc?`<small class="ve-trip-soc">${escape(soc)}</small>`:''}</div></div>${routeOpen?renderTripRoute(card,block,trip):''}</li>`;
  }).join('');
  const summary=tripOptions(block).show_summary===false?null
    :dayWindow?tripsDaySummary(trips)
    :tripsSummary(entry?.trips??[],tripSummaryDays(block));
  const shortDate=new Intl.DateTimeFormat(card.lang,{timeZone,weekday:'short',day:'numeric',month:'short'});
  const dayDate=new Intl.DateTimeFormat(card.lang,{timeZone,weekday:'short',day:'numeric',month:'short',year:'numeric'});
  const summaryTitle=summary
    ?(dayWindow?card.t('Resumen del día')+' · '+dayDate.format(dayWindow.start)
      :summary.days===1?card.t('Resumen · último día')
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
  const message=dayWindow
    ?(!dayEntry||dayEntry.loading?'Cargando viajes…'
      :dayEntry.error?'Viajes no disponibles.':'No hay viajes en este día.')
    :entry?.loading?'Cargando viajes…':entry?.error?'Viajes no disponibles.':'No hay viajes en este periodo.';
  const last=dayWindow?undefined:(entry?.trips??[])[0];
  const lastSummary=dayWindow?dayDate.format(dayWindow.start)
    :last?[card.t('Último viaje'),date.format(last.start),
    last.distance!==undefined?format(last.distance,1,card.lang)+' '+last.distanceUnit:''].filter(Boolean).join(' · '):'';
  const draft=card._tripDayDrafts?.get(block.id);
  const pickerHtml=dayPicker?`<div class="ve-trip-day-picker">
      <label>${escape(card.t('Buscar un día'))}<input type="date" data-trip-day="${escape(block.id)}" max="${tripLocalDate(Date.now(),timeZone)}" value="${escape(draft??dayWindow?.date??'')}"></label>
      ${dayWindow?`<button type="button" class="ve-trip-day-clear" data-trip-day-clear="${escape(block.id)}">${escape(card.t('Últimos días'))}</button>`:''}
    </div>`:'';
  return `<style>
    .ve-recent-trips{margin:8px 12px;padding:8px;border:1px solid var(--divider-color);border-radius:10px}
    .ve-recent-trips .ve-recent-amount{text-align:end;white-space:nowrap;flex-shrink:0}
    .ve-recent-trips>summary{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 12px;cursor:pointer;min-height:32px;padding:4px 2px}
    .ve-recent-trips>summary:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
    .ve-trip-last{color:var(--secondary-text-color);font-size:12px}
    .ve-recent-trips .ve-trip-soc{color:var(--success-color,#43a047)}
    .ve-recent-trips h3,.ve-recent-trips ul{margin:0;padding:0}
    .ve-recent-trips h3{font-size:1em}
    .ve-recent-trips li{padding:5px 0;border-bottom:1px solid var(--divider-color);list-style:none}
    .ve-trip-row{display:flex;justify-content:space-between;align-items:center;gap:8px}
    .ve-recent-trips .ve-trip-route-button{display:inline-flex;align-items:center;gap:5px;font:inherit;font-size:12px;color:var(--primary-color);background:transparent;border:1px solid var(--divider-color);border-radius:999px;padding:2px 10px;min-height:32px;margin-top:4px;cursor:pointer}
    .ve-recent-trips .ve-trip-route-button ha-icon{--mdc-icon-size:16px;flex-shrink:0}
    .ve-recent-trips .ve-trip-route-button:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
    .ve-trip-route{margin-top:6px}
    .ve-trip-route svg{display:block;width:100%;height:auto;border:1px solid var(--divider-color);border-radius:8px;background:var(--secondary-background-color)}
    .ve-trip-route-map-button{display:block;width:100%;padding:0;border:0;background:transparent;font:inherit;cursor:zoom-in;border-radius:8px}
    .ve-trip-route-map-button:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
    .ve-trip-route-backdrop{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:12px;box-sizing:border-box;background:rgba(0,0,0,.55);overscroll-behavior:contain}
    .ve-trip-route-dialog{width:min(960px,100%);max-height:calc(100dvh - 24px);overflow:auto;box-sizing:border-box;padding:12px;border:1px solid var(--divider-color);border-radius:14px;background:var(--card-background-color,var(--primary-background-color));color:var(--primary-text-color);box-shadow:0 12px 40px rgba(0,0,0,.45)}
    .ve-trip-route-dialog-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}
    .ve-trip-route-icon-button{display:grid;place-items:center;width:44px;height:44px;min-width:44px;min-height:44px;padding:0;flex-shrink:0;color:var(--primary-text-color);background:var(--card-background-color,var(--primary-background-color));border:1px solid var(--divider-color);border-radius:999px;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.3)}
    .ve-trip-route-icon-button ha-icon{--mdc-icon-size:24px;pointer-events:none}
    .ve-trip-route-icon-button:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
    .ve-trip-route-icon-button:disabled{opacity:.45;cursor:default;box-shadow:none}
    .ve-trip-route-modal-map{position:relative;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
    .ve-trip-route-modal-map:active{cursor:grabbing}
    .ve-trip-route-modal-map svg{display:block;width:100%;height:auto;border:1px solid var(--divider-color);border-radius:8px;background:var(--secondary-background-color)}
    .ve-trip-route-zoom{position:absolute;inset-inline-end:8px;top:8px;display:flex;flex-direction:column;gap:6px}
    .ve-trip-route-hint{margin:4px 0 0;color:var(--secondary-text-color);font-size:11px}
    .ve-trip-route-bg{fill:var(--secondary-background-color)}
    .ve-trip-route-casing{fill:none;stroke:#fff;stroke-opacity:.85;stroke-width:7;stroke-linejoin:round;stroke-linecap:round}
    .ve-trip-route-line{fill:none;stroke:var(--primary-color);stroke-width:4;stroke-linejoin:round;stroke-linecap:round}
    .ve-trip-route-start{fill:var(--success-color,#43a047);stroke:#fff;stroke-width:2.5}
    .ve-trip-route-end{fill:var(--error-color,#db4437);stroke:#fff;stroke-width:2.5}
    .ve-trip-route-meta{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 12px;margin-top:4px;font-size:11px;color:var(--secondary-text-color)}
    .ve-trip-route-meta a{color:var(--secondary-text-color)}
    .ve-trip-route-dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-inline-end:4px}
    .ve-trip-route-dot-start{background:var(--success-color,#43a047)}
    .ve-trip-route-dot-end{background:var(--error-color,#db4437)}
    .ve-trip-route-status{margin:6px 0 2px;color:var(--secondary-text-color);font-size:12px}
    .ve-recent-trips li:last-child{border-bottom:0;padding-bottom:0}
    .ve-recent-trips small{display:block;color:var(--secondary-text-color);margin-top:1px;line-height:1.25}
    .ve-trip-note{margin:6px 0 0;color:var(--secondary-text-color);font-size:11px;line-height:1.4}
    .ve-trip-summary{padding:2px 2px 8px;border-bottom:1px solid var(--divider-color);margin-bottom:2px}
    .ve-trip-summary-title{margin:0 0 6px;font-size:12px;font-weight:600;color:var(--secondary-text-color)}
    .ve-trip-summary dl{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;margin:0}
    .ve-trip-summary dt{color:var(--secondary-text-color);font-size:11px;line-height:1.25}
    .ve-trip-summary dd{margin:1px 0 0;font-size:15px;font-weight:700;white-space:nowrap}
    .ve-trip-summary dd small{font-weight:400}
    .ve-trip-day-picker{display:flex;flex-wrap:wrap;align-items:end;gap:4px 8px;padding:2px 2px 8px}
    .ve-trip-day-picker label{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-size:12px;color:var(--secondary-text-color)}
    .ve-trip-day-picker input,.ve-trip-day-picker button{font:inherit;font-size:13px;color:var(--primary-text-color);background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:8px;padding:4px 8px;min-height:36px;box-sizing:border-box}
    .ve-trip-day-picker input{color-scheme:light dark;max-width:100%}
    .ve-trip-day-picker button{color:var(--primary-color);cursor:pointer}
    .ve-trip-day-picker input:focus-visible,.ve-trip-day-picker button:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
  </style><details class="ve-recent-trips" data-recent-trips="${escape(block.id)}"${card._recentTripsOpen?.has(block.id)?' open':''}><summary><h3>${escape(card.t('Viajes recientes'))}</h3>${lastSummary?`<span class="ve-trip-last">${escape(lastSummary)}</span>`:''}</summary>
    ${pickerHtml}
    ${summaryHtml}
    ${rows?`<ul>${rows}</ul>`:`<small role="status">${escape(card.t(message))}</small>`}
    ${(trips.some(trip=>trip.consumption!==undefined)||summary?.consumption!==undefined)?`<p class="ve-trip-note">${escape(card.t('Consumo estimado según la caída de batería.'))}</p>`:''}</details>${renderTripRouteModal(card,block,date)}`;
}
