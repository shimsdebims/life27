import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useStore } from '../../core/store';
import { useTheme, useWide, H, Small, Card, NavBtn, Bar, Input, Btn, Chip, wrap } from '../../core/ui';
import { MON, DOW, key, parseKey, fmt, spend, planned, isPractice, startDate } from '../../core/plan';
import PlanList from '../plan/PlanList';

const STATUSES = [['planned', 'Planned'], ['progress', 'In progress'], ['live', 'Live']];

function WorkTracker() {
  const t = useTheme(); const { C, projectList, saveProject, deleteProject } = useStore();
  const [name, setName] = useState(''); const [date, setDate] = useState('');
  if (!C.work?.target) return null;
  const list = [...projectList].sort((a, b) => (a.golive || '9').localeCompare(b.golive || '9'));
  const live = list.filter(p => p.status === 'live').length;
  const dl = C.work.deadline ? Math.ceil((parseKey(C.work.deadline) - new Date()) / 864e5) : null;
  const add = () => {
    const n = name.trim().slice(0, 80); if (!n) return;
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    saveProject({ name: n, golive: date, status: 'progress' }); setName(''); setDate('');
  };
  return (
    <View>
      <H>Odoo {C.work.label.toLowerCase()}</H>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
        <Text style={{ color: t.ok, fontSize: 34, fontWeight: '700' }}>{live} <Text style={{ fontSize: 16, color: t.ink, fontWeight: '400' }}>of {C.work.target} live</Text></Text>
        <Small>{C.work.target - live > 0 ? `${C.work.target - live} to go` : 'Target hit!'}{dl != null ? ` · ${dl > 0 ? dl + ' days to ' + parseKey(C.work.deadline).getDate() + ' ' + MON[parseKey(C.work.deadline).getMonth()].slice(0, 3) : 'deadline passed'}` : ''}</Small>
      </View>
      <Bar pct={live / C.work.target * 100} height={14} />
      <View style={{ marginTop: 10 }}>
        {list.length === 0 && <Small>No projects yet. Add each one with its go-live date; it shows on the calendar under Work.</Small>}
        {list.map(p => (
          <View key={p.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.line, gap: 8 }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Input defaultValue={p.name} onEndEditing={e => saveProject({ ...p, name: e.nativeEvent.text.slice(0, 80) })} onBlur={e => { const v = e?.nativeEvent?.text ?? e?.target?.value; if (v != null && v !== p.name) saveProject({ ...p, name: String(v).slice(0, 80) }); }} style={{ flex: 1 }} accessibilityLabel="Project name" />
              <Input defaultValue={p.golive} placeholder="YYYY-MM-DD" onBlur={e => { const v = String(e?.nativeEvent?.text ?? e?.target?.value ?? ''); if (v !== p.golive && (!v || /^\d{4}-\d{2}-\d{2}$/.test(v))) saveProject({ ...p, golive: v }); }} style={{ width: 130 }} accessibilityLabel="Go-live date" />
            </View>
            <View style={[wrap, { alignItems: 'center' }]}>
              {STATUSES.map(([v, l]) => <Chip key={v} label={l} on={p.status === v} onPress={() => saveProject({ ...p, status: v })} />)}
              <Pressable onPress={() => deleteProject(p.id)} hitSlop={8} accessibilityLabel={'Remove ' + p.name}><Text style={{ color: t.coral, marginLeft: 6 }}>Remove</Text></Pressable>
            </View>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        <Input value={name} onChangeText={setName} placeholder="Client / project name" style={{ flex: 1, minWidth: 180 }} />
        <Input value={date} onChangeText={setDate} placeholder="Go-live YYYY-MM-DD" style={{ width: 170 }} />
        <Btn label="Add project" onPress={add} />
      </View>
    </View>
  );
}

export default function Calendar({ view, openDay }) {
  const t = useTheme(); const wide = useWide();
  const { C, days, projectList } = useStore();
  const now = new Date(), s = startDate(C);
  const [month, setMonth] = useState(now < s ? new Date(s.getFullYear(), s.getMonth(), 1) : new Date(now.getFullYear(), now.getMonth(), 1));
  const y = month.getFullYear(), m = month.getMonth();
  const [sel, setSel] = useState(null);
  const today = key(now);
  const selK = sel && parseKey(sel).getMonth() === m ? sel : (now.getMonth() === m && now.getFullYear() === y ? today : key(month));
  const off = (month.getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
  const weeks = Math.ceil((off + dim) / 7);
  const startD = new Date(y, m, 1 - off);
  const midnight = new Date(); midnight.setHours(0, 0, 0, 0);

  const cells = [];
  for (let i = 0; i < weeks * 7; i++) {
    const dt = new Date(startD); dt.setDate(startD.getDate() + i);
    const k = key(dt);
    let its = planned(k, { C, days, projects: projectList });
    if (view !== 'all') its = its.filter(x => x.area === view);
    cells.push({ dt, k, its, inMonth: dt.getMonth() === m, past: dt < midnight });
  }

  const grid = (
    <View>
      <View style={{ flexDirection: 'row' }}>{DOW.map(d => <Text key={d} style={{ width: '14.285%', textAlign: 'center', color: t.mute, fontSize: 12, paddingBottom: 4 }}>{wide ? d : d[0]}</Text>)}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map(c => {
          const isSel = c.k === selK, isToday = c.k === today;
          const labels = c.its.filter(x => x.proj || x.custom).map(x => x.t);
          return (
            <View key={c.k} style={{ width: '14.285%', padding: 3 }}>
              <Pressable onPress={() => setSel(c.k)} accessibilityLabel={c.k} accessibilityState={{ selected: isSel }}
                style={{ minHeight: wide ? 96 : 58, borderRadius: 12, padding: 6, gap: 4, opacity: c.inMonth ? 1 : 0.35,
                  backgroundColor: isSel ? t.lime : t.card, borderWidth: isToday ? 2 : 1, borderColor: isToday ? t.coral : isSel ? t.g : t.line }}>
                <Text style={{ color: isSel ? t.g : t.ink, fontSize: 13, fontWeight: isToday ? '700' : '400' }}>{c.dt.getDate()}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 3 }}>
                  {c.its.map(x => { const col = C.areas[x.area]?.color || t.mute; return <View key={x.id} style={{ width: 9, height: 9, borderRadius: 5, borderWidth: 2, borderColor: col, backgroundColor: x.done ? col : 'transparent', opacity: !x.done && c.past ? 0.45 : 1 }} />; })}
                </View>
                {wide && labels.length > 0 && <Text numberOfLines={2} style={{ color: isSel ? t.g : t.mute, fontSize: 11 }}>{labels.join(' · ')}</Text>}
              </Pressable>
            </View>
          );
        })}
      </View>
      <View style={[wrap, { marginTop: 10, gap: 12 }]}>
        {Object.values(C.areas).map(a => <View key={a.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: a.color }} /><Small>{a.name}</Small></View>)}
        <Small>Filled = done · hollow = to do</Small>
      </View>
    </View>
  );

  const sd = parseKey(selK), dd = days[selK];
  const panel = (
    <Card>
      <Text style={{ color: t.ink, fontSize: 22, fontWeight: '700' }}>{DOW[(sd.getDay() + 6) % 7]} {sd.getDate()} {MON[sd.getMonth()]}</Text>
      <Small style={{ marginTop: 4, marginBottom: 8 }}>{dd ? 'Spent ' + fmt(spend(dd, C), C.money.currency) : 'Nothing logged yet'}{isPractice(selK, C) ? ' · practice day' : ''}</Small>
      <PlanList k={selK} view={view} />
      <Pressable onPress={() => openDay(sd)} style={{ marginTop: 12, minHeight: 36, justifyContent: 'center' }} accessibilityRole="link">
        <Text style={{ color: t.ok, fontWeight: '600' }}>Open this day to log spending →</Text>
      </Pressable>
    </Card>
  );

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <NavBtn dir={-1} label="Previous month" onPress={() => { setMonth(new Date(y, m - 1, 1)); setSel(null); }} />
        <Text style={{ color: t.ink, fontSize: 24, fontWeight: '700' }}>{MON[m]} {y}</Text>
        <NavBtn dir={1} label="Next month" onPress={() => { setMonth(new Date(y, m + 1, 1)); setSel(null); }} />
      </View>
      {wide
        ? <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}><View style={{ flex: 1.6 }}>{grid}</View><View style={{ flex: 1 }}>{panel}</View></View>
        : <View style={{ gap: 18 }}>{grid}{panel}</View>}
      {(view === 'all' || view === 'work') && <WorkTracker />}
    </View>
  );
}
