'use strict';
/* ট্রান্সপোর্ট বিল — অফলাইন অ্যাপ। ডাটা থাকে ফোনে (IndexedDB), নেট এলে মালিকের Google-এ সিঙ্ক হয়। */
const APP_VERSION = '1.0.0';
const $ = s => document.querySelector(s);
const BN = '০১২৩৪৫৬৭৮৯';
const bn = s => String(s).replace(/\d/g, d => BN[d]);
const toEn = s => String(s ?? '').replace(/[০-৯]/g, d => BN.indexOf(d));
const num = s => { const v = parseFloat(toEn(s).replace(/[,\s₹]/g, '')); return isFinite(v) ? Math.round(v * 100) / 100 : 0; };
function inr(n) {
  n = Math.round(n || 0); const neg = n < 0; let s = String(Math.abs(n));
  if (s.length > 3) { const h = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ','); s = h + ',' + s.slice(-3); }
  return (neg ? '-' : '') + s;
}
const rs = n => '₹' + inr(n);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const isoOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => isoOf(new Date());
const fmtD = iso => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return bn(d + '/' + m + '/' + y); };
const fmtDs = iso => { if (!iso) return ''; const [, m, d] = iso.split('-'); return bn(d + '/' + m); };
const fmtT = ms => { const d = new Date(ms); let h = d.getHours(); const part = h < 12 ? 'সকাল' : h < 16 ? 'দুপুর' : h < 19 ? 'বিকেল' : 'রাত'; h = h % 12 || 12; return fmtD(isoOf(d)) + ' · ' + part + ' ' + bn(h + ':' + pad(d.getMinutes())); };
const MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const monthName = ym => { const [y, m] = ym.split('-'); return MONTHS[+m - 1] + ' ' + bn(y); };
const vkey = v => toEn(v).toUpperCase().replace(/[^A-Z0-9]/g, '');
const vfmt = v => toEn(v).toUpperCase().replace(/\s+/g, ' ').trim();
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

/* ---------- টাকা কথায় ---------- */
const W1 = 'এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো বারো তেরো চোদ্দ পনেরো ষোলো সতেরো আঠারো উনিশ কুড়ি একুশ বাইশ তেইশ চব্বিশ পঁচিশ ছাব্বিশ সাতাশ আঠাশ ঊনত্রিশ ত্রিশ একত্রিশ বত্রিশ তেত্রিশ চৌত্রিশ পঁয়ত্রিশ ছত্রিশ সাঁইত্রিশ আটত্রিশ ঊনচল্লিশ চল্লিশ একচল্লিশ বিয়াল্লিশ তেতাল্লিশ চুয়াল্লিশ পঁয়তাল্লিশ ছেচল্লিশ সাতচল্লিশ আটচল্লিশ ঊনপঞ্চাশ পঞ্চাশ একান্ন বাহান্ন তিপ্পান্ন চুয়ান্ন পঞ্চান্ন ছাপ্পান্ন সাতান্ন আটান্ন ঊনষাট ষাট একষট্টি বাষট্টি তেষট্টি চৌষট্টি পঁয়ষট্টি ছেষট্টি সাতষট্টি আটষট্টি ঊনসত্তর সত্তর একাত্তর বাহাত্তর তিয়াত্তর চুয়াত্তর পঁচাত্তর ছিয়াত্তর সাতাত্তর আটাত্তর ঊনআশি আশি একাশি বিরাশি তিরাশি চুরাশি পঁচাশি ছিয়াশি সাতাশি আটাশি ঊননব্বই নব্বই একানব্বই বিরানব্বই তিরানব্বই চুরানব্বই পঁচানব্বই ছিয়ানব্বই সাতানব্বই আটানব্বই নিরানব্বই'.split(' ');
const HUN = ['', 'একশো', 'দুশো', 'তিনশো', 'চারশো', 'পাঁচশো', 'ছশো', 'সাতশো', 'আটশো', 'নশো'];
function words(n) {
  n = Math.round(Math.abs(n)); if (!n) return 'শূন্য';
  const parts = []; const cr = Math.floor(n / 1e7); n %= 1e7; const lk = Math.floor(n / 1e5); n %= 1e5; const th = Math.floor(n / 1e3); n %= 1e3; const h = Math.floor(n / 100); const r = n % 100;
  if (cr) parts.push(words(cr) + ' কোটি'); if (lk) parts.push(W1[lk - 1] + ' লক্ষ'); if (th) parts.push(W1[th - 1] + ' হাজার'); if (h) parts.push(HUN[h]); if (r) parts.push(W1[r - 1]);
  return parts.join(' ');
}

/* ---------- ডাটাবেস ---------- */
const STORES = ['trips', 'settlements', 'vehicles', 'shared'];
let db; const S = { trips: new Map(), settlements: new Map(), vehicles: new Map(), shared: new Map() };
let cfg = {};
function openDB() { return new Promise((res, rej) => { const r = indexedDB.open('transport-bill', 1); r.onupgradeneeded = () => { const d = r.result; STORES.forEach(n => d.createObjectStore(n, { keyPath: 'id' })); d.createObjectStore('kv'); }; r.onsuccess = () => { db = r.result; res(); }; r.onerror = () => rej(r.error); }); }
const pr = q => new Promise((res, rej) => { q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
const os = (s, m = 'readonly') => db.transaction(s, m).objectStore(s);
const dbAll = s => pr(os(s).getAll());
const dbPut = (s, v) => pr(os(s, 'readwrite').put(v));
const kvGet = k => pr(os('kv').get(k));
const kvSet = (k, v) => pr(os('kv', 'readwrite').put(v, k));
const saveCfg = () => kvSet('cfg', cfg);
async function loadAll() { for (const s of STORES) { S[s].clear(); (await dbAll(s)).forEach(r => S[s].set(r.id, r)); } }
async function save(store, rec) {
  rec.updatedAt = Date.now(); rec.dev = cfg.deviceId;
  await dbPut(store, rec); S[store].set(rec.id, rec);
  if (cfg.scriptUrl) { const ob = (await kvGet('outbox')) || []; const k = store + '|' + rec.id; if (!ob.includes(k)) { ob.push(k); await kvSet('outbox', ob); } scheduleSync(); }
}
const live = s => [...S[s].values()].filter(r => !r.deleted);
const isOwner = () => cfg.role === 'owner';
function heading() { const h = S.shared.get('heading') || {}; return { company: h.company || '[কোম্পানির নাম]', owner: h.owner || '[মালিকের নাম]', addr: h.addr || '[ঠিকানা · ফোন নম্বর]' }; }

/* ---------- হিসাব ---------- */
const net = t => num(t.freight) - num(t.advance) - num(t.penalty);
const byDate = (a, b) => (a.date || '').localeCompare(b.date || '') || (a.createdAt || 0) - (b.createdAt || 0);
function settledIds() { const s = new Set(); live('settlements').forEach(x => (x.tripIds || []).forEach(id => s.add(id))); return s; }
function tripsOf(vk) { return live('trips').filter(t => t.vk === vk).sort(byDate); }
function settlementsOf(vk) { return live('settlements').filter(s => s.vk === vk).sort(byDate); }
function carryOf(vk) { const ss = settlementsOf(vk); return ss.length ? num(ss[ss.length - 1].carry) : 0; }
function nextNo(store) { let m = 0; live(store).forEach(r => { if (r.no > m) m = r.no; }); return m + 1; }
function statusOf(amount) { return amount > 0.5 ? { cls: 'r', text: 'দিতে বাকি', blink: true } : amount < -0.5 ? { cls: 'r', text: 'বেশি দেওয়া', blink: true } : { cls: 'g', text: 'সব মিটে গেছে', blink: false }; }
function vehicleLabel(vk) { const v = S.vehicles.get(vk); return v ? v.number : vk; }

/* ---------- ছোট সাহায্যকারী ---------- */
function toast(msg, ms = 2600) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
function setTitle(t) { $('#title').textContent = t; document.title = t + ' · ট্রান্সপোর্ট বিল'; }
function fillLists() {
  $('#dlVeh').innerHTML = live('vehicles').map(v => `<option value="${esc(v.number)}">`).join('');
  const places = new Set(); live('trips').forEach(t => { if (t.from) places.add(t.from); if (t.to) places.add(t.to); });
  $('#dlPlace').innerHTML = [...places].map(p => `<option value="${esc(p)}">`).join('');
}
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
const blobToB64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1]); f.readAsDataURL(b); });

