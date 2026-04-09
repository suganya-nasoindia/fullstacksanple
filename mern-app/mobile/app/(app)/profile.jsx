import { useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import useAuthStore from '../../src/store/authStore';
import { usePush } from '../../src/hooks/usePush';
import { useAuth } from '../../src/hooks/useAuth';
import { Avatar, Divider } from '../../src/components/UI';
import { colors, spacing, radius, fontSize, fontWeight, shadow } from '../../src/utils/theme';

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const { logout, logoutAll } = useAuth();
  const { isSubscribed, isSupported, loading: pushLoading, subscribe, unsubscribe, checkSubscription } = usePush();

  useEffect(() => { checkSubscription?.(); }, []);

  const handleNotifToggle = () => {
    if (isSubscribed) unsubscribe();
    else subscribe();
  };

  const createdAt = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'long', year: 'numeric',
      })
    : '—';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* ── Profile Header ───────────────────────────────────── */}
        <View style={styles.profileHeader}>
          <Avatar name={user?.fullName} size={80} />
          <Text style={styles.name}>{user?.fullName}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>
              {user?.role === 'admin' ? '👑 Admin' : '👤 User'}
            </Text>
          </View>
        </View>

        {/* ── Account Info ─────────────────────────────────────── */}
        <SectionCard title="Account Information">
          <InfoRow label="Full name"    value={user?.fullName} />
          <Divider style={{ marginVertical: 0 }} />
          <InfoRow label="Email"        value={user?.email} />
          <Divider style={{ marginVertical: 0 }} />
          <InfoRow label="Member since" value={createdAt} />
          <Divider style={{ marginVertical: 0 }} />
          <InfoRow label="Account type" value={user?.role === 'admin' ? 'Administrator' : 'Standard User'} />
        </SectionCard>

        {/* ── Notifications ────────────────────────────────────── */}
        <SectionCard title="Push Notifications">
          {!isSupported ? (
            <Text style={styles.unsupportedText}>
              ⚠️ Push notifications require a physical device.
            </Text>
          ) : (
            <ToggleRow
              icon={isSubscribed ? '🔔' : '🔕'}
              label={isSubscribed ? 'Notifications enabled' : 'Notifications disabled'}
              sublabel={isSubscribed
                ? 'Tap to disable payment alerts'
                : 'Tap to enable payment alerts'}
              onPress={handleNotifToggle}
              loading={pushLoading}
              active={isSubscribed}
            />
          )}
        </SectionCard>

        {/* ── Session ──────────────────────────────────────────── */}
        <SectionCard title="Session">
          <ActionRow
            icon="🚪"
            label="Log out"
            sublabel="Sign out from this device"
            onPress={logout}
            color={colors.danger}
          />
          <Divider style={{ marginVertical: 0 }} />
          <ActionRow
            icon="🔒"
            label="Log out all devices"
            sublabel="Ends all active sessions"
            onPress={logoutAll}
            color={colors.danger}
          />
        </SectionCard>

        {/* ── App Info ─────────────────────────────────────────── */}
        <View style={styles.appInfo}>
          <Text style={styles.appInfoText}>⚡ MERN App  ·  v1.0.0</Text>
          <Text style={styles.appInfoSub}>Built with React Native + Expo</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const SectionCard = ({ title, children }) => (
  <View style={styles.sectionCard}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.sectionBody}>{children}</View>
  </View>
);

const InfoRow = ({ label, value }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue} numberOfLines={1}>{value || '—'}</Text>
  </View>
);

const ToggleRow = ({ icon, label, sublabel, onPress, loading, active }) => (
  <TouchableOpacity
    onPress={loading ? undefined : onPress}
    activeOpacity={0.7}
    style={styles.actionRow}
  >
    <View style={[styles.actionIconWrap, { backgroundColor: active ? '#d1fae5' : colors.gray100 }]}>
      <Text style={{ fontSize: 20 }}>{icon}</Text>
    </View>
    <View style={styles.actionText}>
      <Text style={styles.actionLabel}>{label}</Text>
      <Text style={styles.actionSublabel}>{loading ? 'Please wait...' : sublabel}</Text>
    </View>
    <View style={[styles.togglePill, active ? styles.toggleOn : styles.toggleOff]}>
      <Text style={styles.togglePillText}>{active ? 'ON' : 'OFF'}</Text>
    </View>
  </TouchableOpacity>
);

const ActionRow = ({ icon, label, sublabel, onPress, color }) => (
  <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.actionRow}>
    <View style={[styles.actionIconWrap, { backgroundColor: '#fee2e2' }]}>
      <Text style={{ fontSize: 20 }}>{icon}</Text>
    </View>
    <View style={styles.actionText}>
      <Text style={[styles.actionLabel, { color }]}>{label}</Text>
      <Text style={styles.actionSublabel}>{sublabel}</Text>
    </View>
    <Text style={{ color: colors.gray300, fontSize: 18 }}>›</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: colors.gray50 },
  scroll: { paddingBottom: 40 },

  // Profile header
  profileHeader: {
    alignItems: 'center', paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.white,
    borderBottomWidth: 1, borderBottomColor: colors.gray100,
    marginBottom: spacing.lg,
  },
  name:      { fontSize: fontSize.xl, fontWeight: fontWeight.extrabold, color: colors.gray900, marginTop: spacing.md },
  email:     { fontSize: fontSize.sm, color: colors.gray500, marginTop: 4 },
  roleBadge: {
    marginTop: spacing.sm, backgroundColor: colors.primaryLight,
    paddingHorizontal: 14, paddingVertical: 4, borderRadius: radius.full,
  },
  roleText: { fontSize: fontSize.sm, color: colors.primaryDark, fontWeight: fontWeight.semibold },

  // Section card
  sectionCard: {
    marginHorizontal: spacing.lg, marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: fontSize.xs, fontWeight: fontWeight.bold,
    color: colors.gray400, textTransform: 'uppercase',
    letterSpacing: 0.8, marginBottom: spacing.sm,
    paddingHorizontal: 4,
  },
  sectionBody: {
    backgroundColor: colors.white, borderRadius: radius.lg,
    overflow: 'hidden', ...shadow.sm,
  },

  // Info row
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingHorizontal: spacing.lg,
    paddingVertical: 14,
  },
  infoLabel: { fontSize: fontSize.sm, color: colors.gray500 },
  infoValue: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.gray800, maxWidth: '55%', textAlign: 'right' },

  // Action row
  actionRow: {
    flexDirection: 'row', alignItems: 'center',
    gap: spacing.md, paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  actionIconWrap: {
    width: 42, height: 42, borderRadius: radius.md,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  actionText:     { flex: 1 },
  actionLabel:    { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.gray800 },
  actionSublabel: { fontSize: fontSize.xs, color: colors.gray400, marginTop: 2 },

  // Toggle pill
  togglePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  toggleOn:   { backgroundColor: colors.successLight },
  toggleOff:  { backgroundColor: colors.gray100 },
  togglePillText: { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.gray600 },

  unsupportedText: { fontSize: fontSize.sm, color: '#92400e', padding: spacing.lg },

  // App info
  appInfo: { alignItems: 'center', paddingVertical: spacing.xl },
  appInfoText: { fontSize: fontSize.sm, color: colors.gray400, fontWeight: fontWeight.medium },
  appInfoSub:  { fontSize: fontSize.xs, color: colors.gray300, marginTop: 4 },
});
