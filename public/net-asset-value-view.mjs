// Wealth page: Net Asset Value from /api/net-asset-value. Charts are CSP-safe SVG (no inline styles).
export const NAV_PARTS=[['wallets','Wallets'],['assets','Items'],['ships_fitted','Ships and fits'],['sell_orders','On sale'],['buy_escrow','Buy-order escrow'],['contracts','In contracts'],['in_production','In production']];
const COVERAGE=[['assets','Assets'],['wallet','Wallet'],['market','Market orders'],['contracts','Contracts'],['industry','Industry jobs'],['clones','Clones']];
// Same compact format as the Corporation Overview (corp-workspace.mjs).
export const compactIsk=value=>Number.isFinite(value)?value.toLocaleString('en-GB',{notation:'compact',maximumFractionDigits:2})+' ISK':'Unavailable';
const pct=v=>Number.isFinite(v)?(v*100).toFixed(1)+'%':'';
const plain=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function breakdownBar(parts,esc=plain){
 const rows=NAV_PARTS.map(([k,label])=>[k,label,Number(parts?.[k])||0]).filter(r=>r[2]>0),total=rows.reduce((n,r)=>n+r[2],0);
 if(!total)return '';
 let x=0;
 const rects=rows.map(([k,label,v])=>{const w=v/total*1000,r=`<rect class="wealth-part-${k}" x="${x.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="14"><title>${esc(label)} ${esc(compactIsk(v))}</title></rect>`;x+=w;return r;}).join('');
 return `<svg class="wealth-bar" viewBox="0 0 1000 14" preserveAspectRatio="none" role="img" aria-label="Net asset value by component">${rects}</svg>
 <ul class="wealth-legend">${rows.map(([k,label,v])=>`<li><i class="wealth-swatch wealth-part-${k}" aria-hidden="true"></i>${esc(label)} <b>${esc(compactIsk(v))}</b> <small>${pct(v/total)}</small></li>`).join('')}</ul>`;
}

export function historyChart(history,esc=plain){
 if(!history||history.length<2)return '<p class="muted">The first daily snapshot is saved today. The line appears from the second day.</p>';
 const W=600,H=130,pad=40,ys=history.map(h=>h.total),lo=Math.min(...ys),hi=Math.max(...ys),span=hi-lo||1;
 const pts=history.map((h,i)=>[pad+i*(W-pad-6)/(history.length-1),8+(H-26)*(1-(h.total-lo)/span)]);
 const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
 return `<svg class="wealth-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Net asset value over ${history.length} days, from ${esc(compactIsk(ys[0]))} to ${esc(compactIsk(ys.at(-1)))}">
 <path class="wealth-chart-area" d="${d} L${pts.at(-1)[0].toFixed(1)} ${H-18} L${pts[0][0].toFixed(1)} ${H-18} Z"></path><path class="wealth-chart-line" d="${d}"></path>
 <text x="2" y="14">${esc(compactIsk(hi))}</text><text x="2" y="${H-20}">${esc(compactIsk(lo))}</text>
 <text x="${pad}" y="${H-3}">${esc(history[0].date)}</text><text x="${W-70}" y="${H-3}">${esc(history.at(-1).date)}</text></svg>`;
}

function deltas(total,history,esc,now=Date.now()){
 const today=new Date(now).toISOString().slice(0,10),past=(history||[]).filter(h=>h.date<today);
 if(!past.length)return '<p class="muted">Changes show from tomorrow.</p>';
 const prev=past.at(-1),week=past.find(h=>h.date>=new Date(now-7*86400000).toISOString().slice(0,10)),signed=v=>(v>=0?'+':'')+compactIsk(v),diff=total-prev.total;
 return `<p class="muted"><span class="wealth-delta ${diff>=0?'up':'down'}">${esc(signed(diff))}</span> since ${esc(prev.date)}${week&&week!==prev?` · ${esc(signed(total-week.total))} since ${esc(week.date)}`:''}</p>`;
}

