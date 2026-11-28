'use strict';
/* ট্রান্সপোর্ট বিল — অফলাইন অ্যাপ। ডাটা থাকে ফোনে (IndexedDB), নেট এলে মালিকের Google-এ সিঙ্ক হয়। */
const APP_VERSION = '2.2.0';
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
const STORES = ['trips', 'settlements', 'vehicles', 'shared', 'parties', 'ros', 'loads', 'robills', 'rpays'];
let db; const S = {}; STORES.forEach(n => { S[n] = new Map(); });
let cfg = {};
function openDB() { return new Promise((res, rej) => { const r = indexedDB.open('transport-bill', 3); r.onupgradeneeded = () => { const d = r.result; STORES.forEach(n => { if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: 'id' }); }); if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); }; r.onsuccess = () => { db = r.result; res(); }; r.onerror = () => rej(r.error); }); }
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
function heading() { const h = S.shared.get('heading') || {}; return { company: h.company || '[কোম্পানির নাম]', owner: h.owner || '[মালিকের নাম]', addr: h.addr || '[ঠিকানা · ফোন নম্বর]', gst: h.gst || '' }; }

/* ---------- হিসাব ---------- */
const net = t => num(t.freight) - num(t.advance) - num(t.penalty);
const byDate = (a, b) => (a.date || '').localeCompare(b.date || '') || (a.createdAt || 0) - (b.createdAt || 0);
function settledIds() { const s = new Set(); live('settlements').forEach(x => (x.tripIds || []).forEach(id => s.add(id))); return s; }
/* হিসাবের খাতা চলে গাড়ির মালিক ধরে ('O:…'); মালিক জানা না থাকলে গাড়ি ধরে ('V:…') */
const isOwnerRec = r => r && r.kind === 'owner';
const vehiclesLive = () => live('vehicles').filter(r => !isOwnerRec(r));
const ownersLive = () => live('vehicles').filter(isOwnerRec);
function acctOfVk(vk) { const v = S.vehicles.get(vk); return v && v.ownerId && S.vehicles.get(v.ownerId) ? v.ownerId : 'V:' + vk; }
const acctOfSet = s => s.acct || acctOfVk(s.vk);
function ownerLabel(o) { return o.name + (o.phone ? ' (' + o.phone + ')' : ''); }
function acctLabel(a) { if (a.startsWith('O:')) { const o = S.vehicles.get(a); return o ? o.name : a.slice(2); } return vehicleLabel(a.slice(2)); }
function acctVehicles(a) { return a.startsWith('O:') ? vehiclesLive().filter(v => v.ownerId === a).map(v => v.id) : [a.slice(2)]; }
function tripsOf(a) { return live('trips').filter(t => acctOfVk(t.vk) === a).sort(byDate); }
function settlementsOf(a) { return live('settlements').filter(s => acctOfSet(s) === a).sort(byDate); }
function carryOf(a) { const ss = settlementsOf(a); return ss.length ? num(ss[ss.length - 1].carry) : 0; }
function resolveAcct(text) {
  const t = String(text || '').trim(); if (!t) return '';
  const k = vkey(t); const v = S.vehicles.get(k); if (v && !isOwnerRec(v)) return acctOfVk(k);
  const o = ownersLive().find(o => ownerLabel(o) === t) || ownersLive().find(o => o.name === t) || ownersLive().find(o => o.phone && toEn(t).replace(/\D/g, '').endsWith(o.phone));
  if (o) return o.id;
  return k ? 'V:' + k : '';
}
const normName = n => String(n || '').trim().replace(/\s+/g, ' ').toLowerCase();
const phone10 = p => toEn(p).replace(/\D/g, '').slice(-10);
function nextNo(store) { let m = 0; live(store).forEach(r => { if (r.no > m) m = r.no; }); return m + 1; }
function statusOf(amount) { return amount > 0.5 ? { cls: 'r', text: 'দিতে বাকি', blink: true } : amount < -0.5 ? { cls: 'r', text: 'বেশি দেওয়া', blink: true } : { cls: 'g', text: 'সব মিটে গেছে', blink: false }; }
/* ---------- যাচাই নম্বর ---------- */
const VC_ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
function vcOf(id) { // বিলের id থেকে স্থায়ী যাচাই নম্বর — সব ফোনে একই আসে
  let h1 = 0x811c9dc5, h2 = 0x01000193; const str = String(id);
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 + c, 2246822519) >>> 0; h2 = (h2 ^ (h2 >>> 13)) >>> 0; }
  let out = ''; for (let i = 0; i < 4; i++) { out += VC_ABC[h1 % 31]; h1 = Math.floor(h1 / 31); } for (let i = 0; i < 4; i++) { out += VC_ABC[h2 % 31]; h2 = Math.floor(h2 / 31); }
  return out;
}
const vcFmt = c => 'TB-' + c.slice(0, 4) + '-' + c.slice(4);
const vcNorm = s => toEn(s).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^TB/, '');
const amtKey = (kind, r) => kind === 'trip' ? String(Math.round(net(r))) : kind === 'robill' ? String(Math.round(roCalc(S.ros.get(r.roId) || {}, (r.loadIds || []).map(id => S.loads.get(id)).filter(l => l && !l.deleted)).payable)) : [r.total, r.paid, r.carry].map(x => Math.round(num(x))).join('-');
const verifyUrl = (kind, r) => location.origin + location.pathname + '#verify=' + vcFmt(vcOf(r.id)) + '&a=' + amtKey(kind, r);
function qrImg(kind, r) {
  try { const q = qrcode(0, 'M'); q.addData(verifyUrl(kind, r)); q.make(); return `<img src="${q.createDataURL(3, 0)}" style="width:78px;height:78px;image-rendering:pixelated" alt="">`; } catch (e) { return ''; }
}
function vcStrip(kind, r) {
  return `<div style="display:flex;flex-direction:column;align-items:center;gap:2px;width:max-content">${qrImg(kind, r)}<div style="font-size:10px;color:#4a5260;letter-spacing:.5px">${vcFmt(vcOf(r.id))}</div></div>`;
}
const STAMP = t => `<div style="transform:rotate(-12deg);border:4px solid #1d8a4a;color:#1d8a4a;border-radius:10px;padding:4px 16px;font-size:${t.length > 10 ? 20 : 30}px;font-weight:700;opacity:.85;white-space:nowrap;margin:18px 0 0 18px">${t}</div>`;
function tripSettlement(t) { return live('settlements').find(s => (s.tripIds || []).includes(t.id)) || null; }
function laterSettlement(s) { const ss = settlementsOf(acctOfSet(s)); const i = ss.findIndex(x => x.id === s.id); return i >= 0 && i < ss.length - 1 ? ss[ss.length - 1] : null; }

function vehicleLabel(vk) { const v = S.vehicles.get(vk); return v ? v.number : vk; }

