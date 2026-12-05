import crypto from 'node:crypto';
import express from 'express';
import mongoose from 'mongoose';
import Order from '../models/orderModel.js';
import { authenticate } from '../middlewares/authMiddlewares.js';
import { paymentCallbackRateLimiter, paymentRateLimiter } from '../middlewares/rateLimiters.js';
import {
  findPaynectaPaymentsByReceipt,
  getPaynectaPayment,
  initiatePaynectaStkPush,
} from '../services/paynectaService.js';
import { settleVerifiedPayment } from '../services/paymentSettlementService.js';

const router = express.Router();
const normalizeSafaricomPhone = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  const normalized = digits.startsWith('0') ? `254${digits.slice(1)}` : digits;
  return /^254[17]\d{8}$/.test(normalized) ? normalized : null;
};

const verifyWebhookSignature = (req) => {
  const signature = req.get('Paynecta-Signature');
  const timestamp = req.get('Paynecta-Timestamp');
  const secret = process.env.PAYNECTA_WEBHOOK_SECRET;
  if (!signature || !timestamp || !secret || !Buffer.isBuffer(req.rawBody)) return false;

  const timestampSeconds = Number(timestamp);
  const ageSeconds = Math.abs(Date.now() / 1000 - timestampSeconds);
  if (!Number.isFinite(ageSeconds) || ageSeconds > 300) return false;

  const expected = crypto.createHmac('sha256', secret)
    .update(`${timestamp}.${req.rawBody.toString('utf8')}`)
    .digest('hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  const actualBuffer = Buffer.from(signature, 'hex');
  return expectedBuffer.length === actualBuffer.length
    && crypto.timingSafeEqual(expectedBuffer, actualBuffer);
};

const savePaymentFailure = async (order, reference, status) => {
  await Order.updateOne(
    {
      _id: order._id,
      isPaid: false,
      'paymentConfirmation.method': 'Paynecta',
      ...(reference ? { 'paymentConfirmation.gatewayReference': reference } : {}),
    },
    { $set: { 'paymentConfirmation.gatewayStatus': status || 'FAILED' } }
  );
};

router.post('/initiate', authenticate, paymentRateLimiter, async (req, res) => {
  try {
    const { orderId } = req.body || {};
    const phone = normalizeSafaricomPhone(req.body?.phone);
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: 'A valid order ID is required.' });
    }
    if (!phone) {
      return res.status(400).json({ success: false, message: 'Enter a valid Safaricom number.' });
    }

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (order.user?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the customer who placed this order can pay for it.' });
    }
    if (order.isPaid) return res.status(409).json({ success: false, message: 'Order already paid.' });
    if (order.paymentConfirmation?.method === 'Cash') {
      return res.status(409).json({ success: false, message: 'Cash confirmation has already started for this order.' });
    }
    if (order.paymentConfirmation?.gatewayStatus === 'PENDING'
      && order.paymentConfirmation?.method !== 'Paynecta') {
      return res.status(409).json({ success: false, message: 'Another payment is already pending for this order.' });
    }
    if (order.paymentConfirmation?.method === 'Paynecta'
      && order.paymentConfirmation?.gatewayStatus === 'PENDING'
      && order.paymentConfirmation?.gatewayReference) {
      return res.status(409).json({
        success: false,
        message: 'A Paynecta prompt is already pending. Check its status before trying again.',
        data: { reference: order.paymentConfirmation.gatewayReference },
      });
    }

    const claim = await Order.findOneAndUpdate(
      {
        _id: order._id,
        user: req.user._id,
        isPaid: false,
        'paymentConfirmation.method': { $ne: 'Cash' },
        $or: [
          { 'paymentConfirmation.gatewayStatus': { $ne: 'PENDING' } },
          {
            'paymentConfirmation.method': 'Paynecta',
            'paymentConfirmation.gatewayStatus': 'PENDING',
            'paymentConfirmation.gatewayReference': { $in: [null, ''] },
          },
        ],
      },
      {
        $set: {
          'paymentConfirmation.method': 'Paynecta',
          'paymentConfirmation.gatewayVerified': false,
          'paymentConfirmation.gatewayStatus': 'PENDING',
        },
        $unset: { 'paymentConfirmation.gatewayReference': '' },
      },
      { new: true }
    );
    if (!claim) {
      return res.status(409).json({ success: false, message: 'Order payment changed. Refresh and check its status.' });
    }

    const amount = Math.round(Number(claim.totalPrice) * 100);
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 25_000_000) {
      await savePaymentFailure(claim, null, 'FAILED');
      return res.status(400).json({ success: false, message: 'Order total is outside Paynecta Direct STK limits.' });
    }

    try {
      const payment = await initiatePaynectaStkPush({
        orderReference: claim._id.toString(),
        phone,
        amount,
      });
      if (payment.merchant_reference !== claim._id.toString()
        || Number(payment.amount) !== amount
        || typeof payment.reference !== 'string'
        || !payment.reference) {
        console.error('Paynecta returned mismatched STK details for order', claim._id.toString());
        await savePaymentFailure(claim, null, 'FAILED');
        return res.status(502).json({ success: false, message: 'Paynecta returned an unexpected payment response.' });
      }

      await Order.updateOne(
        { _id: claim._id, isPaid: false, 'paymentConfirmation.method': 'Paynecta' },
        {
          $set: {
            'paymentConfirmation.gatewayReference': payment.reference,
          },
        }
      );
      return res.status(202).json({
        success: true,
        message: payment.message || 'M-Pesa prompt sent. Approve it on your phone.',
        data: {
          reference: payment.reference,
          status: payment.status,
          amount: payment.amount,
          sendAt: payment.send_at,
        },
      });
    } catch (error) {
      await savePaymentFailure(claim, null, 'FAILED');
      throw error;
    }
  } catch (error) {
    console.error('Paynecta STK initiation failed:', error.message);
    res.status(error.statusCode || 500).json({ success: false, message: error.message || 'Could not start Paynecta payment.' });
  }
});