// Pure page body, given the app's shared helpers (app.js esc/table/num/date/empty).
export function netAssetValueView(d,{esc=plain,table,num,date,empty}){
 if(!d?.nav)return d?.refreshing?empty('Valuing your pilots’ assets','The first run prices every item at Jita and can take a minute or two. This page updates by itself.')
  :`${empty('No valuation yet','Sync your pilots, then value them.')}<div class="actions"><button data-wealth-refresh>Value now</button></div>`;
 const nav=d.nav,s=d.status||{},imp=nav.implants||{},bp=nav.skipped?.blueprints||{originals:0,copies:0},excluded=Object.entries(nav.skipped?.excluded||{});
 const face=c=>`<span class="pilot-face"><img class="pilot-avatar" src="https://images.evetech.net/characters/${Number(c.id)}/portrait?size=64" alt="" loading="lazy"><strong>${esc(c.name)}</strong></span>`;
 const missing=nav.characters.map(c=>[c.name,COVERAGE.filter(([k])=>!c.coverage?.[k]).map(([,label])=>label)]).filter(([,labels])=>labels.length);
 const failed=nav.characters.map(c=>[c.name,COVERAGE.filter(([k])=>c.errors?.[k]).map(([,label])=>label)]).filter(([,labels])=>labels.length);
 const notices=[
  s.price_failures?`${num(s.price_failures)} item type${s.price_failures===1?'':'s'} could not be priced at Jita this time; those items are not counted and today’s history point was not saved.`:'',
  (s.missing_snapshots||[]).length?`No saved assets or wallet yet for ${s.missing_snapshots.join(', ')}. Sync those pilots; today’s history point was not saved.`:'',
  failed.length?`Latest sync failed · ${failed.map(([n,l])=>n+' ('+l.join(', ')+')').join('; ')}. Previous data retained where available.`:''
 ].filter(Boolean);
 const stat=(title,value,note)=>`<div class="card"><small>${esc(title)}</small><strong>${esc(value)}</strong><small>${esc(note)}</small></div>`;
 return `<div class="wealth-page">
 <div class="compact-data-status"><small>Valued ${date(d.generated_at)} · ${num(s.prices)} Jita prices${d.refreshing?' · refreshing…':''}</small>${notices.map(n=>`<p class="notice error">${esc(n)}</p>`).join('')}</div>
 <section class="panel compact wealth-hero">
  <small class="muted">Net asset value</small>
  <div class="wealth-big" title="${esc(num(nav.total))} ISK">${esc(compactIsk(nav.total))}</div>
  ${deltas(nav.total,d.history,esc)}
  ${breakdownBar(nav.parts,esc)}
  ${historyChart(d.history,esc)}
  <div class="actions"><button data-wealth-refresh ${d.refreshing?'disabled':''}>${d.refreshing?'Refreshing…':'Refresh now'}</button><small>Recalculates after each pilot sync, and at most every 15 minutes while this page is open.</small></div>
 </section>
 <details class="panel compact"><summary>How NAV is counted · ${esc(compactIsk(nav.illiquid_excess))} too thin to sell fast · ${esc(compactIsk(nav.sell_price_upside))} upside at Jita sell · ${num(imp.count)} implants</summary>
  <p class="muted">Everything is valued at the best Jita 4-4 buy order, never above the best Jita sell order, with no hauling charge. Blueprints, PLEX, skill injectors and extractors are left out. A high-value stack counts only as much as 10% of the last 30 days of The Forge volume could absorb. Implants plugged into clones cannot be sold, so they show beside the total.</p>
  <div class="wallet-overview wealth-stats">${stat('Too thin to sell fast',compactIsk(nav.illiquid_excess),'Not counted')}${stat('Upside at Jita sell',compactIsk(nav.sell_price_upside),'Not counted')}${stat('Implants in clones',compactIsk(imp.total),num(imp.count)+' implants'+(imp.unpriced?' · '+num(imp.unpriced)+' unpriced':'')+' · not counted')}${stat('Blueprints left out',num(bp.originals+bp.copies),'BPO '+num(bp.originals)+' · BPC '+num(bp.copies))}</div>
  ${excluded.length?`<p class="muted">Excluded: ${excluded.map(([name,qty])=>`${esc(name)} × ${num(qty)}`).join(', ')}</p>`:''}
  <p class="muted">30-day volume checked for ${num(s.volumes_checked)} high-value types. Goods inside your outstanding courier contracts are not counted; collateral on couriers you are hauling is.</p>
 </details>
 <details class="panel compact" open><summary>By character · ${num(nav.characters.length)} pilots</summary>
  ${table(['Character','Total','Wallet','Items','Ships and fits','On sale','Escrow','Contracts','In production','Implants · not counted'],
   nav.characters.map(c=>`<tr><td>${face(c)}</td><td><strong>${esc(compactIsk(c.total))}</strong></td>${['wallets','assets','ships_fitted','sell_orders','buy_escrow','contracts','in_production','implants'].map(k=>`<td>${esc(compactIsk(c[k]))}</td>`).join('')}</tr>`))}
  ${missing.length?`<p class="muted">Not synced yet · ${missing.map(([n,l])=>esc(n)+' ('+esc(l.join(', '))+')').join('; ')}. Hiding the Market or Industry page pauses those syncs.</p>`:''}
 </details>
 <details class="panel compact" open><summary>Where the value is · ${nav.top_items[0]?'biggest '+esc(nav.top_items[0].name)+' '+esc(compactIsk(nav.top_items[0].value))+' · ':''}${num(nav.top_items.length)} holdings</summary>
  ${table(['Item','Quantity','Jita buy','Value','Share','Too thin'],nav.top_items.map(r=>`<tr><td><img class="wealth-type-icon" src="https://images.evetech.net/types/${Number(r.type_id)}/icon?size=32" alt="" loading="lazy"> ${esc(r.name)}</td><td>${num(r.qty)}</td><td>${esc(compactIsk(r.unit))}</td><td><strong>${esc(compactIsk(r.value))}</strong></td><td>${pct(r.share)}</td><td>${r.excess>0?esc(compactIsk(r.excess)):''}</td></tr>`))}
  <details><summary>Places · ${num(nav.places.length)}</summary>${table(['Place','Value'],nav.places.map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(compactIsk(p.value))}</td></tr>`))}</details>
  <details><summary>Unpriced items · ${num(nav.unpriced.length)} · no Jita buy order</summary>${nav.unpriced.length?table(['Item','Quantity'],nav.unpriced.map(u=>`<tr><td>${esc(u.name)}</td><td>${num(u.qty)}</td></tr>`)):'<p class="muted">Every holding has a Jita buy order.</p>'}</details>
 </details>
 </div>`;
}

// Overview summary card (same markup as the other Overview stat cards); links to the Wealth page.
export function overviewNavCard(d,{esc=plain}={}){
 const nav=d?.nav,past=(d?.history||[]).filter(h=>h.date<new Date().toISOString().slice(0,10)).at(-1);
 const value=nav?compactIsk(nav.total):d?.refreshing?'Valuing…':'Unavailable';
 const note=!nav?(d?.refreshing?'Pricing items at Jita':'Open Wealth to value your pilots'):past?((nav.total-past.total>=0?'+':'')+compactIsk(nav.total-past.total)+' since '+past.date):'At Jita buy prices';
 return `<div class="card overview-wealth"><div class="label">Net Asset Value</div><div class="stat">${esc(value)}</div><small>${esc(note)}${d?.status?.degraded?' · partial':''}</small><button data-nav="wealth">Open Wealth</button></div>`;
}

// Page module, wired like the other app.js page UIs: render(page) returns HTML or null.
export function netAssetValueUI({api,esc,intro,table,num,date,empty,context,refresh,toast}){
 let timer=null;
 async function render(page){
  if(page!=='wealth')return null;
  const d=await api('/net-asset-value');
  clearTimeout(timer);
  if(d.refreshing)timer=setTimeout(()=>{if(context().page==='wealth')refresh();},4000);
  return intro('Wealth','Net asset value of everything your linked pilots own, valued at Jita buy prices.')+netAssetValueView(d,{esc,table,num,date,empty});
 }
 document.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-wealth-refresh]');if(!b)return;
  b.disabled=true;
  try{await api('/net-asset-value?refresh=1');await refresh();}catch(error){toast(error.message);b.disabled=false;}
 });
 return {render};
}
