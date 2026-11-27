import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowUpRight, BookOpen, CalendarDays, ChevronRight, FileText, IndianRupee, LogOut, Pencil, Phone, Mail, GraduationCap } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar, Entrance } from '../../src/components/ui';
import { useSession } from '../../src/context/SessionContext';
import { colors } from '../../src/theme';

export default function ProfileScreen() {
  const { user, logout } = useSession();
  const openPrivacyPolicy = async () => {
    try {
      await Linking.openURL('https://talentmanch-privacy-policy.onrender.com');
    } catch {
      Alert.alert('Unable to open link', 'Please try again later.');
    }
  };
  const openDeleteAccountForm = async () => {
    try {
      await Linking.openURL('https://docs.google.com/forms/d/e/1FAIpQLScEd89Aa4MGEeTY2CxiFuRbJS8xrGv9YHWesM0yYCWPgPyqGA/viewform?usp=publish-editor');
    } catch {
      Alert.alert('Unable to open link', 'Please try again later.');
    }
  };
  const items = [
    { icon: Phone, label: 'Mobile number', value: user.phone },
    { icon: Mail, label: 'Email address', value: user.email },
    { icon: GraduationCap, label: 'Qualification', value: user.qualification },
    { icon: BookOpen, label: 'Subject', value: user.subject || 'Add your subject' },
    { icon: CalendarDays, label: 'Availability', value: user.availability || 'Add your preferred time' },
    { icon: IndianRupee, label: user.role === 'student' ? 'Your budget' : 'Your fee', value: user.budget || user.rate || 'Add your price range' },
  ];
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Entrance>
          <View style={styles.header}><Text style={styles.heading}>Your profile</Text><Pressable style={styles.editIcon} onPress={() => router.push('/edit-profile')} accessibilityLabel="Edit personal profile"><Pencil size={17} color={colors.forest} /></Pressable></View>
          <View style={styles.profileHero}>
            <Avatar person={user} size={76} style={styles.heroAvatar} />
            <View style={styles.identity}><Text style={styles.name}>{user.name}</Text><Text style={styles.role}>{user.role === 'student' ? 'STUDENT' : 'TEACHER'} · {user.qualification}</Text></View>
            <Pressable onPress={() => router.push('/edit-profile')} accessibilityLabel="Edit personal profile"><ArrowUpRight size={18} color={colors.forest} /></Pressable>
          </View>
          <Text style={styles.sectionLabel}>PERSONAL DETAILS</Text>
          <View style={styles.detailsBox}>{items.slice(0, 3).map(({ icon: Icon, label, value }) => <View style={styles.detail} key={label}><View style={styles.detailIcon}><Icon size={16} color={colors.forest} /></View><View style={styles.detailCopy}><Text style={styles.label}>{label}</Text><Text style={styles.value}>{value}</Text></View></View>)}</View>
          <Text style={styles.sectionLabel}>LEARNING PROFILE</Text>
          <View style={styles.detailsBox}>{items.slice(3).map(({ icon: Icon, label, value }) => <View style={styles.detail} key={label}><View style={styles.detailIcon}><Icon size={16} color={colors.forest} /></View><View style={styles.detailCopy}><Text style={styles.label}>{label}</Text><Text style={styles.value}>{value}</Text></View></View>)}
            <View style={styles.detail}><View style={styles.detailIcon}><FileText size={16} color={colors.forest} /></View><View style={styles.detailCopy}><Text style={styles.label}>Resume</Text><Text style={styles.value}>{user.resume || 'No resume added'}</Text></View><ChevronRight size={17} color={colors.muted} /></View>
          </View>
          <Pressable style={styles.editButton} onPress={() => router.push('/requirement')}><Pencil size={16} color={colors.forest} /><Text style={styles.editText}>Edit Learning Profile</Text></Pressable>
          <Pressable style={styles.settingsRow} onPress={async () => { await logout(); router.replace('/login'); }}><View style={styles.settingsIcon}><LogOut size={16} color="#B45942" /></View><Text style={styles.logoutText}>Log out</Text><ChevronRight size={17} color={colors.muted} /></Pressable>
          <Pressable style={styles.passwordRow} onPress={() => router.push('/change-password')}><Text style={styles.passwordText}>Change password</Text><ChevronRight size={17} color={colors.muted} /></Pressable>
          <Pressable style={styles.passwordRow} onPress={openPrivacyPolicy} accessibilityRole="link"><Text style={styles.passwordText}>Privacy Policy</Text><ArrowUpRight size={17} color={colors.muted} /></Pressable>
          <Pressable style={styles.passwordRow} onPress={openDeleteAccountForm} accessibilityRole="link"><Text style={styles.deleteAccountText}>Request account deletion</Text><ArrowUpRight size={17} color="#B45942" /></Pressable>
        </Entrance>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.canvas }, content: { padding: 20, paddingBottom: 30 }, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginBottom: 20 }, heading: { color: colors.ink, fontFamily: 'Georgia', fontSize: 30, fontWeight: '700' }, editIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' }, profileHero: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F1E7', padding: 17, borderRadius: 18, gap: 13 }, heroAvatar: { borderWidth: 3, borderColor: colors.paper }, identity: { flex: 1, gap: 5 }, name: { color: colors.ink, fontSize: 19, fontFamily: 'Georgia', fontWeight: '700' }, role: { color: colors.forest, fontSize: 9, letterSpacing: 0.7, fontWeight: '800' }, sectionLabel: { color: colors.muted, fontSize: 9, letterSpacing: 1.2, fontWeight: '900', marginTop: 24, marginBottom: 9 }, detailsBox: { backgroundColor: colors.paper, borderRadius: 16, paddingHorizontal: 15, borderWidth: 1, borderColor: colors.line }, detail: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 13, borderBottomColor: colors.line, borderBottomWidth: 1 }, detailIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.canvas, justifyContent: 'center', alignItems: 'center' }, detailCopy: { flex: 1, gap: 3 }, label: { color: colors.muted, fontSize: 10 }, value: { color: colors.ink, fontSize: 13, fontWeight: '700' }, editButton: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, height: 48, backgroundColor: colors.mint, marginTop: 18, borderRadius: 12 }, editText: { color: colors.forest, fontWeight: '800', fontSize: 13 }, settingsRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 19 }, settingsIcon: { backgroundColor: '#F9E5DF', width: 33, height: 33, borderRadius: 10, justifyContent: 'center', alignItems: 'center' }, logoutText: { flex: 1, color: '#B45942', fontWeight: '700', fontSize: 13 }, passwordRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, borderTopColor: colors.line, borderTopWidth: 1 }, passwordText: { color: colors.ink, fontSize: 13, fontWeight: '700' }, deleteAccountText: { flex: 1, color: '#B45942', fontSize: 13, fontWeight: '700' } });