// Log one habit for one day: amount, focus timer, note, or setback.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Button, Card, Field, Group, Loading, Notice, Screen, Txt } from '../../components/ui';
import { prettyDate } from '../../lib/dates';
import { emptyDay, withPending } from '../../lib/day';
import { flush, pendingChanges, queueEntry } from '../../lib/outbox';
import { readJSON, writeJSON } from '../../lib/storage';
import { spacing } from '../../theme';

export default function LogHabit() {
  const { id, date } = useLocalSearchParams();
  const [habit, setHabit] = useState(undefined);
  const [value, setValue] = useState('0');
  const [note, setNote] = useState('');
  const [startedAt, setStartedAt] = useState(null);
  const [now, setNow] = useState(Date.now());
  const timerKey = `timer:${id}:${date}`;

  useEffect(() => {
    (async () => {
      const day = (await readJSON(`cache:/today?date=${date}`)) ?? emptyDay(await readJSON('cache:/habits', []), date);
      const found = withPending(day, await pendingChanges()).habits.find((h) => String(h.id) === id) ?? null;
      setHabit(found);
      if (found) { setValue(String(found.value)); setNote(found.note); }
      setStartedAt(await readJSON(timerKey));
    })();
  }, [id, date, timerKey]);

  // The timer stores its start time, so it keeps counting if you leave the app.
  useEffect(() => {
    if (!startedAt) return undefined;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [startedAt]);

  if (habit === undefined) return <Loading />;
  if (!habit) return <Screen edges={['bottom']}><Notice>This habit isn’t scheduled for that day.</Notice></Screen>;

  const measured = habit.type === 'numeric' || habit.type === 'timed';
  const amount = Math.max(0, Number(value.replace(',', '.')) || 0);
  const step = habit.target >= 1000 ? 500 : habit.target >= 60 ? 5 : 1;
  const seconds = startedAt ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;

  async function save(outcome, newValue = amount) {
    await queueEntry({ habitId: habit.id, date, value: newValue, outcome, note: note.trim(), updatedAt: new Date().toISOString() });
    flush();
    router.back();
  }

  async function toggleTimer() {
    if (!startedAt) {
      const start = Date.now();
      setNow(start);
      setStartedAt(start);
      return writeJSON(timerKey, start);
    }
    setValue(String(amount + Math.round(seconds / 60)));
    setStartedAt(null);
    await writeJSON(timerKey, null);
  }

  return (
    <Screen edges={['bottom']} title={habit.name} subtitle={prettyDate(date)}>
      {habit.type === 'timed' && (
        <Card style={{ alignItems: 'center' }}>
          <Txt variant="largeTitle" style={{ fontVariant: ['tabular-nums'] }}>
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
          </Txt>
          <View style={{ alignSelf: 'stretch' }}>
            <Button label={startedAt ? 'Stop and add minutes' : 'Start focus timer'} onPress={toggleTimer} />
          </View>
        </Card>
      )}
      {measured && (
        <>
          <Group footer={`Goal: ${habit.target} ${habit.unit}`}>
            <Field key="value" label={`Amount (${habit.unit || 'times'})`} value={value} onChangeText={setValue} keyboardType="decimal-pad" />
          </Group>
          <View style={{ flexDirection: 'row', gap: spacing.m }}>
            <View style={{ flex: 1 }}><Button kind="plain" label={`− ${step}`} onPress={() => setValue(String(Math.max(0, amount - step)))} /></View>
            <View style={{ flex: 1 }}><Button kind="plain" label={`+ ${step}`} onPress={() => setValue(String(amount + step))} /></View>
          </View>
        </>
      )}
      <Group>
        <Field key="note" label="Note (private)" value={note} onChangeText={setNote} multiline maxLength={500} />
      </Group>

      {measured && <Button label="Save" onPress={() => save('none')} disabled={Boolean(startedAt)} />}
      {habit.type === 'binary' && <Button label="Mark done" onPress={() => save('done')} />}
      {habit.type === 'avoidance' && (
        <>
          <Button label="I stayed on track" onPress={() => save('done')} />
          <Button kind="plain" label="I had a setback" onPress={() => save('setback')} />
          <Notice>A setback is information, not failure.</Notice>
        </>
      )}
      <Button kind="plain" label="Clear this day’s entry" onPress={() => { setNote(''); save('none', 0); }} />
    </Screen>
  );
}