/* ---------- ছোট সাহায্যকারী ---------- */
function toast(msg, ms = 2600) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
function setTitle(t) { $('#title').textContent = t; document.title = t + ' · ট্রান্সপোর্ট বিল'; }
function fillLists() {
  $('#dlVeh').innerHTML = vehiclesLive().map(v => `<option value="${esc(v.number)}">`).join('');
  $('#dlAcct').innerHTML = ownersLive().map(o => `<option value="${esc(ownerLabel(o))}">${esc(bn(acctVehicles(o.id).length))}টা গাড়ি</option>`).join('') + vehiclesLive().map(v => `<option value="${esc(v.number)}">`).join('');
  $('#dlOwner').innerHTML = ownersLive().map(o => `<option value="${esc(o.name)}">${esc(o.phone || '')}</option>`).join('');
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
    const stage = $('#pdfstage'); stage.innerHTML = pages.map(p => p.replace(/<div class="pg[^"]*">/, m => m + wmHTML())).join('');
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
const GANESH = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MDAiIGhlaWdodD0iNDgwIiB2aWV3Qm94PSIwIDAgNDAwIDQ4MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjN2E0YTEyIiBzdHJva2Utd2lkdGg9IjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+IDxjaXJjbGUgY3g9IjIwMCIgY3k9IjE3NSIgcj0iMTUwIiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWRhc2hhcnJheT0iMiA5Ii8+IDxwYXRoIGQ9Ik0xNTggMTEyIEwxNjIgNzAgTDE3OCA4OCBMMTg4IDUyIEwyMDAgNzQgTDIxMiA1MiBMMjIyIDg4IEwyMzggNzAgTDI0MiAxMTIgWiIgZmlsbD0iIzdhNGExMiIgZmlsbC1vcGFjaXR5PSIuMTIiLz4gPGNpcmNsZSBjeD0iMjAwIiBjeT0iNDAiIHI9IjciIGZpbGw9IiM3YTRhMTIiLz48cGF0aCBkPSJNMjAwIDQ3IFY2MCIgc3Ryb2tlLXdpZHRoPSIzIi8+IDxwYXRoIGQ9Ik0xNTQgMTE0IEgyNDYiIHN0cm9rZS13aWR0aD0iNiIvPiA8Y2lyY2xlIGN4PSIxNzgiIGN5PSIxMDQiIHI9IjMiIGZpbGw9IiM3YTRhMTIiLz48Y2lyY2xlIGN4PSIyMDAiIGN5PSIxMDQiIHI9IjMiIGZpbGw9IiM3YTRhMTIiLz48Y2lyY2xlIGN4PSIyMjIiIGN5PSIxMDQiIHI9IjMiIGZpbGw9IiM3YTRhMTIiLz4gPHBhdGggZD0iTTE1NiAxMjggQzkyIDk2IDM0IDE0MCA0NiAyMTAgQzU0IDI1OCAxMDAgMjc4IDE0MCAyNDYiLz4gPHBhdGggZD0iTTI0NCAxMjggQzMwOCA5NiAzNjYgMTQwIDM1NCAyMTAgQzM0NiAyNTggMzAwIDI3OCAyNjAgMjQ2Ii8+IDxwYXRoIGQ9Ik03OCAxNjggQzcwIDE5NiA4NCAyMjQgMTEyIDIzMiIgc3Ryb2tlLXdpZHRoPSIzIi8+PHBhdGggZD0iTTMyMiAxNjggQzMzMCAxOTYgMzE2IDIyNCAyODggMjMyIiBzdHJva2Utd2lkdGg9IjMiLz4gPHBhdGggZD0iTTE1NiAxMTggQzEzNCAxNTAgMTM0IDIyMCAxNjIgMjUwIi8+PHBhdGggZD0iTTI0NCAxMTggQzI2NiAxNTAgMjY2IDIyMCAyMzggMjUwIi8+IDxwYXRoIGQ9Ik0yMDAgMTI0IFYxNTYiIHN0cm9rZS13aWR0aD0iNCIvPjxwYXRoIGQ9Ik0xOTAgMTMwIEMxOTYgMTI0IDIwNCAxMjQgMjEwIDEzMCIgc3Ryb2tlLXdpZHRoPSIzIi8+PGNpcmNsZSBjeD0iMjAwIiBjeT0iMTYyIiByPSIzIiBmaWxsPSIjYzI1NzFhIiBzdHJva2U9Im5vbmUiLz4gPHBhdGggZD0iTTE2OCAxNzYgQzE3NSAxNzAgMTg1IDE3MCAxOTEgMTc2Ii8+PHBhdGggZD0iTTIwOSAxNzYgQzIxNSAxNzAgMjI1IDE3MCAyMzIgMTc2Ii8+IDxwYXRoIGQ9Ik0xOTAgMTkyIEMxODggMjM2IDE5MiAyNzAgMjA2IDI5NiBDMjIwIDMyMiAyNTAgMzI2IDI2MiAzMDYgQzI3MCAyOTIgMjYwIDI3OCAyNDggMjg0Ii8+IDxwYXRoIGQ9Ik0yMTAgMTkyIEMyMTQgMjMyIDIxNCAyNTYgMjI0IDI3NiIvPiA8cGF0aCBkPSJNMTY4IDI0NCBDMTUyIDI1NCAxNDYgMjY4IDE1MCAyODIiIHN0cm9rZS13aWR0aD0iNiIvPiA8cGF0aCBkPSJNMTUwIDI2MiBDMTE4IDI3OCAxMDQgMzA0IDExMiAzMzAiLz48cGF0aCBkPSJNMTA0IDMzMCBDMTAwIDMxMCAxMDggMjk2IDExNiAzMDAgQzEyNCAzMDQgMTI2IDMyMiAxMjAgMzM0IFoiIGZpbGw9IiM3YTRhMTIiIGZpbGwtb3BhY2l0eT0iLjEiLz4gPHBhdGggZD0iTTI1MCAyNjIgQzI4MiAyODAgMjk4IDMwNiAyOTIgMzM0Ii8+IDxwYXRoIGQ9Ik0yNzYgMzQwIEMyNzYgMzI2IDMwNiAzMjYgMzA2IDM0MCBDMzA2IDM1MiAyNzYgMzUyIDI3NiAzNDAgWiIgZmlsbD0iIzdhNGExMiIgZmlsbC1vcGFjaXR5PSIuMTIiLz4gPHBhdGggZD0iTTI4MSAzMzAgQzI4NSAzMTYgMjk3IDMxNiAzMDEgMzMwIiBzdHJva2Utd2lkdGg9IjMiLz4gPHBhdGggZD0iTTE2MCAyNTAgQzEyMCAzMDAgMTI4IDM3MiAxNzAgMzkyIE0yNDAgMjUwIEMyODAgMzAwIDI3MiAzNzIgMjMwIDM5MiIvPiA8cGF0aCBkPSJNMTc2IDM2MCBDMTkwIDM3MiAyMTAgMzcyIDIyNCAzNjAiIHN0cm9rZS13aWR0aD0iMyIvPiA8cGF0aCBkPSJNMTIwIDQwNCBDMTYwIDM4MCAyNDAgMzgwIDI4MCA0MDQgQzI1MCA0MjAgMTUwIDQyMCAxMjAgNDA0IFoiIGZpbGw9IiM3YTRhMTIiIGZpbGwtb3BhY2l0eT0iLjA4Ii8+IDxwYXRoIGQ9Ik05NiA0MzAgQzEzMCA0MDQgMTcwIDQxOCAyMDAgNDM2IEMyMzAgNDE4IDI3MCA0MDQgMzA0IDQzMCBDMjYwIDQ1MiAxNDAgNDUyIDk2IDQzMCBaIi8+IDxwYXRoIGQ9Ik0xNTAgNDQwIEMxNzAgNDI4IDE4NiA0MzAgMjAwIDQzNiBDMjE0IDQzMCAyMzAgNDI4IDI1MCA0NDAiIHN0cm9rZS13aWR0aD0iMyIvPiA8L3N2Zz4=';
function wmHTML() { const h = S.shared.get('heading') || {}; const w = h.wm === undefined ? 'builtin' : h.wm; if (!w || w === 'none') return ''; return `<div class="wm"><img src="${w === 'builtin' ? GANESH : w}" alt=""></div>`; }
function fitsPage(html) { // পাতাটা সত্যিই A4-এর মধ্যে ধরছে কিনা মেপে দেখে
  let m = document.getElementById('pdfmeasure'); if (!m) { m = document.createElement('div'); m.id = 'pdfmeasure'; m.style.cssText = 'position:fixed;left:-20000px;top:0'; document.body.appendChild(m); }
  m.innerHTML = html.replace(/<div class="(pg[^"]*)">/, '<div class="$1" style="height:auto;min-height:842px">');
  const h = m.firstChild.scrollHeight; m.innerHTML = ''; return h <= 842;
}
function bandHTML(title, no, date, tag) {
  const h = heading();
  return `<div class="band"><div><div class="pc">${esc(h.company)}</div><div class="po">মালিক: ${esc(h.owner)}</div><div class="pa">${esc(h.addr)}</div>${h.gst ? `<div class="pa" style="opacity:.95;font-weight:600;letter-spacing:.5px">GSTIN: ${esc(h.gst)}</div>` : ''}</div>
<div class="doc"><div class="dt">${title}</div><div class="dn">নং ${bn(no)}</div><div class="dd">${fmtD(date)}</div>${tag ? `<div class="tag">${tag}</div>` : ''}</div></div><div class="accent"></div>`;
}
function contBand(label, no, page) { const h = heading(); return `<div class="band small"><div class="pc">${esc(h.company)}</div><div class="dd">${esc(label)} · বিল নং ${bn(no)} · পাতা ${bn(page)}</div></div><div class="accent"></div>`; }
const ib = (l, v) => `<div class="ib"><div class="l">${l}</div><div class="v">${v}</div></div>`;
function sigBlock() {
  const sig = (S.shared.get('heading') || {}).sig;
  return `<div class="sig"><div><div class="sp"></div><div class="sl">গাড়ির মালিকের সই</div></div><div><div class="sp">${sig ? `<img src="${sig}" alt="">` : ''}</div><div class="sl">কোম্পানির পক্ষে সই</div></div></div>`;
}
const footHTML = (kind, r, noQr) => `<div class="foot">${noQr ? '<div></div>' : vcStrip(kind, r)}${sigBlock()}</div><div class="bot"></div>`;
function tripPdfPages(t) {
  const n = net(t); const ss = tripSettlement(t);
  return [`<div class="pg">${bandHTML('ভাড়ার বিল', t.no, t.date, ss ? 'একসঙ্গে বিল নং ' + bn(ss.no) + '-এ ধরা' : '')}
<div class="body">
<div class="info">${ib('গাড়ির নম্বর', esc(t.vehicle))}${ib('গাড়ির মালিক', t.vOwner ? esc(t.vOwner) : '—')}${ib('যাত্রা', esc(t.from) + ' → ' + esc(t.to))}${ib('শর্টেজ (মাল বই অনুযায়ী)', t.shortage ? esc(t.shortage) : '—')}</div>
<table><thead><tr><th>বিবরণ</th><th class="r">টাকা</th></tr></thead><tbody>
<tr><td>ভাড়া</td><td class="r">${rs(t.freight)}</td></tr>
<tr><td>অ্যাডভান্স (বাদ)</td><td class="r">− ${rs(t.advance)}</td></tr>
<tr><td>শর্টেজের পেনাল্টি (বাদ)</td><td class="r">− ${rs(t.penalty)}</td></tr>
<tr class="tot"><td style="font-size:15px">বাকি পাওনা</td><td class="r" style="font-size:16px">${rs(n)}</td></tr>
</tbody></table>
<div class="words">কথায়: ${n < 0 ? 'ঋণাত্মক ' : ''}${words(n)} টাকা মাত্র</div>
</div>${footHTML('trip', t)}</div>`];
}
function chainOf(s) { // যে বিল থেকে হিসাব শেষবার শূন্য হয়েছিল, সেখান থেকে এই বিল পর্যন্ত
  const ss = settlementsOf(acctOfSet(s)); let i = ss.findIndex(x => x.id === s.id); if (i < 0) return [s];
  let k = i; while (k > 0 && Math.abs(num(ss[k - 1].carry)) > 0.5) k--; return ss.slice(k, i + 1);
}
function settlePdfPages(s) {
  const trips0 = (s.tripIds || []).map(id => S.trips.get(id)).filter(Boolean);
  const multi = new Set(trips0.map(t => t.vk)).size > 1;
  const trips = multi ? trips0.sort((a, b) => a.vk.localeCompare(b.vk) || byDate(a, b)) : trips0.sort(byDate);
  const rows = []; let n = 0;
  const groups = multi ? [...new Set(trips.map(t => t.vk))] : [null];
  groups.forEach(g => {
    const gt = g ? trips.filter(t => t.vk === g) : trips;
    gt.forEach(t => { n++; rows.push(`<tr><td>${bn(n)}</td><td>${fmtDs(t.date)}</td>${multi ? `<td style="white-space:nowrap">${esc(t.vehicle)}</td>` : ''}<td>${esc(t.from)}→${esc(t.to)}</td><td class="r">${inr(t.freight)}</td><td class="r">${inr(t.advance)}</td><td>${t.shortage ? esc(t.shortage) : '—'}</td><td class="r">${num(t.penalty) ? inr(t.penalty) : '—'}</td><td class="r"><b>${inr(net(t))}</b></td></tr>`); });
    if (g) rows.push(`<tr class="sub"><td colspan="8">${esc(vehicleLabel(g))} — ${bn(gt.length)}টা ভাড়া</td><td class="r">${inr(gt.reduce((a, t) => a + net(t), 0))}</td></tr>`);
  });
  const sumF = trips.reduce((a, t) => a + num(t.freight), 0), sumA = trips.reduce((a, t) => a + num(t.advance), 0), sumP = trips.reduce((a, t) => a + num(t.penalty), 0);
  const totRow = `<tr class="tot"><td colspan="${multi ? 4 : 3}">মোট</td><td class="r">${inr(sumF)}</td><td class="r">${inr(sumA)}</td><td></td><td class="r">${inr(sumP)}</td><td class="r">${inr(s.tripsTotal)}</td></tr>`;
  const thead = `<thead><tr><th>ক্রম</th><th>তারিখ</th>${multi ? '<th>গাড়ি</th>' : ''}<th>যাত্রা</th><th class="r">ভাড়া</th><th class="r">অ্যাডভান্স</th><th>শর্টেজ</th><th class="r">পেনাল্টি</th><th class="r">পাওনা</th></tr></thead>`;
  const st = statusOf(s.carry); const prev = num(s.prevDue); const isO = s.acct && s.acct.startsWith('O:');
  const chain = chainOf(s); const opening = num(chain[0].prevDue);
  const earlierBills = chain.slice(0, -1).reduce((a, x) => a + num(x.tripsTotal), 0);
  const totalDue = opening + earlierBills + num(s.tripsTotal); const pays = chain.filter(x => num(x.paid)); const totalPaid = pays.reduce((a, x) => a + num(x.paid), 0);
  const payTable = `<table class="t pay"><thead><tr><th>টাকা দেওয়ার তারিখ</th><th>বিল নং</th><th class="r">টাকা</th></tr></thead><tbody>
${pays.map(x => `<tr><td>${fmtD(x.date)}</td><td>${bn(x.no)}</td><td class="r">${rs(x.paid)}</td></tr>`).join('') || '<tr><td colspan="3">এখনও কোনো টাকা দেওয়া হয়নি</td></tr>'}
<tr class="tot"><td colspan="2">মোট দেওয়া</td><td class="r">${rs(totalPaid)}</td></tr></tbody></table>`;
  const summary = `<div class="sumc">
${opening ? `<div class="ln"><span>${opening > 0 ? 'আগের বাকি' : 'আগে বেশি দেওয়া (বাদ)'}</span><span>${opening > 0 ? '' : '− '}${rs(Math.abs(opening))}</span></div>` : ''}
${earlierBills ? `<div class="ln"><span>আগের বিলের পাওনা${chain.length > 2 ? ` (নং ${bn(chain[0].no)}–${bn(chain[chain.length - 2].no)})` : ` (নং ${bn(chain[0].no)})`}</span><span>${rs(earlierBills)}</span></div>` : ''}
${trips.length ? `<div class="ln"><span>${earlierBills || opening ? 'এই বিলের পাওনা' : 'এবারের পাওনা'}</span><span>${rs(s.tripsTotal)}</span></div>` : ''}
<div class="ln" style="font-weight:700"><span>মোট পাওনা</span><span>${rs(totalDue)}</span></div>
<div class="ln"><span>মোট দেওয়া</span><span>− ${rs(totalPaid)}</span></div>
<div class="ln big${st.cls === 'g' ? ' ok' : ''}"><span>${st.cls === 'g' ? '✓ সব পরিশোধ' : st.text}</span><span>${st.cls === 'g' ? rs(0) : rs(Math.abs(s.carry))}</span></div></div>`;
  const words1 = num(s.carry) > 0.5 ? `<div class="words" style="text-align:right">বাকি কথায়: ${words(s.carry)} টাকা মাত্র</div>` : '';
  const info = `<div class="info">${isO ? ib('গাড়ির মালিক', esc(s.vOwner) + (s.ownerPhone ? ' · ' + esc(s.ownerPhone) : '')) + ib('গাড়ি', esc(s.vehicle)) : ib('গাড়ির নম্বর', esc(s.vehicle)) + ib('গাড়ির মালিক', s.vOwner ? esc(s.vOwner) : '—')}${ib('সময়', s.from ? fmtD(s.from) + ' থেকে ' + fmtD(s.to) : '—')}${ib('মোট ভাড়া', bn(trips.length) + 'টা')}</div>`;
  const tag = num(s.carry) <= 0.5 ? '✓ পরিশোধিত' : '';
  const label = isO ? s.vOwner : s.vehicle;
  const pages = [];
  const tail = `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px"><div style="width:250px;flex:none">${payTable}</div>${summary}</div>` + words1;
  if (!trips.length) { pages.push(`<div class="pg">${bandHTML('একসঙ্গে বিল', s.no, s.date, tag)}<div class="body">${info}${tail}</div>${footHTML('settle', s)}</div>`); return pages; }
  const all = rows.concat([totRow]); let i = 0, page = 1;
  const build = (pg, chunk, withTail) => `<div class="pg">${pg === 1 ? bandHTML('একসঙ্গে বিল', s.no, s.date, tag) : contBand(label, s.no, pg)}<div class="body">${pg === 1 ? info : ''}<table class="t">${thead}<tbody>${chunk.join('')}</tbody></table>${withTail ? tail : ''}</div>${withTail ? footHTML('settle', s) : `<div class="foot">${vcStrip('settle', s)}<div class="words">পরের পাতায় চলবে →</div></div><div class="bot"></div>`}</div>`;
  while (i < all.length) {
    let n = 1; while (i + n < all.length && fitsPage(build(page, all.slice(i, i + n + 1), false))) n++;
    let chunk = all.slice(i, i + n); const last = i + n >= all.length;
    if (last && fitsPage(build(page, chunk, true))) { pages.push(build(page, chunk, true)); break; }
    if (last) { // শেষ পাতায় হিসাব না ধরলে কয়েকটা লাইন পরের পাতায় পাঠাই, যাতে হিসাব একা না পড়ে
      let m = chunk.length; while (m > 1 && !fitsPage(build(page + 1, chunk.slice(m - 1), true))) m--;
      const keep = Math.max(1, Math.min(chunk.length - 3, m - 1)); // পরের পাতায় অন্তত ৩টা লাইন যাক
      pages.push(build(page, chunk.slice(0, keep), false)); i += keep; page++; continue;
    }
    pages.push(build(page, chunk, false)); i += n; page++;
  }
  return pages;
}
const tripFile = t => `Bill-${t.no}_${t.vk}_${t.date}.pdf`;
const settleFile = s => `${(s.vks || []).length > 1 ? 'Malik-' + (s.ownerPhone || s.vk) : s.vk}_${s.from || s.date}_to_${s.to || s.date}.pdf`;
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
      const rec = S[job.kind === 'trip' ? 'trips' : job.kind === 'robill' ? 'robills' : 'settlements'].get(job.id);
      if (rec && !rec.deleted && job.kind === 'robill') {
        const ro = S.ros.get(rec.roId) || {}; const C = roCalc(ro, (rec.loadIds || []).map(id => S.loads.get(id)).filter(l => l && !l.deleted));
        const blob = await makePdf(roBillPages(rec));
        const j = await api('mail', { subject: `Freight Bill ${rec.no} · ${partyName(ro.partyId)} · RO ${ro.roNo} · ${job.note}`, body: `RO: ${ro.roNo}\nপার্টি: ${partyName(ro.partyId)}\nগাড়ি: ${(rec.loadIds || []).length}টা\nদেয়: ${rs(C.payable)}\n\n${job.note}`, filename: roBillFile(rec) + '.pdf', pdf: await blobToB64(blob) });
        ok = !!j.ok;
      } else if (rec && !rec.deleted) {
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
  for (const store of ['trips', 'settlements', 'robills']) {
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
function refreshView() { if (/^(home|ledger|trip|bill|ros|ro\/|robill|parties|party\/)/.test(curRoute) || curRoute === '') route(); else if (/^settings/.test(curRoute)) loadDevices(); }
function nav(n) { document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.n === n)); }
function route() {
  const vm = location.hash.match(/^#verify=([^&]+)(?:&a=([\d-]+))?/);
  if (vm) { history.replaceState(null, '', location.pathname + '#verify?c=' + encodeURIComponent(decodeURIComponent(vm[1])) + (vm[2] ? '&a=' + vm[2] : '')); }
  const h = location.hash.slice(1) || 'ros'; curRoute = h;
  const [path, qs] = h.split('?'); const [p0, p1] = path.split('/'); const q = new URLSearchParams(qs || '');
  if (p0 !== 'verify') stopScan();
  $('#coName').textContent = heading().company; fillLists(); updSync();
  if (!cfg.name && p0 === 'verify') { setTitle('বিল যাচাই'); $('#nav').style.display = 'none'; view().innerHTML = '<div class="center card warn"><div style="font-size:18px;font-weight:700">এই বিল যাচাই করা যায় শুধু ট্রান্সপোর্ট মালিকের অ্যাপে</div><div>বিলটা মালিক বা তাঁর ম্যানেজারকে দেখান, তাঁরা স্ক্যান করে আসল কিনা বলে দেবেন।</div></div>'; return; }
  if (!cfg.name) return scrName();
  if (cfg.role === 'pending') return scrPending();
  if (cfg.role === 'removed' || cfg.role === 'rejected') return scrRemoved();
  $('#nav').style.display = '';
  window.scrollTo(0, 0);
  switch (p0) {
    case 'new': nav('home'); if (q.get('v')) q.set('a', 'V:' + q.get('v')); return scrForm(null, q);
    case 'edit': nav('home'); return scrForm(S.trips.get(p1));
    case 'trip': nav('home'); return scrTrip(S.trips.get(p1));
    case 'ledger': nav('ledger'); return scrLedger(acctFromQ(q), q.get('m') || '');
    case 'settle': nav('settle'); return scrSettle(acctFromQ(q));
    case 'bill': nav('settle'); return scrBill(S.settlements.get(p1));
    case 'settings': nav('settings'); return scrSettings();
    case 'verify': nav('verify'); return scrVerify(q.get('c') || '', q.get('a') || '');
    case 'ros': nav('ros'); return scrRoList();
    case 'ronew': nav('ros'); return scrRoForm(null);
    case 'roedit': nav('ros'); return scrRoForm(S.ros.get(p1));
    case 'ro': nav('ros'); return scrRo(S.ros.get(p1));
    case 'load': nav('ros'); return scrLoadForm(null, q);
    case 'loadedit': nav('ros'); return scrLoadForm(S.loads.get(p1), q);
    case 'robill': nav('ros'); return scrRoBill(S.robills.get(p1));
    case 'parties': nav('ros'); return scrParties();
    case 'rpay': nav('ros'); return p1 === 'new' ? scrPayForm(null, q) : scrPayForm(S.rpays.get(p1), q);
    case 'party': nav('ros'); return p1 === 'new' ? scrParty(null, q) : scrParty(S.parties.get(p1), q);
    default: nav('home'); return scrHome(q.get('s') || '', q.get('m') || '');
  }
}

/* ---------- বিল যাচাই ---------- */
function findByCode(code) {
  const c = vcNorm(code); if (c.length !== 8) return null;
  for (const t of S.trips.values()) if (vcOf(t.id) === c) return { kind: 'trip', r: t };
  for (const x of S.settlements.values()) if (vcOf(x.id) === c) return { kind: 'settle', r: x };
  for (const x of S.robills.values()) if (vcOf(x.id) === c) return { kind: 'robill', r: x };
  return null;
}
function verdict(code, aKey) {
  const f = findByCode(code);
  const head = (ok, t) => `<div style="font-size:20px;font-weight:700;color:${ok ? 'var(--green)' : 'var(--red)'}">${ok ? '✓' : '✗'} ${t}</div>`;
  const claim = (ok, t) => `<div style="border-radius:10px;padding:10px 12px;font-weight:700;font-size:16px;color:#fff;background:${ok ? 'var(--green)' : 'var(--red)'}">${t}</div>`;
  const card = (ok, inner) => `<div class="card ${ok ? 'bd-g' : 'bd-r'}" style="gap:8px">${inner}</div>`;
  const lines = a => a.map(l => `<div style="font-size:15px">${l}</div>`).join('');
  if (!f) return card(false, head(false, 'নকল বিল — এই নম্বরের কোনো বিল আমাদের খাতায় নেই') + '<div>নম্বরটা ঠিক টাইপ হয়েছে কিনা একবার দেখে নিন।</div>');
  const { kind, r } = f; if (kind === 'robill') return roVerdict(r, aKey); const out = [];
  const mism = aKey && aKey !== amtKey(kind, r);
  if (kind === 'trip') out.push(`বিল নং <b>${bn(r.no)}</b> · ${fmtD(r.date)} · <b>${esc(r.vehicle)}</b>`, `${esc(r.from)} → ${esc(r.to)}`, `ভাড়া ${rs(r.freight)} · অ্যাডভান্স ${rs(r.advance)} · পেনাল্টি ${rs(r.penalty)}`, `<b>আসল বাকি পাওনা: ${rs(net(r))}</b>`);
  else out.push(`একসঙ্গে বিল নং <b>${bn(r.no)}</b> · ${fmtD(r.date)} · <b>${esc(r.vehicle)}</b>`, `${r.from ? fmtD(r.from) + ' থেকে ' + fmtD(r.to) + ' · ' : ''}${bn((r.tripIds || []).length)}টা ভাড়া`, `<b>আসল হিসাব: মোট পাওনা ${rs(r.total)} · দেওয়া ${rs(r.paid)} · ${statusOf(r.carry).cls === 'g' ? 'সব মিটে গেছে' : statusOf(r.carry).text + ' ' + rs(Math.abs(r.carry))}</b>`);
  if (r.deleted) return card(false, head(false, 'বাতিল বিল') + lines(out) + claim(false, 'এই বিল বাতিল করা হয়েছে — এটা দেখিয়ে টাকা চাওয়া যাবে না'));
  if (mism) return card(false, head(false, 'কারচুপি করা বিল — QR-এর টাকা আসল খাতার সঙ্গে মিলছে না') + lines(out) + claim(false, 'ওপরের আসল টাকাই ঠিক'));
  let c;
  if (kind === 'trip') {
    const s = tripSettlement(r);
    c = s ? claim(false, `এই ভাড়া একসঙ্গে বিল নং ${bn(s.no)}-এ (${fmtD(s.date)}) ধরা হয়ে গেছে — আলাদা করে আর টাকা চাওয়া যাবে না`) : claim(true, `এই ভাড়ার এখনও বিল হয়নি · পাওনা ${rs(net(r))}`);
  } else {
    const later = laterSettlement(r);
    if (later) c = claim(false, `পুরনো বিল — এর পরে বিল নং ${bn(later.no)} (${fmtD(later.date)}) হয়েছে, বাকি টাকা সেখানে ধরা আছে। এই কাগজ দেখিয়ে আর টাকা চাওয়া যাবে না।`) + `<div>এখন এই খাতার আসল হিসাব: <b>${statusOf(later.carry).cls === 'g' ? 'সব মিটে গেছে' : statusOf(later.carry).text + ' ' + rs(Math.abs(later.carry))}</b></div>`;
    else if (num(r.carry) <= 0.5) c = claim(false, 'পরিশোধিত — এই বিলের আর কোনো টাকা পাওনা নেই');
    else c = claim(true, `এটাই সবশেষ বিল · এখনও সত্যিই বাকি ${rs(r.carry)}`);
  }
  return card(true, head(true, 'আসল বিল') + lines(out) + c + '<div class="mut">কাগজে ছাপা টাকা ওপরের আসল টাকার সঙ্গে মিলিয়ে নিন।</div>');
}
let scanStream = null;
function stopScan() { if (scanStream) { scanStream.getTracks().forEach(t => t.stop()); scanStream = null; } }
function scrVerify(code, aKey) {
  setTitle('বিল যাচাই'); stopScan();
  const noBook = !cfg.scriptUrl && !S.trips.size && !S.settlements.size && !S.robills.size;
  view().innerHTML = `<div class="mut">গাড়ির মালিক কোনো বিল দেখিয়ে টাকা চাইলে এখানে যাচাই করুন। অ্যাপ কাগজের লেখা নয়, নিজের খাতার আসল রেকর্ড দেখায়।</div>
<button class="btn p" id="scan">📷 QR স্ক্যান করুন</button>
<div id="cam" style="display:none;flex-direction:column;gap:8px"><video id="vid" playsinline muted style="width:100%;border-radius:12px;background:#000"></video><button class="btn" id="stop">ক্যামেরা বন্ধ করুন</button></div>
<label class="f" for="vc">অথবা বিলে ছাপা যাচাই নম্বর লিখুন<input class="i" id="vc" value="${esc(code)}" placeholder="যেমন TB-7K3Q-9M2X" autocapitalize="characters" style="font-weight:700;letter-spacing:1px"></label>
<button class="btn" id="chk">যাচাই করুন</button>
<div id="vres">${noBook ? '<div class="card warn">এই ফোনে কোনো খাতা নেই। বিল যাচাই করা যায় শুধু ট্রান্সপোর্ট মালিক বা তাঁর অনুমতি পাওয়া ফোনে।</div>' : code ? verdict(code, aKey) : ''}</div>`;
  const run = (c, a) => { $('#vres').innerHTML = noBook ? $('#vres').innerHTML : verdict(c, a); };
  $('#chk').onclick = () => run($('#vc').value, '');
  $('#vc').onkeydown = e => { if (e.key === 'Enter') run($('#vc').value, ''); };
  const scan = $('#scan');
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices) { scan.disabled = true; scan.textContent = 'এই ফোন/ব্রাউজারে স্ক্যান হয় না — নম্বর লিখুন'; }
  scan.onclick = async () => {
    try {
      const det = new BarcodeDetector({ formats: ['qr_code'] });
      scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      const v = $('#vid'); v.srcObject = scanStream; await v.play(); $('#cam').style.display = 'flex';
      const loop = async () => {
        if (!scanStream) return;
        try { const codes = await det.detect(v); if (codes.length) { const raw = codes[0].rawValue; stopScan(); $('#cam').style.display = 'none';
          const m = raw.match(/#verify=([^&]+)(?:&a=([\d-]+))?/); const c = m ? decodeURIComponent(m[1]) : raw; $('#vc').value = c; run(c, m && m[2] ? m[2] : ''); return; } } catch (e) {}
        requestAnimationFrame(loop);
      }; loop();
    } catch (e) { toast('ক্যামেরা চালু হয়নি — নম্বর লিখে যাচাই করুন'); stopScan(); }
  };
  $('#stop').onclick = () => { stopScan(); $('#cam').style.display = 'none'; };
}
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#verify')) stopScan(); });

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
const curYM = () => today().slice(0, 7);
function addMonth(ym, d) { const [y, m] = ym.split('-').map(Number); const t = new Date(y, m - 1 + d, 1); return t.getFullYear() + '-' + pad(t.getMonth() + 1); }
function monthBar(ym, target) {
  const latest = [curYM()].concat(live('trips').map(t => (t.date || '').slice(0, 7))).sort().pop();
  const prev = addMonth(ym, -1), next = addMonth(ym, 1); const canNext = next <= latest;
  const months = [...new Set(live('trips').map(t => (t.date || '').slice(0, 7)).filter(Boolean).concat([curYM()]))].sort().reverse();
  return `<div class="card" style="flex-direction:row;align-items:center;justify-content:space-between;padding:6px 8px">
<a class="btn s" href="#${target}?m=${prev}" aria-label="আগের মাস" style="min-width:48px">◀</a>
<label for="mSel" style="flex:1;text-align:center"><select class="i" id="mSel" style="border:none;font-weight:700;font-size:18px;text-align:center;text-align-last:center;background:transparent;min-height:40px">${months.map(m => `<option value="${m}" ${m === ym ? 'selected' : ''}>${monthName(m)}${m === curYM() ? ' (এই মাস)' : ''}</option>`).join('')}${months.includes(ym) ? '' : `<option value="${ym}" selected>${monthName(ym)}</option>`}</select></label>
<a class="btn s" href="${canNext ? `#${target}?m=${next}` : '#' + target + '?m=' + ym}" aria-label="পরের মাস" style="min-width:48px${canNext ? '' : ';opacity:.35;pointer-events:none'}">▶</a></div>`;
}
function bindMonthBar(target) { const el = $('#mSel'); if (el) el.onchange = () => { location.hash = `#${target}?m=${el.value}`; }; }
function scrHome(s, ym) {
  setTitle('ভাড়ার তালিকা');
  const st = settledIds(); const key = s.trim().toLowerCase(); const keyV = vkey(s);
  const banner = isOwner() && pendingNames.length ? `<a class="card warn" href="#settings" style="text-decoration:none;color:inherit"><b>${pendingNames.map(esc).join(', ')} যুক্ত হতে চান</b><span class="mut">অনুমতি দিতে বা না দিতে এখানে চাপুন</span></a>` : '';
  const search = `<label class="f" for="q">সব মাসে খুঁজুন (গাড়ি নম্বর, জায়গা বা মালিকের নাম)<input class="i" id="q" value="${esc(s)}" list="dlVeh"></label>`;
  let body;
  if (key) {
    let ts = live('trips').sort((a, b) => byDate(b, a)).filter(t => (keyV && t.vk.includes(keyV)) || (t.from || '').toLowerCase().includes(key) || (t.to || '').toLowerCase().includes(key) || (t.vOwner || '').toLowerCase().includes(key));
    const shown = ts.slice(0, 150);
    body = shown.length ? `<div class="mut">${bn(ts.length)}টা ভাড়া পাওয়া গেছে</div><div class="list">${shown.map(t => tripRow(t, st.has(t.id))).join('')}</div>` : '<div class="card">কিছু পাওয়া যায়নি।</div>';
  } else {
    ym = ym || curYM();
    const ts = live('trips').filter(t => (t.date || '').startsWith(ym)).sort((a, b) => byDate(b, a));
    const tot = ts.reduce((x, t) => x + net(t), 0), fr = ts.reduce((x, t) => x + num(t.freight), 0), open = ts.filter(t => !st.has(t.id));
    const vcount = new Set(ts.map(t => t.vk)).size;
    const days = {}; ts.forEach(t => (days[t.date] = days[t.date] || []).push(t));
    body = monthBar(ym, 'home') + (ts.length ? `<div class="card sum" style="gap:4px;font-size:14px">
<div><span>ভাড়া</span><b>${bn(ts.length)}টা · ${bn(vcount)}টা গাড়ি</b></div>
<div><span>মোট ভাড়ার টাকা</span><span>${rs(fr)}</span></div>
<div class="tot"><span>মোট পাওনা (অ্যাডভান্স ও পেনাল্টি বাদে)</span><span>${rs(tot)}</span></div>
<div style="color:${open.length ? 'var(--red)' : 'var(--green)'};font-weight:600"><span>${open.length ? `বিল হয়নি ${bn(open.length)}টা ভাড়া` : '✓ এই মাসের সব ভাড়ার বিল হয়ে গেছে'}</span><span>${open.length ? rs(open.reduce((x, t) => x + net(t), 0)) : ''}</span></div></div>
${Object.keys(days).sort().reverse().map(d => `<div class="sec" style="margin-top:2px">${fmtD(d)} · ${bn(days[d].length)}টা</div><div class="list">${days[d].map(t => tripRow(t, st.has(t.id))).join('')}</div>`).join('')}`
      : `<div class="card">${monthName(ym)}-এ কোনো ভাড়া লেখা হয়নি।${ym === curYM() && !live('trips').length ? ' উপরের বোতাম চেপে প্রথম ভাড়াটা লিখুন।' : ''}</div>`);
  }
  view().innerHTML = banner + `<a class="btn o" href="#new">+ নতুন ভাড়া লিখুন</a>` + (key ? search + body : body + search);
  bindMonthBar('home');
  let tm; $('#q').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { history.replaceState(null, '', '#home?s=' + encodeURIComponent(e.target.value)); const pos = e.target.selectionStart; scrHome(e.target.value, ym); const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos); }, 350); };
}

const FIELDS = [['vehicle', 'গাড়ির নম্বর'], ['vOwner', 'গাড়ির মালিক'], ['from', 'কোথা থেকে'], ['to', 'কোথায়'], ['date', 'তারিখ'], ['freight', 'ভাড়া', 1], ['advance', 'অ্যাডভান্স', 1], ['shortage', 'শর্টেজ'], ['penalty', 'শর্টেজের পেনাল্টি', 1]];
const showVal = (k, v, money) => money ? rs(v) : k === 'date' ? fmtD(v) : (v || '—');
function scrForm(t, q) {
  const isNew = !t; if (!isNew && t.deleted) t = null;
  if (!isNew && !t) { view().innerHTML = '<div class="card">বিলটা পাওয়া যায়নি।</div>'; return; }
  const d = t || { vehicle: q && q.get('v') ? vehicleLabel(q.get('v')) : '', vOwner: '', from: '', to: '', date: today(), freight: '', advance: '', shortage: '', penalty: '' };
  if (isNew && q && q.get('a') && q.get('a').startsWith('V:')) d.vehicle = vehicleLabel(q.get('a').slice(2));
  const vRec = S.vehicles.get(vkey(d.vehicle)); const oRec = vRec && vRec.ownerId ? S.vehicles.get(vRec.ownerId) : null;
  if (isNew && oRec) d.vOwner = oRec.name; else if (isNew && vRec) d.vOwner = vRec.ownerName || '';
  if (isNew && q && q.get('a') && q.get('a').startsWith('O:')) { const o = S.vehicles.get(q.get('a')); if (o) d.vOwner = o.name; }
  const dPhone = oRec ? oRec.phone || '' : (isNew && q && q.get('a') && S.vehicles.get(q.get('a')) ? S.vehicles.get(q.get('a')).phone || '' : '');
  setTitle(isNew ? 'নতুন বিল' : `বিল ${bn(t.no)} বদলান`);
  const val = x => esc(x === 0 ? '0' : x ?? '');
  view().innerHTML = `<div class="mut">${isNew ? `বিল নং ${bn(nextNo('trips'))} · লিখছেন: ${esc(cfg.name)}` : `বদলাচ্ছেন: ${esc(cfg.name)} — যা বদলাবেন সব রেকর্ড থাকবে`}</div>
<div class="wide2"><div style="display:flex;flex-direction:column;gap:14px">
<div class="sec">গাড়ি</div>
<label class="f" for="fv">গাড়ির নম্বর<input class="i" id="fv" list="dlVeh" value="${val(d.vehicle)}" autocapitalize="characters" placeholder="যেমন WB 15 A 1234"></label>
<div class="g2"><label class="f" for="fo">গাড়ির মালিকের নাম (ঐচ্ছিক)<input class="i" id="fo" list="dlOwner" value="${val(d.vOwner)}" placeholder="না লিখলেও চলবে"></label><label class="f" for="fph">মালিকের ফোন (ঐচ্ছিক)<input class="i" id="fph" inputmode="tel" value="${val(dPhone)}"></label></div>
<div class="mut" style="margin-top:-8px">একই মালিকের কয়েকটা গাড়ি হলে নাম আর ফোন একই দিন — তাহলে সব গাড়ির বিল একসঙ্গে করা যাবে।</div>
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
  $('#fv').onchange = () => { const v = S.vehicles.get(vkey($('#fv').value)); if (!v) return; const o = v.ownerId ? S.vehicles.get(v.ownerId) : null; if (!$('#fo').value) $('#fo').value = o ? o.name : v.ownerName || ''; if (!$('#fph').value && o) $('#fph').value = o.phone || ''; };
  $('#fo').onchange = () => { const os = ownersLive().filter(o => normName(o.name) === normName($('#fo').value)); if (os.length === 1 && !$('#fph').value) $('#fph').value = os[0].phone || ''; };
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
    const ownerId = nv.vOwner ? await upsertOwner(nv.vOwner, $('#fph').value) : (v && v.ownerId) || '';
    if (!v || v.number !== nv.vehicle || (nv.vOwner && v.ownerName !== nv.vOwner) || (ownerId && v.ownerId !== ownerId)) await save('vehicles', { ...(v || { id: vk, whatsapp: '' }), id: vk, number: nv.vehicle, ownerName: nv.vOwner || (v && v.ownerName) || '', ownerId });
    await queueMail('trip', rec.id, isNew ? `লিখেছেন ${cfg.name}` : `বদলেছেন ${cfg.name}`);
    toast(isNew ? 'সেভ হয়েছে' : 'বদল সেভ হয়েছে'); location.hash = '#trip/' + rec.id;
  };
}

async function upsertOwner(name, phone) {
  const n = name.trim(), p = phone10(phone || '');
  let o = p ? ownersLive().find(o => o.phone === p) : null;
  if (!o) o = ownersLive().find(o => normName(o.name) === normName(n) && (!o.phone || !p || o.phone === p));
  if (o) { if ((p && o.phone !== p) || o.name !== n) await save('vehicles', { ...o, name: n, phone: p || o.phone || '' }); return o.id; }
  const id = 'O:' + (p ? 'P' + p : 'N' + normName(n).replace(/\s/g, '_'));
  await save('vehicles', { id, kind: 'owner', name: n, phone: p }); return id;
}

function scrTrip(t) {
  if (!t || t.deleted) { setTitle('বিল'); view().innerHTML = '<div class="card">বিলটা পাওয়া যায়নি বা বাতিল করা হয়েছে।</div><a class="btn" href="#home">তালিকায় ফিরুন</a>'; return; }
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
<a class="btn" href="#ledger?a=${encodeURIComponent(acctOfVk(t.vk))}">${acctOfVk(t.vk).startsWith('O:') ? 'এই মালিকের খাতা দেখুন' : 'এই গাড়ির খাতা দেখুন'}</a>
${!isOwner() ? '<div class="mut">বিল মোছা শুধু মালিক করতে পারেন।</div>' : settled ? (() => { const ss = tripSettlement(t); return `<div class="card warn"><b>🗑 এই বিল এখন মোছা যাবে না</b><div>এই ভাড়া একসঙ্গে বিল নং ${bn(ss.no)}-এ ধরা আছে। মুছতে চাইলে আগে <a href="#bill/${ss.id}">সেই একসঙ্গে বিলটা</a> মুছুন।</div></div>`; })() : '<button class="btn d" id="del">🗑 বিলটা মুছুন</button><div class="mut">মোছা বিল তালিকা থেকে সরে যায়, কিন্তু কে কবে মুছেছে সেই রেকর্ড থাকে — যাচাই করলে "বাতিল" দেখায়।</div>'}
</div><div style="display:flex;flex-direction:column;gap:10px"><div class="sec">কে লিখেছে, কে বদলেছে</div><div class="mut">এটা শুধু অ্যাপে দেখা যায়, PDF-এ যায় না।</div><div class="card" style="gap:12px">${hist || '<div class="mut">কোনো রেকর্ড নেই</div>'}</div></div></div>`;
  let blob = null; const name = tripFile(t);
  makePdf(tripPdfPages(t)).then(b => { blob = b; const sh = $('#sh'); if (sh) { sh.disabled = false; sh.textContent = 'PDF → WhatsApp'; } }).catch(() => { const sh = $('#sh'); if (sh) sh.textContent = 'PDF তৈরি হয়নি'; });
  $('#sh').onclick = () => { const w = waRec(acctOfVk(t.vk)) || {}; blob && shareFile(blob, name, w.whatsapp || w.phone || v.whatsapp); };
  $('#dl').onclick = async () => download(blob || await makePdf(tripPdfPages(t)), name);
  const del = $('#del'); if (del) del.onclick = async () => {
    if (!twiceSure(t.no, 'ভাড়ার')) return;
    const r = { ...t, deleted: true, history: (t.history || []).concat([{ at: Date.now(), by: cfg.name, kind: 'del' }]) }; await save('trips', r); toast('বিল মুছে ফেলা হয়েছে'); location.hash = '#home';
  };
}

function vehPicker(cur) {
  return `<label class="f" for="vp">গাড়ির নম্বর বা মালিকের নাম দিন<input class="i" id="vp" list="dlAcct" value="${esc(cur ? (cur.startsWith('O:') && S.vehicles.get(cur) ? ownerLabel(S.vehicles.get(cur)) : acctLabel(cur)) : '')}" style="font-weight:600;font-size:17px"></label>`;
}
function bindVehPicker(target) { const el = $('#vp'); const go = () => { const a = resolveAcct(el.value); if (a) location.hash = `#${target}?a=${encodeURIComponent(a)}`; }; el.onchange = go; el.onkeydown = e => { if (e.key === 'Enter') go(); }; }
const acctFromQ = q => q.get('a') || (q.get('v') ? acctOfVk(q.get('v')) : '');
function dueOf(a, st) { st = st || settledIds(); return carryOf(a) + tripsOf(a).filter(t => !st.has(t.id)).reduce((x, t) => x + net(t), 0); }

function scrLedgerMonth(ym) {
  ym = ym || curYM(); const st = settledIds();
  const accts = ownersLive().map(o => o.id).concat(vehiclesLive().filter(v => !acctOfVk(v.id).startsWith('O:')).map(v => 'V:' + v.id));
  const row = (x, mt) => { const due = dueOf(x, st); const s = statusOf(due); const isO = x.startsWith('O:'); const o = isO ? S.vehicles.get(x) : null; const vs = acctVehicles(x);
    const sub = mt.length ? `${bn(mt.length)}টা ভাড়া · পাওনা ${rs(mt.reduce((q, t) => q + net(t), 0))}${mt.some(t => !st.has(t.id)) ? ` · <span style="color:var(--red)">বিল হয়নি ${bn(mt.filter(t => !st.has(t.id)).length)}টা</span>` : ''}` : (isO ? bn(vs.length) + 'টা গাড়ি' : 'এই মাসে ভাড়া নেই');
    return `<a class="item" href="#ledger?a=${encodeURIComponent(x)}"><span style="display:flex;flex-direction:column"><b>${esc(acctLabel(x))}${o && o.phone ? `<span class="mut" style="font-weight:400"> · ${esc(o.phone)}</span>` : ''}</b>${isO ? `<span class="mut">${vs.map(v => esc(vehicleLabel(v))).join(', ')}</span>` : ''}<span class="mut">${sub}</span></span><span class="chip ${s.cls}">${s.cls === 'g' ? '✓ মিটে গেছে' : s.text + ' ' + rs(Math.abs(due))}</span></a>`; };
  const withTrips = [], dueOnly = [];
  accts.forEach(x => { const mt = tripsOf(x).filter(t => (t.date || '').startsWith(ym)); if (mt.length) withTrips.push([x, mt]); else if (Math.abs(dueOf(x, st)) > 0.5) dueOnly.push([x, mt]); });
  withTrips.sort((p, q) => acctLabel(p[0]).localeCompare(acctLabel(q[0])));
  view().innerHTML = monthBar(ym, 'ledger') + `<div class="sec">${monthName(ym)}-এ যাদের ভাড়া হয়েছে (${bn(withTrips.length)})</div><div class="list">${withTrips.map(([x, mt]) => row(x, mt)).join('') || '<div class="item mut">এই মাসে কোনো ভাড়া নেই</div>'}</div>
${dueOnly.length ? `<div class="sec">এই মাসে ভাড়া নেই, কিন্তু হিসাব বাকি</div><div class="list">${dueOnly.map(([x, mt]) => row(x, mt)).join('')}</div>` : ''}
${vehPicker(null)}<div class="mut">ডানদিকের রঙ: পুরো হিসাব মিলিয়ে এখন কত বাকি। নাম চাপলে তাঁর সব মাসের খাতা খুলবে।</div>`;
  bindMonthBar('ledger'); bindVehPicker('ledger');
}
function scrLedger(a, ym) {
  setTitle('গাড়ির খাতা');
  const st = settledIds();
  if (!a) return scrLedgerMonth(ym);
  const isO = a.startsWith('O:'); const o = isO ? S.vehicles.get(a) : null; const vs = acctVehicles(a);
  const ts = tripsOf(a); const ss = settlementsOf(a);
  const unsettled = ts.filter(t => !st.has(t.id)); const unsTotal = unsettled.reduce((x, t) => x + net(t), 0); const carry = carryOf(a); const due = carry + unsTotal; const s = statusOf(due);
  const months = {}; ts.forEach(t => { const ym = t.date.slice(0, 7); (months[ym] = months[ym] || []).push(t); });
  const mHtml = Object.keys(months).sort().reverse().map(ym => {
    const list = months[ym]; const tot = list.reduce((x, t) => x + net(t), 0); const open = list.filter(t => !st.has(t.id));
    return `<div class="card ${open.length ? 'bd-r' : 'bd-g'}"><div class="row"><b style="font-size:17px">${monthName(ym)}</b>${open.length ? `<span class="chip r blink">বিল বাকি ${bn(open.length)}টা</span>` : '<span class="chip g">✓ সব বিল হয়েছে</span>'}</div>
<div class="mut">${bn(list.length)}টা ভাড়া · মোট পাওনা ${rs(tot)}</div>
<div class="list" style="border:none">${list.slice().reverse().map(t => tripRow(t, st.has(t.id))).join('')}</div></div>`;
  }).join('');
  const vehRows = isO ? `<div class="mut">${bn(vs.length)}টা গাড়ি: ${vs.map(v => { const n = unsettled.filter(t => t.vk === v).length; return `<b>${esc(vehicleLabel(v))}</b>${n ? ` (বিল বাকি ${bn(n)}টা)` : ''}`; }).join(' · ')}</div>` : (S.vehicles.get(vs[0]) || {}).ownerName ? `<div class="mut">মালিক: ${esc(S.vehicles.get(vs[0]).ownerName)}</div>` : '';
  view().innerHTML = vehPicker(a) + `<div class="card ${s.cls === 'g' ? 'bd-g' : 'bd-r'}">
<div class="row"><b style="font-size:18px">${esc(acctLabel(a))}${o && o.phone ? `<span class="mut" style="font-weight:400"> · ${esc(o.phone)}</span>` : ''}</b><span class="chip ${s.cls}${s.blink ? ' blink' : ''}">${s.cls === 'g' ? '✓ সব মিটে গেছে' : s.text + ' ' + rs(Math.abs(due))}</span></div>
${vehRows}
<div class="sum" style="display:flex;flex-direction:column;gap:4px;font-size:14px">
<div><span>আগের বিলের হিসাব থেকে ${carry >= 0 ? 'বাকি' : 'বেশি দেওয়া'}</span><span>${rs(Math.abs(carry))}</span></div>
<div><span>এখনও বিল হয়নি এমন ভাড়া (${bn(unsettled.length)}টা)</span><span>${rs(unsTotal)}</span></div>
<div class="tot ${s.blink ? 'blink' : ''}" style="color:${s.cls === 'g' ? 'var(--green)' : 'var(--red)'}"><span>${s.text}</span><span>${rs(Math.abs(due))}</span></div></div>
<div class="g2"><a class="btn p" href="#settle?a=${encodeURIComponent(a)}">একসঙ্গে বিল / টাকা দিন</a><a class="btn" href="#new?a=${encodeURIComponent(a)}">+ নতুন ভাড়া</a></div></div>
${ss.length ? `<div class="sec">আগের একসঙ্গে বিল ও টাকা দেওয়া</div><div class="list">${ss.slice().reverse().map(x => { const xs = statusOf(x.carry); return `<a class="item" href="#bill/${x.id}"><span style="display:flex;flex-direction:column"><span>বিল ${bn(x.no)} · ${fmtD(x.date)}</span><span class="mut">${x.from ? fmtDs(x.from) + ' – ' + fmtDs(x.to) + ' · ' : ''}${bn((x.tripIds || []).length)}টা ভাড়া · দেওয়া ${rs(x.paid)}</span></span><span class="chip ${xs.cls}">${xs.cls === 'g' ? '✓' : xs.text + ' ' + rs(Math.abs(x.carry))}</span></a>`; }).join('')}</div>` : ''}
<div class="sec">মাস অনুযায়ী ভাড়া</div>${mHtml || '<div class="card mut">কোনো ভাড়া নেই</div>'}
<div class="mut">লাল জ্বলা-নেভা = টাকা বাকি বা বেশি দেওয়া হয়েছে। সবুজ = হিসাব মিলে গেছে।</div>`;
  bindVehPicker('ledger');
}

function waRec(a) { return S.vehicles.get(a.startsWith('O:') ? a : a.slice(2)) || null; }
function scrSettle(a) {
  setTitle('একসঙ্গে বিল ও টাকা দেওয়া');
  if (!a) { view().innerHTML = vehPicker(null) + '<div class="mut">গাড়ির নম্বর বা মালিকের নাম দিলে যেসব ভাড়ার এখনও বিল হয়নি সেগুলো আসবে। মালিকের নাম দিলে তাঁর সব গাড়ির ভাড়া একসঙ্গে আসবে।</div>'; bindVehPicker('settle'); return; }
  const isO = a.startsWith('O:'); const wr = waRec(a) || {};
  const st = settledIds(); const open = tripsOf(a).filter(t => !st.has(t.id)); const carry = carryOf(a);
  const multi = new Set(open.map(t => t.vk)).size > 1;
  const now = new Date(); const thisM = [isoOf(new Date(now.getFullYear(), now.getMonth(), 1)), isoOf(new Date(now.getFullYear(), now.getMonth() + 1, 0))];
  const lastM = [isoOf(new Date(now.getFullYear(), now.getMonth() - 1, 1)), isoOf(new Date(now.getFullYear(), now.getMonth(), 0))];
  const minD = open.length ? open[0].date : today(), maxD = open.length ? open[open.length - 1].date : today();
  view().innerHTML = vehPicker(a) + `<div class="sec">কোন সময়ের ভাড়া?</div>
<div class="chips"><button data-r="all" class="on">বিল না হওয়া সব</button><button data-r="this">এই মাস</button><button data-r="last">গত মাস</button></div>
<div class="g2"><label class="f" for="d1">কত তারিখ থেকে<input class="i" type="date" id="d1" value="${minD}"></label><label class="f" for="d2">কত তারিখ পর্যন্ত<input class="i" type="date" id="d2" value="${maxD}"></label></div>
<div class="wide2"><div class="card" style="padding:4px 14px 8px"><div class="row" style="padding:8px 0;border-bottom:1px solid #e3e5e8"><b id="cnt"></b><button class="btn s" id="all">সব বাছুন</button></div><div id="tl"></div><div class="mut" style="padding-top:8px">যেটা এখন দেবেন না, তার টিক তুলে দিন</div></div>
<div style="display:flex;flex-direction:column;gap:14px"><div class="card sum" id="sm"></div>
<div class="g2"><label class="f" for="pa">আজ কত টাকা দিচ্ছেন (₹)<input class="i" id="pa" inputmode="decimal" style="font-weight:700;font-size:18px"></label><label class="f" for="pd">টাকা দেওয়ার তারিখ<input class="i" type="date" id="pd" value="${today()}"></label></div>
<div id="res"></div>
<label class="f" for="wa">গাড়ির মালিকের WhatsApp নম্বর (ঐচ্ছিক)<input class="i" id="wa" inputmode="tel" value="${esc(wr.whatsapp || wr.phone || '')}"></label>
<div class="mut" style="margin-top:-8px">একবার দিলে মনে রাখবে। ল্যাপটপ থেকে পাঠালে এই নম্বরের চ্যাট খুলবে।</div>
<button class="btn p" id="go">সেভ করে PDF বানান</button></div></div>`;
  let checked = new Set(); let inRange = [];
  const draw = () => {
    const a = $('#d1').value, b = $('#d2').value; inRange = open.filter(t => (!a || t.date >= a) && (!b || t.date <= b));
    $('#cnt').textContent = `${bn(inRange.length)}টা ভাড়া পাওয়া গেছে`;
    let lastVk = null; const sorted = multi ? inRange.slice().sort((x, y) => x.vk.localeCompare(y.vk) || byDate(x, y)) : inRange;
    $('#tl').innerHTML = sorted.map(t => (multi && t.vk !== lastVk ? `<div style="padding:10px 0 2px;font-weight:700;color:var(--navy)">${esc(vehicleLabel(lastVk = t.vk))}</div>` : '') + `<div class="tr"><input type="checkbox" id="c_${t.id}" data-id="${t.id}" ${checked.has(t.id) ? 'checked' : ''}><label for="c_${t.id}"><span style="display:flex;flex-direction:column"><span style="font-size:14px">বিল ${bn(t.no)} · ${fmtDs(t.date)} · ${esc(t.from)}→${esc(t.to)}</span><span class="mut">ভাড়া ${rs(t.freight)} · অ্যাড. ${rs(t.advance)}${num(t.penalty) ? ` · শর্টেজ ${esc(t.shortage || '')} · পেনাল্টি ${rs(t.penalty)}` : ''}</span></span><b style="font-size:14px">${rs(net(t))}</b></label></div>`).join('') || '<div class="mut" style="padding:10px 0">এই সময়ে বিল না হওয়া কোনো ভাড়া নেই</div>';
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
    const vks = [...new Set(ts.map(t => t.vk))]; const vkMain = vks[0] || acctVehicles(a)[0];
    const label = isO ? (vks.length ? vks : acctVehicles(a)).map(vehicleLabel).join(', ') : vehicleLabel(a.slice(2));
    const ownerName = isO ? (S.vehicles.get(a) || {}).name || '' : ((S.vehicles.get(a.slice(2)) || {}).ownerName || '');
    const rec = { id: uid(), no: nextNo('settlements'), acct: a, vks, vk: vkMain, vehicle: label, vOwner: ownerName, ownerPhone: isO ? (S.vehicles.get(a) || {}).phone || '' : '', from: dates[0] || '', to: dates[dates.length - 1] || '', tripIds: ts.map(t => t.id), tripsTotal: tt, prevDue: carry, total, paid, carry: total - paid, date: $('#pd').value || today(), createdBy: cfg.name, createdAt: Date.now(), createdDev: cfg.deviceId };
    await save('settlements', rec);
    const wa = $('#wa').value.trim(); if (wr.id && wa !== (wr.whatsapp || '')) await save('vehicles', { ...wr, whatsapp: wa });
    await queueMail('settle', rec.id, `টাকা দেওয়া লিখেছেন ${cfg.name}`);
    toast('সেভ হয়েছে'); location.hash = '#bill/' + rec.id;
  };
}

function scrBill(s) {
  if (!s || s.deleted) { setTitle('বিল'); view().innerHTML = '<div class="card">বিলটা পাওয়া যায়নি।</div>'; return; }
  setTitle(`একসঙ্গে বিল ${bn(s.no)}`);
  const a = acctOfSet(s); const v = waRec(a) || {}; const st = statusOf(s.carry); const prev = num(s.prevDue);
  const isLast = (() => { const ss = settlementsOf(a); return ss.length && ss[ss.length - 1].id === s.id; })();
  view().innerHTML = `<div class="card ${st.cls === 'g' ? 'bd-g' : 'bd-r'}"><div class="row"><b style="font-size:18px">${esc(s.acct && s.acct.startsWith('O:') ? s.vOwner : s.vehicle)}</b><span class="mut">${fmtD(s.date)}</span></div>${s.acct && s.acct.startsWith('O:') ? `<div class="mut">গাড়ি: ${esc(s.vehicle)}</div>` : ''}
<div class="mut">${s.from ? fmtD(s.from) + ' থেকে ' + fmtD(s.to) + ' · ' : ''}${bn((s.tripIds || []).length)}টা ভাড়া · লিখেছেন ${esc(s.createdBy)}</div>
<div class="sum" style="display:flex;flex-direction:column;gap:5px"><div><span>এবারের পাওনা</span><span>${rs(s.tripsTotal)}</span></div>${prev ? `<div><span>${prev > 0 ? 'আগের বাকি' : 'আগে বেশি দেওয়া (বাদ)'}</span><span>${rs(Math.abs(prev))}</span></div>` : ''}<div class="tot"><span>মোট পাওনা</span><span>${rs(s.total)}</span></div><div><span>দেওয়া হলো</span><span>${rs(s.paid)}</span></div>
<div class="tot ${st.blink ? 'blink' : ''}" style="color:${st.cls === 'g' ? 'var(--green)' : 'var(--red)'}"><span>${st.text}</span><span>${st.cls === 'g' ? '✓' : rs(Math.abs(s.carry))}</span></div></div></div>
<button class="btn w" id="sh" disabled>PDF তৈরি হচ্ছে…</button>
<button class="btn" id="dl">PDF নামান</button>
<a class="btn" href="#ledger?a=${encodeURIComponent(a)}">খাতায় ফিরুন</a>
${!isOwner() ? '<div class="mut">বিল মোছা শুধু মালিক করতে পারেন।</div>' : isLast ? '<button class="btn d" id="del">🗑 এই একসঙ্গে বিলটা মুছুন</button><div class="mut">মুছলে এই বিলের ভাড়াগুলো আবার "বিল হয়নি" তালিকায় ফিরে যাবে, আর আগের বাকি যেমন ছিল তেমন হয়ে যাবে।</div>' : (() => { const ss = settlementsOf(a); const last = ss[ss.length - 1]; return `<div class="card warn"><b>🗑 এই বিল এখন মোছা যাবে না</b><div>এর পরে বিল নং ${bn(last.no)} হয়েছে, যেখানে এই বিলের বাকি টাকা ধরা আছে। শুধু সবশেষ বিলটা মোছা যায় — আগে <a href="#bill/${last.id}">বিল নং ${bn(last.no)}</a> মুছুন।</div></div>`; })()}`;
  let blob = null; const name = settleFile(s);
  makePdf(settlePdfPages(s)).then(b => { blob = b; const sh = $('#sh'); if (sh) { sh.disabled = false; sh.textContent = 'PDF → WhatsApp'; } }).catch(() => { const sh = $('#sh'); if (sh) sh.textContent = 'PDF তৈরি হয়নি'; });
  $('#sh').onclick = () => blob && shareFile(blob, name, v.whatsapp || v.phone);
  $('#dl').onclick = async () => download(blob || await makePdf(settlePdfPages(s)), name);
  const del = $('#del'); if (del) del.onclick = async () => { if (!twiceSure(s.no, 'একসঙ্গে')) return; await save('settlements', { ...s, deleted: true, deletedBy: cfg.name, deletedAt: Date.now() }); toast('বিল মুছে ফেলা হয়েছে'); location.hash = '#ledger?a=' + encodeURIComponent(a); };
}

async function scrSettings() {
  setTitle('সেটিং'); const h = heading(); const own = isOwner();
  const invite = cfg.scriptUrl ? location.origin + location.pathname + '#join=' + encodeURIComponent(cfg.scriptUrl) : '';
  view().innerHTML = `<div class="wide2"><div style="display:flex;flex-direction:column;gap:14px">
<div class="sec">বিলের হেডিং</div>
<label class="f" for="h1">কোম্পানির নাম<input class="i" id="h1" value="${esc(S.shared.get('heading')?.company || '')}" placeholder="${esc(h.company)}" ${own ? '' : 'disabled'}></label>
<label class="f" for="h2">মালিকের নাম<input class="i" id="h2" value="${esc(S.shared.get('heading')?.owner || '')}" placeholder="${esc(h.owner)}" ${own ? '' : 'disabled'}></label>
<label class="f" for="h3">ঠিকানা ও ফোন<input class="i" id="h3" value="${esc(S.shared.get('heading')?.addr || '')}" placeholder="${esc(h.addr)}" ${own ? '' : 'disabled'}></label>
<label class="f" for="h4">GST নম্বর (GSTIN) — না থাকলে ফাঁকা রাখুন<input class="i" id="h4" value="${esc(S.shared.get('heading')?.gst || '')}" placeholder="যেমন 19ABCDE1234F1Z5" autocapitalize="characters" maxlength="15" style="letter-spacing:1px" ${own ? '' : 'disabled'}></label>
${own ? '<button class="btn p" id="hs">হেডিং সেভ করুন</button><div class="mut">একবার লিখলে প্রতিটা বিলে নিজে থেকে বসবে।</div>' : '<div class="mut">হেডিং শুধু মালিক বদলাতে পারেন।</div>'}
${own ? `<div class="sec">মালিকের সই</div>
<div class="card"><div id="sigPrev" style="min-height:70px;display:flex;align-items:center;justify-content:center;background:#fff;border:1px dashed #c9ccd1;border-radius:8px">${(S.shared.get('heading') || {}).sig ? `<img src="${S.shared.get('heading').sig}" style="max-width:240px;max-height:80px" alt="মালিকের সই">` : '<span class="mut">এখনও সই দেওয়া হয়নি</span>'}</div>
<div class="mut">সাদা কাগজে কালো বা নীল কালিতে সই করে ছবি তুলুন, অথবা আঙুল দিয়ে সই করুন। সইটা প্রতিটা PDF বিলে "কোম্পানির পক্ষে সই"-এর উপর বসবে।</div>
<div class="g2"><label class="btn s" for="sigFile" style="cursor:pointer">📷 সইয়ের ছবি দিন</label><button class="btn s" id="sigDraw">✍️ আঙুলে সই করুন</button></div>
<input type="file" id="sigFile" accept="image/*" style="display:none">
<div id="pad" style="display:none;flex-direction:column;gap:8px"><canvas id="padc" width="680" height="260" style="width:100%;aspect-ratio:680/260;background:#fff;border:1px solid #9aa0a8;border-radius:8px;touch-action:none"></canvas><div class="g2"><button class="btn s" id="padClr">আবার করুন</button><button class="btn p s" id="padOk">এই সই রাখুন</button></div></div>
${(S.shared.get('heading') || {}).sig ? '<button class="btn d s" id="sigDel">সই সরিয়ে দিন</button>' : ''}</div>` : ''}
${own ? (() => { const hh = S.shared.get('heading') || {}; const w = hh.wm === undefined ? 'builtin' : hh.wm; return `<div class="sec">বিলের জলছাপ</div>
<div class="card"><div style="display:flex;gap:12px;align-items:center"><div style="width:70px;height:80px;flex:none;border:1px dashed #c9ccd1;border-radius:8px;display:flex;align-items:center;justify-content:center;background:#fff">${w && w !== 'none' ? `<img src="${w === 'builtin' ? GANESH : w}" style="max-width:64px;max-height:74px" alt="জলছাপ">` : '<span class="mut">নেই</span>'}</div>
<div class="mut">প্রতিটা PDF বিলের পাতা জুড়ে খুব আবছা করে বসবে।</div></div>
<div class="g2"><button class="btn s" id="wmB">গণেশ (অ্যাপের)</button><label class="btn s" for="wmFile" style="cursor:pointer">📷 নিজের ছবি দিন</label></div>
<input type="file" id="wmFile" accept="image/*" style="display:none">
<button class="btn s" id="wmNo">জলছাপ লাগবে না</button>
</div>`; })() : ''}
${own ? rulesSettingsHTML() : ''}
<div class="sec">আপনি</div>
<div class="card"><div class="row"><span><b>${esc(cfg.name)}</b> · ${own ? 'মালিক' : 'ম্যানেজার'}</span><button class="btn s" id="rn">নাম বদলান</button></div></div>
</div><div style="display:flex;flex-direction:column;gap:14px">
<div class="sec">মালিকের Google-এর সঙ্গে যোগ (সিঙ্ক ও Gmail)</div>
${!cfg.scriptUrl ? (own ? `<div class="card"><div>এখনও যুক্ত হয়নি — এখন সব বিল শুধু এই ফোনে আছে। লিঙ্ক করা ফোন আর Gmail-এর জন্য মালিকের Google-এ একবার ব্যবস্থা করতে হবে (নির্দেশ আলাদা দেওয়া আছে)। তারপর পাওয়া লিঙ্কটা এখানে বসান।</div>
<label class="f" for="su">Google লিঙ্ক (script.google.com/…/exec)<input class="i" id="su" placeholder="https://script.google.com/macros/s/…/exec"></label><button class="btn p" id="sc">যুক্ত করুন</button></div>` : '') : `<div class="card"><div class="row"><span>যুক্ত আছে</span><span class="mut" id="st2"></span></div><button class="btn s" id="sn">এখনই সিঙ্ক করুন</button></div>`}
${own && cfg.scriptUrl ? `<div class="sec">মোবাইল যুক্ত করা</div><div class="card"><div>নতুন কাউকে দিতে এই লিঙ্কটা পাঠান। সে খুললে অনুমতি চাওয়ার খবর শুধু আপনার কাছে আসবে।</div><input class="i" readonly value="${esc(invite)}" id="inv"><button class="btn s" id="cp">লিঙ্ক কপি করুন</button></div><div id="devs"><div class="mut">তালিকা আনা হচ্ছে…</div></div>` : ''}
<div class="mut">অ্যাপ ভার্সন ${bn(APP_VERSION)}</div>
</div></div>`;
  const hs = $('#hs'); if (hs) hs.onclick = async () => {
    const g = toEn($('#h4').value).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (g && g.length !== 15) { if (!confirm(`GST নম্বরে ১৫টা অক্ষর থাকে, আপনি লিখেছেন ${bn(g.length)}টা।\nতবুও সেভ করবেন?`)) return; }
    await save('shared', { ...(S.shared.get('heading') || {}), id: 'heading', company: $('#h1').value.trim(), owner: $('#h2').value.trim(), addr: $('#h3').value.trim(), gst: g }); toast('হেডিং সেভ হয়েছে'); route(); };
  if (own) { bindSig(); bindWm(); bindRules(); }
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
/* ---------- মোছার আগে দুবার সতর্কতা ---------- */
function twiceSure(no, what) {
  if (!confirm(`⚠️ প্রথম সতর্কতা\n\n${what} বিল নং ${bn(no)} মুছতে চলেছেন।\nসত্যিই মুছবেন?`)) return false;
  const typed = prompt(`⚠️ দ্বিতীয় সতর্কতা\n\nভুল করে হাত লেগে যাতে মুছে না যায়, তাই নিচে বিলের নম্বরটা (${bn(no)}) লিখে OK চাপুন।\nনা চাইলে Cancel চাপুন।`, '');
  if (typed === null) return false;
  if (num(typed) !== Number(no)) { alert('নম্বর মেলেনি — বিল মোছা হয়নি।'); return false; }
  return true;
}

/* ---------- মালিকের সই ---------- */
function cleanSig(src) { // সাদা পটভূমি সরিয়ে শুধু কালির দাগ রাখে, চারপাশ ছেঁটে দেয়
  const W = Math.min(900, src.width), H = Math.round(src.height * W / src.width);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(src, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H), p = d.data;
  // পটভূমির উজ্জ্বলতা আন্দাজ (কাগজ ধূসর দেখালেও কাজ করবে)
  const lum = new Float32Array(W * H); let sum = 0;
  for (let i = 0; i < W * H; i++) { lum[i] = 0.299 * p[i * 4] + 0.587 * p[i * 4 + 1] + 0.114 * p[i * 4 + 2]; sum += lum[i]; }
  const bg = sum / (W * H), cut = bg * 0.72;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
    const i = y * W + xx, L = lum[i]; let a = L < cut ? Math.min(255, (cut - L) / cut * 255 * 2.2 + 60) : 0;
    p[i * 4] = 18; p[i * 4 + 1] = 32; p[i * 4 + 2] = 92; p[i * 4 + 3] = a;
    if (a > 90) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return null;
  x.putImageData(d, 0, 0);
  const pad = 6; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1; const sc = Math.min(1, 360 / cw, 130 / ch);
  const o = document.createElement('canvas'); o.width = Math.round(cw * sc); o.height = Math.round(ch * sc);
  o.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, o.width, o.height);
  return o.toDataURL('image/png');
}
async function saveHead(patch, msg) { await save('shared', { ...(S.shared.get('heading') || {}), id: 'heading', ...patch }); toast(msg); route(); }
function faintImg(img) { // ছবি হালকা বাদামি-ধূসর করে ছোট করে রাখে
  const sc = Math.min(1, 360 / img.width, 420 / img.height); const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const L = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; p[i] = Math.min(255, L * 1.0 + 30); p[i + 1] = Math.min(255, L * 0.92 + 18); p[i + 2] = Math.min(255, L * 0.8); }
  x.putImageData(d, 0, 0); let q = 0.7, u = c.toDataURL('image/jpeg', q); while (u.length > 42000 && q > 0.3) { q -= 0.1; u = c.toDataURL('image/jpeg', q); } return u;
}
function bindWm() {
  const f = $('#wmFile'); if (!f) return;
  f.onchange = () => { const file = f.files[0]; if (!file) return; const img = new Image(); img.onload = () => { const u = faintImg(img); URL.revokeObjectURL(img.src); if (u.length > 45000) return toast('ছবিটা বড় — অন্য ছবি দিন'); saveHead({ wm: u }, 'জলছাপ বসানো হয়েছে'); }; img.src = URL.createObjectURL(file); };
  $('#wmB').onclick = () => saveHead({ wm: 'builtin' }, 'গণেশের জলছাপ বসানো হয়েছে');
  $('#wmNo').onclick = () => saveHead({ wm: 'none' }, 'জলছাপ সরানো হয়েছে');
}
async function saveSig(url) {
  if (url && url.length > 45000) { toast('সইয়ের ছবিটা বড় — আরও কাছ থেকে শুধু সইয়ের ছবি তুলুন'); return; }
  await save('shared', { ...(S.shared.get('heading') || {}), id: 'heading', sig: url || '' });
  toast(url ? 'সই সেভ হয়েছে' : 'সই সরানো হয়েছে'); route();
}
function bindSig() {
  const f = $('#sigFile'); if (!f) return;
  f.onchange = () => { const file = f.files[0]; if (!file) return; const img = new Image(); img.onload = () => { const u = cleanSig(img); URL.revokeObjectURL(img.src); if (!u) return toast('ছবিতে সই খুঁজে পাওয়া গেল না'); saveSig(u); }; img.src = URL.createObjectURL(file); };
  const del = $('#sigDel'); if (del) del.onclick = () => { if (confirm('সই সরিয়ে দেবেন?')) saveSig(''); };
  const cv = $('#padc'), ctx = cv.getContext('2d'); let drawing = false, any = false;
  const clear = () => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); any = false; };
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.onpointerdown = e => { drawing = true; any = true; cv.setPointerCapture(e.pointerId); const [a, b] = pos(e); ctx.beginPath(); ctx.moveTo(a, b); };
  cv.onpointermove = e => { if (!drawing) return; const [a, b] = pos(e); ctx.lineTo(a, b); ctx.strokeStyle = '#000'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };
  cv.onpointerup = cv.onpointercancel = () => { drawing = false; };
  $('#sigDraw').onclick = () => { $('#pad').style.display = 'flex'; clear(); };
  $('#padClr').onclick = clear;
  $('#padOk').onclick = () => { if (!any) return toast('আগে সই করুন'); const u = cleanSig(cv); if (!u) return toast('সই পাওয়া যায়নি'); saveSig(u); };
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


