// Pure logic: budgets, plan items, streaks. No React, so it's easy to test and extend.

export const MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export const DOW = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const WPM = 52 / 12;

const pad = n => String(n).padStart(2, '0');
export const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const parseKey = k => { const [a, b, c] = String(k).split('-').map(Number); return new Date(a, (b || 1) - 1, c || 1); };
export const fmt = (n, cur = 'KES') => cur + ' ' + Math.round(n || 0).toLocaleString('en-US');
export const startDate = C => parseKey(C.start);
export const isPractice = (k, C) => parseKey(k) < startDate(C);
// Budget month used for a date: practice days use the first month's plan.
export const planMonth = (d, C) => (d < startDate(C) ? 0 : d.getMonth());

export const blankDay = () => ({ office: false, vapefree: false, items: [], hob: {}, plan: {}, tasks: [], note: '', updated: 0 });
export const itemsSum = d => (d.items || []).reduce((t, i) => t + (+i.kes || 0), 0);
export const catSum = (d, C) => C.categories.reduce((s, c) => s + (+d[c.k] || 0), 0);
export const spend = (d, C) => catSum(d, C) + itemsSum(d);
// "Fun" spending: categories with fun:true, plus off-plan items.
export const fun = (d, C) => C.categories.filter(c => c.fun).reduce((s, c) => s + (+d[c.k] || 0), 0) + itemsSum(d);
export const monthKeys = (days, y, m) => Object.keys(days).filter(k => { const d = parseKey(k); return d.getMonth() === m && d.getFullYear() === y; });

export const subsTotal = C => C.money.subs.reduce((t, x) => t + (+x.usd || 0) * C.money.usd + (+x.kes || 0), 0);

// The month's plan: a budget per category, subscriptions, fund transfers, and what's left.
export function plan(m, C) {
  const od = C.money.officeDays.length;
  const cat = {};
  let fixed = 0;
  for (const c of C.categories) {
    const b = c.budget || { type: 'remainder' };
    if (b.type === 'fixed') cat[c.k] = +b.amount || 0;
    else if (b.type === 'perOfficeDay') cat[c.k] = (!b.months || b.months.includes(m)) ? Math.round(od * WPM * (+b.rate || 0)) : 0;
    else continue;
    fixed += cat[c.k];
  }
  const funds = {}; let fundSum = 0;
  for (const f of C.funds) { funds[f.k] = +(f.monthly || [])[m] || 0; fundSum += funds[f.k]; }
  const subs = Math.round(subsTotal(C));
  const remainder = Math.max(0, (+C.money.net || 0) - fixed - subs - fundSum);
  return { cat, funds, subs, remainder, fixed };
}

// Budget lines for the month view: fixed/office categories each get a line; the rest share "remainder".
export function budgetLines(m, C) {
  const p = plan(m, C), lines = [];
  const rem = C.categories.filter(c => !(c.k in p.cat)).map(c => c.k);
  for (const c of C.categories) if (c.k in p.cat) lines.push({ name: c.name, keys: [c.k], items: false, amount: p.cat[c.k] });
  lines.push({ name: C.remainderName || 'Activities & extras', keys: rem, items: true, amount: p.remainder });
  return { lines, p };
}
export const lineSpent = (line, d) => line.keys.reduce((t, k) => t + (+d[k] || 0), 0) + (line.items ? itemsSum(d) : 0);

