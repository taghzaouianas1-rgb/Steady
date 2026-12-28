import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { HabitIcon } from '../../components/HabitRow';
import { Button, Group, Loading, Notice, Screen, Txt } from '../../components/ui';
import { useColors } from '../../context/AppContext';
import { useResource } from '../../lib/useResource';
import { spacing } from '../../theme';

function goal(h) {
  const s = h.schedules.at(-1);
  const unit = h.type === 'timed' ? 'min' : h.unit || 'times';
  if (h.type === 'avoidance') return 'Avoid, every day';
  if (s.period === 'weekly') return `${s.target} ${unit} per week`;
  return h.type === 'binary' ? 'Daily' : `${s.target} ${unit} a day`;
}

export default function Habits() {
  const colors = useColors();
  const { data, loading, error, reload } = useResource('/habits');
  return (
    <Screen title="Habits" onRefresh={reload}>
      {!data && (loading ? <Loading /> : <Notice color="danger">{error}</Notice>)}
      {data?.length === 0 && <Notice>No habits yet. Add one small thing.</Notice>}
      {data?.length > 0 && (
        <Group title="Your habits">
          {data.map((h) => (
            <Pressable key={h.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/habit-form', params: { id: h.id } })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.m, padding: spacing.m, paddingHorizontal: spacing.l }}>
              <HabitIcon habit={h} />
              <View style={{ flex: 1 }}>
                <Txt variant="headline">{h.name}</Txt>
                <Txt variant="footnote" color="secondary">{goal(h)}</Txt>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
            </Pressable>
          ))}
        </Group>
      )}
      <Button label="Add habit" onPress={() => router.push('/habit-form')} />
    </Screen>
  );
}
