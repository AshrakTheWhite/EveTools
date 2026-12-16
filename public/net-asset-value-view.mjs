// Wealth page: Net Asset Value. Pure HTML from the /api/net-asset-value response (no inline styles; CSP-safe SVG).
export const NAV_PARTS=[['wallets','Wallets'],['assets','Items'],['ships_fitted','Ships and fits'],['sell_orders','On sale'],['buy_escrow','Buy-order escrow'],['contracts','In contracts'],['in_production','In production']];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function iskShort(v){
 if(v===null||v===undefined||!Number.isFinite(Number(v)))return 'n/a';
 const n=Number(v),a=Math.abs(n),s=n<0?'-':'';
 if(a>=1e12)return s+(a/1e12).toFixed(2)+'T';
 if(a>=1e9)return s+(a/1e9).toFixed(2)+'B';
 if(a>=1e6)return s+(a/1e6).toFixed(1)+'M';
 if(a>=1e3)return s+(a/1e3).toFixed(0)+'K';
 return s+a.toFixed(0);
}
const isk=v=>Number.isFinite(Number(v))?Number(v).toLocaleString('en-GB',{maximumFractionDigits:0})+' ISK':'n/a';
const count=n=>Number(n||0).toLocaleString('en-GB');
const pct=v=>Number.isFinite(v)?(v*100).toFixed(1)+'%':'';
const when=ms=>ms?new Date(ms).toLocaleString('en-GB',{timeZone:'UTC'})+' UTC':'never';
const signed=v=>(v>=0?'+':'')+iskShort(v);

export function breakdownBar(parts){
 const rows=NAV_PARTS.map(([k,label])=>[k,label,Number(parts?.[k])||0]).filter(r=>r[2]>0),total=rows.reduce((n,r)=>n+r[2],0);
 if(!total)return '';
 let x=0;
 const rects=rows.map(([k,label,v])=>{const w=v/total*1000,r=`<rect class="nav-part-${k}" x="${x.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="14"><title>${esc(label)} ${esc(iskShort(v))}</title></rect>`;x+=w;return r;}).join('');
 return `<svg class="nav-bar" viewBox="0 0 1000 14" preserveAspectRatio="none" role="img" aria-label="Net asset value by component">${rects}</svg>
 <ul class="nav-legend">${rows.map(([k,label,v])=>`<li><i class="nav-swatch nav-part-${k}" aria-hidden="true"></i>${esc(label)} <b>${esc(iskShort(v))}</b> <small>${pct(v/total)}</small></li>`).join('')}</ul>`;
}

export function historyChart(history){
 if(!history||history.length<2)return '<p class="nav-note">The first daily snapshot is saved today. The line appears from the second day.</p>';
 const W=600,H=130,pad=40,ys=history.map(h=>h.total),lo=Math.min(...ys),hi=Math.max(...ys),span=hi-lo||1;
 const pts=history.map((h,i)=>[pad+i*(W-pad-6)/(history.length-1),8+(H-26)*(1-(h.total-lo)/span)]);
 const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
 return `<svg class="nav-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Net asset value over ${history.length} days, from ${esc(iskShort(ys[0]))} to ${esc(iskShort(ys.at(-1)))}">
 <path class="nav-chart-area" d="${d} L${pts.at(-1)[0].toFixed(1)} ${H-18} L${pts[0][0].toFixed(1)} ${H-18} Z"></path><path class="nav-chart-line" d="${d}"></path>
 <text x="2" y="14">${esc(iskShort(hi))}</text><text x="2" y="${H-20}">${esc(iskShort(lo))}</text>
 <text x="${pad}" y="${H-3}">${esc(history[0].date)}</text><text x="${W-70}" y="${H-3}">${esc(history.at(-1).date)}</text></svg>`;
}

function deltas(total,history){
 const today=new Date().toISOString().slice(0,10),past=(history||[]).filter(h=>h.date<today);
 if(!past.length)return '<p class="nav-sub">Changes show from tomorrow.</p>';
 const prev=past.at(-1),week=past.find(h=>h.date>=new Date(Date.now()-7*86400000).toISOString().slice(0,10)),diff=total-prev.total;
 return `<p class="nav-sub"><span class="nav-delta ${diff>=0?'up':'down'}">${esc(signed(diff))}</span> since ${esc(prev.date)}${week&&week!==prev?` · ${esc(signed(total-week.total))} since ${esc(week.date)}`:''}</p>`;
}

