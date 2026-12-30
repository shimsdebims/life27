// Projects: work go-lives and your own projects, each with status, a date, tasks and notes.
// Tasks with a due date show on the calendar and on that day's plan.
import { useState } from 'react';
import { View, Text, Pressable, Linking } from 'react-native';
import { useStore } from '../../core/store';
import { useTheme, useWide, H, Small, Input, Btn, Chip, Check, Bar, Card, wrap } from '../../core/ui';
import { MON, parseKey } from '../../core/plan';

const isDate = v => !v || /^\d{4}-\d{2}-\d{2}$/.test(v);
const STATUS = [['planned', 'Planned'], ['progress', 'In progress'], ['paused', 'Paused'], ['live', 'Done']];
const label = (s, area) => (s === 'live' && area === 'work' ? 'Live' : STATUS.find(x => x[0] === s)?.[1] || s);
const short = k => { const d = parseKey(k); return d.getDate() + ' ' + MON[d.getMonth()].slice(0, 3); };
const daysTo = k => Math.ceil((parseKey(k) - new Date().setHours(0, 0, 0, 0)) / 864e5);
const val = e => String(e?.nativeEvent?.text ?? e?.target?.value ?? '');

function GoLives({ list }) {
  const t = useTheme(); const { C } = useStore();
  if (!C.work?.target) return null;
  const live = list.filter(p => p.status === 'live').length;
  const dl = C.work.deadline ? daysTo(C.work.deadline) : null;
  return (
    <Card style={{ marginBottom: 16 }}>
      <Small>Odoo {C.work.label.toLowerCase()}</Small>
      <Text style={{ color: t.ok, fontSize: 34, fontWeight: '700' }}>{live} <Text style={{ fontSize: 16, color: t.ink, fontWeight: '400' }}>of {C.work.target} live</Text></Text>
      <Bar pct={live / C.work.target * 100} height={14} />
      <Small style={{ marginTop: 6 }}>{C.work.target - live > 0 ? `${C.work.target - live} to go` : 'Target hit!'}{dl != null ? ` · ${dl > 0 ? dl + ' days to ' + short(C.work.deadline) : 'deadline passed'}` : ''}</Small>
    </Card>
  );
}

