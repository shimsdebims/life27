import { useState, useEffect } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useStore } from '../../core/store';
import { useTheme, useWide, H, Small, Big, Chip, Btn, Input, Toggle, Check, Card, NavBtn, row, wrap } from '../../core/ui';
import { MON, DOW, key, parseKey, fmt, budgetLines, planMonth, spend, fun, monthKeys, isPractice, flagStreak, currentPhase, blankDay } from '../../core/plan';
import PlanList from '../plan/PlanList';

function Tonight() {
  const t = useTheme(); const { C, tasksDone, toggleTask } = useStore();
  const now = new Date(), n = C.night?.[now.getDay()], ph = currentPhase(C, now);
  const [open, setOpen] = useState(true);
  if (!n && !ph) return null;
  const daysLeft = C.launch ? Math.max(0, Math.ceil((parseKey(C.launch.date) - now) / 864e5)) : 0;
  const left = ph ? ph.tasks.filter(x => !tasksDone[x[0]]).length : 0;
  return (
    <View style={{ marginBottom: 6 }}>
      <View style={{ backgroundColor: t.g, borderRadius: 18, padding: 16, marginBottom: 6 }}>
        {n && <>
          <Text style={{ color: t.lime, fontSize: 13 }}>Tonight</Text>
          <Text style={{ color: '#fff', fontSize: 24, fontWeight: '700', marginTop: 6 }}>{n.title}</Text>
          {!!n.text && <Text style={{ color: '#e9f2ee', fontSize: 15, marginTop: 4 }}>{n.text}</Text>}
        </>}
        {ph && <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: n ? 12 : 0, paddingTop: n ? 10 : 0, borderTopWidth: n ? 1 : 0, borderTopColor: 'rgba(230,245,200,0.25)' }}>
          <Text style={{ color: t.lime, fontSize: 14, flex: 1 }}>{C.launch.name} launch · {ph.name}</Text>
          <Text style={{ color: '#fff', fontSize: 22, fontWeight: '700' }}>{daysLeft} <Text style={{ fontSize: 14, color: t.lime }}>days</Text></Text>
        </View>}
      </View>
      {ph && <>
        <Pressable onPress={() => setOpen(!open)} style={{ minHeight: 44, justifyContent: 'center' }} accessibilityRole="button">
          <Text style={{ color: t.ink, fontWeight: '600', fontSize: 16 }}>{open ? '▾' : '▸'} {ph.name}: {left ? `${left} left by ${ph.endDate.getDate()} ${MON[ph.endDate.getMonth()].slice(0, 3)}` : 'all done ✓'}</Text>
        </Pressable>
        {open && ph.tasks.map(([id, title, hint]) => {
          const done = !!tasksDone[id];
          return (
            <Pressable key={id} onPress={() => toggleTask(id, !done)} style={{ flexDirection: 'row', gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: t.line }}>
              <Check on={done} onPress={() => toggleTask(id, !done)} label={title} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: done ? t.mute : t.ink, fontSize: 15, textDecorationLine: done ? 'line-through' : 'none' }}>{title}</Text>
                {!!hint && <Small>{hint}</Small>}
              </View>
            </Pressable>
          );
        })}
      </>}
    </View>
  );
}

