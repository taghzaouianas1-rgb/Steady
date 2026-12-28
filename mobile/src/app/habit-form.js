// Create a habit, or edit one when an id is passed.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Field, Group, Loading, Notice, Screen, Segmented, Txt } from '../components/ui';
import { useColors } from '../context/AppContext';
import { api } from '../lib/api';
import { readJSON } from '../lib/storage';
import { habitColors, habitIcons, spacing } from '../theme';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const blank = { name: '', category: 'custom', type: 'binary', unit: '', target: '1', period: 'daily', daysMask: 127, icon: 'star', color: habitColors[0] };

export default function HabitForm() {
  const { id } = useLocalSearchParams();
  const colors = useColors();
  const [form, setForm] = useState(id ? null : blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    if (!id) return;
    readJSON('cache:/habits', []).then((list) => {
      const h = list.find((x) => String(x.id) === id);
      if (!h) return router.back();
      const s = h.schedules.at(-1);
      setForm({ name: h.name, category: h.category, type: h.type, unit: h.unit, target: String(s.target), period: s.period, daysMask: s.days_mask, icon: h.icon, color: h.color });
    });
  }, [id]);

  if (!form) return <Loading />;
  const counted = form.type === 'numeric' || form.type === 'timed' || form.period === 'weekly';

  async function send(method, path, body) {
    setBusy(true);
    setError('');
    try {
      await api(path, { method, body });
      router.back();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  const save = () => send(id ? 'PATCH' : 'POST', id ? `/habits/${id}` : '/habits',
    { ...form, unit: form.type === 'timed' ? 'min' : form.unit, target: counted ? Number(form.target) : 1 });

  const swatch = (selected, label, onPress, background, child) => (
    <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress}
      style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: background, borderWidth: 3, borderColor: selected ? colors.text : 'transparent' }}>
      {child}
    </Pressable>
  );

  return (
    <Screen edges={['bottom']} title={id ? 'Edit habit' : 'New habit'}>
      <Group>
        <Field key="name" label="Name" value={form.name} onChangeText={(name) => set({ name })} maxLength={80} />
      </Group>
      {!id && <Segmented options={[['binary', 'Yes / no'], ['numeric', 'Amount'], ['timed', 'Timed'], ['avoidance', 'Avoid']]}
        value={form.type} onChange={(type) => set({ type, period: 'daily', target: '1' })} />}
      {form.type !== 'avoidance' && <Segmented options={[['daily', 'Daily goal'], ['weekly', 'Weekly goal']]} value={form.period} onChange={(period) => set({ period })} />}
      {counted && (
        <Group footer={id ? 'A new goal applies from today. Past days keep the old one.' : undefined}>
          <Field key="target" label={form.period === 'weekly' && form.type === 'binary' ? 'Times per week' : 'Target'} value={form.target} onChangeText={(target) => set({ target })} keyboardType="number-pad" />
          {form.type === 'numeric' && <Field key="unit" label="Unit" value={form.unit} onChangeText={(unit) => set({ unit })} placeholder="pages" maxLength={20} />}
        </Group>
      )}
      <View style={{ gap: spacing.s }}>
        <Txt variant="footnote" color="secondary">Scheduled days</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s }}>
          {DAYS.map((label, i) => {
            const on = Boolean(form.daysMask & (1 << i));
            return swatch(on, label, () => set({ daysMask: form.daysMask ^ (1 << i) }), on ? colors.fill : 'transparent',
              <Txt variant="footnote" color={on ? 'text' : 'secondary'}>{label}</Txt>);
          })}
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s }}>
        {habitColors.map((c, i) => swatch(c === form.color, `Color ${i + 1}`, () => set({ color: c }), c))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s }}>
        {habitIcons.map((name) => swatch(name === form.icon, name, () => set({ icon: name }), colors.fill,
          <Ionicons name={name} size={22} color={colors.text} />))}
      </View>
      {error ? <Notice color="danger">{error}</Notice> : null}
      <Button label="Save" onPress={save} busy={busy} disabled={!form.name.trim()} />
      {id && <Button kind="danger" label={confirmArchive ? 'Tap again to archive' : 'Archive habit'}
        onPress={() => (confirmArchive ? send('DELETE', `/habits/${id}`) : setConfirmArchive(true))} />}
    </Screen>
  );
}
