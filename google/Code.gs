/**
 * ট্রান্সপোর্ট বিল — মালিকের Google অংশ
 * কাজ: (১) সব ফোনের বিল এক জায়গায় রাখা ও ভাগ করা (সিঙ্ক)
 *      (২) প্রতিটা বিল মালিকের Gmail-এ পাঠানো
 *      (৩) ৬ মাসের পুরনো বিলের মেইল নিজে থেকে মুছে ফেলা
 *      (৪) শুধু মালিকের অনুমতি পাওয়া ফোনই ঢুকতে পারবে
 * এটা মালিকের নিজের Google অ্যাকাউন্টে চলে; বাইরের কোনো কোম্পানি নেই।
 */
var LABEL = 'Transport-Bill';
var KEEP = '6m'; // কতদিন মেইল থাকবে (6m = ৬ মাস, 3m = ৩ মাস)

/** একবার চালাতে হবে: খাতা (Sheet), Gmail লেবেল আর প্রতিদিনের মোছার সময় তৈরি করে */
function setup() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SHEET')) {
    var ss = SpreadsheetApp.create('ট্রান্সপোর্ট বিল — ডাটা (মুছবেন না)');
    var d = ss.getSheets()[0]; d.setName('data'); d.appendRow(['seq', 'store', 'id', 'updatedAt', 'device', 'json']);
    ss.insertSheet('devices').appendRow(['deviceId', 'name', 'role', 'status', 'token', 'time']);
    p.setProperty('SHEET', ss.getId()); p.setProperty('SEQ', '0');
  }
  if (!GmailApp.getUserLabelByName(LABEL)) GmailApp.createLabel(LABEL);
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'cleanup') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('cleanup').timeBased().everyDays(1).atHour(2).create();
  Logger.log('ঠিক আছে — এবার Deploy করুন');
}

/** প্রতিদিন রাতে নিজে থেকে চলে: পুরনো বিলের মেইল ট্র্যাশে পাঠায় */
function cleanup() {
  var threads;
  do {
    threads = GmailApp.search('label:' + LABEL + ' older_than:' + KEEP, 0, 100);
    if (threads.length) GmailApp.moveThreadsToTrash(threads);
  } while (threads.length === 100);
}

/** মালিকের ফোন হারালে: এটা একবার চালালে নতুন ফোন থেকে আবার মালিক হিসেবে যুক্ত হওয়া যাবে */
function resetOwner() {
  var sh = devSheet(); var v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (v[i][2] === 'owner') { sh.getRange(i + 1, 3, 1, 3).setValues([['old_owner', 'removed', '']]); }
  Logger.log('এবার নতুন ফোনে অ্যাপের সেটিং থেকে লিঙ্ক বসিয়ে "যুক্ত করুন" চাপুন');
}

