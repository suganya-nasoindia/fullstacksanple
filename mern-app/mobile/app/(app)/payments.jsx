import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet,
  TouchableOpacity, RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api, { getErrorMessage } from '../../src/api/axios';
import PaymentSheet from '../../src/components/PaymentSheet';
import { Badge } from '../../src/components/UI';
import { colors, spacing, radius, fontSize, fontWeight, shadow } from '../../src/utils/theme';

const STATUS_CONFIG = {
  captured: { variant: 'success', label: '✅ Captured', icon: '✅' },
  created:  { variant: 'warning', label: '⏳ Pending',  icon: '⏳' },
  failed:   { variant: 'danger',  label: '❌ Failed',   icon: '❌' },
  refunded: { variant: 'info',    label: '↩️ Refunded', icon: '↩️' },
};

export default function PaymentsScreen() {
  const [payments, setPayments]     = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showSheet, setShowSheet]   = useState(false);

  const fetchPayments = useCallback(async (page = 1, append = false) => {
    try {
      const { data } = await api.get(`/payments/history?page=${page}&limit=15`);
      setPayments((prev) => append ? [...prev, ...data.data] : data.data);
      setPagination(data.pagination);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => { fetchPayments(1); }, [fetchPayments]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPayments(1);
  };

  const onLoadMore = () => {
    if (loadingMore || pagination.page >= pagination.pages) return;
    setLoadingMore(true);
    fetchPayments(pagination.page + 1, true);
  };

  const handlePaymentSuccess = () => fetchPayments(1);

  const renderItem = ({ item }) => <PaymentRow payment={item} />;

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.loadMoreWrap}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  };

  const renderEmpty = () => (
    <View style={styles.empty}>
      <Text style={styles.emptyIcon}>💳</Text>
      <Text style={styles.emptyTitle}>No payments yet</Text>
      <Text style={styles.emptyDesc}>
        Make your first test payment using Razorpay Test Mode.
      </Text>
      <TouchableOpacity style={styles.emptyBtn} onPress={() => setShowSheet(true)}>
        <Text style={styles.emptyBtnText}>Make First Payment</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Payments</Text>
          <Text style={styles.headerSub}>{pagination.total} transaction{pagination.total !== 1 ? 's' : ''}</Text>
        </View>
        <TouchableOpacity style={styles.newBtn} onPress={() => setShowSheet(true)}>
          <Text style={styles.newBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.loaderText}>Loading transactions...</Text>
        </View>
      ) : (
        <FlatList
          data={payments}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          onEndReached={onLoadMore}
          onEndReachedThreshold={0.3}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          contentContainerStyle={payments.length === 0 ? styles.flatListEmpty : styles.flatList}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        />
      )}

      <PaymentSheet
        visible={showSheet}
        onClose={() => setShowSheet(false)}
        onSuccess={handlePaymentSuccess}
      />
    </SafeAreaView>
  );
}

const PaymentRow = ({ payment }) => {
  const cfg = STATUS_CONFIG[payment.status] || STATUS_CONFIG.created;

  const date = new Date(payment.createdAt).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
  const time = new Date(payment.createdAt).toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit',
  });

  return (
    <View style={styles.row}>
      {/* Status icon */}
      <View style={styles.rowIcon}>
        <Text style={{ fontSize: 20 }}>{cfg.icon}</Text>
      </View>

      {/* Details */}
      <View style={styles.rowDetails}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {payment.description || 'Payment'}
        </Text>
        <Text style={styles.rowId} numberOfLines={1}>
          {payment.razorpayOrderId}
        </Text>
        <Text style={styles.rowDate}>{date} · {time}</Text>
      </View>

      {/* Amount + badge */}
      <View style={styles.rowRight}>
        <Text style={styles.rowAmount}>
          ₹{(payment.amount / 100).toFixed(2)}
        </Text>
        <Badge label={payment.status} variant={cfg.variant} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.gray50 },

  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md, backgroundColor: colors.white,
    borderBottomWidth: 1, borderBottomColor: colors.gray100,
  },
  headerTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.extrabold, color: colors.gray900 },
  headerSub:   { fontSize: fontSize.sm, color: colors.gray400, marginTop: 2 },
  newBtn: {
    backgroundColor: colors.primary, borderRadius: radius.md,
    paddingVertical: 8, paddingHorizontal: 16,
  },
  newBtnText: { color: colors.white, fontWeight: fontWeight.bold, fontSize: fontSize.sm },

  loaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loaderText: { color: colors.gray400, fontSize: fontSize.base },

  flatList:      { padding: spacing.lg },
  flatListEmpty: { flex: 1, padding: spacing.lg },

  // Row
  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg, padding: spacing.md,
    gap: spacing.md, ...shadow.sm,
  },
  rowIcon: {
    width: 44, height: 44, borderRadius: radius.md,
    backgroundColor: colors.gray50,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  rowDetails: { flex: 1, minWidth: 0 },
  rowTitle: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.gray800 },
  rowId:    { fontSize: 10, color: colors.gray400, fontFamily: 'monospace', marginTop: 2 },
  rowDate:  { fontSize: fontSize.xs, color: colors.gray400, marginTop: 3 },
  rowRight: { alignItems: 'flex-end', gap: 5, flexShrink: 0 },
  rowAmount: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.gray900 },

  // Empty
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyIcon:  { fontSize: 52, marginBottom: spacing.lg },
  emptyTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray800, marginBottom: 8 },
  emptyDesc:  { fontSize: fontSize.sm, color: colors.gray400, textAlign: 'center', lineHeight: 20, marginBottom: spacing.xl, paddingHorizontal: spacing.xl },
  emptyBtn:   { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 13, paddingHorizontal: 28 },
  emptyBtnText: { color: colors.white, fontWeight: fontWeight.bold, fontSize: fontSize.base },

  loadMoreWrap: { paddingVertical: spacing.lg, alignItems: 'center' },
});
