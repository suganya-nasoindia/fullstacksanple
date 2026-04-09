import React from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';
import { Button } from './UI';
import { colors, spacing, radius, fontSize, fontWeight } from '../utils/theme';

const NotificationCard = ({ isSubscribed, isSupported, loading, onToggle }) => {
  if (!isSupported) {
    return (
      <View style={styles.unsupported}>
        <Text style={styles.unsupportedText}>
          ⚠️ Push notifications require a physical device.
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.card, isSubscribed ? styles.cardOn : styles.cardOff]}>
      <View style={styles.row}>
        <View style={styles.iconWrap}>
          <Text style={styles.icon}>{isSubscribed ? '🔔' : '🔕'}</Text>
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.title}>
            {isSubscribed ? 'Notifications enabled' : 'Notifications disabled'}
          </Text>
          <Text style={styles.subtitle}>
            {isSubscribed
              ? 'You\'ll get alerts for payments and updates.'
              : 'Enable to receive payment and activity alerts.'}
          </Text>
        </View>
        <Switch
          value={isSubscribed}
          onValueChange={onToggle}
          disabled={loading}
          trackColor={{ false: colors.gray200, true: '#a5b4fc' }}
          thumbColor={isSubscribed ? colors.primary : colors.gray400}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
  },
  cardOn:  { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' },
  cardOff: { backgroundColor: '#fefce8', borderColor: '#fde68a' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconWrap: {
    width: 44, height: 44, borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center', justifyContent: 'center',
  },
  icon: { fontSize: 22 },
  textWrap: { flex: 1 },
  title: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.gray800 },
  subtitle: { fontSize: fontSize.xs, color: colors.gray500, marginTop: 2, lineHeight: 16 },
  unsupported: {
    backgroundColor: colors.warningLight, borderRadius: radius.md,
    padding: spacing.md, borderWidth: 1, borderColor: '#fde68a',
  },
  unsupportedText: { fontSize: fontSize.sm, color: '#92400e' },
});

export default NotificationCard;
