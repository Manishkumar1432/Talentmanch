import { useEffect, useState } from 'react';
import { Animated, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowUpRight, BadgeCheck, Clock3, IndianRupee, Star } from 'lucide-react-native';
import { useLanguage } from '../context/LanguageContext';
import { colors, createThemedStyles } from '../theme';

export function Entrance({ children, delay = 0, style }) {
  const [opacity] = useState(() => new Animated.Value(0));
  const [offset] = useState(() => new Animated.Value(12));
  const useNativeDriver = Platform.OS !== 'web';
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 480, delay, useNativeDriver }),
      Animated.spring(offset, { toValue: 0, delay, damping: 18, stiffness: 110, useNativeDriver }),
    ]).start();
  }, [delay, offset, opacity, useNativeDriver]);
  return <Animated.View style={[style, { opacity, transform: [{ translateY: offset }] }]}>{children}</Animated.View>;
}

export function Avatar({ person, size = 48, style }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: person.color || colors.mint }, style]}>
      {person.photo ? <Image source={{ uri: person.photo }} style={{ width: size, height: size, borderRadius: size / 2 }} /> : <Text style={[styles.initials, { fontSize: size * 0.31 }]}>{person.initials || person.name?.slice(0, 2).toUpperCase()}</Text>}
    </View>
  );
}

export function SectionTitle({ title, action, onPress }) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={styles.sectionHeading}>{title}</Text>
      {action ? <Pressable onPress={onPress} hitSlop={10}><Text style={styles.actionText}>{action}</Text></Pressable> : null}
    </View>
  );
}

export function PersonCard({ person, role = 'teacher', onPress, isConnected = false, onViewProfile, connectLabel }) {
  const { t } = useLanguage();
  const isTeacher = role === 'teacher';
  const actionLabel = t(isConnected ? 'View profile' : connectLabel || (isTeacher ? 'Connect' : 'View'));
  return (
    <View style={styles.personCard}>
      <View style={styles.cardTop}>
        <Avatar person={person} size={52} />
        <View style={styles.personIdentity}>
          <View style={styles.nameLine}>
            <Text style={styles.personName} numberOfLines={1}>{person.name}</Text>
            {isTeacher ? <BadgeCheck size={15} color={colors.forest} fill={colors.mint} /> : null}
          </View>
          <Text style={styles.qualification} numberOfLines={1}>{person.qualification}</Text>
        </View>
        {isTeacher ? <View style={styles.rating}><Star size={12} fill={colors.amber} color={colors.amber} /><Text style={styles.ratingText}>{person.rating}</Text></View> : null}
      </View>
      <View style={styles.subjectRow}><Text style={styles.subjectText}>{person.subject}</Text></View>
      <View style={styles.topicRow}>
        {person.topics.slice(0, 3).map((topic) => <View key={topic} style={styles.topicChip}><Text style={styles.topicText}>{topic}</Text></View>)}
      </View>
      <View style={styles.cardFooter}>
        <View style={styles.detailLine}>
          {isTeacher ? <IndianRupee size={14} color={colors.forest} /> : <Clock3 size={14} color={colors.forest} />}
          <Text style={styles.detailText} numberOfLines={1}>{isTeacher ? person.rate : person.budget}</Text>
        </View>
        <Pressable style={styles.connectButton} onPress={isConnected ? onViewProfile : onPress} accessibilityRole="button" accessibilityLabel={isConnected ? `${t('View profile')} ${person.name}` : `${actionLabel} ${person.name}`}>
          <Text style={styles.connectText}>{actionLabel}</Text><ArrowUpRight size={14} color={colors.paper} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initials: { color: colors.forest, fontWeight: '800' },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  sectionHeading: { color: colors.ink, fontSize: 20, fontFamily: 'Georgia', fontWeight: '700' },
  actionText: { color: colors.forest, fontSize: 13, fontWeight: '700' },
  personCard: { backgroundColor: colors.paper, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: colors.line, marginBottom: 12 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  personIdentity: { flex: 1, gap: 4 },
  nameLine: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  personName: { color: colors.ink, fontWeight: '800', fontSize: 15, flexShrink: 1 },
  qualification: { color: colors.muted, fontSize: 12 },
  rating: { backgroundColor: colors.ratingSurface, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, flexDirection: 'row', gap: 4, alignItems: 'center' },
  ratingText: { color: colors.ink, fontWeight: '800', fontSize: 12 },
  subjectRow: { marginTop: 15 },
  subjectText: { color: colors.forest, fontSize: 14, fontWeight: '800' },
  topicRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 10 },
  topicChip: { backgroundColor: colors.canvas, borderRadius: 7, paddingHorizontal: 9, paddingVertical: 6 },
  topicText: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  cardFooter: { borderTopWidth: 1, borderTopColor: colors.line, marginTop: 14, paddingTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  detailLine: { flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1 },
  detailText: { color: colors.ink, fontWeight: '700', fontSize: 12 },
  connectButton: { backgroundColor: colors.forest, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 5 },
  connectText: { color: colors.paper, fontSize: 12, fontWeight: '800' },
}));