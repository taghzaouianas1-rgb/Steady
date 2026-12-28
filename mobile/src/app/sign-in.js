import { useState } from 'react';
import { View } from 'react-native';
import { Button, Field, Group, Notice, Screen, Segmented, Txt } from '../components/ui';
import { useApp } from '../context/AppContext';
import { deviceTimezone } from '../lib/dates';
import { spacing } from '../theme';

export default function SignIn() {
  const { signIn } = useApp();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ displayName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  async function submit() {
    setBusy(true);
    setError('');
    try {
      await signIn(`/auth/${mode}`, { ...form, timezone: deviceTimezone() });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ paddingTop: spacing.xxl * 2, gap: spacing.s }}>
        <Txt variant="largeTitle">Steady</Txt>
        <Txt color="secondary">Small promises to yourself, kept for 30 days.</Txt>
      </View>
      <Segmented options={[['login', 'Sign in'], ['register', 'Create account']]} value={mode} onChange={setMode} />
      <Group>
        {mode === 'register' && <Field key="name" label="Name" value={form.displayName} onChangeText={set('displayName')} textContentType="name" />}
        <Field key="email" label="Email" value={form.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <Field key="password" label="Password (8 characters or more)" value={form.password} onChangeText={set('password')} secureTextEntry onSubmitEditing={submit} />
      </Group>
      {error ? <Notice color="danger">{error}</Notice> : null}
      <Button label={mode === 'login' ? 'Sign in' : 'Create account'} onPress={submit} busy={busy} />
    </Screen>
  );
}
