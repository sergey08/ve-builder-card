import {renderReferenceVehicle} from './vehicle-reference.js';
import {plainFieldStyles} from './styles.js';
import {vehicleStatus,vehicleStatusStyles} from './vehicle-status.js';
import {vehicleRain,rainStyles} from './rain.js';
import {language,translate,standardLabel} from './i18n.js';
import {VERSION,TYPES,POSITIONS,escape,format,number,percentage,pressure,imageUrl,stateText,normalize,actionFor,isStandaloneBattery,chargingModeTap,BODY_PARTS,openingState,valueSeverity,readingFreshness,freshnessText,readingEntities,CHARGING_SOURCES,collectCardAlerts,chargeType,sessionPeak,isNoChargeSession,visibleChargeSessions,lastChargeSession,recentChargeWindowDays,recommendedPressure,tyrePressureSeverity,tyreAdvice,VEHICLE_STATISTICS} from './core.js';
import {styles,compactStyles,powerLayoutStyles,vehicleMapStyles,valueColorStyles,recommendationStyles,freshnessStyles,alertSummaryStyles,chargingSourceStyles} from './styles.js';
import {isBatteryBlock,batterySources,batteryPreheatAction,batteryVehicleLimitField,renderBattery,batteryStyles,parkedHistoryDays,parkedEnabled,parkedOptions,parkedTodayFromHistory} from './battery.js';
import {tripOptions,tripsEnabled,tripDays,buildTrips,renderRecentTrips,tripRouteSource,tripRouteKey,routePointsFromHistory,routePointsFromCoordinateHistory,decimateRoutePoints,tripDayPickerEnabled,validTripDay,tripsForDay,tripDayCacheKey,tripLocalDate,routeMapLayout,routeMapSvg,zoomRouteMapView,panRouteMapView,ROUTE_MAP_MIN_ZOOM,ROUTE_MAP_MAX_ZOOM,ROUTE_MAP_MODAL_WIDTH,ROUTE_MAP_MODAL_HEIGHT} from './trips.js';
import './editor.js';

const defaultVehicleImage='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 230"><g fill="none" stroke="#82919c" stroke-width="5" stroke-linejoin="round"><path fill="#82919c" fill-opacity=".23" d="M44 148l7-27 48-14 40-34q11-10 29-10h75q20 0 31 12l31 33 37 10q14 4 16 19l2 18H44z"/><path d="m110 110 39-32h58v32zm110-32h22q14 0 23 10l20 22h-65z"/><circle cx="109" cy="154" r="22" fill="#38434b"/><circle cx="300" cy="154" r="22" fill="#38434b"/></g></svg>');