/* ---------- PDF ---------- */
let pdfChain = Promise.resolve();
function makePdf(pages) {
  const job = pdfChain.then(async () => {
    await document.fonts.load('700 20px "Hind Siliguri"', 'বিল'); await document.fonts.load('400 14px "Hind Siliguri"', 'বিল ₹'); await document.fonts.ready;
    const stage = $('#pdfstage'); stage.innerHTML = pages.join('');
    const { jsPDF } = window.jspdf; const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const els = [...stage.children];
    for (let i = 0; i < els.length; i++) {
      const c = await html2canvas(els[i], { scale: 2, backgroundColor: '#ffffff', logging: false });
      if (i) doc.addPage(); doc.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 595.28, 841.89);
    }
    stage.innerHTML = ''; return doc.output('blob');
  });
  pdfChain = job.catch(() => {}); return job;
}
function headHTML() { const h = heading(); return `<div class="ph"><div class="pc">${esc(h.company)}</div><div class="po">মালিক: ${esc(h.owner)}</div><div class="pa">${esc(h.addr)}</div></div>`; }
const SIG = `<div class="sig"><div>গাড়ির মালিকের সই</div><div>কোম্পানির পক্ষে সই</div></div>`;
function tripPdfPages(t) {
  const n = net(t);
  return [`<div class="pg">${headHTML()}
<div style="display:flex;justify-content:space-between;font-size:14px"><div><b>বিল নং:</b> ${bn(t.no)}</div><div><b>তারিখ:</b> ${fmtD(t.date)}</div></div>
<table><tbody>
<tr><td style="width:45%;color:#4a5260">গাড়ির নম্বর</td><td style="font-weight:600">${esc(t.vehicle)}</td></tr>
${t.vOwner ? `<tr><td style="color:#4a5260">গাড়ির মালিক</td><td>${esc(t.vOwner)}</td></tr>` : ''}
<tr><td style="color:#4a5260">কোথা থেকে → কোথায়</td><td>${esc(t.from)} → ${esc(t.to)}</td></tr>
<tr><td style="color:#4a5260">শর্টেজ (মাল বই অনুযায়ী)</td><td>${t.shortage ? esc(t.shortage) : '—'}</td></tr>
</tbody></table>
<table><tbody>
<tr><td style="width:60%">ভাড়া</td><td class="r">${rs(t.freight)}</td></tr>
<tr><td>অ্যাডভান্স (বাদ)</td><td class="r">− ${rs(t.advance)}</td></tr>
<tr><td>শর্টেজের পেনাল্টি (বাদ)</td><td class="r">− ${rs(t.penalty)}</td></tr>
<tr style="background:#eef2f7"><td style="font-weight:700;font-size:16px;border-bottom:none">বাকি পাওনা</td><td class="r" style="font-weight:700;font-size:16px;border-bottom:none">${rs(n)}</td></tr>
</tbody></table>
<div style="font-size:13px;color:#4a5260">কথায়: ${n < 0 ? 'ঋণাত্মক ' : ''}${words(n)} টাকা মাত্র</div>
${SIG}</div>`];
}
function settlePdfPages(s) {
  const trips = (s.tripIds || []).map(id => S.trips.get(id)).filter(Boolean).sort(byDate);
  const rows = trips.map((t, i) => `<tr><td>${bn(i + 1)}</td><td>${fmtDs(t.date)}</td><td>${esc(t.from)}→${esc(t.to)}</td><td class="r">${inr(t.freight)}</td><td class="r">${inr(t.advance)}</td><td>${t.shortage ? esc(t.shortage) : '—'}</td><td class="r">${num(t.penalty) ? inr(t.penalty) : '—'}</td><td class="r">${inr(net(t))}</td></tr>`);
  const sumF = trips.reduce((a, t) => a + num(t.freight), 0), sumA = trips.reduce((a, t) => a + num(t.advance), 0), sumP = trips.reduce((a, t) => a + num(t.penalty), 0);
  const totRow = `<tr style="background:#eef2f7"><td colspan="3" style="font-weight:700">মোট</td><td class="r" style="font-weight:700">${inr(sumF)}</td><td class="r" style="font-weight:700">${inr(sumA)}</td><td></td><td class="r" style="font-weight:700">${inr(sumP)}</td><td class="r" style="font-weight:700">${inr(s.tripsTotal)}</td></tr>`;
  const thead = `<thead><tr><th>ক্রম</th><th>তারিখ</th><th>যাত্রা</th><th class="r">ভাড়া</th><th class="r">অ্যাডভান্স</th><th>শর্টেজ</th><th class="r">শর্টেজের পেনাল্টি</th><th class="r">পাওনা</th></tr></thead>`;
  const st = statusOf(s.carry);
  const prev = num(s.prevDue);
  const summary = `<div style="display:flex;flex-direction:column;gap:6px;font-size:14px;margin-left:auto;width:290px">
${trips.length ? `<div style="display:flex;justify-content:space-between"><span>এবারের পাওনা</span><span>${rs(s.tripsTotal)}</span></div>` : ''}
${prev ? `<div style="display:flex;justify-content:space-between"><span>${prev > 0 ? 'আগের বাকি' : 'আগে বেশি দেওয়া (বাদ)'}</span><span>${prev > 0 ? '' : '− '}${rs(Math.abs(prev))}</span></div>` : ''}
<div style="display:flex;justify-content:space-between;font-weight:700"><span>মোট পাওনা</span><span>${rs(s.total)}</span></div>
<div style="display:flex;justify-content:space-between"><span>দেওয়া হলো (${fmtD(s.date)})</span><span>${rs(s.paid)}</span></div>
<div class="box${st.cls === 'g' ? ' ok' : ''}"><span>${st.text}</span><span>${st.cls === 'g' ? '✓' : rs(Math.abs(s.carry))}</span></div></div>`;
  const veh = `<div style="display:flex;justify-content:space-between;font-size:13px"><div><b>গাড়ি:</b> ${esc(s.vehicle)}${s.vOwner ? ' (' + esc(s.vOwner) + ')' : ''}</div><div><b>বিল নং:</b> ${bn(s.no)} · <b>তারিখ:</b> ${fmtD(s.date)}</div></div>`;
  const period = `<div style="font-size:13px;background:#f5f3ee;padding:6px 10px;border-radius:6px">${s.from ? `<b>সময়:</b> ${fmtD(s.from)} থেকে ${fmtD(s.to)} · ` : ''}মোট ${bn(trips.length)}টা ভাড়া</div>`;
  // পাতা ভাগ: প্রথম পাতায় ১৬টা, পরের পাতায় ২৪টা লাইন; শেষে হিসাবের জন্য জায়গা লাগে
  const pages = []; let i = 0, first = true;
  const all = rows.concat([totRow]);
  if (!trips.length) { pages.push(`<div class="pg">${headHTML()}${veh}${period}${summary}${SIG}</div>`); return pages; }
  while (i < all.length) {
    const cap = first ? 16 : 24; const chunk = all.slice(i, i + cap); i += cap;
    const last = i >= all.length; const roomForSum = chunk.length <= cap - 7;
    pages.push(`<div class="pg">${first ? headHTML() + veh + period : `<div style="font-size:13px;color:#5d6470">${esc(s.vehicle)} · বিল নং ${bn(s.no)} · পরের পাতা</div>`}<table class="t">${thead}<tbody>${chunk.join('')}</tbody></table>${last && roomForSum ? summary + SIG : ''}</div>`);
    if (last && !roomForSum) pages.push(`<div class="pg"><div style="font-size:13px;color:#5d6470">${esc(s.vehicle)} · বিল নং ${bn(s.no)}</div>${summary}${SIG}</div>`);
    first = false;
  }
  return pages;
}
const tripFile = t => `Bill-${t.no}_${t.vk}_${t.date}.pdf`;
const settleFile = s => `${s.vk}_${s.from || s.date}_to_${s.to || s.date}.pdf`;
async function shareFile(blob, name, phone) {
  const f = new File([blob], name, { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [f] }) && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) {
    try { await navigator.share({ files: [f], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  download(blob, name);
  const n = toEn(phone || '').replace(/\D/g, '');
  if (n) { window.open('https://wa.me/' + (n.length === 10 ? '91' + n : n), '_blank'); toast('PDF নামানো হয়েছে — WhatsApp-এ ফাইলটা টেনে দিন'); }
  else toast('PDF নামানো হয়েছে');
}

/* ---------- মেইল (মালিকের Gmail) ---------- */
async function queueMail(kind, id, note) {
  if (!cfg.scriptUrl) return;
  let q = (await kvGet('mailq')) || []; q = q.filter(j => !(j.kind === kind && j.id === id));
  q.push({ key: uid(), kind, id, note }); await kvSet('mailq', q); scheduleSync();
}
async function processMail() {
  let q = (await kvGet('mailq')) || [];
  for (const job of q) {
    let ok = true;
    try {
      const rec = S[job.kind === 'trip' ? 'trips' : 'settlements'].get(job.id);
      if (rec && !rec.deleted) {
        const blob = await makePdf(job.kind === 'trip' ? tripPdfPages(rec) : settlePdfPages(rec));
        const subject = job.kind === 'trip' ? `বিল ${bn(rec.no)} · ${rec.vehicle} · ${job.note}` : `একসঙ্গে বিল ${bn(rec.no)} · ${rec.vehicle} · ${job.note}`;
        const body = job.kind === 'trip'
          ? `গাড়ি: ${rec.vehicle}\nতারিখ: ${fmtD(rec.date)}\n${rec.from} → ${rec.to}\nভাড়া ${rs(rec.freight)} · অ্যাডভান্স ${rs(rec.advance)} · পেনাল্টি ${rs(rec.penalty)}\nবাকি পাওনা ${rs(net(rec))}\n\n${job.note}`
          : `গাড়ি: ${rec.vehicle}\n${rec.from ? fmtD(rec.from) + ' থেকে ' + fmtD(rec.to) : ''}\nমোট পাওনা ${rs(rec.total)} · দেওয়া ${rs(rec.paid)} · ${statusOf(rec.carry).text} ${rs(Math.abs(rec.carry))}\n\n${job.note}`;
        const j = await api('mail', { subject, body, filename: job.kind === 'trip' ? tripFile(rec) : settleFile(rec), pdf: await blobToB64(blob) });
        ok = !!j.ok;
      }
    } catch (e) { ok = false; }
    if (!ok) break;
    q = ((await kvGet('mailq')) || []).filter(x => x.key !== job.key); await kvSet('mailq', q);
  }
}

/* ---------- সিঙ্ক ---------- */
let syncing = false, syncTimer = null, syncErr = '', lastSync = 0, needRender = false, pendingNames = [];
function scheduleSync(ms = 1500) { clearTimeout(syncTimer); syncTimer = setTimeout(syncNow, ms); }
async function api(action, data = {}) {
  const r = await fetch(cfg.scriptUrl, { method: 'POST', body: JSON.stringify({ action, deviceId: cfg.deviceId, token: cfg.token || '', name: cfg.name, ...data }) });
  const j = await r.json();
  if (!j.ok && (j.status === 'removed' || j.status === 'rejected') && cfg.token) await kicked(j.status);
  return j;
}
async function kicked(status) {
  for (const s of STORES) await pr(os(s, 'readwrite').clear());
  await kvSet('outbox', []); await kvSet('mailq', []);
  cfg.token = ''; cfg.role = status; cfg.seq = 0; await saveCfg(); await loadAll(); route();
}
async function syncNow() {
  if (syncing || !cfg.scriptUrl || !cfg.token || !navigator.onLine) { updSync(); return; }
  syncing = true; updSync();
  try {
    let ob = (await kvGet('outbox')) || [];
    while (ob.length) {
      const batch = ob.slice(0, 80);
      const records = batch.map(k => { const [s, id] = k.split('|'); return { store: s, rec: S[s] && S[s].get(id) }; }).filter(x => x.rec);
      const j = await api('push', { records }); if (!j.ok) throw new Error(j.error || 'push');
      ob = ((await kvGet('outbox')) || []).filter(k => !batch.includes(k)); await kvSet('outbox', ob);
    }
    let more = true;
    while (more) {
      const j = await api('pull', { since: cfg.seq || 0 }); if (!j.ok) throw new Error(j.error || 'pull');
      for (const { store, rec } of j.records) {
        if (!S[store] || !rec || !rec.id) continue;
        const cur = S[store].get(rec.id);
        if (!cur || rec.updatedAt > cur.updatedAt || (rec.updatedAt === cur.updatedAt && String(rec.dev) > String(cur.dev))) { await dbPut(store, rec); S[store].set(rec.id, rec); needRender = true; }
      }
      cfg.seq = j.lastSeq; await saveCfg(); more = !!j.more;
    }
    await fixDuplicates();
    if (isOwner()) { try { const d = await api('devices'); if (d.ok) { const pn = d.devices.filter(x => x.status === 'pending').map(x => x.name); if (pn.join() !== pendingNames.join()) { pendingNames = pn; needRender = true; } } } catch (e) {} }
    await processMail();
    lastSync = Date.now(); syncErr = '';
  } catch (e) { syncErr = String(e.message || e); }
  finally { syncing = false; updSync(); if (needRender) { needRender = false; refreshView(); } }
}
// অফলাইনে দুই ফোনে একই বিল নম্বর হলে, পরে লেখা বিলটার নম্বর নিজে থেকে বদলায়
async function fixDuplicates() {
  for (const store of ['trips', 'settlements']) {
    const seen = new Map();
    for (const r of live(store).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))) {
      if (seen.has(r.no) && r.createdDev === cfg.deviceId) {
        const old = r.no; r.no = nextNo(store);
        (r.history = r.history || []).push({ at: Date.now(), by: 'অ্যাপ', field: 'বিল নং', old: bn(old), new: bn(r.no) });
        await save(store, r);
      }
      seen.set(r.no, r.id);
    }
  }
}
async function updSync() {
  const el = $('#sync'); if (!el) return;
  if (!cfg.scriptUrl) { el.textContent = 'শুধু এই ফোনে'; return; }
  if (!cfg.token) { el.textContent = 'অনুমতির অপেক্ষায়'; return; }
  const ob = ((await kvGet('outbox')) || []).length, mq = ((await kvGet('mailq')) || []).length;
  if (!navigator.onLine) el.textContent = '● অফলাইন' + (ob ? ` · ${bn(ob)}টা পাঠানো বাকি` : '');
  else if (syncing) el.textContent = '● সিঙ্ক হচ্ছে…';
  else if (syncErr) el.textContent = '● সিঙ্কে সমস্যা';
  else el.textContent = '● সিঙ্ক হয়েছে' + (mq ? ` · মেইল বাকি ${bn(mq)}` : '');
}

/* ---------- স্ক্রিন ---------- */
const view = () => $('#view');
let curRoute = '';
function refreshView() { if (/^(home|ledger|trip|bill)/.test(curRoute) || curRoute === '') route(); else if (/^settings/.test(curRoute)) loadDevices(); }
function nav(n) { document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.n === n)); }
function route() {
  const h = location.hash.slice(1) || 'home'; curRoute = h;
  const [path, qs] = h.split('?'); const [p0, p1] = path.split('/'); const q = new URLSearchParams(qs || '');
  $('#coName').textContent = heading().company; fillLists(); updSync();
  if (!cfg.name) return scrName();
  if (cfg.role === 'pending') return scrPending();
  if (cfg.role === 'removed' || cfg.role === 'rejected') return scrRemoved();
  $('#nav').style.display = '';
  window.scrollTo(0, 0);
  switch (p0) {
    case 'new': nav('home'); return scrForm(null, q);
    case 'edit': nav('home'); return scrForm(S.trips.get(p1));
    case 'trip': nav('home'); return scrTrip(S.trips.get(p1));
    case 'ledger': nav('ledger'); return scrLedger(q.get('v'));
    case 'settle': nav('settle'); return scrSettle(q.get('v'));
    case 'bill': nav('settle'); return scrBill(S.settlements.get(p1));
    case 'settings': nav('settings'); return scrSettings();
    default: nav('home'); return scrHome(q.get('s') || '');
  }
}

