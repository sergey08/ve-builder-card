import {STATUS_TYPES,newVehicleStatus,vehicleStatusValues} from './vehicle-status.js';
import {language,translate,translateSchema,standardLabel} from './i18n.js';
import {TYPES,POSITIONS,clone,normalize,newBlock,newField,uid,chargingModeTap,validate,CARD_SECTIONS,cardSectionBlocks,BODY_PARTS,valueSeverity,CHARGING_SOURCES,VEHICLE_STATISTICS} from './core.js';

import {isBatteryBlock,batterySources} from './battery.js';
import {detectEntities,foldText,matchesSearch,panelOpenState,rememberPanelState,roleForEditorField,roleForFieldLabel} from './editor-tools.js';

const text=name=>({name,selector:{text:{}}});
const select=(name,options)=>({name,selector:{select:{options:Object.entries(options).map(([value,label])=>({value,label}))}}});
const numeric=(name,min,max,step=1)=>({name,selector:{number:{min,max,step,mode:'box'}}});
const entity=(name,domain)=>({name,selector:{entity:domain?{domain}:{}}});
const bool=name=>({name,selector:{boolean:{}}});
const LABELS={vehicle_seat_layout:'Distribución de plazas',active_value:'Estado activo (opcional)',translate_standard_labels:'Traducir nombres estándar',max_age_minutes:'Considerar antiguo a partir de · minutos',timestamp_entity:'Sensor con la fecha de lectura (opcional)',recommended_front_bar:'Presión recomendada delante · bar (en frío)',recommended_rear_bar:'Presión recomendada detrás · bar (en frío)',enabled:'Activar colores por valor',direction:'Avisar cuando el valor sea',warning:'Umbral de aviso · ámbar',critical:'Umbral crítico · rojo',kind:'Tipo de vehículo',charging:'Incluir carga',vehicle:'Incluir mapa del vehículo',location:'Incluir ubicación',gear_entity:"Sensor de marcha",gear_name:"Nombre de la marcha",attribute_path:"Ruta del atributo (opcional, separada por puntos)",open_below:"Abierto si el valor es inferior a (opcional)",open_value:"Estado que significa abierto",closed_value:"Estado que significa cerrado",device:"Filtrar entidades por dispositivo (opcional)",language:'Idioma',title:'Título',name:'Nombre visible (opcional)',entity:'Entidad',icon:'Icono',display:'Presentación',size:'Tamaño',style:'Estilo',width:'Anchura',tap:'Al pulsar',confirm:'Pedir confirmación',decimals:'Decimales',unit:'Unidad (opcional; se obtiene del sensor)',format:'Formato del dato',min:'Mínimo',max:'Máximo',image:'Imagen · URL o ruta /local/',image_height:'Altura de la imagen (px)',show_image:'Mostrar imagen',animate:'Animar durante la carga',show_status:'Mostrar estado de carga',show_cable:'Mostrar manguera',ota_version_entity:'Sensor de versión OTA (opcional)',ota_status_entity:'Sensor de actualización disponible (opcional)',connector_entity:'Sensor del conector',charging_entity:'Entidad del estado de carga',charging_value:'Estado que significa cargando',power_entity:'Potencia real · verifica si entra energía',zoom:'Zoom',hours:'Horas de recorrido · 0 para ocultarlo',show_dates:'Mostrar fechas de lectura',note:'Comentario al pie'};
const CSS=`.section-menu{margin:12px 0;padding:12px;min-width:0;border:1px solid var(--divider-color);border-radius:12px}.section-menu legend{padding:0 4px;font-weight:600}.section-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:8px}.section-option{display:flex;align-items:center;gap:8px;min-height:48px;padding:8px;border:1px solid var(--divider-color);border-radius:8px;cursor:pointer}.section-option:has(input:checked){border-color:var(--primary-color)}.section-option input{accent-color:var(--primary-color)}.section-option ha-icon{color:var(--primary-color);flex:none}.section-option small{display:block;line-height:1.25}.section-menu button:disabled{opacity:.5;cursor:default}.image-upload{display:block;margin:10px 0}.image-upload input{display:block;margin-top:6px;max-width:100%}summary.reorder-handle{cursor:grab}summary.reorder-handle:before{content:"⠿";display:inline-block;margin-right:9px;color:var(--secondary-text-color);font-size:20px;vertical-align:middle}summary.reorder-handle:active{cursor:grabbing}details.dragging{opacity:.45}details.drop-target{outline:2px solid var(--primary-color);outline-offset:2px}:host{display:block;color:var(--primary-text-color)}details{border:1px solid var(--divider-color);border-radius:12px;margin:12px 0;padding:12px}details details{background:var(--secondary-background-color);margin:8px 0}summary{cursor:pointer;line-height:1.6;font-weight:600;padding:4px}details[open]>summary{color:var(--primary-color);margin-bottom:10px}button,select{font:inherit;border:1px solid var(--divider-color);background:var(--secondary-background-color);color:var(--primary-text-color);border-radius:8px;padding:9px 12px;min-height:44px;margin:6px 6px 0 0;cursor:pointer}button:hover{border-color:var(--primary-color)}button:focus-visible,summary:focus-visible{outline:2px solid var(--primary-color);outline-offset:3px}.danger{color:var(--error-color,#db4437)}ha-form{display:block;margin:10px 0}.muted{font-size:12px;color:var(--secondary-text-color);line-height:1.5}.warnings{margin:12px 0;font-size:12px;color:var(--secondary-text-color);line-height:1.5}.toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:4px}.editor-search{display:block;width:100%;box-sizing:border-box;font:inherit;border:1px solid var(--divider-color);background:var(--secondary-background-color);color:var(--primary-text-color);border-radius:8px;padding:10px 12px;min-height:44px;margin:12px 0 0}.editor-search:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}.suggestions{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:2px 0 8px}.suggestions span{font-size:12px;color:var(--secondary-text-color)}.suggestions button{min-height:36px;padding:6px 10px;margin:0;font-size:13px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}details[hidden]{display:none}small{font-size:12px;font-weight:400;color:var(--secondary-text-color)}`;

