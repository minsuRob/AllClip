import { ActivityIndicator, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthScreen } from '@/screens/auth-screen';
import { HomeScreen } from '@/screens/home-screen';
import { useSession } from '@/lib/session';

export default function Index() {
  const { status } = useSession();

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#208AEF" />
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['bottom']}>
      {status === 'signedIn' ? <HomeScreen /> : <AuthScreen />}
    </SafeAreaView>
  );
}
