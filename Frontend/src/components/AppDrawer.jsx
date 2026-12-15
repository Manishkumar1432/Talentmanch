import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Animated, Dimensions, Linking, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { BookOpen, ChevronRight, ClipboardList, GraduationCap, LockKeyhole, LogOut, Moon, Pencil, Settings, ShieldCheck, Sun, Users, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from './ui';
import { useSession } from '../context/SessionContext';
import { useAppTheme } from '../context/ThemeContext';
import { colors, createThemedStyles } from '../theme';

function DrawerItem({ Icon, label, detail, onPress, accent = false }) {
  return (
    <Pressable style={styles.item} onPress={onPress} accessibilityRole="button">
      <View style={[styles.itemIcon, accent && styles.itemIconAccent]}>
        <Icon size={17} color={accent ? colors.coral : colors.forest} />
      </View>
      <View style={styles.itemCopy}>
        <Text style={styles.itemLabel}>{label}</Text>
        {detail ? <Text style={styles.itemDetail}>{detail}</Text> : null}
      </View>
      <ChevronRight size={16} color={colors.muted} />
    </Pressable>
  );
}

export default function AppDrawer({ visible, onClose }) {
  const { user, logout } = useSession();
  const { mode, setMode } = useAppTheme();
  const panelWidth = Math.min(Dimensions.get('window').width * 0.86, 350);
  const [translateX] = useState(() => new Animated.Value(-panelWidth));
  const [scrimOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!visible) return undefined;
    translateX.setValue(-panelWidth);
    scrimOpacity.setValue(0);
    Animated.parallel([
      Animated.timing(translateX, { toValue: 0, duration: 260, useNativeDriver: true }),
      Animated.timing(scrimOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
    return undefined;
  }, [panelWidth, scrimOpacity, translateX, visible]);

  const closeDrawer = useCallback((direction = 'left') => {
    Animated.parallel([
      Animated.timing(translateX, { toValue: direction === 'right' ? panelWidth : -panelWidth, duration: 190, useNativeDriver: true }),
      Animated.timing(scrimOpacity, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (finished) onClose();
    });
  }, [onClose, panelWidth, scrimOpacity, translateX]);

  const closeSwipeResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) => (
      visible && dx < -35 && Math.abs(dx) > Math.abs(dy) * 1.2
    ),
    onPanResponderRelease: (_, { dx }) => {
      if (dx < -70) closeDrawer('left');
    },
  }), [closeDrawer, visible]);

  function navigate(path) {
    closeDrawer();
    setTimeout(() => router.push(path), 200);
  }

  async function openPrivacyPolicy() {
    closeDrawer();
    try {
      await Linking.openURL('https://talentmanch-privacy-policy.onrender.com');
    } catch {
      Alert.alert('Unable to open link', 'Please try again later.');
    }
  }

  async function signOut() {
    await logout();
    closeDrawer();
    setTimeout(() => router.replace('/login'), 200);
  }

  async function selectMode(nextMode) {
    try {
      await setMode(nextMode);
    } catch {
      Alert.alert('Appearance not updated', 'Could not save your preference. Please try again.');
    }
  }

  const explorePath = user.role === 'student' ? '/(tabs)/teachers' : '/(tabs)/students';

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={closeDrawer}>
      <View style={styles.modal}>
        <Animated.View pointerEvents="none" style={[styles.scrim, { opacity: scrimOpacity }]} />
        <Pressable style={StyleSheet.absoluteFill} onPress={closeDrawer} accessibilityLabel="Close menu" />
        <Animated.View {...closeSwipeResponder.panHandlers} style={[styles.panel, { width: panelWidth, transform: [{ translateX }] }]}>
          <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
            <View style={styles.topRow}>
              <View style={styles.brandMark}><BookOpen size={18} color={colors.paper} /></View>
              <Text style={styles.brandName}>Talentmanch</Text>
              <Pressable style={styles.closeButton} onPress={closeDrawer} accessibilityLabel="Close menu">
                <X size={18} color={colors.ink} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
              <View style={styles.profileCard}>
                <View style={styles.profileTop}>
                  <Avatar person={user} size={56} style={styles.avatar} />
                  <View style={styles.profileCopy}>
                    <Text style={styles.name} numberOfLines={1}>{user.name || 'Welcome'}</Text>
                    <Text style={styles.role}>{user.role === 'student' ? 'STUDENT' : 'TEACHER'}</Text>
                  </View>
                </View>
                <Text style={styles.profileHint}>{user.subject || 'Build your learning profile and connect with your community.'}</Text>
                <Pressable style={styles.profileButton} onPress={() => navigate('/(tabs)/profile')}>
                  <Text style={styles.profileButtonText}>View profile</Text>
                  <ChevronRight size={15} color={colors.forest} />
                </Pressable>
              </View>

              <Text style={styles.sectionLabel}>YOUR SPACE</Text>
              <View style={styles.group}>
                <DrawerItem Icon={Pencil} label="Edit profile" detail="Personal and contact details" onPress={() => navigate('/edit-profile')} />
                <View style={styles.separator} />
                <DrawerItem Icon={BookOpen} label="Learning plan" detail="Subjects, schedule and goals" onPress={() => navigate('/requirement')} />
                <View style={styles.separator} />
                <DrawerItem Icon={ClipboardList} label="My requests" detail="Manage your connections" onPress={() => navigate('/(tabs)/requests')} accent />
              </View>

              <Text style={styles.sectionLabel}>DISCOVER</Text>
              <View style={styles.group}>
                <DrawerItem Icon={Users} label="Find people" detail={user.role === 'student' ? 'Explore teachers' : 'Explore students'} onPress={() => navigate(explorePath)} />
              </View>

              <View style={styles.settingsHeading}>
                <Text style={styles.sectionLabel}>SETTINGS</Text>
                <Settings size={14} color={colors.muted} />
              </View>
              <View style={styles.modePicker}>
                {[{ value: 'light', label: 'Light', Icon: Sun }, { value: 'dark', label: 'Dark', Icon: Moon }].map(({ value, label, Icon }) => {
                  const selected = mode === value;
                  return (
                    <Pressable
                      key={value}
                      style={[styles.modeOption, selected && styles.modeOptionSelected]}
                      onPress={() => selectMode(value)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                    >
                      <Icon size={16} color={selected ? colors.paper : colors.muted} />
                      <Text style={[styles.modeLabel, selected && styles.modeLabelSelected]}>{label} mode</Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.group}>
                <DrawerItem Icon={LockKeyhole} label="Change password" onPress={() => navigate('/change-password')} />
                <View style={styles.separator} />
                <DrawerItem Icon={ShieldCheck} label="Privacy policy" onPress={openPrivacyPolicy} />
              </View>
              <View style={styles.noteCard}>
                <View style={styles.noteIcon}><GraduationCap size={17} color={colors.coral} /></View>
                <View style={styles.noteCopy}>
                  <Text style={styles.noteTitle}>Learn. Share. Grow.</Text>
                  <Text style={styles.noteDetail}>Your next great connection starts here.</Text>
                </View>
              </View>
            </ScrollView>
            <Pressable style={styles.signOut} onPress={signOut}>
              <LogOut size={17} color={colors.coral} />
              <Text style={styles.signOutText}>Sign out</Text>
              <ChevronRight size={16} color={colors.muted} />
            </Pressable>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  modal: { flex: 1, flexDirection: 'row' },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(11,46,89,0.42)' },
  panel: { height: '100%', backgroundColor: colors.canvas, borderTopRightRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden', shadowColor: colors.ink, shadowOffset: { width: 5, height: 0 }, shadowOpacity: 0.18, shadowRadius: 20, elevation: 18 },
  safe: { flex: 1 },
  topRow: { height: 62, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 19, gap: 9 },
  brandMark: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center' },
  brandName: { flex: 1, color: colors.ink, fontSize: 14, fontWeight: '900' },
  closeButton: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  content: { paddingHorizontal: 17, paddingTop: 8, paddingBottom: 15 },
  profileCard: { padding: 15, backgroundColor: colors.forest, borderRadius: 19, marginBottom: 23, overflow: 'hidden' },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  avatar: { borderWidth: 2, borderColor: colors.paper },
  profileCopy: { flex: 1 },
  name: { color: colors.paper, fontSize: 16, fontWeight: '900' },
  role: { alignSelf: 'flex-start', color: colors.forestDeep, backgroundColor: colors.amber, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 4, marginTop: 5, fontSize: 8, fontWeight: '900', letterSpacing: 0.7 },
  profileHint: { color: '#DCE9F9', fontSize: 10, lineHeight: 15, marginTop: 12 },
  profileButton: { height: 37, backgroundColor: colors.paper, borderRadius: 10, marginTop: 13, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  profileButtonText: { color: colors.forest, fontSize: 10, fontWeight: '900' },
  sectionLabel: { color: colors.muted, fontSize: 9, fontWeight: '900', letterSpacing: 1, marginBottom: 9 },
  group: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 15, paddingHorizontal: 10, marginBottom: 18 },
  item: { minHeight: 57, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 },
  itemIcon: { width: 33, height: 33, borderRadius: 10, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  itemIconAccent: { backgroundColor: colors.accentSurface },
  itemCopy: { flex: 1 },
  itemLabel: { color: colors.ink, fontSize: 11, fontWeight: '800' },
  itemDetail: { color: colors.muted, fontSize: 8, marginTop: 3 },
  separator: { height: 1, backgroundColor: colors.line, marginLeft: 43 },
  settingsHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modePicker: { flexDirection: 'row', padding: 4, backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1, borderRadius: 13, marginBottom: 13 },
  modeOption: { flex: 1, minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 9 },
  modeOptionSelected: { backgroundColor: colors.forest },
  modeLabel: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  modeLabelSelected: { color: colors.paper },
  noteCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginTop: 1, borderRadius: 14, backgroundColor: colors.warmSurface, borderWidth: 1, borderColor: colors.warmSurfaceBorder },
  noteIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  noteCopy: { flex: 1 },
  noteTitle: { color: colors.ink, fontSize: 10, fontWeight: '900' },
  noteDetail: { color: colors.muted, fontSize: 8, marginTop: 3 },
  signOut: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 22, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.paper },
  signOutText: { flex: 1, color: colors.ink, fontSize: 12, fontWeight: '800' },
}));
