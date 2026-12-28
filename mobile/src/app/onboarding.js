import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { HabitIcon } from '../components/HabitRow';
import { Button, Field, Group, Notice, Screen, Segmented, Txt } from '../components/ui';
import { useApp, useColors } from '../context/AppContext';
import { templates } from '../data/templates';
import { api } from '../lib/api';
import { spacing } from '../theme';

export default function Onboarding() {
  const { profile, refreshProfile } = useApp();
  const colors = useColors();
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState([]);
  const [times, setTimes] = useState({ wakeTime: '', bedTime: '' });
  const [mode, setMode] = useState('solo');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const toggle = (t) => setPicked((list) => (list.some((h) => h.name === t.name) ? list.filter((h) => h.name !== t.name) : [...list, t]));
  const setTarget = (name, target) => setPicked((list) => list.map((h) => (h.name === name ? { ...h, target } : h)));

  async function finish(startNow) {
    setBusy(true);
    setError('');
    try {
      const { challengeId } = await api('/challenges/onboarding', {
        method: 'POST',
        body: {
          habits: picked.map((h) => ({ ...h, target: Number(h.target ?? 1) })),
          wakeTime: times.wakeTime || undefined, bedTime: times.bedTime || undefined, challengeMode: mode,
        },
      });
      if (startNow) await api(`/challenges/${challengeId}/activate`, { method: 'POST' });
      await refreshProfile();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <Screen edges={['top', 'bottom']} subtitle={`Step ${step + 1} of 3`}
      title={[`Hi ${profile.display_name}. Pick your habits`, 'Your day', 'Your 30 days'][step]}>
      {step === 0 && (
        <>
          <Group footer="Start small: three to five is plenty. You can add your own later.">
            {templates.map((t) => {
              const on = picked.some((h) => h.name === t.name);
              return (
                <Pressable key={t.name} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => toggle(t)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.m, padding: spacing.m, paddingHorizontal: spacing.l }}>
                  <HabitIcon habit={t} />
                  <Txt style={{ flex: 1 }}>{t.name}</Txt>
                  <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={on ? colors.accent : colors.secondary} />
                </Pressable>
              );
            })}
          </Group>
          <Button label={`Continue (${picked.length} chosen)`} onPress={() => setStep(1)} disabled={!picked.length || picked.length > 12} />
        </>
      )}
      {step === 1 && (
        <>
          <Group title="Optional" footer="Use 24-hour time, for example 07:00.">
            <Field key="wake" label="Wake-up time" value={times.wakeTime} onChangeText={(v) => setTimes({ ...times, wakeTime: v })} placeholder="07:00" />
            <Field key="bed" label="Bedtime" value={times.bedTime} onChangeText={(v) => setTimes({ ...times, bedTime: v })} placeholder="23:00" />
          </Group>
          <Segmented options={[['solo', 'Just me'], ['shared', 'With a partner']]} value={mode} onChange={setMode} />
          {mode === 'shared' && <Notice>Partner invitations are not built yet. We save your choice for later.</Notice>}
          <Button label="Continue" onPress={() => setStep(2)} />
          <Button kind="plain" label="Back" onPress={() => setStep(0)} />
        </>
      )}
      {step === 2 && (
        <>
          <Group title="Check your goals" footer="Nothing starts until you approve it.">
            {picked.map((h) => (
              h.type === 'numeric' || h.type === 'timed' || h.period === 'weekly'
                ? <Field key={h.name} label={`${h.name} (${h.period === 'weekly' ? 'times per week' : `${h.unit} per day`})`}
                    value={String(h.target)} onChangeText={(v) => setTarget(h.name, v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" />
                : <View key={h.name} style={{ padding: spacing.l }}><Txt>{h.name}</Txt><Txt variant="footnote" color="secondary">Every day</Txt></View>
            ))}
          </Group>
          {error ? <Notice color="danger">{error}</Notice> : null}
          <Button label="Start my challenge today" onPress={() => finish(true)} busy={busy} />
          <Button kind="plain" label="Save it, start later" onPress={() => finish(false)} disabled={busy} />
          <Button kind="plain" label="Back" onPress={() => setStep(1)} disabled={busy} />
        </>
      )}
    </Screen>
  );
}