export default function Today({ view, date, setDate }) {
  const t = useTheme(); const wide = useWide();
  const { C, days, setDay } = useStore();
  const cur = date;
  const k = key(cur), d = { ...blankDay(), ...(days[k] || {}) }, logged = !!days[k];
  const today = key(new Date()), wd = cur.getDay(), m = planMonth(cur, C);
  const { lines } = budgetLines(m, C);
  const bud = lines.reduce((a, l) => a + l.amount, 0);
  const monthSpent = monthKeys(days, cur.getFullYear(), cur.getMonth()).reduce((a, kk) => a + spend(days[kk], C), 0);
  const vfs = flagStreak(days, C, 'vapefree');
  const hasVape = C.recurring.some(r => r.kind === 'vapefree');
  const officeCats = C.categories.filter(c => c.office);
  const [itName, setItName] = useState(''); const [itAmt, setItAmt] = useState(''); const [usd, setUsd] = useState(false);
  const [note, setNote] = useState(d.note || '');
  useEffect(() => setNote(days[k]?.note || ''), [k]);

  const move = n => { const x = new Date(cur); x.setDate(x.getDate() + n); setDate(x); };
  const set = patch => setDay(k, patch);
  const toggleOffice = on => {
    const patch = { office: on };
    for (const c of officeCats) {
      const active = !c.budget?.months || c.budget.months.includes(m);
      if (on && active && !d[c.k]) patch[c.k] = c.office;
      if (!on && d[c.k] === c.office) patch[c.k] = 0;
    }
    set(patch);
  };
  const addItem = () => {
    const amt = +String(itAmt).replace(',', '.') || 0, n = itName.trim().slice(0, 80); if (!n || amt <= 0) return;
    set({ items: [...(d.items || []), { n, amt, cur: usd ? 'USD' : C.money.currency, kes: Math.round(usd ? amt * C.money.usd : amt) }] });
    setItName(''); setItAmt('');
  };
  const cur$ = C.money.currency;
  let status;
  if (isPractice(k, C)) status = `Practice day: anything before ${parseKey(C.start).toDateString().slice(4)} is test data. Clear it in Money → Settings.`;
  else if (!logged) status = 'Log anything (even all zeros) to keep your streak going.';
  else if (fun(d, C) === 0 && (!hasVape || d.vapefree)) status = 'Clean day. No fun spending. That money is going to your goals.';
  else status = 'Fun spending today: ' + fmt(fun(d, C), cur$) + '.';

  const left = (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <NavBtn dir={-1} label="Previous day" onPress={() => move(-1)} />
        <Pressable onPress={() => setDate(new Date())}><Text style={{ color: t.ink, fontSize: 22, fontWeight: '700' }}>{k === today ? 'Today · ' : ''}{DOW[(wd + 6) % 7]} {cur.getDate()} {MON[cur.getMonth()].slice(0, 3)}</Text></Pressable>
        <NavBtn dir={1} label="Next day" onPress={() => move(1)} />
      </View>
      <View style={[row, { marginBottom: 14 }]}>
        <Big label="Spent today" value={fmt(spend(d, C), cur$)} />
        <Big alt label="Left to spend this month" value={fmt(bud - monthSpent, cur$)} color={bud - monthSpent < 0 ? t.coral : undefined} />
      </View>
      <H style={{ marginTop: 0 }}>Today's plan</H>
      <PlanList k={k} view={view} />
      <Card style={{ marginTop: 14 }}><Text style={{ color: t.ink, fontSize: 14 }}>{status}</Text></Card>
    </View>
  );

  const right = (
    <View>
      {officeCats.length > 0 && <Toggle title="Office day" value={!!d.office} onChange={toggleOffice}
        hint={C.money.officeDays.includes(wd) ? 'You usually go in today. Fills in ' + officeCats.map(c => c.name.toLowerCase()).join(' and ') : 'Not a usual office day'} />}
      {hasVape && <Toggle alt title={`${C.flagName} today`} value={!!d.vapefree} onChange={v => set({ vapefree: v })}
        hint={vfs ? `${vfs} ${C.flagName.toLowerCase()} day${vfs === 1 ? '' : 's'} in a row` : 'Tick at the end of the day'} />}
      {C.categories.map(c => (
        <View key={c.k} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flex: 1 }}><Text style={{ color: t.ink, fontSize: 16 }}>{c.name}</Text>{!!c.hint && <Small>{c.hint}</Small>}</View>
            <Input keyboardType="number-pad" value={d[c.k] ? String(d[c.k]) : ''} placeholder="0" accessibilityLabel={`${c.name} amount`}
              onChangeText={v => set({ [c.k]: Math.max(0, parseInt(v.replace(/\D/g, '') || '0', 10)) })} style={{ width: 110, textAlign: 'right' }} />
          </View>
          <View style={[wrap, { marginTop: 8 }]}>
            {(c.chips || []).map(([v, label]) => <Chip key={label} label={label} onPress={() => set({ [c.k]: (+d[c.k] || 0) + v })} />)}
            <Chip label="Clear" onPress={() => set({ [c.k]: 0 })} />
          </View>
        </View>
      ))}
      <H>Anything else (off-plan)</H>
      <View style={{ gap: 8 }}>
        <Input value={itName} onChangeText={setItName} placeholder="What was it? e.g. Apple Developer" />
        <View style={[row, { alignItems: 'center' }]}>
          <Input value={itAmt} onChangeText={setItAmt} keyboardType="decimal-pad" placeholder="Amount" style={{ flex: 1 }} onSubmitEditing={addItem} />
          <Chip label={usd ? 'USD' : cur$} on={usd} onPress={() => setUsd(!usd)} />
          <Btn label="Add" onPress={addItem} />
        </View>
      </View>
      {(d.items || []).map((it, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.line }}>
          <Text style={{ color: t.ink, flex: 1 }}>{it.n}{it.cur === 'USD' ? `  ($${it.amt})` : ''}</Text>
          <Text style={{ color: t.ink }}>{fmt(it.kes, cur$)}</Text>
          <Pressable hitSlop={8} onPress={() => set({ items: d.items.filter((_, j) => j !== i) })}><Text style={{ color: t.coral }}>Remove</Text></Pressable>
        </View>
      ))}
      <H>Note</H>
      <Input multiline value={note} onChangeText={setNote} onBlur={() => note !== (d.note || '') && set({ note: note.slice(0, 2000) })}
        placeholder="Anything worth remembering about today" style={{ minHeight: 90, textAlignVertical: 'top' }} />
    </View>
  );

  return (
    <View>
      <Tonight />
      {wide
        ? <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start', marginTop: 12 }}><View style={{ flex: 1 }}>{left}</View><View style={{ flex: 1 }}>{right}</View></View>
        : <View style={{ marginTop: 12 }}>{left}<View style={{ marginTop: 20 }}>{right}</View></View>}
    </View>
  );
}
