import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export async function readJSON(key, fallback = null) {
  const raw = await AsyncStorage.getItem(key);
  return raw ? JSON.parse(raw) : fallback;
}
export const writeJSON = (key, value) => AsyncStorage.setItem(key, JSON.stringify(value));
export const clearAll = () => AsyncStorage.clear();

// The login token goes in the iOS Keychain / Android Keystore. Web is for development only.
const web = Platform.OS === 'web';
export const getToken = () => (web ? AsyncStorage.getItem('token') : SecureStore.getItemAsync('token'));
export const setToken = (t) => (web ? AsyncStorage.setItem('token', t) : SecureStore.setItemAsync('token', t));
export const removeToken = () => (web ? AsyncStorage.removeItem('token') : SecureStore.deleteItemAsync('token'));
