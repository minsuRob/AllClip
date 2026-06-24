import { ActivityIndicator, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ResponsiveScreen } from '@/components/responsive-screen';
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
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
      <ResponsiveScreen maxWidth={520}>
        {status === 'signedIn' ? <HomeScreen /> : <AuthScreen />}
      </ResponsiveScreen>
    </SafeAreaView>
  );
}