// Plan items for a day (recurring + evening focus + work deadlines + own tasks).
export function planned(k, ctx) {
  const { C, days, projects = [] } = ctx;
  const dt = parseKey(k), wd = dt.getDay(), d = { ...blankDay(), ...(days[k] || {}) }, out = [];
  const inRange = r => (!r.from || dt >= parseKey(r.from)) && (!r.to || dt <= parseKey(r.to));
  for (const r of C.recurring) {
    if (!inRange(r)) continue;
    if (r.monthlyOn != null) {
      if (wd !== r.monthlyOn) continue;
      const doneElsewhere = monthKeys(days, dt.getFullYear(), dt.getMonth()).some(x => x !== k && days[x]?.hob?.[r.hobby]);
      if (doneElsewhere && !d.hob[r.hobby]) continue;
    } else if (r.days && !r.days.includes(wd)) continue;
    out.push(item(r.id, r.title, r.area, r.kind, r.hobby, d));
  }
  const n = C.night?.[wd];
  if (n && (!C.launch || dt <= parseKey(C.launch.date) || C.nightAfterLaunch)) out.push(item('night', n.title, 'projects', n.hobby ? 'hobby' : 'check', n.hobby, d, n.text));
  for (const p of projects) {
    const area = p.area || 'work', isWork = area === 'work';
    if (p.golive === k) out.push({ id: 'gl-' + p.id, t: (isWork && C.work?.label === 'Go-lives' ? 'Go-live: ' : 'Due: ') + p.name, area, done: p.status === 'live', proj: p.id });
    for (const x of p.tasks || []) if (x.due === k) out.push({ id: 'pt-' + p.id + '-' + x.id, t: p.name + ': ' + x.t, area, done: !!x.done, ptask: { p: p.id, t: x.id } });
  }
  for (const t of d.tasks || []) out.push({ id: 't-' + t.id, t: t.t, area: t.area, done: !!t.done, custom: t.id });
  return out;
}
function item(id, t, area, kind, hobby, d, hint) {
  const done = kind === 'vapefree' ? !!d.vapefree : kind === 'hobby' ? !!d.hob[hobby] : !!d.plan[id];
  return { id, t, area, kind, hobby, done, hint };
}
// The patch to a day that ticks/unticks a plan item.
export function togglePatch(it, d, v) {
  if (it.kind === 'vapefree') return { vapefree: v };
  if (it.kind === 'hobby') return { hob: { ...(d.hob || {}), [it.hobby]: v } };
  if (it.custom) return { tasks: (d.tasks || []).map(t => (t.id === it.custom ? { ...t, done: v } : t)) };
  return { plan: { ...(d.plan || {}), [it.id]: v } };
}

export function logStreak(days, C, now = new Date()) {
  let n = 0; const d = new Date(now), s = startDate(C);
  if (!days[key(d)]) d.setDate(d.getDate() - 1);
  while (d >= s && days[key(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function flagStreak(days, C, flag, now = new Date()) {
  let n = 0; const d = new Date(now), s = startDate(C);
  if (!days[key(d)]?.[flag]) d.setDate(d.getDate() - 1);
  while (d >= s && days[key(d)]?.[flag]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function expectedFund(f, C, now = new Date()) {
  if (now.getFullYear() < C.year) return 0;
  if (now.getFullYear() > C.year) return f.target;
  let s = 0; for (let m = 0; m <= now.getMonth(); m++) s += +(f.monthly || [])[m] || 0;
  return s;
}

export function savedVsBaseline(days, C, y, m, now = new Date()) {
  const keys = Object.keys(C.baseline || {});
  if (!keys.length) return null;
  const dim = new Date(y, m + 1, 0).getDate();
  const el = (y === now.getFullYear() && m === now.getMonth()) ? now.getDate() : (new Date(y, m, 1) > now ? 0 : dim);
  const ks = monthKeys(days, y, m);
  const base = keys.reduce((t, k) => t + (+C.baseline[k] || 0), 0);
  const spent = ks.reduce((t, k) => t + keys.reduce((a, c) => a + (+days[k][c] || 0), 0), 0);
  return { elapsed: el, saved: Math.round(base * el / dim - spent), vapeFreeDays: ks.filter(k => days[k].vapefree).length };
}

export function currentPhase(C, now = new Date()) {
  if (!C.launch) return null;
  const ph = C.launch.phases.map(p => ({ ...p, endDate: parseKey(p.end) }));
  return ph.find(p => now <= new Date(p.endDate.getTime() + 864e5 - 1)) || ph[ph.length - 1];
}

export function mergeById(local, remote) {
  const out = { ...remote };
  for (const id in local) if (!out[id] || (local[id].updated || 0) > (out[id].updated || 0)) out[id] = local[id];
  return out;
}
