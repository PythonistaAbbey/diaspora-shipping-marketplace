import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { C, R } from '@/theme';

/**
 * A frosted-glass surface: blurred backdrop, a faint fill, a bright top edge and an
 * optional coloured glow. Android blurs only behind a target view, so it gets a slightly
 * stronger fill instead, which reads the same on a dark background.
 */
export function Glass({
  children,
  style,
  intensity = 40,
  glow,
  radius = R.lg,
  strong,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
  glow?: readonly string[];
  radius?: number;
  strong?: boolean;
}) {
  const fill = strong ? C.glassStrong : C.glass;
  return (
    <View style={[styles.shell, { borderRadius: radius }, style]}>
      {Platform.OS === 'android' ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(20,26,34,0.72)' }]} />
      ) : (
        <BlurView intensity={intensity} tint="dark" style={StyleSheet.absoluteFill} />
      )}
      {glow && (
        <LinearGradient
          colors={glow.map((c) => c + '2b') as unknown as readonly [string, string, ...string[]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
      <LinearGradient
        colors={[C.glassHighlight, 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.35 }}
        style={[StyleSheet.absoluteFill, { opacity: 0.5 }]}
        pointerEvents="none"
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: C.glassBorder,
  },
});
