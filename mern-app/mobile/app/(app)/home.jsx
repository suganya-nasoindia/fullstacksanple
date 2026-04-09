import { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import useAuthStore from '../../src/store/authStore';
import { usePush } from '../../src/hooks/usePush';
import NotificationCard from '../../src/components/NotificationCard';
import PaymentSheet from '../../src/components/PaymentSheet';
import { Card } from '../../src/components/UI';
import { colors, spacing, radius, fontSize, fontWeight, shadow } from '../../src/utils/theme';

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return { text: 'Good morning', emoji: '☀️' };
  if (h < 17) return { text: 'Good afternoon', emoji: '🌤️' };
  return { text: 'Good evening', emoji: '🌙' };
};

const FEATURES = [
  { icon: '🔐', title: 'JWT Auth',          desc: 'Secure token rotation with account lockout' },
  { icon: '💳', title: 'Razorpay',          desc: 'Orders, signatures & webhook reconciliation' },
  { icon: '🔔', title: 'Push Notifications',desc: 'Native Expo push with permission handling' },
  { icon: '🛡️', title: 'Security',          desc: 'Rate limiting, sanitization & CORS' },
];

export default function HomeScreen() {
  const user = useAuthStore((s) => s.user);
  const { isSubscribed, isSupported, loading: pushLoading, subscribe, unsubscribe } = usePush();

  const [clock, setClock]           = useState(new Date());
  const [showPayment, setShowPayment] = useState(false);
  const [recentPayment, setRecentPayment] = useState(null);
  const [refreshing, setRefreshing]  = useState(false);

  // Live clock — update every minute
  useEffect(() => {
    const id = setInterval(() => setClock(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  const greeting = getGreeting();
  const firstName = user?.fullName?.split(' ')[0] || 'there';

  const dateStr = clock.toLocaleDateString('en-IN', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
  const timeStr = clock.toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit',
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await new Promise((r) => setTimeout(r, 800));
    setRefreshing(false);
  };

  const handleNotifToggle = () => {
    if (isSubscribed) unsubscribe();
    else subscribe();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* ── Welcome Banner ──────────────────────────────────────── */}
        <View style={styles.banner}>
          {/* Decorative circles */}
          <View style={styles.decoCircle1} />
          <View style={styles.decoCircle2} />

          <Text style={styles.greetingEmoji}>{greeting.emoji}</Text>
          <Text style={styles.greetingText}>{greeting.text}</Text>
          <Text style={styles.welcomeName}>Welcome back, {firstName}!</Text>
          <Text style={styles.clockText}>{dateStr}</Text>
          <Text style={styles.clockTime}>{timeStr}</Text>
        </View>

        {/* ── Stats Row ───────────────────────────────────────────── */}
        <View style={styles.statsRow}>
          <StatCard icon="✉️" label="Email"        value={user?.email}  flex={2} />
          <StatCard icon="🛡️" label="Role"         value={user?.role === 'admin' ? '👑 Admin' : '👤 User'} />
          <StatCard icon="📅" label="Member since" value={
            user?.createdAt
              ? new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
              : '—'
          } />
        </View>

        {/* ── Notifications ───────────────────────────────────────── */}
        <SectionTitle title="🔔 Notifications" />
        <NotificationCard
          isSubscribed={isSubscribed}
          isSupported={isSupported}
          loading={pushLoading}
          onToggle={handleNotifToggle}
        />

        {/* ── Quick Payment ────────────────────────────────────────── */}
        <SectionTitle title="💳 Quick Payment" />
        <Card style={styles.paymentCard}>
          <Text style={styles.paymentDesc}>
            Test the Razorpay integration. Use test card 4111 1111 1111 1111 with any future date.
          </Text>

          {recentPayment && (
            <View style={styles.recentPayment}>
              <Text style={styles.recentPaymentText}>
                ✅ Last payment: ₹{(recentPayment.amount / 100).toFixed(2)} — {recentPayment.status}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.payBtn}
            onPress={() => setShowPayment(true)}
            activeOpacity={0.85}
          >
            <Text style={styles.payBtnText}>💳  Make a Test Payment</Text>
          </TouchableOpacity>
        </Card>

        {/* ── Features ────────────────────────────────────────────── */}
        <SectionTitle title="🚀 What's included" />
        <View style={styles.featuresGrid}>
          {FEATURES.map((f) => (
            <View key={f.title} style={styles.featureCard}>
              <Text style={styles.featureIcon}>{f.icon}</Text>
              <Text style={styles.featureTitle}>{f.title}</Text>
              <Text style={styles.featureDesc}>{f.desc}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <PaymentSheet
        visible={showPayment}
        onClose={() => setShowPayment(false)}
        onSuccess={(p) => setRecentPayment(p)}
      />
    </SafeAreaView>
  );
}

const StatCard = ({ icon, label, value, flex = 1 }) => (
  <View style={[styles.statCard, { flex }]}>
    <Text style={styles.statLabel}>{icon} {label}</Text>
    <Text style={styles.statValue} numberOfLines={1} ellipsizeMode="tail">{value || '—'}</Text>
  </View>
);

const SectionTitle = ({ title }) => (
  <Text style={styles.sectionTitle}>{title}</Text>
);

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: colors.gray50 },
  scroll: { paddingBottom: spacing.xxl },

  // Banner
  banner: {
    margin: spacing.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    padding: spacing.xl,
    overflow: 'hidden',
    ...shadow.md,
  },
  decoCircle1: {
    position: 'absolute', right: -30, top: -30,
    width: 130, height: 130, borderRadius: 65,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  decoCircle2: {
    position: 'absolute', right: 50, bottom: -50,
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  greetingEmoji: { fontSize: 28, marginBottom: 4 },
  greetingText:  { fontSize: fontSize.base, color: 'rgba(255,255,255,0.8)', marginBottom: 4 },
  welcomeName:   { fontSize: fontSize.xxl, fontWeight: fontWeight.extrabold, color: colors.white, lineHeight: 34, marginBottom: 8 },
  clockText:     { fontSize: fontSize.sm, color: 'rgba(255,255,255,0.7)' },
  clockTime:     { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: 'rgba(255,255,255,0.9)', marginTop: 2 },

  // Stats
  statsRow: {
    flexDirection: 'row', gap: spacing.sm,
    marginHorizontal: spacing.lg, marginBottom: spacing.lg,
  },
  statCard: {
    backgroundColor: colors.white, borderRadius: radius.md,
    padding: spacing.md, ...shadow.sm,
  },
  statLabel: { fontSize: 10, color: colors.gray400, marginBottom: 4 },
  statValue: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.gray800 },

  // Section title
  sectionTitle: {
    fontSize: fontSize.sm, fontWeight: fontWeight.bold,
    color: colors.gray700, marginHorizontal: spacing.lg,
    marginBottom: spacing.sm, marginTop: spacing.lg,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },

  // Payment
  paymentCard: { marginHorizontal: spacing.lg },
  paymentDesc: { fontSize: fontSize.sm, color: colors.gray500, marginBottom: spacing.md, lineHeight: 20 },
  recentPayment: {
    backgroundColor: colors.successLight, borderRadius: radius.md,
    padding: spacing.sm, marginBottom: spacing.md,
    borderWidth: 1, borderColor: '#bbf7d0',
  },
  recentPaymentText: { fontSize: fontSize.sm, color: '#166534', fontWeight: fontWeight.medium },
  payBtn: {
    backgroundColor: colors.primary, borderRadius: radius.md,
    paddingVertical: 14, alignItems: 'center',
  },
  payBtnText: { color: colors.white, fontWeight: fontWeight.bold, fontSize: fontSize.base },

  // Features grid
  featuresGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: spacing.sm, marginHorizontal: spacing.lg,
  },
  featureCard: {
    width: '47.5%', backgroundColor: colors.white,
    borderRadius: radius.lg, padding: spacing.md, ...shadow.sm,
  },
  featureIcon:  { fontSize: 26, marginBottom: 6 },
  featureTitle: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.gray800, marginBottom: 4 },
  featureDesc:  { fontSize: fontSize.xs, color: colors.gray500, lineHeight: 16 },
});
