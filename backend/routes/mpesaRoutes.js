import express from 'express';
import { 
  initiatePayment,
  handleCallback,
  queryPaymentStatus,
  settleVerifiedMpesaOrder,
} from '../controllers/mpesaController.js';
import { authenticate } from '../middlewares/authMiddlewares.js';
import { paymentCallbackRateLimiter, paymentRateLimiter } from '../middlewares/rateLimiters.js';

const router = express.Router();

// Initiate STK push payment
router.post('/initiate', authenticate, paymentRateLimiter, async (req, res) => {
  try {
    const { phoneNumber, amount, orderId } = req.body;

    if (!phoneNumber || !amount || !orderId) {
      return res.status(400).json({ 
        success: false,
        message: 'Phone number, amount, and order ID are required' 
      });
    }

    // Format phone number to 254 format
    const formattedPhone = phoneNumber.startsWith('0')
      ? `254${phoneNumber.slice(1)}`
      : phoneNumber.replace('+', '');
    // Guard: ensure order exists and is not already paid, and amount matches
    try {
      const Order = (await import('../models/orderModel.js')).default;
      const order = await Order.findById(orderId);
      if (!order) {
        return res.status(404).json({ success: false, message: 'Order not found' });
      }
      if (order.user?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'Only the customer who placed this order can initiate its M-Pesa payment' });
      }
      if (order.paymentConfirmation?.method === 'Cash') {
        return res.status(409).json({ success: false, message: 'Cash confirmation has already started. Complete or resolve that confirmation before using M-Pesa.' });
      }
      if (order.paymentConfirmation?.gatewayStatus === 'PENDING') {
        return res.status(409).json({ success: false, message: 'An M-Pesa request is already pending for this order.' });
      }
      if (order.isPaid) {
        return res.status(400).json({ success: false, message: 'Order already paid' });
      }
      // Optional: ensure requested amount matches order totalPrice to avoid wrong charges
      // Allow small rounding differences (e.g., 0.01) to prevent false mismatches
      const requested = Number(amount);
      const expected = Number(order.totalPrice);
      if (Number.isFinite(requested) && Number.isFinite(expected)) {
        const diff = Math.abs(requested - expected);
        if (diff > 0.05) { // tolerate small discrepancies
          console.debug(`Payment amount mismatch: requested=${requested}, expected=${expected}, diff=${diff}`);
          return res.status(400).json({ success: false, message: 'Payment amount does not match order total' });
        }
      } else {
        console.debug('Invalid numeric values for amount or order.totalPrice', { amount, orderTotal: order.totalPrice });
        return res.status(400).json({ success: false, message: 'Invalid payment amount' });
      }
    } catch (e) {
      console.warn('Order guard check failed:', e.message);
      return res.status(500).json({ success: false, message: 'Failed to verify order before payment' });
    }

    const result = await initiatePayment(formattedPhone, amount, orderId);
    
    if (result.success) {
      // Persist checkoutRequestId on the order for callback reconciliation
      try {
        const Order = (await import('../models/orderModel.js')).default;
        const order = await Order.findById(orderId);
        if (order) {
          const checkoutId = result.data?.CheckoutRequestID || result.data?.Response?.CheckoutRequestID || null;
          if (checkoutId) {
            order.checkoutRequestId = checkoutId;
            order.paymentConfirmation.gatewayStatus = 'PENDING';
            order.paymentConfirmation.gatewayCheckoutRequestId = checkoutId;
            await order.save();
          }
        }
      } catch (e) {
        console.warn('Failed to persist checkoutRequestId on order:', e.message);
      }
      return res.status(200).json(result);
    } else {
      return res.status(400).json(result);
    }
  } catch (error) {
    console.error('Payment initiation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// M-Pesa callback URL
router.post('/callback', paymentCallbackRateLimiter, async (req, res) => {
  try {
    const result = await handleCallback(req.body);
    
    if (result.success) {
      console.info('M-Pesa callback reconciled with Safaricom.');
      res.status(200).json({ ResultCode: 0, ResultDesc: 'Success' });
    } else {
      console.log('Payment failed:', result.error);
      res.status(200).json({ ResultCode: 1, ResultDesc: result.error });
    }
  } catch (error) {
    console.error('Callback processing error:', error);
    res.status(200).json({ ResultCode: 1, ResultDesc: 'Error processing callback' });
  }
});

// Query payment status
router.get('/status/:checkoutRequestId', authenticate, async (req, res) => {
  try {
    const { checkoutRequestId } = req.params;
    const result = await queryPaymentStatus(checkoutRequestId);
    
    if (result.success) {
      const Order = (await import('../models/orderModel.js')).default;
      const order = await Order.findOne({ checkoutRequestId });
      if (!order) {
        return res.status(404).json({ success: false, message: 'No order was found for this M-Pesa request' });
      }
      if (order.user?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'You cannot check this order payment' });
      }
      const resultCode = result.data?.ResultCode;
      if (Number(resultCode) === 0) {
        try {
          const settledOrder = await settleVerifiedMpesaOrder(order, checkoutRequestId);
          if (!settledOrder?.isPaid) {
            return res.status(409).json({ success: false, message: 'Verified payment could not be applied to this order' });
          }
        } catch (settlementError) {
          console.error('Failed to settle verified M-Pesa status:', settlementError);
          return res.status(500).json({ success: false, message: 'Verified payment could not be saved' });
        }
      } else if (resultCode !== undefined) {
        if (!order.isPaid && order.paymentConfirmation?.gatewayStatus === 'PENDING') {
          order.paymentConfirmation.gatewayStatus = 'FAILED';
          await order.save();
        }
      }
      res.status(200).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Status query error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

export default router;
