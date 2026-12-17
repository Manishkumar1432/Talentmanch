import { useCallback, useMemo, useState } from 'react';
import { Image, PanResponder, ScrollView, StatusBar, StyleSheet, Text, Pressable, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Bell, BookOpenCheck, CalendarClock, ChevronRight, ClipboardList, Menu, Search, Sparkles, Target } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar, Entrance, PersonCard, SectionTitle } from '../../src/components/ui';
import { useSession } from '../../src/context/SessionContext';
import { usePeople } from '../../src/hooks/usePeople';
import { apiRequest } from '../../src/api';
import { useAppTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { colors, createThemedStyles } from '../../src/theme';
import AppDrawer from '../../src/components/AppDrawer';

export default function HomeScreen() {
  useAppTheme();
  const { language, t } = useLanguage();
  const { user, isAuthenticated } = useSession();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [incomingRequestCount, setIncomingRequestCount] = useState(0);
  const [requestCountError, setRequestCountError] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(user?.subject?.trim() || 'All subjects');
  const firstName = typeof user?.name === 'string' ? user.name.trim().split(/\s+/)[0] : '';
  const isStudent = user.role === 'student';
  const { people: matches, loading } = usePeople(isStudent ? 'teacher' : 'student');
  const today = new Date().toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase();
  const preferredSubject = user?.subject?.trim().toLowerCase() || '';
  const preferredTopics = (user?.topics || []).map((topic) => topic.toLowerCase()).filter(Boolean);
  const preferredMatches = matches.filter((person) => {
    if (!preferredSubject && preferredTopics.length === 0) return true;
    const personSubject = person.subject?.trim().toLowerCase() || '';
    const personTopics = (person.topics || []).map((topic) => String(topic).toLowerCase());
    const subjectMatch = preferredSubject && (
      personSubject === preferredSubject
      || personSubject.includes(preferredSubject)
      || preferredSubject.includes(personSubject)
    );
    const topicMatch = preferredTopics.some((topic) =>
      personTopics.some((personTopic) => personTopic.includes(topic) || topic.includes(personTopic))
    );
    return subjectMatch || topicMatch;
  });
  const relevantMatches = preferredMatches.length > 0 ? preferredMatches : matches;
  const databaseSubjects = [...new Set(relevantMatches
    .map((person) => person.subject?.trim())
    .filter(Boolean))];
  const availableSubjects = ['All subjects', ...databaseSubjects];
  const effectiveSubject = availableSubjects.includes(selectedSubject) ? selectedSubject : 'All subjects';
  const shownMatches = effectiveSubject === 'All subjects'
    ? relevantMatches
    : relevantMatches.filter((person) => person.subject?.trim().toLowerCase() === effectiveSubject.toLowerCase());
  const addressComplete = user.address && user.address.town && user.address.district && user.address.state && user.address.pincode;
  const focusSteps = [user.subject, user.topics?.length, user.availability, user.budget || user.rate, addressComplete].filter(Boolean).length;
  const focusProgress = Math.round((focusSteps / 5) * 100);
  const priceLabel = isStudent ? user.budget : user.rate || user.budget;
  const edgeSwipeResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) => (
      !drawerVisible && dx > 35 && Math.abs(dx) > Math.abs(dy) * 1.2
    ),
    onPanResponderRelease: (_, { dx }) => {
      if (dx > 70) setDrawerVisible(true);
    },
  }), [drawerVisible]);

  useFocusEffect(useCallback(() => {
    let active = true;
    if (!isAuthenticated) {
      setIncomingRequestCount(0);
      setRequestCountError(false);
      return () => { active = false; };
    }

    apiRequest('/requests')
      .then(({ requests }) => {
        if (!active) return;
        const userId = String(user.id || user._id || '');
        const count = requests.filter((request) => {
          const senderId = String(request.from?.id || request.from?._id || '');
          return request.status === 'pending' && senderId !== userId;
        }).length;
        setIncomingRequestCount(count);
        setRequestCountError(false);
      })
      .catch((error) => {
        console.error('Unable to load incoming request count.', error);
        if (active) setRequestCountError(true);
      });

    return () => { active = false; };
  }, [isAuthenticated, user.id, user._id]));

  return (
    <SafeAreaView style={styles.safe} edges={['top']} {...edgeSwipeResponder.panHandlers}>
      <StatusBar barStyle="dark-content" />
      <AppDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Entrance style={styles.topBar}>
        <View>
          <View style={styles.brandRow}>
            <Image source={require('../../assets/Talentmanch Learning Platform Logo.png')} style={styles.brandLogo} resizeMode="contain" />
            <Text style={styles.brandName}>Talentmanch</Text>
          </View>
          <Text style={styles.eyebrow}>{today}</Text>
          <View style={styles.greetingRow}>
            <Pressable style={styles.iconButton} onPress={() => setDrawerVisible(true)} accessibilityLabel={t('Open menu')}><Menu size={19} color={colors.ink} /></Pressable>
            <Text style={styles.greeting}>{t('Welcome')}{firstName ? `, ${firstName}` : ''} <Text style={styles.wave}>✦</Text></Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable style={styles.iconButton} onPress={() => router.push('/requests')} accessibilityLabel={t('Requests')}><Bell size={19} color={colors.ink} /></Pressable>
            <Pressable onPress={() => router.push('/(tabs)/profile')}><Avatar person={user} size={42} /></Pressable>
          </View>
        </Entrance>

        <Entrance delay={60}>
          <View style={styles.hero}>
            <View style={styles.heroCopy}>
              <View style={styles.livePill}><Sparkles size={12} color={colors.lime} /><Text style={styles.liveText}>{t('YOUR LEARNING CIRCLE')}</Text></View>
              <Text style={styles.heroTitle}>{t(isStudent ? 'A better way to\nlearn starts here.' : 'Your next great\nstudent is here.')}</Text>
              <Text style={styles.heroBody}>{t(isStudent ? 'Find a mentor who makes the hard things click.' : 'Meet motivated learners who match your expertise.')}</Text>
              <Pressable style={styles.heroButton} onPress={() => router.push(isStudent ? '/(tabs)/teachers' : '/(tabs)/students')}>
                <Text style={styles.heroButtonText}>{t(isStudent ? 'Find a mentor' : 'Meet learners')}</Text><ChevronRight size={16} color={colors.forestDeep} />
              </Pressable>
            </View>
            <View style={styles.heroArtwork}>
              <View style={styles.sunShape} />
              <View style={styles.bookShape}><BookOpenCheck size={31} color={colors.forestDeep} strokeWidth={1.7} /></View>
              <View style={styles.artNote}><Text style={styles.artNoteText}>{t('GROW\nTOGETHER')}</Text></View>
              <View style={styles.artSpark}><Sparkles size={15} color={colors.lime} /></View>
            </View>
          </View>
        </Entrance>

        <Entrance delay={100} style={styles.focusCard}>
          <View style={styles.focusHeader}>
            <View style={styles.focusIcon}><Target size={18} color={colors.forest} /></View>
            <View style={styles.focusHeading}><Text style={styles.focusEyebrow}>{t(isStudent ? 'LEARNING FOCUS' : 'TEACHING FOCUS')}</Text><Text style={styles.focusTitle}>{user.subject || t('Choose your subject')}</Text></View>
            <Text style={styles.progressValue}>{focusProgress}%</Text>
          </View>
          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${focusProgress}%` }]} /></View>
          <View style={styles.focusDetails}>
            <View style={styles.focusDetail}><ClipboardList size={14} color={colors.forest} /><Text style={styles.focusDetailText}>{user.topics?.length ? `${user.topics.length}${t(' topics')}` : t('Add topics')}</Text></View>
            <View style={styles.focusDetail}><CalendarClock size={14} color={colors.forest} /><Text style={styles.focusDetailText} numberOfLines={1}>{user.availability || t('Set your availability')}</Text></View>
            {priceLabel ? <Text style={styles.priceTag}>{priceLabel}</Text> : null}
          </View>
          <Pressable style={styles.editPlan} onPress={() => router.push('/requirement')}>
            <Text style={styles.editPlanText}>{t(focusProgress === 100 ? 'Update my plan' : 'Complete my plan')}</Text><ChevronRight size={15} color={colors.forest} />
          </Pressable>
        </Entrance>

        <Entrance delay={140} style={styles.quickSection}>
          <Text style={styles.quickTitle}>{t('Quick access')}</Text>
          <View style={styles.quickRow}>
            <Pressable style={styles.quickAction} onPress={() => router.push(isStudent ? '/(tabs)/teachers' : '/(tabs)/students')}>
              <View style={styles.quickIcon}><Search size={17} color={colors.forest} /></View>
              <Text style={styles.quickActionTitle}>{t(isStudent ? 'Find a teacher' : 'Find a student')}</Text>
              <Text style={styles.quickActionBody}>{matches.length ? `${matches.length}${t(' profiles to explore')}` : t('Explore your community')}</Text>
            </Pressable>
            <Pressable style={[styles.quickAction, styles.requestsAction]} onPress={() => router.push('/requests')}>
              <View style={[styles.quickIcon, styles.requestIcon]}><Bell size={17} color={colors.coral} /></View>
              <Text style={styles.quickActionTitle}>{t('My requests')}</Text>
              <Text style={styles.quickActionBody}>
                {requestCountError ? t('Could not load requests') : `${incomingRequestCount}${t(incomingRequestCount === 1 ? ' new request' : ' new requests')}`}
              </Text>
              <View style={styles.requestCountBadge}>
                <Text style={styles.requestCountText}>{requestCountError ? '!' : incomingRequestCount}</Text>
              </View>
            </Pressable>
          </View>
        </Entrance>

        <Entrance delay={120} style={styles.matchStrip}>
          <View style={styles.matchTextWrap}><Text style={styles.matchNumber}>{String(matches.length).padStart(2, '0')}</Text><Text style={styles.matchCaption}>{t('people in\nyour circle')}</Text></View>
          <View style={styles.avatarStack}>
            {matches.slice(0, 3).map((person, index) => <Avatar key={person.id} person={person} size={37} style={{ marginLeft: index ? -11 : 0, borderWidth: 2, borderColor: colors.canvas, zIndex: 3 - index }} />)}
          </View>
          <Pressable style={styles.matchArrow} onPress={() => router.push(isStudent ? '/(tabs)/teachers' : '/(tabs)/students')}><ChevronRight size={18} color={colors.forest} /></Pressable>
        </Entrance>

        <Entrance delay={180} style={styles.section}>
          <SectionTitle title={t(isStudent ? 'People you may like' : 'Learners near you')} action={t('See all')} onPress={() => router.push(isStudent ? '/(tabs)/teachers' : '/(tabs)/students')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            {availableSubjects.map((subject) => {
              const active = effectiveSubject === subject;
              return <Pressable key={subject} onPress={() => setSelectedSubject(subject)} style={[styles.filter, active && styles.activeFilter]}><Text style={[styles.filterText, active && styles.activeFilterText]}>{t(subject)}</Text></Pressable>;
            })}
          </ScrollView>
          {loading ? <Text style={styles.emptyMatches}>{t('Finding your learning circle…')}</Text> : null}
          {shownMatches.slice(0, 2).map((person) => <PersonCard key={person.id} person={person} role={isStudent ? 'teacher' : 'student'} onPress={() => router.push(isStudent ? '/(tabs)/teachers' : '/(tabs)/students')} />)}
          {!loading && shownMatches.length === 0 ? <Text style={styles.emptyMatches}>{t('No matches for this subject yet. Try another filter.')}</Text> : null}
        </Entrance>

        <Entrance delay={220} style={styles.tipRow}>
          <View style={styles.tipIcon}><Search size={18} color={colors.forest} /></View>
          <View style={styles.tipCopy}><Text style={styles.tipTitle}>{t('Make your match more precise')}</Text><Text style={styles.tipBody}>{t('Add your schedule and budget preferences.')}</Text></View>
          <Pressable onPress={() => router.push('/requirement')} hitSlop={8}><ChevronRight size={19} color={colors.forest} /></Pressable>
        </Entrance>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas }, content: { paddingHorizontal: 20, paddingBottom: 110 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 9, paddingBottom: 20 },
  greetingRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 5 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }, brandLogo: { width: 38, height: 38 }, brandName: { color: colors.forest, fontSize: 13, fontWeight: '900' },
  eyebrow: { color: colors.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1.1 },
  greeting: { color: colors.ink, fontFamily: 'Georgia', fontSize: 25, fontWeight: '700' }, wave: { color: colors.amber, fontFamily: 'System', fontSize: 20 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 }, iconButton: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 14, width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  hero: { minHeight: 215, backgroundColor: colors.forest, borderRadius: 22, overflow: 'hidden', flexDirection: 'row', padding: 18, position: 'relative' }, heroCopy: { flex: 1, zIndex: 2 },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.13)', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 7 }, liveText: { color: colors.lime, fontSize: 8, fontWeight: '900', letterSpacing: 0.7 },
  heroTitle: { color: colors.paper, fontFamily: 'Georgia', fontSize: 26, lineHeight: 30, fontWeight: '700', marginTop: 14 }, heroBody: { color: colors.onPrimaryMuted, fontSize: 11, lineHeight: 16, marginTop: 6, maxWidth: 190 },
  heroButton: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.lime, borderRadius: 10, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 10, marginTop: 14 }, heroButtonText: { color: colors.forestDeep, fontWeight: '800', fontSize: 11 },
  heroArtwork: { width: 115, alignItems: 'center', justifyContent: 'center', marginRight: -8 }, sunShape: { width: 105, height: 105, borderRadius: 53, backgroundColor: colors.amber, position: 'absolute', top: 19, right: -12 },
  bookShape: { width: 77, height: 77, borderRadius: 20, backgroundColor: colors.accentSurfaceLight, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }], elevation: 5 }, artNote: { backgroundColor: colors.coral, paddingHorizontal: 8, paddingVertical: 6, transform: [{ rotate: '7deg' }], position: 'absolute', bottom: 26, left: -5, borderRadius: 4 }, artNoteText: { color: colors.forestDeep, fontSize: 8, lineHeight: 9, fontWeight: '900' }, artSpark: { position: 'absolute', top: 10, left: 7 },
  focusCard: { backgroundColor: colors.paper, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 15, marginTop: 14 }, focusHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 }, focusIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' }, focusHeading: { flex: 1, gap: 3 }, focusEyebrow: { color: colors.muted, fontSize: 8, letterSpacing: 1, fontWeight: '900' }, focusTitle: { color: colors.ink, fontSize: 15, fontWeight: '800' }, progressValue: { color: colors.forest, fontSize: 13, fontWeight: '900' }, progressTrack: { height: 5, backgroundColor: colors.line, borderRadius: 3, marginTop: 13, overflow: 'hidden' }, progressFill: { height: 5, backgroundColor: colors.forest, borderRadius: 3 }, focusDetails: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 12 }, focusDetail: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' }, focusDetailText: { color: colors.muted, fontSize: 10, fontWeight: '700', flexShrink: 1 }, priceTag: { color: colors.forest, fontSize: 10, fontWeight: '800', backgroundColor: colors.mint, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 7 }, editPlan: { borderTopWidth: 1, borderTopColor: colors.line, marginTop: 13, paddingTop: 11, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, editPlanText: { color: colors.forest, fontSize: 11, fontWeight: '800' },
  quickSection: { marginTop: 23 }, quickTitle: { color: colors.ink, fontFamily: 'Georgia', fontSize: 19, fontWeight: '700', marginBottom: 12 }, quickRow: { flexDirection: 'row', gap: 10 }, quickAction: { flex: 1, minHeight: 112, backgroundColor: colors.mint, borderRadius: 15, padding: 13, justifyContent: 'space-between' }, requestsAction: { backgroundColor: colors.accentSurface }, quickIcon: { width: 31, height: 31, borderRadius: 9, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' }, requestIcon: { backgroundColor: colors.accentSurfaceLight }, quickActionTitle: { color: colors.ink, fontSize: 12, fontWeight: '800', marginTop: 10 }, quickActionBody: { color: colors.muted, fontSize: 9, marginTop: 3 }, requestCountBadge: { position: 'absolute', top: 12, right: 12, minWidth: 22, height: 22, paddingHorizontal: 5, borderRadius: 11, backgroundColor: colors.coral, alignItems: 'center', justifyContent: 'center' }, requestCountText: { color: colors.paper, fontSize: 10, fontWeight: '900' },
  matchStrip: { flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 15, backgroundColor: colors.mint }, matchTextWrap: { flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 }, matchNumber: { fontFamily: 'Georgia', fontSize: 26, fontWeight: '700', color: colors.forest }, matchCaption: { fontSize: 10, lineHeight: 14, color: colors.ink, fontWeight: '700' }, avatarStack: { flexDirection: 'row', alignItems: 'center', marginRight: 10 }, matchArrow: { height: 30, width: 30, backgroundColor: colors.paper, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  section: { marginTop: 26 }, filters: { gap: 8, paddingBottom: 14 }, filter: { borderColor: colors.line, borderWidth: 1, backgroundColor: colors.paper, paddingHorizontal: 13, paddingVertical: 8, borderRadius: 9 }, activeFilter: { backgroundColor: colors.forest, borderColor: colors.forest }, filterText: { color: colors.muted, fontSize: 11, fontWeight: '700' }, activeFilterText: { color: colors.paper },
  tipRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.warmSurface, padding: 14, borderRadius: 15, marginTop: 8, gap: 11 }, tipIcon: { width: 35, height: 35, borderRadius: 11, backgroundColor: colors.warmSurfaceLight, justifyContent: 'center', alignItems: 'center' }, tipCopy: { flex: 1, gap: 3 }, tipTitle: { color: colors.ink, fontSize: 12, fontWeight: '800' }, tipBody: { color: colors.muted, fontSize: 10 }, emptyMatches: { color: colors.muted, padding: 15, fontSize: 13 },
}));