import { useState, useEffect } from 'react';
import { View, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { useTheme, Input, Btn } from '../../core/ui';

const HASH = 'a6d1b77210de0f18bdc828a5b382ece9942bb32ff1bd8714ada677112ef10b27';
const KEY = 'life27-unlocked';
const digest = s => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, 'life27:' + s);

export async function lock() { await AsyncStorage.removeItem(KEY); }

export default function Lock({ children }) {
  const t = useTheme();
  const [state, setState] = useState('checking'); // checking | locked | open
  const [pw, setPw] = useState(''); const [err, setErr] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(async v => setState(v && (await digest(v)) === HASH ? 'open' : 'locked')).catch(() => setState('locked'));
  }, []);

  const go = async () => {
    const p = pw.trim();
    if ((await digest(p)) === HASH) { await AsyncStorage.setItem(KEY, p); setState('open'); }
    else { setErr('Wrong password.'); setPw(''); }
  };

  if (state === 'open') return children;
  if (state === 'checking') return <View style={{ flex: 1, backgroundColor: t.g }} />;
  return (
    <View style={{ flex: 1, backgroundColor: t.g, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <View style={{ width: '100%', maxWidth: 360, gap: 12 }}>
        <Text style={{ color: '#fff', fontSize: 40, fontWeight: '800' }}>2027</Text>
        <Input value={pw} onChangeText={v => { setPw(v); setErr(''); }} placeholder="Password" secureTextEntry autoCapitalize="none" autoCorrect={false} onSubmitEditing={go} style={{ backgroundColor: '#fff', color: '#10201c' }} />
        <Btn label="Unlock" color="#ff6f59" onPress={go} />
        {!!err && <Text style={{ color: '#e6f5c8' }}>{err}</Text>}
      </View>
    </View>
  );
}

// The password doubles as the Sheet token, so Connect can prefill it.
export const savedPassword = () => AsyncStorage.getItem(KEY);
