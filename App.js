import { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, RefreshControl, Platform } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StoreProvider, useStore } from './src/core/store';
import { useTheme, useWide, Chip, Small } from './src/core/ui';
import { logStreak, startDate } from './src/core/plan';
import Today from './src/features/today/Today';
import Calendar from './src/features/calendar/Calendar';
import Budget from './src/features/budget/Budget';
import Money from './src/features/money/Money';
import Connect from './src/features/connect/Connect';
import Projects from './src/features/projects/Projects';
import Lock from './src/features/lock/Lock';

const TABS = [['today', 'Today'], ['cal', 'Calendar'], ['proj', 'Projects'], ['budget', 'Budget'], ['money', 'Money']];
const PREF = 'life27-ui';

function Shell() {
  const t = useTheme(); const wide = useWide(); const st = useStore(); const { C } = st;
  const [tab, setTab] = useState('today'); const [view, setView] = useState('all');
  const [date, setDate] = useState(new Date()); const [skip, setSkip] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => { AsyncStorage.getItem(PREF).then(r => { if (r) { const p = JSON.parse(r); p.view && setView(p.view); setSkip(!!p.skip); } else setSkip(false); }).catch(() => setSkip(false)); }, []);
  const save = p => AsyncStorage.setItem(PREF, JSON.stringify({ view, skip, ...p })).catch(() => {});
  const pickView = v => { setView(v); save({ view: v }); };

  const views = [['all', 'All'], ...Object.entries(C.areas).map(([k, a]) => [k, a.name])];
  const daysTo = Math.ceil((startDate(C) - new Date()) / 864e5);
  const streak = logStreak(st.days, C);
  const sub = daysTo > 0 ? `Practice mode · ${daysTo} day${daysTo === 1 ? '' : 's'} to ${startDate(C).getDate()} Jan` : `${streak}-day logging streak`;

  const nav = (
    <View style={wide ? { gap: 6 } : { flexDirection: 'row', gap: 6 }}>
      {TABS.map(([k, l]) => (
        <Pressable key={k} onPress={() => setTab(k)} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}
          style={{ flex: wide ? 0 : 1, minHeight: 44, borderRadius: 12, paddingHorizontal: wide ? 14 : 2, justifyContent: 'center', alignItems: wide ? 'flex-start' : 'center', backgroundColor: tab === k ? t.lime : 'transparent' }}>
          <Text style={{ color: tab === k ? t.g : wide ? '#fff' : t.ink, fontWeight: tab === k ? '700' : '500', fontSize: wide ? 15 : 13 }}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
  const viewBar = (tab === 'today' || tab === 'cal' || tab === 'proj') && (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
      {views.map(([k, l]) => <Chip key={k} label={l} on={view === k} color={C.areas[k]?.color} onPress={() => pickView(k)} />)}
    </View>
  );
  const screen = tab === 'today' ? <Today view={view} date={date} setDate={setDate} />
    : tab === 'cal' ? <Calendar view={view} openDay={d => { setDate(d); setTab('today'); }} />
    : tab === 'proj' ? <Projects view={view} />
    : tab === 'budget' ? <Budget /> : <Money />;
  const onRefresh = async () => { setBusy(true); await st.refresh(); setBusy(false); };

  const body = (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: wide ? 32 : 16, paddingBottom: 60, maxWidth: 1280, width: '100%', alignSelf: 'center' }}
      refreshControl={st.conn ? <RefreshControl refreshing={busy} onRefresh={onRefresh} /> : undefined} keyboardShouldPersistTaps="handled">
      {!st.conn && !skip && (
        <View style={{ marginBottom: 18 }}>
          <Connect firstRun />
          <Pressable onPress={() => { setSkip(true); save({ skip: true }); }} style={{ minHeight: 40, justifyContent: 'center' }}>
            <Text style={{ color: t.mute }}>Use on this device only for now →</Text>
          </Pressable>
        </View>
      )}
      {viewBar}
      {screen}
    </ScrollView>
  );

  const brand = (
    <View>
      <Text style={{ color: '#fff', fontSize: 26, fontWeight: '800' }}>{C.year}</Text>
      <Text style={{ color: t.lime, fontSize: 13 }}>{sub}</Text>
    </View>
  );
  const syncLine = <Text style={{ color: '#cfe3db', fontSize: 12 }}>{st.sync}{st.pending ? ` · ${st.pending} waiting` : ''}</Text>;

  if (wide) return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: t.bg }}>
      <View style={{ width: 220, backgroundColor: t.g, padding: 20, gap: 28 }}>
        {brand}{nav}<View style={{ flex: 1 }} />{syncLine}
      </View>
      {body}
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.g }} edges={['top']}>
      <View style={{ paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>{brand}{syncLine}</View>
      <View style={{ flex: 1, backgroundColor: t.bg }}>{body}</View>
      <SafeAreaView edges={['bottom']} style={{ backgroundColor: t.bg, borderTopWidth: 1, borderTopColor: t.line, padding: 8 }}>{nav}</SafeAreaView>
    </SafeAreaView>
  );
}

export default function App() {
  const t = useTheme();
  useEffect(() => { if (Platform.OS === 'web' && typeof document !== 'undefined') document.title = '2027'; }, []);
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <Lock><StoreProvider><Shell /></StoreProvider></Lock>
      </View>
    </SafeAreaProvider>
  );
}
