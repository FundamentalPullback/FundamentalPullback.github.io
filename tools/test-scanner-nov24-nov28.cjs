const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),loader=require('./load-stock-profiles.cjs');
const {c,t,reports,profiles}=loader(root),m=c.window.FP_MANIFEST;
for(const [date,n,k,session,id] of [
 ['2026-11-24',215,101,'2026-11-24','A790'],
 ['2026-11-28',235,103,'2026-11-27','A791'],
]){
 const rows=c.FP.scan.filter(x=>x[0]===date), audit=c.window.FP_SCAN_AUDIT[date];
 assert.equal(rows.length,n);assert.equal(new Set(rows.map(r=>r[1])).size,n);
 assert.equal(rows.filter(r=>r[10]>=85).length,k);
 assert(rows.every(r=>r.length===13&&r[12]===null));
 assert.equal(audit.exportDate,date);assert.equal(audit.precedingRegularSession,session);
 assert.equal(audit.certifiedClose,false);assert.equal(audit.timezone,null);
 assert.equal(audit.rowCount,n);assert.equal(audit.priorityCount,k);
 const diag=JSON.parse(fs.readFileSync(path.join(root,audit.diagnosticFile)));
 assert.equal(diag.rows.length,audit.pullbackDiscrepancyCount);
 const report=reports.find(r=>r.id===id);assert.equal(report.scannerDate,date);assert.equal(report.entryEnabled,false);assert.equal(report.profiles.length,0);
}
assert.equal(m.scanRows,c.FP.scan.length);
assert(m.scannerAsOf>='2026-11-28');assert(m.asOf>='2026-12-03');assert(m.tradesAsOf>='2026-12-04');
const pay=profiles.find(r=>r.ticker==='PAY'),tru=profiles.find(r=>r.ticker==='TRU');
assert(pay&&tru);
assert(pay.scanDates.includes('2026-11-28')&&tru.scanDates.includes('2026-11-28'));
const close=JSON.parse(fs.readFileSync(path.join(root,'data/scanner-diagnostics-2026-11-28.json'))).separatelyReviewedRegularCloses;
assert.equal(close.PAY.regularClose,34.85);assert.equal(close.TRU.regularClose,79.30);
assert.notEqual(c.FP.scan.find(r=>r[0]==='2026-11-28'&&r[1]==='TRU')[3],close.TRU.regularClose);
for(const lang of ['en','es']){
 t.setLang(lang);
 let h=t.renderProfile(pay);assert(h.includes('PAY')&&!h.includes('NaN'));
 t.profileRoute('fichas?filter=all&sort=ticker&scans=1');
 const latest=t.profileResults(t.profiles());
 if(m.scannerAsOf==='2026-11-28'){assert.equal(latest.length,235);assert(latest.some(p=>p.ticker==='PAY'));}
 assert(!reports.find(r=>r.id==='A791').profiles.length);
}
console.log('PASS November scanner archive: 215/101 and 235/103, searchable identities, verified close separation, no eligibility promotion, separate market and trade dates.');
