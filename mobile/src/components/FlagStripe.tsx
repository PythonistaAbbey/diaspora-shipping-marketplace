import { LinearGradient } from 'expo-linear-gradient';
import type { StyleProp, ViewStyle } from 'react-native';

import { DIASPORA_GRADIENT } from '@/theme';

/** A thin band of flag colours. Pass a country's colours, or leave it out for all of them. */
export function FlagStripe({ colors = DIASPORA_GRADIENT, height = 4, style }: { colors?: readonly string[]; height?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient
      colors={colors as unknown as readonly [string, string, ...string[]]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={[{ height, borderRadius: height }, style]}
    />
  );
}
