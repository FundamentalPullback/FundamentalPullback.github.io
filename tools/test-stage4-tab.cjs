const fs=require('fs'),Module=require('module'),assert=require('assert/strict'),path=require('path');
const root=path.resolve(__dirname,'..'),fn=__dirname+'/load-stock-profiles.cjs',m=new Module(fn,module);m.filename=fn;m.paths=module.paths;m._compile(fs.readFileSync(fn,'utf8').replace('profileRoute,renderProfile,','profileRoute,renderProfile,stage4Reports,stage4Positions,stage4Excerpt,stage4HasDashboard,vStage4,'),fn);const {t,c,html,reports}=m.exports(root);
assert(html.includes('id="v-stage4"'));const originalRecords=JSON.stringify(reports);let rows=t.stage4Reports();assert(rows.length);assert.equal(rows.find(x=>x.report.id==='A494').date,'2026-11-09');assert.equal(rows.find(x=>x.report.id==='A290').date,'2026-11-05');assert(!rows.some(x=>x.report.id==='A021'));assert(rows.some(x=>x.report.id==='A104'));assert.equal(new Set(rows.map(x=>x.report.id)).size,rows.length);
for(const lang of ['es','en']){t.setLang(lang);for(const row of rows){assert.equal(t.profileRoute('stage4/'+row.report.id),'stage4');let h=t.vStage4();assert(h.includes('value="'+row.report.id+'" selected'));assert(h.includes(row.report.id));assert(!/undefined|NaN/.test(h));if(row.report.id!==rows[0].report.id)assert(h.includes(lang==='es'?'Consulta histórica':'Historical review'));}t.profileRoute('stage4');let h=t.vStage4();assert(h.includes('value="'+rows[0].report.id+'" selected'));t.profileRoute('stage4/bad');assert(t.vStage4().includes(lang==='es'?'Informe no encontrado':'Report not found'));}
assert.equal(JSON.stringify(reports),originalRecords,'Report content immutable');const saved=t.S.lib;const futureSession=new Date(Date.parse(rows[0].date+'T00:00:00Z')+86400000).toISOString().slice(0,10);t.S.lib=[{id:'A999',marketSession:futureSession,date:futureSession,cat:'Gestión de posiciones',title:'Stage 4 · nuevo',text:'## Decisión de gestión\n\nDato nuevo.'},...saved];t.profileRoute('stage4');assert.equal(t.stage4Reports()[0].report.id,'A999');assert(t.vStage4().includes('Dato nuevo.'));assert(!t.vStage4().includes('0,86%'));t.S.lib=[];assert(t.vStage4().includes('No published'));t.S.lib=saved;t.S.libState='fail';assert(t.vStage4().includes('unavailable'));t.S.libState='loading';assert(t.vStage4().includes('role="status"'));
console.log('PASS Stage4 tab: dated latest, all historical/combined reports, no-current-level confusion, exact summary, automatic new report, unknown/deep links, ES/EN, empty/error/loading.');
// Original A547 dashboard remains unchanged when selected historically.
t.S.libState='ok';t.setLang('es');t.profileRoute('stage4/A547');let dashboard=t.vStage4();assert.equal((dashboard.match(/class="s4-card /g)||[]).length,6);assert(dashboard.includes('Precio · cierre regular'));assert(dashboard.includes('$77,64'));assert(dashboard.includes('$0,67 · 0,86%'));assert(dashboard.includes('Trailing aún inactivo'));assert(dashboard.includes('No es cotización en vivo'));assert(dashboard.includes('Mínimo regular'));assert(dashboard.includes('Referencias manuales, no órdenes'));assert(dashboard.includes('<details class="panel s4-report">'));
for(const row of rows.filter(x=>!t.stage4HasDashboard(x.report))){t.profileRoute('stage4/'+row.report.id);assert(!t.vStage4().includes('class="s4-card '),'No dashboard rewrite of legacy history');}
// New explicitly versioned reports use only their own dated content and metadata.
const fixture={...saved.find(r=>r.id==='A547'),id:'A999',marketSession:futureSession,effectiveSession:futureSession,date:futureSession,title:'Stage 4 · prueba',stage4Dashboard:{version:1,rules:'manual-s-close-trailing',overview:[{title:'Resumen de prueba',titleEn:'Test overview',text:'Solo este informe',textEn:'Only this report'}],sourceNote:'Fuente de prueba fechada',sourceNoteEn:'Dated test source'}};
t.S.lib=[fixture,...saved];for(const lang of ['es','en']){t.setLang(lang);t.profileRoute('stage4');const h=t.vStage4();assert.equal((h.match(/class="s4-card /g)||[]).length,6);assert(h.includes('value="A999" selected'));assert(h.includes(lang==='es'?'Resumen de prueba':'Test overview'));assert(h.includes(lang==='es'?'Fuente de prueba fechada':'Dated test source'));assert(!h.includes('Prioridad: DOCU'));assert(!h.includes('Priority: DOCU'));t.profileRoute('stage4/A547');assert(t.vStage4().includes(lang==='es'?'Consulta histórica':'Historical review'));assert(!t.vStage4().includes('Test overview'));assert(!t.vStage4().includes('Resumen de prueba'));}
t.S.lib=saved;assert.equal(JSON.stringify(reports),originalRecords);
console.log('PASS versioned daily dashboards: dates, manual rules, per-report overview/source; original A547 and legacy archive preserved.');

assert(html.includes('href="#stage4/latest"'));t.S.lib=saved;t.S.libState="ok";t.profileRoute("stage4/latest");assert(t.vStage4().includes('value="'+t.stage4Reports()[0].report.id+'" selected'));assert(!html.includes("Última revisión publicada: A547"));console.log("PASS portfolio latest Stage4 link: dynamic route, no fixed date or levels.");

const nov13=reports.find(r=>r.id==='A594');
if(nov13) {
 assert.equal(nov13.effectiveSession,'2026-11-16');
 const p=t.stage4Positions(nov13);
 assert.equal(JSON.stringify(p.map(x=>[x.ticker,x.price,x.trailing,x.stop,x.inactive,x.m])),JSON.stringify([['CTSH',63.01,null,61.2,true,null],['DOCU',80.76,77.1,62.5,false,null],['EXLS',43.25,40.85,33.5,false,null],['ASO',67.59,63.84,50.3,false,null],['ULTA',660.66,611.62,522,false,null],['JXN',138.95,null,124.8,true,null]]));
 assert(p.every(x=>x.price>x.stop&&x.low>x.stop&&x.watch));
 for(const lang of ['es','en']) {t.setLang(lang);t.profileRoute('stage4/A594');const h=t.vStage4();assert.equal((h.match(/class="s4-card /g)||[]).length,6);assert(h.includes('value="A594" selected'));}
 console.log('PASS Nov13 six cards and approved levels; withheld quantity values and M.');
}

const nov16=reports.find(r=>r.id==='A595');
if(nov16) {
 assert.equal(nov16.marketSession,'2026-11-16');
 assert.equal(nov16.effectiveSession,'2026-11-17');
 const p=t.stage4Positions(nov16);
 assert.deepEqual(JSON.parse(JSON.stringify(p.map(x=>[x.ticker,x.price,x.low,x.stop,x.trailing,x.inactive,x.m]))),[
  ['CTSH',62.29,61.80,61.2,null,true,null],['DOCU',79.82,79.33,62.5,77.25,false,null],
  ['EXLS',43.60,43.21,33.5,40.98,false,null],['ASO',70.49,68.13,50.3,63.84,false,null],
  ['ULTA',652.26,650.80,522,611.62,false,null],['JXN',137.59,136.41,124.8,null,true,null],
 ]);
 assert(p.every(x=>x.low>x.stop && x.watch));
 assert(nov16.managementResearchOnly);
 for(const lang of ['es','en']) {
  t.setLang(lang);t.profileRoute('stage4/A595');const h=t.vStage4();
  assert.equal((h.match(/class="s4-card /g)||[]).length,6);assert(h.includes('value="A595" selected'));
  assert(h.includes('href="#biblioteca/A595"'));
 }
 console.log('PASS Nov16 six cards, November 17 protection, and dated route.');
}

const nov17=reports.find(r=>r.id==='A596');
if(nov17) {
 assert.equal(nov17.marketSession,'2026-11-17');
 assert.equal(nov17.effectiveSession,'2026-11-18');
 assert(nov17.managementResearchOnly);
 const p=t.stage4Positions(nov17);
 assert.deepEqual(JSON.parse(JSON.stringify(p.map(x=>[x.ticker,x.price,x.low,x.stop,x.trailing,x.m]))),[
  ['CTSH',60,59.76,61.20,null,null],['DOCU',75.93,74.69,62.50,77.25,null],
  ['EXLS',42.83,42.75,33.50,41.04,null],['ASO',69.47,69.42,50.30,63.84,null],
  ['ULTA',640.43,639.14,522,611.85,null],['JXN',133.17,132.28,124.80,null,null]
 ]);
 assert(p.every(x=>x.watch));
 const d=JSON.parse(fs.readFileSync(root+'/research/2026-11-17/stage4-review/calculations.json'));
 assert.equal(d.regularSession.CTSH.trigger,'manual-intraday');
 assert.equal(d.regularSession.DOCU.trigger,'trailing-regular-close');
 assert(Object.values(d.regularSession).every(x=>x.executionConfirmed!==true));
 assert.equal(Object.values(d.regularSession).filter(x=>x.trigger).length,2);
 for(const lang of ['es','en']) {
  t.setLang(lang);t.profileRoute('stage4/A596');const h=t.vStage4();
  assert.equal((h.match(/class="s4-card /g)||[]).length,6);
  assert(h.includes('value="A596" selected') && h.includes('href="#biblioteca/A596"'));
 }
 console.log('PASS Nov17 six dated cards, two signals, no fills, and verified continuation for unaffected positions.');
}

const follow=reports.find(r=>r.id==='A600');
if(follow) {
 assert.equal(follow.marketSession,'2026-11-18');
 assert(follow.managementResearchOnly && /intradía/.test(follow.title));
 assert.deepEqual(Array.from(follow.profiles,p=>p.ticker),['DOCU','CTSH']);
 assert.deepEqual(Array.from(follow.text.matchAll(/\b\d+[,.]\d+\b/g),m=>m[0]),['77,25','61,20']);
 assert(!/\b\d{1,2}:\d{2}\b|Calpico|libfile|\.png|brokerage account/i.test(JSON.stringify(follow)));
 for(const lang of ['es','en']) {
  t.setLang(lang);t.profileRoute('stage4/A600');const h=t.vStage4();
  assert(h.includes('value="A600" selected') && h.includes('href="#biblioteca/A600"'));
  assert(h.includes('DOCU') && h.includes('CTSH'));
 }
 console.log('PASS Nov18 intraday follow-up, two status updates and no private fill details.');
}

const close18=reports.find(r=>r.id==='A601');
if(close18) {
 assert.equal(rows.find(x=>x.date==='2026-11-18')?.report.id,'A601');
 assert.deepEqual(JSON.parse(JSON.stringify(t.stage4Positions(close18).map(p=>[p.ticker,p.price,p.low,p.stop,p.trailing,p.inactive]))),[
 ['EXLS',42.23,42.21,33.5,41.10,false],['ASO',73.05,68.71,50.30,65.09,false],
 ['ULTA',648.51,632.02,522,611.85,false],['JXN',132.60,132.35,124.80,null,true]
 ]);
 assert(!/76[,.]11|60[,.]38|60[,.]05|Calpico|libfile|\.png/i.test(JSON.stringify(close18)));
 for(const lang of ['es','en']){
  t.setLang(lang);t.profileRoute('stage4/A601');const h=t.vStage4();
  assert.equal((h.match(/class="s4-card /g)||[]).length,4);
  assert(h.includes('value="A601" selected')&&h.includes('href="#biblioteca/A601"'));
 }
 console.log('PASS Nov18 close: four controls, preserved intraday archive, no private execution data.');
}
const dec4=reports.find(r=>r.id==='A789');
if(dec4){
 assert.equal(dec4.marketSession,'2026-12-04');
 assert.equal(dec4.stage4Dashboard.priceSession,'2026-12-03');
 const current=t.stage4Positions(dec4);
 assert.deepEqual(Array.from(current,p=>p.ticker).sort(),['ADSK','BSY','EXLS','FA','H','JXN','TXN','ULTA']);
 assert.equal(current.find(p=>p.ticker==='BSY').price,42.43);
 assert.equal(current.find(p=>p.ticker==='TXN').stop,275.33);
 assert.match(dec4.text,/155 acciones restantes.*66,93/);
 assert(!/\b\d{2}:\d{2}:\d{2}\b|libfile_|Sentinel_|Calpico/.test(dec4.text));
 for(const lang of ['es','en']){
  t.setLang(lang);t.S.libState='ok';t.profileRoute('stage4/A789');const h=t.vStage4();
  assert.equal((h.match(/class="s4-card /g)||[]).length,8);
  assert(!h.includes('class="s4-ticker">ASO'));
  assert(h.includes(lang==='es'?'ASO cerrada':'ASO closed'));
 }
 console.log('PASS Dec4 ASO paper exit with eight remaining Stage 4 cards and separately dated reference closes.');
}
const telDec4=reports.find(r=>r.id==='A792');
assert(telDec4,'December 4 TEL intraday report');
assert.equal(telDec4.stage4Dashboard.priceSession,'2026-12-03');
assert.equal(t.stage4Reports().find(x=>x.date==='2026-12-04')?.report.id,'A792');
const telCard=t.stage4Positions(telDec4).find(p=>p.ticker==='TEL');
assert.equal(t.stage4Positions(telDec4).length,9);
assert.equal(telCard.price,216.41);
assert.equal(telCard.stop,null,'The reference is not an adopted stop');
assert.equal(telCard.trailing,null);
assert(telCard.inactive);
assert.match(telDec4.text,/35 acciones a \$216,70/);
assert.match(telDec4.text,/Stop manual de referencia \$196,00/);
assert(!/\b\d{2}:\d{2}:\d{2}\b|libfile_|Sentinel_|Calpico/.test(telDec4.text));

const dec7=reports.find(r=>r.id==='A797');
assert(dec7,'December 7 closing review is registered');
assert.equal(dec7.marketSession,'2026-12-07');
assert.equal(dec7.effectiveSession,'2026-12-08');
assert.equal(t.stage4Reports().find(x=>x.date==='2026-12-07')?.report.id,'A797');
assert.match(dec7.text,/TXN: salida señalada.*ejecución no confirmada/);
assert.match(dec7.text,/TEL.*196,00 de referencia/);
assert(!/Sentinel_|libfile_|\.png|Robinhood Rewards|Calpico|\b\d{2}:\d{2}:\d{2}\b/.test(dec7.text));
for(const lang of ['es','en']) {
 t.setLang(lang);t.profileRoute('stage4/A797');const h=t.vStage4();
 assert(h.includes('value="A797" selected')&&h.includes('href="#biblioteca/A797"'));
 assert(h.includes('272,23')&&h.includes('613,49'));
}
console.log('PASS Dec7 closing review: trigger not a fill, reference levels, bilingual dated navigation, and Dec4 archive preserved.');
