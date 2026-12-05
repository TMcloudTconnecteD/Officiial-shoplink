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
  }),
});

export const {
  useInitiatePaynectaPaymentMutation,
  useCheckPaynectaPaymentStatusMutation,
} = paynectaApiSlice;