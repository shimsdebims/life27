// The app is driven by one config object. This file holds a neutral TEMPLATE only.
// Your real plan (salary, funds, goals) lives in your private Google Sheet and is
// downloaded when a device connects. Nothing personal belongs in this repo.

export const CONFIG_VERSION = 1;

export const TEMPLATE = {
  version: CONFIG_VERSION,
  flagName: 'Clean day', // label for the daily yes/no habit tick
  year: new Date().getFullYear(),
  start: `${new Date().getFullYear()}-01-01`,   // days before this are "practice"
  money: {
    net: 0,                 // net pay per month
    usd: 130,               // local currency per USD
    currency: 'KES',
    subs: [],               // [{ name, usd }] or [{ name, kes }]
    balances: [],           // [{ k, name, amount, note }]
    officeDays: [1, 2, 3, 4, 5], // JS getDay(): 0 Sun … 6 Sat
  },
  // Spending categories you log each day. budget: fixed | perOfficeDay | remainder
  categories: [
    { k: 'food', name: 'Food', hint: '', chips: [[500, '+500']], budget: { type: 'remainder' } },
    { k: 'transport', name: 'Transport', hint: '', chips: [[300, '+300']], budget: { type: 'remainder' } },
  ],
  baseline: {},             // { categoryKey: monthly amount of old habits } for "money saved"
  funds: [],                // [{ k, name, target, by, monthly: [12 amounts] }]
  areas: {
    work: { name: 'Work', color: '#2f6fed' },
    projects: { name: 'Projects', color: '#00a37a' },
    health: { name: 'Health', color: '#ff6f59' },
    personal: { name: 'Personal', color: '#c9871f' },
  },
  hobbies: [],              // [{ k, name, perWeek, area }]
  // Recurring plan items shown on the calendar and Today.
  // kind: hobby (ticks a hobby) | vapefree | check (own tick). days: weekdays. monthlyOn: show on that weekday until done once that month.
  recurring: [],            // [{ id, title, area, kind, hobby, days, from, to, monthlyOn }]
  night: {},                // { 0..6: { title, text, hobby } }  evening focus per weekday
  launch: null,             // { name, date, phases: [{ end, name, tasks: [[id, title, hint]] }] }
  work: { target: 0, deadline: null, label: 'Go-lives' },
};

// Deep-ish merge: arrays and scalars from `over` replace the template's.
export function mergeConfig(base, over) {
  if (!over) return base;
  const out = { ...base };
  for (const k in over) {
    const v = over[k];
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])
      ? mergeConfig(base[k], v) : v;
  }
  return out;
}
