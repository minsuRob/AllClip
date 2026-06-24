import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSession, type DecryptedClip } from '@/lib/session';

const TYPE_ICON: Record<DecryptedClip['type'], string> = {
  text: '📝',
  link: '🔗',
  image: '🖼️',
  file: '📎',
};

export function HomeScreen() {
  const { email, clips, peerCount, shareCurrentClipboard, copyToClipboard, logout } =
    useSession();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string>();

  const share = async () => {
    setBusy(true);
    try {
      await shareCurrentClipboard();
    } finally {
      setBusy(false);
    }
  };

  const copy = async (clip: DecryptedClip) => {
    await copyToClipboard(clip);
    setCopied(clip.id);
    setTimeout(() => setCopied(undefined), 1500);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>AllClip</Text>
          <Text style={styles.email}>{email}</Text>
        </View>
        <View style={styles.headerRight}>
          <Text style={styles.peers}>LAN {peerCount}</Text>
          <Pressable onPress={() => logout()}>
            <Text style={styles.logout}>로그아웃</Text>
          </Pressable>
        </View>
      </View>

      <Pressable style={styles.shareBtn} onPress={share} disabled={busy}>
        {busy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.shareText}>＋ 현재 클립보드 공유</Text>
        )}
      </Pressable>

      <FlatList
        data={clips}
        keyExtractor={(c) => c.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.empty}>아직 공유된 클립이 없습니다.{'\n'}위 버튼으로 첫 클립을 공유하세요.</Text>
        }
        renderItem={({ item }) => (
          <Pressable style={styles.clip} onPress={() => copy(item)}>
            <Text style={styles.clipIcon}>{TYPE_ICON[item.type]}</Text>
            <View style={styles.clipBody}>
              <Text style={styles.clipText} numberOfLines={2}>
                {item.preview}
              </Text>
              <Text style={styles.clipMeta}>
                {new Date(item.createdAt).toLocaleString()}
              </Text>
            </View>
            <Text style={styles.copyHint}>{copied === item.id ? '복사됨!' : '복사'}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 20 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  brand: { fontSize: 24, fontWeight: '800', color: '#208AEF' },
  email: { fontSize: 13, color: '#888' },
  headerRight: { alignItems: 'flex-end', gap: 4 },
  peers: { fontSize: 12, color: '#0a7', fontWeight: '700' },
  logout: { color: '#c00', fontSize: 13 },
  shareBtn: {
    backgroundColor: '#208AEF',
    marginHorizontal: 20,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
  },
  shareText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  list: { padding: 20, gap: 10 },
  empty: { textAlign: 'center', color: '#999', marginTop: 60, lineHeight: 22 },
  clip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fafafa',
    borderRadius: 12,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  clipIcon: { fontSize: 22 },
  clipBody: { flex: 1 },
  clipText: { fontSize: 15, color: '#222' },
  clipMeta: { fontSize: 11, color: '#aaa', marginTop: 4 },
  copyHint: { fontSize: 12, color: '#208AEF', fontWeight: '700' },
});
