import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { useSession } from '../src/context/SessionContext';
import { colors } from '../src/theme';

export default function InitialRoute() {
  const { authReady, isAuthenticated } = useSession();

  useEffect(() => {
    if (authReady) router.replace(isAuthenticated ? '/(tabs)' : '/signup');
  }, [authReady, isAuthenticated]);

  return <View style={styles.loading}><Sparkles size={25} color={colors.forest} /></View>;
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas },
});
