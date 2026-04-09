import React, { useState } from 'react';
import {
  Modal, View, Text, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { Button, Input } from './UI';
import { usePayment } from '../hooks/usePayment';
import { colors, spacing, radius, fontSize, fontWeight, shadow } from '../utils/theme';

const PaymentSheet = ({ visible, onClose, onSuccess }) => {
  const { pay, loading } = usePayment();
  const { control, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: { amount: '', description: '' },
  });

  const handleClose = () => { reset(); onClose(); };

  const onSubmit = async ({ amount, description }) => {
    await pay(
      { amount: Math.round(parseFloat(amount) * 100), description },
      {
        onSuccess: (payment) => { onSuccess?.(payment); handleClose(); },
      }
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={handleClose} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.kvWrapper}
      >
        <View style={styles.sheet}>
          {/* Handle bar */}
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Make a Payment</Text>
              <Text style={styles.headerSub}>Powered by Razorpay</Text>
            </View>
            <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled">
            {/* Amount */}
            <Controller
              control={control}
              name="amount"
              rules={{
                required: 'Amount is required',
                min: { value: 1, message: 'Minimum amount is ₹1' },
                validate: (v) => !isNaN(parseFloat(v)) || 'Enter a valid amount',
              }}
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Amount (₹) *"
                  placeholder="e.g. 499"
                  keyboardType="decimal-pad"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.amount?.message}
                />
              )}
            />

            {/* Description */}
            <Controller
              control={control}
              name="description"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Description (optional)"
                  placeholder="What is this payment for?"
                  value={value}
                  onChangeText={onChange}
                  maxLength={100}
                />
              )}
            />

            {/* Security note */}
            <View style={styles.secureNote}>
              <Text style={styles.secureNoteText}>
                🔒 Secured by Razorpay. Your card details are never stored.
              </Text>
            </View>

            {/* Actions */}
            <View style={styles.actions}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={handleClose}
                style={{ flex: 1 }}
              />
              <Button
                title="Pay Now"
                variant="primary"
                onPress={handleSubmit(onSubmit)}
                loading={loading}
                style={{ flex: 2 }}
              />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  kvWrapper: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl,
    ...shadow.lg,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: colors.gray200,
    alignSelf: 'center', marginTop: 10, marginBottom: 16,
  },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'flex-start', marginBottom: spacing.xl,
  },
  headerTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray800 },
  headerSub:   { fontSize: fontSize.xs, color: colors.gray400, marginTop: 2 },
  closeBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: colors.gray100,
    alignItems: 'center', justifyContent: 'center',
  },
  closeBtnText: { color: colors.gray500, fontSize: fontSize.base },
  secureNote: {
    backgroundColor: '#f0fdf4', borderRadius: radius.md,
    padding: spacing.md, marginBottom: spacing.lg,
    borderWidth: 1, borderColor: '#bbf7d0',
  },
  secureNoteText: { fontSize: fontSize.xs, color: '#166534' },
  actions: { flexDirection: 'row', gap: spacing.sm },
});

export default PaymentSheet;
