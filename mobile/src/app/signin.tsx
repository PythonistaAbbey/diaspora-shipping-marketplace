import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp, LinearTransition } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { FlagStripe } from '@/components/FlagStripe';
import { Glass } from '@/components/Glass';
import { BackHeader, Chip, ErrorNote, Field, Screen, T } from '@/components/ui';
import { useSession } from '@/lib/session';
import type { Destination } from '@/lib/types';
import { C, DESTINATIONS, FLAGS, S } from '@/theme';

export default function SignInScreen() {
  const { signIn, signUp, guestCountry } = useSession();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [country, setCountry] = useState<Destination>(guestCountry);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      if (mode === 'signin') await signIn(email, password);
      else await signUp({ name, email, password, country });
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen tabs={false}>
        <BackHeader />
        <Animated.View entering={FadeInUp.duration(500)} style={{ gap: S.sm, alignItems: 'center', marginVertical: S.lg }}>
          <Text style={{ fontSize: 30, letterSpacing: 6 }}>🇳🇬🇬🇭🇿🇦🇰🇪</Text>
          <T v="hero" style={{ textAlign: 'center' }}>
            {mode === 'signin' ? 'Welcome back' : 'Join ShipHome'}
          </T>
          <T v="dim" style={{ textAlign: 'center' }}>
            Groceries from home, priced to your door.
          </T>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).duration(500)} layout={LinearTransition.springify()}>
          <Glass glow={[C.green, C.gold, C.red]} style={{ padding: S.xl, gap: S.lg }} intensity={50}>
            <FlagStripe height={4} />
            {mode === 'signup' && <Field label="Name" value={name} onChangeText={setName} placeholder="Your name" autoComplete="name" />}
            <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
            <Field label="Password" value={password} onChangeText={setPassword} placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'} secureTextEntry autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} onSubmitEditing={submit} />
            {mode === 'signup' && (
              <View style={{ gap: 6 }}>
                <T v="small">I live in</T>
                <View style={{ flexDirection: 'row', gap: S.sm, flexWrap: 'wrap' }}>
                  {DESTINATIONS.map((c) => (
                    <Chip key={c} label={`${FLAGS[c].emoji}  ${c === 'GB' ? 'UK' : FLAGS[c].name}`} active={country === c} onPress={() => setCountry(c)} colors={FLAGS[c].colors} />
                  ))}
                </View>
              </View>
            )}
            {error && <ErrorNote message={error} />}
            <Button title={mode === 'signin' ? 'Sign in' : 'Create account'} loading={busy} onPress={submit} />
          </Glass>
        </Animated.View>

        <Button
          variant="ghost"
          title={mode === 'signin' ? "New here? Create an account" : 'Have an account? Sign in'}
          onPress={() => {
            setMode(mode === 'signin' ? 'signup' : 'signin');
            setError(null);
          }}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

