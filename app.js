'use strict';
/* ট্রান্সপোর্ট বিল — অফলাইন অ্যাপ। ডাটা থাকে ফোনে (IndexedDB), নেট এলে মালিকের Google-এ সিঙ্ক হয়। */
const APP_VERSION = '1.6.1';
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
const amtKey = (kind, r) => kind === 'trip' ? String(Math.round(net(r))) : [r.total, r.paid, r.carry].map(x => Math.round(num(x))).join('-');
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
    const stage = $('#pdfstage'); stage.innerHTML = pages.map(p => p.replace('<div class="pg">', '<div class="pg">' + wmHTML())).join('');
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
  m.innerHTML = html.replace('<div class="pg">', '<div class="pg" style="height:auto;min-height:842px">');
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
  const vm = location.hash.match(/^#verify=([^&]+)(?:&a=([\d-]+))?/);
  if (vm) { history.replaceState(null, '', location.pathname + '#verify?c=' + encodeURIComponent(decodeURIComponent(vm[1])) + (vm[2] ? '&a=' + vm[2] : '')); }
  const h = location.hash.slice(1) || 'home'; curRoute = h;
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
    default: nav('home'); return scrHome(q.get('s') || '', q.get('m') || '');
  }
}

/* ---------- বিল যাচাই ---------- */
function findByCode(code) {
  const c = vcNorm(code); if (c.length !== 8) return null;
  for (const t of S.trips.values()) if (vcOf(t.id) === c) return { kind: 'trip', r: t };
  for (const x of S.settlements.values()) if (vcOf(x.id) === c) return { kind: 'settle', r: x };
  return null;
}
function verdict(code, aKey) {
  const f = findByCode(code);
  const head = (ok, t) => `<div style="font-size:20px;font-weight:700;color:${ok ? 'var(--green)' : 'var(--red)'}">${ok ? '✓' : '✗'} ${t}</div>`;
  const claim = (ok, t) => `<div style="border-radius:10px;padding:10px 12px;font-weight:700;font-size:16px;color:#fff;background:${ok ? 'var(--green)' : 'var(--red)'}">${t}</div>`;
  const card = (ok, inner) => `<div class="card ${ok ? 'bd-g' : 'bd-r'}" style="gap:8px">${inner}</div>`;
  const lines = a => a.map(l => `<div style="font-size:15px">${l}</div>`).join('');
  if (!f) return card(false, head(false, 'নকল বিল — এই নম্বরের কোনো বিল আমাদের খাতায় নেই') + '<div>নম্বরটা ঠিক টাইপ হয়েছে কিনা একবার দেখে নিন।</div>');
  const { kind, r } = f; const out = [];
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
  const noBook = !cfg.scriptUrl && !S.trips.size && !S.settlements.size;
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
  if (own) { bindSig(); bindWm(); }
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
