// Shows saved data immediately, then refreshes it from the server.
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from './api';
import { flush } from './outbox';
import { readJSON, writeJSON } from './storage';
import { useApp } from '../context/AppContext';

export function useResource(path) {
  const { signOut } = useApp();
  const [state, setState] = useState({ path: null, data: null, loading: true, error: null, offline: false });

  const reload = useCallback(async () => {
    const cached = await readJSON(`cache:${path}`);
    setState({ path, data: cached, loading: true, error: null, offline: false });
    try {
      await flush();
      const data = await api(path);
      await writeJSON(`cache:${path}`, data);
      setState({ path, data, loading: false, error: null, offline: false });
    } catch (error) {
      if (error.status === 401) return signOut();
      setState({ path, data: cached, loading: false, error: error.message, offline: error.status === 0 });
    }
  }, [path, signOut]);

  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  // Never show another path's data (for example another day).
  return state.path === path ? { ...state, reload } : { data: null, loading: true, error: null, offline: false, reload };
}
