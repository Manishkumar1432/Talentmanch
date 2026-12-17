import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowUpRight, BookOpen, CalendarDays, ChevronRight, FileText, IndianRupee, LogOut, MapPin, Pencil, Phone, Mail, GraduationCap } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar, Entrance } from '../../src/components/ui';
import { useSession } from '../../src/context/SessionContext';
import { useAppTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { colors, createThemedStyles } from '../../src/theme';

export default function ProfileScreen() {
  useAppTheme();
  const { t } = useLanguage();
  const { user, logout } = useSession();
  const address = user.address;
  const addressItems = [
    { label: 'Home town / City', value: address?.town },
    { label: 'District', value: address?.district },
    { label: 'State', value: address?.state },
    { label: 'PIN code', value: address?.pincode },
    { label: 'Landmark', value: address?.landmark },
  ];
  const hasAddress = addressItems.some(({ value }) => value);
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
          <View style={styles.header}><Text style={styles.heading}>{t('Your profile')}</Text><Pressable style={styles.editIcon} onPress={() => router.push('/edit-profile')} accessibilityLabel={t('Edit personal profile')}><Pencil size={17} color={colors.forest} /></Pressable></View>
          <View style={styles.profileHero}>
            <Avatar person={user} size={76} style={styles.heroAvatar} />
            <View style={styles.identity}><Text style={styles.name}>{user.name}</Text><Text style={styles.role}>{t(user.role === 'student' ? 'STUDENT' : 'TEACHER')} · {user.qualification}</Text></View>
            <Pressable onPress={() => router.push('/edit-profile')} accessibilityLabel={t('Edit personal profile')}><ArrowUpRight size={18} color={colors.forest} /></Pressable>
          </View>
          <Text style={styles.sectionLabel}>{t('PERSONAL DETAILS')}</Text>
          <View style={styles.detailsBox}>{items.slice(0, 3).map(({ icon: Icon, label, value }) => <View style={styles.detail} key={label}><View style={styles.detailIcon}><Icon size={16} color={colors.forest} /></View><View style={styles.detailCopy}><Text style={styles.label}>{t(label)}</Text><Text style={styles.value}>{value}</Text></View></View>)}</View>
          <Text style={styles.sectionLabel}>{t('ADDRESS')}</Text>
          <Pressable
            style={styles.detailsBox}
            onPress={() => router.push('/address')}
            accessibilityRole="button"
            accessibilityLabel={t(hasAddress ? 'Edit address' : 'Add address')}
          >
            {addressItems.map(({ label, value }, index) => (
              <View style={styles.detail} key={label}>
                <View style={styles.detailIcon}><MapPin size={16} color={colors.forest} /></View>
                <View style={styles.detailCopy}>
                  <Text style={styles.label}>{t(label)}</Text>
                  <Text style={styles.value}>{value || t('Not added')}</Text>
                </View>
                {index === 0 ? <Pencil size={16} color={colors.forest} /> : null}
              </View>
            ))}
          </Pressable>
          <Pressable style={styles.editButton} onPress={() => router.push('/address')}>
            <Pencil size={16} color={colors.forest} />
            <Text style={styles.editText}>{t('Edit Address')}</Text>
          </Pressable>
          <Text style={styles.sectionLabel}>{t('LEARNING PROFILE')}</Text>
          <View style={styles.detailsBox}>{items.slice(3).map(({ icon: Icon, label, value }) => <View style={styles.detail} key={label}><View style={styles.detailIcon}><Icon size={16} color={colors.forest} /></View><View style={styles.detailCopy}><Text style={styles.label}>{t(label)}</Text><Text style={styles.value}>{value}</Text></View></View>)}
            <View style={styles.detail}><View style={styles.detailIcon}><FileText size={16} color={colors.forest} /></View><View style={styles.detailCopy}><Text style={styles.label}>{t('Resume')}</Text><Text style={styles.value}>{user.resume || t('No resume added')}</Text></View><ChevronRight size={17} color={colors.muted} /></View>
          </View>
          <Pressable style={styles.editButton} onPress={() => router.push('/requirement')}><Pencil size={16} color={colors.forest} /><Text style={styles.editText}>{t('Edit Learning Profile')}</Text></Pressable>
          <Pressable style={styles.settingsRow} onPress={async () => { await logout(); router.replace('/login'); }}><View style={styles.settingsIcon}><LogOut size={16} color={colors.coral} /></View><Text style={styles.logoutText}>{t('Log out')}</Text><ChevronRight size={17} color={colors.muted} /></Pressable>
        </Entrance>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.canvas }, content: { padding: 20, paddingBottom: 30 }, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginBottom: 20 }, heading: { color: colors.ink, fontFamily: 'Georgia', fontSize: 30, fontWeight: '700' }, editIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' }, profileHero: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.mint, padding: 17, borderRadius: 18, gap: 13 }, heroAvatar: { borderWidth: 3, borderColor: colors.paper }, identity: { flex: 1, gap: 5 }, name: { color: colors.ink, fontSize: 19, fontFamily: 'Georgia', fontWeight: '700' }, role: { color: colors.forest, fontSize: 9, letterSpacing: 0.7, fontWeight: '800' }, sectionLabel: { color: colors.muted, fontSize: 9, letterSpacing: 1.2, fontWeight: '900', marginTop: 24, marginBottom: 9 }, detailsBox: { backgroundColor: colors.paper, borderRadius: 16, paddingHorizontal: 15, borderWidth: 1, borderColor: colors.line }, detail: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 13, borderBottomColor: colors.line, borderBottomWidth: 1 }, detailIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.canvas, justifyContent: 'center', alignItems: 'center' }, detailCopy: { flex: 1, gap: 3 }, label: { color: colors.muted, fontSize: 10 }, value: { color: colors.ink, fontSize: 13, fontWeight: '700' }, editButton: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, height: 48, backgroundColor: colors.mint, marginTop: 18, borderRadius: 12 }, editText: { color: colors.forest, fontWeight: '800', fontSize: 13 }, settingsRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 19 }, settingsIcon: { backgroundColor: colors.accentSurface, width: 33, height: 33, borderRadius: 10, justifyContent: 'center', alignItems: 'center' }, logoutText: { flex: 1, color: colors.coral, fontWeight: '700', fontSize: 13 } }));