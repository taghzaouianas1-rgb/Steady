// Browser preview only. Phones use the native tab bar in _layout.js.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import { useColors } from '../../context/AppContext';

const tabs = [
  ['index', 'Today', 'sunny'],
  ['habits', 'Habits', 'checkbox'],
  ['progress', 'Progress', 'stats-chart'],
  ['challenge', 'Challenge', 'flag'],
  ['profile', 'Profile', 'person-circle'],
];

export default function TabsLayout() {
  const colors = useColors();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.accent, tabBarInactiveTintColor: colors.secondary, tabBarStyle: { height: 62, paddingBottom: 6 } }}>
      {tabs.map(([name, title, icon]) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color, size }) => <Ionicons name={icon} color={color} size={size} /> }} />
      ))}
    </Tabs>
  );
}
