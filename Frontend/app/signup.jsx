import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FormField, PrimaryButton, RoleSwitch } from '../src/components/forms';
import { apiRequest, mapApiUser, saveToken } from '../src/api';
import { useSession } from '../src/context/SessionContext';
import { useAppTheme } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { colors, createThemedStyles } from '../src/theme';

export default function SignupScreen() {
  useAppTheme();
  const { t } = useLanguage();
  const { setUser, setIsAuthenticated } = useSession();
  const [role, setRole] = useState('student');
  const [fields, setFields] = useState({ name: '', phone: '', email: '', qualification: '', password: '', confirm: '', resumeLink: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (key, value) => setFields((current) => ({ ...current, [key]: value }));

  async function submit() {
    if (!fields.name.trim() || !/^\+?[0-9\s-]{10,15}$/.test(fields.phone.trim()) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim()) || !fields.qualification.trim()) {
      setError(t('Complete every field with a valid mobile number and email address.'));
      return;
    }
    if (fields.password.length < 8 || fields.password !== fields.confirm) {
      setError(t(fields.password.length < 8 ? 'Use a password with at least 8 characters.' : 'Passwords do not match.'));
      return;
    }
    setError('');
    setBusy(true);
    try {
      const result = await apiRequest('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ name: fields.name.trim(), phone: fields.phone.trim(), email: fields.email.trim(), qualification: fields.qualification.trim(), password: fields.password, role, resumeUrl: fields.resumeLink.trim() }),
      });
      await saveToken(result.token);
      await setUser(mapApiUser(result.user));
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
          <Pressable style={styles.back} onPress={() => router.canGoBack() ? router.back() : router.replace('/login')}><ArrowLeft size={19} color={colors.ink} /></Pressable>
          <Text style={styles.eyebrow}>{t('YOUR NEXT CHAPTER')}</Text>
          <Text style={styles.title}>{t('Create your\nlearning profile.')}</Text>
          <Text style={styles.subtitle}>{t('One community. Two sides of a great lesson.')}</Text>
          <RoleSwitch value={role} onChange={setRole} />
          <View style={styles.twoFields}><View style={styles.full}><FormField label="Full name" value={fields.name} onChangeText={(value) => update('name', value)} placeholder="Your name" autoCapitalize="words" /></View></View>
          <FormField label="Mobile number" value={fields.phone} onChangeText={(value) => update('phone', value)} placeholder="+91 98765 43210" keyboardType="phone-pad" />
          <FormField label="Email address" value={fields.email} onChangeText={(value) => update('email', value)} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
          <FormField label="Qualification" value={fields.qualification} onChangeText={(value) => update('qualification', value)} placeholder="e.g. B.Tech, Computer Science" />
          <FormField label="Resume link (optional)" value={fields.resumeLink} onChangeText={(value) => update('resumeLink', value)} placeholder="https://your-resume-link.com" autoCapitalize="none" />
          <FormField label="Password" value={fields.password} onChangeText={(value) => update('password', value)} placeholder="At least 8 characters" secureTextEntry={!showPassword} right={<Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={9}>{showPassword ? <EyeOff size={17} color={colors.muted} /> : <Eye size={17} color={colors.muted} />}</Pressable>} />
          <FormField label="Confirm password" value={fields.confirm} onChangeText={(value) => update('confirm', value)} placeholder="Re-enter your password" secureTextEntry={!showPassword} error={error} />
          <PrimaryButton title={busy ? 'Creating account…' : 'Create account'} onPress={submit} disabled={busy} />
          <View style={styles.bottomLink}><Text style={styles.bottomText}>{t('Already have an account? ')}</Text><Pressable onPress={() => router.push('/login')}><Text style={styles.link}>{t('Sign in')}</Text></Pressable></View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.canvas }, fill: { flex: 1 }, content: { paddingHorizontal: 24, paddingBottom: 70 }, back: { width: 39, height: 39, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, borderRadius: 12, borderWidth: 1, borderColor: colors.line, marginTop: 8, marginBottom: 24 }, eyebrow: { color: colors.forest, fontSize: 9, fontWeight: '900', letterSpacing: 1.5 }, title: { fontFamily: 'Georgia', fontSize: 31, lineHeight: 36, fontWeight: '700', color: colors.ink, marginTop: 8 }, subtitle: { color: colors.muted, fontSize: 12, marginTop: 7, marginBottom: 22 }, bottomLink: { flexDirection: 'row', justifyContent: 'center', marginTop: 21 }, bottomText: { color: colors.muted, fontSize: 12 }, link: { color: colors.forest, fontWeight: '800', fontSize: 12 }, twoFields: { flexDirection: 'row' }, full: { flex: 1 } }));