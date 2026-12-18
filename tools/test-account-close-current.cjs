// Current published inputs must remain complete and append-only, independently
// of the dated accounting fixtures used by the execution regression tests.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),Module=require('module'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),filename=path.join(__dirname,'load-stock-profiles.cjs'),m=new Module(filename,module);m.filename=filename;m.paths=module.paths;
m._compile(fs.readFileSync(filename,'utf8').replace('profileRoute,renderProfile,','profileRoute,renderProfile,positions,acctCalc,equitySeries,unpublishedFeeDate,'),filename);
const {t,c}=m.exports(root),contract=require('./reviewed-ledger-contract.json'),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
assert.equal(c.FP.ops.length,contract.opsRowsIncludingHeader);
assert.equal(sha(JSON.stringify(c.FP.ops)),contract.opsSha256,'Current public ledger unchanged');
assert.equal(sha(JSON.stringify(c.FP.ops.slice(0,contract.priorOpsRowsIncludingHeader))),contract.priorOpsSha256,'Prior reviewed ledger prefix remains immutable');
assert.equal(sha(JSON.stringify(c.FP.ops.slice(0,contract.dec4BeforeTelRowsIncludingHeader))),contract.dec4BeforeTelSha256,'December 4 pre-TEL ledger matches the reviewed publication');
assert.equal(sha(JSON.stringify(c.FP.ops.slice(0,contract.dec4ThroughTelRowsIncludingHeader))),contract.dec4ThroughTelSha256,'December 4 ledger through TEL remains immutable');
assert.equal(sha(JSON.stringify(c.FP.ops.slice(0,contract.dec7ThroughJxnRowsIncludingHeader))),contract.dec7ThroughJxnSha256,'December 7 ledger through JXN remains immutable');
assert.equal(sha(JSON.stringify(c.FP.ops.slice(0,contract.dec9ThroughTxnRowsIncludingHeader))),contract.dec9ThroughTxnSha256,'December 9 ledger through TXN remains immutable');
assert.equal(sha(JSON.stringify(c.FP.ops.slice(0,contract.dec11ThroughAdskRowsIncludingHeader))),contract.dec11ThroughAdskSha256,'December 11 ledger through ADSK remains immutable');
assert.equal(sha(JSON.stringify(c.FP.ops.slice(0,contract.dec15ThroughBsyRowsIncludingHeader))),contract.dec15ThroughBsySha256,'December 15 ledger through BSY remains immutable');
const currentSells=t.S.ops.filter(o=>o.date==='2026-12-17');
assert.deepEqual(Array.from(currentSells,o=>[o.ticker,o.type,o.shares,o.exec,o.fee]),[['H','Venta',43,184.98,null],['ULTA','Venta',16,620.60,null]]);
const basisCheck = Array.from(currentSells, sale=>{
 const prior=t.S.ops.filter(o=>o.ticker===sale.ticker && o.date.slice(0,10)<sale.date);
 const pos=t.positions(prior).list.find(p=>p.ticker===sale.ticker);
 assert.equal(pos.shares,sale.shares);
 assert.equal(t.positions().list.find(p=>p.ticker===sale.ticker).shares,0);
 assert.equal(t.positions().sales.find(p=>p.ticker===sale.ticker&&p.date===sale.date).pnl,null);
 return [Math.round(100*pos.grossCost/pos.shares),Math.round(100*(sale.shares*sale.exec-pos.grossCost))];
});
assert.deepEqual(basisCheck,[[18757,-11137],[54832,115648]]);
assert.match(currentSells[0].signal,/motivo no verificado/);
assert(!currentSells[0].signal.match(/stop|trailing/i));
assert(!JSON.stringify(c.FP.ops.slice(45)).match(/Rewards|account[_ -]?id|data:image|libfile_|Sentinel_|\d{2}:\d{2}:\d{2}|https?:|Robinhood|Webull/i));
const sells=t.S.ops.filter(o=>o.date==='2026-12-15');
assert.deepEqual(Array.from(sells,o=>[o.ticker,o.type,o.shares,o.exec,o.fee]),[['FA','Venta',122,20.74,0.06],['BSY','Venta',195,39.16,0.16]]);
const audit=Array.from(sells,y=>{
 const buy=t.S.ops.find(o=>o.ticker===y.ticker&&o.type==='Compra');
 assert.equal(buy.shares,y.shares);
 assert.equal(buy.fee,null);
 return Math.round(100*y.shares*(y.exec-buy.exec));
});
assert.deepEqual(audit,[-17446,-49725]);
assert.equal(audit.reduce((a,b)=>a+b,0),-67171);
assert.equal(t.positions().list.filter(p=>['FA','BSY'].includes(p.ticker)).reduce((qty,p)=>qty+p.shares,0),0);
const adsk=t.S.ops.filter(o=>o.ticker==='ADSK');
assert.deepEqual(Array.from(adsk,o=>[o.date,o.type,o.shares,o.exec,o.fee]),[['2026-11-30','Compra',32,251.48,null],['2026-12-11','Venta',32,228.55,null]]);
assert.equal(Math.round(100*32*adsk[1].exec),731360);
assert.equal(Math.round(100*32*(adsk[1].exec-adsk[0].exec)),-73376);
const txn=t.S.ops.filter(o=>o.ticker==='TXN');
assert.equal(txn.length,2);
assert.deepEqual(Array.from(txn,o=>[o.date,o.type,o.shares,o.exec,o.fee]),[['2026-12-02','Compra',27,287.73,null],['2026-12-09','Venta',27,278.82,null]]);
assert.equal(Math.round(100*27*(txn[1].exec-txn[0].exec)),-24057);
const exitJXN=t.S.ops.filter(o=>o.ticker==='JXN').at(-1);
assert.deepEqual([exitJXN.date,exitJXN.type,exitJXN.shares,exitJXN.exec,exitJXN.fee],['2026-12-07','Venta',60,124.01,0.16]);
const latestTEL=t.S.ops.filter(o=>o.ticker==='TEL').at(-1);
assert.deepEqual([latestTEL.date,latestTEL.shares,latestTEL.exec,latestTEL.stop],['2026-12-04',35,216.7,null]);
const old=t.PARTS.hist(require('./load-accounting-nov6-fixture.cjs')().hist);
for(const [ticker,dates] of Object.entries(old))for(const [date,price] of Object.entries(dates))assert.equal(t.S.hist[ticker][date],price,`${ticker} ${date}: historical price is immutable`);
const latest=Object.keys(t.S.hist.SPY).sort().at(-1);assert.equal(latest,t.S.snapshot,'Manifest matches saved SPY history');
assert(t.S.snapshot>='2026-11-06');
assert.equal(t.S.acct.spy,t.S.hist.SPY[t.S.snapshot],'Saved SPY account quote matches snapshot');
for(const [ticker,q] of Object.entries(t.S.acct.prices)){
 assert.equal(q.p,t.S.hist[ticker]?.[t.S.snapshot],ticker+' saved account quote matches dated history');
}
// Check every appended session, not just the final point. A missing intermediate
// held-symbol close must not silently disappear from the equity curve.
const incomplete=t.unpublishedFeeDate();
for(const date of Object.keys(t.S.hist.SPY).filter(d=>d>'2026-11-06'&&(!incomplete||d<incomplete)).sort()){
 const held={};for(const op of t.S.ops)if(op.date.slice(0,10)<=date)held[op.ticker]=(held[op.ticker]||0)+op.shares*(op.type==='Venta'?-1:1);
 for(const [ticker,qty] of Object.entries(held))if(qty>1e-6)assert(Number.isFinite(t.S.hist[ticker]?.[date])&&t.S.hist[ticker][date]>0,`${ticker} ${date}: every appended session requires its own close`);
}
const eq=t.equitySeries(null);const expected=Object.keys(t.S.hist.SPY).filter(d=>!incomplete||d<incomplete).sort().at(-1);assert.equal(eq.at(-1).d,expected,'Net history stops before an unpublished fee; preceding sessions remain covered');
const tradeDate=t.S.ops.map(x=>x.date.slice(0,10)).sort().at(-1);
if(!incomplete&&t.S.snapshot>=tradeDate){
 const X=t.acctCalc();for(const k of ['cash','total','realized','totPL','ret'])assert(Number.isFinite(X[k]),k);
 assert(Math.abs(eq.at(-1).v-X.total)<1e-7,'Saved equity agrees with account total');
 assert.equal(t.S.acct.spy,t.S.hist.SPY[t.S.snapshot]);
 for(const p of X.open){assert(Number.isFinite(t.S.hist[p.ticker][t.S.snapshot]));assert.equal(p.price,t.S.hist[p.ticker][t.S.snapshot]);}
 // Missing any currently held close must truncate history, never use fill or last.
 for(const p of X.open){const h=t.S.hist[p.ticker],v=h[t.S.snapshot];delete h[t.S.snapshot];assert(t.equitySeries(null).at(-1).d<t.S.snapshot,p.ticker+' missing-close guard');h[t.S.snapshot]=v;}
}
console.log('PASS current ledger hash, immutable prior daily history, manifest/equity dates and current held-symbol price completeness.');
