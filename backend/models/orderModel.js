// models/orderModel.js
import mongoose from "mongoose";

const orderSchema = mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, required: false, ref: "User" },
    guestAccessTokenHash: { type: String, select: false, default: undefined },
    guestAccessTokenExpiresAt: { type: Date, select: false, default: undefined },
    shop: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "Shop" },
    orderItems: [
      {
        name: { type: String, required: true },
        qty: { type: Number, required: true },
        image: { type: String, required: true },
        price: { type: Number, required: true },
        shop: { type: mongoose.Schema.Types.ObjectId, ref: "Shop", default: null },
        product: {
          type: mongoose.Schema.Types.ObjectId,
          required: true,
          ref: "Product",
        },
      },
    ],

    shippingAddress: {
      phone: { type: String, required: true },
      city: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, required: true },
      apartment: { type: String },
      shopName: { type: String }, // added to store shop name
    },

    paymentMethod: {
      type: String,
      required: true,
    },

    finalPaymentMethod: {
      type: String,
      enum: ["PayPal", "M-Pesa", "Paynecta", "Cash", "ShopLink voucher", "ShopLink points"],
      default: null,
    },

    paymentConfirmation: {
      method: { type: String, enum: ["PayPal", "M-Pesa", "Paynecta", "Cash", "ShopLink voucher", "ShopLink points"], default: null },
      gatewayVerified: { type: Boolean, default: false },
      gatewayStatus: { type: String, default: null },
      gatewayCheckoutRequestId: { type: String, default: null },
      gatewayReference: { type: String, default: undefined },
      gatewayReceiptHash: { type: String, default: undefined },
      customerConfirmedAt: { type: Date, default: null },
      customerConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
      shopConfirmedAt: { type: Date, default: null },
      shopConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
      receiptNumber: { type: String, default: null },
    },

    paymentResult: {
      id: { type: String },
      status: { type: String },
      update_time: { type: String },
      email_address: { type: String },
      method: { type: String },
    },

    itemsPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },

    taxPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },

    shippingPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },

    totalPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },

    isPaid: {
      type: Boolean,
      required: true,
      default: false,
    },
    pointsAwardedAt: {
      type: Date,
      default: null,
    },
    rewardRedemption: {
      pointsReserved: { type: Number, default: 0, min: 0 },
      pointsRedeemed: { type: Number, default: 0, min: 0 },
      discountAmount: { type: Number, default: 0, min: 0 },
      reservedAt: { type: Date, default: null },
      redeemedAt: { type: Date, default: null },
      refundedAt: { type: Date, default: null },
      refundReference: { type: String, default: null },
    },

    // Store checkoutRequestId from M-Pesa STK push for reconciliation
    checkoutRequestId: {
      type: String,
    },

    paidAt: {
      type: Date,
    },

    isDelivered: {
      type: Boolean,
      required: true,
      default: false,
    },

    deliveredAt: {
      type: Date,
    },

    fulfillmentStatus: {
      type: String,
      enum: [
        "payment_confirmed",
        "prepared_for_shipping",
        "shipped",
        "arrived",
        "delivered",
        "receipt_confirmed",
      ],
      default: null,
    },

    statusHistory: [
      {
        status: {
          type: String,
          enum: [
            "payment_confirmed",
            "prepared_for_shipping",
            "shipped",
            "arrived",
            "delivered",
            "receipt_confirmed",
          ],
          required: true,
        },
        timestamp: { type: Date, required: true, default: Date.now },
        actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        actorRole: {
          type: String,
          enum: ["customer", "shop_admin", "super_admin", "system"],
          default: "system",
        },
      },
    ],

    shopFulfillments: [
      {
        shop: { type: mongoose.Schema.Types.ObjectId, ref: "Shop", required: true },
        fulfillmentStatus: {
          type: String,
          enum: [
            "payment_confirmed",
            "prepared_for_shipping",
            "shipped",
            "arrived",
            "delivered",
            "receipt_confirmed",
          ],
          default: null,
        },
        statusHistory: [
          {
            status: {
              type: String,
              enum: [
                "payment_confirmed",
                "prepared_for_shipping",
                "shipped",
                "arrived",
                "delivered",
                "receipt_confirmed",
              ],
              required: true,
            },
            timestamp: { type: Date, required: true, default: Date.now },
            actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
            actorRole: {
              type: String,
              enum: ["customer", "shop_admin", "super_admin", "system"],
              default: "system",
            },
          },
        ],
        deliveredAt: { type: Date, default: null },
        receiptConfirmedAt: { type: Date, default: null },
        receiptConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        sellerLoyaltyPointsAwarded: { type: Number, default: 0, min: 0 },
        sellerLoyaltyPointsAwardedAt: { type: Date, default: null },
      },
    ],

    receiptConfirmedAt: {
      type: Date,
      default: null,
    },

    receiptConfirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    sellerLoyaltyPointsAwarded: {
      type: Number,
      default: 0,
      min: 0,
    },

    sellerLoyaltyPointsAwardedAt: {
      type: Date,
      default: null,
    },
    mallBonusPointsAwardedAt: {
      type: Date,
      default: null,
    },
    mallBonusEligibility: {
      mall: { type: mongoose.Schema.Types.ObjectId, ref: "Shop", default: null },
      shops: [{ type: mongoose.Schema.Types.ObjectId, ref: "Shop" }],
      eligible: { type: Boolean, default: false },
    },

    referralVoucher: {
      redemption: { type: mongoose.Schema.Types.ObjectId, ref: "VoucherRedemption", default: null },
      rewardCredit: { type: mongoose.Schema.Types.ObjectId, ref: "RewardCredit", default: null },
      discountAmount: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ "paymentConfirmation.gatewayReference": 1 }, { unique: true, sparse: true });
orderSchema.index({ "paymentConfirmation.gatewayReceiptHash": 1 }, { unique: true, sparse: true });

const Order = mongoose.model("Order", orderSchema);
export default Order;
