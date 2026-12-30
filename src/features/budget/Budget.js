import { useState } from 'react';
import { View, Text } from 'react-native';
import { useStore } from '../../core/store';
import { useTheme, useWide, H, Small, Big, Bar, NavBtn, row } from '../../core/ui';
import { MON, key, fmt, budgetLines, lineSpent, planMonth, monthKeys, savedVsBaseline, startDate } from '../../core/plan';

export default function Budget() {
  const t = useTheme(); const wide = useWide(); const { C, days } = useStore();
  const now = new Date(), s = startDate(C);
  const [month, setMonth] = useState(now < s ? new Date(s.getFullYear(), s.getMonth(), 1) : new Date(now.getFullYear(), now.getMonth(), 1));
  const y = month.getFullYear(), m = month.getMonth(), cur = C.money.currency;
  const { lines, p } = budgetLines(planMonth(month, C), C);
  const ks = monthKeys(days, y, m);
  let tot = 0, bt = 0;
  const rows = lines.map(l => { const sp = ks.reduce((a, k) => a + lineSpent(l, days[k]), 0); tot += sp; bt += l.amount; return { ...l, sp }; });
  const sv = savedVsBaseline(days, C, y, m, now);

  // This week's hobbies vs targets
  const mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const wk = [...Array(7)].map((_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return days[key(d)]; });

  const money = (
    <View>
      <View style={[row, { marginBottom: 12 }]}>
        <Big label="Spent so far" value={fmt(tot, cur)} />
        <Big alt label="Spending budget" value={fmt(bt, cur)} />
      </View>
      {sv && <View style={{ backgroundColor: t.lime, borderRadius: 16, padding: 14, marginBottom: 6 }}>
        {sv.elapsed ? <>
          <Text style={{ color: t.g, fontSize: 24, fontWeight: '700' }}>{sv.saved >= 0 ? fmt(sv.saved, cur) + ' saved' : fmt(-sv.saved, cur) + ' over'}</Text>
          <Text style={{ color: t.g, fontSize: 14 }}>on {Object.keys(C.baseline).join(' and ')} this month, compared with your old habits. {sv.vapeFreeDays} {C.flagName.toLowerCase()} day{sv.vapeFreeDays === 1 ? '' : 's'} so far.</Text>
        </> : <Text style={{ color: t.g, fontSize: 15 }}>Savings against your old habits show here once the month starts.</Text>}
      </View>}
      {rows.map(r => (
        <View key={r.name} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.line }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <Text style={{ color: t.ink, fontWeight: '600' }}>{r.name}</Text>
            <Small>{fmt(r.sp, cur)} of {fmt(r.amount, cur)} · {r.sp > r.amount ? 'over by ' + fmt(r.sp - r.amount, cur) : fmt(r.amount - r.sp, cur) + ' left'}</Small>
          </View>
          <Bar pct={r.amount ? r.sp / r.amount * 100 : (r.sp ? 100 : 0)} over={r.sp > r.amount} />
        </View>
      ))}
      {p.subs > 0 && <View style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.line, flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
        <Text style={{ color: t.ink, fontWeight: '600' }}>Subscriptions (automatic)</Text>
        <Small>{fmt(p.subs, cur)} · {C.money.subs.map(x => x.name).join(', ')}</Small>
      </View>}
      {C.funds.length > 0 && <View style={{ paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
        <Text style={{ color: t.ink, fontWeight: '600' }}>To savings funds this month</Text>
        <Small>{fmt(Object.values(p.funds).reduce((a, b) => a + b, 0), cur)}</Small>
      </View>}
    </View>
  );

  const habits = C.hobbies.length > 0 && (
    <View>
      <H style={wide ? { marginTop: 0 } : null}>This week</H>
      {C.hobbies.filter(h => h.perWeek > 0).map(h => {
        const c = wk.filter(d => d?.hob?.[h.k]).length;
        return (
          <View key={h.k} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5, gap: 8 }}>
            <Text style={{ color: t.ink, fontSize: 15, flex: 1 }}>{h.name} <Small>{c}/{h.perWeek}</Small></Text>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {[...Array(Math.max(h.perWeek, c))].map((_, i) => <View key={i} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: i < c ? (C.areas[h.area]?.color || t.g) : t.line }} />)}
            </View>
          </View>
        );
      })}
      {C.hobbies.filter(h => h.perMonth).map(h => {
        const c = ks.filter(k => days[k].hob?.[h.k]).length;
        return <Text key={h.k} style={{ color: t.ink, fontSize: 15, marginTop: 6 }}>{h.name} this month: <Text style={{ fontWeight: '700', color: c >= h.perMonth ? t.ok : t.coral }}>{c}/{h.perMonth}</Text></Text>;
      })}
    </View>
  );

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <NavBtn dir={-1} label="Previous month" onPress={() => setMonth(new Date(y, m - 1, 1))} />
        <Text style={{ color: t.ink, fontSize: 24, fontWeight: '700' }}>{MON[m]} {y}</Text>
        <NavBtn dir={1} label="Next month" onPress={() => setMonth(new Date(y, m + 1, 1))} />
      </View>
      {wide ? <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}><View style={{ flex: 1.4 }}>{money}</View><View style={{ flex: 1 }}>{habits}</View></View>
        : <View>{money}{habits}</View>}
    </View>
  );
}
