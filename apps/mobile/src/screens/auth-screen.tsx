import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSession } from '@/lib/session';

export function AuthScreen() {
  const { login, signup, verifyEmail, error } = useSession();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [token, setToken] = useState('');
  const [recoveryCode, setRecoveryCode] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>();

  const submit = async () => {
    setBusy(true);
    setNotice(undefined);
    try {
      if (mode === 'signup') {
        const { recoveryCode: rc } = await signup(email, password, displayName || undefined);
        setRecoveryCode(rc);
        setNotice('가입 완료! 이메일의 인증 링크 토큰을 아래에 붙여넣어 인증하세요.');
      } else {
        await login(email, password);
      }
    } catch {
      /* error surfaced via session.error */
    } finally {
      setBusy(false);
    }
  };

  const doVerify = async () => {
    setBusy(true);
    try {
      await verifyEmail(token.trim());
      setNotice('이메일 인증 완료! 이제 로그인하세요.');
      setMode('login');
      setRecoveryCode(undefined);
    } catch {
      setNotice('토큰이 유효하지 않습니다.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>AllClip</Text>
      <Text style={styles.subtitle}>
        {mode === 'login' ? '로그인' : '회원가입'} · E2E 암호화 클립보드
      </Text>

      {process.env.EXPO_PUBLIC_DEMO === '1' && (
        <View style={styles.demo}>
          <Text style={styles.demoText}>
            🧪 데모 모드 — 백엔드가 연결되지 않은 UI 미리보기입니다. 가입/로그인은 동작하지 않습니다.
          </Text>
        </View>
      )}

      <TextInput
        style={styles.input}
        placeholder="이메일"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="비밀번호 (최소 10자)"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      {mode === 'signup' && (
        <TextInput
          style={styles.input}
          placeholder="표시 이름 (선택)"
          value={displayName}
          onChangeText={setDisplayName}
        />
      )}

      <Pressable style={styles.primary} onPress={submit} disabled={busy}>
        {busy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.primaryText}>{mode === 'login' ? '로그인' : '회원가입'}</Text>
        )}
      </Pressable>

      <Pressable onPress={() => setMode(mode === 'login' ? 'signup' : 'login')}>
        <Text style={styles.switch}>
          {mode === 'login' ? '계정이 없으신가요? 회원가입' : '이미 계정이 있으신가요? 로그인'}
        </Text>
      </Pressable>

      {error && <Text style={styles.error}>{error}</Text>}
      {notice && <Text style={styles.notice}>{notice}</Text>}

      {recoveryCode && (
        <View style={styles.recovery}>
          <Text style={styles.recoveryLabel}>복구 코드 (안전하게 보관하세요)</Text>
          <Text style={styles.recoveryCode}>{recoveryCode}</Text>
        </View>
      )}

      {mode === 'signup' && recoveryCode && (
        <View style={styles.verifyBox}>
          <TextInput
            style={styles.input}
            placeholder="이메일 인증 토큰"
            autoCapitalize="none"
            value={token}
            onChangeText={setToken}
          />
          <Pressable style={styles.secondary} onPress={doVerify} disabled={busy}>
            <Text style={styles.secondaryText}>이메일 인증</Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 36, paddingBottom: 40, gap: 12 },
  title: { fontSize: 36, fontWeight: '800', color: '#208AEF', textAlign: 'center' },
  subtitle: { fontSize: 15, color: '#666', textAlign: 'center', marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  primary: {
    backgroundColor: '#208AEF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  secondary: {
    backgroundColor: '#0a7',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  secondaryText: { color: '#fff', fontWeight: '700' },
  switch: { color: '#208AEF', textAlign: 'center', marginTop: 8 },
  error: { color: '#c00', textAlign: 'center', marginTop: 8 },
  notice: { color: '#070', textAlign: 'center', marginTop: 8 },
  recovery: {
    backgroundColor: '#fff8e1',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#ffe082',
  },
  recoveryLabel: { fontSize: 13, color: '#8a6d00', marginBottom: 6 },
  recoveryCode: { fontSize: 20, fontWeight: '800', letterSpacing: 2, color: '#5d4a00' },
  verifyBox: { gap: 10, marginTop: 12 },
  demo: {
    backgroundColor: '#eef4ff',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#cfe0ff',
  },
  demoText: { color: '#2a4a7a', fontSize: 13, lineHeight: 18, textAlign: 'center' },
});

