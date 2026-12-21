import {test} from 'node:test';
import assert from 'node:assert/strict';
import {language,translate,translateSchema} from '../src/i18n.js';
import {format,stateText} from '../src/core.js';
test('automatic language follows Home Assistant and explicit choices override it',()=>{
 assert.equal(language({}, {language:'en-GB'}),'en');
 assert.equal(language({}, {language:'es-ES'}),'es');
 assert.equal(language({language:'es'}, {language:'en'}),'es');
 assert.equal(language({language:'en'}, {language:'es'}),'en');
});
test('interface strings and number formatting support both languages',()=>{
 assert.equal(translate('＋ Añadir bloque','en'),'＋ Add block');
 assert.equal(translate('Sin datos','es'),'Sin datos');
 assert.equal(format(12.5,1,'en'),'12.5');
 assert.equal(format(12.5,1,'es'),'12,5');
});
test('schema translation preserves stored values and user text',()=>{
 const schema=[{selector:{select:{options:[{value:'small',label:'Pequeño'}]}}}];
 assert.deepEqual(translateSchema(schema,'en')[0].selector.select.options,[{value:'small',label:'Small'}]);
 assert.equal(schema[0].selector.select.options[0].label,'Pequeño');
 assert.equal(translate('My custom car name','en'),'My custom car name');
});

test('starter templates are generic, localised and independent',async()=>{
 const {templateBlocks}=await import('../src/core.js');
 for(const kind of ['electric','combustion','expenses','tyres']){
  const first=templateBlocks(kind,'en'),second=templateBlocks(kind,'es');
  assert.ok(first.length);assert.notEqual(first[0].id,second[0].id);
  assert.doesNotMatch(JSON.stringify(first),/xpeng|135818|sergey08/i);
  const fields=first.flatMap(b=>[...(b.fields??[]),...(b.prices??[]),...(b.groups??[]).flatMap(g=>g.fields)]);
  assert.ok(fields.every(f=>f.entity===''));
 }
 assert.equal(templateBlocks('electric','en')[0].fields[1].name,'Battery');
 assert.equal(templateBlocks('electric','es')[0].fields[1].name,'Batería');
});

test('new locale catalogues cover every interface key and recognise regional codes',async()=>{
 const {missingTranslations}=await import('../src/i18n.js');
 for(const code of ['fr','pt','de','it','nl'])assert.deepEqual(missingTranslations(code),[]);
 assert.equal(language({}, {language:'fr-FR'}),'fr');
 assert.equal(language({}, {language:'pt_BR'}),'pt');
 assert.equal(language({language:'ja'}, {language:'es'}),'en');
 assert.equal(translate('Potencia de carga','fr'),'Puissance de charge');
 assert.equal(translate('Conectado · Sin carga','pt'),'Ligado · Sem carregamento');
 assert.equal(format(1234.5,1,'fr'),new Intl.NumberFormat('fr',{minimumFractionDigits:1,maximumFractionDigits:1}).format(1234.5));
 assert.equal(translate('My custom car name','pt'),'My custom car name');
});

test('saved standard labels follow all seven languages without rewriting custom text',async()=>{
 const {standardLabel}=await import('../src/i18n.js');
 for(const lang of ['en','es','pt','fr','de','it','nl']){
  for(const key of ['Batería','Límites de carga','Fin de carga','Frío máximo','Salud','Coste de carga']){
   assert.equal(standardLabel(key,lang),translate(key,lang));
   for(const source of ['en','es','pt','fr','de','it','nl'])assert.equal(standardLabel(translate(key,source),lang),translate(key,lang));
   assert.equal(standardLabel(key,lang,false),key);
  }
  for(const custom of ['Ubicación del XPeng','Gasóleo · Plenergy','Mi batería favorita','<script>'])assert.equal(standardLabel(custom,lang),custom);
 }
});