function ProjectCard({ p }) {
  const t = useTheme(); const { C, saveProject, deleteProject } = useStore();
  const [open, setOpen] = useState(false); const [edit, setEdit] = useState(false);
  const [task, setTask] = useState(''); const [due, setDue] = useState('');
  const [lname, setLname] = useState(''); const [lurl, setLurl] = useState('');
  const [confirm, setConfirm] = useState(false);
  const area = p.area || 'work', a = C.areas[area] || { name: area, color: t.mute };
  const tasks = p.tasks || [], links = p.links || [], done = tasks.filter(x => x.done).length;
  const pct = p.status === 'live' ? 100 : tasks.length ? done / tasks.length * 100 : 0;
  const save = patch => saveProject({ ...p, ...patch });
  const todo = tasks.filter(x => !x.done).sort((x, y) => (x.due || '9').localeCompare(y.due || '9'));
  const dl = p.golive ? daysTo(p.golive) : null;
  const toggle = x => save({ tasks: tasks.map(y => (y.id === x.id ? { ...y, done: !y.done } : y)) });
  const addTask = () => {
    const n = task.trim().slice(0, 120); if (!n || !isDate(due.trim())) return;
    save({ tasks: [...tasks, { id: 'k' + Date.now(), t: n, due: due.trim(), done: false }] }); setTask(''); setDue('');
  };
  const addLink = () => {
    let u = lurl.trim(); if (!u) return; if (!/^https?:\/\//.test(u)) u = 'https://' + u;
    const n = lname.trim().slice(0, 40) || (/github\.com/.test(u) ? 'Repository' : u.replace(/^https?:\/\//, '').split('/')[0]);
    save({ links: [...links, { id: 'l' + Date.now(), label: n, url: u }] }); setLname(''); setLurl('');
  };
  const when = p.golive ? `${area === 'work' ? 'Go-live' : 'Due'} ${short(p.golive)}${p.status !== 'live' && dl != null ? (dl >= 0 ? ` · ${dl} days left` : ' · overdue') : ''}` : '';
  const taskRow = (x, editable) => (
    <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.line }}>
      <Check on={x.done} color={a.color} label={x.t} onPress={() => toggle(x)} />
      <Text style={{ flex: 1, color: x.done ? t.mute : t.ink, textDecorationLine: x.done ? 'line-through' : 'none' }}>{x.t}</Text>
      {!!x.due && <Small>{short(x.due)}</Small>}
      {editable && <Pressable hitSlop={8} accessibilityLabel={'Remove ' + x.t} onPress={() => save({ tasks: tasks.filter(y => y.id !== x.id) })}><Text style={{ color: t.coral }}>✕</Text></Pressable>}
    </View>
  );

  return (
    <Card style={{ marginBottom: 12, borderLeftWidth: 4, borderLeftColor: a.color }}>
      <Pressable onPress={() => { setOpen(!open); setEdit(false); }} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ color: t.ink, fontSize: 17, fontWeight: '700', flex: 1 }}>{p.name}</Text>
          <View style={{ backgroundColor: a.color, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 }}><Text style={{ color: '#fff', fontSize: 12 }}>{a.name}</Text></View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, gap: 8 }}>
          <Small>{label(p.status, area)}{when ? ' · ' + when : ''}</Small>
          <Small>{Math.round(pct)}%</Small>
        </View>
        <Bar pct={pct} height={10} color={a.color} />
        {!open && todo[0] && <Small style={{ marginTop: 6 }}>Next: {todo[0].t}</Small>}
      </Pressable>

      {open && !edit && (
        <View style={{ marginTop: 14, gap: 12 }}>
          {!!p.note && <Text style={{ color: t.ink, fontSize: 15, lineHeight: 22 }}>{p.note}</Text>}
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            {[['Done', `${done}/${tasks.length}`], ['To do', String(todo.length)], ['Status', label(p.status, area)]].map(([l, v]) => (
              <View key={l} style={{ flex: 1, minWidth: 90, backgroundColor: t.bg, borderRadius: 12, padding: 10 }}><Small>{l}</Small><Text style={{ color: t.ink, fontSize: 18, fontWeight: '700' }}>{v}</Text></View>
            ))}
          </View>
          {todo.length > 0 && <View><Small style={{ fontWeight: '600' }}>Up next</Small>{todo.slice(0, 3).map(x => taskRow(x, false))}</View>}
          {todo.length === 0 && tasks.length > 0 && <Small>All tasks done.</Small>}
          {links.length > 0 && <View>
            <Small style={{ fontWeight: '600', marginBottom: 6 }}>For more detail</Small>
            <View style={wrap}>{links.map(l => (
              <Pressable key={l.id} onPress={() => Linking.openURL(l.url)} accessibilityRole="link"
                style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: a.color, justifyContent: 'center' }}>
                <Text style={{ color: t.ink, fontWeight: '600' }}>{l.label} ↗</Text>
              </Pressable>))}</View>
          </View>}
          {!p.note && !tasks.length && !links.length && <Small>Nothing added yet. Tap Edit to add a summary, tasks and links such as the repo.</Small>}
          <View style={{ flexDirection: 'row', gap: 8 }}><Btn small label="Edit" onPress={() => setEdit(true)} /></View>
        </View>
      )}

      {open && edit && (
        <View style={{ marginTop: 14, gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Input defaultValue={p.name} accessibilityLabel="Project name" style={{ flex: 1, minWidth: 160 }}
              onBlur={e => { const v = val(e).trim().slice(0, 80); if (v && v !== p.name) save({ name: v }); }} />
            <Input defaultValue={p.golive} placeholder={area === 'work' ? 'Go-live YYYY-MM-DD' : 'Due YYYY-MM-DD'} accessibilityLabel="Date" style={{ width: 170 }}
              onBlur={e => { const v = val(e).trim(); if (v !== (p.golive || '') && isDate(v)) save({ golive: v }); }} />
          </View>
          <View style={wrap}>{STATUS.map(([v]) => <Chip key={v} label={label(v, area)} on={p.status === v} onPress={() => save({ status: v })} />)}</View>
          <View style={wrap}>{Object.entries(C.areas).map(([k, x]) => <Chip key={k} label={x.name} color={x.color} on={area === k} onPress={() => save({ area: k })} />)}</View>
          <Input defaultValue={p.note} placeholder="Summary: what it is, where it's at" multiline accessibilityLabel="Summary" style={{ minHeight: 70, textAlignVertical: 'top' }}
            onBlur={e => { const v = val(e).slice(0, 2000); if (v !== (p.note || '')) save({ note: v }); }} />

          <Small style={{ fontWeight: '600' }}>Tasks</Small>
          <View>{tasks.map(x => taskRow(x, true))}</View>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Input value={task} onChangeText={setTask} placeholder="Add a task" onSubmitEditing={addTask} style={{ flex: 1, minWidth: 160 }} />
            <Input value={due} onChangeText={setDue} placeholder="Due (optional)" style={{ width: 140 }} />
            <Btn small label="Add task" onPress={addTask} />
          </View>
          <Small>Tasks with a due date (YYYY-MM-DD) show on the calendar.</Small>

          <Small style={{ fontWeight: '600' }}>Links</Small>
          {links.map(l => (
            <View key={l.id} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Text style={{ color: t.ink, flex: 1 }} numberOfLines={1}>{l.label} · <Text style={{ color: t.mute }}>{l.url}</Text></Text>
              <Pressable hitSlop={8} onPress={() => save({ links: links.filter(y => y.id !== l.id) })}><Text style={{ color: t.coral }}>✕</Text></Pressable>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Input value={lname} onChangeText={setLname} placeholder="Label (e.g. Repository)" style={{ width: 170 }} />
            <Input value={lurl} onChangeText={setLurl} placeholder="URL" autoCapitalize="none" style={{ flex: 1, minWidth: 160 }} />
            <Btn small label="Add link" onPress={addLink} />
          </View>

          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 4 }}>
            <Btn small label="Done editing" onPress={() => setEdit(false)} />
            {!confirm ? <Pressable onPress={() => setConfirm(true)} style={{ marginLeft: 8 }}><Text style={{ color: t.coral }}>Delete project</Text></Pressable>
              : <><Btn small color={t.coral} label="Yes, delete" onPress={() => deleteProject(p.id)} /><Btn small color={t.mute} label="Cancel" onPress={() => setConfirm(false)} /></>}
          </View>
        </View>
      )}
    </Card>
  );
}

export default function Projects({ view }) {
  const t = useTheme(); const wide = useWide(); const { C, projectList, saveProject } = useStore();
  const [show, setShow] = useState('active');
  const [name, setName] = useState(''); const [date, setDate] = useState('');
  const [area, setArea] = useState(view !== 'all' ? view : 'work');
  const inView = projectList.filter(p => view === 'all' || (p.area || 'work') === view);
  const list = inView.filter(p => show === 'all' || (show === 'done' ? p.status === 'live' : p.status !== 'live'))
    .sort((a, b) => (a.status === 'paused') - (b.status === 'paused') || (a.golive || '9').localeCompare(b.golive || '9'));
  const work = projectList.filter(p => (p.area || 'work') === 'work');
  const add = () => {
    const n = name.trim().slice(0, 80); if (!n || !isDate(date.trim())) return;
    saveProject({ name: n, golive: date.trim(), area, status: 'progress', tasks: [], links: [], note: '' }); setName(''); setDate('');
  };

  const adder = (
    <Card>
      <H style={{ marginTop: 0 }}>New project</H>
      <View style={{ gap: 8 }}>
        <Input value={name} onChangeText={setName} placeholder="Project or client name" onSubmitEditing={add} />
        <Input value={date} onChangeText={setDate} placeholder={area === 'work' ? 'Go-live YYYY-MM-DD (optional)' : 'Due YYYY-MM-DD (optional)'} />
        <View style={wrap}>{Object.entries(C.areas).map(([k, a]) => <Chip key={k} label={a.name} color={a.color} on={area === k} onPress={() => setArea(k)} />)}</View>
        <Btn label="Add project" onPress={add} />
      </View>
    </Card>
  );

  const main = (
    <View>
      {(view === 'all' || view === 'work') && <GoLives list={work} />}
      <View style={[wrap, { marginBottom: 12 }]}>
        {[['active', 'Active'], ['done', 'Done'], ['all', 'All']].map(([k, l]) => <Chip key={k} label={l} on={show === k} onPress={() => setShow(k)} />)}
      </View>
      {list.length === 0 && <Small>{inView.length ? 'Nothing here.' : 'No projects yet. Add your Odoo clients and your own projects; tap one to add tasks and notes.'}</Small>}
      {list.map(p => <ProjectCard key={p.id} p={p} />)}
    </View>
  );
  return wide
    ? <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}><View style={{ flex: 1.6 }}>{main}</View><View style={{ flex: 1 }}>{adder}</View></View>
    : <View>{main}<View style={{ marginTop: 16 }}>{adder}</View></View>;
}