function scrName() {
  setTitle('শুরু করুন'); $('#nav').style.display = 'none';
  view().innerHTML = `<div class="center"><div style="font-size:20px;font-weight:700">আপনার নাম লিখুন</div>
<div class="mut">বিল লিখলে বা বদলালে এই নামটাই অ্যাপের রেকর্ডে থাকবে (PDF-এ নয়)।</div>
<label class="f" for="nm">নাম<input class="i" id="nm" autocomplete="name"></label>
<button class="btn p" id="go">এগিয়ে যান</button></div>`;
  $('#go').onclick = async () => {
    const n = $('#nm').value.trim(); if (!n) return toast('নাম লিখুন');
    cfg.name = n; await saveCfg();
    if (cfg.scriptUrl && !cfg.token) { await doJoin(); } else route();
  };
}
async function doJoin() {
  try { const j = await api('join'); cfg.role = j.status === 'approved' ? (j.role || 'manager') : 'pending'; if (j.token) cfg.token = j.token; await saveCfg(); }
  catch (e) { cfg.role = 'pending'; await saveCfg(); toast('নেট নেই — নেট এলে আবার চেষ্টা করবে'); }
  route(); if (cfg.token) syncNow();
}
let pendTimer;
function scrPending() {
  setTitle('অনুমতির অপেক্ষায়'); $('#nav').style.display = 'none';
  view().innerHTML = `<div class="center card warn"><div style="font-size:19px;font-weight:700">মালিকের অনুমতির অপেক্ষায়</div>
<div>আপনি (<b>${esc(cfg.name)}</b>) যুক্ত হতে চেয়েছেন। মালিক তাঁর ফোনের সেটিং-এ "হ্যাঁ" চাপলেই অ্যাপ খুলে যাবে।</div>
<button class="btn p" id="chk">আবার দেখুন</button></div>`;
  const check = async () => {
    try { const j = await api('status'); if (j.status === 'approved' && j.token) { cfg.token = j.token; cfg.role = j.role || 'manager'; cfg.seq = 0; await saveCfg(); toast('অনুমতি পেয়েছেন'); route(); syncNow(); } else if (j.status === 'rejected' || j.status === 'removed') { cfg.role = j.status; await saveCfg(); route(); } else if (j.status === 'none') { await doJoin(); } }
    catch (e) { toast('নেট নেই'); }
  };
  $('#chk').onclick = check; clearInterval(pendTimer); pendTimer = setInterval(() => { if (cfg.role === 'pending') check(); else clearInterval(pendTimer); }, 20000);
}
function scrRemoved() {
  setTitle('অনুমতি নেই'); $('#nav').style.display = 'none';
  view().innerHTML = `<div class="center card"><div style="font-size:19px;font-weight:700">এই ফোনে অ্যাপ ব্যবহারের অনুমতি নেই</div><div>মালিক অনুমতি দেননি বা বাদ দিয়েছেন। দরকার হলে মালিকের সঙ্গে কথা বলুন।</div>
<button class="btn" id="again">আবার অনুমতি চান</button></div>`;
  $('#again').onclick = async () => { cfg.role = 'pending'; await saveCfg(); await doJoin(); };
}

