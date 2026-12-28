import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from '../context/AppContext';
import { Loading } from '../components/ui';

function Navigator() {
  const { ready, profile, colors, scheme } = useApp();
  if (!ready) return <Loading />;
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, background: colors.background, card: colors.card, text: colors.text, primary: colors.accent, border: colors.separator } };
  const onboarded = Boolean(profile?.onboarded_at);
  return (
    <ThemeProvider value={theme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!profile}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
        <Stack.Protected guard={Boolean(profile) && !onboarded}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="habit/[id]" options={{ presentation: 'modal', headerShown: true, title: 'Log' }} />
          <Stack.Screen name="habit-form" options={{ presentation: 'modal', headerShown: true, title: 'Habit' }} />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}

export default function Layout() {
  return (
    <AppProvider>
      <Navigator />
    </AppProvider>
  );
}