export class VEBuilderCard extends HTMLElement {
  get lang(){return language(this.config,this._hass);}
  t(value){return translate(value,this.lang);}
  label(value){return standardLabel(value,this.lang,this.config.translate_standard_labels!==false);}
  static getConfigElement(){return document.createElement('ve-builder-card-editor');}
  static getStubConfig(){return {type:'custom:ve-builder-card',title:'Mi vehículo',blocks:[]};}
  setConfig(config){this.config=normalize(config);this._dirty=true;this._configSignature=JSON.stringify(this.config);this._entities=new Set(this._configSignature.match(/[a-z_]+\.[a-z0-9_]+/g)??[]);if(!this.shadowRoot)this.attachShadow({mode:'open'});this.render();this.syncFreshnessTimer();}
  set hass(hass){this._hass=hass;this.render();}
  connectedCallback(){this.syncFreshnessTimer();this.updateFreshness();}
  disconnectedCallback(){if(this._freshnessTimer){window.clearInterval(this._freshnessTimer);this._freshnessTimer=null;}if(this._visibilityHandler){document.removeEventListener('visibilitychange',this._visibilityHandler);this._visibilityHandler=null;}}
  syncFreshnessTimer(){
    const enabled=this.config?.blocks?.some(b=>b.freshness?.enabled||b.pressure_advice?.enabled||b.rain?.enabled);
    if(!enabled){if(this._freshnessTimer){window.clearInterval(this._freshnessTimer);this._freshnessTimer=null;}if(this._visibilityHandler){document.removeEventListener('visibilitychange',this._visibilityHandler);this._visibilityHandler=null;}return;}
    if(!this.isConnected||typeof window.setInterval!=='function'||this._freshnessTimer)return;
    this._freshnessTimer=window.setInterval(()=>{if(document.visibilityState!=='hidden')this.updateFreshness();},60000);
    this._visibilityHandler=()=>{if(document.visibilityState!=='hidden')this.updateFreshness();};document.addEventListener('visibilitychange',this._visibilityHandler);
  }
  blockFreshness(block){
    return readingFreshness(block.freshness,this.state,readingEntities(block));
  }
  freshnessLabel(block,info){
    const text=freshnessText(info,this.lang);
    return block.type==='tyres'&&info.source==='sensor'?text.replace(this.t('Última lectura'),this.t('Última actualización del vehículo')):text;
  }
  freshnessBadge(block,info){
    if(info.status==='disabled')return '';
    const title=info.source==='changes'?this.t('Basado en el cambio más antiguo de las entidades del apartado. Un valor sin cambios puede seguir siendo válido; configura un sensor de fecha para conocer la lectura real.'):this.t('Basado en la fecha indicada por el sensor seleccionado; que el coche esté dormido no implica una avería.');
    return `<div class="reading-age ${info.status==='stale'?'reading-old':''}" data-freshness="${escape(block.id)}" title="${escape(title)}">${escape(this.freshnessLabel(block,info))}</div>`;
  }
  updateFreshness(){
    if(!this.config||!this._hass||!this.shadowRoot)return;
    for(const el of this.shadowRoot.querySelectorAll('[data-freshness]')){const block=this.config.blocks.find(b=>b.id===el.dataset.freshness);if(!block)continue;const info=this.blockFreshness(block);el.textContent=this.freshnessLabel(block,info);el.classList.toggle('reading-old',info.status==='stale');el.closest('section')?.classList.toggle('data-stale',info.status==='stale');}
    this.refreshRain();
    this.refreshAlertSummary();
    for(const host of this.shadowRoot.querySelectorAll('[data-tyre-advice]')){const block=this.config.blocks.find(b=>b.id===host.dataset.tyreAdvice);if(block){const html=this.pressureAdvice(block);if(host._adviceMarkup!==html){const open=host.querySelector('details')?.open;host.innerHTML=html;host._adviceMarkup=html;if(open&&host.querySelector('details'))host.querySelector('details').open=true;}}}

  }
  alertSummary(){
    const alerts=collectCardAlerts(this.config,this.state,this.lang);if(!alerts.length)return '';
    const critical=alerts.filter(a=>a.severity==='critical').length,warning=alerts.length-critical;
    const summary=[critical?`${critical} ${this.t(critical===1?'crítico':'críticos')}`:'',warning?`${warning} ${this.lang==='en'?(warning===1?'warning':'warnings'):this.t('en aviso')}`:''].filter(Boolean).join(' · ');
    return `<details class="alert-summary ${alerts.some(a=>a.severity==='critical')?'has-critical':''}"><summary><ha-icon icon="mdi:alert-outline"></ha-icon><span>${escape(summary)}</span></summary><div class="alert-items">${alerts.map(a=>{const label=this.label(a.label)+': '+a.value;return a.entity&&this.state[a.entity]?`<button type="button" class="alert-item ${a.severity==='critical'?'alert-critical':''}" data-alert-entity="${escape(a.entity)}"><ha-icon icon="${a.severity==='critical'?'mdi:alert-circle-outline':'mdi:alert-outline'}"></ha-icon><span>${escape(label)}</span><ha-icon icon="mdi:chevron-right"></ha-icon></button>`:`<p class="alert-item">${escape(label)}</p>`;}).join('')}<p class="alert-note">${this.t('Según las últimas lecturas recibidas. Pulsa un aviso para ver la entidad; no se envían órdenes.')}</p></div></details>`;
  }
  bindAlertSummary(){const host=this.shadowRoot.querySelector?.('[data-alert-summary]');if(!host)return;host._alertMarkup=this.alertSummary();host.onclick=event=>{const button=event.target.closest?.('[data-alert-entity]');if(button&&host.contains(button))this.moreInfo(button.dataset.alertEntity);};}
  refreshAlertSummary(){const host=this.shadowRoot.querySelector?.('[data-alert-summary]');if(!host)return;const html=this.alertSummary();if(host._alertMarkup===html)return;const open=host.querySelector('details')?.open;host.innerHTML=html;host._alertMarkup=html;if(open&&host.querySelector('details'))host.querySelector('details').open=true;}
  getCardSize(){return Math.max(2,(this.config?.blocks.length??1)*2);}
  getGridOptions(){return {columns:12,rows:'auto'};}
  get state(){return this._hass?.states??{};}
  async cycleCabinSeat(heat,cool,changeMode=false){
    this._cabinModes??=new Map();this._cabinPending??=new Set();
    const key=heat+'|'+cool;if(this._cabinPending.has(key)||this._cabinActionPending)return;
    const active=id=>{const v=String(this.state[id]?.state??'unknown').toLowerCase();return !['off','none','0','unknown','unavailable',''].includes(v)&&!(id.startsWith('number.')&&Number(v)===0);};
    const cfg=this.config.blocks.find(b=>Object.values(b.cabin_climate??{}).includes(heat||cool))?.cabin_climate??{};
    const t=this.state[cfg.temperature_entity],cl=this.state[cfg.climate_entity];
    const rawTemp=number(t?.attributes?.current_temperature??t?.state)??number(cl?.attributes?.current_temperature);
    const tempUnit=t?.attributes?.unit_of_measurement||this._hass?.config?.unit_system?.temperature||'°C';
    const temp=rawTemp===null?null:tempUnit==='°F'?(rawTemp-32)*5/9:rawTemp;
    const low=number(cfg.heat_below)??15,high=Math.max(low,number(cfg.cool_above)??23);
    let id=active(heat)?heat:active(cool)?cool:this._cabinModes.get(key);
    if(!active(heat)&&!active(cool)&&!this._cabinManual?.has(key)&&cfg.mode_selection!=='manual'){
      if(temp!==null&&temp<low)id=heat||cool;
      else if(temp!==null&&temp>high)id=cool||heat;
    }
    id=id||heat||cool;
    if(active(heat)&&active(cool)){
      this._cabinPending.add(key);
      try{
        const results=await Promise.allSettled([heat,cool].map(async target=>{
          const st=this.state[target],domain=target.split('.')[0];
          const off=st.attributes?.options?.find(o=>['off','none','0'].includes(String(o).toLowerCase()));
          if(domain==='switch')await this._hass.callService(domain,'turn_off',{entity_id:target});
          else if(domain==='number'&&Number(st.attributes?.min)===0)await this._hass.callService(domain,'set_value',{entity_id:target,value:0});
          else if(domain==='select'&&off!=null)await this._hass.callService(domain,'select_option',{entity_id:target,option:off});
          else throw new Error('No supported off command');
        }));
        if(results.some(result=>result.status==='rejected'))throw new Error('Seat shutdown failed');
      }catch{this.feedback=this.t('No se pudo enviar la orden.');this._dirty=true;this.render();}
      finally{this._cabinPending.delete(key);}
      return;
    }
    if(changeMode){
      if(!heat||!cool){this.openCabinSeat(heat,cool);return;}
      const nextMode=id===heat?cool:heat;
      if(active(id)){
        const st=this.state[id],domain=id.split('.')[0];
        const off=domain==='select'?st.attributes?.options?.find(o=>['off','none','0'].includes(String(o).toLowerCase())):null;
        if(domain!=='switch'&&!(domain==='number'&&Number(st.attributes?.min)===0)&&(domain!=='select'||off==null)){this.openCabinSeat(heat,cool);return;}
        this._cabinPending.add(key);
        try{await this._hass.callService(domain,domain==='select'?'select_option':domain==='number'?'set_value':'turn_off',domain==='select'?{entity_id:id,option:off}:domain==='number'?{entity_id:id,value:0}:{entity_id:id});}
        catch{this.feedback=this.t('No se pudo enviar la orden.');this._dirty=true;this.render();return;}
        finally{this._cabinPending.delete(key);}
      }
      this._cabinModes.set(key,nextMode);this._cabinManual??=new Set();this._cabinManual.add(key);return;
    }
    if(!id)return;
    const opposite=id===heat?cool:heat;
    if(opposite&&!this.cabinIsOff(opposite)){this.feedback=this.t('Espera a que el otro modo esté apagado.');this._dirty=true;this.render();return;}
    if(this._cabinManual?.has(key)&&this._cabinModes.get(key)!==id&&active(id)){this.feedback=this.t('Espera a que el otro modo esté apagado.');this._dirty=true;this.render();return;}
    this._cabinModes.set(key,id);
    const st=this.state[id],domain=id.split('.')[0];if(!st||['unknown','unavailable'].includes(st.state))return;
    if(domain==='number'){
      const value=Number(st.state),min=Number(st.attributes?.min),max=Number(st.attributes?.max),step=Number(st.attributes?.step);
      if(![value,min,max,step].every(Number.isFinite)||min!==0||step<=0||max<step||value<min||value>max){this.moreInfo(id);return;}
      const next=value+step>max+1e-8?0:Number((value+step).toFixed(6));
      this._cabinPending.add(key);
      try{await this._hass.callService('number','set_value',{entity_id:id,value:next});}catch{this.feedback=this.t('No se pudo enviar la orden.');this._dirty=true;this.render();}finally{this._cabinPending.delete(key);}
      return;
    }
    const options=domain==='select'?st.attributes?.options:domain==='switch'?['off','on']:null;
    if(!Array.isArray(options)||!options.length){this.moreInfo(id);return;}
    const index=options.indexOf(st.state);if(index<0){this.moreInfo(id);return;}
    const next=options[(index+1)%options.length];this._cabinPending.add(key);
    try{await this._hass.callService(domain,domain==='select'?'select_option':next==='on'?'turn_on':'turn_off',domain==='select'?{entity_id:id,option:next}:{entity_id:id});}catch{this.feedback=this.t('No se pudo enviar la orden.');this._dirty=true;this.render();}finally{this._cabinPending.delete(key);}
  }
  cabinPowerEntities(climate){
    return [...new Set(Object.entries(climate).filter(([key,id])=>
      /^(climate|maximum_heating|maximum_cooling|defrost|front_defrost|steering|(?:driver|passenger|rear_left|rear_center|rear_right)_(?:heating|ventilation))_entity$/.test(key)&&
      typeof id==='string'&&/^(climate|switch|select|number)\./.test(id)
    ).map(([,id])=>id))];
  }
  async turnOffCabin(blockId){
    if(this._cabinActionPending||this._cabinPending?.size)return;
    const block=this.config.blocks.find(item=>item.id===blockId);
    if(!block)return;
    this._cabinActionPending=true;
    let failed=false;
    try{
      for(const id of this.cabinPowerEntities(block.cabin_climate??{})){
        const state=this.state[id],domain=id.split('.')[0];
        if(domain==='climate'&&state?.attributes?.preset_mode==='defrost'){
          try{await this._hass.callService('climate','set_preset_mode',{entity_id:id,preset_mode:'none'});}
          catch{failed=true;}
        }
        if(this.cabinIsOff(id))continue;
        try{
          if(domain==='climate'||domain==='switch')await this._hass.callService(domain,'turn_off',{entity_id:id});
          else if(domain==='number'&&Number(state?.attributes?.min)===0)await this._hass.callService(domain,'set_value',{entity_id:id,value:0});
          else if(domain==='select'){
            const option=state?.attributes?.options?.find(value=>['off','none','0'].includes(String(value).toLowerCase()));
            if(option==null)throw new Error('No off option');
            await this._hass.callService(domain,'select_option',{entity_id:id,option});
          }else throw new Error('No off value');
        }catch{failed=true;}
      }
      if(failed){this.feedback=this.t('No se pudo enviar la orden.');this._dirty=true;this.render();}
    }finally{this._cabinActionPending=false;}
  }
  cabinIsOff(id){
    if(!id)return true;
    const st=this.state[id];return !!st&&(['off','none','0'].includes(String(st.state).toLowerCase())||(id.startsWith('number.')&&String(st.state).trim()!==''&&Number(st.state)===0));
  }
  openCabinSeat(heat,cool){
    const dialog=document.createElement('dialog');
    dialog.style.cssText='background:var(--card-background-color,#202124);color:var(--primary-text-color,#fff);border:1px solid var(--divider-color,#555);border-radius:16px;padding:20px;max-width:90vw;min-width:240px';
    const title=document.createElement('h3');title.textContent=this.t('Climatización del asiento');dialog.append(title);
    const status=document.createElement('p');status.setAttribute('role','status');
    for(const [id,label,color] of [[heat,'Calefacción','#ef4444'],[cool,'Ventilación','#38bdf8']]){
      if(!id)continue;
      const st=this.state[id],domain=id.split('.')[0],heading=document.createElement('p');heading.textContent=this.t(label);heading.style.color=color;dialog.append(heading);
      const row=document.createElement('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:8px';dialog.append(row);
      const options=domain==='select'?st?.attributes?.options:domain==='switch'?['off','on']:null;
      if(!Array.isArray(options)){
        const button=document.createElement('button');button.textContent=this.t('Más información');button.onclick=()=>{dialog.close();this.moreInfo(id);};row.append(button);continue;
      }
      for(const option of options){
        const button=document.createElement('button');button.textContent=String(option);button.style.cssText='padding:10px;border-radius:8px;border:1px solid '+color+';background:transparent;color:inherit';
        button.setAttribute('aria-pressed',String(st?.state===option));if(st?.state===option)button.style.background=color+'44';
        button.disabled=!st||['unknown','unavailable'].includes(st.state);
        button.onclick=async()=>{const opposite=id===heat?cool:heat;if(!['off','none','0'].includes(String(option).toLowerCase())&&!this.cabinIsOff(opposite)){status.textContent=this.t('Espera a que el otro modo esté apagado.');return;}const buttons=[...dialog.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);try{await this._hass.callService(domain,domain==='select'?'select_option':option==='on'?'turn_on':'turn_off',domain==='select'?{entity_id:id,option}:{entity_id:id});dialog.close();}catch{status.textContent=this.t('No se pudo enviar la orden.');buttons.forEach(b=>b.disabled=false);}};
        row.append(button);
      }
    }
    dialog.append(status);const close=document.createElement('button');close.textContent=this.t('Cerrar');close.style.marginTop='16px';close.onclick=()=>dialog.close();dialog.append(close);dialog.addEventListener('close',()=>dialog.remove(),{once:true});this.shadowRoot.append(dialog);dialog.showModal();
  }
  openDefrost(entity,label,toggle){
    const dialog=document.createElement('dialog');
    dialog.style.cssText='background:var(--card-background-color,#202124);color:var(--primary-text-color,#fff);border:1px solid var(--divider-color,#555);border-radius:16px;padding:20px;max-width:90vw';
    dialog.setAttribute('aria-label',this.t(label));
    const title=document.createElement('h3');
    title.textContent=this.t(label);
    const state=this.state[entity];
    const active=entity.startsWith('climate.')?state?.attributes?.preset_mode==='defrost':state?.state==='on';
    const button=document.createElement('button');
    button.type='button';
    button.textContent=this.t(active?'Apagar':'Encender');
    button.setAttribute('aria-pressed',String(active));
    button.onclick=()=>{dialog.close();toggle();};
    const close=document.createElement('button');
    close.type='button';
    close.textContent=this.t('Cerrar');
    close.autofocus=true;
    close.onclick=()=>dialog.close();
    dialog.append(title,button,close);
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    this.shadowRoot.append(dialog);
    dialog.showModal();
  }
  moreInfo(entity){if(entity&&this.state[entity])this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:entity},bubbles:true,composed:true}));}
  date(entity){const date=Date.parse(this.state[entity]?.last_updated);return Number.isFinite(date)?new Date(date).toLocaleString(this.lang):this.t('Sin fecha');}
  severity(field,value=this.state[field.entity]?.state){const severity=valueSeverity(value,field.colors);return severity?'value-'+severity:'';}
  field(field,forced){
    const state=this.state[field.entity],display=forced??field.display??'info',size=['small','medium','large'].includes(field.size)?field.size:'small',style=['subtle','outline','accent','plain'].includes(field.style)?field.style:'subtle';
    const label=this.label(field.name)||state?.attributes?.friendly_name||this.t('Elige una entidad'),value=stateText(state,field,this.lang),icon=field.icon||state?.attributes?.icon||'mdi:information-outline';
    const pct=percentage(state?.state,field.min??0,field.max??100),width=field.width==='full'?'field-full':'';
    const controlled=['toggle','press'].includes(field.tap),disabled=controlled&&!actionFor(field.entity,state,field.tap);
    const compact=display==='info'&&size==='small';
    return `<button class="vehicle-badge configurable-field display-${escape(display)} size-${size} style-${style} ${width} ${this.severity(field)}" data-field="${escape(field.id)}" ${disabled?'disabled':''}><ha-icon icon="${escape(icon)}"></ha-icon><div class="field-content">${compact?`<span class="compact-value">${escape(label)} · ${escape(value)}</span>`:`<span class="field-name">${escape(label)}</span><strong class="field-value">${escape(value)}</strong>`}${display==='bar'?`<div class="field-track" role="progressbar" aria-label="${escape(label)}" aria-valuemin="${escape(field.min??0)}" aria-valuemax="${escape(field.max??100)}" ${number(state?.state)!==null?`aria-valuenow="${escape(Math.max(Number(field.min??0),Math.min(Number(field.max??100),Number(state.state))))}"`:''}><div class="field-fill" style="width:${pct??0}%"></div></div><div class="field-scale">${pct===null?this.t('Configura un intervalo válido'):`${escape(field.min??0)} — ${escape(field.max??100)}`}</div>`:''}</div></button>`;
  }
  fields(fields=[]){return `<div class="vehicle-badges">${fields.length?fields.map(f=>this.field(f)).join(''):`<p class="empty">${this.t('Añade campos desde el editor visual.')}</p>`}</div>`;}
  rainOverlay(block){
    const result=vehicleRain(block.rain,this.state);if(!result.active)return '';
    const density={light:[6,5,3],normal:[10,9,6],heavy:[16,14,10]}[result.intensity];
    const layers=['far','mid','near'].map((depth,layer)=>{
      let path='';for(let row=0;row<2;row++)for(let i=0;i<density[layer];i++){
        // Stable irregular positions: sensor refreshes do not reshuffle the rain.
        const seed=(i+1)*(i+17)*(layer+3),x=(seed*73+layer*109)%420-10,y=(seed*47+layer*61)%230+row*230;
        const length=5+layer*5+(seed%7),slant=2+layer+(seed%3);path+=`M${x} ${y}l-${slant} ${length}`;
      }
      return `<g class="rain-drops rain-depth-${depth}"><path d="${path}"/></g>`;
    }).join('');
    return `<svg class="rain-overlay rain-${result.intensity} ${result.animated?'rain-animated':''}" viewBox="0 0 400 230" preserveAspectRatio="none" aria-hidden="true" focusable="false">${layers}</svg>${result.preview?`<span class="rain-preview-label">${escape(this.t('Lluvia de ejemplo'))}</span>`:''}`;
  }
  refreshRain(){
    for(const host of this.shadowRoot.querySelectorAll('[data-rain]')){const block=this.config.blocks.find(b=>b.id===host.dataset.rain);if(!block)continue;const html=this.rainOverlay(block);if(host.innerHTML!==html)host.innerHTML=html;}
  }
  vehicleStatuses(block){
    const items=block.vehicle_status??[];if(!items.length)return '';
    return `<div class="vehicle-statuses" aria-label="${escape(this.t('Estados bajo el vehículo'))}">${items.map(item=>{
      const result=vehicleStatus(item,this.state,this.lang),label=(this.label(result.name)?this.label(result.name)+' · ':'')+result.label;
      return `<button type="button" class="vehicle-status status-${result.level}" data-vehicle-status="${escape(item.id)}" aria-label="${escape(label)}" ${result.entity&&this.state[result.entity]?'':'disabled'}><ha-icon icon="${escape(result.icon)}"></ha-icon><span>${escape(label)}</span></button>`;
    }).join('')}</div>`;
  }
  otaHeader(block){
    if(!block?.ota_version_entity)return '';
    const ota=this.state[block.ota_version_entity],status=this.state[block.ota_status_entity];
    const version=ota?.attributes?.current_version||(ota?.state&&!['unknown','unavailable','Up to date'].includes(ota.state)?ota.state:'');
    if(!version)return '';
    const value=String(status?.state??ota?.state??'').toLowerCase();
    const pending=/available|pending|download|install|ready|new version/.test(value)||value==='on';
    return '<span style="font-size:12px;font-weight:400;display:inline-flex;align-items:center;gap:4px;white-space:nowrap">'+escape(ota?.attributes?.os_name||'')+' '+escape(String(version))+(pending?'<ha-icon icon="mdi:alert-circle" style="--mdc-icon-size:17px;color:var(--warning-color,#f59e0b)"></ha-icon>':'')+'</span>';
  }
  start(block){
    const plugged=this.state[block.connector_entity]?.state==='on',charging=this.state[block.charging_entity]?.state===(block.charging_value??'Charging');
    const power=number(this.state[block.power_entity]?.state),active=block.power_entity?power!==null&&power>0:charging,animated=active&&block.animate!==false;
    const image=imageUrl(block.image)||defaultVehicleImage,cable=(plugged||active)&&block.show_cable!==false;
    return this.fields(block.fields)+(block.show_image!==false?`<div class="vehicle ${animated?'is-charging':''}" style="--vehicle-height:${Math.max(80,Math.min(600,number(block.image_height)??210))}px"><img src="${escape(image)}" alt="${escape(this.label(this.config.title)||this.t('Vehículo'))}" style="height:var(--vehicle-height)"/><div class="rain-host" data-rain="${escape(block.id)}">${this.rainOverlay(block)}</div>${cable?`<svg class="charge-cable ${animated?'cable-animated':'cable-static'}" style="height:var(--vehicle-height)" viewBox="0 0 400 230" aria-hidden="true"><path class="cable-base" d="M12 210 L12 164 Q12 149 30 149 L70 149 Q88 149 88 130 L88 112"/><path class="cable-flow" d="M12 210 L12 164 Q12 149 30 149 L70 149 Q88 149 88 130 L88 112"/><rect x="81" y="102" width="14" height="16" rx="3"/></svg>`:''}${animated?'<div class="charge-glow"></div>':''}${block.show_status!==false&&(block.connector_entity||block.charging_entity)?`<div class="charge-status">${this.t(active?'Cargando':plugged?(block.power_entity&&power===null?'Conectado · Sin datos de potencia':'Conectado · Sin carga'):'Desconectado')}</div>`:''}</div>`:'')+this.vehicleStatuses(block);
  }
  tyres(block){
    // Keep pressure labels clear of the photographed doors at full opening.
    const frontY=36,rearY=270;
    const coords={front_left:[57,frontY],front_right:[303,frontY],rear_left:[57,rearY],rear_right:[303,rearY]},unit=['bar','kPa','psi'].includes(block.unit)?block.unit:'bar';
    const values=Object.entries(POSITIONS).map(([key,label])=>{const [x,y]=coords[key],entity=block.positions?.[key],state=this.state[entity],value=pressure(state?.state,state?.attributes?.unit_of_measurement,unit),recommended=pressure(recommendedPressure(block,key.startsWith('front')?'front':'rear'),'bar',unit),hasRecommended=recommended!==null&&recommended>0;const severity=tyrePressureSeverity(block,key,value,unit);return `<g class="tyre ${severity?'value-'+severity:''}" role="button" tabindex="0" data-entity="${escape(entity)}" aria-label="${escape(this.t(label))}: ${escape(format(value,block.decimals??2,this.lang))} ${unit}"><text x="${x}" y="${y}" class="pressure">${escape(format(value,block.decimals??2,this.lang))}</text><text x="${x}" y="${y+20}" class="unit">${unit}</text>${hasRecommended?`<text x="${x}" y="${y+36}" class="recommended">${escape(this.t('Rec. en frío'))}: ${escape(format(recommended,unit==='kPa'?0:1,this.lang))} ${unit}</text>`:''}${block.show_dates===false?'':`<text x="${x}" y="${y+(hasRecommended?49:33)}" class="date">${this.t('Último cambio')}</text><text x="${x}" y="${y+(hasRecommended?60:44)}" class="date">${escape(this.date(entity))}</text>`}</g>`;}).join('');
    const parts=Object.entries(BODY_PARTS).filter(([key])=>block.body_parts?.[key]?.entity).map(([key,label])=>{const f=block.body_parts[key],status=openingState(this.state[f.entity],f);return {key,f,label:this.label(f.name)||this.t(label),status,text:this.t(status==='open'?'Abierto':status==='closed'?'Cerrado':'Sin datos')};});
    const climate=block.cabin_climate||{};
    const seatLayout=['two','four','five'].includes(block.vehicle_seat_layout)?block.vehicle_seat_layout:'auto';

    const levelFor=entity=>{
      const st=this.state[entity],v=String(st?.state??'unknown').toLowerCase();
      if(['unknown','unavailable',''].includes(v))return null;
      if(['off','none','0'].includes(v))return 0;
      if(v==='on')return 1;
      const named={low:1,medium:2,high:3};
      if(named[v])return named[v];
      const match=v.match(/(?:^|\s)(\d+(?:\.\d+)?)$/);
      if(match)return Math.max(0,Number(match[1]));
      const options=st?.attributes?.options;
      if(Array.isArray(options)){const active=options.filter(o=>!['off','none','0'].includes(String(o).toLowerCase()));const index=active.indexOf(st.state);if(index>=0)return index+1;}
      return null;
    };
    const rightHandDrive=block.vehicle_steering_side==='right';
    const steeringX=rightHandDrive?209:151;
    const seats=[['driver',steeringX,151],['passenger',360-steeringX,151]];
    if(seatLayout==='five')seats.push(['rear_left',155,218],['rear_center',180,218],['rear_right',205,218]);
    else if(seatLayout!=='two')seats.push(['rear_left',151,218],['rear_right',209,218]);
    const cabinSvg=seats.map(([key,x,y])=>{
      const heat=climate[key+'_heating_entity'],cool=climate[key+'_ventilation_entity'];
      if(!heat&&!cool){
        if(seatLayout==='auto')return '';
        const width=20,height=18;
        return `<g class="cabin-seat" aria-hidden="true"><rect x="${x-width/2}" y="${y-11}" width="${width}" height="${height}" rx="5" fill="#343d46" stroke="#89939d"/><path d="M${x-width/4} ${y-5} h${width/2}" stroke="#89939d" stroke-linecap="round"/></g>`;
      }
      const h=levelFor(heat),c=levelFor(cool),color=h>0?'#ef4444':c>0?'#38bdf8':'#89939d',level=Math.max(h||0,c||0);
      const label=[heat,cool].filter(Boolean).map(id=>(this.state[id]?.attributes?.friendly_name||id)+': '+(this.state[id]?.state??'unknown')).join(' / ');
      return `<g role="button" tabindex="0" data-cabin-heat="${escape(heat||'')}" data-cabin-cool="${escape(cool||'')}" aria-label="${escape(label)}" style="cursor:pointer"><title>${escape(label)}</title><rect x="${x-12}" y="${y-13}" width="24" height="22" rx="5" fill="#222529" stroke="${color}" stroke-width="1"/>${[0,1,2].map(i=>`<path d="M${x-6+i*6} ${y-9} q-3 5 0 11" fill="none" stroke="${i<level?color:'#929ca6'}" stroke-width="1.5" stroke-linecap="round"/>`).join('')}</g>`;
    }).join('')+(climate.steering_entity?(()=>{const id=climate.steering_entity,l=levelFor(id),color=l>0?'#ef4444':'#89939d';return `<g role="button" tabindex="0" data-cabin-heat="${escape(id)}" data-cabin-cool="" transform="translate(0 -8)" aria-label="${escape(this.state[id]?.attributes?.friendly_name||id)}"><circle cx="${steeringX}" cy="128" r="13" style="fill:transparent;stroke:none;pointer-events:all"/><circle cx="${steeringX}" cy="128" r="8" style="fill:none;stroke:${color};stroke-width:1"/><path d="M${steeringX-6} 128 H${steeringX+6} M${steeringX} 128 V134" style="fill:none;stroke:${color};stroke-width:1;stroke-linecap:round"/>${[0,1,2].map(i=>`<rect x="${steeringX-5+i*4}" y="122" width="3" height="2" rx="1" fill="${i<l?color:'#89939d'}"/>`).join('')}</g>`;})():'');
    const climateState=this.state[climate.climate_entity],temperatureState=this.state[climate.temperature_entity];
    const current=number(temperatureState?.attributes?.current_temperature??temperatureState?.state??climateState?.attributes?.current_temperature),target=number(climateState?.attributes?.temperature);
    const unitTemp=temperatureState?.attributes?.unit_of_measurement||this._hass?.config?.unit_system?.temperature||'°C';
    const presets=climateState?.attributes?.preset_modes;
    const frontDefrost=climate.front_defrost_entity||
      (presets?.includes('defrost')&&presets.includes('none')?climate.climate_entity:'');
    const climateButtons=[['maximum_heating_entity','mdi:fire','Calentar'],['maximum_cooling_entity','mdi:snowflake','Enfriar'],['front_defrost_entity','mdi:car-defrost-front','Desempañar delantero'],['defrost_entity','mdi:car-defrost-rear','Desempañar trasero'],['all_off','mdi:power-off','Apagar todo']];
    const cabinPanel=Object.entries(climate).some(([key,value])=>key.endsWith('_entity')&&Boolean(value))?`<div class="cabin-climate" style="padding:8px 12px;text-align:center"><div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap">${current!==null?`<span>${this.t('Temperatura interior')}: ${escape(format(current,1,this.lang))} ${escape(unitTemp)}</span>`:''}${target!==null?`<span>${this.t('Temperatura objetivo')}: <button type="button" data-cabin-temp="-1" data-cabin-target="${escape(climate.climate_entity)}" aria-label="−" ${target<=Number(climateState.attributes.min_temp)?'disabled':''}>−</button> ${escape(format(target,1,this.lang))} ${escape(unitTemp)} <button type="button" data-cabin-temp="1" data-cabin-target="${escape(climate.climate_entity)}" aria-label="+" ${target>=Number(climateState.attributes.max_temp)?'disabled':''}>+</button></span>`:''}</div><div style="display:flex;justify-content:center;flex-wrap:wrap;gap:6px;margin-top:8px">${climateButtons.filter(([key])=>key==='all_off'?this.cabinPowerEntities(climate).length:key==='front_defrost_entity'?frontDefrost:climate[key]).map(([key,icon,label])=>{const entity=(key==='front_defrost_entity'?frontDefrost:climate[key])||'',defrost=key==='front_defrost_entity'||key==='defrost_entity',value=defrost&&entity.startsWith('climate.')?(this.state[entity]?.attributes?.preset_mode==='defrost'?'on':'off'):this.state[entity]?.state,activeColor=value==='on'?({maximum_heating_entity:'var(--error-color,#ef4444)',maximum_cooling_entity:'var(--info-color,#38bdf8)',front_defrost_entity:'#eab308',defrost_entity:'#eab308'})[key]:undefined;return `${key==='all_off'?'<span aria-hidden="true" style="flex-basis:100%;height:0"></span>':''}<button type="button" data-cabin-action="${escape(key)}" data-cabin-block="${escape(block.id)}" data-cabin-target="${escape(entity)}" style="display:inline-flex;align-items:center;gap:4px;padding:8px;border:1px solid var(--divider-color);border-radius:8px;background:var(--card-background-color);color:${activeColor||'var(--primary-text-color)'};${activeColor?'border-color:'+activeColor:''}" aria-label="${escape(this.t(label))}"><ha-icon icon="${icon}"></ha-icon>${escape(this.t(label))}</button>`;}).join('')}</div></div>`:'';
    const bodyStatus=(key,label,path,onStates,color)=>{
      const id=climate[key];if(!id)return '';
      const state=String(this.state[id]?.state??'unknown').toLowerCase();
      const unknown=['unknown','unavailable',''].includes(state);
      const active=onStates.includes(state);
      const portState=String(this.state[id]?.attributes?.port_state??'').trim().toLowerCase();
      const statusColor=key==='charge_port_entity'?(portState?portState==='connected':!id.startsWith('cover.')&&active)?'#f59e0b':'#38bdf8':unknown?'#eab308':active?color:'#64748b';
      const readOnly=key==='charge_port_entity';
      const accessibleState=escape(this.t(label)+': '+state);
      return `<g ${readOnly?'role="img"':`role="button" tabindex="0" data-entity="${escape(id)}"`} aria-label="${accessibleState}"><title>${accessibleState}</title>${readOnly?'':`<path d="${path}" fill="none" stroke="transparent" stroke-width="16"/>`}<path d="${path}" fill="none" stroke="${statusColor}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${unknown?'3 3':'none'}"/></g>`;
    };
    const chargePortPaths={rear_right:'M232 245 L232 258',rear_left:'M128 245 L128 258',front_right:'M232 92 L232 105',front_left:'M128 92 L128 105',front_center:'M173 38 H187',rear_center:'M173 327 H187'};
    const bodyStatuses=bodyStatus('headlights_entity','Luces delanteras','M138 61 Q147 49 159 48 M201 48 Q213 49 222 61',['on'],'#fef3c7')+
      bodyStatus('rear_lights_entity','Luces traseras','M138 304 Q180 322 222 304',['on'],'#ef4444')+
      bodyStatus('charge_port_entity','Puerto de carga',chargePortPaths[block.vehicle_charge_port_position]||chargePortPaths.rear_right,['on','open'],'#38bdf8');
    const gear=block.gear_entity?stateText(this.state[block.gear_entity],{},this.lang):'';
    const imageId=escape('reference-'+block.id);
    return `<svg class="car vehicle-map" viewBox="0 0 360 350" aria-label="${escape(this.t('Mapa del vehículo'))}">${renderReferenceVehicle(parts,imageId)}${gear?`<g class="gear-position" role="button" tabindex="0" data-entity="${escape(block.gear_entity)}" aria-label="${escape(this.t('Marcha')+': '+gear)}"><text x="180" y="178" text-anchor="middle" style="font-size:12px;fill:#fff">${escape(gear)}</text></g>`:''}${cabinSvg}${bodyStatuses}${values}</svg>${cabinPanel}<div data-tyre-advice="${escape(block.id)}">${this.pressureAdvice(block)}</div>`;
  }
  pressureAdvice(block){
    const info=tyreAdvice(block,this.state);if(!info)return '';
    const temperatureEntity=info.temperatureEntity,temperatureName=this.state[temperatureEntity]?.attributes?.friendly_name||temperatureEntity||'';
    const temperature=info.location==='unknown'?this.t('Ubicación desconocida · sin temperatura de referencia'):temperatureEntity||info.location==='away'||info.location==='home'?`${this.t('Temperatura exterior')}: ${info.temperature===null?this.t('Sin lectura reciente válida'):format(info.temperature,1,this.lang)+' °C'}${info.location==='home'?' · '+this.t('En casa'):info.location==='away'?' · '+this.t('Fuera de casa'):''}`:'';
    const fullMissing=info.profile==='full'&&['front','rear'].some(axle=>recommendedPressure(block,axle)===null);
    return `<aside class="pressure-advice"><div class="pressure-context"><strong>${this.t(info.profile==='full'?'Plena carga · referencia en frío':'Carga normal · referencia en frío')}</strong>${temperature?`<span>${escape(temperature)}</span>`:''}</div>${fullMissing?`<p>${this.t('Faltan presiones de plena carga. Introduce los valores de la etiqueta del vehículo.')}</p>`:''}<details><summary>${this.t('Más información')}</summary>${temperatureEntity?`<p>${this.t('Sensor de temperatura')}: ${escape(temperatureName)}</p>`:''}<p>${this.t(info.recentTrip?'Circulación reciente según el sensor. Las ruedas podrían seguir calientes.':'No se puede determinar si los neumáticos están fríos o calientes.')}</p>${info.heat?`<p>${this.t('Temperatura exterior elevada. La presión puede aumentar al circular.')}</p>`:''}<p>${this.t('Comprueba y ajusta en frío según la etiqueta del vehículo. No desinfles neumáticos calientes. La estación del año no modifica la referencia automáticamente.')}</p></details></aside>`;
  }
  chargingSources(config){
    if(!config)return '';
    const sourceIds=Object.keys(CHARGING_SOURCES).filter(key=>config[key]);
    if(!sourceIds.length)return '';
    const unitOf=id=>this.state[id]?.attributes?.unit_of_measurement;
    const energyMode=config.mode==='energy'||config.mode!=='power'&&
      [config.total_entity,...sourceIds.map(key=>config[key])].some(id=>['kWh','Wh'].includes(unitOf(id)));
    const displayUnit=energyMode?'kWh':'W';
    const read=id=>{
      const state=id?this.state[id]:null;
      if(!state||['unknown','unavailable'].includes(state.state))return null;
      const value=number(state.state);
      if(value===null||value<0)return null;
      const unit=unitOf(id);
      if(energyMode)return unit==='Wh'?value/1000:unit==='kWh'||!unit?value:null;
      return unit==='kW'?value*1000:unit==='W'||!unit?value:null;
    };
    const sources=sourceIds.map(key=>{
      const [label,kind]=CHARGING_SOURCES[key];
      return {label,kind,value:read(config[key])};
    });
    const sum=sources.reduce((total,source)=>total+(source.value??0),0);
    const total=config.total_entity?read(config.total_entity):sources.every(source=>source.value!==null)?sum:null;
    const battery=number(this.state[config.vehicle_battery_entity]?.state);
    const badge=battery!==null&&battery>=0&&battery<=100
      ? `<span class="source-battery" aria-label="${this.t('Batería')}"><ha-icon icon="mdi:battery"></ha-icon>${format(battery,0,this.lang)} %</span>`:'';
    const heading=energyMode?({es:'Fuentes de carga · hoy',en:'Charging sources · today',pt:'Fontes de carga · hoje',fr:'Sources de recharge · aujourd’hui',de:'Ladequellen · heute',it:'Fonti di ricarica · oggi',nl:'Laadbronnen · vandaag'}[this.lang]??'Charging sources · today'):this.t('Fuentes de carga');
    if(energyMode){
      const known=sources.filter(source=>source.value!==null);
      const knownSum=known.reduce((sum,source)=>sum+source.value,0);
      // Normalise rounding differences only when all sources are known and match the total.
      const complete=sources.every(source=>source.value!==null);
      const close=complete&&total!==null&&total>0&&Math.abs(knownSum-total)<=Math.max(.02,total*.001);
      const denominator=close?knownSum:total;
      const segments=known.map(source=>({...source,share:denominator>0?Math.max(0,source.value/denominator*100):0}));
      const stacked=segments.map(source=>`<span class="source-stack-fill ${source.kind}" style="width:${source.share}%" aria-hidden="true"></span>`).join('');
      const totalLabel=({es:'Total cargado',en:'Total charged',pt:'Total carregado',fr:'Total chargé',de:'Insgesamt geladen',it:'Totale caricato',nl:'Totaal geladen'}[this.lang]??'Total charged');
      const totalReading=total===null?this.t('Sin datos'):`${format(total,2,this.lang)} kWh`;
      const rows=sources.map(({label,kind,value})=>{
        const share=value!==null&&total!==null&&total>0?Math.max(0,Math.min(100,value/total*100)):null;
        const reading=value===null?this.t('Sin datos'):`${format(value,2,this.lang)} kWh${share===null?'':` (${format(share,0,this.lang)} %)`}`;
        return `<div class="source-legend-row"><span class="source-legend-name"><span class="source-dot ${kind}"></span>${escape(this.t(label))}</span><strong>${escape(reading)}</strong></div>`;
      }).join('');
      return `<div class="charge-sources source-energy"><div class="source-heading"><strong>${escape(heading)}</strong>${badge}</div><div class="source-energy-total"><span>${escape(totalLabel)}</span><strong>${escape(totalReading)}</strong></div><div class="source-stack-track" role="img" aria-label="${escape(heading)}">${stacked}</div><div class="source-legend">${rows}</div></div>`;
    }
    return `<div class="charge-sources"><div class="source-heading"><strong>${escape(heading)}</strong>${badge}</div>${sources.map(({label,kind,value})=>{
      const share=value!==null&&total!==null&&total>0?Math.max(0,Math.min(100,value/total*100)):null;
      const moving=!energyMode&&total>0&&share>0?' source-flow':'';
      const reading=value===null?this.t('Sin datos'):`${format(value,energyMode?2:1,this.lang)} ${displayUnit}${share===null?'':` (${format(share,0,this.lang)} %)`}`;
      return `<div class="source-row"><span>${this.t(label)}</span><span class="source-track" aria-hidden="true"><span class="source-fill ${kind}${moving}" style="width:${share??0}%"></span></span><span>${escape(reading)}</span></div>`;
    }).join('')}</div>`;
  }
  expenses(block){
    const prices=`<div class="expense-prices">${(block.prices??[]).map(f=>`<button class="${this.severity(f)}" data-field="${escape(f.id)}"><strong>${escape(stateText(this.state[f.entity],f,this.lang))}</strong><span>${escape(this.label(f.name)||this.t('Precio'))}</span>${f.show_date===false?'':`<em>${this.t('Lectura')}: ${escape(this.date(f.entity))}</em>`}</button>`).join('')}</div>`;
    const groups=block.groups??[];
    const periods=groups[0]?.fields?.map(field=>this.label(field.name))??[];
    const sharedPeriods=groups.length>1&&periods.length>0&&periods.length<=4&&periods.every(Boolean)
      &&groups.every(group=>group.fields?.length===periods.length&&group.fields.every((field,index)=>this.label(field.name)===periods[index]));
    const groupStyle=group=>['solar','diesel'].includes(group.style)?group.style:'cost';
    const groupName=group=>this.label(group.name)||this.t('Grupo');
    const compact=()=>`<table class="expense-summary"><thead><tr><td></td>${periods.map(period=>`<th scope="col">${escape(period)}</th>`).join('')}</tr></thead><tbody>
      ${groups.map(group=>`<tr class="${groupStyle(group)}"><th scope="row">${escape(groupName(group))}</th>${group.fields.map(field=>`<td><button class="${this.severity(field)}" data-field="${escape(field.id)}"><strong>${escape(stateText(this.state[field.entity],field,this.lang))}</strong></button></td>`).join('')}</tr>`).join('')}
    </tbody></table>`;
    const breakdown=sharedPeriods?compact():groups.map(g=>`<div class="expense-group ${['solar','diesel'].includes(g.style)?g.style:'cost'}"><div class="expense-label"><ha-icon icon="${escape(g.icon||'mdi:cash')}"></ha-icon>${escape(this.label(g.name)||'Grupo')}</div><div class="expense-values" style="grid-template-columns:repeat(${Math.max(1,Math.min(4,g.fields?.length??0))},minmax(0,1fr))">${(g.fields??[]).map(f=>`<button class="${this.severity(f)}" data-field="${escape(f.id)}"><span>${escape(this.label(f.name)||this.t('Importe'))}</span><strong>${escape(stateText(this.state[f.entity],f,this.lang))}</strong></button>`).join('')}</div></div>`).join('');
    return this.chargingSources(block.charging_sources)+prices+breakdown+this.recentCharges(block);
  }
  controls(block,modes=block.type==='modes'){
    return `<div class="${modes?'mode-grid compact-modes':'action-grid compact-actions'}">${(block.fields??[]).map(f=>{
      const state=this.state[f.entity],value=state?.state,lock=f.entity?.startsWith('lock.'),active=modes&&f.active_value?value===f.active_value:lock?value==='locked':value==='on';
      const tap=modes?(f.tap==='more-info'?f.tap:chargingModeTap(f.entity)):f.tap??'toggle';
      const disabled=tap==='more-info'?modes?!state:true:!actionFor(f.entity,state,tap);
      const label=this.label(f.name)||state?.attributes?.friendly_name||f.entity;
      const status=!state||['unknown','unavailable'].includes(value)?this.t('Sin datos'):lock?this.t(active?'Bloqueado':'Desbloqueado'):this.t(active?'Activo':modes?'Inactivo':'Apagado');
      return `<button class="${modes?'mode-button':'action-button'} ${active?(modes?'mode-active':'selected'):''} size-${escape(f.size??'small')}" data-field="${escape(f.id)}" aria-pressed="${active}" ${disabled?'disabled':''}><ha-icon icon="${escape(f.icon||state?.attributes?.icon||'mdi:flash')}"></ha-icon><span>${escape(label)}</span><small>${escape(status)}</small></button>`;
    }).join('')}</div>`;
  }
  power(block){
    const fields=block.fields??[],primary=fields.find(f=>f.display==='bar')??fields[0];
    if(!primary)return this.fields([]);
    const state=this.state[primary.entity],pct=percentage(state?.state,primary.min??0,primary.max??100),details=fields.filter(f=>f!==primary);
    const value=f=>{const s=this.state[f.entity],n=number(s?.state),unit=f.unit??s?.attributes?.unit_of_measurement??'';return n===null||['unknown','unavailable'].includes(s?.state)?escape(stateText(s,f,this.lang)):`${escape(format(n,f.decimals,this.lang))}${unit?` <small>${escape(unit)}</small>`:''}`;};
    const row=(f,index)=>`<button class="power-detail ${this.severity(f)} ${index===0?'power-intensity':index===1?'power-surplus':'power-summary'}" data-field="${escape(f.id)}"><span>${escape(this.label(f.name)||this.state[f.entity]?.attributes?.friendly_name)}</span><strong>${value(f)}</strong></button>`;
    const unit=primary.unit??state?.attributes?.unit_of_measurement??'';
    return `<div class="power-panel${this.severity(primary)?' '+this.severity(primary):''}"><button class="power-primary" data-field="${escape(primary.id)}"><div class="power-heading"><span>${escape(this.label(primary.name)||this.t('Potencia de carga'))}</span><strong>${value(primary)}</strong></div></button>${details.slice(0,2).map(row).join('')}${primary.display==='bar'?`<div class="power-track" role="progressbar" aria-label="${escape(this.label(primary.name))}" aria-valuemin="${escape(primary.min??0)}" aria-valuemax="${escape(primary.max??100)}" ${number(state?.state)!==null?`aria-valuenow="${escape(Math.max(primary.min??0,Math.min(primary.max??100,Number(state.state))))}"`:''}><div class="power-fill" style="width:${pct??0}%"></div></div><div class="power-labels"><span>${escape(format(primary.min??0,0,this.lang))} ${escape(unit)}</span><span>${escape(format(primary.max??100,0,this.lang))} ${escape(unit)}</span></div>`:''}${details.slice(2).map((f,i)=>row(f,i+2)).join('')}</div>`;
  }
  limits(block){return `<div class="charge-limits">${(block.fields??[]).map(f=>{const state=this.state[f.entity],a=state?.attributes??{},value=number(state?.state),valid=!f.read_only&&value!==null&&number(a.min)!==null&&number(a.max)!==null&&a.max>a.min;return `<label class="limit-row ${this.severity(f)}"><div class="limit-heading"><span>${escape(this.label(f.name)||a.friendly_name||this.t('Límite'))}</span><strong data-limit-label="${escape(f.id)}">${escape(stateText(state,f,this.lang))}</strong></div><input type="range" data-limit="${escape(f.id)}" aria-label="${escape(this.label(f.name)||this.t('Límite'))}" min="${escape(a.min??0)}" max="${escape(a.max??100)}" step="${escape(a.step??1)}" value="${escape(value??0)}" ${!valid?'disabled':''}/></label>`;}).join('')}</div>`;}
  allFields(){return (this.config.blocks??[]).flatMap(b=>[...(b.fields??[]),...(b.prices??[]),...(b.groups??[]).flatMap(g=>g.fields??[]),...(isBatteryBlock(b)?[batteryVehicleLimitField(b)].filter(Boolean):[])]);}
  statisticsRange(blockId){
    const timeZone=this._hass.config?.time_zone||Intl.DateTimeFormat().resolvedOptions().timeZone;
    const date=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'});
    const dayMs=86400000,today=Date.parse(date.format(new Date())+'T00:00:00Z');
    const period=this._statisticsPeriods?.get(blockId)??7;
    const custom=period==='custom'?this._statisticsRanges?.get(blockId):undefined;
    const iso=value=>new Date(value).toISOString().slice(0,10);
    const defaultFrom=iso(today-(period==='custom'?30:period)*dayMs);
    const includeToday=this._statisticsIncludeToday?.has(blockId)??false;
    const todayDate=iso(today),latest=includeToday?todayDate:iso(today-dayMs);
    const to=custom?.to&&custom.to<latest?custom.to:latest;
    const from=custom?.from? (custom.from>to?to:custom.from):defaultFrom;
    const start=Date.parse(from+'T00:00:00Z'),end=Date.parse(to+'T00:00:00Z');
    return {date,timeZone,period,from,to,start,end,dayMs,latest,includeToday,partialDay:to===todayDate?todayDate:undefined};
  }
  syncVehicleStatistics(){
    const blocks=this.config.blocks.filter(block=>block.type==='statistics');
    if(!blocks.length||typeof this._hass.callWS!=='function')return;
    this._vehicleStatistics??=new Map();
    const cache=this._vehicleStatistics;
    for(const block of blocks){
      const ids=[...new Set(Object.keys(VEHICLE_STATISTICS).map(key=>block.statistics?.[key]).filter(Boolean))];
      if(!ids.length){cache.delete(block.id);continue;}
      const {date,timeZone,from,to,start,end,dayMs}=this.statisticsRange(block.id);
      const key=JSON.stringify([timeZone,from,to,ids]);
      const old=cache.get(block.id);
      if(old?.key===key&&(old.loading||Date.now()-old.checked<300000))continue;
      const dates=Array.from({length:(end-start)/dayMs+1},(_,index)=>new Date(start+index*dayMs).toISOString().slice(0,10));
      const entry={key,dates,loading:true};
      cache.set(block.id,entry);
      this._dirty=true;
      const finish=(data,error=false)=>{
        if(cache.get(block.id)!==entry)return;
        Object.assign(entry,{data,error,loading:false,checked:Date.now()});
        this._dirty=true;
        this.render();
      };
      this._hass.callWS({
        type:'recorder/statistics_during_period',statistic_ids:ids,period:'day',types:['change'],
        start_time:new Date(start-dayMs).toISOString(),end_time:new Date(Math.min(Date.now(),end+2*dayMs)).toISOString(),
      }).then(result=>finish(Object.fromEntries(ids.map(id=>[id,new Map(
        (result[id]??[]).filter(row=>Number.isFinite(row.change)).map(row=>[date.format(new Date(row.start)),row.change])
      )])))).catch(()=>finish({},true));
    }
  }
  syncRecentCharges(){
    if(typeof this._hass.callWS!=='function')return;
    const blocks=this.config.blocks.filter(block=>block.type==='expenses');
    this._recentCharges??=new Map();
    for(const block of blocks){
      const {connector_entity:connector,charged_entity:energy,cost_entity:cost,solar_savings_entity:savings,power_entity:power,voltage_entity:voltage}=block.recent_charges??{};
      if(!connector){this._recentCharges.delete(block.id);continue;}
      const counters={energy,cost,savings};
      const ids=[...new Set([connector,...Object.values(counters),power,voltage].filter(Boolean))];
      const range=this._recentChargeRanges?.get(block.id);
      const windowDays=recentChargeWindowDays(this._recentChargeLimits?.get(block.id)??5);
      const timeZone=this._hass.config?.time_zone;
      const key=JSON.stringify([connector,counters,power,voltage,range,windowDays,timeZone]),old=this._recentCharges.get(block.id);
      if(old?.key===key&&(old.loading||Date.now()-old.checked<300000))continue;
      const entry={key,loading:true};
      this._recentCharges.set(block.id,entry);
      this._dirty=true;
      const now=Date.now(),dayMs=86400000;
      const startTime=range?Date.parse(range.from+'T00:00:00Z')-dayMs:now-windowDays*dayMs;
      const endTime=range?Math.min(now,Date.parse(range.to+'T00:00:00Z')+8*dayMs):now;
      const localDay=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'});
      this._hass.callWS({
        type:'history/history_during_period',
        start_time:new Date(startTime).toISOString(),end_time:new Date(endTime).toISOString(),
        entity_ids:ids,minimal_response:true,no_attributes:true,
        significant_changes_only:false,
      }).then(history=>{
        const readings=id=>(history[id]??[]).map(row=>{
          const timestamp=row.lu??row.last_updated;
          return {state:row.s??row.state,time:typeof timestamp==='number'?timestamp*1000:Date.parse(timestamp)};
        }).filter(row=>Number.isFinite(row.time)).sort((a,b)=>a.time-b.time);
        const counterReader=id=>{
          const rows=readings(id).filter(row=>row.state?.trim()&&Number.isFinite(Number(row.state)));
          let index=0,previous;
          return time=>{
            let total=0,known=previous!==undefined;
            while(index<rows.length&&rows[index].time<=time){
              const value=Number(rows[index++].state);
              if(previous!==undefined){
                known=true;
                total+=value>=previous?value-previous:Math.max(0,value);
              }
              previous=value;
            }
            return known?total:undefined;
          };
        };
        const meters=Object.entries(counters).filter(([,id])=>id).map(([name,id])=>[name,counterReader(id)]);
        const totalsAt=time=>Object.fromEntries(meters.map(([name,read])=>[name,read(time)]));
        const sessions=[];
        let start=null,previous;
        for(const {state,time} of readings(connector)){
          if(state==='on'&&previous==='off'){start=time;totalsAt(time);}
          if(state==='off'&&start!==null){
            sessions.push({start,end:time,...totalsAt(time)});
            start=null;
          }
          if(state==='on'||state==='off')previous=state;
        }
        const powerUnit=this.state[power]?.attributes?.unit_of_measurement;
        const powerScale=powerUnit==='W'?0.001:powerUnit==='MW'?1000:1;
        for(const session of sessions){
          session.peakPowerKw=power?sessionPeak(readings(power),session.start,session.end,powerScale,12*3600000):null;
          session.maxVoltage=voltage?sessionPeak(readings(voltage),session.start,session.end,1,12*3600000):null;
          session.chargeType=chargeType(session);
        }
        entry.sessions=sessions.filter(({start})=>{
          if(!range)return true;
          const day=localDay.format(start);
          return day>=range.from&&day<=range.to;
        }).reverse();
      }).catch(()=>{entry.error=true;}).finally(()=>{
        if(this._recentCharges.get(block.id)!==entry)return;
        Object.assign(entry,{loading:false,checked:Date.now()});
        this._dirty=true;
        this.render();
      });
    }
  }
  syncParkedDaily(){
    if(typeof this._hass.callWS!=='function')return;
    const blocks=this.config.blocks.filter(isBatteryBlock);
    this._parkedDaily??=new Map();
    const timeZone=this._hass.config?.time_zone;
    const localDay=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'});
    const today=localDay.format(new Date());
    for(const block of blocks){
      const days=parkedHistoryDays(block);
      const entity=block.battery?.parked?.entity;
      if(!parkedEnabled(block)||!days||!entity){this._parkedDaily.delete(block.id);continue;}
      const key=JSON.stringify([entity,days,today,timeZone]);
      const old=this._parkedDaily.get(block.id);
      if(old?.key===key&&(old.loading||Date.now()-old.checked<300000))continue;
      const entry={key,loading:true,days:old?.days??[]};
      this._parkedDaily.set(block.id,entry);
      const unit=this.state[entity]?.attributes?.unit_of_measurement;
      const scale=unit==='Wh'?0.001:unit==='MWh'?1000:1;
      this._hass.callWS({
        type:'recorder/statistics_during_period',statistic_ids:[entity],period:'day',types:['change'],
        start_time:new Date(Date.now()-(days+1)*86400000).toISOString(),end_time:new Date().toISOString(),
      }).then(result=>{
        const byDate=new Map();
        for(const row of result[entity]??[]){
          if(!Number.isFinite(row.change))continue;
          const date=localDay.format(new Date(row.start));
          byDate.set(date,(byDate.get(date)??0)+Math.max(0,row.change)*scale);
        }
        entry.days=[...byDate.entries()].sort(([a],[b])=>a<b?-1:1).slice(-days)
          .map(([date,kwh])=>({date,kwh,today:date===today}));
      }).catch(()=>{entry.error=true;}).finally(()=>{
        if(this._parkedDaily.get(block.id)!==entry)return;
        Object.assign(entry,{loading:false,checked:Date.now()});
        this._dirty=true;
        this.render();
      });
    }
  }
  syncParkedToday(){
    if(typeof this._hass.callWS!=='function')return;
    const blocks=this.config.blocks.filter(isBatteryBlock);
    this._parkedToday??=new Map();
    const timeZone=this._hass.config?.time_zone;
    const localDay=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'});
    const today=localDay.format(new Date());
    // Local midnight in the HA time zone, as a UTC timestamp.
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
      .formatToParts(new Date()).reduce((out,part)=>({...out,[part.type]:part.value}),{});
    const asUtc=Date.UTC(+parts.year,+parts.month-1,+parts.day,+parts.hour,+parts.minute,+parts.second);
    const midnight=Date.now()-(asUtc-Date.UTC(+parts.year,+parts.month-1,+parts.day));
    for(const block of blocks){
      const options=parkedOptions(block);
      if(!parkedEnabled(block)||(!options.odometer_entity&&!options.shift_entity)){
        this._parkedToday.delete(block.id);continue;
      }
      const sources=batterySources(block,this.config.blocks,this.state);
      const ids=[...new Set([options.odometer_entity,options.shift_entity,sources.charging].filter(Boolean))];
      // Keyed by local day and configuration, refreshed at most every
      // 5 minutes, like Recent trips: no refetch/re-render loop.
      const key=JSON.stringify([ids,today,timeZone,sources.chargingValue]);
      const old=this._parkedToday.get(block.id);
      if(old?.key===key&&(old.loading||Date.now()-old.checked<300000))continue;
      const entry={key,loading:true,today:old?.today};
      this._parkedToday.set(block.id,entry);
      const now=Date.now();
      this._hass.callWS({
        type:'history/history_during_period',
        // A little before midnight so the odometer/gear state at the
        // start of the day is known.
        start_time:new Date(midnight-3600000).toISOString(),end_time:new Date(now).toISOString(),
        entity_ids:ids,minimal_response:true,no_attributes:true,
        significant_changes_only:false,
      }).then(history=>{
        entry.today=parkedTodayFromHistory(history,options,{start:midnight,end:now},{
          charging_entity:sources.charging,charging_value:sources.chargingValue,
          odometer_unit:this.state[options.odometer_entity]?.attributes?.unit_of_measurement
        });
      }).catch(()=>{entry.error=true;}).finally(()=>{
        if(this._parkedToday.get(block.id)!==entry)return;
        Object.assign(entry,{loading:false,checked:Date.now()});
        this._dirty=true;
        this.render();
      });
    }
  }

  syncRecentTrips(){
    if(typeof this._hass.callWS!=='function')return;
    const blocks=this.config.blocks.filter(block=>block.type==='statistics');
    this._recentTrips??=new Map();
    const timeZone=this._hass.config?.time_zone;
    const localDay=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'});
    const today=localDay.format(new Date());
    for(const block of blocks){
      const options=tripOptions(block);
      if(!tripsEnabled(block)){this._recentTrips.delete(block.id);continue;}
      const ids=[...new Set([options.odometer_entity,options.soc_entity,options.speed_entity,options.shift_entity].filter(Boolean))];
      const days=tripDays(block);
      // Keyed by local day and configuration, refreshed at most every
      // 5 minutes: a moving "now" window would refetch and re-render
      // on every sensor update.
      const key=JSON.stringify([ids,days,today,timeZone,options.usable_battery_kwh]);
      const old=this._recentTrips.get(block.id);
      if(old?.key===key&&(old.loading||Date.now()-old.checked<300000))continue;
      const loadedFrom=Date.now()-days*86400000;
      const entry={key,loading:true,trips:old?.trips??[],loadedFrom:old?.loadedFrom};
      this._recentTrips.set(block.id,entry);
      const units={
        odometer:this.state[options.odometer_entity]?.attributes?.unit_of_measurement,
        speed:this.state[options.speed_entity]?.attributes?.unit_of_measurement
      };
      this._hass.callWS({
        type:'history/history_during_period',
        start_time:new Date(loadedFrom).toISOString(),end_time:new Date().toISOString(),
        entity_ids:ids,minimal_response:true,no_attributes:true,
        significant_changes_only:false,
      }).then(history=>{
        entry.trips=buildTrips(history,options,units);
        entry.loadedFrom=loadedFrom;
      }).catch(()=>{entry.error=true;}).finally(()=>{
        if(this._recentTrips.get(block.id)!==entry)return;
        Object.assign(entry,{loading:false,checked:Date.now()});
        this._dirty=true;
        this.render();
      });
    }
  }
  // One chosen calendar day, looked up on demand and cached per date
  // and configuration. A day fully inside the history already loaded
  // for Recent trips is filtered from it without a new request; an
  // older day fetches just that day (plus context after midnight so a
  // late trip can close) with the same trip segmentation. Past days
  // stay cached for the session; today follows the Recent trips
  // refresh. A failed fetch stays cached until the day is cleared and
  // chosen again, like route maps.
  syncTripDays(){
    if(typeof this._hass.callWS!=='function')return;
    this._tripDays??=new Map();
    const timeZone=this._hass.config?.time_zone;
    const today=tripLocalDate(Date.now(),timeZone);
    for(const block of this.config.blocks.filter(item=>item.type==='statistics')){
      const options=tripOptions(block);
      const selected=tripDayPickerEnabled(block)
        ?this._tripDaySelected?.get(block.id):undefined;
      const window=selected?validTripDay(selected,timeZone):null;
      if(!tripsEnabled(block)||!window)continue;
      const key=tripDayCacheKey(block,window.date,timeZone);
      const cached=this._tripDays.get(key);
      const recent=this._recentTrips?.get(block.id);
      const covered=recent&&!recent.loading&&!recent.error
        &&Number.isFinite(recent.loadedFrom)&&window.start>=recent.loadedFrom;
      if(covered){
        if(cached?.source==='recent'&&cached.sourceChecked===recent.checked)continue;
        if(cached?.loading)continue;
        this._tripDays.set(key,{key,blockId:block.id,date:window.date,
          source:'recent',sourceChecked:recent.checked,checked:recent.checked,
          trips:tripsForDay(recent.trips,window)});
        continue;
      }
      if(cached){
        // Today is still moving: refresh it at most every 5 minutes,
        // the Recent trips cadence. Past days never change.
        const stale=window.date===today&&!cached.loading
          &&Date.now()-(cached.checked??0)>=300000;
        if(!stale)continue;
        this._tripDays.delete(key);
      }else if(recent?.loading&&window.end>Date.now()-tripDays(block)*86400000){
        // The day may be covered by the history already on its way;
        // wait for it instead of asking twice.
        continue;
      }
      const ids=[...new Set([options.odometer_entity,options.soc_entity,
        options.speed_entity,options.shift_entity].filter(Boolean))];
      const entry={key,blockId:block.id,date:window.date,loading:true,trips:[]};
      this._tripDays.set(key,entry);
      while(this._tripDays.size>40)this._tripDays.delete(this._tripDays.keys().next().value);
      const units={
        odometer:this.state[options.odometer_entity]?.attributes?.unit_of_measurement,
        speed:this.state[options.speed_entity]?.attributes?.unit_of_measurement
      };
      this._hass.callWS({
        type:'history/history_during_period',
        // From local midnight, with the state at midnight included so
        // odometer/SOC/gear at the day boundary are known, plus half a
        // day of context so a trip starting late can still close;
        // trips are then kept by their start day.
        start_time:new Date(window.start).toISOString(),
        end_time:new Date(Math.min(window.end+12*3600000,Date.now())).toISOString(),
        entity_ids:ids,minimal_response:true,no_attributes:true,
        significant_changes_only:false,include_start_time_state:true,
      }).then(history=>{
        entry.trips=tripsForDay(buildTrips(history,options,units),window);
      }).catch(()=>{entry.error=true;}).finally(()=>{
        if(this._tripDays.get(key)!==entry)return;
        Object.assign(entry,{loading:false,checked:Date.now()});
        this._dirty=true;
        this.render();
      });
    }
  }
  // Route maps are fetched on demand, only for the trip the user
  // opened, and cached per trip so sensor updates never re-request
  // history or re-render in a loop. A failed fetch stays cached as
  // an error until the user closes and reopens the route.
  // A trip open for its route may come from the recent list or from
  // the chosen calendar day; both share the same route cache.
  tripByStart(block,start){
    const recent=this._recentTrips?.get(block.id)?.trips
      ?.find(item=>item.start===start);
    if(recent)return recent;
    const timeZone=this._hass?.config?.time_zone;
    const selected=tripDayPickerEnabled(block)
      ?this._tripDaySelected?.get(block.id):undefined;
    if(!selected)return undefined;
    return this._tripDays?.get(tripDayCacheKey(block,selected,timeZone))
      ?.trips?.find(item=>item.start===start);
  }
  syncTripRoutes(){
    if(typeof this._hass.callWS!=='function')return;
    this._tripRoutes??=new Map();
    for(const block of this.config.blocks.filter(item=>item.type==='statistics')){
      const options=tripOptions(block);
      const source=tripRouteSource(options);
      const openStart=this._tripRouteOpen?.get(block.id);
      if(!source||openStart===undefined)continue;
      const trip=this.tripByStart(block,openStart);
      if(!trip)continue;
      const key=tripRouteKey(block.id,source,trip);
      if(this._tripRoutes.has(key))continue;
      const entry={loading:true};
      this._tripRoutes.set(key,entry);
      while(this._tripRoutes.size>40)this._tripRoutes.delete(this._tripRoutes.keys().next().value);
      const margin=15*60000;
      this._hass.callWS({
        type:'history/history_during_period',
        start_time:new Date(trip.start-margin).toISOString(),
        end_time:new Date(Math.min(trip.end+margin,Date.now())).toISOString(),
        entity_ids:source.kind==='coordinates'
          ?[source.latitude,source.longitude]:[source.location],
        // Tracker attributes carry latitude/longitude, so they must
        // be kept there; coordinate sensors only need their numeric
        // state history, which Recorder always keeps.
        minimal_response:true,no_attributes:source.kind==='coordinates',
        significant_changes_only:false,include_start_time_state:true,
      }).then(history=>{
        const window={start:trip.start,end:trip.end};
        entry.points=decimateRoutePoints(source.kind==='coordinates'
          ?routePointsFromCoordinateHistory(
            history?.[source.latitude],history?.[source.longitude],window)
          :routePointsFromHistory(history?.[source.location],window));
      }).catch(()=>{entry.error=true;}).finally(()=>{
        if(this._tripRoutes.get(key)!==entry)return;
        entry.loading=false;
        this._dirty=true;
        this.render();
      });
    }
  }
  recentCharges(block){
    if(!block.recent_charges?.connector_entity)return '';
    const entry=this._recentCharges?.get(block.id);
    const timeZone=this._hass.config?.time_zone;
    const date=new Intl.DateTimeFormat(this.lang,{timeZone,weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
    const unit=this.state[block.recent_charges.charged_entity]?.attributes?.unit_of_measurement??'';
    const id=escape(block.id);
    const limit=this._recentChargeLimits?.get(block.id)??5;
    const range=this._recentChargeRanges?.get(block.id);
    const draft=this._recentChargeDrafts?.get(block.id)??range;
    const today=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const sessions=visibleChargeSessions(entry?.sessions,block.recent_charges.hide_no_charge_sessions===true,unit||'kWh');
    const rows=sessions.slice(0,limit).map(session=>{
      const minutes=Math.round((session.end-session.start)/60000);
      const duration=[minutes>=60?Math.floor(minutes/60)+' h':'',minutes%60+' min'].filter(Boolean).join(' ');
      const noCharge=isNoChargeSession(session,unit||'kWh');
      const energy=noCharge?this.t('Sin carga · esperando excedentes'):Number.isFinite(session.energy)?[format(session.energy,2,this.lang),unit].filter(Boolean).join(' '):'';
      const showAmount=(value,id,label,className)=>{
        const unit=this.state[id]?.attributes?.unit_of_measurement??'';
        return `<small class="${className}">${escape(this.t(label)+' · '+[format(value,2,this.lang),unit].filter(Boolean).join(' '))}</small>`;
      };
      const savings=!noCharge&&session.savings>0?showAmount(session.savings,block.recent_charges.solar_savings_entity,'Ahorro solar','ve-charge-savings'):'';
      const cost=!noCharge&&Number.isFinite(session.cost)&&(session.cost>0||!savings)?showAmount(session.cost,block.recent_charges.cost_entity,'Coste de carga','ve-charge-cost'):'';
      const badge=!noCharge&&session.chargeType?` <span class="ve-charge-type ve-charge-type-${session.chargeType.toLowerCase()}" title="${escape(this.t(session.chargeType==='DC'?'Carga rápida en corriente continua':'Carga en corriente alterna'))}">${session.chargeType}</span>`:'';
      return `<li><div><b>${escape(date.format(session.start))}</b>${badge}<small>${escape(duration)}</small></div><div class="ve-recent-amount"><b>${escape(energy)}</b>${cost}${savings}</div></li>`;
    }).join('');
    const message=entry?.loading?'Cargando estadísticas…':entry?.error?'Estadísticas no disponibles.':'No hay sesiones en este periodo.';
    const shortNote=!entry?.loading&&!entry?.error&&entry?.sessions&&sessions.length<limit
      ?`<small role="status">${escape(this.t('Solo hay {count} sesiones visibles en el historial disponible.').replace('{count}',sessions.length))}</small>`:'';
    const last=lastChargeSession(entry?.sessions,unit||'kWh');
    const lastSummary=last?[this.t('Última carga'),date.format(last.start),last.chargeType??'',
      Number.isFinite(last.energy)?[format(last.energy,2,this.lang),unit].filter(Boolean).join(' '):''].filter(Boolean).join(' · '):'';
    return `<style>
      .ve-recent-charges{margin:8px 12px;padding:8px;border:1px solid var(--divider-color);border-radius:10px}
      .ve-recent-charges .ve-recent-amount{text-align:end;white-space:nowrap;flex-shrink:0}
      .ve-charge-options{margin:2px 0}
      .ve-charge-options summary{min-height:28px;line-height:28px;cursor:pointer;font-size:.85em;color:var(--secondary-text-color)}
      .ve-charge-controls{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:end;margin:4px 0}
      .ve-charge-controls label{font-size:.85em;color:var(--secondary-text-color);display:flex;flex-wrap:wrap;align-items:center;gap:4px}
      .ve-charge-controls input,.ve-charge-controls select,.ve-charge-controls button{font:inherit;color:var(--primary-text-color);background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:6px;padding:4px}
      .ve-recent-charges .ve-charge-cost{color:var(--error-color,#db4437)}
      .ve-recent-charges .ve-charge-savings{color:var(--success-color,#43a047)}
      .ve-charge-type{display:inline-block;vertical-align:2px;margin-inline-start:6px;padding:1px 7px;border-radius:999px;font-size:.72em;font-weight:700;letter-spacing:.04em;line-height:1.5}
      .ve-charge-type-ac{color:var(--success-color,#43a047);background:color-mix(in srgb,var(--success-color,#43a047) 16%,transparent)}
      .ve-charge-type-dc{color:var(--info-color,#2196f3);background:color-mix(in srgb,var(--info-color,#2196f3) 16%,transparent)}
      .ve-recent-charges h3,.ve-recent-charges ul{margin:0;padding:0}
      .ve-recent-charges h3{font-size:1em}
      .ve-recent-charges>summary{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 12px;cursor:pointer;min-height:32px;padding:4px 2px}
      .ve-recent-charges>summary:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
      .ve-charge-last{color:var(--secondary-text-color);font-size:12px}
      .ve-recent-charges li{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--divider-color)}
      .ve-recent-charges li:last-child{border-bottom:0;padding-bottom:0}
      .ve-recent-charges small{display:block;color:var(--secondary-text-color);margin-top:1px;line-height:1.25}
    </style><details class="ve-recent-charges" data-recent-charges="${id}"${this._recentChargesOpen?.has(block.id)?' open':''}><summary><h3>${escape(this.t('Cargas recientes'))}</h3>${lastSummary?`<span class="ve-charge-last">${escape(lastSummary)}</span>`:''}</summary>
      <details class="ve-charge-options" data-charge-options="${id}" ${this._chargeOptionsOpen?.has(block.id)?'open':''}>
      <summary>${escape(this.t('Periodo de carga'))} · ${limit}</summary>
      <div class="ve-charge-controls">
        <label>${escape(this.t('Sesiones a mostrar'))} <select data-charge-limit="${id}">${[5,10,20].map(value=>`<option value="${value}" ${value===limit?'selected':''}>${value}</option>`).join('')}</select></label>
        <label>${escape(this.t('Periodo de carga'))} <select data-charge-period="${id}"><option value="recent">${escape(this.t('Recientes'))}</option><option value="custom" ${this._recentChargeCustom?.has(block.id)?'selected':''}>${escape(this.t('Personalizado'))}</option></select></label>
      </div>
      ${this._recentChargeCustom?.has(block.id)?`<form class="ve-charge-controls" data-charge-range="${id}">
        <label>${escape(this.t('Desde'))}<input required type="date" name="from" max="${today}" value="${escape(draft?.from??today)}"></label>
        <label>${escape(this.t('Hasta'))}<input required type="date" name="to" max="${today}" value="${escape(draft?.to??today)}"></label>
        <button type="submit">${escape(this.t('Aplicar'))}</button>
      </form>`:''}
      </details>
      ${rows?`<ul>${rows}</ul>${shortNote}`:`<small role="status">${escape(this.t(message))}</small>`}</details>`;
  }
  vehicleStatistics(block){
    const settings=block.statistics??{};
    const metrics=Object.entries(VEHICLE_STATISTICS).filter(([key])=>settings[key]);
    const trips=renderRecentTrips(this,block);
    if(!metrics.length)return trips||`<p class="empty">${escape(this.t('Configura los sensores de estadísticas.'))}</p>`;
    const entry=this._vehicleStatistics?.get(block.id);
    const {period,from,to,latest,includeToday,partialDay}=this.statisticsRange(block.id);
    const draft=this._statisticsDrafts?.get(block.id)??{from,to};
    const control=`<label style="display:block;padding:0 12px 8px">${escape(this.t('Días completos'))} <select data-statistics-period="${escape(block.id)}">${[7,30,90,'custom'].map(value=>`<option value="${value}" ${period===value?'selected':''}>${value==='custom'?escape(this.t('Personalizado')):value}</option>`).join('')}</select></label>
      <label style="display:block;padding:0 12px 8px"><input type="checkbox" data-statistics-today="${escape(block.id)}" ${includeToday?'checked':''}> ${escape(this.t('Incluir hoy'))}</label>
      ${period==='custom'?`<form data-statistics-range="${escape(block.id)}" style="display:flex;gap:8px;align-items:end;flex-wrap:wrap;padding:0 12px 8px">
        <label>${escape(this.t('Desde'))}<input style="display:block" required name="from" type="date" max="${latest}" value="${escape(draft.from)}"></label>
        <label>${escape(this.t('Hasta'))}<input style="display:block" required name="to" type="date" max="${latest}" value="${escape(draft.to)}"></label>
        <button type="submit">${escape(this.t('Aplicar'))}</button></form>`:''}`;
    if(!entry||entry.loading||entry.error)return control+`<p class="empty" role="status">${escape(this.t(entry?.loading?'Cargando estadísticas…':'Estadísticas no disponibles.'))}</p>`+trips;
    const selection=this._statisticsSelection?.get(block.id);
    const selected=metrics.some(([key])=>key===selection?.metric)?selection.metric:metrics[0][0];
    const dateFormat=new Intl.DateTimeFormat(this.lang,{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
    const date=day=>dateFormat.format(new Date(day+'T00:00:00Z'));
    const items=metrics.map(([key,label])=>{
      const id=settings[key],unit=this.state[id]?.attributes?.unit_of_measurement??'';
      const readings=entry.dates.map(day=>entry.data[id]?.get(day)),valid=readings.filter(Number.isFinite);
      const display=value=>Number.isFinite(value)?[format(value,key==='distance_entity'?0:2,this.lang),unit].filter(Boolean).join(' '):this.t('Sin datos');
      return {key,label,readings,valid,display,total:valid.length?valid.reduce((sum,value)=>sum+value,0):null};
    });
    const item=items.find(metric=>metric.key===selected);
    const completeDays=entry.dates.length-(partialDay?1:0);
    const groupSize=Math.max(1,Math.ceil(completeDays/(partialDay?29:30)));
    const axisDate=new Intl.DateTimeFormat(this.lang,{timeZone:'UTC',day:'numeric',month:'short'});
    const axis=[entry.dates[0],entry.dates[Math.floor((entry.dates.length-1)/2)],entry.dates.at(-1)];
    const coverage=(count,total)=>this.t('{count} de {total} días con datos').replace('{count}',count).replace('{total}',total);
    const groups=[];
    for(let index=0;index<entry.dates.length;){
      const end=index===completeDays?index+1:Math.min(index+groupSize,completeDays);
      const values=item.readings.slice(index,end).filter(Number.isFinite);
      groups.push({first:entry.dates[index],last:entry.dates[end-1],count:values.length,days:end-index,value:values.length?values.reduce((sum,value)=>sum+value,0):null});
      index=end;
    }
    const values=groups.map(group=>group.value).filter(Number.isFinite);
    const minimum=Math.min(0,...values),maximum=Math.max(0,...values),scale=maximum-minimum||1;
    const dayText=index=>{
      const {first,last,value,count,days}=groups[index];
      const label=first===last?date(first):date(first)+' – '+date(last);
      return [label,first===partialDay?this.t('Hoy (parcial)'):'',item.display(value),days>1&&count<days?coverage(count,days):''].filter(Boolean).join(' · ');
    };
    const blockKey=escape(block.id);
    const summary=items.map(metric=>`<button type="button" class="ve-stat-total" data-statistics-metric="${blockKey}" value="${escape(metric.key)}" aria-pressed="${metric.key===selected}"><span>${escape(this.t(metric.label))}</span><b>${escape(metric.display(metric.total))}</b></button>`).join('');
    const bars=groups.map(({first,value},index)=>{
      const valid=Number.isFinite(value);
      const bottom=(Math.min(0,valid?value:0)-minimum)/scale*100;
      const height=valid?Math.max(2,Math.abs(value)/scale*100):2;
      return `<button type="button" class="ve-stat-bar${!valid?' ve-stat-gap':value===0?' ve-stat-zero':''}${first===partialDay?' ve-stat-partial':''}" data-statistics-day="${blockKey}" value="${index}" aria-pressed="${selection?.day===index}" aria-label="${escape(dayText(index))}" title="${escape(dayText(index))}"><span style="bottom:${bottom}%;height:${height}%"></span></button>`;
    }).join('');
    return control+`<style>
      .ve-stats{padding:0 12px 12px}
      .ve-stat-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:9px 0 12px}
      .ve-stat-total{min-width:0;padding:9px;text-align:start;border:1px solid var(--divider-color);border-radius:10px;background:transparent;color:var(--primary-text-color);font:inherit;cursor:pointer;overflow-wrap:anywhere}
      .ve-stat-total[aria-pressed=true]{border-color:var(--primary-color)}
      .ve-stat-total span,.ve-stat-total b{display:block;line-height:1.35}
      .ve-stat-total span,.ve-stat-range{color:var(--secondary-text-color);font-size:.85em}
      .ve-stat-total b{margin-top:4px;font-size:1.25em;font-variant-numeric:tabular-nums}
      .ve-stat-chart{display:grid;height:66px;gap:1px;margin:4px 0}
      .ve-stat-bar{border:0;background:transparent;position:relative;padding:0;min-width:0;cursor:pointer}
      .ve-stat-bar[aria-pressed=true]{outline:1px solid var(--primary-text-color);outline-offset:-1px}
      .ve-stat-meta,.ve-stat-axis{display:flex;justify-content:space-between;align-items:baseline;gap:4px 10px}
      .ve-stat-meta{flex-wrap:wrap}
      .ve-stat-bar span{position:absolute;inset-inline:1px;border-radius:2px;pointer-events:none;background:var(--primary-color)}
      .ve-stat-partial{border-inline:1px dashed var(--secondary-text-color)}
      .ve-stat-zero span{min-height:2px}
      .ve-stat-gap span{height:0!important;border-top:1px dashed var(--secondary-text-color);border-radius:0;background:none;opacity:.65}
    </style>
    <div class="ve-stats">
      <div class="ve-stat-meta"><small class="ve-stat-range">${escape(date(entry.dates[0])+' – '+date(entry.dates.at(-1)))}</small><small class="ve-stat-range">${escape(coverage(item.valid.length,entry.dates.length))}</small></div>
      <div class="ve-stat-grid">${summary}</div>
      ${item.valid.length?`<div class="ve-stat-chart" role="group" aria-label="${escape(this.t(item.label))}" style="grid-template-columns:repeat(${groups.length},minmax(0,1fr))">${bars}</div>
      <div class="ve-stat-axis ve-stat-range" aria-hidden="true">${axis.map((day,index)=>`<span>${axis.indexOf(day)===index?escape(axisDate.format(new Date(day+'T00:00:00Z'))):''}</span>`).join('')}</div>
      <small class="ve-stat-range" role="status">${groups[selection?.day]?escape(dayText(selection.day)):partialDay?escape(this.t('Hoy (parcial)')):''}</small>`:`<p class="empty">${escape(this.t('Sin datos'))}</p>`}
    </div>`+trips;
  }
  render(){
    if(!this._hass||!this.config)return;
    // HA state objects are immutable: compare only entities used by this card.
    if(this._editingSlider||this._batteryConfirm)return;
    this.syncVehicleStatistics();
    this.syncRecentCharges();
    this.syncParkedDaily();
    this.syncParkedToday();
    this.syncRecentTrips();
    this.syncTripDays();
    this.syncTripRoutes();
    const states=[...this._entities].map(id=>this.state[id]);
    if(this.config.blocks.some(isBatteryBlock))states.push(this._hass.services);
    const unchanged=!this._dirty&&this._renderLanguage===this.lang&&this._renderUser===this._hass.user&&this._renderStates?.length===states.length&&states.every((state,i)=>state===this._renderStates[i]);
    if(unchanged){if(this._mapHosts?.length)this.syncMaps();return;}
    this._dirty=false;this._renderStates=states;this._renderLanguage=this.lang;this._renderUser=this._hass.user;
    const blocks=this.config.blocks;
    if(!blocks.length){
      this._mapHosts=[];
      this.shadowRoot.innerHTML=`<style>${styles}</style><ha-card><p class="empty">${this.t('Elige y añade al menos un apartado para crear la tarjeta.')}</p></ha-card>`;
      return;
    }
        const sources=new Map(blocks.filter(isBatteryBlock).map(block=>[block,batterySources(block,blocks,this.state)]));
    const embedded=new Set();
    for(const source of sources.values()){
      for(const kind of ['powerBlock','limitsBlock']){
        if(!source[kind])continue;
        if(embedded.has(source[kind]))delete source[kind];
        else embedded.add(source[kind]);
      }
    }
    const renderSection=block=>{
      if(block.type==='actions'&&!block.fields?.some(field=>field.entity))return '';
      if(block.type==='map'&&!block.entity)return '';
      let content='';if(sources.has(block)){content=renderBattery(this,block,sources.get(block),renderSection);}else switch(block.type){case'start':content=this.start(block);break;case'fields':content=this.fields(block.fields);break;case'power':content=this.power(block);break;case'modes':case'actions':content=this.controls(block);break;case'limits':content=this.limits(block);break;case'tyres':content=this.tyres(block);break;case'expenses':content=this.expenses(block);break;case'statistics':content=this.vehicleStatistics(block);break;case'map':content=`<div data-map="${escape(block.id)}"></div>`;break;default:content=`<p class="empty">${this.t('Bloque no compatible.')}</p>`;}
      const title=sources.has(block)&&(!block.title||block.type==='modes'&&standardLabel(block.title,'es')==='Modos de carga')?this.t('Batería'):this.label(block.title);
      const freshness=this.blockFreshness(block);return `<section class="${freshness.status==='stale'?'data-stale':''}" data-block="${escape(block.id)}">${title?`<header>${escape(title)}</header>`:''}${this.freshnessBadge(block,freshness)}${content}${this.label(block.note)?`<footer>${escape(this.label(block.note))}</footer>`:''}</section>`;};
    const body=blocks.filter(block=>!embedded.has(block)).map(renderSection).join('');
    const adviceOpen=new Set([...this.shadowRoot.querySelectorAll('[data-tyre-advice] details[open]')].map(el=>el.closest('[data-tyre-advice]').dataset.tyreAdvice));
    const alertsOpen=this.shadowRoot.querySelector?.('[data-alert-summary] details')?.open;
    const maps=new Map([...this.shadowRoot.querySelectorAll('[data-map]')].filter(h=>h.card).map(h=>[h.dataset.map,h]));
    this.shadowRoot.innerHTML=`<style>${styles}${plainFieldStyles}${rainStyles}${vehicleStatusStyles}${compactStyles}${powerLayoutStyles}${vehicleMapStyles}${valueColorStyles}${recommendationStyles}${freshnessStyles}${alertSummaryStyles}${chargingSourceStyles}${batteryStyles}.empty{padding:8px 16px;color:var(--secondary-text-color)}.feedback{padding:8px 16px;font-size:12px}.feedback:empty{display:none}.vehicle-badge:disabled{opacity:.5;cursor:default}section+section{margin-top:10px}.card-title{font-size:20px}button{min-height:44px}.car .date{font-size:8px}</style><ha-card>${!isStandaloneBattery(blocks)&&this.label(this.config.title)?`<header class="card-title" style="display:flex;align-items:center;justify-content:space-between;gap:8px"><span>${escape(this.label(this.config.title))}</span>${this.otaHeader(this.config.blocks?.find(b=>b.type==='start'))}</header>`:''}<div data-alert-summary>${this.alertSummary()}</div>${body||`<p class="empty">${this.t('Abre Editar y añade tu primer bloque.')}</p>`}<div role="status" class="feedback">${escape(this.feedback??'')}</div></ha-card>`;
    for(const host of this.shadowRoot.querySelectorAll('[data-map]')){const old=maps.get(host.dataset.map);const block=this.config.blocks.find(b=>b.id===host.dataset.map);if(old&&old.mapConfig===JSON.stringify(block))host.replaceWith(old);}
    for(const host of this.shadowRoot.querySelectorAll('[data-tyre-advice]')){host._adviceMarkup=host.innerHTML;if(adviceOpen.has(host.dataset.tyreAdvice)&&host.querySelector('details'))host.querySelector('details').open=true;}
    this.bindAlertSummary();if(alertsOpen){const details=this.shadowRoot.querySelector?.('[data-alert-summary] details');if(details)details.open=true;}
    for(const el of this.shadowRoot.querySelectorAll('[data-battery-heat]')){
      const block=blocks.find(item=>item.id===el.closest('[data-block]').dataset.block);
      el.onclick=()=>this.runBatteryPreheat(block,el.dataset.batteryHeat);
    }
    const fields=this.allFields();
    this.shadowRoot.querySelectorAll('[data-field]').forEach(el=>el.addEventListener('click',()=>this.activate(fields.find(f=>f.id===el.dataset.field))));
    const statuses=this.config.blocks.flatMap(b=>b.vehicle_status??[]);
    this.shadowRoot.querySelectorAll('[data-vehicle-status]').forEach(el=>el.addEventListener('click',()=>{const item=statuses.find(item=>item.id===el.dataset.vehicleStatus);if(item?.entity&&this.state[item.entity])this.moreInfo(item.entity);}));
    this.shadowRoot.querySelectorAll('[data-cabin-temp]').forEach(el=>el.addEventListener('click',async()=>{
      const id=el.dataset.cabinTarget,st=this.state[id],a=st?.attributes;
      if(!id?.startsWith('climate.')||!a||st.state==='unavailable'||this._cabinActionPending)return;
      const target=Number(a.temperature),min=Number(a.min_temp),max=Number(a.max_temp),step=Number(a.target_temp_step??1);
      if(![target,min,max,step].every(Number.isFinite)||step<=0||min>max)return;
      const temperature=Math.max(min,Math.min(max,Number((target+Number(el.dataset.cabinTemp)*step).toFixed(3))));
      if(temperature===target)return;
      this._cabinActionPending=true;
      try{await this._hass.callService('climate','set_temperature',{entity_id:id,temperature});}
      catch{this.feedback=this.t('No se pudo enviar la orden.');this._dirty=true;this.render();}
      finally{this._cabinActionPending=false;}
    }));
    this.shadowRoot.querySelectorAll('[data-charge-options]').forEach(details=>details.addEventListener('toggle',()=>{
      this._chargeOptionsOpen??=new Set();
      if(details.open)this._chargeOptionsOpen.add(details.dataset.chargeOptions);
      else this._chargeOptionsOpen.delete(details.dataset.chargeOptions);
    }));
    for(const [selector,key,setName] of [
      ['[data-parked-consumption]','parkedConsumption','_parkedOpen'],
      ['[data-recent-charges]','recentCharges','_recentChargesOpen'],
      ['[data-recent-trips]','recentTrips','_recentTripsOpen']]){
      this.shadowRoot.querySelectorAll(selector).forEach(details=>{
        const remember=()=>{
          this[setName]??=new Set();
          if(details.open)this[setName].add(details.dataset[key]);
          else this[setName].delete(details.dataset[key]);
        };
        details.addEventListener('toggle',remember);
        // Record the intent on summary click, before the async toggle event:
        // a sensor update re-rendering in between must not reopen a section
        // the user just closed (or close one they just opened).
        details.querySelector('summary')?.addEventListener('click',()=>{
          this[setName]??=new Set();
          if(details.open)this[setName].delete(details.dataset[key]);
          else this[setName].add(details.dataset[key]);
        });
      });
    }
    // A tile that fails to load (offline, provider error) is removed
    // so the route stays readable over the neutral background instead
    // of showing a broken or blocked image.
    this.shadowRoot.querySelectorAll('.ve-trip-route-tile').forEach(tile=>
      tile.addEventListener('error',()=>tile.remove()));
    this.shadowRoot.querySelectorAll('[data-trip-route]').forEach(button=>button.addEventListener('click',()=>{
      const blockId=button.dataset.tripRoute,start=Number(button.dataset.tripStart);
      this._tripRouteOpen??=new Map();
      if(this._tripRouteOpen.get(blockId)===start)this._tripRouteOpen.delete(blockId);
      else{
        this._tripRouteOpen.set(blockId,start);
        // Reopening after a failed fetch retries it once.
        const block=this.config.blocks.find(item=>item.id===blockId);
        const trip=block?this.tripByStart(block,start):undefined;
        if(block&&trip){
          const key=tripRouteKey(blockId,tripRouteSource(tripOptions(block)),trip);
          if(this._tripRoutes?.get(key)?.error)this._tripRoutes.delete(key);
        }
      }
      this._dirty=true;
      this.render();
    }));
    // Enlarged route map: clicking the inline map opens a modal
    // reusing the already loaded points (no new history request).
    // The view lives on the card, so sensor re-renders keep the
    // modal open with its zoom and pan; gestures redraw only the
    // modal SVG so pointer capture survives the move.
    const dropFailedTiles=root=>root.querySelectorAll('.ve-trip-route-tile')
      .forEach(tile=>tile.addEventListener('error',()=>tile.remove()));
    this.shadowRoot.querySelectorAll('[data-trip-route-map]').forEach(button=>
      button.addEventListener('click',()=>{
        const blockId=button.dataset.tripRouteMap,start=Number(button.dataset.tripStart);
        const block=this.config.blocks.find(item=>item.id===blockId);
        const trip=block?this.tripByStart(block,start):undefined;
        if(!block||!trip)return;
        const key=tripRouteKey(blockId,tripRouteSource(tripOptions(block)),trip);
        const points=this._tripRoutes?.get(key)?.points??[];
        const layout=routeMapLayout(points,
          {width:ROUTE_MAP_MODAL_WIDTH,height:ROUTE_MAP_MODAL_HEIGHT});
        if(!layout)return;
        this._tripRouteModal={blockId,start:trip.start,end:trip.end,
          distance:trip.distance,distanceUnit:trip.distanceUnit,points,
          view:{zoom:layout.zoom,center:layout.center}};
        this._tripRouteModalFocus=true;
        this._dirty=true;
        this.render();
      }));
    const modalBackdrop=this.shadowRoot.querySelector?.('[data-trip-route-modal]');
    if(modalBackdrop&&this._tripRouteModal){
      const closeModal=()=>{
        const blockId=this._tripRouteModal?.blockId;
        this._tripRouteModal=undefined;
        this._tripRouteModalReturnFocus=blockId;
        this._dirty=true;
        this.render();
      };
      modalBackdrop.addEventListener('click',event=>{
        if(event.target===modalBackdrop)closeModal();
      });
      modalBackdrop.addEventListener('keydown',event=>{
        if(event.key==='Escape'){event.preventDefault();closeModal();}
      });
      modalBackdrop.querySelector('[data-trip-route-close]')
        ?.addEventListener('click',closeModal);
      const mapHost=modalBackdrop.querySelector('[data-trip-route-modal-map]');
      const applyView=view=>{
        const modal=this._tripRouteModal;
        if(!modal||!mapHost)return;
        if(view.zoom===modal.view.zoom
          &&Math.abs(view.center.x-modal.view.center.x)<1e-12
          &&Math.abs(view.center.y-modal.view.center.y)<1e-12)return;
        modal.view=view;
        const svg=mapHost.querySelector('svg');
        if(svg){
          const holder=document.createElement('div');
          holder.innerHTML=routeMapSvg(this,modal.points,view,
            ROUTE_MAP_MODAL_WIDTH,ROUTE_MAP_MODAL_HEIGHT);
          svg.replaceWith(holder.firstElementChild);
          dropFailedTiles(mapHost);
        }
        modalBackdrop.querySelectorAll('[data-trip-route-zoom]').forEach(button=>{
          button.disabled=Number(button.dataset.tripRouteZoom)>0
            ?view.zoom>=ROUTE_MAP_MAX_ZOOM:view.zoom<=ROUTE_MAP_MIN_ZOOM;
        });
      };
      modalBackdrop.querySelectorAll('[data-trip-route-zoom]').forEach(button=>
        button.addEventListener('click',()=>applyView(zoomRouteMapView(
          this._tripRouteModal.view,Number(button.dataset.tripRouteZoom),
          ROUTE_MAP_MODAL_WIDTH,ROUTE_MAP_MODAL_HEIGHT))));
      if(mapHost){
        const anchorOf=event=>{
          const rect=mapHost.getBoundingClientRect();
          return {x:(event.clientX-rect.left)/rect.width*ROUTE_MAP_MODAL_WIDTH,
            y:(event.clientY-rect.top)/rect.height*ROUTE_MAP_MODAL_HEIGHT,
            scaleX:ROUTE_MAP_MODAL_WIDTH/rect.width,
            scaleY:ROUTE_MAP_MODAL_HEIGHT/rect.height};
        };
        mapHost.addEventListener('wheel',event=>{
          event.preventDefault();
          applyView(zoomRouteMapView(this._tripRouteModal.view,
            event.deltaY<0?1:-1,ROUTE_MAP_MODAL_WIDTH,ROUTE_MAP_MODAL_HEIGHT,
            anchorOf(event)));
        },{passive:false});
        mapHost.addEventListener('dblclick',event=>{
          event.preventDefault();
          applyView(zoomRouteMapView(this._tripRouteModal.view,1,
            ROUTE_MAP_MODAL_WIDTH,ROUTE_MAP_MODAL_HEIGHT,anchorOf(event)));
        });
        // Drag to pan (mouse or one finger); two fingers pinch to
        // zoom around their midpoint. Pointer capture on the host
        // keeps the gesture even when the SVG is redrawn.
        const pointers=new Map();
        let gesture=null;
        mapHost.addEventListener('pointerdown',event=>{
          if(event.target.closest('[data-trip-route-zoom]'))return;
          mapHost.setPointerCapture?.(event.pointerId);
          pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
          const points=[...pointers.values()];
          gesture={view:this._tripRouteModal.view,
            x:event.clientX,y:event.clientY,
            distance:points.length===2
              ?Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y):0,
            mid:points.length===2
              ?{clientX:(points[0].x+points[1].x)/2,
                clientY:(points[0].y+points[1].y)/2}:null};
        });
        mapHost.addEventListener('pointermove',event=>{
          if(!pointers.has(event.pointerId)||!gesture)return;
          pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
          const points=[...pointers.values()];
          if(points.length===2&&gesture.distance>0){
            const distance=Math.hypot(points[0].x-points[1].x,
              points[0].y-points[1].y);
            const mid={clientX:(points[0].x+points[1].x)/2,
              clientY:(points[0].y+points[1].y)/2};
            const anchor=anchorOf(mid);
            const zoomed=zoomRouteMapView(gesture.view,
              Math.round(Math.log2(distance/gesture.distance)),
              ROUTE_MAP_MODAL_WIDTH,ROUTE_MAP_MODAL_HEIGHT,anchor);
            applyView(panRouteMapView(zoomed,
              (mid.clientX-gesture.mid.clientX)*anchor.scaleX,
              (mid.clientY-gesture.mid.clientY)*anchor.scaleY,
              ROUTE_MAP_MODAL_WIDTH,ROUTE_MAP_MODAL_HEIGHT));
          }else if(points.length===1){
            const anchor=anchorOf(event);
            applyView(panRouteMapView(gesture.view,
              (event.clientX-gesture.x)*anchor.scaleX,
              (event.clientY-gesture.y)*anchor.scaleY,
              ROUTE_MAP_MODAL_WIDTH,ROUTE_MAP_MODAL_HEIGHT));
          }
        });
        const endPointer=event=>{
          pointers.delete(event.pointerId);
          if(!pointers.size)gesture=null;
          else{
            // One finger left after a pinch: restart the drag from
            // here so the map does not jump.
            const [point]=pointers.values();
            gesture={view:this._tripRouteModal.view,
              x:point.x,y:point.y,distance:0,mid:null};
          }
        };
        mapHost.addEventListener('pointerup',endPointer);
        mapHost.addEventListener('pointercancel',endPointer);
      }
      if(this._tripRouteModalFocus){
        this._tripRouteModalFocus=false;
        modalBackdrop.querySelector('[data-trip-route-close]')?.focus();
      }
    }else if(this._tripRouteModalReturnFocus){
      const blockId=this._tripRouteModalReturnFocus;
      this._tripRouteModalReturnFocus=undefined;
      this.shadowRoot.querySelector?.(
        `[data-trip-route-map="${CSS.escape(blockId)}"]`)?.focus();
    }
    this.shadowRoot.querySelectorAll('[data-trip-day]').forEach(input=>{
      const blockId=input.dataset.tripDay;
      // Keep the half-typed date across sensor re-renders without
      // applying it; only a complete chosen date takes effect.
      input.addEventListener('input',()=>{
        this._tripDayDrafts??=new Map();
        this._tripDayDrafts.set(blockId,input.value);
      });
      input.addEventListener('change',()=>{
        this._tripDaySelected??=new Map();
        this._tripDayDrafts?.delete(blockId);
        const window=validTripDay(input.value,this._hass?.config?.time_zone);
        if(window)this._tripDaySelected.set(blockId,window.date);
        else this._tripDaySelected.delete(blockId);
        this._dirty=true;
        this.render();
      });
    });
    this.shadowRoot.querySelectorAll('[data-trip-day-clear]').forEach(button=>
      button.addEventListener('click',()=>{
        const blockId=button.dataset.tripDayClear;
        const selected=this._tripDaySelected?.get(blockId);
        this._tripDaySelected?.delete(blockId);
        this._tripDayDrafts?.delete(blockId);
        // Clearing also forgets a failed lookup, so choosing the same
        // day again retries it once.
        const block=this.config.blocks.find(item=>item.id===blockId);
        if(block&&selected){
          const key=tripDayCacheKey(block,selected,this._hass?.config?.time_zone);
          if(this._tripDays?.get(key)?.error)this._tripDays.delete(key);
        }
        this._dirty=true;
        this.render();
      }));
    this.shadowRoot.querySelectorAll('[data-charge-limit]').forEach(select=>select.addEventListener('change',()=>{
      this._recentChargeLimits??=new Map();
      this._recentChargeLimits.set(select.dataset.chargeLimit,Number(select.value));
      this._dirty=true;
      this.render();
    }));
    this.shadowRoot.querySelectorAll('[data-charge-period]').forEach(select=>select.addEventListener('change',()=>{
      const id=select.dataset.chargePeriod;
      this._recentChargeCustom??=new Set();
      if(select.value==='custom')this._recentChargeCustom.add(id);
      else {
        this._recentChargeCustom.delete(id);
        this._recentChargeRanges?.delete(id);
      }
      this._dirty=true;
      this.render();
    }));
    this.shadowRoot.querySelectorAll('[data-charge-range]').forEach(form=>{
      const id=form.dataset.chargeRange,from=form.elements.namedItem('from'),to=form.elements.namedItem('to');
      to.min=from.value;
      form.addEventListener('input',()=>{
        this._recentChargeDrafts??=new Map();
        this._recentChargeDrafts.set(id,{from:from.value,to:to.value});
        to.min=from.value;
      });
      form.addEventListener('submit',event=>{
        event.preventDefault();
        if(!form.reportValidity()||to.value<from.value)return;
        this._recentChargeRanges??=new Map();
        this._recentChargeRanges.set(id,{from:from.value,to:to.value});
        this._dirty=true;
        this.render();
      });
    });
    this.shadowRoot.querySelectorAll('[data-statistics-today]').forEach(input=>input.addEventListener('change',()=>{
      const id=input.dataset.statisticsToday;
      this._statisticsIncludeToday??=new Set();
      if(input.checked)this._statisticsIncludeToday.add(id);
      else this._statisticsIncludeToday.delete(id);
      this._statisticsDrafts?.delete(id);
      const selection=this._statisticsSelection?.get(id);
      if(selection)delete selection.day;
      this._dirty=true;
      this.render();
    }));
    this.shadowRoot.querySelectorAll('[data-statistics-period]').forEach(select=>select.addEventListener('change',()=>{
      this._statisticsPeriods??=new Map();
      this._statisticsPeriods.set(select.dataset.statisticsPeriod,select.value==='custom'?'custom':Number(select.value));
      const selection=this._statisticsSelection?.get(select.dataset.statisticsPeriod);
      if(selection)delete selection.day;
      this._dirty=true;
      this.render();
    }));
    this.shadowRoot.querySelectorAll('[data-statistics-range]').forEach(form=>{
      const id=form.dataset.statisticsRange,from=form.elements.namedItem('from'),to=form.elements.namedItem('to');
      form.addEventListener('input',()=>{
        this._statisticsDrafts??=new Map();
        this._statisticsDrafts.set(id,{from:from.value,to:to.value});
        to.min=from.value;
      });
      to.min=from.value;
      form.addEventListener('submit',event=>{
        event.preventDefault();
        if(!form.reportValidity()||to.value<from.value)return;
        this._statisticsRanges??=new Map();
        this._statisticsRanges.set(id,{from:from.value,to:to.value});
        const selection=this._statisticsSelection?.get(id);
        if(selection)delete selection.day;
        this._dirty=true;
        this.render();
      });
    });
    for(const kind of ['metric','day']){
      const attribute='data-statistics-'+kind;
      this.shadowRoot.querySelectorAll('['+attribute+']').forEach(button=>button.addEventListener('click',event=>{
        const blockId=button.getAttribute(attribute),value=button.value;
        this._statisticsSelection??=new Map();
        const selection=this._statisticsSelection.get(blockId)??{};
        this._statisticsSelection.set(blockId,kind==='metric'?{metric:value}:{...selection,day:Number(value)});
        this._dirty=true;
        this.render();
        if(event.detail===0)[...this.shadowRoot.querySelectorAll('['+attribute+']')].find(item=>item.getAttribute(attribute)===blockId&&item.value===value)?.focus();
      }));
    }
    this.shadowRoot.querySelectorAll('[data-cabin-action]').forEach(el=>{
      const target=el.dataset.cabinTarget;
      let timer,pointer,longPress=false;
      const cancelPress=()=>{clearTimeout(timer);pointer=undefined;};
      const openEntity=()=>{
        cancelPress();
        if(!el.isConnected)return;
        longPress=true;
        const front=el.dataset.cabinAction==='front_defrost_entity';
        const rear=el.dataset.cabinAction==='defrost_entity';
        if((front&&(target.startsWith('climate.')||target.startsWith('switch.')))||(rear&&target.startsWith('switch.'))){
          this.openDefrost(target,front?'Desempañar delantero':'Desempañar trasero',()=>el.click());
        }else this.moreInfo(target);
      };
      if(target){
        el.addEventListener('pointerdown',event=>{
          if(!event.isPrimary||event.button!==0)return;
          cancelPress();
          longPress=false;
          pointer={id:event.pointerId,x:event.clientX,y:event.clientY};
          timer=setTimeout(openEntity,600);
        });
        el.addEventListener('pointermove',event=>{
          if(pointer?.id===event.pointerId&&Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)>10)cancelPress();
        });
        for(const type of ['pointerup','pointercancel','pointerleave'])el.addEventListener(type,cancelPress);
        el.addEventListener('contextmenu',event=>{
          event.preventDefault();
          if(!longPress)openEntity();
        });
      }
      el.addEventListener('click',async event=>{
        if(longPress&&event.detail!==0){longPress=false;return;}
        if(el.dataset.cabinAction==='all_off'){await this.turnOffCabin(el.dataset.cabinBlock);return;}
        const id=el.dataset.cabinTarget,key=el.dataset.cabinAction,domain=id.split('.')[0],st=this.state[id];
        if(!st||st.state==='unavailable'||(domain==='switch'&&st.state==='unknown'))return;
        let service;
        const frontPreset=domain==='climate'&&key==='front_defrost_entity';
        if(frontPreset)service='set_preset_mode';
        else if(domain==='switch')service=key==='climate_entity'||st.state==='on'?'turn_off':'turn_on';
        else if(domain==='button')service='press';
        else{this.moreInfo(id);return;}
        if(this._cabinActionPending)return;
        this._cabinActionPending=true;
        try{await this._hass.callService(domain,service,{entity_id:id,...(frontPreset?{preset_mode:st.attributes?.preset_mode==='defrost'?'none':'defrost'}:{})});}
        catch{this.feedback=this.t('No se pudo enviar la orden.');this._dirty=true;this.render();}
        finally{this._cabinActionPending=false;}
      });
    });
    this.shadowRoot.querySelectorAll('[data-cabin-heat]').forEach(el=>{
      const heat=el.dataset.cabinHeat,cool=el.dataset.cabinCool;
      let timer,pointer,longPress=false;
      const cancelPress=()=>{clearTimeout(timer);pointer=undefined;};
      el.addEventListener('pointerdown',event=>{
        if(!event.isPrimary||event.button!==0)return;
        cancelPress();
        longPress=false;
        pointer={id:event.pointerId,x:event.clientX,y:event.clientY};
        timer=setTimeout(()=>{
          if(!el.isConnected)return;
          longPress=true;
          this.openCabinSeat(heat,cool);
        },600);
      });
      el.addEventListener('pointermove',event=>{
        if(pointer?.id===event.pointerId&&Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)>10)cancelPress();
      });
      for(const type of ['pointerup','pointercancel','pointerleave'])el.addEventListener(type,cancelPress);
      el.addEventListener('click',event=>{
        if(longPress){longPress=false;event.preventDefault();return;}
        this.cycleCabinSeat(heat,cool);
      });
      el.addEventListener('contextmenu',event=>{
        event.preventDefault();
        if(!pointer||longPress)return;
        cancelPress();
        longPress=true;
        this.openCabinSeat(heat,cool);
      });
      el.addEventListener('keydown',event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();this.cycleCabinSeat(heat,cool,event.shiftKey);}else if(event.key==='ContextMenu'){event.preventDefault();this.openCabinSeat(heat,cool);}});
    });
    this.shadowRoot.querySelectorAll('[data-entity]').forEach(el=>{const open=()=>this.moreInfo(el.dataset.entity);el.addEventListener('click',open);if(el.localName!=='button')el.addEventListener('keydown',event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();open();}});});
    this.shadowRoot.querySelectorAll('[data-limit]').forEach(el=>{el.addEventListener('input',()=>{this._editingSlider=true;const f=fields.find(f=>f.id===el.dataset.limit);[...this.shadowRoot.querySelectorAll('[data-limit-label]')].find(label=>label.dataset.limitLabel===el.dataset.limit).textContent=`${format(el.value,f.decimals,this.lang)} ${f.unit??this.state[f.entity]?.attributes.unit_of_measurement??''}`;});el.addEventListener('change',async()=>{const f=fields.find(f=>f.id===el.dataset.limit);try{await this._hass.callService(f.entity.startsWith('number.')?'number':'input_number','set_value',{entity_id:f.entity,value:Number(el.value)});this.feedback=this.t('Límite enviado.');}catch{this.feedback=this.t('No se pudo guardar el límite.');}finally{this._editingSlider=false;this._dirty=true;this.render();}});el.addEventListener('blur',()=>{if(this._editingSlider){this._editingSlider=false;this.render();}});});
    this._mapHosts=[...this.shadowRoot.querySelectorAll('[data-map]')];
    if(this._mapHosts.length)this.syncMaps();
  }
  async runBatteryPreheat(block,operation){
    if(this.pending||!block)return;
    const getAction=()=>batteryPreheatAction(block,this._hass,operation);
    if(!getAction())return;
    this.pending=true;
    try{
      this._batteryConfirm=true;
      const label=operation==='start'?'Iniciar':'Detener';
      if(!(await this.confirmAction(this.t(label)+' · '+this.t('Precalentamiento'))))return;
      if(!this.isConnected||!this.config.blocks.includes(block))return;
      const action=getAction();
      if(!action)return;
      if(action.target)await this._hass.callService(action.domain,action.service,{},action.target);
      else await this._hass.callService(action.domain,action.service,action.data);
      this.feedback='';
    }catch{
      this.feedback=this.t('No se pudo enviar la orden.');
    }finally{
      this.pending=false;this._batteryConfirm=false;this._dirty=true;this.render();
    }
  }
  async activate(field){
    if(!field||this.pending)return;
    const block=this.config.blocks.find(b=>b.fields?.some(f=>f.id===field.id));
    const modes=block?.type==='modes'||block?.type==='battery';
    const tap=modes?(field.tap==='more-info'?field.tap:chargingModeTap(field.entity)):field.tap??(block?.type==='actions'?'toggle':'more-info');
    if(tap==='more-info'){this.moreInfo(field.entity);return;}
    const action=actionFor(field.entity,this.state[field.entity],tap);if(!action)return;
    if((field.confirm??field.entity.startsWith('lock.'))&&!(await this.confirmAction(this.label(field.name)||field.entity)))return;
    this.pending=true;try{await this._hass.callService(action.domain,action.service,action.data);this.feedback='';}catch{this.feedback=this.t('No se pudo enviar la orden.');}finally{this.pending=false;this._dirty=true;this.render();}
  }
  confirmAction(name){return new Promise(resolve=>{const dialog=document.createElement('dialog');dialog.innerHTML=`<p>${this.t('¿Ejecutar')} ${escape(name)}?</p><button data-yes>${this.t('Confirmar')}</button><button data-no>${this.t('Cancelar')}</button>`;this.shadowRoot.append(dialog);let done=false;const finish=value=>{if(done)return;done=true;dialog.remove();resolve(value);};dialog.querySelector('[data-yes]').onclick=()=>finish(true);dialog.querySelector('[data-no]').onclick=()=>finish(false);dialog.oncancel=()=>finish(false);dialog.showModal();});}
  async syncMaps(){
    if(!this.shadowRoot||!this.config)return;
    for(const host of this._mapHosts??[]){
      const block=this.config.blocks.find(b=>b.id===host.dataset.map);
      if(!block?.entity){
        host.textContent=this.t('Elige la entidad de ubicación en Editar.');
        continue;
      }
      const attributes=this.state[block.entity]?.attributes;
      if(!Number.isFinite(attributes?.latitude)||!Number.isFinite(attributes?.longitude)){
        host.card=null;
        host.textContent=this.t('La entidad de ubicación aún no tiene coordenadas.');
        continue;
      }
      if(host.card){
        host.card.hass=this._hass;
        continue;
      }
      if(host.loading)continue;
      host.loading=true;
      try{
        const helpers=await window.loadCardHelpers();
        if(!host.isConnected)continue;
        const latest=this.state[block.entity]?.attributes;
        if(!Number.isFinite(latest?.latitude)||!Number.isFinite(latest?.longitude))continue;
        const card=helpers.createCardElement({
          type:'map',
          entities:[block.entity],
          default_zoom:Number(block.zoom)||14,
          hours_to_show:Number(block.hours)||0
        });
        card.hass=this._hass;
        host.replaceChildren(card);
        host.card=card;
        host.mapConfig=JSON.stringify(block);
      }catch{
        host.textContent=this.t('No se pudo cargar el mapa. Recarga el panel.');
      }finally{
        host.loading=false;
      }
    }
  }
}
if(!customElements.get('ve-builder-card'))customElements.define('ve-builder-card',VEBuilderCard);
window.customCards=window.customCards||[];
for(let i=window.customCards.length-1;i>=0;i--)if(window.customCards[i].type==='vehicle-builder-card-v1')window.customCards.splice(i,1);
if(!window.customCards.some(c=>c.type==='ve-builder-card'))window.customCards.push({type:'ve-builder-card',name:'VE Builder Card · EV',description:'Visual EV dashboard builder / Constructor visual de paneles VE.',preview:true});
console.info(`VE Builder Card ${VERSION}`);