test('vehicle map headings and help have actual translations, including English cabin temperature',async()=>{
 const {standardLabel}=await import('../src/i18n.js');
 const expected={en:'Vehicle status',es:'Estado del vehículo',pt:'Estado do veículo',fr:'État du véhicule',de:'Fahrzeugstatus',it:'Stato del veicolo',nl:'Voertuigstatus'};
 const footer='Pulsa una rueda o un elemento para ver sus detalles. Estados según las últimas lecturas del vehículo.';
 for(const [lang,label]of Object.entries(expected)){
  assert.equal(standardLabel('Estado del vehículo',lang),label);
  if(lang!=='es')assert.notEqual(standardLabel(footer,lang),footer);
 }
 assert.equal(standardLabel('Interior','en'),'Cabin temperature');
 assert.equal(standardLabel('Cabin temperature','es'),'Interior');
 assert.equal(standardLabel('Mapa del XPeng G6','en'),'Mapa del XPeng G6');
});

test('standard action labels follow the card language, custom names do not',async()=>{
 const {standardLabel}=await import('../src/i18n.js');
 const expected={en:'Refresh',es:'Actualizar',pt:'Atualizar',fr:'Actualiser',de:'Aktualisieren',it:'Aggiorna',nl:'Vernieuwen'};
 for(const [lang,label]of Object.entries(expected)){
  assert.equal(standardLabel('Actualizar',lang),label);
  assert.equal(standardLabel('Refresh',lang),label);
 }
 assert.equal(standardLabel('Bloquear','en'),'Lock');
 assert.equal(standardLabel('Desbloquear','de'),'Entriegeln');
 assert.equal(standardLabel('Encender','fr'),'Allumer');
 assert.equal(standardLabel('Iniciar carga','en'),'Start charging');
 assert.equal(standardLabel('Actualizar el XPeng','en'),'Actualizar el XPeng');
 assert.equal(standardLabel('Actualizar','en',false),'Actualizar');
});

test('every interface key used in code is translated in all seven languages',async()=>{
 const fs=await import('node:fs');
 const {translate,missingTranslations}=await import('../src/i18n.js');
 for(const code of ['pt','fr','de','it','nl'])assert.deepEqual(missingTranslations(code),[]);
 const dir=new URL('../src/',import.meta.url);
 const keys=new Set();
 for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.js')&&f!=='i18n.js')){
  const code=fs.readFileSync(new URL(file,dir),'utf8');
  for(const m of code.matchAll(/(?:\bt|translate)\(\s*'((?:[^'\\]|\\.)*)'/g))keys.add(m[1].replace(/\\'/g,"'"));
  for(const m of code.matchAll(/(?:\bt|translate)\(\s*"((?:[^"\\]|\\.)*)"/g))keys.add(m[1]);
  for(const m of code.matchAll(/\bt\([^()]*?'((?:[^'\\]|\\.)*)'\s*:\s*'((?:[^'\\]|\\.)*)'\)/g)){keys.add(m[1]);keys.add(m[2]);}
  for(const m of code.matchAll(/label:\s*'((?:[^'\\]|\\.)*)'/g))keys.add(m[1]);
  for(const m of code.matchAll(/label:\s*"((?:[^"\\]|\\.)*)"/g))keys.add(m[1]);
 }
 const editor=fs.readFileSync(new URL('editor.js',dir),'utf8');
 for(const m of editor.match(/const LABELS=\{([^}]*)\}/)[1].matchAll(/:\s*'((?:[^'\\]|\\.)*)'|:\s*"((?:[^"\\]|\\.)*)"/g))keys.add(m[1]??m[2]);
 // Words spelled identically in the target language are not missing translations.
 const identical={en:['Zoom','Manual'],fr:['Zoom'],de:['Zoom'],nl:['Zoom'],
  it:['Zoom','Consumo medio'],
  pt:['Zoom','Manual','Objetivo de carga','Temperatura interior','Temperatura exterior','Sensor de temperatura','Grupo','Personalizado','Aplicar','Confirmar','Cancelar','crítico','críticos','Tipo de indicador','Automático','Filtrar entidades por dispositivo (opcional)','Idioma','Título','Estilo','Mínimo','Máximo']};
 for(const lang of ['en','pt','fr','de','it','nl']){
  const missing=[...keys].filter(k=>k&&translate(k,lang)===k&&!identical[lang].includes(k));
  assert.deepEqual(missing,[],`${lang} untranslated: ${missing.join(' | ')}`);
 }
});
