import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { FlagStripe } from '@/components/FlagStripe';
import { Glass } from '@/components/Glass';
import { Pressy } from '@/components/Pressy';
import { Chip, ErrorNote, Progress, Screen, T } from '@/components/ui';
import { money } from '@/lib/format';
import { useSession } from '@/lib/session';
import type { Destination, StoreSummary } from '@/lib/types';
import { useApi } from '@/lib/useApi';
import { C, DESTINATIONS, FLAGS, ORIGINS, R, S, emojiFor } from '@/theme';

/** "Welcome" in Yoruba, Twi, Zulu and Swahili, cycling in the header. */
const WELCOMES = [
  { word: 'Ẹ káàbọ̀', flag: '🇳🇬' },
  { word: 'Akwaaba', flag: '🇬🇭' },
  { word: 'Sawubona', flag: '🇿🇦' },
  { word: 'Karibu', flag: '🇰🇪' },
];

export default function ShopScreen() {
  const { user, guestCountry, setGuestCountry, discount } = useSession();
  const [country, setCountry] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [w, setW] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setW((n) => (n + 1) % WELCOMES.length), 2600);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const id = setTimeout(() => setQuery(q.trim()), 300);
    return () => clearTimeout(id);
  }, [q]);

  const path = useMemo(() => {
    const p = new URLSearchParams();
    if (country) p.set('country', country);
    if (query) p.set('q', query);
    const s = p.toString();
    return `stores${s ? `?${s}` : ''}`;
  }, [country, query]);
  const { data, error, refreshing, reload } = useApi<{ stores: StoreSummary[] }>(path);

  const dest: Destination = user?.country ?? guestCountry;
  const nextDest = () => setGuestCountry(DESTINATIONS[(DESTINATIONS.indexOf(dest) + 1) % DESTINATIONS.length]);

  return (
    <Screen onRefresh={reload} refreshing={refreshing}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Animated.View key={w} entering={FadeInDown.duration(400)} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Text style={{ fontSize: 16 }}>{WELCOMES[w].flag}</Text>
            <T v="small" style={{ color: C.gold }}>
              {WELCOMES[w].word}
            </T>
          </Animated.View>
          <T v="title">{user ? `Hi, ${user.name.split(' ')[0]}` : 'ShipHome'}</T>
        </View>
        <Pressy onPress={user ? undefined : nextDest} accessibilityLabel={`Delivering to ${FLAGS[dest].name}`}>
          <Glass radius={R.pill} strong style={styles.destChip}>
            <Ionicons name="location" size={14} color={C.gold} />
            <Text style={styles.destText}>
              {FLAGS[dest].emoji} {dest === 'GB' ? 'UK' : dest}
            </Text>
          </Glass>
        </Pressy>
        <Pressy onPress={() => router.push(user ? '/wallet' : '/signin')} accessibilityLabel={user ? 'Account' : 'Sign in'}>
          <Glass radius={R.pill} strong style={styles.avatar} glow={user ? [C.green, C.gold] : undefined}>
            {user ? <Text style={styles.avatarText}>{user.name.slice(0, 1).toUpperCase()}</Text> : <Ionicons name="person" size={18} color={C.text} />}
          </Glass>
        </Pressy>
      </View>

      {/* Hero */}
      <Animated.View entering={FadeInDown.duration(500)}>
        <Glass glow={[C.green, C.gold, C.red]} style={styles.hero} intensity={50}>
          <FlagStripe height={5} />
          <T v="hero" style={{ marginTop: S.md }}>
            Taste of home,{'\n'}delivered.
          </T>
          <T v="dim">Shop real stores in Nigeria, Ghana, South Africa and Kenya. One price, shipping and duties included.</T>
          <View style={styles.route}>
            <Text style={styles.routeFlags}>🇳🇬 🇬🇭 🇿🇦 🇰🇪</Text>
            <View style={styles.dash} />
            <Ionicons name="airplane" size={20} color={C.gold} />
            <View style={styles.dash} />
            <Text style={styles.routeFlags}>🇨🇦 🇬🇧 🇺🇸</Text>
          </View>
          {user && discount && (
            <View style={{ gap: 6, marginTop: S.sm }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T v="small" style={{ color: C.goldLight }}>
                  {discount.currentPercent ? `${discount.currentPercent}% off this month` : 'Volume discount'}
                </T>
                {discount.next && <T v="small">{money(discount.next.remaining, discount.currency)} to {discount.next.percent}%</T>}
              </View>
              <Progress value={discount.progress} />
            </View>
          )}
        </Glass>
      </Animated.View>

      {/* Search */}
      <Glass radius={R.pill} strong style={styles.search}>
        <Ionicons name="search" size={18} color={C.textDim} />
        <TextInput value={q} onChangeText={setQ} placeholder="Search egusi, shito, rooibos…" placeholderTextColor={C.textFaint} style={styles.searchInput} returnKeyType="search" />
        {q ? (
          <Pressy onPress={() => setQ('')} accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={18} color={C.textDim} />
          </Pressy>
        ) : null}
      </Glass>

      {/* Country filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.sm, paddingRight: S.lg }} style={{ marginHorizontal: -S.lg, paddingLeft: S.lg, flexGrow: 0 }}>
        <Chip label="🌍  All" active={!country} onPress={() => setCountry(null)} colors={[C.green, C.gold, C.red]} />
        {ORIGINS.map((c) => (
          <Chip key={c} label={`${FLAGS[c].emoji}  ${FLAGS[c].name}`} active={country === c} onPress={() => setCountry(country === c ? null : c)} colors={FLAGS[c].colors} />
        ))}
      </ScrollView>

      <T v="small">{data ? `${data.stores.length} store${data.stores.length === 1 ? '' : 's'}` : 'Stores'}</T>
      {error && <ErrorNote message={error} onRetry={reload} />}
      {data?.stores.length === 0 && (
        <Glass style={{ padding: S.xl, alignItems: 'center' }}>
          <T v="dim">No stores match that search yet.</T>
        </Glass>
      )}
      {data?.stores.map((s, i) => <StoreCard key={s.id} store={s} index={i} />)}
      {!data && !error && [0, 1, 2].map((i) => <Glass key={i} style={{ height: 150, opacity: 0.5 }} />)}
    </Screen>
  );
}

function StoreCard({ store, index }: { store: StoreSummary; index: number }) {
  const flag = FLAGS[store.country];
  return (
    <Animated.View entering={FadeInDown.delay(60 * index).springify().damping(16)}>
      <Pressy onPress={() => router.push(`/store/${store.id}`)} scaleTo={0.97} accessibilityLabel={store.name}>
        <Glass glow={flag.colors} style={styles.card}>
          <FlagStripe colors={flag.colors} height={4} />
          <View style={styles.cardTop}>
            <View style={styles.flagBubble}>
              <Text style={{ fontSize: 26 }}>{flag.emoji}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <T v="h2">{store.name}</T>
              <T v="dim">
                {store.city}, {flag.name}
              </T>
            </View>
            <Ionicons name="chevron-forward" size={20} color={C.textDim} />
          </View>
          <T v="dim" numberOfLines={2}>
            {store.description}
          </T>
          <View style={styles.cardBottom}>
            <Text style={{ fontSize: 18, letterSpacing: 4 }}>{store.categories.map((c) => emojiFor(c)).join('')}</Text>
            <Animated.View entering={FadeIn.delay(200)} style={styles.count}>
              <Text style={styles.countText}>{store.productCount} items</Text>
            </Animated.View>
          </View>
        </Glass>
      </Pressy>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: S.sm },
  destChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, height: 40 },
  destText: { color: C.text, fontWeight: '700' },
  avatar: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: C.white, fontWeight: '900', fontSize: 16 },
  hero: { padding: S.xl, gap: S.md },
  route: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: S.xs },
  routeFlags: { fontSize: 18 },
  dash: { flex: 1, height: 1, borderTopWidth: 1, borderStyle: 'dashed', borderColor: C.textFaint },
  search: { flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingHorizontal: S.lg },
  // position: relative keeps the web input above the glass layers.
  searchInput: { flex: 1, color: C.text, fontSize: 16, paddingVertical: 14, position: 'relative' },
  card: { padding: S.lg, gap: S.md },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: S.md },
  flagBubble: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.glassBorder },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { backgroundColor: 'rgba(252,209,22,0.16)', borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: 'rgba(252,209,22,0.4)' },
  countText: { color: C.goldLight, fontWeight: '700', fontSize: 12 },
});
