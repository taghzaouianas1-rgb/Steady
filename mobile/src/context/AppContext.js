// Small global state: who is signed in and which theme they chose.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { api } from '../lib/api';
import { clearAll, getToken, readJSON, removeToken, setToken, writeJSON } from '../lib/storage';
import { deviceTimezone } from '../lib/dates';
import { palettes } from '../theme';
import { startDemo } from '../lib/demo/server';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);
export const useColors = () => useContext(AppContext).colors;

export function AppProvider({ children }) {
  const system = useColorScheme();
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState(null);
  const [themeChoice, setThemeChoice] = useState('system');

  const signOut = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    const theme = await readJSON('theme');
    await removeToken();
    await clearAll(); // don't leave one person's data for the next
    if (theme) await writeJSON('theme', theme);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    let next = await api('/me');
    // Travelling? Keep the daily schedule on local time.
    if (next.timezone !== deviceTimezone()) {
      next = await api('/me', { method: 'PATCH', body: { timezone: deviceTimezone() } });
    }
    await writeJSON('profile', next);
    setProfile(next);
  }, []);

  useEffect(() => {
    (async () => {
      if (process.env.EXPO_PUBLIC_DEMO === '1') await startDemo();
      setThemeChoice(await readJSON('theme', 'system'));
      if (await getToken()) {
        setProfile(await readJSON('profile')); // lets the app open offline
        try {
          await refreshProfile();
        } catch (error) {
          if (error.status === 401) await signOut();
        }
      }
      setReady(true);
    })();
  }, [refreshProfile, signOut]);

  const signIn = useCallback(async (path, body) => {
    const { token } = await api(path, { method: 'POST', body });
    await setToken(token);
    await refreshProfile();
  }, [refreshProfile]);

  const chooseTheme = useCallback((choice) => {
    setThemeChoice(choice);
    writeJSON('theme', choice);
  }, []);

  const scheme = themeChoice === 'system' ? (system === 'dark' ? 'dark' : 'light') : themeChoice;
  const value = useMemo(() => ({
    ready, profile, signIn, signOut, refreshProfile, themeChoice, chooseTheme, scheme, colors: palettes[scheme],
  }), [ready, profile, signIn, signOut, refreshProfile, themeChoice, chooseTheme, scheme]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
