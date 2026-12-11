const crypto = require('crypto');
const Razorpay = require('razorpay');

const isRazorpayConfigured = () => {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
};

const getRazorpayClient = () => {
  if (!isRazorpayConfigured()) return null;
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

const createPaymentOrder = async ({ amountInRupees, receipt }) => {
  const amountPaise = Math.round(Number(amountInRupees) * 100);
  if (isRazorpayConfigured()) {
    const client = getRazorpayClient();
    const order = await client.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
    });
    return {
      mode: 'razorpay_live_or_test',
      keyId: process.env.RAZORPAY_KEY_ID,
      razorpayOrderId: order.id,
      amount: order.amount,
      currency: order.currency,
    };
  }

  // Safe test mode when Razorpay keys are not configured:
  // Generate a signed test order ID; client completes test payment modal and
  // server verifies HMAC signature before marking payment as Paid.
  const testOrderId = `order_test_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  return {
    mode: 'simulated_test',
    keyId: 'rzp_test_agrigrade_demo',
    razorpayOrderId: testOrderId,
    amount: amountPaise,
    currency: 'INR',
  };
};

const computeSignature = (razorpayOrderId, razorpayPaymentId) => {
  const secret = isRazorpayConfigured()
    ? process.env.RAZORPAY_KEY_SECRET
    : `${process.env.JWT_SECRET}_razorpay_test_mode`;

  return crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
};

const verifyPaymentSignature = ({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) => {
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }
  const expected = computeSignature(razorpayOrderId, razorpayPaymentId);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(razorpaySignature), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

module.exports = {
  isRazorpayConfigured,
  createPaymentOrder,
  computeSignature,
  verifyPaymentSignature,
};
