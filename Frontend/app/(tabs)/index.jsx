import { useState } from 'react';
import { Image, ScrollView, StatusBar, StyleSheet, Text, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Bell, BookOpenCheck, CalendarClock, ChevronRight, ClipboardList, Search, Sparkles, Target } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar, Entrance, PersonCard, SectionTitle } from '../../src/components/ui';
import { useSession } from '../../src/context/SessionContext';
import { subjects } from '../../src/data/people';
import { usePeople } from '../../src/hooks/usePeople';
import { colors } from '../../src/theme';

export default function HomeScreen() {
  const { user } = useSession();
  const [selectedSubject, setSelectedSubject] = useState('All subjects');
  const firstName = typeof user?.name === 'string' ? user.name.trim().split(/\s+/)[0] : '';
  const isStudent = user.role === 'student';
  const { people: matches, loading } = usePeople(isStudent ? 'teacher' : 'student');
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase();
  const shownMatches = selectedSubject === 'All subjects' ? matches : matches.filter((person) => person.subject?.toLowerCase().includes(selectedSubject.toLowerCase().replace('maths', 'mathematics').replace('web dev', 'web')));
  const focusSteps = [user.subject, user.topics?.length, user.availability, user.budget || user.rate].filter(Boolean).length;
  const focusProgress = Math.round((focusSteps / 4) * 100);
  const priceLabel = isStudent ? user.budget : user.rate || user.budget;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Entrance style={styles.topBar}>
          <View>
            <View style={styles.brandRow}>
              <Image source={require('../../assets/talentmanch-logo.png')} style={styles.brandLogo} resizeMode="contain" />
              <Text style={styles.brandName}>Talentmanch</Text>
            </View>
            <Text style={styles.eyebrow}>{today}</Text>
            <Text style={styles.greeting}>Namaste{firstName ? `, ${firstName}` : ''} <Text style={styles.wave}>✦</Text></Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable style={styles.iconButton} onPress={() => router.push('/requests')} accessibilityLabel="Requests"><Bell size={19} color={colors.ink} /></Pressable>
            <Pressable onPress={() => router.push('/(tabs)/profile')}><Avatar person={user} size={42} /></Pressable>
          </View>
        </Entrance>

        <Entrance delay={60}>
          <View style={styles.hero}>
            <View style={styles.heroCopy}>
              <View style={styles.livePill}><Sparkles size={12} color={colors.lime} /><Text style={styles.liveText}>YOUR LEARNING CIRCLE</Text></View>
              <Text style={styles.heroTitle}>{isStudent ? 'A better way to\nlearn starts here.' : 'Your next great\nstudent is here.'}</Text>
              <Text style={styles.heroBody}>{isStudent ? 'Find a mentor who makes the hard things click.' : 'Meet motivated learners who match your expertise.'}</Text>
              <Pressable style={styles.heroButton} onPress={() => router.push(isStudent ? '/(tabs)/teachers' : '/(tabs)/students')}>
                <Text style={styles.heroButtonText}>{isStudent ? 'Find a mentor' : 'Meet learners'}</Text><ChevronRight size={16} color={colors.forestDeep} />
              </Pressable>
            </View>
            <View style={styles.heroArtwork}>
              <View style={styles.sunShape} />
              <View style={styles.bookShape}><BookOpenCheck size={31} color={colors.forestDeep} strokeWidth={1.7} /></View>
              <View style={styles.artNote}><Text style={styles.artNoteText}>GROW{ '\n' }TOGETHER</Text></View>
              <View style={styles.artSpark}><Sparkles size={15} color={colors.lime} /></View>
            </View>
          </View>
        </Entrance>

        <Entrance delay={100} style={styles.focusCard}>
          <View style={styles.focusHeader}>
            <View style={styles.focusIcon}><Target size={18} color={colors.forest} /></View>
            <View style={styles.focusHeading}><Text style={styles.focusEyebrow}>{isStudent ? 'LEARNING FOCUS' : 'TEACHING FOCUS'}</Text><Text style={styles.focusTitle}>{user.subject || 'Choose your subject'}</Text></View>
            <Text style={styles.progressValue}>{focusProgress}%</Text>
          </View>
          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${focusProgress}%` }]} /></View>
          <View style={styles.focusDetails}>
            <View style={styles.focusDetail}><ClipboardList size={14} color={colors.forest} /><Text style={styles.focusDetailText}>{user.topics?.length ? `${user.topics.length} topics` : 'Add topics'}</Text></View>
            <View style={styles.focusDetail}><CalendarClock size={14} color={colors.forest} /><Text style={styles.focusDetailText} numberOfLines={1}>{user.availability || 'Set your availability'}</Text></View>
            {priceLabel ? <Text style={styles.priceTag}>{priceLabel}</Text> : null}
          </View>
          <Pressable style={styles.editPlan} onPress={() => router.push('/requirement')}>
            <Text style={styles.editPlanText}>{focusProgress === 100 ? 'Update my plan' : 'Complete my plan'}</Text><ChevronRight size={15} color={colors.forest} />
          </Pressable>
        </Entrance>

        <Entrance delay={140} style={styles.quickSection}>
          <Text style={styles.quickTitle}>Quick access</Text>
          <View style={styles.quickRow}>
            <Pressable style={styles.quickAction} onPress={() => router.push(isStudent ? '/(tabs)/teachers' : '/(tabs)/students')}>
              <View style={styles.quickIcon}><Search size={17} color={colors.forest} /></View>
              <Text style={styles.quickActionTitle}>{isStudent ? 'Find a teacher' : 'Find a student'}</Text>
              <Text style={styles.quickActionBody}>{matches.length ? `${matches.length} profiles to explore` : 'Explore your community'}</Text>
            </Pressable>
            <Pressable style={[styles.quickAction, styles.requestsAction]} onPress={() => router.push('/requests')}>
              <View style={[styles.quickIcon, styles.requestIcon]}><Bell size={17} color="#A64F39" /></View>
              <Text style={styles.quickActionTitle}>My requests</Text>
              <Text style={styles.quickActionBody}>Check your connections</Text>
            </Pressable>
          </View>
        </Entrance>

        <Entrance delay={120} style={styles.matchStrip}>
          <View style={styles.matchTextWrap}><Text style={styles.matchNumber}>{String(matches.length).padStart(2, '0')}</Text><Text style={styles.matchCaption}>people in{ '\n' }your circle</Text></View>
          <View style={styles.avatarStack}>
            {matches.slice(0, 3).map((person, index) => <Avatar key={person.id} person={person} size={37} style={{ marginLeft: index ? -11 : 0, borderWidth: 2, borderColor: colors.canvas, zIndex: 3 - index }} />)}
          </View>
          <Pressable style={styles.matchArrow} onPress={() => router.push(isStudent ? '/(tabs)/teachers' : '/(tabs)/students')}><ChevronRight size={18} color={colors.forest} /></Pressable>
        </Entrance>

        <Entrance delay={180} style={styles.section}>
          <SectionTitle title={isStudent ? 'People you may like' : 'Learners near you'} action="See all" onPress={() => router.push(isStudent ? '/(tabs)/teachers' : '/(tabs)/students')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            {subjects.map((subject) => {
              const active = selectedSubject === subject;
              return <Pressable key={subject} onPress={() => setSelectedSubject(subject)} style={[styles.filter, active && styles.activeFilter]}><Text style={[styles.filterText, active && styles.activeFilterText]}>{subject}</Text></Pressable>;
            })}
          </ScrollView>
          {loading ? <Text style={styles.emptyMatches}>Finding your learning circle…</Text> : null}
          {shownMatches.slice(0, 2).map((person) => <PersonCard key={person.id} person={person} role={isStudent ? 'teacher' : 'student'} onPress={() => router.push(isStudent ? '/(tabs)/teachers' : '/(tabs)/students')} />)}
          {!loading && shownMatches.length === 0 ? <Text style={styles.emptyMatches}>No matches for this subject yet. Try another filter.</Text> : null}
        </Entrance>

        <Entrance delay={220} style={styles.tipRow}>
          <View style={styles.tipIcon}><Search size={18} color={colors.forest} /></View>
          <View style={styles.tipCopy}><Text style={styles.tipTitle}>Make your match more precise</Text><Text style={styles.tipBody}>Add your schedule and budget preferences.</Text></View>
          <Pressable onPress={() => router.push('/requirement')} hitSlop={8}><ChevronRight size={19} color={colors.forest} /></Pressable>
        </Entrance>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas }, content: { paddingHorizontal: 20, paddingBottom: 110 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 9, paddingBottom: 20 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }, brandLogo: { width: 26, height: 26, borderRadius: 6 }, brandName: { color: colors.forest, fontSize: 13, fontWeight: '900' },
  eyebrow: { color: colors.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1.1 },
  greeting: { color: colors.ink, fontFamily: 'Georgia', fontSize: 25, fontWeight: '700', marginTop: 5 }, wave: { color: '#ED9A54', fontFamily: 'System', fontSize: 20 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 }, iconButton: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 14, width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  hero: { minHeight: 235, backgroundColor: colors.forest, borderRadius: 22, overflow: 'hidden', flexDirection: 'row', padding: 20, position: 'relative' }, heroCopy: { flex: 1, zIndex: 2 },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.13)', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 7 }, liveText: { color: colors.lime, fontSize: 8, fontWeight: '900', letterSpacing: 0.7 },
  heroTitle: { color: colors.paper, fontFamily: 'Georgia', fontSize: 26, lineHeight: 30, fontWeight: '700', marginTop: 14 }, heroBody: { color: '#D4E2D8', fontSize: 11, lineHeight: 16, marginTop: 6, maxWidth: 190 },
  heroButton: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.lime, borderRadius: 10, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 10, marginTop: 14 }, heroButtonText: { color: colors.forestDeep, fontWeight: '800', fontSize: 11 },
  heroArtwork: { width: 115, alignItems: 'center', justifyContent: 'center', marginRight: -8 }, sunShape: { width: 105, height: 105, borderRadius: 53, backgroundColor: '#B8D778', position: 'absolute', top: 19, right: -12 },
  bookShape: { width: 77, height: 77, borderRadius: 20, backgroundColor: '#F5F1D9', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }], elevation: 5 }, artNote: { backgroundColor: colors.coral, paddingHorizontal: 8, paddingVertical: 6, transform: [{ rotate: '7deg' }], position: 'absolute', bottom: 26, left: -5, borderRadius: 4 }, artNoteText: { color: colors.forestDeep, fontSize: 8, lineHeight: 9, fontWeight: '900' }, artSpark: { position: 'absolute', top: 10, left: 7 },
  focusCard: { backgroundColor: colors.paper, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 15, marginTop: 14 }, focusHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 }, focusIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' }, focusHeading: { flex: 1, gap: 3 }, focusEyebrow: { color: colors.muted, fontSize: 8, letterSpacing: 1, fontWeight: '900' }, focusTitle: { color: colors.ink, fontSize: 15, fontWeight: '800' }, progressValue: { color: colors.forest, fontSize: 13, fontWeight: '900' }, progressTrack: { height: 5, backgroundColor: '#E9EEE8', borderRadius: 3, marginTop: 13, overflow: 'hidden' }, progressFill: { height: 5, backgroundColor: colors.forest, borderRadius: 3 }, focusDetails: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 12 }, focusDetail: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' }, focusDetailText: { color: colors.muted, fontSize: 10, fontWeight: '700', flexShrink: 1 }, priceTag: { color: colors.forest, fontSize: 10, fontWeight: '800', backgroundColor: '#E8F1E7', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 7 }, editPlan: { borderTopWidth: 1, borderTopColor: colors.line, marginTop: 13, paddingTop: 11, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, editPlanText: { color: colors.forest, fontSize: 11, fontWeight: '800' },
  quickSection: { marginTop: 23 }, quickTitle: { color: colors.ink, fontFamily: 'Georgia', fontSize: 19, fontWeight: '700', marginBottom: 12 }, quickRow: { flexDirection: 'row', gap: 10 }, quickAction: { flex: 1, minHeight: 112, backgroundColor: '#E8F1E7', borderRadius: 15, padding: 13, justifyContent: 'space-between' }, requestsAction: { backgroundColor: '#F7E9DC' }, quickIcon: { width: 31, height: 31, borderRadius: 9, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' }, requestIcon: { backgroundColor: '#FFF8F1' }, quickActionTitle: { color: colors.ink, fontSize: 12, fontWeight: '800', marginTop: 10 }, quickActionBody: { color: colors.muted, fontSize: 9, marginTop: 3 },
  matchStrip: { flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 15, backgroundColor: '#E8F1E7' }, matchTextWrap: { flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 }, matchNumber: { fontFamily: 'Georgia', fontSize: 26, fontWeight: '700', color: colors.forest }, matchCaption: { fontSize: 10, lineHeight: 14, color: colors.ink, fontWeight: '700' }, avatarStack: { flexDirection: 'row', alignItems: 'center', marginRight: 10 }, matchArrow: { height: 30, width: 30, backgroundColor: colors.paper, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  section: { marginTop: 26 }, filters: { gap: 8, paddingBottom: 14 }, filter: { borderColor: colors.line, borderWidth: 1, backgroundColor: colors.paper, paddingHorizontal: 13, paddingVertical: 8, borderRadius: 9 }, activeFilter: { backgroundColor: colors.forest, borderColor: colors.forest }, filterText: { color: colors.muted, fontSize: 11, fontWeight: '700' }, activeFilterText: { color: colors.paper },
  tipRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F3EAD7', padding: 14, borderRadius: 15, marginTop: 8, gap: 11 }, tipIcon: { width: 35, height: 35, borderRadius: 11, backgroundColor: '#FFF9EB', justifyContent: 'center', alignItems: 'center' }, tipCopy: { flex: 1, gap: 3 }, tipTitle: { color: colors.ink, fontSize: 12, fontWeight: '800' }, tipBody: { color: colors.muted, fontSize: 10 }, emptyMatches: { color: colors.muted, padding: 15, fontSize: 13 },
});