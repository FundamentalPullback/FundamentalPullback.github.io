// Project only the exact reviewed Nov17 scanner append before comparing frozen historical fixtures.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function legacy(root,a){
 const mf=a.c.window.FP_MANIFEST;
 // Replay the frozen November fixture after verifying the exact December imports.
 const pinned=(file,expect)=>{
  const b=fs.readFileSync(root+'/'+file);
  assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),expect,file+' reviewed blob');
 };
 const december=[
  {date:'2026-12-04',rows:210,file:'data/scan-6019.js',blob:'6e4a5b4eee426e88b5ebd3c46dd69bf3432a25ce',lib:'data/lib-scanner-dec4.js',libBlob:'27d98233513b882346bfab42be4359cb6af8fd06',ids:['A793']},
  {date:'2026-12-07',rows:213,file:'data/scan-6232.js',blob:'2345e7624ec272f55f7c9eeaaf54467871801a81',lib:'data/lib-robinhood-dec7.js',libBlob:'14b30b677c128bbeb32226da1d4aebf86959324d',ids:['A794','A795','A796']},
  {date:'2026-12-08',rows:193,file:'data/scan-6425.js',blob:'9c7ce2eaa8a2ba5cf6a31fb81bd5240159906d84',lib:'data/lib-robinhood-dec8.js',libBlob:'cfa88f80212ee7e3be11b7d16e26c1d294bfdd23',ids:['A798','A799','A800','A801'],priority:105,auditId:'A798',reconciliationId:'A799'},
 ];
 let projectedDecember=false;
 for(const x of december){
  const rows=a.c.FP.scan.filter(r=>r[0]===x.date), reports=a.reports.filter(r=>x.ids.includes(r.id));
  const has=mf.files.includes(x.file),hasLib=mf.libraryFiles.includes(x.lib), audit=a.c.window.FP_SCAN_AUDIT[x.date];
  if(!has&&!hasLib&&!rows.length&&!reports.length&&!audit)continue;
  assert(has&&hasLib,x.date+' partial December append');pinned(x.file,x.blob);pinned(x.lib,x.libBlob);
  assert.equal(rows.length,x.rows);assert.equal(new Set(rows.map(r=>r[1])).size,x.rows);
  assert.deepEqual(Array.from(reports,r=>r.id).sort(),x.ids);
  if(x.date==='2026-12-04'){
   assert.equal(audit,undefined);
   pinned('data/scanner-diagnostics-2026-12-04.json','ebcd2aa43446c4be88d2064ff65e7152732114ce');
  }else{
   assert.equal(audit.rowCount,x.rows);assert.equal(audit.priorityCount,x.priority??111);assert.equal(audit.certifiedClose,false);
   assert.equal(audit.reportId,x.auditId??'A794');assert.equal(audit.reconciliationReportId,x.reconciliationId??'A796');
   delete a.c.window.FP_SCAN_AUDIT[x.date];
  }
  a.c.FP.scan=a.c.FP.scan.filter(r=>r[0]!==x.date);
  a.reports=a.reports.filter(r=>!x.ids.includes(r.id));
  mf.files=mf.files.filter(f=>f!==x.file);mf.libraryFiles=mf.libraryFiles.filter(f=>f!==x.lib);
  mf.scanRows-=x.rows;projectedDecember=true;
 }
 if(projectedDecember){
  mf.scannerAsOf=a.c.FP.scan.map(r=>r[0]).sort().at(-1);
  a.t.S.scan=a.t.PARTS.scan([a.c.FP.scanHead].concat(a.c.FP.scan));
  a.t.S.lib=a.reports;a.c.window.FP_LIB.reports=a.reports;
  a.profiles=a.t.profiles();
 }
 // Archive fixtures are replayed without the two later historical imports.
 const later=[['2026-11-24',215,'data/scan-5574.js','A790'],['2026-11-28',235,'data/scan-5809.js','A791']];
 const library='data/lib-scanner-nov24-nov28.js';
 for(const [date,count,file,id] of later) if(mf.files.includes(file)){
  const rows=a.c.FP.scan.filter(r=>r[0]===date), audit=a.c.window.FP_SCAN_AUDIT[date];
  assert.equal(rows.length,count);assert.equal(audit.rowCount,count);assert.equal(audit.certifiedClose,false);
  assert.equal(a.reports.find(r=>r.id===id).scannerDate,date);
  a.c.FP.scan=a.c.FP.scan.filter(r=>r[0]!==date);delete a.c.window.FP_SCAN_AUDIT[date];
  a.reports=a.reports.filter(r=>r.id!==id);mf.files=mf.files.filter(f=>f!==file);mf.scanRows-=count;
 }
 if(mf.libraryFiles.includes(library)){
  mf.libraryFiles=mf.libraryFiles.filter(f=>f!==library);mf.scannerAsOf='2026-11-20';
  a.t.S.scan=a.t.PARTS.scan([a.c.FP.scanHead].concat(a.c.FP.scan));
  a.t.S.lib=a.reports;a.c.window.FP_LIB.reports=a.reports;
 }
 const q=JSON.parse(fs.readFileSync(root+'/tools/scanner-nov21-prior.json'));
 if(mf.files.includes(q.scanFile)){
  const ids=new Set(q.reportIDs), rows=a.c.FP.scan.filter(r=>r[0]===q.date), reports=a.reports.filter(r=>ids.has(r.id));
  assert.equal(rows.length,q.rows);assert.equal(sha(rows),q.scanHash);
  assert.equal(reports.length,179);assert.equal(sha(reports),q.reportHash);
  assert.equal(sha(a.c.window.FP_SCAN_AUDIT[q.date]),q.auditHash);
  a.c.FP.scan=a.c.FP.scan.filter(r=>r[0]!==q.date);
  a.t.S.scan=a.t.PARTS.scan([a.c.FP.scanHead].concat(a.c.FP.scan));
  a.reports=a.reports.filter(r=>!ids.has(r.id));a.t.S.lib=a.reports;a.c.window.FP_LIB.reports=a.reports;
  delete a.c.window.FP_SCAN_AUDIT[q.date];
  mf.files=mf.files.filter(f=>f!==q.scanFile);mf.libraryFiles=mf.libraryFiles.filter(f=>!q.libraryFiles.includes(f));
  mf.scanRows-=q.rows;mf.scannerAsOf='2026-11-17';
 }

 const p=JSON.parse(fs.readFileSync(root+'/tools/scanner-nov17-prior.json'));
 const manifest=a.c.window.FP_MANIFEST;if(!manifest.files.includes(p.scanFile))return a;
 const ids=new Set(Object.keys(p.reportHashes)),added=a.reports.filter(r=>ids.has(r.id));
 assert.equal(added.length,3);assert.equal(new Set(added.map(r=>r.id)).size,3);
 for(const r of added)assert.equal(sha(r),p.reportHashes[r.id]);
 const rows=a.c.FP.scan.filter(x=>x[0]===p.date);
 assert.equal(rows.length,29);assert.equal(sha(rows),p.rowsHash);
 assert.equal(sha(a.c.window.FP_SCAN_AUDIT[p.date]),p.auditHash);
 a.reports=a.reports.filter(r=>!ids.has(r.id));a.t.S.lib=a.reports;a.c.window.FP_LIB.reports=a.reports;
 a.c.FP.scan=a.c.FP.scan.filter(x=>x[0]!==p.date);a.t.S.scan=a.t.PARTS.scan([a.c.FP.scanHead].concat(a.c.FP.scan));
 delete a.c.window.FP_SCAN_AUDIT[p.date];
 manifest.files=manifest.files.filter(x=>x!==p.scanFile);
 manifest.libraryFiles=manifest.libraryFiles.filter(x=>x!==p.libraryFile);
 manifest.scanRows-=rows.length;assert.equal(manifest.scanRows,p.priorRows);
 manifest.scannerAsOf='2026-11-10';
 a.profiles=a.t.profiles();
 return a;
}
module.exports={legacy};
