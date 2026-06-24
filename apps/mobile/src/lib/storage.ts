import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Small key/value secret store. Uses the OS keychain/keystore on native via
 * expo-secure-store; falls back to localStorage on web (dev/Electron renderer).
 */
export const secureStorage = {
  async get(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return globalThis.localStorage?.getItem(key) ?? null;
    }
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
  async remove(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};

export const StorageKeys = {
  ACCESS_TOKEN: 'allclip.accessToken',
  REFRESH_TOKEN: 'allclip.refreshToken',
  MASTER_KEY: 'allclip.masterKey', // base64
  API_BASE_URL: 'allclip.apiBaseUrl',
} as const;
