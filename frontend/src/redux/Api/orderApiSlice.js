import { apiSlice } from "./apiSlice";
import { ORDERS_URL, PAYPAL_URL } from "../../redux/features/constants";

export const orderApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    createOrder: builder.mutation({
      query: (order) => ({
        url: ORDERS_URL,
        method: "POST",
        body: order,
      }),
      invalidatesTags: ["Order", "Notification"],
    }),

    getOrderDetails: builder.query({
      query: (id) => {
        const guestToken = sessionStorage.getItem(`shoplink_guest_order_${id}`);
        return {
          url: `${ORDERS_URL}/${id}`,
          ...(guestToken ? { headers: { "x-guest-order-token": guestToken } } : {}),
        };
      },
      providesTags: (_result, _error, id) => [{ type: "Order", id }],
    }),

    payOrder: builder.mutation({
      query: ({ orderId, details }) => ({
        url: `${ORDERS_URL}/${orderId}/pay`,
        method: "PUT",
        body: details,
      }),
      invalidatesTags: ["Order", "Notification"],
    }),

    confirmCashPayment: builder.mutation({
      query: ({ orderId, method = "Cash" }) => ({
        url: `${ORDERS_URL}/${orderId}/confirm-cash`,
        method: "PUT",
        body: { method },
      }),
      invalidatesTags: ["Order", "Notification"],
    }),

    getPaypalClientId: builder.query({
      query: () => ({
        url: PAYPAL_URL,
      }),
    }),

    getMyOrders: builder.query({
      query: () => ({
        url: `${ORDERS_URL}/mine`,
      }),
      providesTags: ["Order"],
      keepUnusedDataFor: 50,
    }),

    getOrders: builder.query({
      query: () => ({
        url: ORDERS_URL,
      }),
      providesTags: ["Order"],
    }),

    deliverOrder: builder.mutation({
      query: (input) => {
        const orderId = typeof input === "string" ? input : input.orderId;
        const shopId = typeof input === "string" ? null : input.shopId;
        return {
        url: `${ORDERS_URL}/${orderId}/deliver`,
        method: "PUT",
        ...(shopId ? { body: { shopId } } : {}),
        };
      },
      invalidatesTags: ["Order", "Notification"],
    }),

    updateOrderStatus: builder.mutation({
      query: ({ orderId, shopId, status }) => ({
        url: `${ORDERS_URL}/${orderId}/status`,
        method: "PUT",
        body: { status, ...(shopId ? { shopId } : {}) },
      }),
      invalidatesTags: ["Order", "Notification"],
    }),

    confirmOrderReceipt: builder.mutation({
      query: (input) => {
        const orderId = typeof input === "string" ? input : input.orderId;
        const shopId = typeof input === "string" ? null : input.shopId;
        return {
        url: `${ORDERS_URL}/${orderId}/confirm-receipt`,
        method: "PUT",
        ...(shopId ? { body: { shopId } } : {}),
        };
      },
      invalidatesTags: ["Order", "Notification"],
    }),

    getTotalOrders: builder.query({
      query: () => `${ORDERS_URL}/total-orders`,
    }),

    getTotalSales: builder.query({
      query: () => `${ORDERS_URL}/total-sales`,
    }),

    getTotalSalesByDate: builder.query({
      query: () => `${ORDERS_URL}/total-sales-by-date`,
    }),

    getOrderFinancialSummary: builder.query({
      query: () => `${ORDERS_URL}/financial-summary`,
      providesTags: ["Order"],
    }),
  }),
});

export const {
  useGetTotalOrdersQuery,
  useGetTotalSalesQuery,
  useGetTotalSalesByDateQuery,
  useGetOrderFinancialSummaryQuery,
  // ------------------
  useCreateOrderMutation,
  useGetOrderDetailsQuery,
  usePayOrderMutation,
  useConfirmCashPaymentMutation,
  useGetPaypalClientIdQuery,
  useGetMyOrdersQuery,
  useDeliverOrderMutation,
  useUpdateOrderStatusMutation,
  useConfirmOrderReceiptMutation,
  useGetOrdersQuery,
} = orderApiSlice;