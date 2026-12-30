// A day's checklist: recurring items, the evening focus, work deadlines and your own tasks.
import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useStore } from '../../core/store';
import { useTheme, Small, Input, Btn, Check, Chip, wrap } from '../../core/ui';
import { planned, togglePatch, blankDay } from '../../core/plan';

export function usePlanItems(k, view) {
  const { C, days, projectList } = useStore();
  const all = planned(k, { C, days, projects: projectList });
  return view === 'all' ? all : all.filter(i => i.area === view);
}

export default function PlanList({ k, view }) {
  const t = useTheme(); const st = useStore(); const { C, days } = st;
  const items = usePlanItems(k, view);
  const [name, setName] = useState('');
  const [area, setArea] = useState(view !== 'all' ? view : 'work');
  const d = { ...blankDay(), ...(days[k] || {}) };

  const toggle = (it, v) => {
    if (it.ptask) { const p = st.projects[it.ptask.p]; if (p) st.saveProject({ ...p, tasks: (p.tasks || []).map(x => (x.id === it.ptask.t ? { ...x, done: v } : x)) }); return; }
    if (it.proj) { const p = st.projects[it.proj]; if (p) st.saveProject({ ...p, status: v ? 'live' : 'progress' }); return; }
    st.setDay(k, togglePatch(it, d, v));
  };
  const add = () => {
    const n = name.trim().slice(0, 120); if (!n) return;
    st.setDay(k, { tasks: [...(d.tasks || []), { id: 'x' + Date.now(), t: n, area, done: false }] });
    setName('');
  };
  const done = items.filter(i => i.done).length;

  return (
    <View>
      <Small style={{ marginBottom: 4 }}>{done} of {items.length} done</Small>
      {items.map(it => {
        const a = C.areas[it.area] || { name: it.area, color: t.mute };
        return (
          <View key={it.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: t.line }}>
            <Check on={it.done} color={a.color} onPress={() => toggle(it, !it.done)} label={it.t} />
            <Pressable style={{ flex: 1 }} onPress={() => toggle(it, !it.done)}>
              <Text style={{ color: it.done ? t.mute : t.ink, fontSize: 15, textDecorationLine: it.done ? 'line-through' : 'none' }}>{it.t}</Text>
              {!!it.hint && <Small>{it.hint}</Small>}
            </Pressable>
            <View style={{ backgroundColor: a.color, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 }}><Text style={{ color: '#fff', fontSize: 12 }}>{a.name}</Text></View>
            {it.custom && <Pressable hitSlop={8} accessibilityLabel={'Remove ' + it.t} onPress={() => st.setDay(k, { tasks: d.tasks.filter(x => x.id !== it.custom) })}><Text style={{ color: t.coral, fontSize: 16 }}>✕</Text></Pressable>}
          </View>
        );
      })}
      <View style={{ marginTop: 12, gap: 8 }}>
        <Input value={name} onChangeText={setName} placeholder="Add a task for this day" onSubmitEditing={add} returnKeyType="done" />
        <View style={[wrap, { alignItems: 'center' }]}>
          {Object.entries(C.areas).map(([k2, a]) => <Chip key={k2} label={a.name} color={a.color} on={area === k2} onPress={() => setArea(k2)} />)}
          <Btn small label="Add" onPress={add} />
        </View>
      </View>
    </View>
  );
}
