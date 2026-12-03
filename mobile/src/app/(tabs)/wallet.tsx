import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { FlagStripe } from '@/components/FlagStripe';
import { Glass } from '@/components/Glass';
import { Pressy } from '@/components/Pressy';
import { Empty, ErrorNote, Progress, Screen, T } from '@/components/ui';
import { api } from '@/lib/api';
import { dateTime, money, shortId } from '@/lib/format';
import { useSession } from '@/lib/session';
import type { Wallet } from '@/lib/types';
import { useApi } from '@/lib/useApi';
import { C, FLAGS, R, S } from '@/theme';

const AMOUNTS = [50, 100, 250, 500];

export default function WalletScreen() {
  const { user, signOut, refresh } = useSession();
  const { data, error, refreshing, reload } = useApi<Wallet>(user ? 'wallet' : null);
  const [amount, setAmount] = useState(100);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (!user) {
    return (
      <Screen>
        <T v="title">Wallet</T>
        <Empty emoji="👛" title="Prepay and save time" text="Top up once, then check out in a tap. Sign in to open your wallet." action="Sign in or join" onAction={() => router.push('/signin')} />
      </Screen>
    );
  }

  async function topUp() {
    setBusy(true);
    setMsg(null);
    try {
      const returnTo = Linking.createURL('payments');
      const r = await api<{ balance?: number; checkoutUrl?: string }>('wallet/topup', { method: 'POST', body: { amount, returnTo } });
      if (r.checkoutUrl) {
        const res = await WebBrowser.openAuthSessionAsync(r.checkoutUrl, returnTo);
        const status = res.type === 'success' ? new URL(res.url).searchParams.get('status') : 'cancelled';
        setMsg(status === 'paid' ? 'Top-up received 🎉' : status === 'processing' ? 'Top-up is processing.' : 'Top-up cancelled.');
      } else {
        setMsg(`Added ${money(amount, data?.currency ?? user!.currency)} 🎉`);
      }
      await reload();
      refresh();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const cur = data?.currency ?? user.currency;
  return (
    <Screen onRefresh={reload} refreshing={refreshing}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T v="title" style={{ flex: 1 }}>
          Wallet
        </T>
        <Pressy onPress={signOut} accessibilityLabel="Sign out">
          <Glass radius={R.pill} strong style={styles.signOut}>
            <Ionicons name="log-out-outline" size={16} color={C.textDim} />
            <Text style={{ color: C.textDim, fontWeight: '700' }}>Sign out</Text>
          </Glass>
        </Pressy>
      </View>
      {error && <ErrorNote message={error} onRetry={reload} />}

      {/* Balance card */}
      <Animated.View entering={FadeInDown.springify().damping(15)}>
        <View style={styles.cardShadow}>
          <LinearGradient colors={['#006b3f', '#052e1f', '#0b0f14']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.balanceCard}>
            <LinearGradient colors={['rgba(252,209,22,0.35)', 'rgba(252,209,22,0)']} style={styles.sheen} start={{ x: 1, y: 0 }} end={{ x: 0.3, y: 0.7 }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <T v="small" style={{ color: C.goldLight }}>
                ShipHome wallet
              </T>
              <Text style={{ fontSize: 22 }}>{FLAGS[user.country].emoji}</Text>
            </View>
            <Animated.Text key={data?.balance} entering={ZoomIn.springify()} style={styles.balance}>
              {money(data?.balance ?? user.walletBalance, cur)}
            </Animated.Text>
            <T v="dim">{user.name}</T>
            <FlagStripe height={4} style={{ marginTop: S.md }} />
          </LinearGradient>
        </View>
      </Animated.View>

      {/* Top up */}
      <Glass style={{ padding: S.lg, gap: S.md }}>
        <T v="small">Top up</T>
        <View style={styles.amounts}>
          {AMOUNTS.map((a) => {
            const on = a === amount;
            return (
              <Pressy key={a} onPress={() => setAmount(a)} containerStyle={{ flex: 1 }} accessibilityRole="radio" accessibilityState={{ checked: on }}>
                <View style={[styles.amount, on && styles.amountOn]}>
                  <Text style={[styles.amountText, on && { color: C.ink }]}>{money(a, cur).replace(/\.00$/, '')}</Text>
                </View>
              </Pressy>
            );
          })}
        </View>
        <Button title={`Add ${money(amount, cur)}`} variant="gold" loading={busy} onPress={topUp} icon={<Ionicons name="add-circle" size={18} color={C.ink} />} />
        {msg && <T style={{ textAlign: 'center', color: C.goldLight, fontWeight: '700' }}>{msg}</T>}
        {data && !data.cardPayments && (
          <T v="dim" style={{ fontSize: 12, textAlign: 'center' }}>
            Demo mode: top-ups are added without a real charge.
          </T>
        )}
      </Glass>

      {/* Discount */}
      {data?.discount && (
        <Glass glow={[C.gold, C.green]} style={{ padding: S.lg, gap: S.sm }}>
          <T v="small" style={{ color: C.goldLight }}>
            This month
          </T>
          <T style={{ fontWeight: '700' }}>
            Spent {money(data.discount.monthSpend, cur)} · {data.discount.currentPercent ? `${data.discount.currentPercent}% off every order` : 'no discount yet'}
          </T>
          <Progress value={data.discount.progress} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {data.discount.tiers.map((t) => (
              <View key={t.percent} style={{ alignItems: 'center' }}>
                <Text style={{ color: data.discount.currentPercent >= t.percent ? C.gold : C.textDim, fontWeight: '800' }}>{t.percent}%</Text>
                <T v="dim" style={{ fontSize: 11 }}>
                  {money(t.threshold, cur).replace(/\.\d\d$/, '')}
                </T>
              </View>
            ))}
          </View>
        </Glass>
      )}

      {/* Activity */}
      <T v="small">Activity</T>
      {data?.transactions.length === 0 && (
        <Glass style={{ padding: S.lg }}>
          <T v="dim">No wallet activity yet.</T>
        </Glass>
      )}
      {data && data.transactions.length > 0 && (
        <Glass style={{ paddingHorizontal: S.lg }}>
          {data.transactions.slice(0, 20).map((t, i) => {
            const up = t.type === 'top-up';
            return (
              <Pressy key={t.id} onPress={t.orderId ? () => router.push(`/order/${t.orderId}`) : undefined} haptic="none" style={[styles.tx, i > 0 && styles.txBorder]}>
                <View style={[styles.txIcon, { backgroundColor: up ? 'rgba(61,220,151,0.15)' : 'rgba(252,209,22,0.12)' }]}>
                  <Ionicons name={up ? 'arrow-down' : 'bag-handle'} size={16} color={up ? C.success : C.gold} />
                </View>
                <View style={{ flex: 1 }}>
                  <T style={{ fontWeight: '700' }}>{up ? 'Top-up' : `Order #${shortId(t.orderId ?? '')}`}</T>
                  <T v="dim" style={{ fontSize: 12 }}>
                    {dateTime(t.at)}
                  </T>
                </View>
                <T style={{ fontWeight: '800', color: up ? C.success : C.text }}>
                  {up ? '+' : '−'}
                  {money(Math.abs(t.amount), cur)}
                </T>
              </Pressy>
            );
          })}
        </Glass>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  signOut: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 36 },
  cardShadow: { borderRadius: R.lg, shadowColor: C.green, shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12 },
  balanceCard: { borderRadius: R.lg, padding: S.xl, gap: 4, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  sheen: { position: 'absolute', top: 0, right: 0, left: 0, bottom: 0 },
  balance: { color: C.white, fontSize: 40, fontWeight: '900', letterSpacing: -1, marginTop: S.md },
  amounts: { flexDirection: 'row', gap: S.sm },
  amount: { paddingVertical: 12, borderRadius: R.md, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: C.glassBorder },
  amountOn: { backgroundColor: C.gold, borderColor: C.gold },
  amountText: { color: C.text, fontWeight: '800', fontSize: 14 },
  tx: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: S.md },
  txBorder: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  txIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
