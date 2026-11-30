// routes/orderRoutes.js
import express from "express";
const router = express.Router();

import {
  createOrder,
  getAllOrders,
  getOrderFinancialSummary,
  getUserOrders,
  countTotalOrders,
  calculateTotalSales,
  calculateTotalSalesByDate,
  findOrderById,
  markOrderAsPaid,
  confirmCashPayment,
  updateOrderStatus,
  markOrderAsDelivered,
  confirmOrderReceipt,
  restoreOrderRewardPoints,
  getReceipt,
} from "../controllers/orderController.js";

import { authenticate, authorizeAdmin, optionalAuthenticate } from "../middlewares/authMiddlewares.js";

router
  .route("/")
  .post(optionalAuthenticate, createOrder)
  .get(authenticate, authorizeAdmin, getAllOrders);

router.route("/mine").get(authenticate, getUserOrders);
router.route("/total-orders").get(authenticate, countTotalOrders);
router.route("/total-sales").get(authenticate, calculateTotalSales);
router.route("/total-sales-by-date").get(authenticate, calculateTotalSalesByDate);
router.route("/financial-summary").get(authenticate, authorizeAdmin, getOrderFinancialSummary);
router.route("/:id/confirm-cash").put(authenticate, confirmCashPayment);
router.route("/:id/status").put(authenticate, updateOrderStatus);
router.route("/:id/confirm-receipt").put(authenticate, confirmOrderReceipt);
router.route("/:id/restore-reward-points").post(authenticate, restoreOrderRewardPoints);

// Guest orders require the one-time access token returned by the create-order request.
router.get("/:id/receipt", optionalAuthenticate, getReceipt);
router.get("/v2/:id/receipt", optionalAuthenticate, getReceipt);

// Authenticated customers and shops are authorized in the controller; guests must provide their order token.
router.route("/:id").get(optionalAuthenticate, findOrderById);
router.route("/:id/pay").put(authenticate, markOrderAsPaid);
router
  .route("/:id/deliver")
  .put(authenticate, authorizeAdmin, markOrderAsDelivered);

export default router;
