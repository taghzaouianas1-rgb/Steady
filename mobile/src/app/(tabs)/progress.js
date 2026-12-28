import { View } from 'react-native';
import { Card, Group, Loading, Notice, Screen, Txt } from '../../components/ui';
import { useColors } from '../../context/AppContext';
import { useResource } from '../../lib/useResource';
import { radius, spacing } from '../../theme';

function Stat({ value, label }) {
  return (
    <Card style={{ flex: 1, gap: 0, alignItems: 'center' }}>
      <Txt variant="title">{value}</Txt>
      <Txt variant="footnote" color="secondary" style={{ textAlign: 'center' }}>{label}</Txt>
    </Card>
  );
}

// ✓ all done · number = some done · "?" nothing reported · "0" reported, none met
function Cell({ day }) {
  const colors = useColors();
  const full = day.scheduled > 0 && day.done === day.scheduled;
  const mark = !day.scheduled ? '·' : full ? '✓' : day.done ? String(day.done) : day.reported ? '0' : '?';
  const label = `${day.date}: ${!day.scheduled ? 'rest day' : day.reported ? `${day.done} of ${day.scheduled} done` : 'nothing reported'}`;
  return (
    <View style={{ width: '14.28%', padding: 3 }}>
      <View accessible accessibilityLabel={label}
        style={{ aspectRatio: 1, borderRadius: radius.s, alignItems: 'center', justifyContent: 'center', backgroundColor: full ? colors.accent : colors.fill, borderWidth: day.done && !full ? 2 : 0, borderColor: colors.accent }}>
        <Txt variant="subhead" style={{ color: full ? colors.onAccent : colors.secondary }}>{mark}</Txt>
      </View>
    </View>
  );
}

export default function Progress() {
  const colors = useColors();
  const { data, loading, error, offline, reload } = useResource('/progress');
  return (
    <Screen title="Progress" onRefresh={reload}>
      {!data && (loading ? <Loading /> : <Notice color="danger">{error}</Notice>)}
      {offline && data && <Notice>Offline. Showing the last saved numbers.</Notice>}
      {data && (
        <>
          <View style={{ flexDirection: 'row', gap: spacing.m }}>
            <Stat value={data.completionRate === null ? '–' : `${data.completionRate}%`} label="Completion" />
            <Stat value={data.streak.current} label="Current streak" />
            <Stat value={data.streak.longest} label="Longest streak" />
          </View>
          <Card>
            <Txt variant="headline">{data.challenge?.start_date ? 'This challenge' : 'Recent days'}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {data.days.map((d) => <Cell key={d.date} day={d} />)}
            </View>
            <Txt variant="footnote" color="secondary">✓ all done · number: some done · 0: none met · ?: nothing reported</Txt>
          </Card>
          <Group title="By habit" footer="Only scheduled days with a daily goal are counted.">
            {data.habits.map((h) => (
              <View key={h.id} style={{ padding: spacing.l, gap: spacing.s }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.m }}>
                  <Txt style={{ flex: 1 }}>{h.name}</Txt>
                  <Txt color="secondary">{h.scheduled ? `${h.done}/${h.scheduled} days` : 'Weekly goal'}</Txt>
                </View>
                <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.fill }}>
                  <View style={{ height: 8, borderRadius: 4, backgroundColor: h.color, width: `${h.scheduled ? (h.done / h.scheduled) * 100 : 0}%` }} />
                </View>
              </View>
            ))}
          </Group>
        </>
      )}
    </Screen>
  );
}