router.get('/status/:orderId', authenticate, async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (order.user?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You cannot check this order payment.' });
    }
    if (order.isPaid) return res.json({ success: true, data: { event: 'payment.settled', status: 'succeeded' } });
    if (order.paymentConfirmation?.method !== 'Paynecta'
      || !order.paymentConfirmation?.gatewayReference) {
      return res.status(409).json({ success: false, message: 'No Paynecta payment is pending for this order.' });
    }

    const payment = await getPaynectaPayment(order.paymentConfirmation.gatewayReference);
    if (payment.merchant_reference !== order._id.toString()
      || Number(payment.amount) !== Math.round(Number(order.totalPrice) * 100)
      || payment.currency !== 'KES') {
      return res.status(409).json({ success: false, message: 'Paynecta payment details do not match this order.' });
    }
    if (payment.event === 'payment.settled' && payment.status === 'succeeded') {
      const settledOrder = await settleVerifiedPayment({
        order,
        method: 'Paynecta',
        providerReference: payment.reference,
        providerReceipt: payment.receipt || '',
      });
      if (!settledOrder?.isPaid) {
        return res.status(409).json({ success: false, message: 'Verified payment could not be applied to this order.' });
      }
    } else if (payment.event === 'payment.failed') {
      await savePaymentFailure(order, payment.reference, payment.status);
    }
    return res.json({
      success: true,
      data: { event: payment.event, status: payment.status },
    });
  } catch (error) {
    console.error('Paynecta status lookup failed:', error.message);
    res.status(error.statusCode || 500).json({ success: false, message: error.message || 'Could not check Paynecta payment.' });
  }
});

