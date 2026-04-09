// const crypto = require('crypto');
// const { v4: uuidv4 } = require('uuid');
// const { getRazorpay } = require('../config/razorpay');
// const Payment = require('../models/Payment.model');
// const AppError = require('../utils/AppError');
// const logger = require('../utils/logger');

// /**
//  * Create a Razorpay order and persist it to DB
//  */
// const createOrder = async (userId, { amount, currency = 'INR', description = '' }) => {
//   if (!amount || amount < 100) {
//     throw new AppError('Minimum amount is ₹1 (100 paise)', 400, 'INVALID_AMOUNT');
//   }

//   const receipt = `rcpt_${uuidv4().replace(/-/g, '').substring(0, 20)}`;

//   let rzpOrder;
//   try {
//     rzpOrder = await getRazorpay().orders.create({
//       amount: Math.round(amount),
//       currency,
//       receipt,
//       notes: { userId: userId.toString(), description },
//     });
//   } catch (error) {
//     logger.error('Razorpay order creation failed:', error);
//     throw new AppError(
//       'Payment service unavailable. Please try again.',
//       502,
//       'RAZORPAY_ORDER_FAILED'
//     );
//   }

//   const payment = await Payment.create({
//     userId,
//     razorpayOrderId: rzpOrder.id,
//     amount,
//     currency,
//     receipt,
//     description,
//     status: 'created',
//     notes: { description },
//   });

//   return { order: rzpOrder, payment };
// };

// /**
//  * Verify Razorpay payment signature (client-side verification)
//  * razorpay_order_id + "|" + razorpay_payment_id — HMAC-SHA256
//  */
// const verifyPaymentSignature = ({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) => {
//   const secret = process.env.RAZORPAY_KEY_SECRET;
//   const body = `${razorpay_order_id}|${razorpay_payment_id}`;
//   const expectedSignature = crypto
//     .createHmac('sha256', secret)
//     .update(body)
//     .digest('hex');

//   return expectedSignature === razorpay_signature;
// };

// /**
//  * Capture a verified payment in DB
//  */
// const capturePayment = async (userId, { razorpay_order_id, razorpay_payment_id, razorpay_signature }) => {
//   // 1. Verify signature
//   const isValid = verifyPaymentSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature });
//   if (!isValid) {
//     logger.warn(`Signature mismatch for order ${razorpay_order_id} by user ${userId}`);
//     throw new AppError('Payment verification failed. Contact support.', 400, 'SIGNATURE_MISMATCH');
//   }

//   // 2. Find payment record
//   const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id, userId });
//   if (!payment) {
//     throw new AppError('Payment record not found', 404, 'PAYMENT_NOT_FOUND');
//   }

//   // 3. Guard against double-capture
//   if (payment.status === 'captured') {
//     return payment;
//   }

//   // 4. Update status
//   payment.razorpayPaymentId = razorpay_payment_id;
//   payment.status = 'captured';
//   await payment.save();

//   logger.info(`Payment captured: ${razorpay_payment_id} for user ${userId}`);
//   return payment;
// };

// /**
//  * Verify Razorpay webhook signature
//  */
// const verifyWebhookSignature = (rawBody, signatureHeader) => {
//   const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
//   const expectedSignature = crypto
//     .createHmac('sha256', secret)
//     .update(rawBody)
//     .digest('hex');
//   return expectedSignature === signatureHeader;
// };

// /**
//  * Process a Razorpay webhook event (idempotent)
//  */
// const processWebhookEvent = async (event) => {
//   const { event: eventName, payload } = event;
//   const entity = payload?.payment?.entity || payload?.order?.entity;

//   if (!entity) {
//     logger.warn('Webhook payload missing entity');
//     return;
//   }

//   const orderId = entity.order_id || entity.id;
//   const paymentId = entity.id;

//   const payment = await Payment.findOne({ razorpayOrderId: orderId });
//   if (!payment) {
//     logger.info(`Webhook: no local record for order ${orderId} — skipping`);
//     return;
//   }

//   // Idempotency check
//   const eventKey = `${eventName}:${paymentId || orderId}`;
//   if (payment.processedWebhookIds.includes(eventKey)) {
//     logger.debug(`Duplicate webhook skipped: ${eventKey}`);
//     return;
//   }

//   // Process by event type
//   switch (eventName) {
//     case 'payment.captured':
//     case 'order.paid':
//       if (payment.status !== 'captured') {
//         payment.razorpayPaymentId = paymentId;
//         payment.status = 'captured';
//       }
//       break;
//     case 'payment.failed':
//       if (payment.status !== 'captured') {
//         payment.status = 'failed';
//         payment.failureReason = entity.error_description || 'Payment failed';
//       }
//       break;
//     default:
//       logger.info(`Unhandled webhook event: ${eventName}`);
//   }

//   payment.webhookEvents.push(eventName);
//   payment.processedWebhookIds.push(eventKey);
//   await payment.save();

//   logger.info(`Webhook processed: ${eventName} for order ${orderId}`);
//   return payment;
// };

// module.exports = {
//   createOrder,
//   capturePayment,
//   verifyWebhookSignature,
//   processWebhookEvent,
// };