export class VEBuilderEditor extends HTMLElement {
  get lang(){return language(this.config,this._hass);}
  t(value){return translate(value,this.lang);}
  connectedCallback(){
    // Home Assistant can enable Save when it adds layout defaults to a new card.
    let dialog=this;
    while(dialog&&dialog.localName!=='hui-dialog-edit-card'){
      dialog=dialog.parentElement??dialog.getRootNode()?.host;
    }
    if(!dialog)return;
    this.saveGuard=new AbortController();
    const options={capture:true,signal:this.saveGuard.signal};
    const preventEmptySave=event=>{
      if(this.config?.blocks.length!==0)return;
      event.preventDefault();
      event.stopImmediatePropagation();
      this.shadowRoot?.querySelector('.warnings')?.scrollIntoView({block:'nearest'});
    };
    dialog.addEventListener('click',event=>{
      const save=event.composedPath().some(node=>
        node.localName==='ha-button'&&node.getAttribute('slot')==='primaryAction'&&
        node.parentElement?.localName==='ha-dialog-footer'&&node.getRootNode().host===dialog);
      if(save)preventEmptySave(event);
    },options);
    dialog.addEventListener('editor-save',preventEmptySave,options);
  }
  disconnectedCallback(){
    this.saveGuard?.abort();
  }
  setConfig(config){
    const normalized=normalize(config);
    if(!this.config&&normalized.blocks.length===0)this.emptyStarterConfig=clone(config);
    if(this.config&&JSON.stringify(this.config)===JSON.stringify(normalized))return;
    this._warningConfig=null;this.config=normalized;this.history=[];this.future=[];this.checkpoint=clone(normalized);this.render();
  }
  set hass(hass){const previous=this.lang,first=!this._hass;this._hass=hass;if(this.config&&(first||previous!==this.lang))this.render();this.shadowRoot?.querySelectorAll('ha-form').forEach(form=>form.hass=hass);this.updateWarnings();}
  emit(){
    this._warningConfig=null;
    this.recordHistory();
    const emptyStarter=this.emptyStarterConfig&&this.config.blocks.length===0;
    if(!emptyStarter||this.emittedSections){
      const config=emptyStarter?this.emptyStarterConfig:this.config;
      this.emittedSections=this.config.blocks.length>0;
      this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:clone(config)},bubbles:true,composed:true}));
    }
    this.updateWarnings();
  }
  recordHistory(){
    if(!this.checkpoint){this.checkpoint=clone(this.config);return;}
    if(JSON.stringify(this.checkpoint)===JSON.stringify(this.config))return;
    this.history??=[];this.history.push(this.checkpoint);if(this.history.length>50)this.history.shift();this.future=[];this.checkpoint=clone(this.config);this.updateHistoryButtons();
  }
  travelHistory(direction){
    const source=direction==='undo'?this.history:this.future,target=direction==='undo'?this.future:this.history;
    if(!source?.length)return;target.push(clone(this.config));this.config=clone(source.pop());this.checkpoint=clone(this.config);this.emit();this.render();
  }
  updateHistoryButtons(){
    for(const [key,list]of [['undo',this.history],['redo',this.future]]){const button=this.shadowRoot?.querySelector('[data-history="'+key+'"]');if(button)button.disabled=!list?.length;}
  }
  historyToolbar(parent){
    const bar=document.createElement('div');bar.className='toolbar';
    for(const [key,label]of [['undo','↶ Deshacer'],['redo','↷ Rehacer']]){const button=this.button(bar,label,()=>this.travelHistory(key));button.dataset.history=key;}
    parent.append(bar);this.updateHistoryButtons();
  }
  async filterDevice(id,device){
    this.deviceFilters??={};this.deviceFilters[id]=device||'';this.deviceFilterError=false;
    if(device&&!this.entityRegistry){try{this.entityRegistry=await this._hass.callWS({type:'config/entity_registry/list'});}catch{this.deviceFilters[id]='';this.deviceFilterError=true;}}
    this.render();
  }
  entitySchema(name,domain,device){
    const schema=entity(name,domain);
    if(device&&this.entityRegistry){schema.selector.entity.include_entities=this.entityRegistry.filter(item=>item.device_id===device&&(!domain||(Array.isArray(domain)?domain:[domain]).includes(item.entity_id.split('.')[0]))).map(item=>item.entity_id);}
    return schema;
  }
  updateWarnings(){const container=this.shadowRoot?.querySelector('.warnings');if(!container||!this.config)return;if(this._warningConfig!==this.config){this._warningEntities=[...new Set(JSON.stringify(this.config).match(/[a-z_]+\.[a-z0-9_]+/g)??[])];this._warningConfig=this.config;this._warningStates=null;}const states=this._warningEntities.map(id=>this._hass?.states?.[id]);if(this._warningContainer===container&&this._warningLanguage===this.lang&&this._warningStates?.length===states.length&&states.every((v,i)=>v===this._warningStates[i]))return;this._warningStates=states;this._warningContainer=container;this._warningLanguage=this.lang;const issues=validate(this.config,this._hass);container.textContent=this.t(!this.config.blocks.length?'Elige y añade al menos un apartado para crear la tarjeta.':issues.length?`${issues.length} ajuste(s) pendiente(s): ${issues.slice(0,5).join(' ')}${issues.length>5?' …':''}`:'Configuración lista. Pulsa Guardar para conservar los cambios.');}
  button(parent,label,fn,danger=false){const button=document.createElement('button');button.type='button';button.textContent=this.t(label);if(danger)button.className='danger';button.onclick=fn;parent.append(button);return button;}
  panel(parent,key,title,open=false){const panel=document.createElement('details');panel.dataset.key=key;this.panelState??=new Map();panel.open=panelOpenState(this.panelState,key,open);panel.addEventListener('toggle',()=>{if(!this.searchQuery)rememberPanelState(this.panelState,key,panel.open);});const summary=document.createElement('summary');summary.textContent=standardLabel(this.t(title),this.lang,this.config.translate_standard_labels!==false);panel.append(summary);parent.append(panel);return panel;}
  form(parent,data,schema,change,options={}){
    const form=document.createElement('ha-form');form.hass=this._hass;form.data=clone(data);form.schema=translateSchema(schema,this.lang);form.computeLabel=field=>this.t(LABELS[field.name]??POSITIONS[field.name]??field.name);
    form.addEventListener('value-changed',event=>{event.stopPropagation();const values=event.detail.value??{};const allowed=new Set(schema.map(s=>s.name));const patch=Object.fromEntries(Object.entries(values).filter(([key])=>allowed.has(key)));change(patch);});parent.append(form);
    this.suggestions(parent,data,schema,change,options);
    return form;
  }
  // Short ranked list of detected entities under each empty entity
  // field. Nothing is filled in until the user taps a suggestion;
  // the tap goes through the same change callback as the picker, so
  // the saved configuration is identical either way.
  suggestions(parent,data,schema,change,options={}){
    for(const field of schema){
      if(!field.selector?.entity||data?.[field.name])continue;
      const role=options.roles?.[field.name]??roleForEditorField(field.name,options.roleHint);
      const candidates=role?this._detected?.[role]:null;
      if(!candidates?.length)continue;
      const row=document.createElement('div');row.className='suggestions';
      const label=document.createElement('span');const fieldLabel=options.labels?.[field.name]??LABELS[field.name]??POSITIONS[field.name];label.textContent=this.t('Detectadas:')+(fieldLabel?' '+this.t(fieldLabel):'');row.append(label);
      for(const entityId of candidates){
        const button=document.createElement('button');button.type='button';
        button.textContent=this._hass?.states?.[entityId]?.attributes?.friendly_name||entityId;
        button.title=entityId;
        button.onclick=()=>{change({[field.name]:entityId});this.render();};
        row.append(button);
      }
      parent.append(row);
    }
  }
  moveItem(list,id,target){
    const from=list.findIndex(item=>item.id===id);if(from<0||target<0||target>=list.length||from===target)return false;
    list.splice(target,0,list.splice(from,1)[0]);this.emit();this.render();return true;
  }
  reorderHandle(panel,list,index,key){
    const handle=panel.querySelector('summary');handle.draggable=true;handle.classList.add('reorder-handle');handle.title=this.t('Arrastra para ordenar. Con teclado: Alt + flechas.');
    handle.addEventListener('keydown',event=>{if(event.altKey&&['ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();event.stopPropagation();this.moveItem(list,list[index].id,index+(event.key==='ArrowUp'?-1:1));}});
    handle.addEventListener('dragstart',event=>{event.stopPropagation();this.dragItem={key,id:list[index].id};event.dataTransfer.setData('text/plain',list[index].id);event.dataTransfer.effectAllowed='move';panel.classList.add('dragging');});
    handle.addEventListener('dragover',event=>{if(this.dragItem?.key===key){event.preventDefault();event.stopPropagation();event.dataTransfer.dropEffect='move';panel.classList.add('drop-target');}});
    handle.addEventListener('dragleave',()=>panel.classList.remove('drop-target'));
    handle.addEventListener('drop',event=>{event.preventDefault();event.stopPropagation();panel.classList.remove('drop-target');if(this.dragItem?.key!==key)return;const id=this.dragItem.id;this.dragItem=null;this.moveItem(list,id,index);});
    handle.addEventListener('dragend',()=>{this.dragItem=null;this.shadowRoot.querySelectorAll('.dragging,.drop-target').forEach(el=>el.classList.remove('dragging','drop-target'));});
  }
  appendSections(blocks){
    if(!blocks.length)return;
    this.config.blocks.push(...blocks);
    this.openKey=blocks[0].id;
    this.revealSection=blocks[0].id;
    this.emit();
    this.render();
  }
  sectionMenu(parent){
    const group=document.createElement('fieldset');
    group.className='section-menu';
    const legend=document.createElement('legend');
    legend.textContent=this.t('Apartados de la tarjeta');
    group.append(legend);
    const grid=document.createElement('div');
    grid.className='section-options';
    const selected=this.selectedSections??=new Set();
    const add=this.button(group,'Añadir apartados seleccionados',()=>{
      const keys=[...grid.querySelectorAll('input:checked')].map(input=>input.value);
      if(!keys.length)return;
      const blocks=cardSectionBlocks(keys,this.lang);
      selected.clear();
      this.appendSections(blocks);
    });
    add.disabled=selected.size===0;
    group.insertBefore(grid,add);
    for(const [key,entry] of Object.entries(CARD_SECTIONS)){
      const option=document.createElement('label');
      option.className='section-option';
      const input=document.createElement('input');
      input.type='checkbox';
      input.value=key;
      input.checked=selected.has(key);
      input.addEventListener('change',()=>{
        if(input.checked)selected.add(key);
        else selected.delete(key);
        add.disabled=selected.size===0;
      });
      const icon=document.createElement('ha-icon');
      icon.setAttribute('icon',entry.icon);
      icon.setAttribute('aria-hidden','true');
      const copy=document.createElement('span');
      const title=document.createElement('strong');
      title.textContent=this.t(entry.label);
      const description=document.createElement('small');
      description.textContent=this.t(entry.description);
      copy.append(title,description);
      option.append(input,icon,copy);
      grid.append(option);
    }
    parent.append(group);
  }
  colorEditor(parent,owner,key,id,title='Colores según el valor'){
    const panel=this.panel(parent,id+'-colors',title);
    const colors=owner[key]??{};
    this.form(panel,colors,[bool('enabled')],patch=>{owner[key]={...owner[key],...patch};this.emit();this.render();});
    if(!colors.enabled)return;
    const hint=document.createElement('p');hint.className='muted';hint.textContent=this.t('Normal: verde. Aviso: ámbar. Crítico: rojo. Los umbrales incluyen el valor indicado y usan la unidad mostrada. Sin datos no se aplica color.');panel.append(hint);
    this.form(panel,colors,[select('direction',{low:'Bajo · batería o presión',high:'Alto · consumo o temperatura'}),numeric('warning',-1000000,1000000,0.01),numeric('critical',-1000000,1000000,0.01)],patch=>{owner[key]={...owner[key],...patch};this.emit();const current=owner[key];const invalid=current.warning!==undefined&&current.critical!==undefined&&!valueSeverity(0,{...current,enabled:true});message.textContent=this.t(invalid?'Revisa el orden de los umbrales: bajo requiere crítico menor o igual que aviso; alto, mayor o igual.':'Elige dirección y umbrales. Puedes dejar uno sin asignar.');});
    const message=document.createElement('p');message.className='muted';message.textContent=this.t('Elige dirección y umbrales. Puedes dejar uno sin asignar.');panel.append(message);
  }
  fieldList(parent,fields,key,kind='info'){
    fields.forEach((field,index)=>{
      const row=this.panel(parent,field.id,field.name||this._hass?.states[field.entity]?.attributes?.friendly_name||'Nuevo campo',!field.entity);
      this.reorderHandle(row,fields,index,key);
      const data=this.panel(row,field.id+'-data','Datos',true);
      const domain=kind==='limit'?'input_number':kind==='action'?['switch','input_boolean','lock','button']:undefined;
      this.form(data,{device:this.deviceFilters?.[field.id]??''},[{name:'device',selector:{device:{}}}],patch=>this.filterDevice(field.id,patch.device));
      const schema=[this.entitySchema('entity',domain,this.deviceFilters?.[field.id]),text('name')];if(kind!=='limit')schema.push({name:'icon',selector:{icon:{}}});
      if(kind==='mode')schema.push(text('active_value'));
      if(['info','expense','price','power'].includes(kind))schema.push(...(['expense','price'].includes(kind)?[numeric('decimals',0,6)]:[]),text('unit'));
      if(kind==='info')schema.push(select('format',{auto:'Automático',connection:'Conectado / desconectado',presence:'Presencia'}));
      this.form(data,field,schema,patch=>{const domainChanged=patch.entity!==undefined&&patch.entity.split('.')[0]!==field.entity?.split('.')[0];Object.assign(field,patch);if(domainChanged&&kind==='mode')field.tap=chargingModeTap(field.entity);row.querySelector('summary').textContent=standardLabel(field.name,this.lang,this.config.translate_standard_labels!==false)||this._hass?.states[field.entity]?.attributes?.friendly_name||this.t('Nuevo campo');this.emit();if(domainChanged)this.render();},{roles:{entity:roleForFieldLabel(field.name)}});
      if(['info','power','expense','price','limit'].includes(kind))this.colorEditor(row,field,'colors',field.id);
      if(!['limit','expense','price'].includes(kind)){
        if(['info','power'].includes(kind)){const advanced=this.panel(row,field.id+'-advanced','Opciones avanzadas');this.form(advanced,field,[numeric('decimals',0,6)],patch=>{Object.assign(field,patch);this.emit();});}
        const appearance=this.panel(row,field.id+'-appearance','Apariencia');
        const schemas=[select('size',{small:'Pequeño',medium:'Mediano',large:'Grande'}),select('style',{subtle:'Suave',outline:'Contorno',accent:'Destacado',plain:'Sin fondo'}),select('width',{auto:'Media fila',full:'Fila completa'})];
        if(['info','power'].includes(kind))schemas.unshift(select('display',{info:'Información',button:'Botón',bar:'Barra'}));
        if(field.display==='bar')schemas.push(numeric('min',-1000000,1000000),numeric('max',-1000000,1000000));
        this.form(appearance,{display:'info',size:'small',style:'subtle',width:'auto',min:0,max:100,...field},schemas,patch=>{const changed=patch.display!==undefined&&patch.display!==(field.display??'info');Object.assign(field,patch);this.emit();if(changed)this.render();});
      }
      if(!['limit','expense','price'].includes(kind)){
        const behavior=this.panel(row,field.id+'-behavior','Comportamiento');
        const domain=field.entity?.split('.')[0];const options={'more-info':'Ver detalles'};
        if(['switch','input_boolean','lock'].includes(domain))options.toggle='Activar / desactivar';if(domain==='button')options.press='Pulsar botón';
        this.form(behavior,{tap:kind==='mode'?chargingModeTap(field.entity):kind==='action'?'toggle':'more-info',confirm:domain==='lock',...field},[select('tap',options),bool('confirm')],patch=>{Object.assign(field,patch);this.emit();});
      }
      const toolbar=document.createElement('div');toolbar.className='toolbar';row.append(toolbar);
      this.button(toolbar,'Duplicar',()=>{fields.splice(index+1,0,{...clone(field),id:uid()});this.emit();this.render();});
      this.button(toolbar,'Eliminar',()=>{fields.splice(index,1);this.emit();this.render();},true);
    });
    this.button(parent,kind==='mode'?'＋ Añadir modo de carga':'＋ Añadir campo',()=>{const f=newField();if(['action','mode'].includes(kind))f.tap='toggle';if(kind==='expense')Object.assign(f,{decimals:2,unit:'€'});fields.push(f);this.emit();this.openKey=f.id;this.render();});
  }
  freshnessEditor(parent,block){
    const panel=this.panel(parent,block.id+'-freshness','Antigüedad de las lecturas');
    const options=block.freshness??{};
    const toggle=this.form(panel,{enabled:!!options.enabled},[bool('enabled')],patch=>{block.freshness={...block.freshness,...patch};this.emit();this.render();});toggle.computeLabel=()=>this.t('Mostrar antigüedad de las lecturas');
    if(!options.enabled)return;
    this.form(panel,{max_age_minutes:60,...options},[numeric('max_age_minutes',1,10080),entity('timestamp_entity','sensor')],patch=>{block.freshness={...block.freshness,...patch};this.emit();});
    const hint=document.createElement('p');hint.className='muted';hint.textContent=this.t('Elige un sensor cuyo valor sea una fecha de lectura. Sin él se usa el cambio más antiguo de las entidades; un valor estable no demuestra que el coche haya dejado de informar. Los datos antiguos se atenúan sin bloquear controles.');panel.append(hint);
  }
  statusEditor(parent,block){
    const panel=this.panel(parent,block.id+'-statuses','Estados bajo el vehículo'),items=block.vehicle_status??[];
    const hint=document.createElement('p');hint.className='muted';hint.textContent=this.t('Añade cerradura, puertas o ventanillas. Los estados normales son discretos y las aperturas se resaltan. Al pulsar solo se abren los detalles; no se envían órdenes.');panel.append(hint);
    items.forEach((item,index)=>{
      const row=this.panel(panel,item.id,item.name||STATUS_TYPES[item.kind]||'Información');this.reorderHandle(row,items,index,block.id+'-statuses');
      this.form(row,item,[entity('entity',['lock','binary_sensor','cover','sensor','input_boolean'])],patch=>{Object.assign(item,patch);this.emit();this.render();});
      const labels={name:'Nombre visible (opcional)',icon:'Icono',normal_value:'Estado normal',attention_value:'Estado de aviso',normal_text:'Texto normal (opcional)',attention_text:'Texto de aviso (opcional)'};
      const form=this.form(row,{...vehicleStatusValues(item),...item},[text('name'),{name:'icon',selector:{icon:{}}},text('normal_value'),text('attention_value'),text('normal_text'),text('attention_text')],patch=>{Object.assign(item,patch);row.querySelector('summary').textContent=standardLabel(item.name,this.lang,this.config.translate_standard_labels!==false)||this.t(STATUS_TYPES[item.kind]||'Información');this.emit();});form.computeLabel=f=>this.t(labels[f.name]);
      this.button(row,'Eliminar',()=>{items.splice(index,1);this.emit();this.render();},true);
    });
    const toolbar=document.createElement('div');toolbar.className='toolbar';const picker=document.createElement('select');picker.setAttribute('aria-label',this.t('Tipo de indicador'));
    for(const [value,label]of Object.entries(STATUS_TYPES)){const option=document.createElement('option');option.value=value;option.textContent=this.t(label);picker.append(option);}toolbar.append(picker);panel.append(toolbar);
    this.button(toolbar,'Añadir indicador',()=>{const item=newVehicleStatus(picker.value);(block.vehicle_status??=[]).push(item);this.openKey=item.id;this.emit();this.render();});
    const note=document.createElement('p');note.className='muted';note.textContent=this.t('Valores predeterminados: locked/unlocked para cerraduras, closed/open para cover y off/on para sensores binarios. Revisa los valores de tu integración. Los estados no reconocidos muestran Sin datos.');panel.append(note);
  }
  rainEditor(parent,block){
    const panel=this.panel(parent,block.id+'-rain','Lluvia sobre el vehículo'),options={enabled:false,source:'weather',animate:true,intensity:'normal',home_value:'home',rain_value:'on',threshold:0,max_age_minutes:180,covered_value:'on',uncovered_value:'off',...block.rain};
    const labels={enabled:'Mostrar lluvia',source:'Origen de la lluvia',entity:'Entidad de lluvia',rain_value:'Estado que significa lluvia',threshold:'Lluvia si el valor es mayor que',animate:'Animar lluvia',intensity:'Intensidad visual',max_age_minutes:'Antigüedad máxima de lluvia · minutos',home_only:'Solo cuando el coche esté en casa',location_entity:'Entidad de ubicación del vehículo',home_value:'Estado que significa en casa',covered:'Coche bajo techo',covered_entity:'Sensor de coche bajo techo (opcional)',covered_value:'Estado que significa bajo techo',uncovered_value:'Estado que significa al aire libre',preview:'Vista previa de lluvia (datos de ejemplo)'};
    const update=patch=>{const changed=('enabled'in patch&&patch.enabled!==options.enabled)||('source'in patch&&patch.source!==options.source)||('home_only'in patch&&patch.home_only!==options.home_only);block.rain={...options,...block.rain,...patch};this.emit();if(changed)this.render();};
    const toggle=this.form(panel,options,[bool('enabled')],update);toggle.computeLabel=f=>this.t(labels[f.name]);if(!options.enabled)return;
    const domain=options.source==='binary'?['binary_sensor','input_boolean']:options.source==='numeric'?['sensor','number','input_number']:'weather';
    const schema=[select('source',{weather:'Entidad meteorológica',binary:'Sensor de lluvia · sí/no',numeric:'Sensor de precipitación actual'}),entity('entity',domain)];
    if(options.source==='binary')schema.push(text('rain_value'));
    if(options.source==='numeric')schema.push(numeric('threshold',0,100000,0.1));
    schema.push(select('intensity',{light:'Ligera',normal:'Normal',heavy:'Intensa'}),bool('animate'),numeric('max_age_minutes',1,1440),bool('home_only'));
    if(options.home_only)schema.push(entity('location_entity',['person','device_tracker','binary_sensor','input_boolean']),text('home_value'));
    schema.push(bool('covered'),entity('covered_entity',['binary_sensor','input_boolean']),text('covered_value'),text('uncovered_value'),bool('preview'));
    const form=this.form(panel,options,schema,update);form.computeLabel=f=>this.t(labels[f.name]);
    for(const message of ['Usa condiciones actuales, no previsiones ni lluvia acumulada. Sin datos recientes no se muestra lluvia. La intensidad es visual y no estima la precipitación real.','Activa solo en casa si el sensor pertenece a tu vivienda. Bajo techo oculta la lluvia; un sensor de techo desconocido también la oculta.','La vista previa ignora sensores, ubicación y techo y muestra una etiqueta de ejemplo. Desactívala después de probar.']){const hint=document.createElement('p');hint.className='muted';hint.textContent=this.t(message);panel.append(hint);}
  }
  batteryEditor(panel,block){
    const menu=panel.parentNode;
    const options=block.battery??{};
    const links=kind=>[
      {value:'',label:'Automático'},
      {value:'none',label:'Mantener separado'},
      ...this.config.blocks.filter(item=>item.type===kind).map(item=>({value:item.id,label:item.title||TYPES[item.type]}))
    ];
    const choice=kind=>({name:kind+'_block',selector:{select:{options:links(kind)}}});
    const schema=[
      ...(block.type==='modes'?[{name:'enabled',selector:{select:{options:[
        {value:'auto',label:'Automático'},{value:'yes',label:'Activado'},{value:'no',label:'Desactivado'}
      ]}}}]:[]),
      entity('level_entity','sensor'),entity('soh_entity','sensor'),entity('range_entity','sensor'),
      entity('connector_entity',['binary_sensor','input_boolean']),entity('charging_entity'),text('charging_value'),
      entity('power_entity','sensor'),entity('intensity_entity',['number','input_number','sensor']),
      entity('wait_reason_entity',['sensor','input_text']),choice('power'),bool('show_preheating'),
      entity('preheat_state_entity',['binary_sensor','input_boolean']),
      entity('preheat_target_entity'),text('start_service'),text('stop_service')
    ];
    const labels={
      enabled:'Mostrar como Batería',level_entity:'Batería del vehículo',soh_entity:'Sensor de salud de la batería (opcional)',range_entity:'Autonomía',
      connector_entity:'Sensor del conector',charging_entity:'Entidad del estado de carga',charging_value:'Estado que significa cargando',
      power_entity:'Potencia de carga',intensity_entity:'Intensidad configurada',vehicle_limit_entity:'Máximo en el coche',limits_block:'Límites de carga',power_block:'Bloque de potencia',
      charger_limit_entity:'Límite del cargador',energy_limit_entity:'Tope de energía',wait_reason_entity:'Entidad con el motivo de espera',
      show_preheating:'Mostrar precalentamiento',preheat_state_entity:'Sensor de precalentamiento',
      preheat_target_entity:'Entidad objetivo del vehículo',start_service:'Servicio de inicio',stop_service:'Servicio de parada'
    };
    const update=patch=>{
      const refresh=['enabled','power_block','limits_block'].some(key=>key in patch&&patch[key]!==(block.battery?.[key]??''));
      block.battery={...block.battery,...patch};
      if(block.battery.enabled===undefined)delete block.battery.enabled;
      this.emit();
      if(refresh)this.render();
    };
    const form=this.form(panel,{
      start_service:'xpeng.start_battery_preheating',stop_service:'xpeng.stop_battery_preheating',
      ...options,enabled:options.enabled===true?'yes':options.enabled===false?'no':'auto'
    },schema,patch=>{
      if('enabled' in patch){
        patch.enabled=patch.enabled==='yes'?true:patch.enabled==='no'?false:undefined;
      }
      update(patch);
    },{labels});
    form.computeLabel=field=>this.t(labels[field.name]);
    const modes=this.panel(menu,block.id+'-charging-modes','Modos de carga');
    this.fieldList(modes,block.fields??(block.fields=[]),block.id,'mode');
    const limits=this.panel(menu,block.id+'-charging-limits','Límites de carga');
    this.form(limits,options,[
      entity('vehicle_limit_entity',['number','input_number']),entity('charger_limit_entity'),entity('energy_limit_entity'),choice('limits')
    ],update,{labels}).computeLabel=field=>this.t(labels[field.name]);
    const parked=this.parkedEditor(menu,block);
    const position=options.parked?.position;
    if(position==='before_modes')panel.after(parked,modes,limits);
    else if(position==='before_limits')panel.after(modes,parked,limits);
    else panel.after(modes,limits,parked);
    this.parkedReorder(block,parked,[modes,limits]);
  }
  parkedEditor(menu,block){
    const panel=this.panel(menu,block.id+'-parked','Consumo en estacionamiento');
    const parked=block.battery?.parked??{};
    const labels={
      enabled:'Mostrar consumo en estacionamiento',
      entity:'Sensor de energía perdida en estacionamiento',
      yesterday_entity:'Sensor de energía perdida ayer (opcional)',
      soc_entity:'Sensor de batería actual (opcional)',
      initial_soc_entity:'Sensor de batería inicial (opcional)',
      parked_since_entity:'Inicio del estacionamiento (opcional)',
      parked_duration_entity:'Tiempo estacionado (opcional)',
      wakeups_entity:'Contador de despertares (opcional)',
      odometer_entity:'Odómetro (opcional)',
      shift_entity:'Sensor de marcha (opcional)',
      history_days:'Días de histórico diario',
      position:'Posición del apartado'
    };
    const update=patch=>{
      const refresh=['enabled','position'].some(key=>key in patch&&patch[key]!==block.battery?.parked?.[key]);
      block.battery={...block.battery,parked:{...block.battery?.parked,...patch}};
      this.emit();
      if(refresh)this.render();
    };
    const enabled=parked.enabled===true||(parked.enabled===undefined&&!!parked.entity);
    this.form(panel,{enabled},[bool('enabled')],update).computeLabel=field=>this.t(labels[field.name]);
    if(!enabled)return panel;
    const form=this.form(panel,{history_days:7,position:'bottom',...parked},[
      entity('entity','sensor'),entity('yesterday_entity','sensor'),
      entity('soc_entity','sensor'),entity('initial_soc_entity','sensor'),
      entity('parked_since_entity',['sensor','input_datetime']),
      entity('parked_duration_entity',['sensor','input_number']),
      entity('wakeups_entity',['sensor','counter','input_number']),
      entity('odometer_entity','sensor'),
      entity('shift_entity',['sensor','select']),
      numeric('history_days',0,30),
      select('position',{before_modes:'Antes de los modos de carga',before_limits:'Antes de los límites de carga',bottom:'Al final de Batería'})
    ],update,{roles:{entity:'parked'},labels});
    form.computeLabel=field=>this.t(labels[field.name]);
    const hint=document.createElement('p');hint.className='muted';
    hint.textContent=this.t('Elige un sensor de energía perdida mientras el vehículo está estacionado (kWh). Los demás sensores son opcionales: con odómetro o marcha se avisa si hoy se ha conducido y se estima el tiempo estacionado para el consumo fantasma en W; los despertares solo se muestran si tu integración ofrece un contador. Funciona con cualquier marca.');
    panel.append(hint);
    return panel;
  }
  // The parked panel is a Battery sub-section, not a list item, so it
  // cannot reuse reorderHandle/moveItem. It keeps the same six-dot
  // handle, drag behaviour and Alt + arrow keys, but dropping it on the
  // charging-modes or charge-limits panel (or moving it with the
  // keyboard) stores battery.parked.position instead of splicing a list.
  parkedReorder(block,panel,targets){
    const slots=['before_modes','before_limits','bottom'];
    const current=()=>slots.includes(block.battery?.parked?.position)?block.battery.parked.position:'bottom';
    const move=slot=>{
      if(!slots.includes(slot)||slot===current())return;
      block.battery={...block.battery,parked:{...block.battery?.parked,position:slot}};
      this.openKey=block.id+'-parked';
      this.emit();
      this.render();
    };
    const handle=panel.querySelector('summary');
    handle.draggable=true;
    handle.classList.add('reorder-handle');
    handle.title=this.t('Arrastra para ordenar. Con teclado: Alt + flechas.');
    handle.addEventListener('keydown',event=>{
      if(event.altKey&&['ArrowUp','ArrowDown'].includes(event.key)){
        event.preventDefault();event.stopPropagation();
        move(slots[slots.indexOf(current())+(event.key==='ArrowUp'?-1:1)]);
      }
    });
    handle.addEventListener('dragstart',event=>{
      event.stopPropagation();
      this.dragItem={key:block.id+'-parked'};
      event.dataTransfer.setData('text/plain',block.id+'-parked');
      event.dataTransfer.effectAllowed='move';
      panel.classList.add('dragging');
    });
    handle.addEventListener('dragend',()=>{
      this.dragItem=null;
      this.shadowRoot.querySelectorAll('.dragging,.drop-target').forEach(el=>el.classList.remove('dragging','drop-target'));
    });
    targets.forEach((target,index)=>{
      target.addEventListener('dragover',event=>{
        if(this.dragItem?.key===block.id+'-parked'){
          event.preventDefault();event.stopPropagation();
          event.dataTransfer.dropEffect='move';
          target.classList.add('drop-target');
        }
      });
      target.addEventListener('dragleave',()=>target.classList.remove('drop-target'));
      target.addEventListener('drop',event=>{
        if(this.dragItem?.key!==block.id+'-parked')return;
        event.preventDefault();event.stopPropagation();
        target.classList.remove('drop-target');
        this.dragItem=null;
        // Dropping on the lower half of the limits panel puts the
        // section after it, at the bottom of Battery.
        const rect=target.getBoundingClientRect?.();
        const afterLimits=index===1&&rect&&event.clientY>rect.top+rect.height/2;
        move(afterLimits?'bottom':slots[index]);
      });
    });
  }
  vehicleImageUpload(panel,block){
    const label=document.createElement('label');
    label.className='image-upload';
    label.textContent=this.t('Subir imagen');
    const input=document.createElement('input');
    input.type='file';
    input.accept='image/png,image/jpeg,image/gif,image/webp';
    label.append(input);
    const status=document.createElement('p');
    status.className='muted';
    status.setAttribute('role','status');
    panel.append(label,status);
    input.addEventListener('change',async()=>{
      const file=input.files?.[0];
      if(!file)return;
      const originalImage=block.image;
      input.disabled=true;
      status.textContent=this.t('Subiendo imagen…');
      try{
        const body=new FormData();
        body.append('file',file);
        const response=await this._hass.fetchWithAuth('/api/image/upload',{method:'POST',body});
        if(!response.ok)throw new Error('Image upload failed');
        const {id}=await response.json();
        if(typeof id!=='string'||!id)throw new Error('Missing image ID');
        if(!this.isConnected||!this.config.blocks.includes(block)||block.image!==originalImage)return;
        block.image='/api/image/serve/'+encodeURIComponent(id)+'/original';
        block.show_image=true;
        this.openKey=panel.dataset.key;
        this.emit();
        this.render();
      }catch{
        status.textContent=this.t('No se pudo subir la imagen.');
      }finally{
        input.value='';
        input.disabled=false;
      }
    });
  }
  blockEditor(panel,block){
    if(block.type==='map'){
      this.form(panel,block,[entity('entity',['person','device_tracker'])],patch=>{Object.assign(block,patch);this.emit();});
    }
    this.form(panel,block,[text('title')],patch=>{Object.assign(block,patch);panel.querySelector('summary').textContent=standardLabel(block.title,this.lang,this.config.translate_standard_labels!==false)||this.t(TYPES[block.type]);this.emit();});
    if(['start','fields','power','tyres','expenses','map'].includes(block.type))this.freshnessEditor(panel,block);
    if(block.type==='start'){
      const otaPanel=this.panel(panel,block.id+'-ota','Versión del sistema y actualizaciones');
      this.form(otaPanel,block,[entity('ota_version_entity','sensor'),entity('ota_status_entity',['sensor','binary_sensor','update'])],patch=>{Object.assign(block,patch);this.emit();});
      const fields=this.panel(panel,block.id+'-fields','Información sobre el vehículo',true);this.fieldList(fields,block.fields??(block.fields=[]),block.id);
      const image=this.panel(panel,block.id+'-image','Imagen del vehículo');
      this.vehicleImageUpload(image,block);
      this.form(image,block,[bool('show_image'),text('image'),numeric('image_height',80,600,10)],patch=>{Object.assign(block,patch);this.emit();});
      const charge=this.panel(panel,block.id+'-charge','Estado y animación de carga');
      this.form(charge,block,[entity('connector_entity','binary_sensor'),entity('solar_savings_entity','sensor'),entity('charging_entity'),text('charging_value'),entity('power_entity','sensor'),bool('show_status'),bool('show_cable'),bool('animate')],patch=>{Object.assign(block,patch);this.emit();});
      const hint=document.createElement('p');hint.className='muted';hint.textContent=this.t('La manguera queda fija cuando el conector está conectado y no entra energía. La imagen permanece dentro de Home Assistant; usa una URL o una ruta /local/.');charge.append(hint);
      this.rainEditor(panel,block);
      this.statusEditor(panel,block);
    }else if(['modes','battery'].includes(block.type)){
      this.batteryEditor(panel,block);
    }else if(['fields','power','actions','limits'].includes(block.type)){
      this.fieldList(panel,block.fields??(block.fields=[]),block.id,({power:'power',modes:'mode',actions:'action',limits:'limit'})[block.type]??'info');
    }else if(block.type==='map'){
      this.form(panel,block,[numeric('zoom',1,20),numeric('hours',0,168)],patch=>{Object.assign(block,patch);this.emit();});
    }else if(block.type==='tyres'){
      const hint=document.createElement('p');hint.className='muted';hint.textContent=this.t('Parte delantera arriba. Asigna cada sensor a la rueda que corresponde. La unidad de origen se obtiene del sensor.');panel.append(hint);
      block.positions??={};this.form(panel,block.positions,Object.keys(POSITIONS).map(key=>entity(key,'sensor')),patch=>{Object.assign(block.positions,patch);this.emit();});
      this.form(panel,block,[select('unit',{bar:'bar',kPa:'kPa',psi:'psi'}),numeric('decimals',0,3),bool('show_dates')],patch=>{Object.assign(block,patch);this.emit();});
      const recommendations=this.panel(panel,block.id+'-recommended','Presiones recomendadas');
      this.form(recommendations,block,[numeric('recommended_front_bar',0,10,0.1),numeric('recommended_rear_bar',0,10,0.1)],patch=>{Object.assign(block,patch);this.emit();});
      const recommendationHint=document.createElement('p');recommendationHint.className='muted';recommendationHint.textContent=this.t('Introduce las presiones en frío de la etiqueta del vehículo. Se guardan en bar y se convierten a la unidad mostrada. Vacío o 0 oculta la referencia.');recommendations.append(recommendationHint);
      const colors=this.panel(panel,block.id+'-pressure-margins','Colores por caída de presión');
      const margins=block.pressure_margins??{};
      const update=patch=>{block.pressure_margins={...block.pressure_margins,...patch};this.emit();};
      this.form(colors,margins,[bool('enabled')],patch=>{update(patch);this.render();}).computeLabel=()=>this.t('Activar regla común de presión');
      if(margins.enabled){
        const labels={warning:'Caída para aviso · bar',critical:'Caída para crítico · bar'};
        const form=this.form(colors,margins,[numeric('warning',0.01,10,0.01),numeric('critical',0.01,10,0.01)],update);
        form.computeLabel=field=>this.t(labels[field.name]);
        const hint=document.createElement('p');hint.className='muted';hint.textContent=this.t('Cada rueda se compara con la presión recomendada de su eje. La caída crítica debe ser igual o mayor que la de aviso.');colors.append(hint);
      }else{
        if(block['pressure_colors'])this.colorEditor(panel,block,'pressure_colors',block.id+'-pressure');
        if(block['pressure_colors_front'])this.colorEditor(panel,block,'pressure_colors_front',block.id+'-pressure-front','Colores de presión · eje delantero');
        if(block['pressure_colors_rear'])this.colorEditor(panel,block,'pressure_colors_rear',block.id+'-pressure-rear','Colores de presión · eje trasero');
      }
      const advice=this.panel(panel,block.id+'-advice','Consejos y perfiles de presión');
      const options={enabled:false,profile:'normal',max_temperature_age_minutes:30,temperature_mode:'fixed',home_value:'home',...block.pressure_advice};
      const labels={max_temperature_age_minutes:'Antigüedad máxima de temperatura · minutos',temperature_mode:'Origen de la temperatura',location_entity:'Entidad de ubicación del vehículo',home_value:'Estado que significa en casa',away_temperature_entity:'Temperatura exterior del vehículo · fuera de casa',enabled:'Mostrar consejos de presión',profile:'Perfil de carga',full_front_bar:'Plena carga delante · bar (en frío)',full_rear_bar:'Plena carga detrás · bar (en frío)',temperature_entity:'Temperatura exterior (opcional)',trip_end_entity:'Sensor con la fecha de fin del último trayecto (opcional)'};
      const form=this.form(advice,options,[bool('enabled'),select('profile',{normal:'Carga normal',full:'Plena carga'}),numeric('full_front_bar',0,10,0.1),numeric('full_rear_bar',0,10,0.1),select('temperature_mode',{fixed:'Sensor fijo',location:'Según la ubicación'}),entity('location_entity',['person','device_tracker','binary_sensor','input_boolean']),text('home_value'),entity('temperature_entity','sensor'),entity('away_temperature_entity','sensor'),numeric('max_temperature_age_minutes',1,1440),entity('trip_end_entity','sensor')],patch=>{block.pressure_advice={...options,...block.pressure_advice,...patch};this.emit();});form.computeLabel=field=>this.t(labels[field.name]);
      const adviceHint=document.createElement('p');adviceHint.className='muted';adviceHint.textContent=this.t('Usa exclusivamente los valores de la etiqueta para cada carga. El perfil cambia la referencia, no los umbrales de color. Temperatura en °C o °F, con antigüedad máxima configurable (30 minutos por defecto); a partir de 30 °C muestra un consejo. El sensor de trayecto debe contener una fecha ISO o Unix; durante 2 horas indica circulación reciente, sin confirmar que las ruedas estén calientes o frías.');advice.append(adviceHint);
      const locationHint=document.createElement('p');locationHint.className='muted';locationHint.textContent=this.t('Según la ubicación: usa el sensor exterior de casa cuando coincida el estado configurado; fuera usa exclusivamente el sensor del vehículo. Con ubicación desconocida no selecciona temperatura. No reutiliza la temperatura de casa fuera de ella.');advice.append(locationHint);
      block.body_parts??={};
      const body=this.panel(panel,block.id+'-body','Puertas, ventanillas, capó y maletero');
      for(const [key,label]of Object.entries(BODY_PARTS)){
        const box=this.panel(body,block.id+'-body-'+key,label);
        this.form(box,{...block.body_parts[key]},[entity('entity'),text('name'),text('attribute_path'),text('open_below'),text('open_value'),text('closed_value')],patch=>{block.body_parts[key]={...block.body_parts[key],...patch};this.emit();});
      }
      const appearance=this.panel(panel,block.id+'-vehicle-appearance','Mapa del vehículo');
      this.form(appearance,{vehicle_seat_layout:'auto',vehicle_steering_side:'left',vehicle_charge_port_position:'rear_right',...block},[select('vehicle_seat_layout',{auto:'Solo asientos configurados',two:'2 plazas',four:'4 plazas (2 + 2)',five:'5 plazas (2 + 3)'}),select('vehicle_steering_side',{left:'Izquierda',right:'Derecha'}),select('vehicle_charge_port_position',{rear_right:'Trasera derecha',rear_left:'Trasera izquierda',front_right:'Delantera derecha',front_left:'Delantera izquierda',front_center:'Frontal central',rear_center:'Trasera central'})],patch=>{Object.assign(block,patch);this.emit();});
      const cabin=this.panel(panel,block.id+'-cabin-climate','Climatización');
      const cabinLabels={headlights_entity:'Luces delanteras',rear_lights_entity:'Luces traseras',charge_port_entity:'Puerto de carga',climate_entity:'Climatizador',maximum_heating_entity:'Calefacción máxima',maximum_cooling_entity:'Refrigeración máxima',front_defrost_entity:'Desempañar delantero',defrost_entity:'Desempañar trasero',temperature_entity:'Temperatura interior',steering_entity:'Volante calefactable',driver_heating_entity:'Calefacción asiento conductor',driver_ventilation_entity:'Ventilación asiento conductor',passenger_heating_entity:'Calefacción asiento acompañante',passenger_ventilation_entity:'Ventilación asiento acompañante',rear_center_heating_entity:'Calefacción asiento trasero central (5 plazas)',rear_center_ventilation_entity:'Ventilación asiento trasero central (5 plazas)',rear_left_heating_entity:'Calefacción asiento trasero izquierdo',rear_right_heating_entity:'Calefacción asiento trasero derecho',rear_left_ventilation_entity:'Ventilación asiento trasero izquierdo',rear_right_ventilation_entity:'Ventilación asiento trasero derecho'};
      const cabinDomains={headlights_entity:['light','switch','binary_sensor','sensor'],rear_lights_entity:['light','switch','binary_sensor','sensor'],charge_port_entity:['cover','binary_sensor','sensor','switch'],climate_entity:['climate','switch'],maximum_heating_entity:['switch','button'],maximum_cooling_entity:['switch','button'],front_defrost_entity:['switch'],defrost_entity:['switch','button'],temperature_entity:['sensor','climate']};
      const cabinForm=this.form(cabin,block.cabin_climate??{},Object.keys(cabinLabels).map(key=>entity(key,cabinDomains[key]??['select','number','switch'])),patch=>{block.cabin_climate={...block.cabin_climate,...patch};this.emit();});
      cabinForm.computeLabel=field=>this.t(cabinLabels[field.name]);
      const climateSettings={mode_selection:'auto',heat_below:15,cool_above:23,...block.cabin_climate};
      const climateSettingsForm=this.form(cabin,climateSettings,[select('mode_selection',{auto:'Automático según temperatura',manual:'Manual'}),numeric('heat_below',-40,60,0.5),numeric('cool_above',-40,60,0.5)],patch=>{const next={...climateSettings,...block.cabin_climate,...patch};if(Number(next.heat_below)>Number(next.cool_above)){if('heat_below' in patch)next.cool_above=next.heat_below;else next.heat_below=next.cool_above;}block.cabin_climate=next;this.emit();});
      climateSettingsForm.computeLabel=field=>this.t(({mode_selection:'Selección de frío y calor',heat_below:'Calefacción por debajo de',cool_above:'Ventilación por encima de'})[field.name]);

      const gear=this.panel(panel,block.id+'-gear','Marcha');
      this.form(gear,block,[entity('gear_entity'),text('gear_name')],patch=>{Object.assign(block,patch);this.emit();});

    }else if(block.type==='statistics'){
      const form=this.form(panel,block.statistics??{},Object.keys(VEHICLE_STATISTICS).map(key=>entity(key,'sensor')),patch=>{
        block.statistics={...block.statistics,...patch};
        this.emit();
      },{labels:VEHICLE_STATISTICS});
      form.computeLabel=field=>this.t(VEHICLE_STATISTICS[field.name]);
      const tripsPanel=this.panel(panel,block.id+'-recent-trips','Viajes recientes');
      const trips=block.statistics?.trips??{};
      const tripLabels={
        enabled:'Mostrar viajes recientes',
        odometer_entity:'Odómetro',
        soc_entity:'Sensor de batería actual (opcional)',
        speed_entity:'Sensor de velocidad (opcional)',
        shift_entity:'Sensor de marcha (opcional)',
        latitude_entity:'Sensor de latitud para rutas (opcional)',
        longitude_entity:'Sensor de longitud para rutas (opcional)',
        location_entity:'Entidad de ubicación para rutas (opcional)',
        count:'Viajes a mostrar',
        days:'Días hacia atrás',
        usable_battery_kwh:'Capacidad útil de la batería · kWh (opcional)',
        show_summary:'Mostrar resumen de viajes',
        summary_days:'Días del resumen de viajes',
        show_day_picker:'Mostrar selector de día'
      };
      const updateTrips=patch=>{
        const refresh='enabled' in patch&&patch.enabled!==block.statistics?.trips?.enabled;
        block.statistics={...block.statistics,trips:{...block.statistics?.trips,...patch}};
        this.emit();
        if(refresh)this.render();
      };
      const tripsEnabled=trips.enabled===true||(trips.enabled===undefined&&!!(trips.odometer_entity||trips.shift_entity));
      this.form(tripsPanel,{enabled:tripsEnabled},[bool('enabled')],updateTrips)
        .computeLabel=field=>this.t(tripLabels[field.name]);
      if(tripsEnabled){
        const tripsForm=this.form(tripsPanel,{count:5,days:10,show_summary:true,summary_days:7,show_day_picker:true,...trips},[
          entity('odometer_entity','sensor'),entity('soc_entity','sensor'),
          entity('speed_entity','sensor'),entity('shift_entity',['sensor','select']),
          entity('latitude_entity','sensor'),entity('longitude_entity','sensor'),
          entity('location_entity',['device_tracker','person']),
          numeric('count',1,20),numeric('days',1,30),bool('show_summary'),numeric('summary_days',1,30),bool('show_day_picker'),
          numeric('usable_battery_kwh',0,300,0.1)
        ],updateTrips,{labels:tripLabels});
        tripsForm.computeLabel=field=>this.t(tripLabels[field.name]);
        const hint=document.createElement('p');hint.className='muted';
        hint.textContent=this.t('Los viajes se reconstruyen del historial de Home Assistant: con sensor de marcha se usan los tramos en D/R hasta P; sin él, los incrementos del odómetro. La lista depende de cuánto historial conserve Recorder. El consumo solo se estima si indicas la capacidad útil.');
        tripsPanel.append(hint);
        const routeHint=document.createElement('p');routeHint.className='muted';
        routeHint.textContent=this.t('Para el mapa de ruta de cada viaje («Ver ruta»), indica los sensores de latitud y longitud: Recorder guarda su historial numérico. Una entidad de ubicación (device_tracker) solo sirve si Recorder guarda sus atributos de latitud y longitud, algo que no hacen todas las integraciones (XPengTK, por ejemplo, no); si están los sensores, mandan ellos. Las teselas del mapa se piden a OpenTopoMap, que recibe la zona de la ruta; sin conexión, la ruta se dibuja sobre fondo neutro.');
        tripsPanel.append(routeHint);
      }
    }else if(block.type==='expenses'){
      const charges=this.panel(panel,block.id+'-recent-charges','Cargas recientes');
      const chargeLabels={connector_entity:'Manguera de carga',charged_entity:'Energía cargada',cost_entity:'Coste de carga',solar_savings_entity:'Ahorro solar',power_entity:'Potencia de carga',voltage_entity:'Voltaje de carga',hide_no_charge_sessions:'Ocultar sesiones sin carga'};
      const chargeForm=this.form(charges,{hide_no_charge_sessions:false,...block.recent_charges},Object.keys(chargeLabels).map(key=>key==='hide_no_charge_sessions'?bool(key):entity(key,key==='connector_entity'?'binary_sensor':'sensor')),patch=>{
        block.recent_charges={...block.recent_charges,...patch};
        this.emit();
      },{labels:chargeLabels});
      chargeForm.computeLabel=field=>this.t(chargeLabels[field.name]);
      const sources=this.panel(panel,block.id+'-charging-sources','Fuentes de carga');
      const sourceLabels={total_entity:'Total (W o kWh)',vehicle_battery_entity:'Batería del vehículo',...Object.fromEntries(Object.entries(CHARGING_SOURCES).map(([key,[label]])=>[key,label]))};
      const sourceForm=this.form(sources,block.charging_sources??{},Object.keys(sourceLabels).map(key=>entity(key)),patch=>{
        block.charging_sources={...block.charging_sources,...patch};
        this.emit();
      },{labels:sourceLabels});
      sourceForm.computeLabel=field=>this.t(sourceLabels[field.name]);
      this.form(sources,block.charging_sources??{},[select('mode',{'auto':'Automático según unidad','power':'Potencia instantánea (W)','energy':'Energía diaria (kWh)'})],patch=>{block.charging_sources={...block.charging_sources,...patch};this.emit();});
      this.fieldList(this.panel(panel,block.id+'-prices','Precios de referencia'),block.prices??(block.prices=[]),block.id,'price');
      const groups=block.groups??(block.groups=[]);
      groups.forEach((group,index)=>{const box=this.panel(panel,group.id,group.name||'Grupo');this.reorderHandle(box,groups,index,block.id+'-groups');this.form(box,group,[text('name'),{name:'icon',selector:{icon:{}}},select('style',{cost:'Normal',solar:'Ahorro · verde',diesel:'Destacado'})],patch=>{Object.assign(group,patch);box.querySelector('summary').textContent=standardLabel(group.name,this.lang,this.config.translate_standard_labels!==false)||this.t('Grupo');this.emit();});this.fieldList(box,group.fields??(group.fields=[]),group.id,'expense');this.button(box,'Eliminar grupo',()=>{groups.splice(index,1);this.emit();this.render();},true);});
      this.button(panel,'＋ Añadir grupo',()=>{groups.push({id:uid(),name:this.t('Nuevo grupo'),icon:'mdi:cash',fields:[]});this.emit();this.render();});
    }
    this.form(panel,block,[{name:'note',selector:{text:{multiline:true}}}],patch=>{Object.assign(block,patch);this.emit();});
  }
  searchBar(root){
    const input=document.createElement('input');
    input.type='search';
    input.className='editor-search';
    input.placeholder=this.t('Buscar en el editor');
    input.setAttribute('aria-label',this.t('Buscar en el editor'));
    input.value=this.searchQuery??'';
    input.addEventListener('focus',()=>{this.searchFocused=true;});
    input.addEventListener('blur',()=>{this.searchFocused=false;});
    // Filter the existing DOM instead of re-rendering, so typing
    // never loses focus, scroll position or panel state.
    input.addEventListener('input',()=>{this.searchQuery=input.value;this.applySearch();});
    root.append(input);
    const empty=document.createElement('p');
    empty.className='muted search-empty';
    empty.textContent=this.t('Sin resultados para la búsqueda.');
    empty.hidden=true;
    root.append(empty);
  }
  // Searchable text per panel: its own heading plus, for the subtree
  // match, descendant headings and every ha-form field label in the
  // active language (computeLabel is final by the end of render).
  buildSearchIndex(root){
    root.querySelectorAll('details[data-key]').forEach(panel=>{
      const own=panel.querySelector(':scope > summary')?.textContent??'';
      const parts=[own];
      panel.querySelectorAll('details[data-key] > summary').forEach(el=>parts.push(el.textContent));
      panel.querySelectorAll('ha-form').forEach(form=>{
        for(const field of form.schema??[]){
          parts.push(field.name.replaceAll('_',' '));
          try{parts.push(form.computeLabel?.(field)??'');}catch{/* label optional */}
          for(const option of field.selector?.select?.options??[])parts.push(option.label??'');
        }
      });
      panel.dataset.search=foldText(parts.join(' '));
      panel.dataset.ownSearch=foldText(own);
    });
  }
  applySearch(){
    const root=this.shadowRoot;if(!root)return;
    const query=this.searchQuery??'';
    const panels=[...root.querySelectorAll('details[data-key]')];
    const empty=root.querySelector('.search-empty');
    if(!foldText(query)){
      panels.forEach(panel=>{panel.hidden=false;panel.open=panelOpenState(this.panelState??new Map(),panel.dataset.key,panel.open);});
      if(empty)empty.hidden=true;
      return;
    }
    let anyVisible=false;
    for(const panel of panels){
      const subtreeMatch=matchesSearch(query,panel.dataset.search??'');
      let ancestorOwnMatch=false;
      for(let node=panel.parentElement?.closest('details');node;node=node.parentElement?.closest('details')){
        if(matchesSearch(query,node.dataset.ownSearch??'')){ancestorOwnMatch=true;break;}
      }
      panel.hidden=!(subtreeMatch||ancestorOwnMatch);
      if(!panel.hidden){anyVisible=true;panel.open=true;}
    }
    if(empty)empty.hidden=anyVisible;
  }
  render(){
    if(!this.config)return;if(!this.shadowRoot)this.attachShadow({mode:'open'});const root=this.shadowRoot;
    const state=new Map([...root.querySelectorAll('details[data-key]')].map(el=>[el.dataset.key,el.open]));
    const scroll=[];for(let node=this;node;node=node.parentElement??node.getRootNode()?.host){scroll.push([node,node.scrollTop]);}
    root.innerHTML=`<style>${CSS}</style><div class="warnings" role="status"></div>`;
    this._detected=detectEntities(this._hass?.states??{});
    if(this.config.blocks.length)this.searchBar(root);
    this.sectionMenu(root);
    if(this.deviceFilterError){const warning=document.createElement('p');warning.className='muted';warning.textContent=this.t('No se pudo cargar el filtro. Puedes elegir la entidad sin filtrar.');root.append(warning);}
    if(this.config.blocks.length)this.historyToolbar(root);
    this.config.blocks.forEach((block,index)=>{
      const panel=this.panel(root,block.id,block.title||TYPES[block.type]||'Bloque');this.reorderHandle(panel,this.config.blocks,index,'blocks');this.blockEditor(panel,block);
      const toolbar=document.createElement('div');toolbar.className='toolbar';panel.append(toolbar);
      this.button(toolbar,'Duplicar bloque',()=>{const copy=clone(block);copy.id=uid();copy.fields?.forEach(f=>f.id=uid());copy.prices?.forEach(f=>f.id=uid());copy.vehicle_status?.forEach(f=>f.id=uid());copy.groups?.forEach(g=>{g.id=uid();g.fields?.forEach(f=>f.id=uid());});this.config.blocks.splice(index+1,0,copy);this.emit();this.render();});
      this.button(toolbar,'Eliminar bloque',()=>{this.config.blocks.splice(index,1);this.emit();this.render();},true);
    });
    const panels=new Map([...root.querySelectorAll('details[data-key]')].map(panel=>[panel.dataset.key,panel]));
    const linkedPanels=new Set();
    for(const block of this.config.blocks.filter(isBatteryBlock)){
      const {powerBlock,limitsBlock}=batterySources(block,this.config.blocks,this._hass?.states??{});
      for(const [linked,suffix] of [[powerBlock,''],[limitsBlock,'-charging-limits']]){
        if(!linked||linkedPanels.has(linked))continue;
        const child=panels.get(linked.id),parent=panels.get(block.id+suffix);
        if(!child||!parent)continue;
        parent.append(child);
        linkedPanels.add(linked);
      }
    }
    this.panelState??=new Map();
    for(const [key,open] of state)if(!this.panelState.has(key))rememberPanelState(this.panelState,key,open);
    root.querySelectorAll('details[data-key]').forEach(el=>{el.open=panelOpenState(this.panelState,el.dataset.key,el.open);if(el.dataset.key===this.openKey){el.open=true;rememberPanelState(this.panelState,el.dataset.key,true);let parent=el.parentElement?.closest('details');while(parent){parent.open=true;if(parent.dataset.key)rememberPanelState(this.panelState,parent.dataset.key,true);parent=parent.parentElement?.closest('details');}}});this.openKey=null;
    this.buildSearchIndex(root);
    if(this.searchQuery)this.applySearch();
    if(this.searchFocused){const input=root.querySelector('.editor-search');if(input){input.focus();input.setSelectionRange?.(input.value.length,input.value.length);}}
    for(const [node,top]of scroll)node.scrollTop=top;
    if(this.revealSection){
      const target=[...root.querySelectorAll('details[data-key]')].find(panel=>panel.dataset.key===this.revealSection);
      target?.scrollIntoView?.({block:'nearest'});
      this.revealSection=null;
    }
    this.updateWarnings();
  }
}
if(!customElements.get('ve-builder-card-editor'))customElements.define('ve-builder-card-editor',VEBuilderEditor);
