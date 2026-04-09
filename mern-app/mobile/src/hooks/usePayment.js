import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import RazorpayCheckout from 'react-native-razorpay';
import api, { getErrorMessage, getErrorCode } from '../api/axios';
import useAuthStore from '../store/authStore';

export const usePayment = () => {
  const [loading, setLoading] = useState(false);
  const user = useAuthStore((s) => s.user);

  const pay = useCallback(async (
    { amount, currency = 'INR', description = '' },
    callbacks = {}
  ) => {
    setLoading(true);
    try {
      // 1. Create order on backend
      let orderData;
      try {
        const { data } = await api.post('/payments/create-order', {
          amount, currency, description,
        });
        orderData = data;
      } catch (err) {
        const code = getErrorCode(err);
        const status = err?.response?.status;

        if (code === 'INVALID_AMOUNT') {
          Alert.alert('Invalid Amount', 'Minimum payment amount is ₹1.');
        } else if (status === 502) {
          Alert.alert('Service Unavailable', 'Payment service is temporarily unavailable. Please try again.');
        } else if (status === 504) {
          Alert.alert('Network Error', 'Request timed out. Please check your connection.');
        } else {
          Alert.alert('Payment Error', getErrorMessage(err));
        }
        callbacks.onError?.(err);
        return;
      }

      // 2. Open Razorpay checkout
      const options = {
        description,
        image: 'https://i.imgur.com/3g7nmJC.png',
        currency: orderData.order.currency,
        key: orderData.razorpayKeyId,
        amount: String(orderData.order.amount),
        order_id: orderData.order.id,
        name: 'MERN App',
        prefill: {
          email: user?.email || '',
          contact: '',
          name: user?.fullName || '',
        },
        theme: { color: '#4f46e5' },
      };

      let paymentResponse;
      try {
        paymentResponse = await RazorpayCheckout.open(options);
      } catch (err) {
        // User dismissed or card declined
        if (err?.code === 0) {
          // Dismissed by user
          Alert.alert('Cancelled', 'Payment cancelled. No charge was made.');
          callbacks.onDismiss?.();
        } else {
          // Card declined, insufficient funds, etc.
          const reason = err?.description || 'Payment failed. Please try again.';
          Alert.alert('Payment Failed', reason);
          callbacks.onFailure?.(err);
        }
        return;
      }

      // 3. Verify signature on backend
      try {
        const { data: verifyData } = await api.post('/payments/verify', {
          razorpay_order_id:   paymentResponse.razorpay_order_id,
          razorpay_payment_id: paymentResponse.razorpay_payment_id,
          razorpay_signature:  paymentResponse.razorpay_signature,
        });

        Alert.alert('Payment Successful! 🎉', `₹${(amount / 100).toFixed(2)} received.`);
        callbacks.onSuccess?.(verifyData.payment);
      } catch (verifyErr) {
        const code = getErrorCode(verifyErr);
        if (code === 'SIGNATURE_MISMATCH') {
          Alert.alert('Verification Failed', 'Payment verification failed. Please contact support with your payment ID.');
        } else {
          Alert.alert('Error', getErrorMessage(verifyErr));
        }
        callbacks.onFailure?.(verifyErr);
      }
    } catch (err) {
      Alert.alert('Unexpected Error', getErrorMessage(err));
      callbacks.onError?.(err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  return { pay, loading };
};