/* =====================================================================
   RO বিল — রিলিজ অর্ডার ধরে কাটার ওজনের বিল (অ্যাপ বাংলায়, বিল ইংরেজিতে)
   ===================================================================== */
const RULES_DEF = { freightRate: 32, shortRate: 32, allowance: 30, tds: 1, basis: 'k1', round: true, k1: 'ADANI KATA', k2: 'BR KATA', sigName: 'Manoj Kumar Mondal', sigTitle: 'Proprietor', excel: true, qr: true };
function rules() { return { ...RULES_DEF, ...(S.shared.get('rules') || {}) }; }
const dEn = iso => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return d + '-' + m + '-' + y; };
const nfmt = n => { const r = Math.round(n * 100) / 100; return Number.isInteger(r) ? String(r) : r.toFixed(2); };
const inrEn = n => { const neg = n < 0; const v = Math.abs(n); const r = Math.round(v * 100) / 100; let [i, f] = r.toFixed(2).split('.'); if (i.length > 3) i = i.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + i.slice(-3); return (neg ? '-' : '') + i + (f !== '00' ? '.' + f : ''); };
const EN1 = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const EN10 = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function en99(n) { return n < 20 ? EN1[n] : EN10[Math.floor(n / 10)] + (n % 10 ? ' ' + EN1[n % 10] : ''); }
function wordsEn(n) {
  n = Math.round(Math.abs(n)); if (!n) return 'Zero';
  const p = []; const cr = Math.floor(n / 1e7); n %= 1e7; const lk = Math.floor(n / 1e5); n %= 1e5; const th = Math.floor(n / 1e3); n %= 1e3; const h = Math.floor(n / 100); const r = n % 100;
  if (cr) p.push(wordsEn(cr) + ' Crore'); if (lk) p.push(en99(lk) + ' Lakh'); if (th) p.push(en99(th) + ' Thousand'); if (h) p.push(EN1[h] + ' Hundred'); if (r) p.push(en99(r));
  return p.join(' ');
}
const roLoads = roId => live('loads').filter(l => l.roId === roId).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.createdAt || 0) - (b.createdAt || 0));
function billedLoadIds() { const s = new Map(); live('robills').forEach(b => (b.loadIds || []).forEach(id => s.set(id, b))); return s; }
function loadCalc(l, ro) { const n1 = num(l.g1) - num(l.t1), n2 = num(l.g2) - num(l.t2), sh = n1 - n2; const ex = Math.max(0, sh - num(ro.allowance)); return { n1, n2, sh, ex }; }
function roCalc(ro, loads) {
  const rows = loads.map(l => ({ l, ...loadCalc(l, ro) }));
  const T = { g1: 0, t1: 0, n1: 0, g2: 0, t2: 0, n2: 0, sh: 0, ex: 0 };
  rows.forEach(r => { T.g1 += num(r.l.g1); T.t1 += num(r.l.t1); T.n1 += r.n1; T.g2 += num(r.l.g2); T.t2 += num(r.l.t2); T.n2 += r.n2; T.sh += r.sh; T.ex += r.ex; });
  const rnd = ro.round === false ? (x => Math.round(x * 100) / 100) : Math.round;
  const basisNet = ro.basis === 'k2' ? T.n2 : T.n1; const qty = basisNet / 100;
  const freight = rnd(qty * num(ro.freightRate)); const shortAmt = rnd(T.ex * num(ro.shortRate)); const balance = freight - shortAmt;
  const tds = rnd(balance * num(ro.tds) / 100); const payable = balance - tds;
  return { rows, T, basisNet, qty, freight, shortAmt, balance, tds, payable };
}
const partyName = id => (S.parties.get(id) || {}).name || '—';

