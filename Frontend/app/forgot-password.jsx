import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Eye, EyeOff, KeyRound, MailCheck } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FormField, PrimaryButton } from '../src/components/forms';
import { apiRequest } from '../src/api';
import { useAppTheme } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { colors, createThemedStyles } from '../src/theme';

export default function ForgotPasswordScreen() {
  useAppTheme();
  const { t } = useLanguage();
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function sendCode() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError(t('Enter a valid email address.'));
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await apiRequest('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email: email.trim() }) });
      if (step === 'code') setNotice(t('A new code is on its way.'));
      setStep('code');
    } catch (requestError) {
      setError(t(requestError.message));
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (!/^\d{6}$/.test(code.trim())) return setError(t('Enter the 6-digit code from your email.'));
    if (password.length < 8) return setError(t('Use at least 8 characters for your new password.'));
    if (password !== confirm) return setError(t('Passwords do not match.'));
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await apiRequest('/auth/reset-password', { method: 'POST', body: JSON.stringify({ email: email.trim(), code: code.trim(), password }) });
      setStep('done');
    } catch (requestError) {
      setError(t(requestError.message));
    } finally {
      setBusy(false);
    }
  }

  function handleBack() {
    if (step === 'code') {
      setStep('email');
      setError('');
      setNotice('');
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/login');
    }
  }

  const copy = {
    email: { icon: MailCheck, title: t('Forgot your password?'), subtitle: t('Enter your account email and we’ll send you a 6-digit reset code.') },
    code: { icon: KeyRound, title: t('Check your inbox.'), subtitle: t('If an account matches {email}, a 6-digit code will arrive shortly. It expires in 10 minutes.', { email: email.trim() }) },
    done: { icon: KeyRound, title: t('Password updated.'), subtitle: t('You can now sign in with your new password.') },
  }[step];
  const Icon = copy.icon;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>
        <ScrollView style={styles.fill} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets>
          <Pressable style={styles.back} onPress={handleBack}><ArrowLeft size={19} color={colors.ink} /></Pressable>
          <View style={styles.icon}><Icon size={24} color={colors.forest} /></View>
          <Text style={styles.kicker}>{t('ACCOUNT RECOVERY')}</Text>
          <Text style={styles.title}>{copy.title}</Text>
          <Text style={styles.subtitle}>{copy.subtitle}</Text>
          {step === 'email' ? <><FormField label="Email address" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" error={error} /><PrimaryButton title={busy ? 'Sending…' : 'Send reset code'} onPress={sendCode} disabled={busy} /></> : null}
          {step === 'code' ? <>
            <FormField label="6-digit code" value={code} onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))} placeholder="123456" keyboardType="number-pad" maxLength={6} />
            <FormField label="New password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry={!show} right={<Pressable onPress={() => setShow(!show)} hitSlop={8}>{show ? <EyeOff size={17} color={colors.muted} /> : <Eye size={17} color={colors.muted} />}</Pressable>} />
            <FormField label="Confirm password" value={confirm} onChangeText={setConfirm} placeholder="Re-enter your password" secureTextEntry={!show} error={error} />
            {notice ? <Text style={styles.notice}>{t(notice)}</Text> : null}
            <PrimaryButton title={busy ? 'Updating…' : 'Update password'} onPress={resetPassword} disabled={busy} />
            <Pressable style={styles.resend} onPress={sendCode} disabled={busy}><Text style={styles.resendText}>{t('Didn’t get a code? Resend')}</Text></Pressable>
          </> : null}
          {step === 'done' ? <Pressable style={styles.done} onPress={() => router.replace('/login')}><Text style={styles.doneText}>{t('Back to sign in')}</Text></Pressable> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.canvas }, fill: { flex: 1 }, content: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 70 }, back: { width: 39, height: 39, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, borderRadius: 12, borderWidth: 1, borderColor: colors.line, marginTop: 8, marginBottom: 28 }, icon: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', marginBottom: 21 }, kicker: { color: colors.forest, fontSize: 9, letterSpacing: 1.4, fontWeight: '900' }, title: { color: colors.ink, fontFamily: 'Georgia', fontSize: 30, lineHeight: 36, fontWeight: '700', marginTop: 8 }, subtitle: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 8, marginBottom: 24 }, notice: { color: colors.forest, fontSize: 11, marginBottom: 12 }, resend: { alignItems: 'center', padding: 16 }, resendText: { color: colors.forest, fontSize: 12, fontWeight: '800' }, done: { minHeight: 50, backgroundColor: colors.forest, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, doneText: { color: colors.paper, fontSize: 13, fontWeight: '800' } }));
