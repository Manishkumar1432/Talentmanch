import { useEffect } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { BookOpenCheck, ChevronRight, GraduationCap, Sparkles } from 'lucide-react-native';
import { useSession } from '../src/context/SessionContext';
import { colors } from '../src/theme';

export default function WelcomeScreen() {
  const { authReady, isAuthenticated, hasRequirements } = useSession();
  useEffect(() => {
    if (authReady && isAuthenticated) router.replace(hasRequirements ? '/(tabs)' : '/requirement');
  }, [authReady, hasRequirements, isAuthenticated]);

  if (!authReady || isAuthenticated) return <View style={styles.loading}><Sparkles size={25} color={colors.forest} /></View>;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topLine}><View style={styles.logo}><BookOpenCheck size={20} color={colors.lime} /></View><Text style={styles.brand}>GuruSaathi</Text><Text style={styles.brandDot}>.</Text></View>
      <View style={styles.art}>
        <View style={styles.artDisc} />
        <View style={styles.book}><BookOpenCheck size={62} color={colors.forestDeep} strokeWidth={1.35} /></View>
        <View style={styles.note}><Text style={styles.noteText}>LEARN{ '\n' }TOGETHER</Text></View>
        <View style={styles.sparkOne}><Sparkles size={20} color={colors.coral} /></View>
        <View style={styles.sparkTwo}><GraduationCap size={25} color={colors.forest} /></View>
      </View>
      <View style={styles.copy}>
        <Text style={styles.eyebrow}>A COMMUNITY THAT GROWS WITH YOU</Text>
        <Text style={styles.title}>Find your person.{ '\n' }Learn your way.</Text>
        <Text style={styles.subtitle}>Meaningful learning begins when the right people meet.</Text>
        <Pressable style={styles.primary} onPress={() => router.push('/login')}><Text style={styles.primaryText}>Sign in</Text><ChevronRight size={18} color={colors.paper} /></Pressable>
        <Pressable style={styles.secondary} onPress={() => router.push('/signup')}><Text style={styles.secondaryText}>Create an account</Text></Pressable>
        <Pressable onPress={() => router.replace('/(tabs)')} style={styles.demo}><Text style={styles.demoText}>Explore the demo</Text></Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.canvas, paddingHorizontal: 26 }, loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas }, topLine: { flexDirection: 'row', alignItems: 'center', marginTop: 14 }, logo: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center' }, brand: { marginLeft: 9, color: colors.ink, fontFamily: 'Georgia', fontSize: 20, fontWeight: '700' }, brandDot: { color: colors.coral, fontFamily: 'Georgia', fontSize: 23, fontWeight: '700' }, art: { height: 270, marginTop: 12, alignItems: 'center', justifyContent: 'center' }, artDisc: { position: 'absolute', height: 225, width: 225, borderRadius: 112, backgroundColor: '#E5EEDD', right: 8, top: 18 }, book: { height: 147, width: 150, borderRadius: 34, backgroundColor: '#F5F1D9', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }], elevation: 5 }, note: { position: 'absolute', backgroundColor: colors.coral, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 5, left: 20, bottom: 32, transform: [{ rotate: '-7deg' }] }, noteText: { color: colors.forestDeep, fontSize: 10, lineHeight: 11, fontWeight: '900' }, sparkOne: { position: 'absolute', top: 33, left: 35 }, sparkTwo: { position: 'absolute', top: 55, right: 20, height: 52, width: 52, borderRadius: 18, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '9deg' }] }, copy: { flex: 1, justifyContent: 'center', paddingBottom: 22 }, eyebrow: { color: colors.forest, fontSize: 9, letterSpacing: 1.1, fontWeight: '900' }, title: { color: colors.ink, fontFamily: 'Georgia', fontSize: 34, lineHeight: 39, fontWeight: '700', marginTop: 10 }, subtitle: { color: colors.muted, fontSize: 13, lineHeight: 19, maxWidth: 290, marginTop: 9, marginBottom: 22 }, primary: { minHeight: 52, borderRadius: 13, backgroundColor: colors.forest, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }, primaryText: { color: colors.paper, fontSize: 14, fontWeight: '800' }, secondary: { minHeight: 50, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 10 }, secondaryText: { color: colors.forest, fontSize: 13, fontWeight: '800' }, demo: { alignSelf: 'center', paddingVertical: 14 }, demoText: { color: colors.muted, fontSize: 11, fontWeight: '700' } });