router.post('/confirm-receipt', authenticate, paymentRateLimiter, async (req, res) => {
  try {
    const orderId = req.body?.orderId;
    const receipt = String(req.body?.receipt || '').trim().toUpperCase();
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: 'A valid order ID is required.' });
    }
    if (!/^[A-Z0-9]{6,20}$/.test(receipt)) {
      return res.status(400).json({ success: false, message: 'Enter the M-Pesa receipt code from your confirmation message.' });
    }

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (order.user?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the customer who placed this order can confirm its receipt.' });
    }
    if (order.isPaid) {
      return res.status(409).json({ success: false, message: 'This order is already paid.' });
    }
    if (order.paymentConfirmation?.method === 'Cash') {
      return res.status(409).json({ success: false, message: 'Cash confirmation has already started for this order.' });
    }
    if (order.paymentConfirmation?.gatewayStatus === 'PENDING'
      && order.paymentConfirmation?.method !== 'Paynecta') {
      return res.status(409).json({ success: false, message: 'Another payment is still pending. Check its status before confirming a receipt.' });
    }

    const payments = await findPaynectaPaymentsByReceipt(receipt);
    const listedPayment = (Array.isArray(payments) ? payments : []).find(
      (entry) => String(entry.receipt || '').trim().toUpperCase() === receipt
    );
    if (!listedPayment?.reference) {
      return res.status(404).json({ success: false, message: 'Paynecta could not find that M-Pesa receipt. Check the code or try again shortly.' });
    }
    const payment = await getPaynectaPayment(listedPayment.reference);
    if (payment.event !== 'payment.settled'
      || payment.status !== 'succeeded'
      || payment.currency !== 'KES'
      || Number(payment.amount) !== Math.round(Number(order.totalPrice) * 100)
      || payment.merchant_reference !== order._id.toString()
      || typeof payment.reference !== 'string'
      || !payment.reference) {
      return res.status(409).json({ success: false, message: 'That receipt does not match a successful payment for this order.' });
    }

    const receiptHash = crypto.createHash('sha256').update(receipt).digest('hex');
    const settledOrder = await settleVerifiedPayment({
      order,
      method: 'Paynecta',
      providerReference: payment.reference,
      providerReceiptHash: receiptHash,
    });
    if (settledOrder?.finalPaymentMethod !== 'Paynecta'
      || settledOrder?.paymentConfirmation?.gatewayReceiptHash !== receiptHash) {
      return res.status(409).json({ success: false, message: 'Order payment changed while this receipt was being verified.' });
    }
    return res.json({ success: true, data: settledOrder });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'This M-Pesa receipt has already been used.' });
    }
    console.error('Paynecta receipt verification failed:', error.message);
    return res.status(error.statusCode || 500).json({ success: false, message: error.message || 'Could not verify the M-Pesa receipt.' });
  }
});

router.post('/webhook', paymentCallbackRateLimiter, async (req, res) => {
  if (!verifyWebhookSignature(req)) {
    return res.status(401).json({ success: false, message: 'Invalid Paynecta webhook signature.' });
  }

  const payload = req.body;
  const event = req.get('Paynecta-Event');
  const payment = payload?.data;
  if (!payment || event !== payload.event || event !== payment.event) {
    return res.status(400).json({ success: false, message: 'Invalid Paynecta webhook payload.' });
  }
  if (!['payment.settled', 'payment.failed', 'payment.pending'].includes(event)) {
    return res.status(200).json({ received: true });
  }
  if (payment.source !== 'direct' || !mongoose.Types.ObjectId.isValid(payment.merchant_reference)) {
    return res.status(200).json({ received: true });
  }

  try {
    const order = await Order.findById(payment.merchant_reference);
    if (!order || order.paymentConfirmation?.method !== 'Paynecta') {
      return res.status(200).json({ received: true });
    }
    if (order.isPaid) return res.status(200).json({ received: true });
    if (event === 'payment.pending') return res.status(200).json({ received: true });
    if (event === 'payment.failed') {
      await savePaymentFailure(order, payment.reference, payment.status);
      return res.status(200).json({ received: true });
    }

    const expectedAmount = Math.round(Number(order.totalPrice) * 100);
    if (payment.status !== 'succeeded'
      || payment.currency !== 'KES'
      || Number(payment.amount) !== expectedAmount
      || typeof payment.reference !== 'string'
      || !payment.reference) {
      console.error('Ignoring mismatched Paynecta settlement for order', order._id.toString());
      return res.status(200).json({ received: true });
    }

    const linkedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        isPaid: false,
        'paymentConfirmation.method': 'Paynecta',
        'paymentConfirmation.gatewayReference': { $in: [null, payment.reference] },
      },
      { $set: { 'paymentConfirmation.gatewayReference': payment.reference } },
      { new: true }
    );
    if (!linkedOrder) return res.status(200).json({ received: true });

    await settleVerifiedPayment({
      order: linkedOrder,
      method: 'Paynecta',
      providerReference: payment.reference,
      providerReceipt: payment.receipt || '',
    });
    return res.status(200).json({ received: true });
  } catch (error) {
    console.error('Paynecta webhook processing failed:', error.message);
    return res.status(500).json({ received: false });
  }
});

export default router;