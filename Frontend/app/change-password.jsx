import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FormField, PrimaryButton } from '../src/components/forms';
import { apiRequest } from '../src/api';
import { useAppTheme } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { colors, createThemedStyles } from '../src/theme';

export default function ChangePasswordScreen() {
  useAppTheme();
  const { t } = useLanguage();
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function closeScreen() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/profile');
  }

  async function submit() {
    if (password.length < 8 || password !== confirm) return setError(t(password.length < 8 ? 'Use at least 8 characters.' : 'Passwords do not match.'));
    setBusy(true);
    setError('');
    try {
      await apiRequest('/me/password', { method: 'PATCH', body: JSON.stringify({ currentPassword, password }) });
      closeScreen();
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
          <Pressable style={styles.back} onPress={closeScreen}><ArrowLeft size={19} color={colors.ink} /></Pressable>
          <Text style={styles.kicker}>{t('ACCOUNT SECURITY')}</Text><Text style={styles.title}>{t('Change password')}</Text>
          <FormField label="Current password" value={currentPassword} onChangeText={setCurrentPassword} placeholder="Enter current password" secureTextEntry />
          <FormField label="New password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry />
          <FormField label="Confirm new password" value={confirm} onChangeText={setConfirm} placeholder="Re-enter new password" secureTextEntry error={error} />
          <PrimaryButton title={busy ? 'Updating…' : 'Save new password'} onPress={submit} disabled={busy} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.canvas }, fill: { flex: 1 }, content: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 70 }, back: { width: 39, height: 39, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, borderRadius: 12, borderWidth: 1, borderColor: colors.line, marginTop: 8, marginBottom: 28 }, kicker: { color: colors.forest, fontSize: 9, letterSpacing: 1.4, fontWeight: '900' }, title: { color: colors.ink, fontFamily: 'Georgia', fontSize: 30, lineHeight: 36, fontWeight: '700', marginTop: 8, marginBottom: 24 } }));