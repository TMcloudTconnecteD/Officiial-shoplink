import { useState } from 'react';
import { toast } from 'react-toastify';
import { FaMobileAlt } from 'react-icons/fa';
import {
  useCheckPaynectaPaymentStatusMutation,
  useInitiatePaynectaPaymentMutation,
} from '../redux/Api/paynectaApiSlice';

const PaynectaButton = ({ orderId, totalPrice, initialPhone = '', pending = false, onSuccess, onRefresh }) => {
  const [phone, setPhone] = useState(initialPhone);
  const [initiatePayment, { isLoading: initiating }] = useInitiatePaynectaPaymentMutation();
  const [checkPayment, { isLoading: checking }] = useCheckPaynectaPaymentStatusMutation();

  const initiate = async () => {
    try {
      const result = await initiatePayment({ orderId, phone }).unwrap();
      toast.success(result.message || 'M-Pesa prompt sent. Approve it on your phone.');
      onRefresh?.();
    } catch (error) {
      toast.error(error?.data?.message || 'Could not start Paynecta payment.');
      onRefresh?.();
    }
  };

  const checkStatus = async () => {
    try {
      const result = await checkPayment(orderId).unwrap();
      const event = result.data?.event;
      if (event === 'payment.settled') {
        toast.success('Paynecta confirmed payment. Refreshing order…');
        onSuccess?.();
      } else if (event === 'payment.failed') {
        toast.error('Paynecta reports this payment did not complete.');
        onRefresh?.();
      } else {
        toast.info('Payment is still pending. Check again in about a minute.');
      }
    } catch (error) {
      toast.error(error?.data?.message || 'Could not check Paynecta payment.');
    }
  };

  return (
    <section className="mt-5 rounded-xl border border-teal-200 bg-teal-50 p-4">
      <div className="mb-3 flex items-center gap-2">
        <FaMobileAlt className="text-teal-700" aria-hidden="true" />
        <h3 className="font-semibold text-slate-900">Pay with Paynecta</h3>
      </div>
      <p className="mb-3 text-sm text-slate-600">KES {Number(totalPrice).toLocaleString()}</p>
      {pending ? (
        <button
          type="button"
          className="w-full rounded-lg bg-teal-800 px-4 py-3 font-semibold text-white disabled:opacity-60"
          disabled={checking}
          onClick={checkStatus}
        >
          {checking ? 'Checking payment…' : 'Check payment status'}
        </button>
      ) : (
        <>
          <label className="mb-3 block text-sm font-medium text-slate-700" htmlFor={`paynecta-phone-${orderId}`}>
            Safaricom phone number
          </label>
          <input
            id={`paynecta-phone-${orderId}`}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="07xx xxx xxx"
            className="mb-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900"
          />
          <button
            type="button"
            className="w-full rounded-lg bg-teal-800 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            disabled={initiating || !phone.trim()}
            onClick={initiate}
          >
            {initiating ? 'Sending prompt…' : 'Send M-Pesa prompt'}
          </button>
        </>
      )}
      <p className="mt-3 text-xs text-slate-600">
        Approve the prompt on your phone. The order updates only after Paynecta verifies payment.
      </p>
    </section>
  );
};

export default PaynectaButton;