import { Redirect, Tabs } from 'expo-router';
import { ClipboardList, GraduationCap, House, UserRound, UserRoundPen } from 'lucide-react-native';
import { useSession } from '../../src/context/SessionContext';
import { useAppTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { colors } from '../../src/theme';

const tabs = [
  { name: 'index', label: 'Home', Icon: House },
  { name: 'students', label: 'Student', Icon: GraduationCap },
  { name: 'teachers', label: 'Teacher', Icon: UserRoundPen },
  { name: 'requests', label: 'Requests', Icon: ClipboardList },
  { name: 'profile', label: 'Profile', Icon: UserRound },
];

export default function TabLayout() {
  useAppTheme();
  const { t } = useLanguage();
  const { user, authReady, isAuthenticated } = useSession();
  // Session expired or was rejected while the app was closed: send the user to sign in again.
  if (authReady && !isAuthenticated) return <Redirect href="/login" />;
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.forest,
      tabBarInactiveTintColor: colors.muted,
      tabBarHideOnKeyboard: true,
      tabBarLabelStyle: { fontSize: 10, fontWeight: '700', marginBottom: 4 },
      tabBarStyle: { height: 60, marginBottom: 39, paddingTop: 5, paddingBottom: 6, backgroundColor: colors.paper, borderTopColor: colors.line, borderTopWidth: 1, elevation: 10 },
    }}>
      {tabs.map(({ name, label, Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: t(label),
            href: (user.role === 'student' && name === 'students') || (user.role === 'teacher' && name === 'teachers') ? null : undefined,
            tabBarIcon: ({ color, focused }) => <Icon size={21} color={color} strokeWidth={focused ? 2.5 : 1.8} />,
          }}
        />
      ))}
    </Tabs>
  );
}