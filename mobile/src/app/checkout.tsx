import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { Glass } from '@/components/Glass';
import { Pressy } from '@/components/Pressy';
import { BackHeader, ErrorNote, Field, Row, Screen, T } from '@/components/ui';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { useSession } from '@/lib/session';
import type { Cart } from '@/lib/types';
import { useApi } from '@/lib/useApi';
import { C, FLAGS, R, S } from '@/theme';

type Method = 'wallet' | 'cash';

export default function CheckoutScreen() {
  const { user, refresh, setCartCount } = useSession();
  const { data } = useApi<Cart>(user ? 'cart' : null);
  const [address, setAddress] = useState('');
  const [method, setMethod] = useState<Method>('wallet');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const q = data?.quote;
  const short = q ? Math.max(0, q.total - data.walletBalance) : 0;

  async function place() {
    setError(null);
    setBusy(true);
    try {
      const returnTo = Linking.createURL('payments');
      const r = await api<{ orderId: string; checkoutUrl?: string }>('checkout', { method: 'POST', body: { payment: method, address, returnTo } });
      if (r.checkoutUrl) {
        // Card payment on Stripe's page; it hands the customer back to the app when done.
        const result = await WebBrowser.openAuthSessionAsync(r.checkoutUrl, returnTo);
        const status = result.type === 'success' ? new URL(result.url).searchParams.get('status') : 'cancelled';
        if (status === 'cancelled') {
          setError('Payment was cancelled. Your cart is still here.');
          return;
        }
      }
      setCartCount(0);
      refresh();
      router.replace(`/order/${r.orderId}?placed=1`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen tabs={false}>
      <BackHeader title="Checkout" />
      {q && user && (
        <>
          <Animated.View entering={FadeInDown.duration(400)}>
            <Glass style={{ padding: S.lg, gap: S.md }}>
              <T v="small">Deliver to {FLAGS[user.country].emoji} {FLAGS[user.country].name}</T>
              <Field label="Delivery address" value={address} onChangeText={setAddress} placeholder="Street, city, postcode" multiline autoComplete="street-address" />
            </Glass>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(80).duration(400)} style={{ gap: S.sm }}>
            <T v="small">Pay with</T>
            <PayOption
              active={method === 'wallet'}
              onPress={() => setMethod('wallet')}
              icon="wallet"
              title="ShipHome wallet"
              text={`Balance ${money(data.walletBalance, q.currency)}${short > 0 ? ` · ${money(short, q.currency)} short` : ''}`}
              colors={[C.green, C.gold]}
            />
            <PayOption
              active={method === 'cash'}
              onPress={() => setMethod('cash')}
              icon="card"
              title="Card"
              text={data.cardPayments ? 'Secure checkout with Stripe' : 'Demo mode: no real charge'}
              colors={[C.saBlue, C.canadaRed]}
            />
            {method === 'wallet' && short > 0 && (
              <Pressy onPress={() => router.push('/wallet')}>
                <T style={{ color: C.gold, fontWeight: '700', textAlign: 'center', paddingVertical: 4 }}>Top up your wallet →</T>
              </Pressy>
            )}
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(160).duration(400)}>
            <Glass strong style={{ padding: S.lg, gap: S.md }}>
              <Row label={`${q.items.reduce((n, i) => n + i.qty, 0)} items, delivered`} value={money(q.subtotal, q.currency)} />
              {q.discountAmount > 0 && <Row label={`Volume discount (${q.discountPercent}%)`} value={`−${money(q.discountAmount, q.currency)}`} color={C.success} />}
              <Row label="You pay" value={money(q.total, q.currency)} strong />
              {error && <ErrorNote message={error} />}
              <Button
                title={method === 'wallet' ? 'Pay from wallet' : 'Pay by card'}
                variant="gold"
                loading={busy}
                disabled={!address.trim() || (method === 'wallet' && short > 0)}
                onPress={place}
                icon={<Ionicons name="lock-closed" size={16} color={C.ink} />}
              />
            </Glass>
          </Animated.View>
        </>
      )}
    </Screen>
  );
}

function PayOption({ active, onPress, icon, title, text, colors }: { active: boolean; onPress: () => void; icon: keyof typeof Ionicons.glyphMap; title: string; text: string; colors: string[] }) {
  return (
    <Pressy onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: active }}>
      <Glass glow={active ? colors : undefined} strong={active} style={[styles.option, active && { borderColor: C.gold }]}>
        <View style={styles.optIcon}>
          <Ionicons name={icon} size={20} color={active ? C.gold : C.textDim} />
        </View>
        <View style={{ flex: 1 }}>
          <T style={{ fontWeight: '700' }}>{title}</T>
          <T v="dim" style={{ fontSize: 13 }}>
            {text}
          </T>
        </View>
        <Ionicons name={active ? 'radio-button-on' : 'radio-button-off'} size={22} color={active ? C.gold : C.textFaint} />
      </Glass>
    </Pressy>
  );
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', gap: S.md, padding: S.lg },
  optIcon: { width: 42, height: 42, borderRadius: R.pill, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
});
