import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Search, SlidersHorizontal } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Entrance, PersonCard, SectionTitle } from '../../src/components/ui';
import ConnectedProfileDetails from '../../src/components/ConnectedProfileDetails';
import { useSession } from '../../src/context/SessionContext';
import { usePeople } from '../../src/hooks/usePeople';
import { apiRequest } from '../../src/api';
import { useAppTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { colors, createThemedStyles } from '../../src/theme';

export default function StudentsScreen() {
  useAppTheme();
  const { t } = useLanguage();
  const { user } = useSession();
  const [query, setQuery] = useState('');
  const [expandedProfileId, setExpandedProfileId] = useState('');
  const { people: visible, loading, error } = usePeople('student', query);
  async function contact(person) {
    if (!user.id || !/^[a-f\d]{24}$/i.test(user.id)) return Alert.alert(t('Demo profile'), t('Sign in with an account to send a connection request.'));
    try {
      await apiRequest('/requests', { method: 'POST', body: JSON.stringify({ to: person.id, message: `Hello ${person.name}, I would like to connect on Talentmanch.` }) });
      Alert.alert(t('Request sent'), t('Your request was sent to {name}.', { name: person.name }));
    } catch (requestError) {
      Alert.alert(t('Could not send request'), t(requestError.message));
    }
  }
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Entrance>
          <Text style={styles.kicker}>{t(user.role === 'teacher' ? 'FIND YOUR NEXT STUDENT' : 'YOUR LEARNING COMMUNITY')}</Text>
          <Text style={styles.title}>{t(user.role === 'teacher' ? 'Learners' : 'Study circles')}</Text>
          <Text style={styles.subtitle}>{t(user.role === 'teacher' ? 'Motivated students, ready to learn.' : 'Find people learning the same things.')}</Text>
          <View style={styles.searchRow}><Search size={18} color={colors.muted} /><TextInput value={query} onChangeText={setQuery} placeholder={t('Search subject, topic, name')} placeholderTextColor={colors.muted} style={styles.searchInput} /><Pressable accessibilityLabel={t('Filters')}><SlidersHorizontal size={18} color={colors.forest} /></Pressable></View>
          <SectionTitle title={t('Recently active')} action={`${visible.length}${t(' people')}`} />
          {loading ? <Text style={styles.empty}>{t('Loading learners…')}</Text> : null}
          {visible.map((person) => <View key={person.id}>
            <PersonCard person={person} role="student" isConnected={person.isConnected} connectLabel={t('Connect')} onPress={() => contact(person)} onViewProfile={() => setExpandedProfileId((current) => current === person.id ? '' : person.id)} />
            {person.isConnected && expandedProfileId === person.id ? <ConnectedProfileDetails personId={person.id} /> : null}
          </View>)}
          {!loading && visible.length === 0 ? <Text style={styles.empty}>{error ? t(error) : t('No students found. Try another search.')}</Text> : null}
        </Entrance>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.canvas }, content: { padding: 20, paddingBottom: 30 }, kicker: { color: colors.forest, letterSpacing: 1.1, fontSize: 9, fontWeight: '900', marginTop: 14 }, title: { color: colors.ink, fontFamily: 'Georgia', fontSize: 32, fontWeight: '700', marginTop: 6 }, subtitle: { color: colors.muted, fontSize: 13, marginTop: 4, marginBottom: 20 }, searchRow: { height: 48, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 12, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, gap: 10, marginBottom: 24 }, searchInput: { flex: 1, color: colors.ink, fontSize: 13 }, empty: { color: colors.muted, textAlign: 'center', padding: 22 } }));