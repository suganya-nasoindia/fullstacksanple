const { webpush } = require('../config/vapid');
const User = require('../models/User.model');
const logger = require('../utils/logger');

/**
 * Send a push notification to a single subscription
 * Handles stale subscription cleanup (HTTP 410)
 */
const sendToSubscription = async (userId, subscription, payload) => {
  try {
    await webpush.sendNotification(subscription, JSON.stringify(payload));
    return { success: true };
  } catch (error) {
    if (error.statusCode === 410 || error.statusCode === 404) {
      // Subscription expired — remove from DB
      logger.info(`Stale push subscription removed for user ${userId}`);
      await User.findByIdAndUpdate(userId, {
        $pull: { pushSubscriptions: { endpoint: subscription.endpoint } },
      });
      return { success: false, reason: 'stale' };
    }
    logger.error(`Push send failed for user ${userId}:`, error.message);
    return { success: false, reason: error.message };
  }
};

/**
 * Send a notification to all subscriptions of a user
 */
const sendToUser = async (userId, payload) => {
  const user = await User.findById(userId).select('pushSubscriptions');
  if (!user || user.pushSubscriptions.length === 0) return;

  const results = await Promise.allSettled(
    user.pushSubscriptions.map((sub) => sendToSubscription(userId, sub, payload))
  );

  const failed = results.filter((r) => r.status === 'rejected' || (r.value && !r.value.success));
  if (failed.length > 0) {
    logger.warn(`${failed.length} push(es) failed for user ${userId}`);
  }
};

/**
 * Notification payloads for common events
 */
const Notifications = {
  welcome: (name) => ({
    title: 'Welcome! 🎉',
    body: `Hi ${name}, your account is ready. Let's get started!`,
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    data: { url: '/' },
  }),

  paymentSuccess: (amount) => ({
    title: 'Payment Successful ✅',
    body: `Your payment of ₹${(amount / 100).toFixed(2)} was received.`,
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    data: { url: '/payments' },
  }),

  paymentFailed: () => ({
    title: 'Payment Failed ❌',
    body: 'Your payment could not be processed. Please try again.',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    data: { url: '/payments' },
  }),

  custom: (title, body, url = '/') => ({
    title,
    body,
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    data: { url },
  }),
};

module.exports = { sendToSubscription, sendToUser, Notifications };
