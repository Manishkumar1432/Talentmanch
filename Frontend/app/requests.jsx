import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ArrowDown, ArrowLeft, ArrowUpRight, Check, Clock3, MessageCircle, Sparkles, Users, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar, Entrance } from '../src/components/ui';
import ConnectedProfileDetails from '../src/components/ConnectedProfileDetails';
import { apiRequest } from '../src/api';
import { useSession } from '../src/context/SessionContext';
import { useAppTheme } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { colors, createThemedStyles } from '../src/theme';

export default function RequestsScreen() {
  useAppTheme();
  const { language, t } = useLanguage();
  const { user, isAuthenticated } = useSession();
  const [requests, setRequests] = useState([]);
  const [expandedRequestId, setExpandedRequestId] = useState('');
  const [expandedProfileId, setExpandedProfileId] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function closeScreen() {
    if (router.canGoBack()) router.back();
    else router.replace(isAuthenticated ? '/(tabs)' : '/signup');
  }

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setRequests([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const result = await apiRequest('/requests');
      setRequests(result.requests);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  async function updateRequest(request, status) {
    try {
      await apiRequest(`/requests/${request.id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await refresh();
    } catch (requestError) {
      Alert.alert(t('Request not updated'), t(requestError.message));
    }
  }

  function toggleProfile(personId) {
    setExpandedProfileId((current) => current === personId ? '' : personId);
  }

  function toggleRequest(requestId) {
    setExpandedRequestId((current) => current === requestId ? '' : requestId);
    setExpandedProfileId('');
  }

  function stopCardToggle(event) {
    event.stopPropagation();
  }

  const userId = String(user.id || user._id || '');
  const incomingPendingCount = requests.filter((request) => {
    const senderId = String(request.from?.id || request.from?._id || '');
    return request.status === 'pending' && senderId !== userId;
  }).length;
  const acceptedCount = requests.filter((request) => request.status === 'accepted').length;
  const visibleRequests = requests.filter((request) => filter === 'all' || request.status === filter);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={closeScreen} accessibilityLabel={t('Go back')}><ArrowLeft size={19} color={colors.ink} /></Pressable>
          <View style={styles.headingCopy}>
            <Text style={styles.eyebrow}>{t('YOUR LEARNING CIRCLE')}</Text>
            <Text style={styles.title}>{t('Requests')}</Text>
            <Text style={styles.subtitle}>{t('Good connections start with a hello.')}</Text>
          </View>
          <View style={styles.headerIcon}><Users size={20} color={colors.forest} /></View>
        </View>
        {isAuthenticated && !loading ? (
          <View style={styles.summaryCard}>
            <View style={styles.summaryTop}>
              <View style={styles.summaryIcon}><Sparkles size={17} color={colors.amber} /></View>
              <View style={styles.summaryCopy}><Text style={styles.summaryTitle}>{t('Your connections')}</Text><Text style={styles.summaryCaption}>{t('Stay close to your learning circle')}</Text></View>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.stat}><Text style={styles.statValue}>{incomingPendingCount}</Text><Text style={styles.statLabel}>{t('To review')}</Text></View>
              <View style={styles.statDivider} />
              <View style={styles.stat}><Text style={styles.statValue}>{acceptedCount}</Text><Text style={styles.statLabel}>{t('Connected')}</Text></View>
              <View style={styles.statDivider} />
              <View style={styles.stat}><Text style={styles.statValue}>{requests.length}</Text><Text style={styles.statLabel}>{t('All requests')}</Text></View>
            </View>
          </View>
        ) : null}
        {!isAuthenticated ? <View style={styles.empty}><View style={styles.emptyIcon}><Users size={25} color={colors.forest} /></View><Text style={styles.emptyTitle}>{t('Your circle is waiting')}</Text><Text style={styles.emptyCopy}>{t('Sign in to see and respond to connection requests.')}</Text><Pressable style={styles.signIn} onPress={() => router.push('/login')}><Text style={styles.signInText}>{t('Sign in')}</Text><ArrowUpRight size={15} color={colors.paper} /></Pressable></View> : null}
        {isAuthenticated && loading ? <View style={styles.loadingCard}><Clock3 size={18} color={colors.forest} /><Text style={styles.status}>{t('Loading your requests…')}</Text></View> : null}
        {isAuthenticated && !loading && requests.length > 0 ? (
          <View style={styles.listSection}>
            <View style={styles.sectionHeading}><View><Text style={styles.sectionTitle}>{t('Your activity')}</Text><Text style={styles.sectionCaption}>{t('Manage your learning connections')}</Text></View><Text style={styles.totalPill}>{t('{count} total', { count: requests.length })}</Text></View>
            <View style={styles.filters}>
              {[['all', 'All'], ['pending', 'Pending'], ['accepted', 'Connected']].map(([value, label]) => (
                <Pressable key={value} onPress={() => setFilter(value)} style={[styles.filterChip, filter === value && styles.filterChipActive]}>
                  <Text style={[styles.filterText, filter === value && styles.filterTextActive]}>{t(label)}</Text>
                  {value === 'pending' && incomingPendingCount > 0 ? <View style={styles.filterBadge}><Text style={styles.filterBadgeText}>{incomingPendingCount}</Text></View> : null}
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
        {isAuthenticated && !loading && requests.length === 0 ? <View style={styles.empty}><View style={styles.emptyIcon}><MessageCircle size={24} color={colors.forest} /></View><Text style={styles.emptyTitle}>{t('No requests just yet')}</Text><Text style={styles.emptyCopy}>{t('When someone wants to learn or teach with you, you’ll find it here.')}</Text><Pressable style={styles.explore} onPress={() => router.push(user.role === 'student' ? '/(tabs)/teachers' : '/(tabs)/students')}><Text style={styles.exploreText}>{t('Explore people')}</Text><ArrowUpRight size={15} color={colors.forest} /></Pressable></View> : null}
        {error ? <Text style={styles.error}>{t(error)}</Text> : null}
        {visibleRequests.map((request, index) => {
          const fromId = String(request.from?.id || request.from?._id || '');
          const outgoing = fromId === userId;
          const person = outgoing ? request.to : request.from;
          if (!person) return null;
          const personId = String(person.id || person._id || '');
          const avatar = { name: person.name, photo: person.photoUrl, initials: person.name?.slice(0, 2).toUpperCase(), color: colors.mint };
          const isExpanded = expandedRequestId === request.id;
          return <Entrance key={request.id} delay={index * 55} style={styles.cardEntrance}>
            <Pressable
              style={styles.requestCard}
              onPress={() => toggleRequest(request.id)}
              accessibilityRole="button"
              accessibilityState={{ expanded: isExpanded }}
            >
              <View style={styles.cardContent}>
                <View style={styles.requestAccent} />
                <View style={styles.cardTop}>
                  <View style={styles.avatarRing}><Avatar person={avatar} size={52} /></View>
                  <View style={styles.person}>
                    <Text style={styles.direction}>{t(outgoing ? 'REQUEST SENT' : 'NEW CONNECTION')}</Text>
                    <Text style={styles.personName}>{person.name}</Text>
                    <Text style={styles.personSubject}>{person.subject || t(person.role === 'teacher' ? 'Teacher' : 'Student')}</Text>
                  </View>
                  <View style={styles.cardIndicators}>
                    <Text style={[styles.statusPill, request.status === 'accepted' && styles.accepted, request.status === 'declined' && styles.declined]}>{t(request.status)}</Text>
                    <View style={[styles.expandIcon, isExpanded && styles.expandIconOpen]}><ArrowDown size={13} color={colors.forest} /></View>
                  </View>
                </View>
                {request.message ? <View style={styles.messageBox}><Text style={styles.message}>{request.message}</Text></View> : null}
                <View style={styles.requestFooter}>
                  <View><Text style={styles.dateLabel}>{t('REQUESTED')}</Text><Text style={styles.date}>{new Date(request.createdAt).toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN')}</Text></View>
                  {outgoing && request.status === 'pending' ? <View style={styles.waitingWrap}><Clock3 size={13} color={colors.noticeText} /><Text style={styles.waiting}>{t('Awaiting reply')}</Text></View> : null}
                </View>
                {!outgoing && request.status === 'pending' ? <View style={styles.pendingActions}><Pressable style={styles.decline} onPress={(event) => { stopCardToggle(event); updateRequest(request, 'declined'); }} accessibilityLabel={t('Decline request')}><X size={17} color={colors.danger} /></Pressable><Pressable style={styles.accept} onPress={(event) => { stopCardToggle(event); updateRequest(request, 'accepted'); }}><Check size={15} color={colors.paper} /><Text style={styles.acceptText}>{t('Accept request')}</Text></Pressable></View> : null}
                {request.status === 'accepted' && personId && isExpanded ? <>
                  <Pressable
                    style={styles.chatButton}
                    onPress={(event) => { stopCardToggle(event); router.push({ pathname: '/chat', params: { personId, personName: person.name } }); }}
                    accessibilityRole="button"
                  >
                    <MessageCircle size={16} color={colors.paper} />
                    <Text style={styles.chatButtonText}>{t('Chat with {name}', { name: person.name })}</Text>
                  </Pressable>
                  <Pressable style={styles.viewProfile} onPress={(event) => { stopCardToggle(event); toggleProfile(personId); }} accessibilityRole="button">
                    <Text style={styles.viewProfileText}>{t(expandedProfileId === personId ? 'Hide profile' : 'View profile and learning details')}</Text>
                    <ArrowDown size={14} color={colors.forest} style={expandedProfileId === personId ? styles.profileArrowOpen : undefined} />
                  </Pressable>
                  {expandedProfileId === personId ? <ConnectedProfileDetails personId={personId} /> : null}
                </> : null}
              </View>
            </Pressable>
          </Entrance>;
        })}
        {isAuthenticated && !loading && requests.length > 0 && visibleRequests.length === 0 ? (
          <View style={styles.filteredEmpty}>
            <Text style={styles.filteredEmptyTitle}>{t('Nothing here yet')}</Text>
            <Text style={styles.filteredEmptyCopy}>{t('Requests in this category will appear here.')}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 36 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  back: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, borderRadius: 14, borderWidth: 1, borderColor: colors.line },
  headingCopy: { flex: 1 },
  eyebrow: { color: colors.forest, fontSize: 9, fontWeight: '900', letterSpacing: 1.3, marginBottom: 3 },
  title: { color: colors.ink, fontFamily: 'Georgia', fontSize: 29, fontWeight: '700' },
  subtitle: { color: colors.muted, fontSize: 11, marginTop: 3 },
  headerIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  summaryCard: { backgroundColor: colors.forest, borderRadius: 20, padding: 17, marginBottom: 25, overflow: 'hidden' },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 18 },
  summaryIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  summaryCopy: { flex: 1 },
  summaryTitle: { color: colors.paper, fontSize: 15, fontWeight: '900' },
  summaryCaption: { color: '#DBE9F8', fontSize: 10, marginTop: 3 },
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)', paddingTop: 14 },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { color: colors.paper, fontSize: 21, fontWeight: '900' },
  statLabel: { color: '#DBE9F8', fontSize: 9, marginTop: 3 },
  statDivider: { width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.2)' },
  listSection: { marginBottom: 15 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  sectionTitle: { color: colors.ink, fontFamily: 'Georgia', fontSize: 20, fontWeight: '700' },
  sectionCaption: { color: colors.muted, fontSize: 10, marginTop: 4 },
  totalPill: { color: colors.forest, fontSize: 10, fontWeight: '800', backgroundColor: colors.mint, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 7 },
  filters: { flexDirection: 'row', gap: 8, paddingBottom: 3 },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 9 },
  filterChipActive: { backgroundColor: colors.forest, borderColor: colors.forest },
  filterText: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  filterTextActive: { color: colors.paper },
  filterBadge: { minWidth: 17, height: 17, borderRadius: 9, backgroundColor: colors.coral, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  filterBadgeText: { color: colors.paper, fontSize: 9, fontWeight: '900' },
  cardEntrance: { marginBottom: 13 },
  requestCard: { backgroundColor: colors.paper, borderRadius: 17, borderColor: colors.line, borderWidth: 1, overflow: 'hidden', shadowColor: colors.ink, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 2 },
  cardContent: { padding: 0 },
  requestAccent: { height: 4, backgroundColor: colors.mint, marginBottom: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 15 },
  avatarRing: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  person: { flex: 1, gap: 3 },
  cardIndicators: { alignItems: 'center', gap: 8 },
  expandIcon: { width: 25, height: 25, borderRadius: 9, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' },
  expandIconOpen: { transform: [{ rotate: '180deg' }], backgroundColor: colors.mint },
  direction: { color: colors.forest, fontSize: 8, fontWeight: '900', letterSpacing: 0.9 },
  personName: { color: colors.ink, fontWeight: '900', fontSize: 15 },
  personSubject: { color: colors.muted, fontSize: 10 },
  statusPill: { borderRadius: 8, backgroundColor: colors.noticeSurface, paddingHorizontal: 9, paddingVertical: 6, color: colors.noticeText, fontSize: 8, fontWeight: '900', textTransform: 'uppercase' },
  accepted: { backgroundColor: colors.mint, color: colors.forest },
  declined: { backgroundColor: colors.dangerSurface, color: colors.danger },
  messageBox: { backgroundColor: colors.canvas, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 10, marginHorizontal: 15, marginTop: 14 },
  message: { color: colors.ink, fontSize: 11, lineHeight: 17 },
  requestFooter: { borderTopColor: colors.line, borderTopWidth: 1, marginHorizontal: 15, marginTop: 13, paddingTop: 11, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateLabel: { color: colors.muted, fontSize: 8, fontWeight: '800', letterSpacing: 0.7 },
  date: { color: colors.ink, fontSize: 10, fontWeight: '700', marginTop: 3 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pendingActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, paddingHorizontal: 15, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.line },
  decline: { height: 39, width: 39, borderRadius: 12, backgroundColor: colors.dangerSurface, alignItems: 'center', justifyContent: 'center' },
  accept: { height: 39, borderRadius: 12, backgroundColor: colors.forest, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13 },
  acceptText: { color: colors.paper, fontSize: 10, fontWeight: '800' },
  waitingWrap: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.noticeSurface, borderRadius: 9, paddingHorizontal: 9, paddingVertical: 7 },
  waiting: { color: colors.noticeText, fontSize: 9, fontWeight: '800' },
  chatButton: { marginHorizontal: 15, marginTop: 12, height: 44, borderRadius: 12, backgroundColor: colors.forest, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, shadowColor: colors.forest, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.16, shadowRadius: 5, elevation: 2 },
  chatButtonText: { color: colors.paper, fontSize: 11, fontWeight: '800' },
  viewProfile: { marginHorizontal: 15, marginTop: 9, marginBottom: 14, paddingHorizontal: 11, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.mint, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  viewProfileText: { color: colors.forest, fontSize: 10, fontWeight: '800' },
  profileArrowOpen: { transform: [{ rotate: '180deg' }] },
  empty: { marginTop: 38, alignItems: 'center', backgroundColor: colors.paper, borderRadius: 20, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 25, paddingVertical: 28 },
  emptyIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: colors.ink, fontFamily: 'Georgia', fontSize: 20, fontWeight: '700', marginTop: 14 },
  emptyCopy: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 7, maxWidth: 270 },
  signIn: { backgroundColor: colors.forest, borderRadius: 11, paddingHorizontal: 18, paddingVertical: 11, marginTop: 17, flexDirection: 'row', alignItems: 'center', gap: 7 },
  signInText: { color: colors.paper, fontSize: 11, fontWeight: '800' },
  explore: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 17, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.mint },
  exploreText: { color: colors.forest, fontSize: 11, fontWeight: '800' },
  loadingCard: { marginTop: 20, padding: 20, borderRadius: 15, backgroundColor: colors.paper, alignItems: 'center', gap: 8 },
  status: { color: colors.muted, textAlign: 'center', fontSize: 11 },
  error: { color: colors.error, textAlign: 'center', marginVertical: 15, fontSize: 12 },
  filteredEmpty: { backgroundColor: colors.paper, borderRadius: 15, borderWidth: 1, borderColor: colors.line, alignItems: 'center', padding: 24, marginTop: 3 },
  filteredEmptyTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  filteredEmptyCopy: { color: colors.muted, fontSize: 10, marginTop: 5, textAlign: 'center' },
}));