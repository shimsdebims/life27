// App state. Offline-first: every change is saved on the device immediately, queued,
// and pushed to your Google Sheet (via its Apps Script web app) when online.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { TEMPLATE, mergeConfig } from './config';
import { blankDay, mergeById } from './plan';

const KEY = 'life27-state-v2';
const CONN = 'life27-connection';
const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const initial = () => ({ days: {}, recs: {}, cfg: null, cfgUpdated: 0, tasksDone: {}, tasksUpdated: 0, projects: {}, queue: {}, lastSync: 0 });

async function call(conn, method, body) {
  const url = method === 'GET' ? `${conn.url}?token=${encodeURIComponent(conn.token)}` : conn.url;
  const res = await fetch(url, method === 'GET' ? {} : {
    method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ token: conn.token, ...body }),
  });
  const j = await res.json();
  if (!j.ok) throw new Error(j.error || 'sync failed');
  return j;
}

export function StoreProvider({ children }) {
  const [st, setSt] = useState(null);
  const [conn, setConn] = useState(null);           // { url, token } or null
  const [sync, setSync] = useState('');
  const ref = useRef(null); ref.current = st;
  const connRef = useRef(null); connRef.current = conn;
  const timer = useRef(null);
  const persist = s => AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});

  const push = useCallback(async () => {
    const s = ref.current, c = connRef.current; if (!s || !c) return;
    const ops = Object.values(s.queue); if (!ops.length) { setSync('Synced'); return; }
    setSync('Syncing…');
    try {
      await call(c, 'POST', { ops });
      const sentAt = Object.fromEntries(ops.map(o => [o.type + ':' + o.id, o.data?.updated || 0]));
      setSt(prev => {
        const q = { ...prev.queue };
        for (const k in q) if (k in sentAt && (q[k].data?.updated || 0) <= sentAt[k]) delete q[k];
        const n = { ...prev, queue: q, lastSync: Date.now() }; persist(n); return n;
      });
      setSync('Synced');
    } catch (e) { setSync('Saved on this device · will sync when online'); }
  }, []);

  const pull = useCallback(async (c = connRef.current) => {
    if (!c) return false;
    try {
      const j = await call(c, 'GET');
      setSt(prev => {
        const days = mergeById(prev.days, j.days || {});
        for (const k in j.deletedDays || {}) if (!(prev.queue['day:' + k])) delete days[k];
        const recs = mergeById(prev.recs, j.recs || {});
        for (const id in j.deleted || {}) delete recs[id];
        const projects = mergeById(prev.projects, j.projects || {});
        for (const id in j.deletedProjects || {}) delete projects[id];
        let { cfg, cfgUpdated, tasksDone, tasksUpdated } = prev;
        if (j.config && (j.config.updated || 0) > (cfgUpdated || 0)) { cfg = j.config.data; cfgUpdated = j.config.updated; }
        if (j.tasks && (j.tasks.updated || 0) > (tasksUpdated || 0)) { tasksDone = j.tasks.done || {}; tasksUpdated = j.tasks.updated; }
        const n = { ...prev, days, recs, projects, cfg, cfgUpdated, tasksDone, tasksUpdated }; persist(n); return n;
      });
      setSync('Synced'); return true;
    } catch (e) { setSync('Offline · saved on this device'); return false; }
  }, []);

  useEffect(() => {
    (async () => {
      let s = initial(), c = null;
      try { const raw = await AsyncStorage.getItem(KEY); if (raw) s = { ...s, ...JSON.parse(raw) }; } catch (e) {}
      try { const raw = await AsyncStorage.getItem(CONN); if (raw) c = JSON.parse(raw); } catch (e) {}
      setSt(s); setConn(c); connRef.current = c;
      setSync(c ? 'Connecting…' : 'Not connected to your Sheet');
      if (c) { await pull(c); push(); }
    })();
  }, []);

  const commit = useCallback((mut, op) => {
    setSt(prev => {
      const n = mut(prev);
      const o = typeof op === 'function' ? op(n) : op;
      if (o) n.queue = { ...n.queue, [o.type + ':' + o.id]: o };
      persist(n); return n;
    });
    clearTimeout(timer.current); timer.current = setTimeout(push, 1200);
  }, [push]);

  const C = useMemo(() => mergeConfig(TEMPLATE, st?.cfg), [st?.cfg]);

  const actions = {
    async connect(url, token) {
      const c = { url: url.trim(), token: token.trim() };
      setSync('Connecting…');
      try { await call(c, 'GET'); } catch (e) { setSync('Could not connect: ' + e.message); return false; }
      await AsyncStorage.setItem(CONN, JSON.stringify(c)); setConn(c); connRef.current = c;
      await pull(c); push(); return true;
    },
    async disconnect() { await AsyncStorage.removeItem(CONN); setConn(null); setSync('Not connected to your Sheet'); },
    setDay(k, patch) {
      commit(prev => ({ ...prev, days: { ...prev.days, [k]: { ...blankDay(), ...(prev.days[k] || {}), ...patch, updated: Date.now() } } }),
        n => ({ type: 'day', id: k, data: n.days[k] }));
    },
    deleteDay(k) {
      commit(prev => { const days = { ...prev.days }; delete days[k]; return { ...prev, days }; }, { type: 'deleteDay', id: k, data: { updated: Date.now() } });
    },
    addRec(rec) {
      const id = 'r' + Date.now(), data = { ...rec, at: Date.now(), updated: Date.now() };
      commit(prev => ({ ...prev, recs: { ...prev.recs, [id]: data } }), { type: 'rec', id, data });
    },
    delRec(id) {
      commit(prev => { const recs = { ...prev.recs }; delete recs[id]; return { ...prev, recs }; }, { type: 'deleteRec', id, data: { updated: Date.now() } });
    },
    setConfig(mut) {
      commit(prev => ({ ...prev, cfg: mut(mergeConfig(TEMPLATE, prev.cfg)), cfgUpdated: Date.now() }),
        n => ({ type: 'config', id: 'config', data: { updated: n.cfgUpdated, data: n.cfg } }));
    },
    toggleTask(id, on) {
      commit(prev => ({ ...prev, tasksDone: { ...prev.tasksDone, [id]: on }, tasksUpdated: Date.now() }),
        n => ({ type: 'tasks', id: 'tasks', data: { updated: n.tasksUpdated, done: n.tasksDone } }));
    },
    saveProject(p) {
      const id = p.id || 'p' + Date.now(), data = { ...p, id, updated: Date.now() };
      commit(prev => ({ ...prev, projects: { ...prev.projects, [id]: data } }), { type: 'project', id, data });
    },
    deleteProject(id) {
      commit(prev => { const projects = { ...prev.projects }; delete projects[id]; return { ...prev, projects }; }, { type: 'deleteProject', id, data: { updated: Date.now() } });
    },
    refresh: async () => { await push(); await pull(); },
  };

  if (!st) return null;
  const pending = Object.keys(st.queue).length;
  return <Ctx.Provider value={{ ...st, C, conn, sync, pending, projectList: Object.values(st.projects), ...actions }}>{children}</Ctx.Provider>;
}
