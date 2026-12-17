import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Camera } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FormField, PrimaryButton } from '../src/components/forms';
import { apiRequest, mapApiUser, uploadPhoto } from '../src/api';
import { useSession } from '../src/context/SessionContext';
import { useAppTheme } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { colors, createThemedStyles } from '../src/theme';

export default function EditProfileScreen() {
  useAppTheme();
  const { t } = useLanguage();
  const { user, setUser, isAuthenticated } = useSession();
  const [fields, setFields] = useState({ name: user.name || '', phone: user.phone || '', email: user.email || '', qualification: user.qualification || '', resumeLink: user.resumeUrl || '' });
  const [photo, setPhoto] = useState(user.photo);
  const [photoAsset, setPhotoAsset] = useState(null);
  const [error, setError] = useState('');
  const update = (key, value) => setFields((current) => ({ ...current, [key]: value }));

  function closeScreen() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/profile');
  }

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!result.canceled) {
      setPhoto(result.assets[0].uri);
      setPhotoAsset(result.assets[0]);
    }
  }

  async function save() {
    if (!fields.name.trim() || !/^\+?[0-9\s-]{10,15}$/.test(fields.phone.trim()) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) {
      setError(t('Enter your name, a valid mobile number and a valid email address.'));
      return;
    }
    setError('');
    try {
      if (isAuthenticated) {
        const profile = { name: fields.name.trim(), phone: fields.phone.trim(), email: fields.email.trim(), qualification: fields.qualification.trim() };
        if (fields.resumeLink.trim()) profile.resumeUrl = fields.resumeLink.trim();
        const response = await apiRequest('/me', { method: 'PATCH', body: JSON.stringify(profile) });
        let updatedUser = mapApiUser({ ...response.user, photoUrl: user.photo });
        if (photoAsset) {
          const photoResponse = await uploadPhoto(photoAsset);
          updatedUser = { ...updatedUser, photo: photoResponse.photoUrl };
        }
        if (fields.resumeLink.trim()) {
          updatedUser = { ...updatedUser, resume: fields.resumeLink.trim() };
        }
        setUser(updatedUser);
      } else {
        setUser((current) => ({ ...current, ...fields, photo, resume: fields.resumeLink || user.resume }));
      }
      closeScreen();
    } catch (requestError) {
      setError(t(requestError.message));
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView style={styles.fill} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets>
        <View style={styles.header}><Pressable style={styles.back} onPress={closeScreen} accessibilityLabel={t('Go back')}><ArrowLeft size={19} color={colors.ink} /></Pressable><Text style={styles.title}>{t('Edit profile')}</Text></View>
        <Pressable style={styles.photoButton} onPress={pickPhoto} accessibilityLabel={t('Change profile photo')}>
          {photo ? <Image source={{ uri: photo }} style={styles.photo} /> : <View style={styles.emptyPhoto}><Camera size={24} color={colors.forest} /></View>}
          <View style={styles.photoEdit}><Camera size={14} color={colors.paper} /></View>
        </Pressable>
        <FormField label="Full name" value={fields.name} onChangeText={(value) => update('name', value)} placeholder="Your name" autoCapitalize="words" />
        <FormField label="Mobile number" value={fields.phone} onChangeText={(value) => update('phone', value)} placeholder="+91 98765 43210" keyboardType="phone-pad" />
        <FormField label="Email address" value={fields.email} onChangeText={(value) => update('email', value)} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
        <FormField label="Qualification" value={fields.qualification} onChangeText={(value) => update('qualification', value)} placeholder="Your qualification" />
        <FormField label="Resume link" value={fields.resumeLink} onChangeText={(value) => update('resumeLink', value)} placeholder="https://your-resume-link.com" autoCapitalize="none" />
        {error ? <Text style={styles.error}>{t(error)}</Text> : null}
        <PrimaryButton title="Save changes" onPress={save} />
        <Pressable style={styles.changePassword} onPress={() => Alert.alert(t('Change password'), t('A secure password change flow will be available after your account is connected.'))}><Text style={styles.changeText}>{t('Change password')}</Text></Pressable>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.canvas }, fill: { flex: 1 }, content: { padding: 22, paddingBottom: 50 }, header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 22 }, back: { width: 39, height: 39, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, borderRadius: 12, borderWidth: 1, borderColor: colors.line }, title: { color: colors.ink, fontFamily: 'Georgia', fontSize: 25, fontWeight: '700' }, photoButton: { alignSelf: 'center', marginBottom: 26, position: 'relative' }, photo: { width: 88, height: 88, borderRadius: 44 }, emptyPhoto: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' }, photoEdit: { position: 'absolute', bottom: 0, right: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.canvas }, error: { color: colors.error, fontSize: 11, marginBottom: 12 }, changePassword: { alignItems: 'center', padding: 16 }, changeText: { color: colors.forest, fontSize: 12, fontWeight: '800' } }));