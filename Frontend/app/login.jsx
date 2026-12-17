import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Sparkles } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FormField, PrimaryButton } from '../src/components/forms';
import { apiRequest, mapApiUser, saveToken } from '../src/api';
import { useSession } from '../src/context/SessionContext';
import { useAppTheme } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { colors, createThemedStyles } from '../src/theme';

export default function LoginScreen() {
  useAppTheme();
  const { t } = useLanguage();
  const { setUser, setIsAuthenticated } = useSession();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier.trim());
    const isPhone = /^\+?[0-9\s-]{10,15}$/.test(identifier.trim());
    if ((!isEmail && !isPhone) || password.length < 8) {
      setError(t('Enter a valid email or mobile number and a password of at least 8 characters.'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ identifier: identifier.trim(), password }) });
      await saveToken(result.token);
      const user = mapApiUser(result.user);
      await setUser(user);
      setIsAuthenticated(true);
      router.replace('/(tabs)');
    } catch (requestError) {
      setError(t(requestError.message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>
        <ScrollView style={styles.fill} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets>
          <Pressable style={styles.back} onPress={() => router.canGoBack() ? router.back() : router.replace('/signup')}><ArrowLeft size={19} color={colors.ink} /></Pressable>
          <View style={styles.brandMark}><Sparkles size={20} color={colors.lime} /></View>
          <Text style={styles.eyebrow}>{t('WELCOME BACK')}</Text>
          <Text style={styles.title}>{t('Let’s pick up\nwhere you left off.')}</Text>
          <Text style={styles.subtitle}>{t('A good lesson can change everything.')}</Text>
          <FormField label="Email or mobile number" value={identifier} onChangeText={setIdentifier} placeholder="you@example.com or 98765 43210" keyboardType="email-address" autoCapitalize="none" />
          <FormField label="Password" value={password} onChangeText={setPassword} placeholder="Enter your password" secureTextEntry={!showPassword} error={error} right={<Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={9}>{showPassword ? <EyeOff size={17} color={colors.muted} /> : <Eye size={17} color={colors.muted} />}</Pressable>} />
          <Pressable style={styles.forgot} onPress={() => router.push('/forgot-password')}><Text style={styles.forgotText}>{t('Forgot password?')}</Text></Pressable>
          <PrimaryButton title={busy ? 'Signing in…' : 'Sign in'} onPress={submit} disabled={busy} icon={LockKeyhole} />
          <View style={styles.bottomLink}><Text style={styles.bottomText}>{t('New to Talentmanch? ')}</Text><Pressable onPress={() => router.push('/signup')}><Text style={styles.link}>{t('Create account')}</Text></Pressable></View>
          <Text style={styles.legal}>{t('By continuing, you agree to our Terms of Service and Privacy Policy.')}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.canvas }, fill: { flex: 1 }, content: { paddingHorizontal: 24, paddingBottom: 70 }, back: { width: 39, height: 39, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, borderRadius: 12, borderWidth: 1, borderColor: colors.line, marginTop: 8, marginBottom: 25 }, brandMark: { width: 43, height: 43, borderRadius: 14, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center', marginBottom: 20 }, eyebrow: { color: colors.forest, fontSize: 9, fontWeight: '900', letterSpacing: 1.5 }, title: { fontFamily: 'Georgia', fontSize: 32, lineHeight: 37, fontWeight: '700', color: colors.ink, marginTop: 9 }, subtitle: { color: colors.muted, fontSize: 13, marginTop: 8, marginBottom: 27 }, forgot: { alignSelf: 'flex-end', marginTop: -3, marginBottom: 18 }, forgotText: { color: colors.forest, fontWeight: '800', fontSize: 12 }, bottomLink: { flexDirection: 'row', justifyContent: 'center', marginTop: 22 }, bottomText: { color: colors.muted, fontSize: 12 }, link: { color: colors.forest, fontWeight: '800', fontSize: 12 }, legal: { color: colors.muted, fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: 27, paddingHorizontal: 12 } }));