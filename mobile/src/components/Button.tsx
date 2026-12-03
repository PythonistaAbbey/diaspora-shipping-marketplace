import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { C, GOLD_GRADIENT, PRIMARY_GRADIENT, R } from '@/theme';

import { Pressy } from './Pressy';

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  style,
  icon,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'gold' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  icon?: React.ReactNode;
}) {
  const off = disabled || loading;
  const textColor = variant === 'gold' ? C.ink : C.white;
  const inner = (
    <View style={styles.row}>
      {loading ? <ActivityIndicator color={textColor} /> : icon}
      <Text style={[styles.text, { color: textColor }]}>{title}</Text>
    </View>
  );
  return (
    <Pressy onPress={off ? undefined : onPress} haptic="medium" style={[{ opacity: off ? 0.5 : 1 }, style]} accessibilityRole="button" accessibilityLabel={title}>
      {variant === 'ghost' ? (
        <View style={[styles.base, styles.ghost]}>{inner}</View>
      ) : (
        <LinearGradient
          colors={variant === 'gold' ? GOLD_GRADIENT : PRIMARY_GRADIENT}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.base, variant === 'primary' ? styles.glowGreen : styles.glowGold]}>
          {inner}
        </LinearGradient>
      )}
    </Pressy>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: R.pill, paddingVertical: 15, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { fontSize: 16, fontWeight: '700', letterSpacing: 0.2 },
  ghost: { borderWidth: 1, borderColor: C.glassBorder, backgroundColor: C.glass },
  glowGreen: { shadowColor: C.greenBright, shadowOpacity: 0.55, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  glowGold: { shadowColor: C.goldDeep, shadowOpacity: 0.55, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
});
