import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SessionProvider } from '../src/context/SessionContext';
import { ThemeProvider, useAppTheme } from '../src/context/ThemeContext';
import { LanguageProvider } from '../src/context/LanguageContext';
import { colors, createThemedStyles } from '../src/theme';

export default function RootLayout() {
  const [splashVisible, setSplashVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setSplashVisible(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <LanguageProvider>
      <ThemeProvider>
        <SessionProvider>
          <RootNavigator splashVisible={splashVisible} />
        </SessionProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}

function RootNavigator({ splashVisible }) {
  const { mode, ready } = useAppTheme();
  if (!ready) return <View style={styles.root} />;

  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <View style={styles.root}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas }, animation: 'fade_from_bottom' }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="login" />
          <Stack.Screen name="signup" />
          <Stack.Screen name="forgot-password" />
          <Stack.Screen name="change-password" />
          <Stack.Screen name="requests" />
          <Stack.Screen name="chat" />
          <Stack.Screen name="requirement" />
          <Stack.Screen name="about" />
          <Stack.Screen name="help" />
          <Stack.Screen name="edit-profile" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        </Stack>
        {splashVisible ? (
          <View style={styles.splash}>
            <Image source={require('../assets/talentmanch-logo.png')} style={styles.splashImage} resizeMode="contain" />
          </View>
        ) : null}
      </View>
    </>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  root: { flex: 1 },
  splash: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 1, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  splashImage: { width: 250, height: 250 },
}));