/* ---------- ইংরেজি PDF ---------- */
function roBillPages(b) {
  const ro = S.ros.get(b.roId) || {}; const h = heading(); const R = rules();
  const loads = (b.loadIds || []).map(id => S.loads.get(id)).filter(l => l && !l.deleted).sort((a, c) => (a.date || '').localeCompare(c.date || '') || (a.createdAt || 0) - (c.createdAt || 0));
  const C = roCalc(ro, loads); const k1 = ro.k1 || R.k1, k2 = ro.k2 || R.k2;
  const dates = loads.map(l => l.date).sort();
  const band = `<div class="band"><div><div class="pc">${esc(h.company)}</div><div class="pa">${esc(h.addr)}</div>${h.gst ? `<div class="pa" style="font-weight:600">GSTIN: ${esc(h.gst)}</div>` : ''}</div><div class="doc"><div class="dt">FREIGHT BILL</div><div class="dn">No. ${b.no}</div><div class="dd">Date: ${dEn(b.date)}</div></div></div><div class="accent"></div>`;
  const cont = pg => `<div class="band small"><div class="pc">${esc(h.company)}</div><div class="dd">Freight Bill No. ${b.no} · ${esc(partyName(ro.partyId))}</div></div><div class="accent"></div>`;
  const info = `<div class="info">${ib('BILL TO', esc(partyName(ro.partyId)))}${ib('RELEASE ORDER', esc(ro.roNo || '') + (ro.roDate ? ' dated ' + dEn(ro.roDate) : ''))}${ib('LOADING POINT', esc(ro.loading || '') + (ro.openSale ? ` (Open Sale dt ${dEn(ro.openSale)})` : ''))}${ib('PERIOD · TRUCKS', (dates.length ? dEn(dates[0]) + ' to ' + dEn(dates[dates.length - 1]) : '—') + ' · ' + loads.length + ' trips')}</div>`;
  const thead = `<thead><tr><th rowspan="2">Sl</th><th rowspan="2">Date</th><th rowspan="2">Truck No</th><th colspan="3" class="g">${esc(k1)} (kg)</th><th colspan="3" class="g">${esc(k2)} (kg)</th><th rowspan="2" class="g">Shortage</th><th rowspan="2">Shortage<br>&gt;${nfmt(num(ro.allowance))}</th></tr><tr><th class="g">Gross</th><th>Tare</th><th>Net</th><th class="g">Gross</th><th>Tare</th><th>Net</th></tr></thead>`;
  const rows = C.rows.map((r, i) => `<tr><td class="c">${i + 1}</td><td class="c">${dEn(r.l.date)}</td><td class="l">${esc(r.l.truck)}</td><td>${nfmt(num(r.l.g1))}</td><td>${nfmt(num(r.l.t1))}</td><td class="b">${nfmt(r.n1)}</td><td>${nfmt(num(r.l.g2))}</td><td>${nfmt(num(r.l.t2))}</td><td class="b">${nfmt(r.n2)}</td><td>${nfmt(r.sh)}</td><td>${r.ex ? nfmt(r.ex) : '-'}</td></tr>`);
  const T = C.T; const totRow = `<tr class="tot"><td colspan="3" class="l">TOTAL</td><td>${nfmt(T.g1)}</td><td>${nfmt(T.t1)}</td><td>${nfmt(T.n1)}</td><td>${nfmt(T.g2)}</td><td>${nfmt(T.t2)}</td><td>${nfmt(T.n2)}</td><td>${nfmt(T.sh)}</td><td>${nfmt(T.ex)}</td></tr>`;
  const sum = `<table class="st"><thead><tr><th class="l">Particulars</th><th>Qty</th><th>Rate</th><th>Amount (₹)</th></tr></thead><tbody>
<tr><td class="l">Freight (${esc(ro.basis === 'k2' ? k2 : k1)} net ${inrEn(C.basisNet)} kg)</td><td>${nfmt(C.qty)} qtl</td><td>${nfmt(num(ro.freightRate))}</td><td>${inrEn(C.freight)}</td></tr>
<tr><td class="l">Less: Shortage above ${nfmt(num(ro.allowance))} kg</td><td>${nfmt(T.ex)} kg</td><td>${nfmt(num(ro.shortRate))}</td><td>- ${inrEn(C.shortAmt)}</td></tr>
<tr><td class="l"><b>Balance</b></td><td></td><td></td><td><b>${inrEn(C.balance)}</b></td></tr>
${num(ro.tds) ? `<tr><td class="l">Less: TDS @ ${nfmt(num(ro.tds))}%</td><td></td><td></td><td>- ${inrEn(C.tds)}</td></tr>` : ''}
<tr class="pay"><td class="l">BALANCE PAYABLE</td><td></td><td></td><td>₹ ${inrEn(C.payable)}</td></tr></tbody></table>`;
  const qr = R.qr !== false ? vcStrip('robill', b) : '';
  const paysT = roPaymentsPdfHTML(b);
  const tail = `<div class="sumrow" style="align-items:flex-start">${paysT || '<div></div>'}${sum}</div><div class="words" style="text-align:right">Rupees ${wordsEn(C.payable)} Only</div>`;
  const sigImg = (S.shared.get('heading') || {}).sig;
  const foot = pn => `<div class="foot"><div style="display:flex;align-items:flex-end;gap:10px">${qr}<div class="mut2">Computer generated bill<br>${pn}</div></div><div class="rosig"><div class="for">For ${esc(h.company)}</div><div class="sp">${sigImg ? `<img src="${sigImg}" alt="">` : ''}</div><div class="nm">${esc(R.sigName)}</div>${R.sigTitle ? `<div class="tt">(${esc(R.sigTitle)})</div>` : ''}</div></div><div class="bot"></div>`;
  const footCont = pn => `<div class="foot"><div style="display:flex;align-items:flex-end;gap:10px">${qr}<div class="mut2">Computer generated bill<br>${pn}</div></div><div class="mut2">continued on next page →</div></div><div class="bot"></div>`;
  const all = rows.concat([totRow]); const pages = []; let i = 0, page = 1;
  const build = (pg, chunk, withTail, lvl = 0) => `<div class="pg ro d${lvl}">${pg === 1 ? band : cont(pg)}<div class="body">${pg === 1 ? info : ''}<table class="t rt">${thead}<tbody>${chunk.join('')}</tbody></table>${withTail ? tail : ''}</div>${withTail ? foot('{{PN}}') : footCont('{{PN}}')}</div>`;
  if (!loads.length) return [build(1, [totRow], true).replace('{{PN}}', 'Page 1 of 1')];
  for (let lvl = 0; lvl <= 4; lvl++) { const one = build(1, all, true, lvl); if (fitsPage(one)) return [one.replace('{{PN}}', 'Page 1 of 1')]; } // যতটা সম্ভব এক পাতায়
  while (i < all.length) {
    let n = 1; while (i + n < all.length && fitsPage(build(page, all.slice(i, i + n + 1), false))) n++;
    const chunk = all.slice(i, i + n); const last = i + n >= all.length;
    if (last && fitsPage(build(page, chunk, true))) { pages.push(build(page, chunk, true)); break; }
    if (last) { let m = chunk.length; while (m > 1 && !fitsPage(build(page + 1, chunk.slice(m - 1), true))) m--; const keep = Math.max(1, Math.min(chunk.length - 3, m - 1)); pages.push(build(page, chunk.slice(0, keep), false)); i += keep; page++; continue; }
    pages.push(build(page, chunk, false)); i += n; page++;
  }
  return pages.map((p, k) => p.replace('{{PN}}', `Page ${k + 1} of ${pages.length}`));
}
const roBillFile = b => { const ro = S.ros.get(b.roId) || {}; return `FreightBill-${b.no}_${String(ro.roNo || 'RO').replace(/[^A-Za-z0-9]+/g, '-')}`; };

