import { useEffect } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { C } from '@/theme';

/** Soft flag-coloured lights drifting behind every screen: the glass picks up their colour. */
const BLOBS = [
  { color: C.green, x: -0.25, y: -0.08, size: 1.0, dur: 14000 },
  { color: C.gold, x: 0.55, y: 0.05, size: 0.8, dur: 17000 },
  { color: C.red, x: 0.45, y: 0.55, size: 0.9, dur: 19000 },
  { color: C.saBlue, x: -0.3, y: 0.7, size: 1.0, dur: 16000 },
  { color: C.canadaRed, x: 0.7, y: 0.95, size: 0.6, dur: 21000 },
];

function Blob({ color, x, y, size, dur }: (typeof BLOBS)[number]) {
  const { width, height } = useWindowDimensions();
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: dur, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [t, dur]);
  const d = width * size;
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: (t.value - 0.5) * 60 }, { translateY: (0.5 - t.value) * 80 }, { scale: 0.9 + t.value * 0.2 }],
  }));
  // Concentric rings fake a radial glow on every platform; the web also gets a real blur.
  const rings = Platform.OS === 'web' ? [1] : [1, 0.8, 0.62, 0.46, 0.32];
  return (
    <Animated.View style={[{ position: 'absolute', left: x * width, top: y * height, width: d, height: d }, style]}>
      {rings.map((r, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: (d * (1 - r)) / 2,
            top: (d * (1 - r)) / 2,
            width: d * r,
            height: d * r,
            borderRadius: d,
            backgroundColor: color,
            opacity: Platform.OS === 'web' ? 0.55 : 0.09,
            ...(Platform.OS === 'web' ? ({ filter: `blur(${Math.round(d / 4)}px)` } as object) : null),
          }}
        />
      ))}
    </Animated.View>
  );
}

export function Aurora() {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: C.ink, overflow: 'hidden' }]} pointerEvents="none">
      {BLOBS.map((b, i) => (
        <Blob key={i} {...b} />
      ))}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(11,15,20,0.35)' }]} />
    </View>
  );
}
