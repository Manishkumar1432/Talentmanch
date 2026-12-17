import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Check } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FormField, PrimaryButton } from '../src/components/forms';
import { apiRequest, mapApiUser } from '../src/api';
import { useSession } from '../src/context/SessionContext';
import { useAppTheme } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { colors, createThemedStyles } from '../src/theme';

export default function AddressScreen() {
  useAppTheme();
  const { t } = useLanguage();
  const { user, setUser, isAuthenticated } = useSession();
  const currentAddress = user.address || {};
  const [fields, setFields] = useState({
    town: currentAddress.town || '',
    district: currentAddress.district || '',
    state: currentAddress.state || '',
    pincode: currentAddress.pincode || '',
    landmark: currentAddress.landmark || '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (key, value) => setFields((current) => ({ ...current, [key]: value }));

  async function saveAddress() {
    const address = {
      town: fields.town.trim(),
      district: fields.district.trim(),
      state: fields.state.trim(),
      pincode: fields.pincode.trim(),
      landmark: fields.landmark.trim(),
    };
    if (!address.town || !address.district || !address.state || !/^[0-9]{6}$/.test(address.pincode)) {
      setError(t('Enter town/city, district, state and a valid 6-digit PIN code.'));
      return;
    }
    setError('');
    setBusy(true);
    try {
      if (isAuthenticated) {
        const response = await apiRequest('/me', {
          method: 'PATCH',
          body: JSON.stringify({ address }),
        });
        await setUser(mapApiUser({ ...response.user, photoUrl: user.photo }));
      } else {
        await setUser((current) => ({ ...current, address }));
      }
      if (router.canGoBack()) router.back();
      else router.replace('/(tabs)/profile');
    } catch (requestError) {
      setError(t(requestError.message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView style={styles.fill} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets>
          <View style={styles.header}>
            <Pressable style={styles.back} onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/profile')}>
              <ArrowLeft size={19} color={colors.ink} />
            </Pressable>
            <Text style={styles.title}>{t('Your address')}</Text>
          </View>
          <Text style={styles.subtitle}>{t('Add the details used to identify your home location.')}</Text>
          <FormField label="Home town / City" value={fields.town} onChangeText={(value) => update('town', value)} placeholder="Enter town or city" autoCapitalize="words" />
          <FormField label="District" value={fields.district} onChangeText={(value) => update('district', value)} placeholder="Enter district" autoCapitalize="words" />
          <FormField label="State" value={fields.state} onChangeText={(value) => update('state', value)} placeholder="Enter state" autoCapitalize="words" />
          <FormField label="PIN code" value={fields.pincode} onChangeText={(value) => update('pincode', value.replace(/[^0-9]/g, '').slice(0, 6))} placeholder="6-digit PIN code" keyboardType="number-pad" />
          <FormField label="Landmark (optional)" value={fields.landmark} onChangeText={(value) => update('landmark', value)} placeholder="Near a school, market or famous place" autoCapitalize="words" />
          {error ? <Text style={styles.error}>{t(error)}</Text> : null}
          <PrimaryButton title={busy ? 'Saving address…' : 'Save address'} onPress={saveAddress} disabled={busy} icon={Check} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  fill: { flex: 1 },
  content: { padding: 22, paddingBottom: 50 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  back: { width: 39, height: 39, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, borderRadius: 12, borderWidth: 1, borderColor: colors.line },
  title: { color: colors.ink, fontFamily: 'Georgia', fontSize: 25, fontWeight: '700' },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, marginBottom: 20 },
  error: { color: colors.error, fontSize: 11, marginBottom: 12 },
}));
