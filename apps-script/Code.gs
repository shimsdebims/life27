/**
 * life27 – Google Sheet backend (Apps Script web app).
 *
 * 1. Open a blank Google Sheet → Extensions → Apps Script. Paste this file.
 * 2. Set TOKEN to a long random phrase (this is your password; keep it private).
 * 3. Optional: paste your plan JSON into SEED (or edit the Config tab later).
 * 4. Run setup() once and approve the permissions.
 * 5. Deploy → New deployment → Web app. Execute as: Me. Who has access: Anyone.
 * 6. Copy the /exec URL into the app's Connect screen with your TOKEN.
 *
 * Every tab stays readable: one row per day, record, project. The json column is what the app reads.
 */
const TOKEN = 'CHANGE-ME-to-a-long-random-phrase';
const SEED = null; // your plan config object, e.g. { year: 2027, start: '2027-01-01', money: {...}, ... }

const TABS = {
  Days: ['date', 'office', 'flag_day', 'total_spent', 'spending', 'done', 'note', 'updated', 'json'],
  Records: ['id', 'kind', 'what', 'amount', 'date', 'updated', 'json'],
  Projects: ['id', 'name', 'go_live', 'status', 'updated', 'json'],
  Config: ['id', 'updated', 'json'],
  Deleted: ['id', 'type', 'when'],
};

function sheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function setup() {
  Object.keys(TABS).forEach(sheet_);
  if (SEED && !find_('Config', 'config')) {
    upsert_('Config', 'config', ['config', new Date(), JSON.stringify({ updated: Date.now(), data: SEED })]);
  }
}

function find_(name, id) {
  const hit = sheet_(name).getRange('A:A').createTextFinder(String(id)).matchEntireCell(true).findNext();
  return hit && hit.getRow() > 1 ? hit.getRow() : 0;
}
function upsert_(name, id, row) {
  const sh = sheet_(name), r = find_(name, id);
  if (r) sh.getRange(r, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
}
function remove_(name, id) { let r; while ((r = find_(name, id))) sheet_(name).deleteRow(r); }
function tomb_(id, type) { sheet_('Deleted').appendRow(["'" + id, type, new Date()]); }
function untomb_(id) { remove_('Deleted', id); }

const num_ = v => Number(v) || 0;
const when_ = v => new Date(v || Date.now());

function dayRow_(id, d) {
  const skip = { office: 1, vapefree: 1, items: 1, hob: 1, plan: 1, tasks: 1, note: 1, updated: 1 };
  const parts = Object.keys(d).filter(k => !skip[k] && num_(d[k])).map(k => k + ' ' + num_(d[k]));
  (d.items || []).forEach(i => parts.push(i.n + ' ' + num_(i.kes)));
  const total = Object.keys(d).filter(k => !skip[k]).reduce((t, k) => t + num_(d[k]), 0) + (d.items || []).reduce((t, i) => t + num_(i.kes), 0);
  const done = Object.keys(d.hob || {}).filter(k => d.hob[k]).concat(Object.keys(d.plan || {}).filter(k => d.plan[k])).join(', ');
  return ["'" + id, !!d.office, !!d.vapefree, total, parts.join('; '), done, d.note || '', when_(d.updated), JSON.stringify(d)];
}

function doPost(e) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.token !== TOKEN) return json_({ ok: false, error: 'bad token' });
    (body.ops || []).forEach(op => {
      const d = op.data || {};
      switch (op.type) {
        case 'day': upsert_('Days', op.id, dayRow_(op.id, d)); untomb_(op.id); break;
        case 'deleteDay': remove_('Days', op.id); tomb_(op.id, 'day'); break;
        case 'rec': upsert_('Records', op.id, [op.id, d.kind, d.kind === 'fund' ? d.fund : d.name, num_(d.amt), when_(d.at), when_(d.updated), JSON.stringify(d)]); break;
        case 'deleteRec': remove_('Records', op.id); tomb_(op.id, 'rec'); break;
        case 'project': upsert_('Projects', op.id, [op.id, d.name || '', d.golive ? "'" + d.golive : '', d.status || '', when_(d.updated), JSON.stringify(d)]); untomb_(op.id); break;
        case 'deleteProject': remove_('Projects', op.id); tomb_(op.id, 'project'); break;
        case 'config': upsert_('Config', 'config', ['config', when_(d.updated), JSON.stringify(d)]); break;
        case 'tasks': upsert_('Config', 'tasks', ['tasks', when_(d.updated), JSON.stringify(d)]); break;
      }
    });
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally { lock.releaseLock(); }
}

function doGet(e) {
  if ((e.parameter || {}).token !== TOKEN) return json_({ ok: false, error: 'bad token' });
  const rows = name => { const v = sheet_(name).getDataRange().getValues(); v.shift(); return v; };
  const read = (name, idCol) => {
    const out = {}, jc = TABS[name].indexOf('json');
    rows(name).forEach(r => { try { if (r[jc]) out[String(r[idCol]).replace(/^'/, '')] = JSON.parse(r[jc]); } catch (x) {} });
    return out;
  };
  const cfg = read('Config', 0);
  const deleted = {}, deletedDays = {}, deletedProjects = {};
  rows('Deleted').forEach(r => {
    const id = String(r[0]).replace(/^'/, '');
    (r[1] === 'day' ? deletedDays : r[1] === 'project' ? deletedProjects : deleted)[id] = true;
  });
  return json_({
    ok: true, days: read('Days', 0), recs: read('Records', 0), projects: read('Projects', 0),
    config: cfg.config || null, tasks: cfg.tasks || null, deleted, deletedDays, deletedProjects,
  });
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
