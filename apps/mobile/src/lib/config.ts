import { Platform } from 'react-native';

/**
 * API base URL. Override with EXPO_PUBLIC_API_URL. Defaults to localhost for
 * web/iOS simulator and the Android emulator's host loopback (10.0.2.2).
 */
export function defaultApiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv;
  if (Platform.OS === 'android') return 'http://10.0.2.2:3000';
  return 'http://localhost:3000';
}

/** Device label shown in the account's device list. */
export function defaultDeviceName(): string {
  switch (Platform.OS) {
    case 'ios':
      return 'iPhone';
    case 'android':
      return 'Android';
    case 'web':
      return 'Web';
    default:
      return 'Device';
  }
}

export function devicePlatform(): 'ios' | 'android' | 'web' {
  return Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';
}
