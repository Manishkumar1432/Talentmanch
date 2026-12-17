import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Check, Clock3, Plus, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FormField, PrimaryButton } from '../src/components/forms';
import { apiRequest, mapApiUser, readToken } from '../src/api';
import { useSession } from '../src/context/SessionContext';
import { useAppTheme } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { colors, createThemedStyles } from '../src/theme';

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const hours = Array.from({ length: 12 }, (_, index) => String(index + 1));
const minutes = ['00', '15', '30', '45'];

function parseTime(value) {
  const match = value?.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return { hour: '9', minute: '00', period: 'AM' };
  return { hour: String(Number(match[1])), minute: match[2], period: match[3].toUpperCase() };
}

export default function RequirementScreen() {
  useAppTheme();
  const { t } = useLanguage();
  const { user, setUser, setIsAuthenticated, isAuthenticated } = useSession();
  const isStudent = user.role === 'student';
  const [subject, setSubject] = useState(user.subject || '');
  const [topicDraft, setTopicDraft] = useState('');
  const [topics, setTopics] = useState(user.topics || []);
  const [days, setDays] = useState(user.days || []);
  const [from, setFrom] = useState(user.availableFrom || '');
  const [to, setTo] = useState(user.availableTo || '');
  const [minimum, setMinimum] = useState(user.minAmount != null ? String(user.minAmount) : '50');
  const [maximum, setMaximum] = useState(user.maxAmount != null ? String(user.maxAmount) : '5000');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [timePicker, setTimePicker] = useState(null);

  function openTimePicker(field) {
    setTimePicker({ field, ...parseTime(field === 'from' ? from : to) });
  }

  function selectTime() {
    if (!timePicker) return;
    const value = `${timePicker.hour}:${timePicker.minute} ${timePicker.period}`;
    if (timePicker.field === 'from') setFrom(value);
    else setTo(value);
    setTimePicker(null);
  }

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
      setError(t('Add a subject, at least one topic, availability and both price limits.'));
      return;
    }
    if (Number(maximum) < Number(minimum)) {
      setError(t('Maximum amount must be greater than or equal to the minimum.'));
      return;
    }
    if (Number(minimum) < 50 || Number(maximum) > 5000) {
      setError(t('Minimum price must be at least ₹50 and maximum price cannot exceed ₹5000.'));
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
        setError(t('Your session has ended. Sign in again before saving your learning profile.'));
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
      setError(t(requestError.message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>
        <ScrollView style={styles.fill} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets>
          <Pressable style={styles.back} onPress={() => router.canGoBack() ? router.back() : router.replace(isAuthenticated ? '/(tabs)' : '/signup')}><ArrowLeft size={19} color={colors.ink} /></Pressable>
          <Text style={styles.kicker}>{t(isStudent ? 'YOUR LEARNING PLAN' : 'YOUR TEACHING PROFILE')}</Text>
          <Text style={styles.title}>{t(isStudent ? 'What would you like to learn?' : 'What would you love to teach?')}</Text>
          <Text style={styles.subtitle}>{t('A few details help us find your right-fit learning partner.')}</Text>
          <FormField label="Subject" value={subject} onChangeText={setSubject} placeholder="e.g. Java, Mathematics, Web development" />
          <Text style={styles.fieldLabel}>{t(isStudent ? 'Topics you want to learn' : 'Topics you can teach')}</Text>
          <View style={styles.addRow}>
            <TextInput
              style={styles.topicInput}
              value={topicDraft}
              onChangeText={setTopicDraft}
              placeholder={t('Add a topic, e.g. OOP')}
              placeholderTextColor={colors.muted}
              onSubmitEditing={addTopic}
              returnKeyType="done"
            />
            <Pressable style={styles.addButton} onPress={addTopic} accessibilityRole="button" accessibilityLabel={t('Add topic')}>
              <Plus size={18} color={colors.paper} />
            </Pressable>
          </View>
          <View style={styles.topicList}>{topics.map((topic) => <View style={styles.topicPill} key={topic}><Text style={styles.topicText}>{topic}</Text><Pressable onPress={() => setTopics((current) => current.filter((item) => item !== topic))} hitSlop={7}><X size={13} color={colors.forest} /></Pressable></View>)}</View>
          <Text style={styles.fieldLabel}>{t('Available days')}</Text>
          <View style={styles.dayRow}>{weekdays.map((day) => { const active = days.includes(day); return <Pressable key={day} onPress={() => toggleDay(day)} style={[styles.dayButton, active && styles.dayActive]}><Text style={[styles.dayText, active && styles.dayTextActive]}>{t(day)}</Text></Pressable>; })}</View>
          <View style={styles.timeRow}>
            <View style={styles.half}>
              <Text style={styles.fieldLabel}>{t('Available from')}</Text>
              <Pressable style={styles.timeButton} onPress={() => openTimePicker('from')}>
                <Clock3 size={16} color={colors.forest} />
                <Text style={styles.timeText}>{from || t('Select time')}</Text>
              </Pressable>
            </View>
            <View style={styles.half}>
              <Text style={styles.fieldLabel}>{t('Available to')}</Text>
              <Pressable style={styles.timeButton} onPress={() => openTimePicker('to')}>
                <Clock3 size={16} color={colors.forest} />
                <Text style={styles.timeText}>{to || t('Select time')}</Text>
              </Pressable>
            </View>
          </View>
          <Text style={styles.fieldLabel}>{t(isStudent ? 'Hourly budget (₹)' : 'Hourly fee (₹)')}</Text>
          <View style={styles.timeRow}><View style={styles.half}><FormField label="Minimum Price" value={minimum} onChangeText={setMinimum} placeholder="50" keyboardType="number-pad" /></View><View style={styles.half}><FormField label="Maximum Price" value={maximum} onChangeText={setMaximum} placeholder="5000" keyboardType="number-pad" /></View></View>
          {error ? <Text style={styles.error}>{t(error)}</Text> : null}
          <PrimaryButton title={busy ? 'Saving details…' : 'Save and explore'} onPress={submit} disabled={busy} icon={Check} />
          <Pressable style={styles.skip} onPress={() => { Alert.alert(t('Skip for now?'), t('Your profile will be less precise until you add learning preferences.'), [{ text: t('Keep editing'), style: 'cancel' }, { text: t('Skip'), onPress: () => router.replace('/(tabs)') }]); }}><Text style={styles.skipText}>{t('I’ll do this later')}</Text></Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
      <Modal visible={!!timePicker} transparent animationType="fade" onRequestClose={() => setTimePicker(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.timeModal}>
            <Text style={styles.modalTitle}>{t('Select time')}</Text>
            <View style={styles.pickerRow}>
              <View style={styles.pickerColumn}>
                <Text style={styles.pickerLabel}>{t('Hour')}</Text>
                <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
                  {hours.map((hour) => <Pressable key={hour} style={[styles.pickerOption, timePicker?.hour === hour && styles.pickerOptionActive]} onPress={() => setTimePicker((current) => ({ ...current, hour }))}><Text style={[styles.pickerText, timePicker?.hour === hour && styles.pickerTextActive]}>{hour}</Text></Pressable>)}
                </ScrollView>
              </View>
              <View style={styles.pickerColumn}>
                <Text style={styles.pickerLabel}>{t('Minute')}</Text>
                <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
                  {minutes.map((minute) => <Pressable key={minute} style={[styles.pickerOption, timePicker?.minute === minute && styles.pickerOptionActive]} onPress={() => setTimePicker((current) => ({ ...current, minute }))}><Text style={[styles.pickerText, timePicker?.minute === minute && styles.pickerTextActive]}>{minute}</Text></Pressable>)}
                </ScrollView>
              </View>
              <View style={styles.pickerColumn}>
                <Text style={styles.pickerLabel}>{t('Period')}</Text>
                {['AM', 'PM'].map((period) => <Pressable key={period} style={[styles.pickerOption, timePicker?.period === period && styles.pickerOptionActive]} onPress={() => setTimePicker((current) => ({ ...current, period }))}><Text style={[styles.pickerText, timePicker?.period === period && styles.pickerTextActive]}>{period}</Text></Pressable>)}
              </View>
            </View>
            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancel} onPress={() => setTimePicker(null)}><Text style={styles.modalCancelText}>{t('Cancel')}</Text></Pressable>
              <Pressable style={styles.modalDone} onPress={selectTime}><Text style={styles.modalDoneText}>{t('Set time')}</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas }, fill: { flex: 1 }, content: { paddingHorizontal: 24, paddingBottom: 70 },
  back: { width: 39, height: 39, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, borderRadius: 12, borderWidth: 1, borderColor: colors.line, marginTop: 8, marginBottom: 24 },
  kicker: { color: colors.forest, fontSize: 9, fontWeight: '900', letterSpacing: 1.4 }, title: { fontFamily: 'Georgia', fontSize: 29, lineHeight: 35, fontWeight: '700', color: colors.ink, marginTop: 8 }, subtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 7, marginBottom: 23 },
  fieldLabel: { color: colors.ink, fontSize: 12, fontWeight: '700', marginBottom: 7 }, addRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 14 },
  topicInput: { flex: 1, minWidth: 0, height: 49, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, borderRadius: 11, paddingHorizontal: 13, paddingVertical: 9, color: colors.ink, fontSize: 13 },
  addButton: { height: 49, width: 49, borderRadius: 11, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center' }, topicList: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: -5, marginBottom: 18 }, topicPill: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: colors.mint, borderRadius: 8 }, topicText: { color: colors.forest, fontSize: 11, fontWeight: '700' },
  dayRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 5, marginBottom: 19 }, dayButton: { flex: 1, height: 37, borderRadius: 9, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }, dayActive: { backgroundColor: colors.forest, borderColor: colors.forest }, dayText: { color: colors.muted, fontSize: 10, fontWeight: '700' }, dayTextActive: { color: colors.paper },
  timeRow: { flexDirection: 'row', gap: 12 }, half: { flex: 1 }, timeButton: { height: 49, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, borderRadius: 11, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 7 }, timeText: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(18,35,28,0.35)', justifyContent: 'center', paddingHorizontal: 24 }, timeModal: { backgroundColor: colors.paper, borderRadius: 18, padding: 18 }, modalTitle: { color: colors.ink, fontSize: 18, fontWeight: '800', marginBottom: 16 },
  pickerRow: { flexDirection: 'row', gap: 8, height: 210 }, pickerColumn: { flex: 1 }, pickerLabel: { color: colors.muted, fontSize: 10, fontWeight: '800', textAlign: 'center', marginBottom: 7 }, pickerScroll: { maxHeight: 172 }, pickerOption: { height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 5, backgroundColor: colors.canvas }, pickerOptionActive: { backgroundColor: colors.forest }, pickerText: { color: colors.ink, fontSize: 13, fontWeight: '700' }, pickerTextActive: { color: colors.paper },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 12 }, modalCancel: { flex: 1, height: 46, borderRadius: 10, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }, modalCancelText: { color: colors.muted, fontWeight: '800' }, modalDone: { flex: 1, height: 46, borderRadius: 10, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center' }, modalDoneText: { color: colors.paper, fontWeight: '800' },
  error: { color: colors.error, fontSize: 11, marginTop: -5, marginBottom: 13 }, skip: { alignItems: 'center', paddingVertical: 18 }, skipText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
}));