function tripRow(t, settled) {
  return `<a class="item" href="#trip/${t.id}"><span style="display:flex;flex-direction:column"><span style="font-size:15px"><b>${esc(t.vehicle)}</b> · ${esc(t.from)}→${esc(t.to)}</span><span class="mut">বিল ${bn(t.no)} · ${fmtD(t.date)}${settled ? ' · <span style="color:var(--green);font-weight:600">মিটেছে</span>' : ''}</span></span><b style="white-space:nowrap">${rs(net(t))}</b></a>`;
}
function scrHome(s) {
  setTitle('ভাড়ার তালিকা');
  const st = settledIds(); const key = s.trim().toLowerCase(); const keyV = vkey(s);
  let ts = live('trips').sort((a, b) => byDate(b, a));
  if (key) ts = ts.filter(t => (keyV && t.vk.includes(keyV)) || (t.from || '').toLowerCase().includes(key) || (t.to || '').toLowerCase().includes(key) || (t.vOwner || '').toLowerCase().includes(key));
  const shown = ts.slice(0, 150);
  view().innerHTML = (isOwner() && pendingNames.length ? `<a class="card warn" href="#settings" style="text-decoration:none;color:inherit"><b>${pendingNames.map(esc).join(', ')} যুক্ত হতে চান</b><span class="mut">অনুমতি দিতে বা না দিতে এখানে চাপুন</span></a>` : '') + `<a class="btn o" href="#new">+ নতুন ভাড়া লিখুন</a>
<label class="f" for="q">খুঁজুন (গাড়ি নম্বর, জায়গা বা মালিকের নাম)<input class="i" id="q" value="${esc(s)}" list="dlVeh"></label>
${shown.length ? `<div class="list">${shown.map(t => tripRow(t, st.has(t.id))).join('')}</div>${ts.length > 150 ? `<div class="mut">আরও ${bn(ts.length - 150)}টা আছে — খুঁজে দেখুন</div>` : ''}` : `<div class="card"><div>${key ? 'কিছু পাওয়া যায়নি।' : 'এখনও কোনো ভাড়া লেখা হয়নি। উপরের বোতাম চেপে প্রথম ভাড়াটা লিখুন।'}</div></div>`}`;
  let tm; $('#q').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { history.replaceState(null, '', '#home?s=' + encodeURIComponent(e.target.value)); const pos = e.target.selectionStart; scrHome(e.target.value); const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos); }, 350); };
}

