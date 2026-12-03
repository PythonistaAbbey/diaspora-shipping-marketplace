import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/lib/session';
import { C, PRIMARY_GRADIENT, R } from '@/theme';

import { FlagStripe } from './FlagStripe';
import { Glass } from './Glass';
import { Pressy } from './Pressy';
import { BumpText } from './ui';

const ICONS: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap, string]> = {
  index: ['storefront', 'storefront-outline', 'Shop'],
  cart: ['bag-handle', 'bag-handle-outline', 'Cart'],
  orders: ['airplane', 'airplane-outline', 'Track'],
  wallet: ['wallet', 'wallet-outline', 'Wallet'],
};

/** Floating glass tab bar with a flag-colour edge and a live cart badge. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { cartCount } = useSession();
  return (
    <View style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) }]} pointerEvents="box-none">
      <Glass radius={R.xl} intensity={60} strong style={styles.bar}>
        <FlagStripe height={2} style={styles.edge} />
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const [on, off, label] = ICONS[route.name] ?? ['ellipse', 'ellipse-outline', route.name];
          return (
            <Pressy
              key={route.key}
              containerStyle={styles.item}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={() => {
                const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !e.defaultPrevented) navigateToTab(route.key);
              }}>
              {focused ? (
                <LinearGradient colors={PRIMARY_GRADIENT} style={styles.pill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                  <Ionicons name={on} size={20} color={C.white} />
                  <Text style={styles.label}>{label}</Text>
                </LinearGradient>
              ) : (
                <View style={styles.pillOff}>
                  <Ionicons name={off} size={22} color={C.textDim} />
                </View>
              )}
              {route.name === 'cart' && cartCount > 0 && (
                <View style={styles.badge}>
                  <BumpText value={cartCount} style={styles.badgeText} />
                </View>
              )}
            </Pressy>
          );
        })}
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  bar: { flexDirection: 'row', padding: 7, gap: 4, width: '100%', maxWidth: 480, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 12 },
  edge: { position: 'absolute', top: 0, left: 24, right: 24, opacity: 0.9 },
  item: { flex: 1, alignItems: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, height: 48, borderRadius: R.pill },
  pillOff: { height: 48, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  label: { color: C.white, fontWeight: '800', fontSize: 14 },
  badge: { position: 'absolute', top: -2, right: 2, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: C.ink },
  badgeText: { color: C.ink, fontSize: 11, fontWeight: '900', minWidth: 0 },
});
