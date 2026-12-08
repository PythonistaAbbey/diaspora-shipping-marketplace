import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeInDown, FadeInLeft, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { FlagStripe } from '@/components/FlagStripe';
import { Glass } from '@/components/Glass';
import { BackHeader, ErrorNote, Row, Screen, T } from '@/components/ui';
import { dateTime, money, shortId } from '@/lib/format';
import { statusOf } from '@/lib/orders';
import type { Order } from '@/lib/types';
import { useApi } from '@/lib/useApi';
import { C, FLAGS, R, S } from '@/theme';


const STAGE_ICONS: (keyof typeof Ionicons.glyphMap)[] = ['storefront', 'cube', 'airplane', 'flag', 'home'];

export default function OrderScreen() {
  const { id, placed } = useLocalSearchParams<{ id: string; placed?: string }>();
  const { data, error, refreshing, reload } = useApi<{ order: Order; stages: string[] }>(`orders/${id}`);
  const o = data?.order;
  const origin = o?.lines.find((l) => l.origin)?.origin ?? 'NG';

  return (
    <View style={{ flex: 1 }}>
      <Screen tabs={false} onRefresh={reload} refreshing={refreshing}>
        <BackHeader title={o ? `Order #${shortId(o.id)}` : 'Order'} />
        {error && <ErrorNote message={error} onRetry={reload} />}
        {o && data && (
          <>
            {placed && (
              <Animated.View entering={FadeInDown.springify()}>
                <Glass glow={[C.green, C.gold, C.red]} style={{ padding: S.lg, flexDirection: 'row', gap: S.md, alignItems: 'center' }}>
                  <Text style={{ fontSize: 34 }}>🎉</Text>
                  <View style={{ flex: 1 }}>
                    <T v="h2">Order placed!</T>
                    <T v="dim">We&apos;re buying your goods from the store now.</T>
                  </View>
                </Glass>
              </Animated.View>
            )}

            <Glass style={{ padding: S.lg, gap: S.lg }} glow={FLAGS[origin].colors}>
              <FlagStripe height={4} />
              <Journey from={origin} to={o.destination} progress={o.paymentStatus === 'paid' ? o.stageIndex / (data.stages.length - 1) : 0} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T v="small">Status</T>
                <T style={{ color: statusOf(o, data.stages).color, fontWeight: '800' }}>{statusOf(o, data.stages).label}</T>
              </View>
            </Glass>

            {o.paymentStatus === 'paid' && (
              <Glass style={{ padding: S.lg }}>
                {data.stages.map((stage, i) => {
                  const done = i <= o.stageIndex;
                  const current = i === o.stageIndex;
                  const at = o.history.find((h) => h.stage === stage)?.at;
                  return (
                    <Animated.View key={stage} entering={FadeInLeft.delay(120 * i).springify()} style={styles.step}>
                      <View style={{ alignItems: 'center' }}>
                        <View style={[styles.node, done && styles.nodeDone, current && styles.nodeCurrent]}>
                          <Ionicons name={STAGE_ICONS[i] ?? 'ellipse'} size={16} color={done ? C.ink : C.textFaint} />
                        </View>
                        {i < data.stages.length - 1 && <View style={[styles.rail, i < o.stageIndex && { backgroundColor: C.green }]} />}
                      </View>
                      <View style={{ flex: 1, paddingBottom: S.lg }}>
                        <T style={{ fontWeight: current ? '800' : '600', color: done ? C.text : C.textFaint }}>{stage}</T>
                        {at && (
                          <T v="dim" style={{ fontSize: 12 }}>
                            {dateTime(at)}
                          </T>
                        )}
                      </View>
                    </Animated.View>
                  );
                })}
              </Glass>
            )}

            <Glass style={{ padding: S.lg, gap: S.md }}>
              <T v="small">Items</T>
              {o.lines.map((l) => (
                <View key={l.productId} style={{ flexDirection: 'row', gap: S.sm }}>
                  <T style={{ flex: 1 }}>
                    {l.qty} × {l.name}
                  </T>
                  <T style={{ fontWeight: '700' }}>{money(l.unitPrice * l.qty, o.currency)}</T>
                </View>
              ))}
              <View style={{ height: 1, backgroundColor: C.glassBorder }} />
              {o.discountAmount > 0 && <Row label={`Discount (${o.discountPercent}%)`} value={`−${money(o.discountAmount, o.currency)}`} color={C.success} />}
              <Row label="Total" value={money(o.total, o.currency)} strong />
              <T v="dim" style={{ fontSize: 13 }}>
                Paid by {o.payment === 'wallet' ? 'wallet' : 'card'} · to {o.address}
              </T>
            </Glass>
          </>
        )}
      </Screen>
      {placed && <Confetti />}
    </View>
  );
}

