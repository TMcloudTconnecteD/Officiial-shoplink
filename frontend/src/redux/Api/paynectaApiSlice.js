import { apiSlice } from './apiSlice';

export const paynectaApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    initiatePaynectaPayment: builder.mutation({
      query: ({ orderId, phone }) => ({
        url: '/api/payments/paynecta/initiate',
        method: 'POST',
        body: { orderId, phone },
      }),
      invalidatesTags: ['Order'],
    }),
    checkPaynectaPaymentStatus: builder.mutation({
      query: (orderId) => ({
        url: `/api/payments/paynecta/status/${orderId}`,
        method: 'GET',
      }),
      invalidatesTags: ['Order'],
    }),
    confirmPaynectaReceipt: builder.mutation({
      query: ({ orderId, receipt }) => ({
        url: '/api/payments/paynecta/confirm-receipt',
        method: 'POST',
        body: { orderId, receipt },
      }),
      invalidatesTags: ['Order', 'Notification'],
    }),
  }),
});

export const {
  useInitiatePaynectaPaymentMutation,
  useCheckPaynectaPaymentStatusMutation,
  useConfirmPaynectaReceiptMutation,
} = paynectaApiSlice;