const FIELDS = [['vehicle', 'গাড়ির নম্বর'], ['vOwner', 'গাড়ির মালিক'], ['from', 'কোথা থেকে'], ['to', 'কোথায়'], ['date', 'তারিখ'], ['freight', 'ভাড়া', 1], ['advance', 'অ্যাডভান্স', 1], ['shortage', 'শর্টেজ'], ['penalty', 'শর্টেজের পেনাল্টি', 1]];
const showVal = (k, v, money) => money ? rs(v) : k === 'date' ? fmtD(v) : (v || '—');
function scrForm(t, q) {
  const isNew = !t; if (!isNew && t.deleted) t = null;
  if (!isNew && !t) { view().innerHTML = '<div class="card">বিলটা পাওয়া যায়নি।</div>'; return; }
  const d = t || { vehicle: q && q.get('v') ? vehicleLabel(q.get('v')) : '', vOwner: '', from: '', to: '', date: today(), freight: '', advance: '', shortage: '', penalty: '' };
  if (isNew && d.vehicle) { const v = S.vehicles.get(vkey(d.vehicle)); if (v) d.vOwner = v.ownerName || ''; }
  setTitle(isNew ? 'নতুন বিল' : `বিল ${bn(t.no)} বদলান`);
  const val = x => esc(x === 0 ? '0' : x ?? '');
  view().innerHTML = `<div class="mut">${isNew ? `বিল নং ${bn(nextNo('trips'))} · লিখছেন: ${esc(cfg.name)}` : `বদলাচ্ছেন: ${esc(cfg.name)} — যা বদলাবেন সব রেকর্ড থাকবে`}</div>
<div class="wide2"><div style="display:flex;flex-direction:column;gap:14px">
<div class="sec">গাড়ি</div>
<label class="f" for="fv">গাড়ির নম্বর<input class="i" id="fv" list="dlVeh" value="${val(d.vehicle)}" autocapitalize="characters" placeholder="যেমন WB 15 A 1234"></label>
<label class="f" for="fo">গাড়ির মালিকের নাম (ঐচ্ছিক)<input class="i" id="fo" value="${val(d.vOwner)}" placeholder="না লিখলেও চলবে"></label>
<div class="sec">যাত্রা</div>
<div class="g2"><label class="f" for="ff">কোথা থেকে<input class="i" id="ff" list="dlPlace" value="${val(d.from)}"></label><label class="f" for="ft">কোথায়<input class="i" id="ft" list="dlPlace" value="${val(d.to)}"></label></div>
<label class="f" for="fd">তারিখ<input class="i" type="date" id="fd" value="${val(d.date)}"></label>
</div><div style="display:flex;flex-direction:column;gap:14px">
<div class="sec">টাকার হিসাব</div>
<div class="g2"><label class="f" for="fr">ভাড়া (₹)<input class="i" id="fr" inputmode="decimal" value="${val(d.freight)}"></label><label class="f" for="fa">অ্যাডভান্স (₹)<input class="i" id="fa" inputmode="decimal" value="${val(d.advance)}"></label></div>
<div class="g2"><label class="f" for="fs">শর্টেজ (মাল বই অনুযায়ী)<input class="i" id="fs" value="${val(d.shortage)}" placeholder="যেমন ৩ বস্তা"></label><label class="f" for="fp">শর্টেজের পেনাল্টি (₹)<input class="i" id="fp" inputmode="decimal" value="${val(d.penalty)}"></label></div>
<div class="card sum" id="calc"></div>
<button class="btn p" id="sv">সেভ করুন</button>
${cfg.scriptUrl ? '<div class="mut" style="text-align:center">সেভ করলেই নেট থাকলে লিঙ্ক করা সব ফোনে আর মালিকের Gmail-এ চলে যাবে</div>' : ''}
</div></div>`;
  const calc = () => { const f = num($('#fr').value), a = num($('#fa').value), p = num($('#fp').value);
    $('#calc').innerHTML = `<div><span>ভাড়া</span><span>${rs(f)}</span></div><div class="minus"><span>− অ্যাডভান্স</span><span>${rs(a)}</span></div><div class="minus"><span>− পেনাল্টি</span><span>${rs(p)}</span></div><div class="tot"><span>বাকি পাওনা</span><span>${rs(f - a - p)}</span></div><div class="mut">নিজে থেকে হিসাব হচ্ছে</div>`; };
  ['fr', 'fa', 'fp'].forEach(id => $('#' + id).oninput = calc); calc();
  $('#fv').onchange = () => { const v = S.vehicles.get(vkey($('#fv').value)); if (v && !$('#fo').value) $('#fo').value = v.ownerName || ''; };
  $('#sv').onclick = async () => {
    const nv = { vehicle: vfmt($('#fv').value), vOwner: $('#fo').value.trim(), from: $('#ff').value.trim(), to: $('#ft').value.trim(), date: $('#fd').value, freight: num($('#fr').value), advance: num($('#fa').value), shortage: $('#fs').value.trim(), penalty: num($('#fp').value) };
    if (!vkey(nv.vehicle)) return toast('গাড়ির নম্বর লিখুন');
    if (!nv.date) return toast('তারিখ দিন');
    if (!nv.from || !nv.to) return toast('কোথা থেকে কোথায় লিখুন');
    if (!nv.freight) return toast('ভাড়ার টাকা লিখুন');
    $('#sv').disabled = true;
    let rec;
    if (isNew) {
      rec = { id: uid(), no: nextNo('trips'), vk: vkey(nv.vehicle), ...nv, createdBy: cfg.name, createdAt: Date.now(), createdDev: cfg.deviceId, history: [{ at: Date.now(), by: cfg.name, kind: 'new' }] };
    } else {
      rec = { ...t }; const ch = [];
      FIELDS.forEach(([k, lbl, money]) => { const o = t[k] ?? '', n = nv[k] ?? ''; if (String(o) !== String(n)) ch.push({ at: Date.now(), by: cfg.name, field: lbl, old: showVal(k, o, money), new: showVal(k, n, money) }); });
      if (!ch.length) { toast('কিছু বদলানো হয়নি'); location.hash = '#trip/' + t.id; return; }
      Object.assign(rec, nv, { vk: vkey(nv.vehicle) }); rec.history = (t.history || []).concat(ch);
    }
    await save('trips', rec);
    const vk = rec.vk; const v = S.vehicles.get(vk);
    if (!v || (nv.vOwner && v.ownerName !== nv.vOwner) || v.number !== nv.vehicle) await save('vehicles', { ...(v || { id: vk, whatsapp: '' }), id: vk, number: nv.vehicle, ownerName: nv.vOwner || (v && v.ownerName) || '' });
    await queueMail('trip', rec.id, isNew ? `লিখেছেন ${cfg.name}` : `বদলেছেন ${cfg.name}`);
    toast(isNew ? 'সেভ হয়েছে' : 'বদল সেভ হয়েছে'); location.hash = '#trip/' + rec.id;
  };
}

function scrTrip(t) {
  if (!t || t.deleted) { setTitle('বিল'); view().innerHTML = '<div class="card">বিলটা পাওয়া যায়নি বা মুছে ফেলা হয়েছে।</div><a class="btn" href="#home">তালিকায় ফিরুন</a>'; return; }
  setTitle(`বিল ${bn(t.no)}`);
  const settled = settledIds().has(t.id); const v = S.vehicles.get(t.vk) || {};
  const hist = (t.history || []).slice().reverse().map(h => h.kind === 'new'
    ? `<div class="hist"><div class="mut">${fmtT(h.at)} · <span style="color:var(--green);font-weight:600">নতুন বিল</span></div><div><b>${esc(h.by)}</b> বিলটা লিখেছেন</div></div>`
    : h.kind === 'del' ? `<div class="hist"><div class="mut">${fmtT(h.at)}</div><div><b>${esc(h.by)}</b> বিলটা মুছেছেন</div></div>`
    : `<div class="hist"><div class="mut">${fmtT(h.at)} · <span style="color:var(--orange);font-weight:600">বদল</span></div><div><b>${esc(h.by)}</b> বদলেছেন</div><div style="font-size:14px;color:#4a5260">${esc(h.field)}: <s>${esc(h.old)}</s> → <b style="color:var(--ink)">${esc(h.new)}</b></div></div>`).join('');
  view().innerHTML = `<div class="wide2"><div style="display:flex;flex-direction:column;gap:14px"><div class="card">
<div class="row"><b style="font-size:18px">${esc(t.vehicle)}</b>${settled ? '<span class="chip g">মিটেছে</span>' : '<span class="chip n">এখনও বিল হয়নি</span>'}</div>
${t.vOwner ? `<div>মালিক: ${esc(t.vOwner)}</div>` : ''}
<div>${esc(t.from)} → ${esc(t.to)} · ${fmtD(t.date)}</div>
${t.shortage ? `<div>শর্টেজ: ${esc(t.shortage)}</div>` : ''}
<div class="sum" style="display:flex;flex-direction:column;gap:5px;margin-top:6px"><div><span>ভাড়া</span><span>${rs(t.freight)}</span></div><div class="minus"><span>− অ্যাডভান্স</span><span>${rs(t.advance)}</span></div><div class="minus"><span>− শর্টেজের পেনাল্টি</span><span>${rs(t.penalty)}</span></div><div class="tot"><span>বাকি পাওনা</span><span>${rs(net(t))}</span></div></div></div>
<div class="g2"><a class="btn" href="#edit/${t.id}">বদলান</a><button class="btn" id="dl">PDF নামান</button></div>
<button class="btn w" id="sh" disabled>PDF তৈরি হচ্ছে…</button>
<a class="btn" href="#ledger?v=${t.vk}">এই গাড়ির খাতা দেখুন</a>
${isOwner() && !settled ? '<button class="btn d" id="del">বিলটা মুছুন</button>' : ''}
</div><div style="display:flex;flex-direction:column;gap:10px"><div class="sec">কে লিখেছে, কে বদলেছে</div><div class="mut">এটা শুধু অ্যাপে দেখা যায়, PDF-এ যায় না।</div><div class="card" style="gap:12px">${hist || '<div class="mut">কোনো রেকর্ড নেই</div>'}</div></div></div>`;
  let blob = null; const name = tripFile(t);
  makePdf(tripPdfPages(t)).then(b => { blob = b; const sh = $('#sh'); if (sh) { sh.disabled = false; sh.textContent = 'PDF → WhatsApp'; } }).catch(() => { const sh = $('#sh'); if (sh) sh.textContent = 'PDF তৈরি হয়নি'; });
  $('#sh').onclick = () => blob && shareFile(blob, name, v.whatsapp);
  $('#dl').onclick = async () => download(blob || await makePdf(tripPdfPages(t)), name);
  const del = $('#del'); if (del) del.onclick = async () => {
    if (!confirm(`বিল ${bn(t.no)} মুছে ফেলবেন? (কে মুছেছে সেটা রেকর্ডে থাকবে)`)) return;
    const r = { ...t, deleted: true, history: (t.history || []).concat([{ at: Date.now(), by: cfg.name, kind: 'del' }]) }; await save('trips', r); toast('মুছে ফেলা হয়েছে'); location.hash = '#home';
  };
}

function vehPicker(cur, target) {
  return `<label class="f" for="vp">গাড়ির নম্বর দিন<input class="i" id="vp" list="dlVeh" value="${esc(cur ? vehicleLabel(cur) : '')}" autocapitalize="characters" style="font-weight:600;font-size:17px"></label>`;
}
function bindVehPicker(target) { const el = $('#vp'); const go = () => { const k = vkey(el.value); if (k) location.hash = `#${target}?v=${k}`; }; el.onchange = go; el.onkeydown = e => { if (e.key === 'Enter') go(); }; }

