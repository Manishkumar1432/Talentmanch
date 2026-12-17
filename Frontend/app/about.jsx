import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, BookOpen, GraduationCap, Users } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLanguage } from '../src/context/LanguageContext';
import { colors, createThemedStyles } from '../src/theme';

const highlights = [
  { Icon: GraduationCap, title: 'Discover the right people', detail: 'Browse student and teacher profiles by subject and find people whose goals, experience, and availability fit yours.' },
  { Icon: Users, title: 'Connect with confidence', detail: 'Send a connection request to introduce yourself. You can start a chat after the other person accepts.' },
  { Icon: BookOpen, title: 'Plan your learning', detail: 'Share subjects, topics, schedules, and budget or teaching rates to help make expectations clear.' },
];

const aboutSections = [
  {
    title: 'Our purpose',
    detail: 'Finding the right person to learn from or teach should feel simple. Talentmanch brings learners and educators together in one place, so they can discover each other and take the first step toward a useful learning connection.',
  },
  {
    title: 'Made for learners and educators',
    detail: 'Students can explain what they want to learn, when they are available, and their budget. Teachers can share the subjects they teach, their availability, and their rates. Clear profiles help both sides decide who may be a good fit.',
  },
];

export default function AboutScreen() {
  const { t } = useLanguage();

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={goBack} accessibilityLabel={t('Go back')}>
            <ArrowLeft size={19} color={colors.ink} />
          </Pressable>
          <Text style={styles.headerTitle}>{t('About us')}</Text>
        </View>
        <View style={styles.hero}>
          <View style={styles.logo}><GraduationCap size={30} color={colors.paper} /></View>
          <Text style={styles.brand}>Talentmanch</Text>
          <Text style={styles.tagline}>{t('Learn. Share. Grow.')}</Text>
          <Text style={styles.intro}>
            {t('Talentmanch is a platform where students can find teachers and educators can meet learners. Discover people, share what you are looking for, and take your next learning step together.')}
          </Text>
        </View>
        {aboutSections.map(({ title, detail }) => (
          <View key={title} style={styles.aboutCard}>
            <Text style={styles.aboutTitle}>{t(title)}</Text>
            <Text style={styles.aboutDetail}>{t(detail)}</Text>
          </View>
        ))}
        <Text style={styles.sectionTitle}>{t('How Talentmanch works')}</Text>
        {highlights.map(({ Icon, title, detail }) => (
          <View key={title} style={styles.highlight}>
            <View style={styles.highlightIcon}><Icon size={18} color={colors.forest} /></View>
            <View style={styles.highlightCopy}>
              <Text style={styles.highlightTitle}>{t(title)}</Text>
              <Text style={styles.highlightDetail}>{t(detail)}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 36 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  back: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, borderRadius: 14, borderWidth: 1, borderColor: colors.line },
  headerTitle: { color: colors.ink, fontFamily: 'Georgia', fontSize: 26, fontWeight: '700' },
  hero: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: 22, padding: 24, marginBottom: 25 },
  logo: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: colors.forestDeep },
  brand: { color: colors.paper, fontSize: 22, fontWeight: '900', marginTop: 13 },
  tagline: { color: colors.amber, fontSize: 12, fontWeight: '800', marginTop: 5 },
  intro: { color: '#FFFFFF', fontSize: 12, lineHeight: 19, textAlign: 'center', marginTop: 14 },
  sectionTitle: { color: colors.ink, fontFamily: 'Georgia', fontSize: 20, fontWeight: '700', marginBottom: 12 },
  aboutCard: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 15, padding: 15, marginBottom: 11 },
  aboutTitle: { color: colors.ink, fontSize: 13, fontWeight: '900' },
  aboutDetail: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 7 },
  highlight: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 15, padding: 14, marginBottom: 10 },
  highlightIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.mint },
  highlightCopy: { flex: 1 },
  highlightTitle: { color: colors.ink, fontSize: 12, fontWeight: '900' },
  highlightDetail: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 4 },
}));