function doGet() { return ContentService.createTextOutput('ট্রান্সপোর্ট বিল চলছে'); }
function doPost(e) {
  var out;
  try { out = handle(JSON.parse(e.postData.contents)); } catch (err) { out = { ok: false, error: String(err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function book() { return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET')); }
function devSheet() { return book().getSheetByName('devices'); }
function findDev(id) {
  var v = devSheet().getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (v[i][0] === id) return { row: i + 1, deviceId: v[i][0], name: v[i][1], role: v[i][2], status: v[i][3], token: v[i][4] };
  return null;
}
function newToken() { return Utilities.getUuid() + Utilities.getUuid(); }

function handle(q) {
  if (!PropertiesService.getScriptProperties().getProperty('SHEET')) return { ok: false, error: 'setup_not_run' };
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    var dev = findDev(q.deviceId);
    if (q.action === 'registerOwner') {
      var v = devSheet().getDataRange().getValues();
      for (var i = 1; i < v.length; i++) if (v[i][2] === 'owner' && v[i][3] === 'approved') {
        if (v[i][0] === q.deviceId) return { ok: true, token: v[i][4], role: 'owner' };
        return { ok: false, error: 'owner_exists' };
      }
      var t = newToken();
      if (dev) devSheet().getRange(dev.row, 2, 1, 5).setValues([[q.name || '', 'owner', 'approved', t, new Date()]]);
      else devSheet().appendRow([q.deviceId, q.name || '', 'owner', 'approved', t, new Date()]);
      return { ok: true, token: t, role: 'owner' };
    }
    if (q.action === 'join') {
      if (!dev) { devSheet().appendRow([q.deviceId, q.name || '', 'manager', 'pending', '', new Date()]); return { ok: true, status: 'pending' }; }
      if (dev.status === 'removed' || dev.status === 'rejected') { devSheet().getRange(dev.row, 2, 1, 5).setValues([[q.name || dev.name, dev.role === 'owner' ? 'manager' : dev.role, 'pending', '', new Date()]]); return { ok: true, status: 'pending' }; }
      return { ok: true, status: dev.status, role: dev.role, token: dev.status === 'approved' ? dev.token : '' };
    }
    if (q.action === 'status') {
      if (!dev) return { ok: true, status: 'none' };
      return { ok: true, status: dev.status, role: dev.role, token: dev.status === 'approved' ? dev.token : '' };
    }
    // এর পরের সব কাজে অনুমতি লাগবে
    if (!dev || dev.status !== 'approved' || !q.token || dev.token !== q.token) return { ok: false, error: 'auth', status: dev ? dev.status : 'none' };
    var owner = dev.role === 'owner';

    if (q.action === 'push') {
      var p = PropertiesService.getScriptProperties(); var seq = Number(p.getProperty('SEQ') || 0); var rows = [];
      (q.records || []).forEach(function (x) {
        if (!x || !x.rec || !x.rec.id) return;
        if (x.store === 'shared' && !owner) return; // হেডিং শুধু মালিক বদলাতে পারেন
        if (['trips', 'settlements', 'vehicles', 'shared', 'parties', 'ros', 'loads', 'robills', 'rpays'].indexOf(x.store) < 0) return;
        seq++; rows.push([seq, x.store, x.rec.id, x.rec.updatedAt || 0, q.deviceId, JSON.stringify(x.rec)]);
      });
      if (rows.length) book().getSheetByName('data').getRange(seq - rows.length + 2, 1, rows.length, 6).setValues(rows);
      p.setProperty('SEQ', String(seq));
      return { ok: true, seq: seq };
    }
    if (q.action === 'pull') {
      var since = Number(q.since || 0); var last = Number(PropertiesService.getScriptProperties().getProperty('SEQ') || 0);
      if (since >= last) return { ok: true, records: [], lastSeq: last, more: false };
      var n = Math.min(last - since, 1500);
      var vals = book().getSheetByName('data').getRange(since + 2, 1, n, 6).getValues();
      var recs = vals.map(function (r) { return { store: r[1], rec: JSON.parse(r[5]) }; });
      return { ok: true, records: recs, lastSeq: since + n, more: since + n < last };
    }
    if (q.action === 'mail') {
      var me = Session.getEffectiveUser().getEmail();
      var tag = ' [TB-' + Utilities.getUuid().slice(0, 8) + ']';
      var blob = Utilities.newBlob(Utilities.base64Decode(q.pdf), 'application/pdf', q.filename || 'bill.pdf');
      GmailApp.sendEmail(me, (q.subject || 'বিল') + tag, q.body || '', { attachments: [blob], name: 'ট্রান্সপোর্ট বিল অ্যাপ' });
      Utilities.sleep(2000);
      var th = GmailApp.search('subject:"' + tag.trim() + '"', 0, 1);
      var label = GmailApp.getUserLabelByName(LABEL) || GmailApp.createLabel(LABEL);
      if (th.length) th[0].addLabel(label);
      return { ok: true };
    }
    if (q.action === 'devices') {
      if (!owner) return { ok: false, error: 'owner_only' };
      var v2 = devSheet().getDataRange().getValues(); var list = [];
      for (var k = 1; k < v2.length; k++) list.push({ deviceId: v2[k][0], name: v2[k][1], role: v2[k][2], status: v2[k][3] });
      return { ok: true, devices: list };
    }
    if (q.action === 'setDevice') {
      if (!owner) return { ok: false, error: 'owner_only' };
      var tg = findDev(q.target); if (!tg || tg.role === 'owner') return { ok: false, error: 'not_found' };
      var st = ['approved', 'rejected', 'removed'].indexOf(q.status) >= 0 ? q.status : 'rejected';
      devSheet().getRange(tg.row, 4, 1, 2).setValues([[st, st === 'approved' ? (tg.token || newToken()) : '']]);
      return { ok: true };
    }
    return { ok: false, error: 'unknown_action' };
  } finally { lock.releaseLock(); }
}