function scrLedger(vk) {
  setTitle('গাড়ির খাতা');
  if (!vk) {
    const vs = live('vehicles').sort((a, b) => a.number.localeCompare(b.number)); const st = settledIds();
    view().innerHTML = vehPicker(null) + `<div class="list">${vs.map(v => { const due = carryOf(v.id) + tripsOf(v.id).filter(t => !st.has(t.id)).reduce((a, t) => a + net(t), 0); const s = statusOf(due); return `<a class="item" href="#ledger?v=${v.id}"><span><b>${esc(v.number)}</b>${v.ownerName ? `<span class="mut"> · ${esc(v.ownerName)}</span>` : ''}</span><span class="chip ${s.cls}">${s.cls === 'g' ? '✓ মিটে গেছে' : s.text + ' ' + rs(Math.abs(due))}</span></a>`; }).join('') || '<div class="item mut">এখনও কোনো গাড়ি নেই</div>'}</div>`;
    bindVehPicker('ledger'); return;
  }
  const v = S.vehicles.get(vk) || { number: vk }; const ts = tripsOf(vk); const st = settledIds(); const ss = settlementsOf(vk);
  const unsettled = ts.filter(t => !st.has(t.id)); const unsTotal = unsettled.reduce((a, t) => a + net(t), 0); const carry = carryOf(vk); const due = carry + unsTotal; const s = statusOf(due);
  const months = {}; ts.forEach(t => { const ym = t.date.slice(0, 7); (months[ym] = months[ym] || []).push(t); });
  const mHtml = Object.keys(months).sort().reverse().map(ym => {
    const list = months[ym]; const tot = list.reduce((a, t) => a + net(t), 0); const open = list.filter(t => !st.has(t.id));
    return `<div class="card ${open.length ? 'bd-r' : 'bd-g'}"><div class="row"><b style="font-size:17px">${monthName(ym)}</b>${open.length ? `<span class="chip r blink">বিল বাকি ${bn(open.length)}টা</span>` : '<span class="chip g">✓ সব বিল হয়েছে</span>'}</div>
<div class="mut">${bn(list.length)}টা ভাড়া · মোট পাওনা ${rs(tot)}</div>
<div class="list" style="border:none">${list.slice().reverse().map(t => tripRow(t, st.has(t.id))).join('')}</div></div>`;
  }).join('');
  view().innerHTML = vehPicker(vk) + `<div class="card ${s.cls === 'g' ? 'bd-g' : 'bd-r'}">
<div class="row"><b style="font-size:18px">${esc(v.number)}</b><span class="chip ${s.cls}${s.blink ? ' blink' : ''}">${s.cls === 'g' ? '✓ সব মিটে গেছে' : s.text + ' ' + rs(Math.abs(due))}</span></div>
${v.ownerName ? `<div class="mut">মালিক: ${esc(v.ownerName)}</div>` : ''}
<div class="sum" style="display:flex;flex-direction:column;gap:4px;font-size:14px">
<div><span>আগের বিলের হিসাব থেকে ${carry >= 0 ? 'বাকি' : 'বেশি দেওয়া'}</span><span>${rs(Math.abs(carry))}</span></div>
<div><span>এখনও বিল হয়নি এমন ভাড়া (${bn(unsettled.length)}টা)</span><span>${rs(unsTotal)}</span></div>
<div class="tot ${s.blink ? 'blink' : ''}" style="color:${s.cls === 'g' ? 'var(--green)' : 'var(--red)'}"><span>${s.text}</span><span>${rs(Math.abs(due))}</span></div></div>
<div class="g2"><a class="btn p" href="#settle?v=${vk}">একসঙ্গে বিল / টাকা দিন</a><a class="btn" href="#new?v=${vk}">+ নতুন ভাড়া</a></div></div>
${ss.length ? `<div class="sec">আগের একসঙ্গে বিল ও টাকা দেওয়া</div><div class="list">${ss.slice().reverse().map(x => { const xs = statusOf(x.carry); return `<a class="item" href="#bill/${x.id}"><span style="display:flex;flex-direction:column"><span>বিল ${bn(x.no)} · ${fmtD(x.date)}</span><span class="mut">${x.from ? fmtDs(x.from) + ' – ' + fmtDs(x.to) + ' · ' : ''}${bn((x.tripIds || []).length)}টা ভাড়া · দেওয়া ${rs(x.paid)}</span></span><span class="chip ${xs.cls}">${xs.cls === 'g' ? '✓' : xs.text + ' ' + rs(Math.abs(x.carry))}</span></a>`; }).join('')}</div>` : ''}
<div class="sec">মাস অনুযায়ী ভাড়া</div>${mHtml || '<div class="card mut">এই গাড়ির কোনো ভাড়া নেই</div>'}
<div class="mut">লাল জ্বলা-নেভা = টাকা বাকি বা বেশি দেওয়া হয়েছে। সবুজ = হিসাব মিলে গেছে।</div>`;
  bindVehPicker('ledger');
}

