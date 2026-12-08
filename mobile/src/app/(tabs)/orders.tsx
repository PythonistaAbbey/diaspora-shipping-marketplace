import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Glass } from '@/components/Glass';
import { Pressy } from '@/components/Pressy';
import { Empty, ErrorNote, Progress, Screen, T } from '@/components/ui';
import { money, shortDate, shortId } from '@/lib/format';
import { statusOf } from '@/lib/orders';
import { useSession } from '@/lib/session';
import type { Order } from '@/lib/types';
import { useApi } from '@/lib/useApi';
import { C, FLAGS, R, S } from '@/theme';

export default function OrdersScreen() {
  const { user } = useSession();
  const { data, error, refreshing, reload } = useApi<{ orders: Order[]; stages: string[] }>(user ? 'orders' : null);

  if (!user) {
    return (
      <Screen>
        <T v="title">Track orders</T>
        <Empty emoji="✈️" title="Follow every parcel" text="Sign in to see your orders travel from the store to your door." action="Sign in" onAction={() => router.push('/signin')} />
      </Screen>
    );
  }

  return (
    <Screen onRefresh={reload} refreshing={refreshing}>
      <T v="title">Track orders</T>
      {error && <ErrorNote message={error} onRetry={reload} />}
      {data?.orders.length === 0 && <Empty emoji="📦" title="No orders yet" text="Your orders will show up here with live tracking." action="Start shopping" onAction={() => router.push('/')} />}
      {data?.orders.map((o, i) => {
        const st = statusOf(o, data.stages);
        const origins = [...new Set(o.lines.map((l) => l.origin).filter(Boolean))] as (keyof typeof FLAGS)[];
        const active = o.paymentStatus === 'paid';
        return (
          <Animated.View key={o.id} entering={FadeInDown.delay(i * 60).springify().damping(16)}>
            <Pressy onPress={() => router.push(`/order/${o.id}`)} scaleTo={0.97} accessibilityLabel={`Order ${shortId(o.id)}`}>
              <Glass style={styles.card} glow={active && o.stageIndex < data.stages.length - 1 ? [C.green, C.gold] : undefined}>
                <View style={styles.top}>
                  <Text style={{ fontSize: 22 }}>
                    {origins.map((c) => FLAGS[c].emoji).join(' ')} → {FLAGS[o.destination].emoji}
                  </Text>
                  <View style={{ flex: 1 }} />
                  <Ionicons name="chevron-forward" size={18} color={C.textDim} />
                </View>
                <View style={styles.top}>
                  <View style={{ flex: 1 }}>
                    <T style={{ fontWeight: '800' }}>#{shortId(o.id)}</T>
                    <T v="dim" style={{ fontSize: 13 }}>
                      {shortDate(o.createdAt)} · {o.lines.reduce((n, l) => n + l.qty, 0)} items
                    </T>
                  </View>
                  <T v="price" style={{ fontSize: 18 }}>
                    {money(o.total, o.currency)}
                  </T>
                </View>
                <View style={[styles.pill, { borderColor: st.color }]}>
                  <View style={[styles.dot, { backgroundColor: st.color }]} />
                  <Text style={[styles.pillText, { color: st.color }]}>{st.label}</Text>
                </View>
                {active && <Progress value={(o.stageIndex + 1) / data.stages.length} />}
              </Glass>
            </Pressy>
          </Animated.View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: S.lg, gap: S.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: S.sm },
  pill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 4 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  pillText: { fontWeight: '700', fontSize: 12 },
});
