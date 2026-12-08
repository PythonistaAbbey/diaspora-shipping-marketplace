import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, R, S } from '@/theme';

import { Button } from './Button';
import { Glass } from './Glass';
import { Pressy } from './Pressy';

export const TAB_BAR_SPACE = 110;

export function T({ children, style, v = 'body', numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; v?: keyof typeof type; numberOfLines?: number }) {
  return (
    <Text style={[type[v], style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

const type = StyleSheet.create({
  hero: { color: C.text, fontSize: 34, fontWeight: '800', letterSpacing: -0.8, lineHeight: 39 },
  title: { color: C.text, fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  h2: { color: C.text, fontSize: 19, fontWeight: '700', letterSpacing: -0.2 },
  body: { color: C.text, fontSize: 15, lineHeight: 21 },
  dim: { color: C.textDim, fontSize: 14, lineHeight: 20 },
  small: { color: C.textFaint, fontSize: 12, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase' },
  price: { color: C.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
});

/** Safe-area scroll view with pull-to-refresh and room for the floating tab bar. */
export function Screen({ children, onRefresh, refreshing = false, tabs = true, style }: { children: ReactNode; onRefresh?: () => void; refreshing?: boolean; tabs?: boolean; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[{ paddingTop: insets.top + S.md, paddingBottom: (tabs ? TAB_BAR_SPACE : S.xxl) + insets.bottom, paddingHorizontal: S.lg, gap: S.lg }, style]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.gold} colors={[C.green, C.gold, C.red]} /> : undefined}>
      {children}
    </ScrollView>
  );
}

export function BackHeader({ title, right }: { title?: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
      <Pressy onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityLabel="Back">
        <Glass radius={R.pill} style={styles.iconBtn} strong>
          <Ionicons name="chevron-back" size={22} color={C.text} />
        </Glass>
      </Pressy>
      {title ? (
        <T v="h2" style={{ flex: 1 }} numberOfLines={1}>
          {title}
        </T>
      ) : (
        <View style={{ flex: 1 }} />
      )}
      {right}
    </View>
  );
}

export function Chip({ label, active, onPress, colors }: { label: string; active?: boolean; onPress?: () => void; colors?: readonly string[] }) {
  return (
    <Pressy onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: active }}>
      <Glass radius={R.pill} strong={active} glow={active ? colors : undefined} style={[styles.chip, active && { borderColor: C.glassHighlight }]}>
        <Text style={[styles.chipText, active && { color: C.white }]}>{label}</Text>
      </Glass>
    </Pressy>
  );
}

export function Stepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <View style={styles.stepper}>
      <Pressy onPress={() => onChange(value - 1)} accessibilityLabel="Decrease" style={styles.stepBtn}>
        <Ionicons name={value <= 1 ? 'trash-outline' : 'remove'} size={18} color={value <= 1 ? C.danger : C.text} />
      </Pressy>
      <BumpText value={value} />
      <Pressy onPress={() => onChange(value + 1)} accessibilityLabel="Increase" style={styles.stepBtn}>
        <Ionicons name="add" size={18} color={C.text} />
      </Pressy>
    </View>
  );
}

/** A number that pops when it changes. */
export function BumpText({ value, style }: { value: number | string; style?: StyleProp<TextStyle> }) {
  const s = useSharedValue(1);
  useEffect(() => {
    s.value = 1.35;
    s.value = withSpring(1, { damping: 8, stiffness: 260 });
  }, [value, s]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.Text style={[{ color: C.text, fontWeight: '800', fontSize: 16, minWidth: 22, textAlign: 'center' }, style, anim]}>{value}</Animated.Text>;
}

export function Progress({ value, colors = [C.green, C.gold] }: { value: number; colors?: string[] }) {
  const [w, setW] = useState(0);
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(Math.max(0, Math.min(1, value)), { duration: 900 });
  }, [value, p]);
  const anim = useAnimatedStyle(() => ({ width: w * p.value }));
  return (
    <View style={styles.track} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <Animated.View style={[styles.bar, anim]}>
        <LinearGradient colors={colors as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <T v="small">{label}</T>
      <Glass radius={R.md} strong={focus} style={[focus && { borderColor: C.gold }]}>
        <TextInput
          placeholderTextColor={C.textFaint}
          {...props}
          onFocus={(e) => {
            setFocus(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocus(false);
            props.onBlur?.(e);
          }}
          style={[styles.input, props.multiline && { minHeight: 84, textAlignVertical: 'top' }]}
        />
      </Glass>
    </View>
  );
}

export function Empty({ emoji, title, text, action, onAction }: { emoji: string; title: string; text: string; action?: string; onAction?: () => void }) {
  return (
    <Glass style={{ padding: S.xl, alignItems: 'center', gap: S.sm }}>
      <Text style={{ fontSize: 54 }}>{emoji}</Text>
      <T v="h2">{title}</T>
      <T v="dim" style={{ textAlign: 'center' }}>
        {text}
      </T>
      {action && <Button title={action} onPress={onAction} style={{ marginTop: S.md, alignSelf: 'stretch' }} />}
    </Glass>
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Glass glow={[C.red, C.kenyaRed]} style={{ padding: S.lg, gap: S.sm }}>
      <View style={{ flexDirection: 'row', gap: S.sm, alignItems: 'center' }}>
        <Ionicons name="alert-circle" size={20} color={C.danger} />
        <T style={{ flex: 1 }}>{message}</T>
      </View>
      {onRetry && <Button title="Try again" variant="ghost" onPress={onRetry} />}
    </Glass>
  );
}

export function Row({ label, value, strong, color }: { label: string; value: string; strong?: boolean; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <T v={strong ? 'h2' : 'dim'}>{label}</T>
      <T v={strong ? 'price' : 'body'} style={color ? { color } : undefined}>
        {value}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  chip: { paddingVertical: 9, paddingHorizontal: 15 },
  chipText: { color: C.textDim, fontWeight: '700', fontSize: 14 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.glass, borderRadius: R.pill, borderWidth: 1, borderColor: C.glassBorder, padding: 3 },
  stepBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: C.glassStrong },
  track: { height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  bar: { height: 10, borderRadius: 5, overflow: 'hidden', minWidth: 10 },
  input: { color: C.text, fontSize: 16, paddingHorizontal: 16, paddingVertical: 14, position: 'relative' },
});
