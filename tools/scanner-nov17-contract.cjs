// Project only the exact reviewed Nov17 scanner append before comparing frozen historical fixtures.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function legacy(root,a){
 const mf=a.c.window.FP_MANIFEST;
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
