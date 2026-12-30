// Connect this device to your Google Sheet. The URL and token are stored on this device only.
import { useState, useEffect } from 'react';
import { savedPassword, lock } from '../lock/Lock';
import { View, Text } from 'react-native';
import { useStore } from '../../core/store';
import { useTheme, Small, Input, Btn, Card, row } from '../../core/ui';

export default function Connect({ firstRun }) {
  const t = useTheme(); const st = useStore();
  const [url, setUrl] = useState(''); const [token, setToken] = useState('');
  useEffect(() => { savedPassword().then(p => p && setToken(t0 => t0 || p)).catch(() => {}); }, []);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');

  if (st.conn && !firstRun) {
    return (
      <View>
        <Text style={{ color: t.ink }}>Connected. {st.sync}{st.pending ? ` · ${st.pending} change${st.pending === 1 ? '' : 's'} waiting` : ''}</Text>
        <View style={[row, { marginTop: 8 }]}>
          <Btn small label="Sync now" onPress={st.refresh} />
          <Btn small color={t.mute} label="Disconnect this device" onPress={st.disconnect} />
          <Btn small color={t.coral} label="Lock" onPress={async () => { await lock(); if (typeof window !== 'undefined' && window.location) window.location.reload(); }} />
        </View>
      </View>
    );
  }
  const go = async () => {
    if (!/^https:\/\/script\.google\.com\//.test(url.trim())) { setMsg('That should be the web app URL from Apps Script (starts with https://script.google.com/).'); return; }
    setBusy(true); setMsg('');
    const ok = await st.connect(url, token);
    setBusy(false); if (!ok) setMsg('Could not connect. Check the URL and token, and that the deployment allows "Anyone".');
  };
  return (
    <Card style={firstRun ? { marginTop: 8 } : null}>
      {firstRun && <Text style={{ color: t.ink, fontSize: 20, fontWeight: '700', marginBottom: 6 }}>Connect your Google Sheet</Text>}
      <Small style={{ marginBottom: 10 }}>Your plan and logs live in your own Sheet. Paste the web app URL and your secret token once on each device. They stay on this device.</Small>
      <View style={{ gap: 8 }}>
        <Input value={url} onChangeText={setUrl} placeholder="https://script.google.com/macros/s/…/exec" autoCapitalize="none" autoCorrect={false} />
        <Input value={token} onChangeText={setToken} placeholder="Secret token" autoCapitalize="none" autoCorrect={false} secureTextEntry />
        <Btn label={busy ? 'Connecting…' : 'Connect'} onPress={go} />
        {!!msg && <Text style={{ color: t.coral }}>{msg}</Text>}
      </View>
    </Card>
  );
}