function scrSettle(vk) {
  setTitle('একসঙ্গে বিল ও টাকা দেওয়া');
  if (!vk) { view().innerHTML = vehPicker(null) + '<div class="mut">গাড়ির নম্বর দিলে ওই গাড়ির যেসব ভাড়ার এখনও বিল হয়নি সেগুলো আসবে।</div>'; bindVehPicker('settle'); return; }
  const v = S.vehicles.get(vk) || { id: vk, number: vk, ownerName: '', whatsapp: '' };
  const st = settledIds(); const open = tripsOf(vk).filter(t => !st.has(t.id)); const carry = carryOf(vk);
  const now = new Date(); const thisM = [isoOf(new Date(now.getFullYear(), now.getMonth(), 1)), isoOf(new Date(now.getFullYear(), now.getMonth() + 1, 0))];
  const lastM = [isoOf(new Date(now.getFullYear(), now.getMonth() - 1, 1)), isoOf(new Date(now.getFullYear(), now.getMonth(), 0))];
  const minD = open.length ? open[0].date : today(), maxD = open.length ? open[open.length - 1].date : today();
  view().innerHTML = vehPicker(vk) + `<div class="sec">কোন সময়ের ভাড়া?</div>
<div class="chips"><button data-r="all" class="on">বিল না হওয়া সব</button><button data-r="this">এই মাস</button><button data-r="last">গত মাস</button></div>
<div class="g2"><label class="f" for="d1">কত তারিখ থেকে<input class="i" type="date" id="d1" value="${minD}"></label><label class="f" for="d2">কত তারিখ পর্যন্ত<input class="i" type="date" id="d2" value="${maxD}"></label></div>
<div class="wide2"><div class="card" style="padding:4px 14px 8px"><div class="row" style="padding:8px 0;border-bottom:1px solid #e3e5e8"><b id="cnt"></b><button class="btn s" id="all">সব বাছুন</button></div><div id="tl"></div><div class="mut" style="padding-top:8px">যেটা এখন দেবেন না, তার টিক তুলে দিন</div></div>
<div style="display:flex;flex-direction:column;gap:14px"><div class="card sum" id="sm"></div>
<div class="g2"><label class="f" for="pa">আজ কত টাকা দিচ্ছেন (₹)<input class="i" id="pa" inputmode="decimal" style="font-weight:700;font-size:18px"></label><label class="f" for="pd">টাকা দেওয়ার তারিখ<input class="i" type="date" id="pd" value="${today()}"></label></div>
<div id="res"></div>
<label class="f" for="wa">গাড়ির মালিকের WhatsApp নম্বর (ঐচ্ছিক)<input class="i" id="wa" inputmode="tel" value="${esc(v.whatsapp || '')}"></label>
<div class="mut" style="margin-top:-8px">একবার দিলে এই গাড়ির জন্য মনে রাখবে। ল্যাপটপ থেকে পাঠালে এই নম্বরের চ্যাট খুলবে।</div>
<button class="btn p" id="go">সেভ করে PDF বানান</button></div></div>`;
  let checked = new Set(); let inRange = [];
  const draw = () => {
    const a = $('#d1').value, b = $('#d2').value; inRange = open.filter(t => (!a || t.date >= a) && (!b || t.date <= b));
    $('#cnt').textContent = `${bn(inRange.length)}টা ভাড়া পাওয়া গেছে`;
    $('#tl').innerHTML = inRange.map(t => `<div class="tr"><input type="checkbox" id="c_${t.id}" data-id="${t.id}" ${checked.has(t.id) ? 'checked' : ''}><label for="c_${t.id}"><span style="display:flex;flex-direction:column"><span style="font-size:14px">বিল ${bn(t.no)} · ${fmtDs(t.date)} · ${esc(t.from)}→${esc(t.to)}</span><span class="mut">ভাড়া ${rs(t.freight)} · অ্যাড. ${rs(t.advance)}${num(t.penalty) ? ` · শর্টেজ ${esc(t.shortage || '')} · পেনাল্টি ${rs(t.penalty)}` : ''}</span></span><b style="font-size:14px">${rs(net(t))}</b></label></div>`).join('') || '<div class="mut" style="padding:10px 0">এই সময়ে বিল না হওয়া কোনো ভাড়া নেই</div>';
    document.querySelectorAll('#tl input').forEach(c => c.onchange = () => { c.checked ? checked.add(c.dataset.id) : checked.delete(c.dataset.id); calc(); });
    calc();
  };
  const sel = () => inRange.filter(t => checked.has(t.id));
  const calc = () => {
    const ts = sel(); const tt = ts.reduce((a, t) => a + net(t), 0); const total = tt + carry; const paid = num($('#pa').value); const left = total - paid; const s = statusOf(left);
    $('#sm').innerHTML = `<div><span>বাছা ভাড়া (${bn(ts.length)}টা)</span><span>${rs(tt)}</span></div>${carry ? `<div><span>${carry > 0 ? 'আগের বাকি' : 'আগে বেশি দেওয়া (বাদ)'}</span><span>${carry > 0 ? '' : '− '}${rs(Math.abs(carry))}</span></div>` : ''}<div class="tot"><span>মোট পাওনা</span><span>${rs(total)}</span></div>`;
    $('#res').innerHTML = `<div class="card ${s.blink ? 'blink' : ''}" style="background:${s.cls === 'g' ? 'var(--green)' : 'var(--red)'};color:#fff;border:none;flex-direction:row;justify-content:space-between;font-weight:700;font-size:17px"><span>${s.text}</span><span>${s.cls === 'g' ? '✓' : rs(Math.abs(left))}</span></div>${s.cls !== 'g' ? `<div class="mut" style="margin-top:6px">${left > 0 ? 'এই বাকি টাকা পরের বিলে "আগের বাকি" হিসেবে নিজে থেকে যোগ হবে' : 'এই বেশি টাকা পরের বিলে নিজে থেকে বাদ যাবে'}</div>` : ''}`;
  };
  const setRange = (a, b) => { $('#d1').value = a; $('#d2').value = b; checked = new Set(open.filter(t => t.date >= a && t.date <= b).map(t => t.id)); draw(); };
  document.querySelectorAll('.chips button').forEach(b => b.onclick = () => { document.querySelectorAll('.chips button').forEach(x => x.classList.toggle('on', x === b)); const r = b.dataset.r; r === 'this' ? setRange(...thisM) : r === 'last' ? setRange(...lastM) : setRange(minD, maxD); });
  ['d1', 'd2'].forEach(id => $('#' + id).onchange = () => { document.querySelectorAll('.chips button').forEach(x => x.classList.remove('on')); setRange($('#d1').value, $('#d2').value); });
  $('#all').onclick = () => { inRange.forEach(t => checked.add(t.id)); draw(); };
  $('#pa').oninput = calc;
  setRange(minD, maxD);
  $('#go').onclick = async () => {
    const ts = sel(); const paid = num($('#pa').value);
    if (!ts.length && !paid) return toast('কোনো ভাড়া বাছা হয়নি, টাকাও লেখা হয়নি');
    const tt = ts.reduce((a, t) => a + net(t), 0); const total = tt + carry;
    if (!confirm(`${bn(ts.length)}টা ভাড়া · মোট পাওনা ${rs(total)} · দেওয়া ${rs(paid)}\nসেভ করবেন?`)) return;
    $('#go').disabled = true;
    const dates = ts.map(t => t.date).sort();
    const rec = { id: uid(), no: nextNo('settlements'), vk, vehicle: v.number, vOwner: v.ownerName || '', from: dates[0] || '', to: dates[dates.length - 1] || '', tripIds: ts.map(t => t.id), tripsTotal: tt, prevDue: carry, total, paid, carry: total - paid, date: $('#pd').value || today(), createdBy: cfg.name, createdAt: Date.now(), createdDev: cfg.deviceId };
    await save('settlements', rec);
    const wa = $('#wa').value.trim(); if (wa !== (v.whatsapp || '')) await save('vehicles', { ...v, id: vk, whatsapp: wa });
    await queueMail('settle', rec.id, `টাকা দেওয়া লিখেছেন ${cfg.name}`);
    toast('সেভ হয়েছে'); location.hash = '#bill/' + rec.id;
  };
}

function scrBill(s) {
  if (!s || s.deleted) { setTitle('বিল'); view().innerHTML = '<div class="card">বিলটা পাওয়া যায়নি।</div>'; return; }
  setTitle(`একসঙ্গে বিল ${bn(s.no)}`);
  const v = S.vehicles.get(s.vk) || {}; const st = statusOf(s.carry); const prev = num(s.prevDue);
  const isLast = (() => { const ss = settlementsOf(s.vk); return ss.length && ss[ss.length - 1].id === s.id; })();
  view().innerHTML = `<div class="card ${st.cls === 'g' ? 'bd-g' : 'bd-r'}"><div class="row"><b style="font-size:18px">${esc(s.vehicle)}</b><span class="mut">${fmtD(s.date)}</span></div>
<div class="mut">${s.from ? fmtD(s.from) + ' থেকে ' + fmtD(s.to) + ' · ' : ''}${bn((s.tripIds || []).length)}টা ভাড়া · লিখেছেন ${esc(s.createdBy)}</div>
<div class="sum" style="display:flex;flex-direction:column;gap:5px"><div><span>এবারের পাওনা</span><span>${rs(s.tripsTotal)}</span></div>${prev ? `<div><span>${prev > 0 ? 'আগের বাকি' : 'আগে বেশি দেওয়া (বাদ)'}</span><span>${rs(Math.abs(prev))}</span></div>` : ''}<div class="tot"><span>মোট পাওনা</span><span>${rs(s.total)}</span></div><div><span>দেওয়া হলো</span><span>${rs(s.paid)}</span></div>
<div class="tot ${st.blink ? 'blink' : ''}" style="color:${st.cls === 'g' ? 'var(--green)' : 'var(--red)'}"><span>${st.text}</span><span>${st.cls === 'g' ? '✓' : rs(Math.abs(s.carry))}</span></div></div></div>
<button class="btn w" id="sh" disabled>PDF তৈরি হচ্ছে…</button>
<button class="btn" id="dl">PDF নামান</button>
<a class="btn" href="#ledger?v=${s.vk}">গাড়ির খাতায় ফিরুন</a>
${isOwner() && isLast ? '<button class="btn d" id="del">এই বিলটা বাতিল করুন</button><div class="mut">বাতিল করলে এই বিলের ভাড়াগুলো আবার "বিল হয়নি" তালিকায় ফিরে যাবে।</div>' : ''}`;
  let blob = null; const name = settleFile(s);
  makePdf(settlePdfPages(s)).then(b => { blob = b; const sh = $('#sh'); if (sh) { sh.disabled = false; sh.textContent = 'PDF → WhatsApp'; } }).catch(() => { const sh = $('#sh'); if (sh) sh.textContent = 'PDF তৈরি হয়নি'; });
  $('#sh').onclick = () => blob && shareFile(blob, name, v.whatsapp);
  $('#dl').onclick = async () => download(blob || await makePdf(settlePdfPages(s)), name);
  const del = $('#del'); if (del) del.onclick = async () => { if (!confirm('এই বিলটা বাতিল করবেন?')) return; await save('settlements', { ...s, deleted: true, deletedBy: cfg.name }); toast('বাতিল হয়েছে'); location.hash = '#ledger?v=' + s.vk; };
}

