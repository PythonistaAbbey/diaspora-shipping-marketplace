import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutLeft, LinearTransition } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { FlagStripe } from '@/components/FlagStripe';
import { Glass } from '@/components/Glass';
import { Empty, ErrorNote, Progress, Row, Screen, Stepper, T } from '@/components/ui';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { useSession } from '@/lib/session';
import type { Cart } from '@/lib/types';
import { useApi } from '@/lib/useApi';
import { C, FLAGS, R, S, emojiFor } from '@/theme';

export default function CartScreen() {
  const { user, setCartCount } = useSession();
  const { data, setData, error, refreshing, reload } = useApi<Cart>(user ? 'cart' : null);
  const [err, setErr] = useState<string | null>(null);

  if (!user) {
    return (
      <Screen>
        <T v="title">Your cart</T>
        <Empty emoji="🧺" title="Sign in to shop" text="Create a free account to fill your cart and see prices for your country." action="Sign in or join" onAction={() => router.push('/signin')} />
      </Screen>
    );
  }

  async function setQty(productId: string, qty: number) {
    setErr(null);
    try {
      const cart = await api<Cart>('cart/items', { method: 'PATCH', body: { productId, qty } });
      setData(cart);
      setCartCount(cart.quote.items.reduce((n, i) => n + i.qty, 0));
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  const q = data?.quote;
  return (
    <Screen onRefresh={reload} refreshing={refreshing}>
      <T v="title">Your cart</T>
      {(error || err) && <ErrorNote message={(error || err)!} onRetry={reload} />}
      {q && q.items.length === 0 && <Empty emoji="🧺" title="Nothing here yet" text="Browse stores back home and add your favourites." action="Start shopping" onAction={() => router.push('/')} />}
      {q && q.items.length > 0 && (
        <>
          {q.items.map((i, idx) => (
            <Animated.View key={i.productId} entering={FadeInDown.delay(idx * 50)} exiting={FadeOutLeft} layout={LinearTransition.springify()}>
              <Glass style={styles.line} glow={i.restricted ? [C.red, C.kenyaRed] : undefined}>
                <View style={styles.thumb}>
                  <Text style={{ fontSize: 30 }}>{emojiFor(i.category, i.name)}</Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <T style={{ fontWeight: '700' }} numberOfLines={2}>
                    {i.name}
                  </T>
                  <T v="dim" style={{ fontSize: 12 }}>
                    {FLAGS[i.origin].emoji} {i.storeName}
                  </T>
                  {i.restricted && <Text style={styles.warn}>Can&apos;t ship to your country. Remove to continue.</Text>}
                  <View style={styles.lineBottom}>
                    <T style={{ fontWeight: '800' }}>{money(i.lineTotal, q.currency)}</T>
                    <Stepper value={i.qty} onChange={(n) => setQty(i.productId, n)} />
                  </View>
                </View>
              </Glass>
            </Animated.View>
          ))}

          {data.discount && (
            <Glass glow={[C.gold, C.green]} style={{ padding: S.lg, gap: S.sm }}>
              <T v="small" style={{ color: C.goldLight }}>
                Volume discount
              </T>
              <T style={{ fontWeight: '700' }}>
                {q.discountPercent
                  ? `🎉 ${q.discountPercent}% off applied automatically`
                  : data.discount.next
                    ? `Spend ${money(data.discount.next.remaining, q.currency)} more this month to unlock ${data.discount.next.percent}% off`
                    : 'Top tier reached'}
              </T>
              <Progress value={data.discount.progress} />
            </Glass>
          )}

          <Glass style={{ padding: S.lg, gap: S.md }} strong>
            <FlagStripe height={3} />
            <Row label="Goods" value={money(q.goodsTotal, q.currency)} />
            <Row label="Shipping, handling & duties" value={money(q.shippingTotal, q.currency)} />
            {q.discountAmount > 0 && <Row label={`Discount (${q.discountPercent}%)`} value={`−${money(q.discountAmount, q.currency)}`} color={C.success} />}
            <View style={styles.divider} />
            <Row label="Total" value={money(q.total, q.currency)} strong />
            <Button title="Checkout" onPress={() => router.push('/checkout')} disabled={q.hasRestricted} />
          </Glass>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', gap: S.md, padding: S.md },
  thumb: { width: 64, height: 64, borderRadius: R.md, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  lineBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  warn: { color: C.danger, fontSize: 12, fontWeight: '600' },
  divider: { height: 1, backgroundColor: C.glassBorder },
});
