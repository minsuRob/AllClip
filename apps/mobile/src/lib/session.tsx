import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as Clipboard from 'expo-clipboard';
import type { Clip } from '@allclip/core';
import { AllClipClient, connectSync } from '@allclip/api-client';
import {
  contentHash,
  createKeyEnvelope,
  decodeBase64,
  decryptText,
  encodeBase64,
  encryptText,
  unlockWithPassword,
} from '@allclip/crypto';
import type { Socket } from 'socket.io-client';
import { defaultApiBaseUrl, defaultDeviceName, devicePlatform } from './config';
import { secureStorage, StorageKeys } from './storage';

export type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

export interface DecryptedClip {
  id: string;
  type: Clip['type'];
  preview: string;
  createdAt: string;
  originDeviceId: string;
}

interface SessionValue {
  status: SessionStatus;
  email?: string;
  error?: string;
  clips: DecryptedClip[];
  peerCount: number;
  signup: (
    email: string,
    password: string,
    displayName?: string,
  ) => Promise<{ recoveryCode: string }>;
  verifyEmail: (token: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  shareCurrentClipboard: () => Promise<void>;
  copyToClipboard: (clip: DecryptedClip) => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within <SessionProvider>');
  return ctx;
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [email, setEmail] = useState<string>();
  const [error, setError] = useState<string>();
  const [clips, setClips] = useState<DecryptedClip[]>([]);
  const [peerCount] = useState(0); // wired by the native LAN module (dev build)

  const baseUrl = useRef(defaultApiBaseUrl());
  const client = useRef(new AllClipClient(baseUrl.current));
  const masterKey = useRef<Uint8Array | null>(null);
  const socket = useRef<Socket | null>(null);

  const toPreview = useCallback(
    async (clip: Clip): Promise<DecryptedClip> => {
      let preview = `[${clip.type}]`;
      try {
        if (
          (clip.type === 'text' || clip.type === 'link') &&
          clip.envelope.ciphertext &&
          masterKey.current
        ) {
          preview = await decryptText(clip.envelope, masterKey.current);
        } else if (clip.metadata.filename) {
          preview = clip.metadata.filename;
        }
      } catch {
        preview = '[decryption failed]';
      }
      return {
        id: clip.id,
        type: clip.type,
        preview,
        createdAt: clip.createdAt,
        originDeviceId: clip.originDeviceId,
      };
    },
    [],
  );

  const loadClips = useCallback(async () => {
    const list = await client.current.listClips({
      since: new Date(0).toISOString(),
      limit: 100,
    });
    const decrypted = await Promise.all(list.map(toPreview));
    decrypted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    setClips(decrypted);
  }, [toPreview]);

  const openSocket = useCallback(() => {
    const tokens = client.current.tokens;
    if (!tokens) return;
    socket.current?.close();
    socket.current = connectSync(baseUrl.current, tokens.accessToken, {
      onClipNew: async (clip) => {
        const dc = await toPreview(clip);
        setClips((prev) => [dc, ...prev.filter((c) => c.id !== dc.id)]);
      },
      onClipDeleted: (clipId) =>
        setClips((prev) => prev.filter((c) => c.id !== clipId)),
      onDeviceRevoked: () => {
        void logout();
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toPreview]);

  const finishSignIn = useCallback(
    async (userEmail: string) => {
      setEmail(userEmail);
      setStatus('signedIn');
      await loadClips();
      openSocket();
    },
    [loadClips, openSocket],
  );

  const persistSession = useCallback(async () => {
    const tokens = client.current.tokens;
    if (!tokens || !masterKey.current) return;
    await secureStorage.set(StorageKeys.ACCESS_TOKEN, tokens.accessToken);
    await secureStorage.set(StorageKeys.REFRESH_TOKEN, tokens.refreshToken);
    await secureStorage.set(
      StorageKeys.MASTER_KEY,
      await encodeBase64(masterKey.current),
    );
  }, []);

  // ── Restore on launch ─────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const access = await secureStorage.get(StorageKeys.ACCESS_TOKEN);
        const refresh = await secureStorage.get(StorageKeys.REFRESH_TOKEN);
        const mkB64 = await secureStorage.get(StorageKeys.MASTER_KEY);
        if (!access || !refresh || !mkB64) {
          setStatus('signedOut');
          return;
        }
        client.current.setTokens({
          accessToken: access,
          refreshToken: refresh,
          accessTokenExpiresIn: 0,
        });
        masterKey.current = await decodeBase64(mkB64);
        const me = await client.current.me();
        await finishSignIn(me.email);
      } catch {
        setStatus('signedOut');
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signup = useCallback(
    async (e: string, password: string, displayName?: string) => {
      setError(undefined);
      const account = await createKeyEnvelope(password);
      await client.current.signup({
        email: e,
        password,
        displayName,
        keyEnvelope: account.envelope,
        device: { name: defaultDeviceName(), platform: devicePlatform() },
      });
      return { recoveryCode: account.recoveryCode };
    },
    [],
  );

  const verifyEmail = useCallback(async (token: string) => {
    await client.current.verifyEmail(token);
  }, []);

  const login = useCallback(
    async (e: string, password: string) => {
      setError(undefined);
      try {
        await client.current.login({
          email: e,
          password,
          device: { name: defaultDeviceName(), platform: devicePlatform() },
        });
        const me = await client.current.me();
        masterKey.current = await unlockWithPassword(me.keyEnvelope as never, password);
        await persistSession();
        await finishSignIn(me.email);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'login failed');
        throw err;
      }
    },
    [finishSignIn, persistSession],
  );

  const logout = useCallback(async () => {
    socket.current?.close();
    socket.current = null;
    masterKey.current = null;
    await client.current.logout();
    await Promise.all([
      secureStorage.remove(StorageKeys.ACCESS_TOKEN),
      secureStorage.remove(StorageKeys.REFRESH_TOKEN),
      secureStorage.remove(StorageKeys.MASTER_KEY),
    ]);
    setClips([]);
    setEmail(undefined);
    setStatus('signedOut');
  }, []);

  const shareCurrentClipboard = useCallback(async () => {
    if (!masterKey.current) return;
    const text = await Clipboard.getStringAsync();
    if (!text) return;
    const bytes = new TextEncoder().encode(text);
    const envelope = await encryptText(text, masterKey.current);
    const isLink = /^https?:\/\//i.test(text);
    const created = await client.current.createClip({
      type: isLink ? 'link' : 'text',
      envelope,
      metadata: { size: bytes.length },
      contentHash: await contentHash(bytes),
    });
    const dc = await toPreview(created);
    setClips((prev) => [dc, ...prev.filter((c) => c.id !== dc.id)]);
  }, [toPreview]);

  const copyToClipboard = useCallback(async (clip: DecryptedClip) => {
    await Clipboard.setStringAsync(clip.preview);
  }, []);

  const value = useMemo<SessionValue>(
    () => ({
      status,
      email,
      error,
      clips,
      peerCount,
      signup,
      verifyEmail,
      login,
      logout,
      shareCurrentClipboard,
      copyToClipboard,
    }),
    [
      status,
      email,
      error,
      clips,
      peerCount,
      signup,
      verifyEmail,
      login,
      logout,
      shareCurrentClipboard,
      copyToClipboard,
    ],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
