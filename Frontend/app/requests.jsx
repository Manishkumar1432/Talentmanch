import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ArrowLeft, Check, Clock3, MessageCircle, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar, Entrance } from '../src/components/ui';
import ConnectedProfileDetails from '../src/components/ConnectedProfileDetails';
import { apiRequest } from '../src/api';
import { useSession } from '../src/context/SessionContext';
import { colors } from '../src/theme';

export default function RequestsScreen() {
  const { user, isAuthenticated } = useSession();
  const [requests, setRequests] = useState([]);
  const [expandedProfileId, setExpandedProfileId] = useState('');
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
      Alert.alert('Request not updated', requestError.message);
    }
  }

  function toggleProfile(personId) {
    setExpandedProfileId((current) => current === personId ? '' : personId);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}><Pressable style={styles.back} onPress={closeScreen}><ArrowLeft size={19} color={colors.ink} /></Pressable><View style={styles.headingCopy}><Text style={styles.title}>Your requests</Text><Text style={styles.subtitle}>Learning connections, all in one place.</Text></View></View>
        {!isAuthenticated ? <View style={styles.empty}><Clock3 size={25} color={colors.forest} /><Text style={styles.emptyTitle}>Your circle is waiting</Text><Text style={styles.emptyCopy}>Sign in to see and respond to connection requests.</Text><Pressable style={styles.signIn} onPress={() => router.push('/login')}><Text style={styles.signInText}>Sign in</Text></Pressable></View> : null}
        {isAuthenticated && loading ? <Text style={styles.status}>Loading your requests…</Text> : null}
        {isAuthenticated && !loading && requests.length === 0 ? <View style={styles.empty}><Clock3 size={25} color={colors.forest} /><Text style={styles.emptyTitle}>No requests just yet</Text><Text style={styles.emptyCopy}>When someone wants to learn or teach with you, you’ll find it here.</Text></View> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {requests.map((request, index) => {
          const fromId = String(request.from?.id || request.from?._id || '');
          const outgoing = fromId === String(user.id || user._id || '');
          const person = outgoing ? request.to : request.from;
          if (!person) return null;
          const personId = String(person.id || person._id || '');
          const avatar = { name: person.name, photo: person.photoUrl, initials: person.name?.slice(0, 2).toUpperCase(), color: colors.mint };
          return <Entrance key={request.id} delay={index * 55} style={styles.requestCard}>
            <View style={styles.cardTop}><Avatar person={avatar} size={48} /><View style={styles.person}><Text style={styles.personName}>{person.name}</Text><Text style={styles.personSubject}>{person.subject || (person.role === 'teacher' ? 'Teacher' : 'Student')}</Text></View><Text style={[styles.statusPill, request.status === 'accepted' && styles.accepted, request.status === 'declined' && styles.declined]}>{request.status}</Text></View>
            {request.message ? <Text style={styles.message}>{request.message}</Text> : null}
            <View style={styles.requestFooter}><Text style={styles.date}>{new Date(request.createdAt).toLocaleDateString()}</Text>{!outgoing && request.status === 'pending' ? <View style={styles.actions}><Pressable style={styles.decline} onPress={() => updateRequest(request, 'declined')} accessibilityLabel="Decline request"><X size={16} color="#B45942" /></Pressable><Pressable style={styles.accept} onPress={() => updateRequest(request, 'accepted')}><Check size={15} color={colors.paper} /><Text style={styles.acceptText}>Accept</Text></Pressable></View> : null}{outgoing && request.status === 'pending' ? <Text style={styles.waiting}>Waiting for reply</Text> : null}</View>
            {request.status === 'accepted' && personId ? <>
              <Pressable
                style={styles.chatButton}
                onPress={() => router.push({ pathname: '/chat', params: { personId, personName: person.name } })}
                accessibilityRole="button"
              >
                <MessageCircle size={16} color={colors.paper} />
                <Text style={styles.chatButtonText}>Chat</Text>
              </Pressable>
              <Pressable style={styles.viewProfile} onPress={() => toggleProfile(personId)} accessibilityRole="button">
                <Text style={styles.viewProfileText}>{expandedProfileId === personId ? 'Hide profile' : 'View profile and learning details'}</Text>
              </Pressable>
              {expandedProfileId === personId ? <ConnectedProfileDetails personId={personId} /> : null}
            </> : null}
          </Entrance>;
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.canvas }, content: { padding: 20, paddingBottom: 28 }, header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8, marginBottom: 23 }, back: { width: 39, height: 39, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, borderRadius: 12, borderWidth: 1, borderColor: colors.line }, headingCopy: { flex: 1 }, title: { color: colors.ink, fontFamily: 'Georgia', fontSize: 26, fontWeight: '700' }, subtitle: { color: colors.muted, fontSize: 11, marginTop: 3 }, empty: { marginTop: 50, alignItems: 'center', paddingHorizontal: 24 }, emptyTitle: { color: colors.ink, fontFamily: 'Georgia', fontSize: 20, fontWeight: '700', marginTop: 13 }, emptyCopy: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 7, maxWidth: 270 }, signIn: { backgroundColor: colors.forest, borderRadius: 10, paddingHorizontal: 23, paddingVertical: 11, marginTop: 18 }, signInText: { color: colors.paper, fontSize: 12, fontWeight: '800' }, status: { color: colors.muted, textAlign: 'center', paddingTop: 40 }, error: { color: '#B4533E', textAlign: 'center', marginVertical: 15, fontSize: 12 }, requestCard: { backgroundColor: colors.paper, borderRadius: 16, borderColor: colors.line, borderWidth: 1, padding: 15, marginBottom: 11 }, cardTop: { flexDirection: 'row', alignItems: 'center', gap: 11 }, person: { flex: 1, gap: 4 }, personName: { color: colors.ink, fontWeight: '800', fontSize: 14 }, personSubject: { color: colors.muted, fontSize: 11 }, statusPill: { borderRadius: 7, backgroundColor: '#FFF3D8', paddingHorizontal: 8, paddingVertical: 5, color: '#876123', fontSize: 9, fontWeight: '900', textTransform: 'uppercase' }, accepted: { backgroundColor: colors.mint, color: colors.forest }, declined: { backgroundColor: '#F9E5DF', color: '#A54C39' }, message: { color: colors.ink, fontSize: 12, lineHeight: 18, marginTop: 13 }, requestFooter: { borderTopColor: colors.line, borderTopWidth: 1, marginTop: 13, paddingTop: 11, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, date: { color: colors.muted, fontSize: 10 }, actions: { flexDirection: 'row', gap: 8 }, decline: { height: 33, width: 36, borderRadius: 9, backgroundColor: '#F9E5DF', alignItems: 'center', justifyContent: 'center' }, accept: { height: 33, borderRadius: 9, backgroundColor: colors.forest, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11 }, acceptText: { color: colors.paper, fontSize: 11, fontWeight: '800' }, waiting: { color: colors.muted, fontSize: 10, fontWeight: '700' }, chatButton: { marginTop: 11, height: 42, borderRadius: 10, backgroundColor: colors.forest, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }, chatButtonText: { color: colors.paper, fontSize: 12, fontWeight: '800' }, viewProfile: { marginTop: 11, borderTopColor: colors.line, borderTopWidth: 1, paddingTop: 12 }, viewProfileText: { color: colors.forest, fontSize: 12, fontWeight: '800' } });