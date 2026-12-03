import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { FlagStripe } from '@/components/FlagStripe';
import { Glass } from '@/components/Glass';
import { Pressy } from '@/components/Pressy';
import { BackHeader, BumpText, Chip, ErrorNote, Screen, T } from '@/components/ui';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { useSession } from '@/lib/session';
import type { Cart, Product, StoreDetail } from '@/lib/types';
import { useApi } from '@/lib/useApi';
import { C, FLAGS, R, S, emojiFor } from '@/theme';

export default function StoreScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, guestCountry, cartCount, setCartCount } = useSession();
  const { data, error, refreshing, reload } = useApi<StoreDetail>(`stores/${id}?dest=${user?.country ?? guestCountry}`);
  const [cat, setCat] = useState<string | null>(null);
  const [added, setAdded] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const categories = useMemo(() => [...new Set(data?.products.map((p) => p.category) ?? [])], [data]);
  const products = data?.products.filter((p) => !cat || p.category === cat) ?? [];
  const flag = data ? FLAGS[data.store.country] : null;

  async function add(p: Product) {
    if (!user) return router.push('/signin');
    setBusy(p.id);
    try {
      const cart = await api<Cart>('cart/items', { method: 'POST', body: { productId: p.id } });
      setCartCount(cart.quote.items.reduce((n, i) => n + i.qty, 0));
      setAdded((a) => ({ ...a, [p.id]: (a[p.id] ?? 0) + 1 }));
      setNote(`${p.name} added`);
      setTimeout(() => setNote(null), 1800);
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen onRefresh={reload} refreshing={refreshing} tabs={false} style={{ paddingBottom: 140 }}>
        <BackHeader
          right={
            <Pressy onPress={() => router.push('/cart')} accessibilityLabel="Open cart">
              <Glass radius={R.pill} strong style={styles.cartBtn}>
                <Ionicons name="bag-handle" size={18} color={C.text} />
                <BumpText value={cartCount} style={{ fontSize: 14 }} />
              </Glass>
            </Pressy>
          }
        />
        {error && <ErrorNote message={error} onRetry={reload} />}
        {data && flag && (
          <>
            <Animated.View entering={FadeInDown.duration(450)}>
              <Glass glow={flag.colors} style={styles.hero}>
                <FlagStripe colors={flag.colors} height={5} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, marginTop: S.md }}>
                  <Text style={{ fontSize: 44 }}>{flag.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <T v="title">{data.store.name}</T>
                    <T v="dim">
                      {data.store.city}, {flag.name}
                    </T>
                  </View>
                </View>
                <T v="dim">{data.store.description}</T>
                <View style={styles.info}>
                  <Ionicons name="airplane" size={14} color={C.gold} />
                  <T v="dim" style={{ flex: 1, fontSize: 13 }}>
                    Prices delivered to {FLAGS[data.destination].emoji} {FLAGS[data.destination].name}, shipping and duties included.
                  </T>
                </View>
              </Glass>
            </Animated.View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.sm, paddingRight: S.lg }} style={{ marginHorizontal: -S.lg, paddingLeft: S.lg, flexGrow: 0 }}>
              <Chip label="All" active={!cat} onPress={() => setCat(null)} colors={flag.colors} />
              {categories.map((c) => (
                <Chip key={c} label={`${emojiFor(c)}  ${c}`} active={cat === c} onPress={() => setCat(cat === c ? null : c)} colors={flag.colors} />
              ))}
            </ScrollView>

            <View style={styles.grid}>
              {products.map((p, i) => (
                <ProductCard key={p.id} p={p} index={i} currency={data.currency} colors={flag.colors} count={added[p.id] ?? 0} busy={busy === p.id} onAdd={() => add(p)} />
              ))}
            </View>
          </>
        )}
      </Screen>
      {note && (
        <Animated.View entering={FadeInDown.springify()} style={styles.toastWrap} pointerEvents="none">
          <Glass radius={R.pill} strong glow={[C.green, C.gold]} style={styles.toast}>
            <Ionicons name="checkmark-circle" size={20} color={C.success} />
            <T style={{ fontWeight: '700' }} numberOfLines={1}>
              {note}
            </T>
          </Glass>
        </Animated.View>
      )}
    </View>
  );
}

function ProductCard({ p, index, currency, colors, count, busy, onAdd }: { p: Product; index: number; currency: string; colors: readonly string[]; count: number; busy: boolean; onAdd: () => void }) {
  const blocked = p.restricted || !p.inStock;
  return (
    <Animated.View entering={FadeInDown.delay(50 * index).springify().damping(16)} style={styles.cell}>
      <Glass style={styles.product} glow={count ? colors : undefined}>
        <View style={styles.emojiTile}>
          <Text style={{ fontSize: 40 }}>{emojiFor(p.category, p.name)}</Text>
          {count > 0 && (
            <Animated.View key={count} entering={ZoomIn.springify()} style={styles.addedBadge}>
              <Text style={styles.addedText}>×{count}</Text>
            </Animated.View>
          )}
        </View>
        <T v="small" numberOfLines={1}>
          {p.category}
        </T>
        <T style={{ fontWeight: '700', minHeight: 42 }} numberOfLines={2}>
          {p.name}
        </T>
        <T v="price" style={{ fontSize: 19 }}>
          {money(p.price, currency)}
        </T>
        <T v="dim" style={{ fontSize: 11 }}>
          incl. {money(p.shipping, currency)} shipping
        </T>
        {blocked ? (
          <View style={styles.blocked}>
            <Text style={styles.blockedText}>{p.restricted ? "Can't ship to you" : 'Out of stock'}</Text>
          </View>
        ) : (
          <Pressy onPress={busy ? undefined : onAdd} haptic="success" accessibilityLabel={`Add ${p.name} to cart`} style={styles.addBtn}>
            <Ionicons name={busy ? 'hourglass' : 'add'} size={18} color={C.ink} />
            <Text style={styles.addText}>Add</Text>
          </Pressy>
        )}
      </Glass>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cartBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 44 },
  hero: { padding: S.xl, gap: S.md },
  info: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.25)', padding: S.md, borderRadius: R.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -S.sm / 2 },
  cell: { width: '50%', padding: S.sm / 2 },
  product: { padding: S.md, gap: 4 },
  emojiTile: { height: 92, borderRadius: R.md, backgroundColor: 'rgba(255,255,255,0.07)', alignItems: 'center', justifyContent: 'center', marginBottom: S.sm },
  addedBadge: { position: 'absolute', top: 8, right: 8, backgroundColor: C.gold, borderRadius: R.pill, paddingHorizontal: 8, paddingVertical: 2 },
  addedText: { color: C.ink, fontWeight: '900', fontSize: 12 },
  addBtn: { marginTop: S.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: C.gold, borderRadius: R.pill, paddingVertical: 10 },
  addText: { color: C.ink, fontWeight: '800' },
  blocked: { marginTop: S.sm, borderRadius: R.pill, paddingVertical: 10, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
  blockedText: { color: C.textFaint, fontWeight: '700', fontSize: 12 },
  toastWrap: { position: 'absolute', bottom: 40, left: 24, right: 24, alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingVertical: 12, maxWidth: 420 },
});
