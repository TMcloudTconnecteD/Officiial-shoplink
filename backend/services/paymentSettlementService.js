import Order from '../models/orderModel.js';
import { notifyAdmins, notifyUser } from './notificationBadgeService.js';
import awardPaidOrderPoints from './rewardService.js';
import { generateOrderReceiptNumber } from '../utils/orderReceipt.js';

export const settleVerifiedPayment = async ({
  order,
  method,
  providerReference,
  providerReceipt = '',
  providerReceiptHash = null,
}) => {
  if (order.isPaid) {
    await awardPaidOrderPoints(order);
    return order;
  }

  const paidAt = new Date();
  const receiptNumber = generateOrderReceiptNumber(order._id, paidAt);
  const paymentConfirmedEntry = {
    status: 'payment_confirmed',
    timestamp: paidAt,
    actor: null,
    actorRole: 'system',
  };
  const paymentSet = {
    isPaid: true,
    paidAt,
    fulfillmentStatus: 'payment_confirmed',
    paymentMethod: method,
    finalPaymentMethod: method,
    paymentConfirmation: {
      method,
      gatewayVerified: true,
      gatewayStatus: 'COMPLETED',
      gatewayCheckoutRequestId: method === 'M-Pesa' ? providerReference : null,
      customerConfirmedAt: paidAt,
      customerConfirmedBy: order.user || null,
      shopConfirmedAt: null,
      shopConfirmedBy: null,
      receiptNumber,
    },
    paymentResult: {
      id: providerReceipt,
      status: 'COMPLETED',
      update_time: paidAt.toISOString(),
      email_address: '',
      method,
    },
  };
  if (providerReference) paymentSet.paymentConfirmation.gatewayReference = providerReference;
  if (providerReceiptHash) paymentSet.paymentConfirmation.gatewayReceiptHash = providerReceiptHash;
  const paymentPush = { statusHistory: paymentConfirmedEntry };
  if (order.shopFulfillments?.length > 0) {
    paymentSet['shopFulfillments.$[].fulfillmentStatus'] = 'payment_confirmed';
    paymentPush['shopFulfillments.$[].statusHistory'] = paymentConfirmedEntry;
  }

  const settledOrder = await Order.findOneAndUpdate(
    { _id: order._id, isPaid: false },
    { $set: paymentSet, $push: paymentPush },
    { new: true }
  );
  if (!settledOrder) {
    const latestOrder = await Order.findById(order._id);
    if (latestOrder?.isPaid) await awardPaidOrderPoints(latestOrder);
    return latestOrder;
  }

  await awardPaidOrderPoints(settledOrder);
  const notice = {
    type: 'payment',
    title: `${method} payment confirmed`,
    message: `${method} payment for order ${settledOrder._id} has been confirmed. Receipt ${receiptNumber}.`,
    link: `/order/${settledOrder._id}`,
  };
  const notifications = [notifyAdmins(notice, settledOrder.user)];
  if (settledOrder.user) notifications.push(notifyUser(settledOrder.user, notice));
  const results = await Promise.allSettled(notifications);
  results.filter((result) => result.status === 'rejected')
    .forEach((result) => console.error(`${method} payment notification failed:`, result.reason));
  return settledOrder;
};