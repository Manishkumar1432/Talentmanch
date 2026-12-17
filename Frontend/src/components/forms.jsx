import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { colors, createThemedStyles } from '../theme';

export function FormField({ label, value, onChangeText, placeholder, error, keyboardType = 'default', secureTextEntry = false, autoCapitalize = 'sentences', multiline = false, right, ...props }) {
  const { t } = useLanguage();
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{t(label)}</Text>
      <View style={[styles.inputWrap, multiline && styles.multilineWrap, error && styles.inputError]}>
        <TextInput
          value={value ?? ''}
          onChangeText={onChangeText}
          placeholder={t(placeholder)}
          placeholderTextColor={colors.muted}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          autoCapitalize={autoCapitalize}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[styles.input, multiline && styles.multilineInput]}
          {...props}
        />
        {right}
      </View>
      {error ? <Text style={styles.error}>{t(error)}</Text> : null}
    </View>
  );
}

export function RoleSwitch({ value, onChange }) {
  const { t } = useLanguage();
  return (
    <View style={styles.roleSwitch}>
      {['student', 'teacher'].map((role) => {
        const active = value === role;
        return <Pressable key={role} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => onChange(role)} style={[styles.roleOption, active && styles.roleOptionActive]}>
          <Text style={[styles.roleText, active && styles.roleTextActive]}>{t(role === 'student' ? 'Student' : 'Teacher')}</Text>
        </Pressable>;
      })}
    </View>
  );
}

export function PrimaryButton({ title, onPress, disabled = false, icon: Icon }) {
  const { t } = useLanguage();
  return <Pressable disabled={disabled} onPress={onPress} style={[styles.primary, disabled && styles.disabled]}>{Icon ? <Icon size={17} color={colors.paper} /> : null}<Text style={styles.primaryText}>{t(title)}</Text></Pressable>;
}

const styles = createThemedStyles(() => StyleSheet.create({
  fieldWrap: { marginBottom: 14 }, label: { color: colors.ink, fontSize: 12, fontWeight: '700', marginBottom: 7 },
  inputWrap: { minHeight: 49, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, borderRadius: 11, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13 },
  inputError: { borderColor: colors.error }, input: { flex: 1, color: colors.ink, fontSize: 13, minHeight: 46, paddingVertical: 9 },
  multilineWrap: { minHeight: 96, alignItems: 'flex-start' }, multilineInput: { minHeight: 90, paddingTop: 12 },
  error: { color: colors.error, fontSize: 10, marginTop: 5 },
  roleSwitch: { flexDirection: 'row', backgroundColor: colors.line, borderRadius: 12, padding: 4, marginBottom: 20 },
  roleOption: { flex: 1, height: 39, alignItems: 'center', justifyContent: 'center', borderRadius: 9 }, roleOptionActive: { backgroundColor: colors.forest },
  roleText: { color: colors.muted, fontSize: 12, fontWeight: '700' }, roleTextActive: { color: colors.paper },
  primary: { minHeight: 51, backgroundColor: colors.forest, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }, primaryText: { color: colors.paper, fontSize: 14, fontWeight: '800' }, disabled: { opacity: 0.55 },
}));