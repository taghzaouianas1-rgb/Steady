import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useColors } from '../context/AppContext';
import { radius, spacing } from '../theme';
import { Txt } from './ui';

export function HabitIcon({ habit }) {
  return (
    <View style={[styles.icon, { backgroundColor: habit.color }]}>
      <Ionicons name={habit.icon} size={20} color="#fff" />
    </View>
  );
}

function describe(h) {
  if (h.status === 'setback') return 'Setback logged. Tomorrow is a fresh start.';
  if (h.period === 'weekly') return h.week ? `${h.week.current} of ${h.week.target} ${h.unit || 'times'} this week` : 'Weekly goal';
  if (h.type === 'numeric' || h.type === 'timed') return `${h.value} of ${h.target} ${h.type === 'timed' ? 'min' : h.unit}`;
  return h.status === 'done' ? 'Done' : 'Not logged yet';
}

// Status is shown with a symbol AND text, never color alone.
export function HabitRow({ habit, onPress, onToggle }) {
  const colors = useColors();
  const quick = habit.type === 'binary' || habit.type === 'avoidance';
  const done = habit.status === 'done';
  const symbol = done ? 'checkmark' : habit.status === 'setback' ? 'refresh' : habit.status === 'partial' ? 'ellipsis-horizontal' : quick ? null : 'add';
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityHint="Opens details" onPress={onPress} style={styles.main}>
        <HabitIcon habit={habit} />
        <View style={{ flex: 1 }}>
          <Txt variant="headline">{habit.name}</Txt>
          <Txt variant="footnote" color="secondary">{describe(habit)}{habit.pending ? ' · waiting to sync' : ''}</Txt>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole={quick ? 'checkbox' : 'button'}
        accessibilityState={quick ? { checked: done } : undefined}
        accessibilityLabel={quick ? `Mark ${habit.name} done` : `Log ${habit.name}`}
        onPress={quick ? onToggle : onPress}
        hitSlop={8}
        style={[styles.check, { borderColor: done ? colors.accent : colors.separator, backgroundColor: done ? colors.accent : 'transparent' }]}
      >
        {symbol && <Ionicons name={symbol} size={20} color={done ? colors.onAccent : colors.secondary} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.l, paddingVertical: spacing.m, gap: spacing.m },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.m, minHeight: 44 },
  icon: { width: 36, height: 36, borderRadius: radius.s, alignItems: 'center', justifyContent: 'center' },
  check: { width: 36, height: 36, borderRadius: radius.pill, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
