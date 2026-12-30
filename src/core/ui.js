import { View, Text, Pressable, TextInput, useColorScheme, useWindowDimensions } from 'react-native';

export function useTheme() {
  const dark = useColorScheme() === 'dark';
  return {
    dark,
    g: '#00463c', lime: '#e6f5c8', coral: '#ff6f59',
    bg: dark ? '#0b1714' : '#ffffff',
    ink: dark ? '#e9f2ee' : '#10201c',
    mute: dark ? '#93a8a1' : '#5b6d67',
    line: dark ? '#1f332d' : '#e3ebe7',
    card: dark ? '#12231f' : '#f4f8f6',
    ok: dark ? '#9fe0b8' : '#00463c',
  };
}
export const useWide = () => useWindowDimensions().width >= 900;

export function H({ children, style }) {
  const t = useTheme();
  return <Text accessibilityRole="header" style={[{ color: t.ink, fontSize: 19, fontWeight: '700', marginTop: 22, marginBottom: 8 }, style]}>{children}</Text>;
}
export function Small({ children, style }) {
  const t = useTheme();
  return <Text style={[{ color: t.mute, fontSize: 13 }, style]}>{children}</Text>;
}
export function Big({ label, value, alt, color }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: alt ? t.card : t.g, borderRadius: 16, padding: 14 }}>
      <Text style={{ color: alt ? t.mute : t.lime, fontSize: 13 }}>{label}</Text>
      <Text style={{ color: color || (alt ? t.ink : '#fff'), fontSize: 26, fontWeight: '700', marginTop: 4 }} adjustsFontSizeToFit numberOfLines={1}>{value}</Text>
    </View>
  );
}
export function Chip({ label, onPress, on, color }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }} style={({ pressed }) => ({
      minHeight: 40, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
      borderColor: on ? t.g : t.line, backgroundColor: on ? t.g : pressed ? t.line : t.card,
    })}>
      {color && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color }} />}
      <Text style={{ color: on ? '#fff' : t.ink, fontSize: 14, fontWeight: '500' }}>{label}</Text>
    </Pressable>
  );
}
export function Btn({ label, onPress, color, small }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ minHeight: small ? 36 : 44, paddingHorizontal: small ? 12 : 16, borderRadius: 12, backgroundColor: color || t.g, justifyContent: 'center', alignItems: 'center', opacity: pressed ? 0.8 : 1 })}>
      <Text style={{ color: '#fff', fontWeight: '600', fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}
export function Input(props) {
  const t = useTheme();
  return <TextInput placeholderTextColor={t.mute} {...props}
    style={[{ fontSize: 16, padding: 10, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: t.line, backgroundColor: t.bg, color: t.ink }, props.style]} />;
}
export function Bar({ pct, over, mark, height = 12, color }) {
  const t = useTheme();
  return (
    <View style={{ height, borderRadius: 999, backgroundColor: t.line, marginTop: 8 }}>
      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.max(0, Math.min(100, pct || 0))}%`, backgroundColor: over ? t.coral : color || t.g, borderRadius: 999 }} />
      {mark != null && <View style={{ position: 'absolute', left: `${Math.min(99, mark)}%`, top: -5, width: 3, height: height + 10, backgroundColor: t.coral, borderRadius: 2 }} />}
    </View>
  );
}
export function Check({ on, onPress, color, label }) {
  const t = useTheme(); const c = color || t.g;
  return (
    <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: !!on }} accessibilityLabel={label} hitSlop={8}
      style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: c, backgroundColor: on ? c : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {on && <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>✓</Text>}
    </Pressable>
  );
}
export function Toggle({ title, hint, value, onChange, alt }) {
  const t = useTheme();
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: !!value }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: alt ? t.card : t.lime, borderRadius: 14, padding: 14, marginBottom: 8 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '600', fontSize: 16, color: alt ? t.ink : t.g }}>{title}</Text>
        {!!hint && <Text style={{ fontSize: 13, color: alt ? t.mute : t.g }}>{hint}</Text>}
      </View>
      <View style={{ width: 28, height: 28, borderRadius: 8, borderWidth: 2, borderColor: t.g, backgroundColor: value ? t.g : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {value && <Text style={{ color: '#fff', fontWeight: '700' }}>✓</Text>}
      </View>
    </Pressable>
  );
}
export function Card({ children, style }) {
  const t = useTheme();
  return <View style={[{ backgroundColor: t.card, borderRadius: 18, padding: 16 }, style]}>{children}</View>;
}
export function NavBtn({ onPress, label, dir }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} style={{ width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: t.line, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: t.ink, fontSize: 20 }}>{dir < 0 ? '‹' : '›'}</Text>
    </Pressable>
  );
}
export const row = { flexDirection: 'row', gap: 10 };
export const wrap = { flexDirection: 'row', flexWrap: 'wrap', gap: 6 };
