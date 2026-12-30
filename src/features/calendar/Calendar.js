import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useStore } from '../../core/store';
import { useTheme, useWide, Small, Card, NavBtn, wrap } from '../../core/ui';
import { MON, DOW, key, parseKey, fmt, spend, planned, isPractice, startDate } from '../../core/plan';
import PlanList from '../plan/PlanList';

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
          const labels = c.its.filter(x => x.proj || x.ptask || x.custom).map(x => x.t);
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
    </View>
  );
}
