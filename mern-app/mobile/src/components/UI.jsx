import React from 'react';
import {
  TouchableOpacity, Text, View, TextInput,
  ActivityIndicator, StyleSheet,
} from 'react-native';
import { colors, spacing, radius, fontSize, fontWeight, shadow } from '../utils/theme';

// ─── Button ───────────────────────────────────────────────────────────────────
export const Button = ({
  title, onPress, variant = 'primary', disabled = false,
  loading = false, style, textStyle, icon,
}) => {
  const variantStyle = {
    primary:  { bg: colors.primary,  text: colors.white,   border: colors.primary },
    success:  { bg: colors.success,  text: colors.white,   border: colors.success },
    danger:   { bg: colors.danger,   text: colors.white,   border: colors.danger },
    outline:  { bg: 'transparent',   text: colors.primary, border: colors.primary },
    ghost:    { bg: 'transparent',   text: colors.gray600,  border: 'transparent' },
  }[variant] || {};

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      style={[
        styles.btn,
        { backgroundColor: variantStyle.bg, borderColor: variantStyle.border },
        (disabled || loading) && styles.btnDisabled,
        style,
      ]}
    >
      {loading
        ? <ActivityIndicator color={variantStyle.text} size="small" />
        : <>
            {icon}
            <Text style={[styles.btnText, { color: variantStyle.text }, textStyle]}>
              {title}
            </Text>
          </>}
    </TouchableOpacity>
  );
};

// ─── Input ────────────────────────────────────────────────────────────────────
export const Input = React.forwardRef(({
  label, error, placeholder, secureTextEntry, style,
  containerStyle, ...props
}, ref) => (
  <View style={[styles.inputContainer, containerStyle]}>
    {label && <Text style={styles.inputLabel}>{label}</Text>}
    <TextInput
      ref={ref}
      placeholder={placeholder}
      placeholderTextColor={colors.gray400}
      secureTextEntry={secureTextEntry}
      style={[styles.input, error && styles.inputError, style]}
      {...props}
    />
    {error && <Text style={styles.errorText}>{error}</Text>}
  </View>
));

// ─── Card ─────────────────────────────────────────────────────────────────────
export const Card = ({ children, style }) => (
  <View style={[styles.card, style]}>{children}</View>
);

// ─── Badge ────────────────────────────────────────────────────────────────────
export const Badge = ({ label, variant = 'info' }) => {
  const variantStyle = {
    success: { bg: colors.successLight, text: '#065f46' },
    danger:  { bg: colors.dangerLight,  text: '#991b1b' },
    warning: { bg: colors.warningLight, text: '#92400e' },
    info:    { bg: colors.primaryLight, text: colors.primaryDark },
  }[variant] || {};

  return (
    <View style={[styles.badge, { backgroundColor: variantStyle.bg }]}>
      <Text style={[styles.badgeText, { color: variantStyle.text }]}>{label}</Text>
    </View>
  );
};

// ─── Divider ──────────────────────────────────────────────────────────────────
export const Divider = ({ style }) => (
  <View style={[styles.divider, style]} />
);

// ─── Avatar ───────────────────────────────────────────────────────────────────
export const Avatar = ({ name, size = 44 }) => {
  const initials = (name || '?').split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.35 }]}>{initials}</Text>
    </View>
  );
};

// ─── Loader ───────────────────────────────────────────────────────────────────
export const FullScreenLoader = ({ message = 'Loading...' }) => (
  <View style={styles.loaderWrap}>
    <ActivityIndicator color={colors.primary} size="large" />
    <Text style={styles.loaderText}>{message}</Text>
  </View>
);

// ─── Section Header ───────────────────────────────────────────────────────────
export const SectionHeader = ({ title, style }) => (
  <Text style={[styles.sectionHeader, style]}>{title}</Text>
);

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 13, paddingHorizontal: 20,
    borderRadius: radius.md, borderWidth: 1.5,
    minHeight: 48,
  },
  btnDisabled: { opacity: 0.55 },
  btnText: { fontSize: fontSize.base, fontWeight: fontWeight.semibold },

  inputContainer: { marginBottom: spacing.md },
  inputLabel: {
    fontSize: fontSize.sm, fontWeight: fontWeight.medium,
    color: colors.gray600, marginBottom: 6,
  },
  input: {
    borderWidth: 1.5, borderColor: colors.gray200,
    borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: fontSize.base, color: colors.gray800,
    backgroundColor: colors.white, minHeight: 48,
  },
  inputError: { borderColor: colors.danger },
  errorText: { fontSize: fontSize.xs, color: colors.danger, marginTop: 4 },

  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadow.sm,
  },

  badge: {
    paddingHorizontal: 10, paddingVertical: 3,
    borderRadius: radius.full, alignSelf: 'flex-start',
  },
  badgeText: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },

  divider: { height: 1, backgroundColor: colors.gray100, marginVertical: spacing.md },

  avatar: {
    backgroundColor: colors.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: colors.primary, fontWeight: fontWeight.bold },

  loaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loaderText: { color: colors.gray500, fontSize: fontSize.base },

  sectionHeader: {
    fontSize: fontSize.sm, fontWeight: fontWeight.semibold,
    color: colors.gray500, textTransform: 'uppercase',
    letterSpacing: 0.8, marginBottom: spacing.sm,
  },
});
