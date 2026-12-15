import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { BadgeCheck, BookOpen, CalendarDays, FileText, GraduationCap, IndianRupee, UserRound } from 'lucide-react-native';
import { apiRequest, mapApiUser } from '../api';
import { colors, createThemedStyles } from '../theme';

function DetailTile({ Icon, label, value, wide = false }) {
  return (
    <View style={[styles.tile, wide && styles.wideTile]}>
      <View style={styles.tileIcon}><Icon size={15} color={colors.forest} /></View>
      <View style={styles.tileCopy}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value || 'Not provided'}</Text>
      </View>
    </View>
  );
}

export default function ConnectedProfileDetails({ personId }) {
  const [state, setState] = useState({ personId: '', loading: true, profile: null, error: '' });
  const currentState = state.personId === personId ? state : { loading: true, profile: null, error: '' };

  useEffect(() => {
    let active = true;
    apiRequest(`/people/${encodeURIComponent(personId)}`)
      .then((result) => {
        if (active) setState({ personId, loading: false, profile: mapApiUser(result.user), error: '' });
      })
      .catch((requestError) => {
        if (active) setState({ personId, loading: false, profile: null, error: requestError.message });
      });
    return () => { active = false; };
  }, [personId]);

  const { loading, profile, error } = currentState;
  return (
    <View style={styles.details}>
      <View style={styles.detailsHeader}>
        <View style={styles.profileIcon}><UserRound size={17} color={colors.forest} /></View>
        <View style={styles.headerCopy}>
          <Text style={styles.heading}>Connection profile</Text>
          <Text style={styles.subheading}>A little more about your learning partner</Text>
        </View>
        <View style={styles.connectedBadge}><BadgeCheck size={13} color={colors.forest} /><Text style={styles.connectedText}>Connected</Text></View>
      </View>
      {loading ? <View style={styles.loading}><ActivityIndicator color={colors.forest} /><Text style={styles.loadingText}>Loading profile details…</Text></View> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {profile ? <>
        <Text style={styles.section}>PERSONAL</Text>
        <DetailTile Icon={GraduationCap} label="Qualification" value={profile.qualification} wide />
        <Text style={styles.section}>LEARNING DETAILS</Text>
        <View style={styles.tileGrid}>
          <DetailTile Icon={BookOpen} label="Subject" value={profile.subject} />
          <DetailTile Icon={IndianRupee} label={profile.role === 'student' ? 'Budget' : 'Hourly fee'} value={profile.budget} />
          <DetailTile Icon={CalendarDays} label="Availability" value={profile.availability} wide />
          <DetailTile Icon={FileText} label="Topics" value={profile.topics?.length ? profile.topics.join(', ') : ''} wide />
          {profile.resume ? <DetailTile Icon={FileText} label="Resume" value={profile.resume} wide /> : null}
        </View>
      </> : null}
    </View>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  details: { marginHorizontal: 15, marginTop: 2, marginBottom: 15, padding: 14, borderRadius: 15, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.line },
  detailsHeader: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  profileIcon: { width: 35, height: 35, borderRadius: 12, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  headerCopy: { flex: 1 },
  heading: { color: colors.ink, fontSize: 12, fontWeight: '900' },
  subheading: { color: colors.muted, fontSize: 9, marginTop: 3 },
  connectedBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 5, borderRadius: 8, backgroundColor: colors.mint },
  connectedText: { color: colors.forest, fontSize: 8, fontWeight: '900' },
  section: { color: colors.forest, fontSize: 8, fontWeight: '900', letterSpacing: 1, marginTop: 13, marginBottom: 7 },
  tileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { flex: 1, minWidth: '46%', flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 10, borderRadius: 11, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  wideTile: { flexBasis: '100%' },
  tileIcon: { width: 27, height: 27, borderRadius: 9, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  tileCopy: { flex: 1 },
  label: { color: colors.muted, fontSize: 9, fontWeight: '600' },
  value: { color: colors.ink, fontSize: 11, fontWeight: '800', lineHeight: 16, marginTop: 3 },
  loading: { alignItems: 'center', paddingVertical: 20, gap: 8 },
  loadingText: { color: colors.muted, fontSize: 10 },
  error: { color: colors.error, fontSize: 10, marginTop: 12 },
}));