function table(head,rows,numeric){
 return `<div class="wallet-scroll"><table class="nav-table"><thead><tr>${head.map((h,i)=>`<th${numeric.includes(i)?' class="numeric"':''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

const COVERAGE=[['assets','Assets'],['wallet','Wallet'],['market','Market orders'],['contracts','Contracts'],['industry','Industry jobs'],['clones','Clones']];

export function netAssetValueView(d){
 if(!d||!d.nav){
  return `<section class="panel compact nav-empty"><p>${d?.refreshing?'Valuing your pilots’ assets at Jita prices. The first run prices every item and can take a minute or two; this page updates by itself.':'No valuation yet.'}</p>${d?.refreshing?'':'<button data-action="nav-refresh">Value now</button>'}</section>`;
 }
 const nav=d.nav,s=d.status||{},imp=nav.implants||{},bp=nav.skipped?.blueprints||{originals:0,copies:0},excluded=Object.entries(nav.skipped?.excluded||{});
 const missing=nav.characters.map(c=>[c.name,COVERAGE.filter(([k])=>!c.coverage?.[k]).map(([,label])=>label)]).filter(([,labels])=>labels.length);
 const warnings=[
  s.price_failures?`${count(s.price_failures)} item type${s.price_failures===1?'':'s'} could not be priced from ESI this time; those items are not counted and today’s history point was not saved.`:'',
  (s.missing_snapshots||[]).length?`No saved assets or wallet yet for ${esc(s.missing_snapshots.join(', '))}. Sync those pilots; today’s history point was not saved.`:''
 ].filter(Boolean);
 const hero=`<section class="panel nav-hero">
  <small class="nav-eyebrow">Net asset value</small>
  <div class="nav-big" title="${esc(isk(nav.total))}">${esc(iskShort(nav.total))} ISK</div>
  ${deltas(nav.total,d.history)}
  ${breakdownBar(nav.parts)}
  ${historyChart(d.history)}
  <div class="nav-actions"><button data-action="nav-refresh" ${d.refreshing?'disabled':''}>${d.refreshing?'Refreshing…':'Refresh now'}</button><small>Valued ${esc(when(d.generated_at))} · refreshes after each pilot sync and at most every 15 minutes while open</small></div>
 </section>`;
 const counted=`<details class="panel compact nav-fold"><summary>How NAV is counted <small>${esc(iskShort(nav.illiquid_excess))} too thin to sell fast · ${esc(iskShort(nav.sell_price_upside))} upside at Jita sell · ${count(imp.count)} implants</small></summary>
  <p class="nav-note">Everything is valued at the best Jita 4-4 buy order, never above the best Jita sell order, with no hauling charge. Blueprints, PLEX, skill injectors and extractors are left out. A large stack counts only as much as 10% of the last 30 days of The Forge volume could absorb. Implants plugged into clones cannot be sold, so they show beside the total.</p>
  <div class="wallet-overview nav-stats">
   <div class="card"><small>Too thin to sell fast</small><strong>${esc(iskShort(nav.illiquid_excess))}</strong><small>not counted</small></div>
   <div class="card"><small>Upside at Jita sell</small><strong>${esc(iskShort(nav.sell_price_upside))}</strong><small>not counted</small></div>
   <div class="card"><small>Implants in clones</small><strong>${esc(iskShort(imp.total))}</strong><small>${count(imp.count)} implants${imp.unpriced?' · '+count(imp.unpriced)+' unpriced':''} · not counted</small></div>
   <div class="card"><small>Blueprints left out</small><strong>${count(bp.originals+bp.copies)}</strong><small>BPO ${count(bp.originals)} · BPC ${count(bp.copies)}</small></div>
  </div>
  ${excluded.length?`<p class="nav-note">Excluded: ${excluded.map(([name,qty])=>`${esc(name)} × ${count(qty)}`).join(', ')}</p>`:''}
  <p class="nav-note">Prices: ${count(s.prices)} types · 30-day volume checked for ${count(s.volumes_checked)} high-value types. Goods inside your outstanding courier contracts are not counted; the collateral you hold on couriers you are hauling is.</p>
 </details>`;
 const chars=`<details class="panel compact nav-fold" open><summary>By character <small>${count(nav.characters.length)} pilots</small></summary>
  ${table(['Character','Total','Wallet','Items','Ships and fits','On sale','Escrow','Contracts','In production','Implants (not counted)'],
   nav.characters.map(c=>`<tr><td><span class="pilot-face"><img class="pilot-avatar" src="https://images.evetech.net/characters/${Number(c.id)}/portrait?size=64" alt="" loading="lazy"><strong>${esc(c.name)}</strong></span></td><td class="numeric"><strong>${esc(iskShort(c.total))}</strong></td>${['wallets','assets','ships_fitted','sell_orders','buy_escrow','contracts','in_production','implants'].map(k=>`<td class="numeric">${esc(iskShort(c[k]))}</td>`).join('')}</tr>`),[1,2,3,4,5,6,7,8,9])}
  ${missing.length?`<p class="nav-note">Not synced yet: ${missing.map(([n,labels])=>esc(n)+' ('+esc(labels.join(', '))+')').join('; ')}. Hidden pages may also stop a snapshot from syncing.</p>`:''}
 </details>`;
 const top=nav.top_items[0];
 const value=`<details class="panel compact nav-fold" open><summary>Where the value is <small>${top?'biggest: '+esc(top.name)+' '+esc(iskShort(top.value))+' · ':''}${count(nav.top_items.length)} holdings</small></summary>
  ${table(['Item','Quantity','Jita buy','Value','Share','Too thin'],nav.top_items.map(r=>`<tr><td><img class="nav-type-icon" src="https://images.evetech.net/types/${Number(r.type_id)}/icon?size=32" alt="" loading="lazy"> ${esc(r.name)}</td><td class="numeric">${count(r.qty)}</td><td class="numeric">${esc(iskShort(r.unit))}</td><td class="numeric"><strong>${esc(iskShort(r.value))}</strong></td><td class="numeric">${pct(r.share)}</td><td class="numeric">${r.excess>0?esc(iskShort(r.excess)):''}</td></tr>`),[1,2,3,4,5])}
  <details class="nav-subfold"><summary>Places <small>${count(nav.places.length)}</small></summary>${table(['Place','Value'],nav.places.map(p=>`<tr><td>${esc(p.name)}</td><td class="numeric">${esc(iskShort(p.value))}</td></tr>`),[1])}</details>
  <details class="nav-subfold"><summary>Unpriced items <small>${count(nav.unpriced.length)} · no Jita buy order</small></summary>${nav.unpriced.length?table(['Item','Quantity'],nav.unpriced.map(u=>`<tr><td>${esc(u.name)}</td><td class="numeric">${count(u.qty)}</td></tr>`),[1]):'<p class="nav-note">Every holding has a Jita buy order.</p>'}</details>
 </details>`;
 return `<div class="nav-page">${warnings.map(w=>`<p class="ratting-warning">${w}</p>`).join('')}${hero}${counted}${chars}${value}</div>`;
}
