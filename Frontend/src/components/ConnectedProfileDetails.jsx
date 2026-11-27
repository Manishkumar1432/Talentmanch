import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { apiRequest, mapApiUser } from '../api';
import { colors } from '../theme';

export default function ConnectedProfileDetails({ personId }) {
  const [state, setState] = useState({ personId: '', loading: true, profile: null, error: '' });
  const currentState = state.personId === personId ? state : { loading: true, profile: null, error: '' };

  useEffect(() => {
    let active = true;
    setState({ personId, loading: true, profile: null, error: '' });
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
      {loading ? <ActivityIndicator color={colors.forest} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {profile ? <>
        <Text style={styles.section}>PERSONAL PROFILE</Text>
        <Text style={styles.label}>Qualification</Text><Text style={styles.value}>{profile.qualification || 'Not provided'}</Text>
        <Text style={styles.label}>Email</Text><Text style={styles.value}>{profile.email || 'Not provided'}</Text>
        <Text style={styles.label}>Mobile number</Text><Text style={styles.value}>{profile.phone || 'Not provided'}</Text>
        <Text style={styles.section}>LEARNING PROFILE</Text>
        <Text style={styles.label}>Subject</Text><Text style={styles.value}>{profile.subject || 'Not provided'}</Text>
        <Text style={styles.label}>Topics</Text><Text style={styles.value}>{profile.topics?.length ? profile.topics.join(', ') : 'Not provided'}</Text>
        <Text style={styles.label}>Availability</Text><Text style={styles.value}>{profile.availability || 'Not provided'}</Text>
        <Text style={styles.label}>{profile.role === 'student' ? 'Budget' : 'Fee'}</Text><Text style={styles.value}>{profile.budget || 'Not provided'}</Text>
        {profile.resume ? <><Text style={styles.label}>Resume</Text><Text style={styles.value}>{profile.resume}</Text></> : null}
      </> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  details: { marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: colors.canvas },
  section: { color: colors.forest, fontSize: 10, fontWeight: '900', letterSpacing: 0.8, marginTop: 8, marginBottom: 8 },
  label: { color: colors.muted, fontSize: 10, marginTop: 6 },
  value: { color: colors.ink, fontSize: 12, fontWeight: '700', marginTop: 2 },
  error: { color: '#B4533E', fontSize: 11 },
});
