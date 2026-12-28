import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { HabitRow } from '../../components/HabitRow';
import { Ring } from '../../components/Ring';
import { Button, Card, Group, Loading, Notice, Screen, Txt } from '../../components/ui';
import { useApp, useColors } from '../../context/AppContext';
import { addDays, prettyDate, today } from '../../lib/dates';
import { emptyDay, withPending } from '../../lib/day';
import { flush, pendingChanges, queueEntry } from '../../lib/outbox';
import { readJSON } from '../../lib/storage';
import { useResource } from '../../lib/useResource';
import { spacing } from '../../theme';

const greeting = () => (new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening');

function message(done, total) {
  if (!total) return 'A rest day. Enjoy it.';
  if (done === total) return 'All done. Nicely kept.';
  return done ? 'You’re on your way. One at a time.' : 'Start with the easiest one.';
}

export default function Today() {
  const { profile } = useApp();
  const colors = useColors();
  const [offset, setOffset] = useState(0);
  const date = addDays(today(), offset);
  const resource = useResource(`/today?date=${date}`);
  useResource('/habits'); // kept on the phone so a new day works offline
  const [pending, setPending] = useState([]);
  const [fallback, setFallback] = useState(null);

  const refreshPending = useCallback(async () => setPending(await pendingChanges()), []);
  useEffect(() => { refreshPending(); }, [refreshPending, resource.data]);
  useEffect(() => {
    if (!resource.data && !resource.loading) readJSON('cache:/habits').then((h) => setFallback(h && emptyDay(h, date)));
  }, [resource.data, resource.loading, date]);

  const source = resource.data ?? (fallback?.date === date ? fallback : null);
  const day = source && withPending(source, pending);
  const done = day?.habits.filter((h) => h.status === 'done').length ?? 0;
  const total = day?.habits.length ?? 0;
  const challenge = day?.challenge;

  async function toggle(habit) {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    const outcome = habit.status === 'done' ? 'none' : 'done';
    await queueEntry({ habitId: habit.id, date, value: habit.value, outcome, note: habit.note, updatedAt: new Date().toISOString() });
    await refreshPending();
    await flush();
    resource.reload();
  }

  const arrow = (name, label, next, disabled) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={() => setOffset(next)}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : 1 }}>
      <Ionicons name={name} size={24} color={colors.accent} />
    </Pressable>
  );

  return (
    <Screen
      title={offset === 0 ? `${greeting()}, ${profile.display_name}` : offset === -1 ? 'Yesterday' : 'Earlier'}
      subtitle={prettyDate(date)}
      onRefresh={resource.reload}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: -spacing.m }}>
        {arrow('chevron-back', 'Previous day', offset - 1, offset <= -14)}
        <Txt variant="footnote" color="secondary">{offset ? 'Fix or add past entries' : 'Today'}</Txt>
        {arrow('chevron-forward', 'Next day', offset + 1, offset === 0)}
      </View>

      {process.env.EXPO_PUBLIC_DEMO === '1' && <Notice>Demo with sample data. Saved only in this browser.</Notice>}

      {!day && (resource.loading ? <Loading /> : <Notice color="danger">{resource.error}</Notice>)}
      {day && (
        <>
          {resource.offline && <Notice>Offline. Your changes are saved on this phone and will sync.</Notice>}
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xl }}>
            <Ring done={done} total={total} />
            <View style={{ flex: 1, gap: spacing.s }}>
              {challenge?.status === 'active' && <Txt variant="headline">Day {challenge.day} of 30</Txt>}
              {challenge?.status === 'active' && (
                <View accessibilityLabel={`${challenge.day} of 30 days`} style={{ flexDirection: 'row', gap: 2 }}>
                  {Array.from({ length: 30 }, (_, i) => (
                    <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i < challenge.day ? colors.blue : colors.fill }} />
                  ))}
                </View>
              )}
              {day.streak && <Txt variant="subhead" color="secondary">🔥 {day.streak.current}-day streak</Txt>}
              <Txt variant="subhead">{message(done, total)}</Txt>
            </View>
          </Card>

          {challenge?.status === 'draft' && <Button label="Review and start my challenge" onPress={() => router.push('/challenge')} />}
          {challenge?.status === 'completed' && <Button label="See your 30-day summary" onPress={() => router.push('/challenge')} />}

          {total > 0 && (
            <Group title="Habits">
              {day.habits.map((h) => (
                <HabitRow key={h.id} habit={h} onToggle={() => toggle(h)}
                  onPress={() => router.push({ pathname: '/habit/[id]', params: { id: h.id, date } })} />
              ))}
            </Group>
          )}
        </>
      )}
    </Screen>
  );
}
