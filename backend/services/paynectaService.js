import axios from 'axios';

const API_BASE_URL = 'https://api.paynecta.co.ke/v1';
let cachedToken = null;
let tokenExpiresAt = 0;

const getCredentials = () => {
  const publicKey = process.env.PAYNECTA_PUBLIC_KEY;
  const secretKey = process.env.PAYNECTA_SECRET_KEY;
  if (!publicKey || !secretKey) {
    const error = new Error('Paynecta server credentials are not configured.');
    error.statusCode = 503;
    throw error;
  }
  return { publicKey, secretKey };
};

const providerError = (error) => {
  const response = error.response;
  const message = response?.data?.message || error.message || 'Paynecta request failed.';
  const result = new Error(message);
  result.statusCode = response?.status || 502;
  result.providerCode = response?.data?.code;
  throw result;
};

const getAccessToken = async () => {
  if (cachedToken && Date.now() < tokenExpiresAt - 60_000) return cachedToken;

  const { publicKey, secretKey } = getCredentials();
  try {
    const { data } = await axios.post(`${API_BASE_URL}/auth/token`, null, {
      auth: { username: publicKey, password: secretKey },
      timeout: 15000,
    });
    if (!data?.status || !data.data?.access_token) {
      throw new Error(data?.message || 'Paynecta did not issue an access token.');
    }
    cachedToken = data.data.access_token;
    tokenExpiresAt = Date.now() + Number(data.data.expires_in || 3600) * 1000;
    return cachedToken;
  } catch (error) {
    providerError(error);
  }
};

const request = async (path, method = 'GET', body) => {
  const token = await getAccessToken();
  try {
    const { data } = await axios.request({
      url: `${API_BASE_URL}${path}`,
      method,
      data: body,
      headers: { Authorization: `Bearer ${token}` },
      timeout: 15000,
    });
    if (!data?.status) {
      const error = new Error(data?.message || 'Paynecta request was not accepted.');
      error.statusCode = 502;
      error.providerCode = data?.code;
      throw error;
    }
    return data.data;
  } catch (error) {
    providerError(error);
  }
};

export const initiatePaynectaStkPush = async ({ orderReference, phone, amount }) => {
  const tapflow = process.env.PAYNECTA_TAPFLOW || 'shoplink';
  const account = await request('/whoami');
  if (account?.account?.direct_stk !== true) {
    const error = new Error('Paynecta Direct STK Push is not approved for this account.');
    error.statusCode = 403;
    throw error;
  }
  return request('/stk_push', 'POST', {
    tapflow,
    phone,
    amount,
    reference: orderReference,
    description: `ShopLink order ${orderReference}`,
  });
};

export const getPaynectaPayment = async (reference) => (
  request(`/transactions/${encodeURIComponent(reference)}`)
);

export const findPaynectaPaymentsByReceipt = async (receipt) => (
  request(`/transactions?purpose=collection&search=${encodeURIComponent(receipt)}&per_page=100&page=1`)
);