import { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Link, Redirect } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/hooks/useAuth';
import { Button, Input } from '../../src/components/UI';
import useAuthStore from '../../src/store/authStore';
import { colors, spacing, radius, fontSize, fontWeight } from '../../src/utils/theme';

const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}$/;

const StrengthPill = ({ label, met }) => (
  <View style={[styles.pill, met ? styles.pillMet : styles.pillUnmet]}>
    <Text style={[styles.pillText, met ? styles.pillTextMet : styles.pillTextUnmet]}>
      {met ? '✓' : '○'} {label}
    </Text>
  </View>
);

export default function SignupScreen() {
  const { signup } = useAuth();
  const user = useAuthStore((s) => s.user);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { control, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' },
  });

  const password = watch('password', '');

  const checks = [
    { label: '8+ chars',   met: password.length >= 8 },
    { label: 'Uppercase',  met: /[A-Z]/.test(password) },
    { label: 'Number',     met: /[0-9]/.test(password) },
    { label: 'Special',    met: /[^A-Za-z0-9]/.test(password) },
  ];

  if (user) return <Redirect href="/(app)/home" />;

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      await signup(data, () => {});
    } catch {}
    finally { setSubmitting(false); }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand */}
          <View style={styles.brand}>
            <View style={styles.logoWrap}>
              <Text style={styles.logoEmoji}>⚡</Text>
            </View>
            <Text style={styles.title}>Create account</Text>
            <Text style={styles.subtitle}>Free forever. No credit card required.</Text>
          </View>

          {/* Form Card */}
          <View style={styles.card}>
            {/* Full Name */}
            <Controller
              control={control}
              name="fullName"
              rules={{
                required: 'Full name is required',
                minLength: { value: 2, message: 'Name must be at least 2 characters' },
                maxLength: { value: 100, message: 'Name is too long' },
              }}
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Full name"
                  placeholder="Jane Smith"
                  autoCapitalize="words"
                  autoCorrect={false}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.fullName?.message}
                />
              )}
            />

            {/* Email */}
            <Controller
              control={control}
              name="email"
              rules={{
                required: 'Email is required',
                pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
              }}
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Email address"
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.email?.message}
                />
              )}
            />

            {/* Password */}
            <Controller
              control={control}
              name="password"
              rules={{
                required: 'Password is required',
                validate: (v) =>
                  PASSWORD_REGEX.test(v) ||
                  'Must be 8+ chars with uppercase, number & special character',
              }}
              render={({ field: { onChange, value, onBlur } }) => (
                <View>
                  <Input
                    label="Password"
                    placeholder="••••••••"
                    secureTextEntry={!showPassword}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.password?.message}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((v) => !v)}
                    style={styles.showPasswordBtn}
                  >
                    <Text style={styles.showPasswordText}>
                      {showPassword ? 'Hide' : 'Show'} password
                    </Text>
                  </TouchableOpacity>
                  {/* Strength pills */}
                  {password.length > 0 && (
                    <View style={styles.pillsRow}>
                      {checks.map((c) => <StrengthPill key={c.label} {...c} />)}
                    </View>
                  )}
                </View>
              )}
            />

            {/* Confirm Password */}
            <Controller
              control={control}
              name="confirmPassword"
              rules={{
                required: 'Please confirm your password',
                validate: (v) => v === password || 'Passwords do not match',
              }}
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Confirm password"
                  placeholder="••••••••"
                  secureTextEntry
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.confirmPassword?.message}
                />
              )}
            />

            <Button
              title={submitting ? 'Creating account...' : 'Create account'}
              loading={submitting}
              onPress={handleSubmit(onSubmit)}
              style={styles.submitBtn}
            />
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <Link href="/(auth)/login" asChild>
              <TouchableOpacity>
                <Text style={styles.footerLink}>Sign in</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: colors.gray50 },
  scroll: { flexGrow: 1, paddingHorizontal: spacing.xl, paddingVertical: spacing.xxl },

  brand: { alignItems: 'center', marginBottom: spacing.xxl },
  logoWrap: {
    width: 72, height: 72, borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  logoEmoji: { fontSize: 36 },
  title:    { fontSize: fontSize.xxl, fontWeight: fontWeight.extrabold, color: colors.gray900 },
  subtitle: { fontSize: fontSize.base, color: colors.gray500, marginTop: 4 },

  card: {
    backgroundColor: colors.white, borderRadius: radius.xl,
    padding: spacing.xl, marginBottom: spacing.lg,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 8, elevation: 3,
  },

  showPasswordBtn: { alignSelf: 'flex-end', marginTop: -spacing.sm, marginBottom: spacing.sm },
  showPasswordText: { fontSize: fontSize.sm, color: colors.primary, fontWeight: fontWeight.medium },

  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.full },
  pillMet:   { backgroundColor: colors.successLight },
  pillUnmet: { backgroundColor: colors.gray100 },
  pillText:  { fontSize: fontSize.xs, fontWeight: fontWeight.medium },
  pillTextMet:   { color: '#065f46' },
  pillTextUnmet: { color: colors.gray400 },

  submitBtn: { marginTop: spacing.sm },

  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerText: { color: colors.gray500, fontSize: fontSize.sm },
  footerLink: { color: colors.primary, fontWeight: fontWeight.semibold, fontSize: fontSize.sm },
});