async function scrSettings() {
  setTitle('সেটিং'); const h = heading(); const own = isOwner();
  const invite = cfg.scriptUrl ? location.origin + location.pathname + '#join=' + encodeURIComponent(cfg.scriptUrl) : '';
  view().innerHTML = `<div class="wide2"><div style="display:flex;flex-direction:column;gap:14px">
<div class="sec">বিলের হেডিং</div>
<label class="f" for="h1">কোম্পানির নাম<input class="i" id="h1" value="${esc(S.shared.get('heading')?.company || '')}" placeholder="${esc(h.company)}" ${own ? '' : 'disabled'}></label>
<label class="f" for="h2">মালিকের নাম<input class="i" id="h2" value="${esc(S.shared.get('heading')?.owner || '')}" placeholder="${esc(h.owner)}" ${own ? '' : 'disabled'}></label>
<label class="f" for="h3">ঠিকানা ও ফোন<input class="i" id="h3" value="${esc(S.shared.get('heading')?.addr || '')}" placeholder="${esc(h.addr)}" ${own ? '' : 'disabled'}></label>
${own ? '<button class="btn p" id="hs">হেডিং সেভ করুন</button><div class="mut">একবার লিখলে প্রতিটা বিলে নিজে থেকে বসবে।</div>' : '<div class="mut">হেডিং শুধু মালিক বদলাতে পারেন।</div>'}
<div class="sec">আপনি</div>
<div class="card"><div class="row"><span><b>${esc(cfg.name)}</b> · ${own ? 'মালিক' : 'ম্যানেজার'}</span><button class="btn s" id="rn">নাম বদলান</button></div></div>
</div><div style="display:flex;flex-direction:column;gap:14px">
<div class="sec">মালিকের Google-এর সঙ্গে যোগ (সিঙ্ক ও Gmail)</div>
${!cfg.scriptUrl ? (own ? `<div class="card"><div>এখনও যুক্ত হয়নি — এখন সব বিল শুধু এই ফোনে আছে। লিঙ্ক করা ফোন আর Gmail-এর জন্য মালিকের Google-এ একবার ব্যবস্থা করতে হবে (নির্দেশ আলাদা দেওয়া আছে)। তারপর পাওয়া লিঙ্কটা এখানে বসান।</div>
<label class="f" for="su">Google লিঙ্ক (script.google.com/…/exec)<input class="i" id="su" placeholder="https://script.google.com/macros/s/…/exec"></label><button class="btn p" id="sc">যুক্ত করুন</button></div>` : '') : `<div class="card"><div class="row"><span>যুক্ত আছে</span><span class="mut" id="st2"></span></div><button class="btn s" id="sn">এখনই সিঙ্ক করুন</button></div>`}
${own && cfg.scriptUrl ? `<div class="sec">মোবাইল যুক্ত করা</div><div class="card"><div>নতুন কাউকে দিতে এই লিঙ্কটা পাঠান। সে খুললে অনুমতি চাওয়ার খবর শুধু আপনার কাছে আসবে।</div><input class="i" readonly value="${esc(invite)}" id="inv"><button class="btn s" id="cp">লিঙ্ক কপি করুন</button></div><div id="devs"><div class="mut">তালিকা আনা হচ্ছে…</div></div>` : ''}
<div class="mut">অ্যাপ ভার্সন ${bn(APP_VERSION)}</div>
</div></div>`;
  const hs = $('#hs'); if (hs) hs.onclick = async () => { await save('shared', { ...(S.shared.get('heading') || {}), id: 'heading', company: $('#h1').value.trim(), owner: $('#h2').value.trim(), addr: $('#h3').value.trim() }); toast('হেডিং সেভ হয়েছে'); route(); };
  $('#rn').onclick = async () => { const n = prompt('নতুন নাম', cfg.name); if (n && n.trim()) { cfg.name = n.trim(); await saveCfg(); route(); } };
  const st2 = $('#st2'); if (st2) st2.textContent = lastSync ? 'শেষ সিঙ্ক ' + fmtT(lastSync) : '';
  const sn = $('#sn'); if (sn) sn.onclick = () => { syncNow(); toast('সিঙ্ক শুরু হয়েছে'); };
  const sc = $('#sc'); if (sc) sc.onclick = async () => {
    const u = $('#su').value.trim(); if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(u)) return toast('লিঙ্কটা ঠিক নয় — /exec দিয়ে শেষ হওয়া লিঙ্ক বসান');
    sc.disabled = true; cfg.scriptUrl = u;
    try {
      const j = await api('registerOwner');
      if (j.ok) {
        cfg.token = j.token; cfg.role = 'owner'; cfg.seq = 0;
        const ob = []; STORES.forEach(s => S[s].forEach(r => ob.push(s + '|' + r.id))); await kvSet('outbox', ob);
        await saveCfg(); toast('যুক্ত হয়েছে'); route(); syncNow();
      } else if (j.error === 'owner_exists') {
        alert('এই খাতার মালিক আগে থেকেই আছেন। এই ফোনটা অনুমতি চাইবে।'); await saveCfg(); await doJoin();
      } else { cfg.scriptUrl = ''; await saveCfg(); toast('যুক্ত হয়নি: ' + (j.error || '')); sc.disabled = false; }
    } catch (e) { cfg.scriptUrl = ''; await saveCfg(); toast('যুক্ত হয়নি — নেট বা লিঙ্ক দেখুন'); sc.disabled = false; }
  };
  const cp = $('#cp'); if (cp) cp.onclick = () => { navigator.clipboard?.writeText(invite).then(() => toast('কপি হয়েছে'), () => { $('#inv').select(); }); };
  if (own && cfg.scriptUrl) loadDevices();
}
async function loadDevices() {
  const box = $('#devs'); if (!box) return;
  try {
    const j = await api('devices'); if (!j.ok) { box.innerHTML = '<div class="mut">তালিকা আনা যায়নি</div>'; return; }
    const pend = j.devices.filter(d => d.status === 'pending'), ok = j.devices.filter(d => d.status === 'approved');
    box.innerHTML = pend.map(d => `<div class="card warn" style="margin-bottom:10px"><div><b>${esc(d.name)}</b> যুক্ত হতে চান</div><div class="g2"><button class="btn w s" data-a="approved" data-d="${esc(d.deviceId)}">হ্যাঁ, অনুমতি দিন</button><button class="btn d s" data-a="rejected" data-d="${esc(d.deviceId)}">না</button></div></div>`).join('')
      + `<div class="list">${ok.map(d => `<div class="item" style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-bottom:1px solid #eceef1"><span><b>${esc(d.name)}</b> · ${d.role === 'owner' ? 'মালিক' : 'ম্যানেজার'}${d.deviceId === cfg.deviceId ? ' (এই ফোন)' : ''}</span>${d.role !== 'owner' ? `<button class="btn d s" data-a="removed" data-d="${esc(d.deviceId)}">বাদ দিন</button>` : ''}</div>`).join('')}</div>`;
    box.querySelectorAll('button[data-a]').forEach(b => b.onclick = async () => {
      if (b.dataset.a === 'removed' && !confirm('এই ফোনটা বাদ দেবেন? ওই ফোন থেকে সব বিল মুছে যাবে।')) return;
      b.disabled = true; const r = await api('setDevice', { target: b.dataset.d, status: b.dataset.a }); toast(r.ok ? 'হয়ে গেছে' : 'হয়নি'); loadDevices();
    });
  } catch (e) { box.innerHTML = '<div class="mut">নেট নেই — নেট এলে তালিকা দেখা যাবে</div>'; }
}

/* ---------- শুরু ---------- */
async function start() {
  await openDB();
  cfg = (await kvGet('cfg')) || {};
  if (!cfg.deviceId) { cfg.deviceId = uid(); cfg.role = 'owner'; await saveCfg(); }
  await loadAll();
  const m = location.hash.match(/^#join=(.+)$/);
  if (m) {
    const u = decodeURIComponent(m[1]); history.replaceState(null, '', location.pathname + '#home');
    if (!(cfg.token && cfg.scriptUrl === u)) { cfg.scriptUrl = u; cfg.role = 'pending'; cfg.token = ''; cfg.seq = 0; await saveCfg(); if (cfg.name) await doJoin(); }
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('online', () => { updSync(); scheduleSync(300); });
  window.addEventListener('offline', updSync);
  setInterval(() => scheduleSync(0), 45000);
  route(); scheduleSync(500);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
start();