/** Origin flag, a dashed route and a plane that flies to where the parcel is now. */
function Journey({ from, to, progress }: { from: keyof typeof FLAGS; to: keyof typeof FLAGS; progress: number }) {
  const w = useSharedValue(0);
  const p = useSharedValue(0);
  const bob = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(300, withTiming(progress, { duration: 1400, easing: Easing.out(Easing.cubic) }));
    bob.value = withRepeat(withSequence(withTiming(-4, { duration: 900 }), withTiming(0, { duration: 900 })), -1);
  }, [progress, p, bob]);
  const plane = useAnimatedStyle(() => ({ transform: [{ translateX: p.value * Math.max(0, w.value - 28) }, { translateY: bob.value }] }));
  const fill = useAnimatedStyle(() => ({ width: p.value * w.value }));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
      <View style={styles.end}>
        <Text style={{ fontSize: 28 }}>{FLAGS[from].emoji}</Text>
        <T v="small">{FLAGS[from].name}</T>
      </View>
      <View style={{ flex: 1, height: 36, justifyContent: 'center' }} onLayout={(e) => (w.value = e.nativeEvent.layout.width)}>
        <View style={styles.dashed} />
        <Animated.View style={[styles.flown, fill]} />
        <Animated.View style={[{ position: 'absolute', left: 0 }, plane]}>
          <Ionicons name="airplane" size={28} color={C.gold} />
        </Animated.View>
      </View>
      <View style={styles.end}>
        <Text style={{ fontSize: 28 }}>{FLAGS[to].emoji}</Text>
        <T v="small">{to === 'GB' ? 'UK' : FLAGS[to].name}</T>
      </View>
    </View>
  );
}

const CONFETTI = ['🇳🇬', '🇬🇭', '🇿🇦', '🇰🇪', '🇨🇦', '🇬🇧', '🇺🇸', '✨', '🎉'];
function Confetti() {
  const { width, height } = useWindowDimensions();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: 22 }, (_, i) => (
        <Piece key={i} i={i} width={width} height={height} />
      ))}
    </View>
  );
}
function Piece({ i, width, height }: { i: number; width: number; height: number }) {
  const y = useSharedValue(-60);
  const r = useSharedValue(0);
  const x0 = ((i * 37) % 100) / 100;
  useEffect(() => {
    y.value = withDelay((i % 7) * 120, withTiming(height + 60, { duration: 2200 + (i % 5) * 300, easing: Easing.in(Easing.quad) }));
    r.value = withDelay((i % 7) * 120, withTiming((i % 2 ? 1 : -1) * 540, { duration: 2600 }));
  }, [i, y, r, height]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${r.value}deg` }] }));
  return <Animated.Text style={[{ position: 'absolute', left: x0 * (width - 30), top: 0, fontSize: 22 + (i % 3) * 6 }, style]}>{CONFETTI[i % CONFETTI.length]}</Animated.Text>;
}

const styles = StyleSheet.create({
  end: { alignItems: 'center', gap: 2, width: 76 },
  dashed: { height: 2, borderTopWidth: 2, borderStyle: 'dashed', borderColor: C.textFaint },
  flown: { position: 'absolute', left: 0, height: 3, borderRadius: 2, backgroundColor: C.green },
  step: { flexDirection: 'row', gap: S.md },
  node: { width: 34, height: 34, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: C.glassBorder },
  nodeDone: { backgroundColor: C.gold, borderColor: C.gold },
  nodeCurrent: { shadowColor: C.gold, shadowOpacity: 0.9, shadowRadius: 12, elevation: 8, transform: [{ scale: 1.1 }] },
  rail: { width: 2, flex: 1, minHeight: 18, backgroundColor: 'rgba(255,255,255,0.12)' },
});