/* ---------- Excel ---------- */
let xlsxLoading = null;
function loadXlsx() { if (window.XLSX) return Promise.resolve(); if (!xlsxLoading) xlsxLoading = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/xlsx.mini.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); return xlsxLoading; }
async function roBillExcel(b) {
  await loadXlsx();
  const ro = S.ros.get(b.roId) || {}; const h = heading(); const R = rules(); const k1 = ro.k1 || R.k1, k2 = ro.k2 || R.k2;
  const loads = (b.loadIds || []).map(id => S.loads.get(id)).filter(l => l && !l.deleted).sort((a, c) => (a.date || '').localeCompare(c.date || '') || (a.createdAt || 0) - (c.createdAt || 0));
  const C = roCalc(ro, loads); const T = C.T;
  const A = [[h.company, '', '', '', '', '', '', '', '', 'FREIGHT BILL No. ' + b.no], [h.addr + (h.gst ? '   GSTIN: ' + h.gst : ''), '', '', '', '', '', '', '', '', 'Date: ' + dEn(b.date)],
    ['Bill To: ' + partyName(ro.partyId), '', '', '', '', '', 'Release Order: ' + (ro.roNo || '') + (ro.roDate ? ' dated ' + dEn(ro.roDate) : '')],
    ['Loading Point: ' + (ro.loading || '') + (ro.openSale ? ' (Open Sale dt ' + dEn(ro.openSale) + ')' : '')], [],
    ['Sl No', 'Date', 'Truck No', k1, '', '', k2, '', '', 'Shortage', 'Shortage >' + nfmt(num(ro.allowance))],
    ['', '', '', 'Gross Wt', 'Tare Wt', 'Net Wt', 'Gross Wt', 'Tare Wt', 'Net Wt', '', '']];
  const head = A.length;
  C.rows.forEach((r, i) => A.push([i + 1, dEn(r.l.date), r.l.truck, num(r.l.g1), num(r.l.t1), r.n1, num(r.l.g2), num(r.l.t2), r.n2, r.sh, r.ex || '-']));
  A.push(['TOTAL', '', '', T.g1, T.t1, T.n1, T.g2, T.t2, T.n2, T.sh, T.ex], []);
  A.push(['', '', '', '', 'Particulars', '', '', 'Qty', 'Rate', 'Amount']);
  A.push(['', '', '', '', 'Freight', '', '', C.qty, num(ro.freightRate), C.freight]);
  A.push(['', '', '', '', 'Less: Shortage', '', '', T.ex, num(ro.shortRate), C.shortAmt]);
  A.push(['', '', '', '', 'Balance', '', '', '', '', C.balance]);
  if (num(ro.tds)) A.push(['', '', '', '', 'Less: TDS @ ' + nfmt(num(ro.tds)) + '%', '', '', '', '', C.tds]);
  A.push(['', '', '', '', 'BALANCE PAYABLE', '', '', '', '', C.payable], ['Rupees ' + wordsEn(C.payable) + ' Only'], [], ['', '', '', '', '', '', '', 'For ' + h.company], ['', '', '', '', '', '', '', R.sigName + (R.sigTitle ? ' (' + R.sigTitle + ')' : '')]);
  const ws = XLSX.utils.aoa_to_sheet(A);
  ws['!merges'] = [{ s: { r: 5, c: 3 }, e: { r: 5, c: 5 } }, { s: { r: 5, c: 6 }, e: { r: 5, c: 8 } }, { s: { r: head + C.rows.length, c: 0 }, e: { r: head + C.rows.length, c: 2 } }];
  ws['!cols'] = [6, 11, 13, 9, 9, 9, 9, 9, 9, 9, 11].map(w => ({ wch: w }));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Freight Bill');
  return new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/* ---------- পাতা: RO তালিকা ---------- */
function scrRoList() {
  setTitle('RO বিল');
  const bl = billedLoadIds();
  const ros = live('ros').sort((a, b) => (b.roDate || '').localeCompare(a.roDate || '') || (b.createdAt || 0) - (a.createdAt || 0));
  view().innerHTML = `<div class="g2"><a class="btn o" href="#ronew">+ নতুন RO</a><a class="btn" href="#parties">পার্টি</a></div>
${ros.length ? `<div class="list">${ros.map(ro => { const ls = roLoads(ro.id); const open = ls.filter(l => !bl.has(l.id)).length;
    return `<a class="item" href="#ro/${ro.id}"><span style="display:flex;flex-direction:column"><b>${esc(ro.roNo)}</b><span class="mut">${esc(partyName(ro.partyId))} · ${esc(ro.loading || '')}</span><span class="mut">${bn(ls.length)}টা গাড়ি${open ? ` · <span style="color:var(--red);font-weight:600">বিল হয়নি ${bn(open)}টা</span>` : ls.length ? ' · <span style="color:var(--green);font-weight:600">সব বিল হয়েছে</span>' : ''}</span></span><span class="mut">${fmtD(ro.roDate)}</span></a>`; }).join('')}</div>`
    : '<div class="card">এখনও কোনো RO লেখা হয়নি। "+ নতুন RO" চেপে প্রথম RO লিখুন — তারপর তাতে গাড়ির ওজন লিখবেন।</div>'}`;
}

/* ---------- পাতা: নতুন/বদল RO ---------- */
function scrRoForm(ro) {
  const isNew = !ro; const R = rules();
  const d = ro || { roNo: '', roDate: today(), loading: '', openSale: '', partyId: '', freightRate: R.freightRate, shortRate: R.shortRate, allowance: R.allowance, tds: R.tds, k1: R.k1, k2: R.k2, basis: R.basis, round: R.round };
  setTitle(isNew ? 'নতুন রিলিজ অর্ডার (RO)' : 'RO বদলান');
  const ps = live('parties').sort((a, b) => a.name.localeCompare(b.name));
  const v = x => esc(x ?? '');
  view().innerHTML = `<div class="wide2"><div style="display:flex;flex-direction:column;gap:12px"><div class="card">
<div class="g2"><label class="f" for="o1">RO নম্বর<input class="i" id="o1" value="${v(d.roNo)}" placeholder="RO/43048/1688072"></label><label class="f" for="o2">RO-র তারিখ<input class="i" type="date" id="o2" value="${v(d.roDate)}"></label></div>
<label class="f" for="o3">মাল কোথা থেকে উঠছে (লোডিং পয়েন্ট — ইংরেজিতে)<input class="i" id="o3" value="${v(d.loading)}" placeholder="FCI ADANI CELO BANDEL"></label>
<label class="f" for="o4">Open Sale তারিখ (না থাকলে ফাঁকা)<input class="i" type="date" id="o4" value="${v(d.openSale)}"></label>
<label class="f" for="o5">পার্টি (যাদের বিল দেওয়া হবে)<select class="i" id="o5"><option value="">— বাছুন —</option>${ps.map(p => `<option value="${p.id}" ${p.id === d.partyId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}<option value="__new">+ নতুন পার্টি</option></select></label>
</div></div><div style="display:flex;flex-direction:column;gap:12px">
<div class="sec">এই RO-র দর <span class="mut" style="font-weight:400">(বিলের নিয়ম থেকে বসানো — দরকারে বদলান)</span></div>
<div class="card">
<div class="g2"><label class="f" for="p1">ভাড়ার দর (₹/কুইন্টাল)<input class="i" id="p1" inputmode="decimal" value="${v(d.freightRate)}"></label><label class="f" for="p2">শর্টেজের দর (₹/কেজি)<input class="i" id="p2" inputmode="decimal" value="${v(d.shortRate)}"></label></div>
<div class="g2"><label class="f" for="p3">শর্টেজ ছাড় (কেজি/গাড়ি)<input class="i" id="p3" inputmode="decimal" value="${v(d.allowance)}"></label><label class="f" for="p4">TDS (%)<input class="i" id="p4" inputmode="decimal" value="${v(d.tds)}"></label></div>
<div class="g2"><label class="f" for="p5">প্রথম কাটার নাম<input class="i" id="p5" value="${v(d.k1)}"></label><label class="f" for="p6">দ্বিতীয় কাটার নাম<input class="i" id="p6" value="${v(d.k2)}"></label></div>
<label class="f" for="p7">ভাড়া কোন কাটার ওজনে<select class="i" id="p7"><option value="k1" ${d.basis !== 'k2' ? 'selected' : ''}>প্রথম কাটা (মাল ওঠা)</option><option value="k2" ${d.basis === 'k2' ? 'selected' : ''}>দ্বিতীয় কাটা (মাল নামা)</option></select></label>
</div>
<button class="btn p" id="sv">RO সেভ করুন</button>
<div class="mut" style="text-align:center">পার্টির নিজের TDS % থাকলে পার্টি বাছলেই সেটা বসে যাবে</div></div></div>`;
  $('#o5').onchange = () => { const val = $('#o5').value; if (val === '__new') { sessionStorage.setItem('roDraft', JSON.stringify(read())); location.hash = '#party/new?back=ro'; return; } const p = S.parties.get(val); if (p && p.tds !== '' && p.tds != null) $('#p4').value = p.tds; };
  const read = () => ({ roNo: $('#o1').value.trim(), roDate: $('#o2').value, loading: $('#o3').value.trim(), openSale: $('#o4').value, partyId: $('#o5').value === '__new' ? '' : $('#o5').value, freightRate: num($('#p1').value), shortRate: num($('#p2').value), allowance: num($('#p3').value), tds: num($('#p4').value), k1: $('#p5').value.trim() || R.k1, k2: $('#p6').value.trim() || R.k2, basis: $('#p7').value });
  const draft = isNew && sessionStorage.getItem('roDraft'); if (draft) { try { const x = JSON.parse(draft); sessionStorage.removeItem('roDraft'); if (x.roNo) $('#o1').value = x.roNo; if (x.loading) $('#o3').value = x.loading; if (x.roDate) $('#o2').value = x.roDate; if (x.openSale) $('#o4').value = x.openSale; const lastP = sessionStorage.getItem('newParty'); if (lastP) { $('#o5').value = lastP; sessionStorage.removeItem('newParty'); const p = S.parties.get(lastP); if (p && p.tds !== '' && p.tds != null) $('#p4').value = p.tds; } } catch (e) {} }
  $('#sv').onclick = async () => {
    const x = read(); if (!x.roNo) return toast('RO নম্বর লিখুন'); if (!x.partyId) return toast('পার্টি বাছুন'); if (!x.freightRate) return toast('ভাড়ার দর লিখুন');
    const rec = isNew ? { id: uid(), ...x, createdBy: cfg.name, createdAt: Date.now(), createdDev: cfg.deviceId } : { ...ro, ...x, editedBy: cfg.name };
    await save('ros', rec); toast('RO সেভ হয়েছে'); location.hash = '#ro/' + rec.id;
  };
}

/* ---------- পাতা: RO-র ভেতর ---------- */
function scrRo(ro) {
  if (!ro || ro.deleted) { setTitle('RO'); view().innerHTML = '<div class="card">RO পাওয়া যায়নি।</div>'; return; }
  setTitle('RO ' + ro.roNo);
  const ls = roLoads(ro.id); const bl = billedLoadIds(); const open = ls.filter(l => !bl.has(l.id));
  const C = roCalc(ro, ls); const Co = roCalc(ro, open);
  const bills = live('robills').filter(b => b.roId === ro.id).sort((a, b) => b.no - a.no);
  view().innerHTML = `<div class="card"><div class="row"><b style="font-size:17px">${esc(ro.roNo)}</b><a class="btn s" href="#roedit/${ro.id}">বদলান</a></div>
<div class="mut">${fmtD(ro.roDate)} · ${esc(partyName(ro.partyId))}</div><div class="mut">${esc(ro.loading || '')}${ro.openSale ? ' · Open Sale ' + fmtD(ro.openSale) : ''}</div>
<div class="mut">ভাড়া ₹${bn(nfmt(num(ro.freightRate)))}/কুইন্টাল · শর্টেজ ₹${bn(nfmt(num(ro.shortRate)))}/কেজি · ছাড় ${bn(nfmt(num(ro.allowance)))} কেজি · TDS ${bn(nfmt(num(ro.tds)))}%</div></div>
<a class="btn o" href="#load/new?ro=${ro.id}">+ গাড়ির ওজন লিখুন</a>
<div class="card sum" style="gap:4px;font-size:14px"><div><span>গাড়ি</span><b>${bn(ls.length)}টা</b></div><div><span>${esc(ro.basis === 'k2' ? ro.k2 : ro.k1)} মোট Net</span><span>${bn(nfmt(C.basisNet))} কেজি = ${bn(nfmt(C.qty))} কুইন্টাল</span></div>
<div><span>ভাড়া</span><span>${rs(C.freight)}</span></div><div class="minus"><span>− শর্টেজ ${bn(nfmt(C.T.ex))} কেজি</span><span>${rs(C.shortAmt)}</span></div><div class="minus"><span>− TDS</span><span>${rs(C.tds)}</span></div><div class="tot"><span>দেয় (সব গাড়ি)</span><span>${rs(C.payable)}</span></div></div>
${open.length ? `<div class="card bd-r" style="gap:8px"><div class="row"><b>বিল হয়নি ${bn(open.length)}টা গাড়ি</b><span style="font-weight:700">${rs(Co.payable)}</span></div>
<label class="f" for="bd">বিলের তারিখ<input class="i" type="date" id="bd" value="${today()}"></label><button class="btn p" id="mk">এই ${bn(open.length)}টা গাড়ির বিল বানান</button></div>` : ls.length ? '<div class="card bd-g"><b style="color:var(--green)">✓ সব গাড়ির বিল হয়ে গেছে</b></div>' : ''}
${bills.length ? `<div class="sec">এই RO-র বিল</div><div class="list">${bills.map(b => { const Cb = roCalc(ro, (b.loadIds || []).map(id => S.loads.get(id)).filter(l => l && !l.deleted)); return `<a class="item" href="#robill/${b.id}"><span>বিল নং ${bn(b.no)} · ${fmtD(b.date)} · ${rs(Cb.payable)}<br><span class="mut">${bn((b.loadIds || []).length)}টা গাড়ি</span></span>${payChip(billBalance(b))}</a>`; }).join('')}</div>` : ''}
<div class="sec">গাড়ির তালিকা</div>
${ls.length ? `<div class="list">${ls.map((l, i) => { const c = loadCalc(l, ro); const b = bl.get(l.id); return `<a class="item" href="#loadedit/${l.id}"><span style="display:flex;flex-direction:column"><span><b>${bn(i + 1)}.</b> ${esc(l.truck)} · ${fmtD(l.date)}</span><span class="mut">Net ${bn(nfmt(c.n1))} / ${bn(nfmt(c.n2))} কেজি${b ? ` · <span style="color:var(--green)">বিল নং ${bn(b.no)}</span>` : ''}</span></span><span style="text-align:right;white-space:nowrap"><span class="mut">শর্টেজ ${bn(nfmt(c.sh))}</span>${c.ex ? `<br><b style="color:var(--red)">${bn(nfmt(c.ex))} কেজি বেশি</b>` : ''}</span></a>`; }).join('')}</div>` : '<div class="card mut">এখনও কোনো গাড়ি লেখা হয়নি</div>'}
${!isOwner() ? '' : bills.some(b => billPays(b).length) ? '<div class="card warn"><b>🗑 এই RO এখন মোছা যাবে না</b><div>এর কোনো বিলে টাকা পাওয়ার লাইন আছে। মুছতে চাইলে আগে সেই টাকা পাওয়ার লাইনগুলো মুছুন বা অ্যাডভান্সে সরিয়ে দিন।</div></div>' : '<button class="btn d" id="delro">🗑 পুরো RO মুছুন (সব গাড়ি আর বিল সমেত)</button><div class="mut">মুছলে এই RO, তার ' + bn(ls.length) + 'টা গাড়ির লাইন আর ' + bn(bills.length) + 'টা বিল সবই মুছে যাবে।</div>'}`;
  const dro = $('#delro'); if (dro) dro.onclick = async () => {
    if (!confirm(`⚠️ প্রথম সতর্কতা\n\nRO ${ro.roNo} পুরোটা মুছতে চলেছেন।\n${bn(ls.length)}টা গাড়ির লাইন আর ${bn(bills.length)}টা বিল সমেত সব মুছে যাবে।\nসত্যিই মুছবেন?`)) return;
    const typed = prompt(`⚠️ দ্বিতীয় সতর্কতা\n\nভুল করে হাত লেগে যাতে মুছে না যায়, তাই নিচে RO-র নম্বরটা হুবহু লিখে OK চাপুন:\n${ro.roNo}\nনা চাইলে Cancel চাপুন।`, '');
    if (typed === null) return;
    if (typed.trim().toLowerCase() !== String(ro.roNo).trim().toLowerCase()) { alert('নম্বর মেলেনি — RO মোছা হয়নি।'); return; }
    dro.disabled = true; const at = Date.now();
    for (const l of ls) await save('loads', { ...l, deleted: true, history: (l.history || []).concat([{ at: at, by: cfg.name, field: 'লাইন', old: 'ছিল', new: 'মোছা (পুরো RO মোছার সঙ্গে)' }]) });
    for (const b of bills) await save('robills', { ...b, deleted: true, deletedBy: cfg.name, deletedAt: at });
    await save('ros', { ...ro, deleted: true, deletedBy: cfg.name, deletedAt: at });
    toast('RO মুছে ফেলা হয়েছে'); location.hash = '#ros';
  };
  const mk = $('#mk'); if (mk) mk.onclick = async () => {
    if (!confirm(`${bn(open.length)}টা গাড়ির বিল বানাবেন?\nদেয় ${rs(Co.payable)}`)) return;
    mk.disabled = true; const rec = { id: uid(), no: nextNo('robills'), roId: ro.id, loadIds: open.map(l => l.id), date: $('#bd').value || today(), createdBy: cfg.name, createdAt: Date.now(), createdDev: cfg.deviceId };
    await save('robills', rec); await queueMail('robill', rec.id, `বিল বানিয়েছেন ${cfg.name}`); toast('বিল তৈরি হয়েছে'); location.hash = '#robill/' + rec.id;
  };
}

/* ---------- পাতা: গাড়ির ওজন লেখা ---------- */
const LOAD_FIELDS = [['date', 'তারিখ'], ['truck', 'গাড়ির নম্বর'], ['g1', 'প্রথম কাটা Gross'], ['t1', 'প্রথম কাটা Tare'], ['g2', 'দ্বিতীয় কাটা Gross'], ['t2', 'দ্বিতীয় কাটা Tare']];
function scrLoadForm(l, q) {
  const isNew = !l; if (l && l.deleted) l = null;
  const roId = l ? l.roId : (q && q.get('ro')) || ''; const ro = S.ros.get(roId);
  const ros = live('ros').sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const last = sessionStorage.getItem('lastLoadDate');
  const d = l || { roId, date: (q && q.get('d')) || last || today(), truck: '', g1: '', t1: '', g2: '', t2: '' };
  const serial = l ? roLoads(l.roId).findIndex(x => x.id === l.id) + 1 : roLoads(roId).length + 1;
  setTitle(isNew ? 'গাড়ির ওজন লেখা' : 'গাড়ির ওজন বদলান');
  const v = x => esc(x ?? ''); const R = rules(); const k1 = ro ? ro.k1 : R.k1, k2 = ro ? ro.k2 : R.k2;
  const billed = l && billedLoadIds().get(l.id);
  view().innerHTML = `<div class="mut">${isNew ? 'লিখছেন' : 'বদলাচ্ছেন'}: ${esc(cfg.name)} · লাইন নং ${bn(serial)}</div>
${billed ? `<div class="card warn">এই গাড়ি বিল নং ${bn(billed.no)}-এ আছে। বদলালে সেই বিলের হিসাবও বদলে যাবে — নতুন PDF পাঠাতে হবে।</div>` : ''}
<div class="wide2"><div style="display:flex;flex-direction:column;gap:12px">
<label class="f" for="l0">কোন RO<select class="i" id="l0">${ros.map(r => `<option value="${r.id}" ${r.id === d.roId ? 'selected' : ''}>${esc(r.roNo)} · ${esc(partyName(r.partyId))}</option>`).join('')}</select></label>
<div class="g2"><label class="f" for="l1">তারিখ<input class="i" type="date" id="l1" value="${v(d.date)}"></label><label class="f" for="l2">গাড়ির নম্বর<input class="i" id="l2" list="dlTruck" value="${v(d.truck)}" autocapitalize="characters" placeholder="WB41D-0191"></label></div>
<div class="sec" id="k1h">${esc(k1)} (মাল ওঠা)</div>
<div class="card"><div class="g2"><label class="f" for="a1">Gross (কেজি)<input class="i" id="a1" inputmode="decimal" value="${v(d.g1)}"></label><label class="f" for="a2">Tare (কেজি)<input class="i" id="a2" inputmode="decimal" value="${v(d.t1)}"></label></div>
<div><div class="mut" style="margin-bottom:4px">Net (নিজে হিসাব)</div><div class="autov" id="n1"></div></div></div>
</div><div style="display:flex;flex-direction:column;gap:12px">
<div class="sec" id="k2h">${esc(k2)} (মাল নামা)</div>
<div class="card"><div class="g2"><label class="f" for="b1">Gross (কেজি)<input class="i" id="b1" inputmode="decimal" value="${v(d.g2)}"></label><label class="f" for="b2">Tare (কেজি)<input class="i" id="b2" inputmode="decimal" value="${v(d.t2)}"></label></div>
<div><div class="mut" style="margin-bottom:4px">Net (নিজে হিসাব)</div><div class="autov" id="n2"></div></div></div>
<div class="card" id="shc" style="gap:6px"></div>
<div class="g2"><button class="btn" id="sv1">সেভ করুন</button>${isNew ? '<button class="btn p" id="sv2">সেভ, পরের গাড়ি</button>' : '<span></span>'}</div>
${isNew ? '<div class="mut" style="text-align:center">"পরের গাড়ি" চাপলে RO আর তারিখ একই থাকবে, শুধু গাড়ি আর ওজন নতুন করে লিখবেন</div>' : ''}
${!isNew && isOwner() && !billed ? '<button class="btn d" id="del">🗑 এই গাড়ির লাইন মুছুন</button>' : ''}
${!isNew && (l.history || []).length ? `<div class="sec">কে লিখেছে, কে বদলেছে</div><div class="card" style="gap:10px">${(l.history || []).slice().reverse().map(h => h.kind === 'new' ? `<div class="hist"><div class="mut">${fmtT(h.at)}</div><div><b>${esc(h.by)}</b> লিখেছেন</div></div>` : `<div class="hist"><div class="mut">${fmtT(h.at)}</div><div><b>${esc(h.by)}</b> বদলেছেন — ${esc(h.field)}: <s>${esc(h.old)}</s> → <b>${esc(h.new)}</b></div></div>`).join('')}</div>` : ''}
</div></div>`;
  $('#dlTruck') || document.body.insertAdjacentHTML('beforeend', '<datalist id="dlTruck"></datalist>');
  $('#dlTruck').innerHTML = [...new Set(live('loads').map(x => x.truck))].map(t => `<option value="${esc(t)}">`).join('');
  const calc = () => {
    const r = S.ros.get($('#l0').value) || {}; $('#k1h').textContent = (r.k1 || R.k1) + ' (মাল ওঠা)'; $('#k2h').textContent = (r.k2 || R.k2) + ' (মাল নামা)';
    const x = { g1: $('#a1').value, t1: $('#a2').value, g2: $('#b1').value, t2: $('#b2').value }; const c = loadCalc(x, r);
    const has1 = num(x.g1) && num(x.t1), has2 = num(x.g2) && num(x.t2);
    $('#n1').textContent = has1 ? bn(nfmt(c.n1)) + ' কেজি' : '—'; $('#n2').textContent = has2 ? bn(nfmt(c.n2)) + ' কেজি' : '—';
    const fq = (r.basis === 'k2' ? c.n2 : c.n1) / 100;
    $('#shc').className = 'card ' + (c.ex ? 'bd-r' : 'bd-g');
    $('#shc').innerHTML = has1 && has2 ? `<div class="row"><span>শর্টেজ</span><b>${bn(nfmt(c.sh))} কেজি</b></div><div class="row"><span>ছাড় ${bn(nfmt(num(r.allowance)))} কেজির বেশি</span><b style="color:${c.ex ? 'var(--red)' : 'var(--green)'}">${bn(nfmt(c.ex))} কেজি</b></div><div class="row" style="border-top:1px dashed #9aa0a8;padding-top:6px"><span>এই গাড়িতে শর্টেজ কাটা যাবে</span><b style="color:${c.ex ? 'var(--red)' : 'var(--green)'}">${rs(c.ex * num(r.shortRate))}</b></div><div class="mut">${bn(nfmt(c.ex))} কেজি × ₹${bn(nfmt(num(r.shortRate)))} · ভাড়া হবে ${bn(nfmt(fq))} কুইন্টাল × ₹${bn(nfmt(num(r.freightRate)))} = ${rs(fq * num(r.freightRate))}</div>` : '<div class="mut">দুই কাটার ওজন লিখলে শর্টেজ নিজে থেকে হিসাব হবে</div>';
  };
  ['a1', 'a2', 'b1', 'b2'].forEach(id => $('#' + id).oninput = calc); $('#l0').onchange = calc; calc();
  const doSave = async next => {
    const nv = { roId: $('#l0').value, date: $('#l1').value, truck: toEn($('#l2').value).toUpperCase().replace(/\s+/g, '').trim(), g1: num($('#a1').value), t1: num($('#a2').value), g2: num($('#b1').value), t2: num($('#b2').value) };
    if (!nv.roId) return toast('আগে একটা RO লিখুন'); if (!nv.date) return toast('তারিখ দিন'); if (!nv.truck) return toast('গাড়ির নম্বর লিখুন');
    if (!nv.g1 || !nv.t1 || !nv.g2 || !nv.t2) return toast('দুই কাটার Gross আর Tare চারটেই লিখুন');
    if (nv.t1 >= nv.g1 || nv.t2 >= nv.g2) return toast('Tare-এর ওজন Gross-এর চেয়ে কম হওয়া উচিত — দেখে নিন');
    let rec;
    if (isNew) rec = { id: uid(), ...nv, createdBy: cfg.name, createdAt: Date.now(), createdDev: cfg.deviceId, history: [{ at: Date.now(), by: cfg.name, kind: 'new' }] };
    else { const ch = []; LOAD_FIELDS.forEach(([k, lbl]) => { if (String(l[k] ?? '') !== String(nv[k] ?? '')) ch.push({ at: Date.now(), by: cfg.name, field: lbl, old: k === 'date' ? fmtD(l[k]) : String(l[k] ?? ''), new: k === 'date' ? fmtD(nv[k]) : String(nv[k]) }); });
      if (!ch.length && l.roId === nv.roId) { toast('কিছু বদলানো হয়নি'); location.hash = '#ro/' + l.roId; return; }
      rec = { ...l, ...nv, history: (l.history || []).concat(ch) }; }
    await save('loads', rec); sessionStorage.setItem('lastLoadDate', nv.date);
    if (billed) await queueMail('robill', billed.id, `গাড়ির ওজন বদলেছেন ${cfg.name}`);
    toast('সেভ হয়েছে');
    if (next) { scrLoadForm(null, new URLSearchParams('ro=' + nv.roId + '&d=' + nv.date)); history.replaceState(null, '', '#load/new?ro=' + nv.roId); $('#l2').focus(); }
    else location.hash = '#ro/' + nv.roId;
  };
  $('#sv1').onclick = () => doSave(false); const s2 = $('#sv2'); if (s2) s2.onclick = () => doSave(true);
  const del = $('#del'); if (del) del.onclick = async () => { if (!twiceSure(serial, 'গাড়ির লাইন')) return; await save('loads', { ...l, deleted: true, history: (l.history || []).concat([{ at: Date.now(), by: cfg.name, field: 'লাইন', old: 'ছিল', new: 'মোছা' }]) }); toast('মুছে ফেলা হয়েছে'); location.hash = '#ro/' + l.roId; };
}

/* ---------- পাতা: বিল ---------- */
function scrRoBill(b) {
  if (!b || b.deleted) { setTitle('বিল'); view().innerHTML = '<div class="card">বিলটা পাওয়া যায়নি বা মুছে ফেলা হয়েছে।</div>'; return; }
  const ro = S.ros.get(b.roId) || {}; const loads = (b.loadIds || []).map(id => S.loads.get(id)).filter(l => l && !l.deleted); const C = roCalc(ro, loads); const R = rules();
  setTitle('বিল নং ' + bn(b.no));
  view().innerHTML = `<div class="card bd-g"><div class="row"><b style="font-size:17px">${esc(partyName(ro.partyId))}</b><span class="mut">${fmtD(b.date)}</span></div>
<div class="mut">RO ${esc(ro.roNo)} · ${bn(loads.length)}টা গাড়ি · বানিয়েছেন ${esc(b.createdBy)}</div>
<div class="sum" style="display:flex;flex-direction:column;gap:5px;font-size:14px"><div><span>ভাড়া (${bn(nfmt(C.qty))} কুইন্টাল × ₹${bn(nfmt(num(ro.freightRate)))})</span><span>${rs(C.freight)}</span></div>
<div class="minus"><span>− শর্টেজ (${bn(nfmt(C.T.ex))} কেজি × ₹${bn(nfmt(num(ro.shortRate)))})</span><span>${rs(C.shortAmt)}</span></div><div><span>বাকি</span><span>${rs(C.balance)}</span></div>
<div class="minus"><span>− TDS ${bn(nfmt(num(ro.tds)))}%</span><span>${rs(C.tds)}</span></div><div class="tot" style="color:var(--green)"><span>দেয় (Balance Payable)</span><span>${rs(C.payable)}</span></div></div></div>
${billPaySectionHTML(b)}
<div class="sec">বিল পাঠানো</div>
<button class="btn w" id="sh" disabled>PDF তৈরি হচ্ছে…</button>
<div class="g2"><button class="btn" id="dl">PDF নামান</button>${R.excel !== false ? '<button class="btn" id="xl">Excel নামান</button>' : '<span></span>'}</div>
<a class="btn" href="#ro/${b.roId}">RO-তে ফিরুন</a>
${!isOwner() ? '' : billPays(b).length ? '<div class="card warn"><b>🗑 এই বিল এখন মোছা যাবে না</b><div>এই বিলে টাকা পাওয়ার লাইন আছে। মুছতে চাইলে আগে সেগুলো মুছুন বা অ্যাডভান্সে সরিয়ে দিন।</div></div>' : '<button class="btn d" id="del">🗑 বিলটা মুছুন</button><div class="mut">মুছলে গাড়িগুলো আবার "বিল হয়নি" তালিকায় ফিরে যাবে।</div>'}`;
  let blob = null; const name = roBillFile(b) + '.pdf';
  makePdf(roBillPages(b)).then(x => { blob = x; const sh = $('#sh'); if (sh) { sh.disabled = false; sh.textContent = 'PDF → WhatsApp'; } }).catch(() => { const sh = $('#sh'); if (sh) sh.textContent = 'PDF তৈরি হয়নি'; });
  $('#sh').onclick = () => blob && shareFile(blob, name, (S.parties.get(ro.partyId) || {}).phone);
  $('#dl').onclick = async () => download(blob || await makePdf(roBillPages(b)), name);
  const xl = $('#xl'); if (xl) xl.onclick = async () => { try { download(await roBillExcel(b), roBillFile(b) + '.xlsx'); } catch (e) { toast('Excel তৈরি হয়নি'); } };
  const del = $('#del'); if (del) del.onclick = async () => { if (!twiceSure(b.no, 'RO')) return; await save('robills', { ...b, deleted: true, deletedBy: cfg.name, deletedAt: Date.now() }); toast('বিল মুছে ফেলা হয়েছে'); location.hash = '#ro/' + b.roId; };
}

/* ---------- পাতা: পার্টি ---------- */
function scrParties() {
  setTitle('পার্টি');
  const ps = live('parties').sort((a, b) => a.name.localeCompare(b.name));
  view().innerHTML = `<a class="btn o" href="#party/new">+ নতুন পার্টি</a><div class="list">${ps.map(p => `<a class="item" href="#party/${p.id}"><span><b>${esc(p.name)}</b>${p.phone ? `<br><span class="mut">${esc(p.phone)}</span>` : ''}</span>${payChip(partyLedger(p.id).due)}</a>`).join('') || '<div class="item mut">এখনও কোনো পার্টি নেই</div>'}</div>`;
}
function scrParty(p, q) {
  const isNew = !p; const d = p || { name: '', phone: '', pan: '', tds: '' }; const v = x => esc(x ?? '');
  setTitle(isNew ? 'নতুন পার্টি' : 'পার্টি');
  view().innerHTML = `<div class="sec">বিলে যে নাম ছাপা হবে (ইংরেজিতে)</div>
<div class="card"><label class="f" for="y1">পার্টির নাম (বিলে ঠিক যেমন ছাপা হবে)<input class="i" id="y1" value="${v(d.name)}" placeholder="B R GRAINS PVT LTD" autocapitalize="characters"></label>
<div class="mut" style="margin-top:-4px">একটাই ঘর — যেভাবে লিখবেন, বিলে "BILL TO"-র নিচে হুবহু সেভাবেই ছাপা হবে।</div>
<div class="g2"><label class="f" for="y2">ফোন / WhatsApp<input class="i" id="y2" inputmode="tel" value="${v(d.phone)}"></label><label class="f" for="y3">PAN (ঐচ্ছিক)<input class="i" id="y3" value="${v(d.pan)}" autocapitalize="characters"></label></div></div>
<div class="sec">এই পার্টির TDS</div>
<div class="card"><label class="f" for="y4">TDS (%) — ফাঁকা রাখলে বিলের নিয়মের হার<input class="i" id="y4" inputmode="decimal" value="${v(d.tds)}"></label>
<div class="mut">এই পার্টির জন্য নতুন RO খুললে এই হার নিজে বসবে। কত % লাগবে তা আপনার CA-র কাছ থেকে জেনে নিন।</div></div>
<button class="btn p" id="sv">সেভ করুন</button>${!isNew ? partyLedgerHTML(p.id) : ''}`;
  $('#sv').onclick = async () => {
    const name = $('#y1').value.trim(); if (!name) return toast('পার্টির নাম লিখুন');
    const t = $('#y4').value.trim(); const rec = { ...(p || { id: uid(), createdAt: Date.now() }), name, phone: $('#y2').value.trim(), pan: $('#y3').value.trim().toUpperCase(), tds: t === '' ? '' : num(t) };
    await save('parties', rec); toast('সেভ হয়েছে');
    if (q && q.get('back') === 'ro') { sessionStorage.setItem('newParty', rec.id); location.hash = '#ronew'; } else location.hash = '#parties';
  };
}

/* ---------- সেটিং: বিলের নিয়ম ---------- */
function rulesSettingsHTML() {
  const R = rules(); const v = x => esc(x ?? '');
  return `<div class="sec">RO বিলের নিয়ম</div><div class="card">
<div class="mut">নতুন RO খুললে এগুলো নিজে থেকে বসে যাবে। কোনো RO-তে আলাদা হলে সেই RO-তে বদলে নেবেন। কোম্পানির নাম, ঠিকানা আর GST বিলে ইংরেজিতে ছাপা হয় — উপরের "বিলের হেডিং"-এ ইংরেজিতে লিখুন।</div>
<div class="g2"><label class="f" for="r1">ভাড়ার দর (₹/কুইন্টাল)<input class="i" id="r1" inputmode="decimal" value="${v(R.freightRate)}"></label><label class="f" for="r2">শর্টেজের দর (₹/কেজি)<input class="i" id="r2" inputmode="decimal" value="${v(R.shortRate)}"></label></div>
<div class="g2"><label class="f" for="r3">শর্টেজ ছাড় (কেজি/গাড়ি)<input class="i" id="r3" inputmode="decimal" value="${v(R.allowance)}"></label><label class="f" for="r4">TDS (%)<input class="i" id="r4" inputmode="decimal" value="${v(R.tds)}"></label></div>
<label class="f" for="r5">ভাড়া কোন কাটার ওজনে<select class="i" id="r5"><option value="k1" ${R.basis !== 'k2' ? 'selected' : ''}>প্রথম কাটা (মাল ওঠা)</option><option value="k2" ${R.basis === 'k2' ? 'selected' : ''}>দ্বিতীয় কাটা (মাল নামা)</option></select></label>
<label class="f" for="r6">টাকা গোল করা<select class="i" id="r6"><option value="1" ${R.round !== false ? 'selected' : ''}>পুরো টাকায় (৯২৯.৬০ → ৯৩০)</option><option value="0" ${R.round === false ? 'selected' : ''}>পয়সা সমেত</option></select></label>
<div class="g2"><label class="f" for="r7">প্রথম কাটার নাম<input class="i" id="r7" value="${v(R.k1)}"></label><label class="f" for="r8">দ্বিতীয় কাটার নাম<input class="i" id="r8" value="${v(R.k2)}"></label></div>
<div class="g2"><label class="f" for="r9">সই-এর নিচের নাম<input class="i" id="r9" value="${v(R.sigName)}"></label><label class="f" for="r10">পদ<input class="i" id="r10" value="${v(R.sigTitle)}"></label></div>
<label class="row" for="r11" style="font-size:14px"><span>PDF-এর সঙ্গে Excel ফাইলও নামানো</span><input type="checkbox" id="r11" ${R.excel !== false ? 'checked' : ''} style="width:22px;height:22px"></label>
<label class="row" for="r12" style="font-size:14px"><span>বিলে QR যাচাই নম্বর</span><input type="checkbox" id="r12" ${R.qr !== false ? 'checked' : ''} style="width:22px;height:22px"></label>
<button class="btn p s" id="rsv">নিয়ম সেভ করুন</button></div>`;
}
function bindRules() {
  const b = $('#rsv'); if (!b) return;
  b.onclick = async () => { await save('shared', { ...(S.shared.get('rules') || {}), id: 'rules', freightRate: num($('#r1').value), shortRate: num($('#r2').value), allowance: num($('#r3').value), tds: num($('#r4').value), basis: $('#r5').value, round: $('#r6').value === '1', k1: $('#r7').value.trim() || RULES_DEF.k1, k2: $('#r8').value.trim() || RULES_DEF.k2, sigName: $('#r9').value.trim(), sigTitle: $('#r10').value.trim(), excel: $('#r11').checked, qr: $('#r12').checked }); toast('নিয়ম সেভ হয়েছে'); route(); };
}

/* ---------- যাচাই: RO বিল ---------- */
function roVerdict(b, aKey) {
  const ro = S.ros.get(b.roId) || {}; const loads = (b.loadIds || []).map(id => S.loads.get(id)).filter(l => l && !l.deleted); const C = roCalc(ro, loads);
  const ok = !b.deleted && !(aKey && aKey !== amtKey('robill', b));
  const got = billPays(b).reduce((a, p) => a + num(p.amount), 0); const lines = [`Freight Bill নং <b>${bn(b.no)}</b> · ${fmtD(b.date)}`, `${esc(partyName(ro.partyId))} · RO ${esc(ro.roNo)}`, `${bn(loads.length)}টা গাড়ি · <b>আসল দেয়: ${rs(C.payable)}</b>`, `পাওয়া গেছে ${rs(got)} · ${C.payable - got > 0.5 ? `<b style="color:var(--red)">বাকি ${rs(C.payable - got)}</b>` : '<b style="color:var(--green)">পুরো পাওয়া গেছে</b>'}`];
  const title = b.deleted ? 'বাতিল বিল — এটা দেখিয়ে টাকা চাওয়া যাবে না' : !ok ? 'কারচুপি করা বিল — QR-এর টাকা আসল খাতার সঙ্গে মিলছে না' : 'আসল বিল';
  return `<div class="card ${ok ? 'bd-g' : 'bd-r'}" style="gap:8px"><div style="font-size:20px;font-weight:700;color:${ok ? 'var(--green)' : 'var(--red)'}">${ok ? '✓' : '✗'} ${title}</div>${lines.map(l => `<div style="font-size:15px">${l}</div>`).join('')}<div class="mut">কাগজে ছাপা টাকা ওপরের আসল টাকার সঙ্গে মিলিয়ে নিন।</div></div>`;
}


/* ---------- RO বিল: পার্টির কাছ থেকে টাকা পাওয়া (হাতে লেখা) ---------- */
const PAY_MODES = [['bank', 'ব্যাংক', 'Bank'], ['cash', 'নগদ', 'Cash'], ['cheque', 'চেক', 'Cheque'], ['upi', 'UPI', 'UPI']];
const modeBn = m => (PAY_MODES.find(x => x[0] === m) || ['', m])[1];
const modeEn = m => (PAY_MODES.find(x => x[0] === m) || ['', '', m])[2];
function billPayable(b) { const ro = S.ros.get(b.roId) || {}; return roCalc(ro, (b.loadIds || []).map(id => S.loads.get(id)).filter(l => l && !l.deleted)).payable; }
function billPays(b) { return live('rpays').filter(p => p.billId === b.id).sort((a, c) => (a.date || '').localeCompare(c.date || '') || (a.createdAt || 0) - (c.createdAt || 0)); }
function billBalance(b) { return billPayable(b) - billPays(b).reduce((a, p) => a + num(p.amount), 0); }
function partyBills(pid) { return live('robills').filter(b => (S.ros.get(b.roId) || {}).partyId === pid).sort((a, c) => (a.date || '').localeCompare(c.date || '') || a.no - c.no); }
function partyLedger(pid) { const bills = partyBills(pid); const billed = bills.reduce((a, b) => a + billPayable(b), 0); const pays = live('rpays').filter(p => p.partyId === pid); const got = pays.reduce((a, p) => a + num(p.amount), 0); return { bills, billed, pays, got, due: billed - got }; }
function payChip(bal) { const s = statusOf(bal); return `<span class="chip ${s.cls}${s.blink ? ' blink' : ''}">${s.cls === 'g' ? '✓ টাকা পুরো পেয়েছি' : (bal > 0 ? 'পাওনা বাকি ' : 'বেশি পেয়েছি ') + rs(Math.abs(bal))}</span>`; }
function paysTableHTML(pays) {
  return `<div class="list">${pays.map(p => `<a class="item" href="#rpay/${p.id}"><span style="display:flex;flex-direction:column"><span>${fmtD(p.date)} · ${esc(modeBn(p.mode))}${p.billId ? ` · বিল নং ${bn((S.robills.get(p.billId) || {}).no || '')}` : ' · <b>অ্যাডভান্স</b>'}</span>${p.note ? `<span class="mut">${esc(p.note)}</span>` : ''}</span><b>${rs(p.amount)}</b></a>`).join('') || '<div class="item mut">এখনও কোনো টাকা লেখা হয়নি</div>'}</div>`;
}
function billPaySectionHTML(b) {
  const pays = billPays(b); const got = pays.reduce((a, p) => a + num(p.amount), 0); const bal = billPayable(b) - got; const s = statusOf(bal);
  return `<div class="sec">টাকা পাওয়ার হিসাব</div>
<div class="card ${s.cls === 'g' ? 'bd-g' : 'bd-r'}" style="gap:6px"><div class="sum" style="display:flex;flex-direction:column;gap:4px;font-size:14px"><div><span>বিলের দেয়</span><span>${rs(billPayable(b))}</span></div><div><span>পেয়েছি (${bn(pays.length)} বারে)</span><span>${rs(got)}</span></div>
<div class="tot ${s.blink ? 'blink' : ''}" style="color:${s.cls === 'g' ? 'var(--green)' : 'var(--red)'}"><span>${s.cls === 'g' ? '✓ পুরো পেয়েছি' : bal > 0 ? 'পাওনা বাকি' : 'বেশি পেয়েছি'}</span><span>${rs(Math.abs(bal))}</span></div></div></div>
${paysTableHTML(pays)}
<a class="btn p" href="#rpay/new?bill=${b.id}">+ টাকা পেলাম</a>`;
}
function scrPayForm(p, q) {
  const isNew = !p; if (p && p.deleted) p = null;
  const bill0 = isNew && q && q.get('bill') ? S.robills.get(q.get('bill')) : null;
  const pid = p ? p.partyId : bill0 ? (S.ros.get(bill0.roId) || {}).partyId : (q && q.get('party')) || '';
  const d = p || { partyId: pid, billId: bill0 ? bill0.id : '', date: today(), amount: '', mode: 'bank', note: '' };
  setTitle(isNew ? 'টাকা পেলাম' : 'টাকা পাওয়া বদলান');
  const parties = live('parties').sort((a, b) => a.name.localeCompare(b.name)); const v = x => esc(x ?? '');
  const billOpts = pidX => partyBills(pidX).map(b => { const bal = billBalance(b) + (p && p.billId === b.id ? num(p.amount) : 0); return `<option value="${b.id}" ${b.id === d.billId ? 'selected' : ''}>বিল নং ${bn(b.no)} · ${fmtD(b.date)} · বাকি ${rs(bal)}</option>`; }).join('');
  view().innerHTML = `<div class="card">
<label class="f" for="q1">পার্টি<select class="i" id="q1">${parties.map(x => `<option value="${x.id}" ${x.id === d.partyId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
<label class="f" for="q2">কোন বিলের জন্য<select class="i" id="q2"><option value="">অ্যাডভান্স / কোনো নির্দিষ্ট বিল নয়</option>${billOpts(d.partyId)}</select></label>
<div class="g2"><label class="f" for="q3">তারিখ<input class="i" type="date" id="q3" value="${v(d.date)}"></label><label class="f" for="q4">কত টাকা (₹)<input class="i" id="q4" inputmode="decimal" value="${v(d.amount)}" style="font-weight:700;font-size:18px"></label></div>
<label class="f" for="q5">কীভাবে পেলেন<select class="i" id="q5">${PAY_MODES.map(m => `<option value="${m[0]}" ${m[0] === d.mode ? 'selected' : ''}>${m[1]}</option>`).join('')}</select></label>
<label class="f" for="q6">নোট (চেক নং, UTR ইত্যাদি — ঐচ্ছিক)<input class="i" id="q6" value="${v(d.note)}"></label>
<div id="qinfo" class="mut"></div></div>
<button class="btn p" id="sv">সেভ করুন</button>
${!isNew && isOwner() ? '<button class="btn d" id="del">🗑 এই টাকা পাওয়ার লাইন মুছুন</button>' : ''}`;
  const info = () => { const b = S.robills.get($('#q2').value); const amt = num($('#q4').value); if (!b) { $('#qinfo').textContent = 'অ্যাডভান্স হিসেবে পার্টির খাতায় জমা থাকবে। পরে এই লাইন খুলে কোনো বিলের সঙ্গে জুড়ে দিতে পারবেন।'; return; } const bal = billBalance(b) + (p && p.billId === b.id ? num(p.amount) : 0) - amt; $('#qinfo').innerHTML = `এটা লিখলে বিল নং ${bn(b.no)}-এর ${bal > 0.5 ? `<b style="color:var(--red)">বাকি থাকবে ${rs(bal)}</b>` : bal < -0.5 ? `<b style="color:var(--red)">${rs(-bal)} বেশি হবে</b>` : '<b style="color:var(--green)">পুরো মিটে যাবে</b>'}`; };
  $('#q1').onchange = () => { $('#q2').innerHTML = '<option value="">অ্যাডভান্স / কোনো নির্দিষ্ট বিল নয়</option>' + billOpts($('#q1').value); info(); };
  $('#q2').onchange = info; $('#q4').oninput = info; info();
  $('#sv').onclick = async () => {
    const nv = { partyId: $('#q1').value, billId: $('#q2').value, date: $('#q3').value, amount: num($('#q4').value), mode: $('#q5').value, note: $('#q6').value.trim() };
    if (!nv.partyId) return toast('পার্টি বাছুন'); if (!nv.date) return toast('তারিখ দিন'); if (!nv.amount) return toast('টাকার অঙ্ক লিখুন');
    const rec = isNew ? { id: uid(), ...nv, createdBy: cfg.name, createdAt: Date.now(), createdDev: cfg.deviceId } : { ...p, ...nv, editedBy: cfg.name };
    await save('rpays', rec);
    if (rec.billId) await queueMail('robill', rec.billId, `টাকা পাওয়া লিখেছেন ${cfg.name}`);
    toast('সেভ হয়েছে'); location.hash = rec.billId ? '#robill/' + rec.billId : '#party/' + rec.partyId;
  };
  const del = $('#del'); if (del) del.onclick = async () => {
    if (!confirm(`⚠️ প্রথম সতর্কতা\n\n${fmtD(p.date)}-এর ${rs(p.amount)} টাকা পাওয়ার লাইন মুছতে চলেছেন।\nসত্যিই মুছবেন?`)) return;
    const t = prompt(`⚠️ দ্বিতীয় সতর্কতা\n\nভুল করে হাত লেগে যাতে মুছে না যায়, তাই টাকার অঙ্কটা (${bn(Math.round(num(p.amount)))}) লিখে OK চাপুন।`, ''); if (t === null) return;
    if (Math.round(num(t)) !== Math.round(num(p.amount))) { alert('অঙ্ক মেলেনি — মোছা হয়নি।'); return; }
    await save('rpays', { ...p, deleted: true, deletedBy: cfg.name, deletedAt: Date.now() }); toast('মুছে ফেলা হয়েছে'); location.hash = p.billId ? '#robill/' + p.billId : '#party/' + p.partyId;
  };
}
function partyLedgerHTML(pid) {
  const L = partyLedger(pid);
  return `<div class="sec">এই পার্টির টাকার হিসাব</div>
<div class="card ${Math.abs(L.due) > 0.5 ? 'bd-r' : 'bd-g'}" style="gap:6px"><div class="sum" style="display:flex;flex-direction:column;gap:4px;font-size:14px"><div><span>সব বিলের দেয় (${bn(L.bills.length)}টা বিল)</span><span>${rs(L.billed)}</span></div><div><span>মোট পেয়েছি</span><span>${rs(L.got)}</span></div>
<div class="tot" style="color:${Math.abs(L.due) > 0.5 ? 'var(--red)' : 'var(--green)'}"><span>${L.due > 0.5 ? 'মোট পাওনা বাকি' : L.due < -0.5 ? 'বেশি পেয়েছি (অ্যাডভান্স)' : '✓ সব হিসাব মিটে গেছে'}</span><span>${rs(Math.abs(L.due))}</span></div></div></div>
${L.bills.length ? `<div class="list">${L.bills.slice().reverse().map(b => `<a class="item" href="#robill/${b.id}"><span>বিল নং ${bn(b.no)} · ${fmtD(b.date)}<br><span class="mut">RO ${esc((S.ros.get(b.roId) || {}).roNo || '')}</span></span>${payChip(billBalance(b))}</a>`).join('')}</div>` : ''}
<div class="sec">টাকা পাওয়ার তালিকা</div>${paysTableHTML(L.pays.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')))}
<a class="btn p" href="#rpay/new?party=${pid}">+ টাকা পেলাম (অ্যাডভান্স বা কোনো বিলের)</a>`;
}
function roPaymentsPdfHTML(b) {
  const pays = billPays(b); if (!pays.length) return '';
  const got = pays.reduce((a, p) => a + num(p.amount), 0); const bal = billPayable(b) - got;
  return `<table class="st pays"><thead><tr><th class="l">Payment Received — Date</th><th>Mode</th><th>Amount (₹)</th></tr></thead><tbody>
${pays.map(p => `<tr><td class="l">${dEn(p.date)}</td><td>${esc(modeEn(p.mode))}</td><td>${inrEn(num(p.amount))}</td></tr>`).join('')}
<tr><td class="l"><b>Total Received</b></td><td></td><td><b>${inrEn(got)}</b></td></tr>
<tr class="${Math.abs(bal) > 0.5 ? 'due' : 'pay'}"><td class="l">${bal > 0.5 ? 'BALANCE DUE' : bal < -0.5 ? 'EXCESS RECEIVED' : 'FULLY PAID'}</td><td></td><td>₹ ${inrEn(Math.abs(bal))}</td></tr></tbody></table>`;
}

/* ---------- শুরু ---------- */
async function start() {
  await openDB();
  cfg = (await kvGet('cfg')) || {};
  if (!cfg.deviceId) { cfg.deviceId = uid(); cfg.role = 'owner'; await saveCfg(); }
  await loadAll();
  const vm = location.hash.match(/^#verify=([^&]+)(?:&a=([\d-]+))?/);
  if (vm) history.replaceState(null, '', location.pathname + '#verify?c=' + encodeURIComponent(decodeURIComponent(vm[1])) + (vm[2] ? '&a=' + vm[2] : ''));
  const m = location.hash.match(/^#join=(.+)$/);
  if (m) {
    const u = decodeURIComponent(m[1]); history.replaceState(null, '', location.pathname + '#ros');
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
