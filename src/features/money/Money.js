import { useState, useEffect } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useStore } from '../../core/store';
import { useTheme, useWide, H, Small, Btn, Input, Bar, Chip, Card, row, wrap } from '../../core/ui';
import { fmt, plan, expectedFund, isPractice, startDate } from '../../core/plan';
import Connect from '../connect/Connect';

function NumField({ label, value, onSave }) {
  const t = useTheme(); const [v, setV] = useState(String(value ?? ''));
  useEffect(() => setV(String(value ?? '')), [value]);
  return (
    <View style={{ flex: 1, minWidth: 140, backgroundColor: t.card, borderRadius: 14, padding: 10 }}>
      <Small>{label}</Small>
      <Input value={v} onChangeText={setV} keyboardType="number-pad" accessibilityLabel={label}
        onBlur={() => { const n = Math.round(+String(v).replace(/[^\d.]/g, '') || 0); if (n !== +value) onSave(n); }}
        style={{ borderWidth: 0, backgroundColor: 'transparent', paddingHorizontal: 0, fontSize: 18, fontWeight: '600' }} />
    </View>
  );
}

export default function Money() {
  const t = useTheme(); const wide = useWide(); const st = useStore();
  const { C, recs, days, addRec, delRec, deleteDay, setConfig } = st;
  const cur = C.money.currency;
  const [fund, setFund] = useState(C.funds[0]?.k || '');
  const [famt, setFamt] = useState(''); const [iname, setIname] = useState(''); const [iamt, setIamt] = useState('');
  const [confirm, setConfirm] = useState(false);
  const list = Object.entries(recs).sort((a, b) => b[1].at - a[1].at);
  const tot = {}; list.forEach(([, r]) => { if (r.kind === 'fund') tot[r.fund] = (tot[r.fund] || 0) + (+r.amt || 0); });
  const dt = x => new Date(x).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const pk = Object.keys(days).filter(k => isPractice(k, C)), pr = list.filter(([, r]) => r.at < startDate(C).getTime());
  const phases = [[0, 'Jan–Apr'], [4, 'May–Aug'], [8, 'Sep–Dec']].map(([m, l]) => [l, plan(m, C)]);
  const setBal = (k, amount) => setConfig(c => ({ ...c, money: { ...c.money, balances: c.money.balances.map(b => (b.k === k ? { ...b, amount } : b)) } }));

  const left = (
    <View>
      {C.money.balances.length > 0 && <>
        <H style={{ marginTop: 0 }}>Where your money is</H>
        <View style={[row, { flexWrap: 'wrap' }]}>{C.money.balances.map(b => <NumField key={b.k} label={b.name} value={b.amount} onSave={v => setBal(b.k, v)} />)}</View>
        <Small style={{ marginTop: 8 }}>Total {fmt(C.money.balances.reduce((a, b) => a + (+b.amount || 0), 0), cur)}. {C.money.balances.map(b => b.note ? `${b.name}: ${b.note}` : '').filter(Boolean).join(' · ')}</Small>
      </>}

      {C.funds.length > 0 && <>
        <H>Savings goals</H>
        {C.funds.map(f => {
          const have = tot[f.k] || 0, ex = expectedFund(f, C), pc = have / f.target * 100;
          const msg = new Date().getFullYear() < C.year ? `The plan starts in January ${C.year}.` : have >= ex ? 'On track or ahead of plan.' : 'Behind plan by ' + fmt(ex - have, cur) + ' for this month.';
          return (
            <Card key={f.k} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: t.ink, fontSize: 18, fontWeight: '700', flex: 1 }}>{f.name}</Text><Small>{Math.round(pc)}%</Small></View>
              <Text style={{ color: t.ink, fontSize: 26, fontWeight: '700', marginTop: 6 }}>{fmt(have, cur)} <Small>of {fmt(f.target, cur)}</Small></Text>
              <Bar pct={pc} height={16} mark={ex ? ex / f.target * 100 : null} />
              <Small style={{ marginTop: 10 }}>{f.by}. {msg}</Small>
            </Card>
          );
        })}
        <Small>The coral line marks where the plan says you should be by the end of this month.</Small>
        <H>Log money moved into a fund</H>
        <View style={[wrap, { marginBottom: 8 }]}>{C.funds.map(f => <Chip key={f.k} label={f.name} on={fund === f.k} onPress={() => setFund(f.k)} />)}</View>
        <View style={[row, { alignItems: 'center' }]}>
          <Input value={famt} onChangeText={setFamt} keyboardType="number-pad" placeholder={`Amount (${cur})`} style={{ flex: 1 }} />
          <Btn label="Add" onPress={() => { const a = Math.round(+famt || 0); if (a > 0 && fund) { addRec({ kind: 'fund', fund, amt: a }); setFamt(''); } }} />
        </View>
        {list.filter(([, r]) => r.kind === 'fund').map(([id, r]) => (
          <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.line }}>
            <Text style={{ color: t.ink, flex: 1 }}>{dt(r.at)} · {C.funds.find(f => f.k === r.fund)?.name || r.fund}</Text>
            <Text style={{ color: t.ink }}>{fmt(r.amt, cur)}</Text>
            <Pressable hitSlop={8} onPress={() => delRec(id)}><Text style={{ color: t.coral }}>Remove</Text></Pressable>
          </View>
        ))}
      </>}

      <H>Extra income</H>
      <Input value={iname} onChangeText={setIname} placeholder="e.g. bug bounty payout, bonus" />
      <View style={[row, { alignItems: 'center', marginTop: 8 }]}>
        <Input value={iamt} onChangeText={setIamt} keyboardType="number-pad" placeholder={cur} style={{ flex: 1 }} />
        <Btn label="Add" onPress={() => { const a = Math.round(+iamt || 0), n = iname.trim().slice(0, 80); if (a > 0 && n) { addRec({ kind: 'income', name: n, amt: a }); setIamt(''); setIname(''); } }} />
      </View>
      {list.filter(([, r]) => r.kind === 'income').map(([id, r]) => (
        <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.line }}>
          <Text style={{ color: t.ink, flex: 1 }}>{dt(r.at)} · {r.name}</Text>
          <Text style={{ color: t.ink }}>{fmt(r.amt, cur)}</Text>
          <Pressable hitSlop={8} onPress={() => delRec(id)}><Text style={{ color: t.coral }}>Remove</Text></Pressable>
        </View>
      ))}
    </View>
  );

  const right = (
    <View>
      <H style={wide ? { marginTop: 0 } : null}>Salary and settings</H>
      <View style={[row, { flexWrap: 'wrap' }]}>
        <NumField label="Net pay a month" value={C.money.net} onSave={v => v > 0 && setConfig(c => ({ ...c, money: { ...c.money, net: v } }))} />
        <NumField label={`${cur} per US dollar`} value={C.money.usd} onSave={v => v > 0 && setConfig(c => ({ ...c, money: { ...c.money, usd: v } }))} />
      </View>
      {C.money.subs.map(x => <Small key={x.name} style={{ marginTop: 6 }}>{x.name}: {x.usd ? '$' + x.usd + ' ≈ ' : ''}{fmt(x.usd ? x.usd * C.money.usd : x.kes, cur)} a month</Small>)}
      <Small style={{ marginTop: 6 }}>Change net pay when your salary changes and every budget updates by itself.</Small>

      <H>The {C.year} plan</H>
      <View style={{ borderTopWidth: 1, borderTopColor: t.line }}>
        {[['', ...phases.map(p => p[0])],
          ['Net pay', ...phases.map(() => C.money.net)],
          ...C.categories.filter(c => c.budget?.type !== 'remainder').map(c => [c.name, ...phases.map(([, p]) => p.cat[c.k])]),
          ['Subscriptions', ...phases.map(([, p]) => p.subs)],
          ...C.funds.map(f => [f.name, ...phases.map(([, p]) => p.funds[f.k])]),
          [C.remainderName || 'Activities & extras', ...phases.map(([, p]) => p.remainder)],
        ].map((r, i) => (
          <View key={i} style={{ flexDirection: 'row', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: t.line }}>
            {r.map((c, j) => <Text key={j} style={{ flex: j ? 1 : 1.6, textAlign: j ? 'right' : 'left', color: i ? t.ink : t.mute, fontSize: 13, fontWeight: i ? '400' : '600' }}>{typeof c === 'number' ? Math.round(c).toLocaleString('en-US') : c}</Text>)}
          </View>
        ))}
      </View>

      <H>Google Sheet</H>
      <Connect />

      {(pk.length > 0 || pr.length > 0) && <>
        <H>Practice data</H>
        <Small>{pk.length} practice day{pk.length === 1 ? '' : 's'} and {pr.length} practice entr{pr.length === 1 ? 'y' : 'ies'} from before {startDate(C).toDateString().slice(4)}.</Small>
        <View style={[row, { marginTop: 8 }]}>
          {!confirm ? <Btn color={t.coral} label="Clear practice data" onPress={() => setConfirm(true)} />
            : <><Btn color={t.coral} label="Yes, delete it" onPress={() => { pk.forEach(deleteDay); pr.forEach(([id]) => delRec(id)); setConfirm(false); }} /><Btn color={t.mute} label="Cancel" onPress={() => setConfirm(false)} /></>}
        </View>
      </>}
    </View>
  );

  return wide ? <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}><View style={{ flex: 1 }}>{left}</View><View style={{ flex: 1 }}>{right}</View></View>
    : <View>{left}{right}</View>;
}
