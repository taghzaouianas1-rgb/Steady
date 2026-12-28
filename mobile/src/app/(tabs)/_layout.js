// The real iOS tab bar (translucent on iPhone), with Material icons on Android.
import { NativeTabs } from 'expo-router/native-tabs';
import { useColors } from '../../context/AppContext';

const tabs = [
  ['index', 'Today', 'sun.max.fill', 'today'],
  ['habits', 'Habits', 'checklist', 'checklist'],
  ['progress', 'Progress', 'chart.bar.fill', 'bar_chart'],
  ['challenge', 'Challenge', 'flag.fill', 'flag'],
  ['profile', 'Profile', 'person.crop.circle.fill', 'account_circle'],
];

export default function TabsLayout() {
  const colors = useColors();
  return (
    <NativeTabs tintColor={colors.accent}>
      {tabs.map(([name, label, sf, md]) => (
        <NativeTabs.Trigger key={name} name={name}>
          <NativeTabs.Trigger.Icon sf={sf} md={md} />
          <NativeTabs.Trigger.Label>{label}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
