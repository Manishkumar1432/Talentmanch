import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Check, Plus, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FormField, PrimaryButton } from '../src/components/forms';
import { apiRequest, mapApiUser, readToken } from '../src/api';
import { useSession } from '../src/context/SessionContext';
import { colors } from '../src/theme';

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function RequirementScreen() {
  const { user, setUser, setIsAuthenticated, isAuthenticated } = useSession();
  const isStudent = user.role === 'student';
  const [subject, setSubject] = useState(user.subject || '');
  const [topicDraft, setTopicDraft] = useState('');
  const [topics, setTopics] = useState(user.topics || []);
  const [days, setDays] = useState(user.days || []);
  const [from, setFrom] = useState(user.availableFrom || '');
  const [to, setTo] = useState(user.availableTo || '');
  const [minimum, setMinimum] = useState(user.minAmount != null ? String(user.minAmount) : '');
  const [maximum, setMaximum] = useState(user.maxAmount != null ? String(user.maxAmount) : '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function addTopic() {
    const value = topicDraft.trim();
    if (value && !topics.includes(value)) setTopics((current) => [...current, value]);
    setTopicDraft('');
  }

  function toggleDay(day) {
    setDays((current) => current.includes(day) ? current.filter((item) => item !== day) : [...current, day]);
  }

  async function submit() {
    if (!subject.trim() || topics.length === 0 || days.length === 0 || !from.trim() || !to.trim() || !minimum || !maximum) {
      setError('Add a subject, at least one topic, availability and both price limits.');
      return;
    }
    if (Number(maximum) < Number(minimum)) {
      setError('Maximum amount must be greater than or equal to the minimum.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      if (!isAuthenticated) {
        await setUser((current) => ({
          ...current,
          subject: subject.trim(),
          topics,
          availability: `${days.join(', ')} · ${from.trim()}–${to.trim()}`,
          days,
          availableFrom: from.trim(),
          availableTo: to.trim(),
          minAmount: Number(minimum),
          maxAmount: Number(maximum),
          budget: `₹${Number(minimum)}–${Number(maximum)} / hr`,
          rate: `₹${Number(minimum)}–${Number(maximum)} / hr`,
        }));
        setIsAuthenticated(false);
        if (router.canGoBack()) router.back();
        else router.replace('/(tabs)');
        return;
      }
      if (!await readToken()) {
        setError('Your session has ended. Sign in again before saving your learning profile.');
        return;
      }
      const result = await apiRequest('/me/requirements', {
        method: 'PATCH',
        body: JSON.stringify({ subject: subject.trim(), topics, availability: { days, from: from.trim(), to: to.trim() }, minAmount: Number(minimum), maxAmount: Number(maximum) }),
      });
      if (!result.user || typeof result.user !== 'object') {
        throw new Error('The server returned an invalid response after saving your learning profile. Refresh your profile to verify it.');
      }
      const updatedUser = mapApiUser(result.user);
      await setUser(updatedUser);
      setIsAuthenticated(true);
      if (router.canGoBack()) router.back();
      else router.replace('/(tabs)');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable style={styles.back} onPress={() => router.canGoBack() ? router.back() : router.replace(isAuthenticated ? '/(tabs)' : '/signup')}><ArrowLeft size={19} color={colors.ink} /></Pressable>
          <Text style={styles.kicker}>{isStudent ? 'YOUR LEARNING PLAN' : 'YOUR TEACHING PROFILE'}</Text>
          <Text style={styles.title}>{isStudent ? 'What would you like to learn?' : 'What would you love to teach?'}</Text>
          <Text style={styles.subtitle}>A few details help us find your right-fit learning partner.</Text>
          <FormField label="Subject" value={subject} onChangeText={setSubject} placeholder="e.g. Java, Mathematics, Web development" />
          <Text style={styles.fieldLabel}>{isStudent ? 'Topics you want to learn' : 'Topics you can teach'}</Text>
          <View style={styles.addRow}>
            <TextInput
              style={styles.topicInput}
              value={topicDraft}
              onChangeText={setTopicDraft}
              placeholder="Add a topic, e.g. OOP"
              placeholderTextColor="#A2AAA3"
              onSubmitEditing={addTopic}
              returnKeyType="done"
            />
            <Pressable style={styles.addButton} onPress={addTopic} accessibilityRole="button" accessibilityLabel="Add topic">
              <Plus size={18} color={colors.paper} />
            </Pressable>
          </View>
          <View style={styles.topicList}>{topics.map((topic) => <View style={styles.topicPill} key={topic}><Text style={styles.topicText}>{topic}</Text><Pressable onPress={() => setTopics((current) => current.filter((item) => item !== topic))} hitSlop={7}><X size={13} color={colors.forest} /></Pressable></View>)}</View>
          <Text style={styles.fieldLabel}>Available days</Text>
          <View style={styles.dayRow}>{weekdays.map((day) => { const active = days.includes(day); return <Pressable key={day} onPress={() => toggleDay(day)} style={[styles.dayButton, active && styles.dayActive]}><Text style={[styles.dayText, active && styles.dayTextActive]}>{day}</Text></Pressable>; })}</View>
          <View style={styles.timeRow}><View style={styles.half}><FormField label="Available from" value={from} onChangeText={setFrom} placeholder="e.g. 5:00 PM" /></View><View style={styles.half}><FormField label="Available to" value={to} onChangeText={setTo} placeholder="e.g. 7:00 PM" /></View></View>
          <Text style={styles.fieldLabel}>{isStudent ? 'Hourly budget (₹)' : 'Hourly fee (₹)'}</Text>
          <View style={styles.timeRow}><View style={styles.half}><FormField label="Minimum" value={minimum} onChangeText={setMinimum} placeholder="300" keyboardType="number-pad" /></View><View style={styles.half}><FormField label="Maximum" value={maximum} onChangeText={setMaximum} placeholder="700" keyboardType="number-pad" /></View></View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <PrimaryButton title={busy ? 'Saving details…' : 'Save and explore'} onPress={submit} disabled={busy} icon={Check} />
          <Pressable style={styles.skip} onPress={() => { Alert.alert('Skip for now?', 'Your profile will be less precise until you add learning preferences.', [{ text: 'Keep editing', style: 'cancel' }, { text: 'Skip', onPress: () => router.replace('/(tabs)') }]); }}><Text style={styles.skipText}>I’ll do this later</Text></Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.canvas }, fill: { flex: 1 }, content: { paddingHorizontal: 24, paddingBottom: 28 }, back: { width: 39, height: 39, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, borderRadius: 12, borderWidth: 1, borderColor: colors.line, marginTop: 8, marginBottom: 24 }, kicker: { color: colors.forest, fontSize: 9, fontWeight: '900', letterSpacing: 1.4 }, title: { fontFamily: 'Georgia', fontSize: 29, lineHeight: 35, fontWeight: '700', color: colors.ink, marginTop: 8 }, subtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 7, marginBottom: 23 }, fieldLabel: { color: colors.ink, fontSize: 12, fontWeight: '700', marginBottom: 7 }, addRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 14 }, topicInput: { flex: 1, minWidth: 0, height: 49, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, borderRadius: 11, paddingHorizontal: 13, paddingVertical: 9, color: colors.ink, fontSize: 13 }, addButton: { height: 49, width: 49, borderRadius: 11, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center' }, topicList: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: -5, marginBottom: 18 }, topicPill: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: colors.mint, borderRadius: 8 }, topicText: { color: colors.forest, fontSize: 11, fontWeight: '700' }, dayRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 5, marginBottom: 19 }, dayButton: { flex: 1, height: 37, borderRadius: 9, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }, dayActive: { backgroundColor: colors.forest, borderColor: colors.forest }, dayText: { color: colors.muted, fontSize: 10, fontWeight: '700' }, dayTextActive: { color: colors.paper }, timeRow: { flexDirection: 'row', gap: 12 }, half: { flex: 1 }, error: { color: '#B4533E', fontSize: 11, marginTop: -5, marginBottom: 13 }, skip: { alignItems: 'center', paddingVertical: 18 }, skipText: { color: colors.muted, fontSize: 12, fontWeight: '700' } });