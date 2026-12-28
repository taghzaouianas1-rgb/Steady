import { useState } from 'react';
import { Share, View } from 'react-native';
import { Button, Field, Group, Notice, Screen, Segmented, Txt } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { api } from '../../lib/api';
import { pendingChanges } from '../../lib/outbox';
import { spacing } from '../../theme';

export default function Profile() {
  const { profile, refreshProfile, signOut, themeChoice, chooseTheme } = useApp();
  const [form, setForm] = useState({
    displayName: profile.display_name,
    wakeTime: profile.wake_time?.slice(0, 5) ?? '',
    bedTime: profile.bed_time?.slice(0, 5) ?? '',
  });
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('');
  const [confirmOut, setConfirmOut] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const attempt = async (work) => {
    setStatus('');
    try { await work(); } catch (e) { setStatus(e.message); }
  };

  const save = () => attempt(async () => {
    await api('/me', { method: 'PATCH', body: { displayName: form.displayName, wakeTime: form.wakeTime || null, bedTime: form.bedTime || null } });
    await refreshProfile();
    setStatus('Saved.');
  });

  async function leave() {
    if ((await pendingChanges()).length && !confirmOut) {
      setConfirmOut(true);
      return setStatus('Some changes are not synced yet. Signing out will lose them.');
    }
    await signOut();
  }

  return (
    <Screen title="Profile">
      <Group title="You" footer={`${profile.email} · ${profile.timezone}`}>
        <Field key="name" label="Name" value={form.displayName} onChangeText={set('displayName')} />
        <Field key="wake" label="Wake-up time" value={form.wakeTime} onChangeText={set('wakeTime')} placeholder="07:00" />
        <Field key="bed" label="Bedtime" value={form.bedTime} onChangeText={set('bedTime')} placeholder="23:00" />
      </Group>
      <Button label="Save changes" onPress={save} />
      <View style={{ gap: spacing.s }}>
        <Txt variant="footnote" color="secondary">APPEARANCE</Txt>
        <Segmented options={[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']]} value={themeChoice} onChange={chooseTheme} />
      </View>
      {status ? <Notice>{status}</Notice> : null}
      <Button kind="plain" label="Export my data" onPress={() => attempt(async () => Share.share({ message: JSON.stringify(await api('/me/export'), null, 2) }))} />
      <Button kind="plain" label={confirmOut ? 'Sign out anyway' : 'Sign out'} onPress={leave} />
      <Group title="Delete account" footer="This permanently removes your account and all your data.">
        <Field key="password" label="Your password" value={password} onChangeText={setPassword} secureTextEntry />
      </Group>
      <Button kind="danger" label="Delete my account" disabled={!password}
        onPress={() => attempt(async () => { await api('/me', { method: 'DELETE', body: { password } }); await signOut(); })} />
    </Screen>
  );
}
