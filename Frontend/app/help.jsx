import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Mail } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLanguage } from '../src/context/LanguageContext';
import { colors, createThemedStyles } from '../src/theme';

const questions = [
  { question: 'How do I connect with someone?', answer: 'Open Find people, choose a student or teacher, and send a connection request. They can accept or decline it from My requests.' },
  { question: 'When can I start a chat?', answer: 'Chat becomes available after your connection request has been accepted. Open My requests and choose Chat on that connection.' },
  { question: 'Where can I update my profile?', answer: 'Open the side drawer and choose Edit profile to update your personal and contact details.' },
];

export default function HelpScreen() {
  const { t } = useLanguage();

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }

  async function contactSupport() {
    try {
      await Linking.openURL('mailto:manishkumardphs9090@gmail.com?subject=Talentmanch%20support');
    } catch {
      Alert.alert(t('Unable to open email'), t('Please try again later.'));
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={goBack} accessibilityLabel={t('Go back')}>
            <ArrowLeft size={19} color={colors.ink} />
          </Pressable>
          <View>
            <Text style={styles.eyebrow}>{t('WE ARE HERE TO HELP')}</Text>
            <Text style={styles.title}>{t('Help')}</Text>
          </View>
        </View>
        <Text style={styles.sectionTitle}>{t('Frequently asked questions')}</Text>
        {questions.map(({ question, answer }) => (
          <View key={question} style={styles.questionCard}>
            <Text style={styles.question}>{t(question)}</Text>
            <Text style={styles.answer}>{t(answer)}</Text>
          </View>
        ))}
        <View style={styles.contactCard}>
          <View style={styles.contactIcon}><Mail size={18} color={colors.forest} /></View>
          <Text style={styles.contactTitle}>{t('Still need help?')}</Text>
          <Text style={styles.contactDetail}>{t('Send our team an email and we’ll be happy to help.')}</Text>
          <Pressable style={styles.contactButton} onPress={contactSupport} accessibilityRole="button">
            <Mail size={15} color={colors.paper} />
            <Text style={styles.contactButtonText}>{t('Contact support')}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 36 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 },
  back: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, borderRadius: 14, borderWidth: 1, borderColor: colors.line },
  eyebrow: { color: colors.forest, fontSize: 9, fontWeight: '900', letterSpacing: 1.1 },
  title: { color: colors.ink, fontFamily: 'Georgia', fontSize: 28, fontWeight: '700', marginTop: 2 },
  sectionTitle: { color: colors.ink, fontFamily: 'Georgia', fontSize: 19, fontWeight: '700', marginBottom: 12 },
  questionCard: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 15, padding: 15, marginBottom: 10 },
  question: { color: colors.ink, fontSize: 12, fontWeight: '900' },
  answer: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 7 },
  contactCard: { alignItems: 'center', backgroundColor: colors.mint, borderRadius: 18, padding: 20, marginTop: 14 },
  contactIcon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, borderRadius: 13 },
  contactTitle: { color: colors.ink, fontSize: 14, fontWeight: '900', marginTop: 11 },
  contactDetail: { color: colors.muted, fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: 5 },
  contactButton: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: colors.forest, borderRadius: 11, paddingHorizontal: 15, paddingVertical: 11, marginTop: 14 },
  contactButtonText: { color: colors.paper, fontSize: 11, fontWeight: '800' },
}));
