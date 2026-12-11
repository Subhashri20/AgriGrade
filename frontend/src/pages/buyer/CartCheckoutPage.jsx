import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiTrash2,
  FiShoppingBag,
  FiCheckCircle,
  FiCreditCard,
  FiTruck,
  FiShield,
} from 'react-icons/fi';
import api, { getErrorMessage } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import EmptyState from '../../components/EmptyState';
import { formatCurrency, getGradeBadgeClass, resolveImageUrl } from '../../utils/formatters';

const CartCheckoutPage = () => {
  const { cart, updateCartItem, removeCartItem, fetchCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressIdx, setSelectedAddressIdx] = useState(0);
  const [customAddress, setCustomAddress] = useState({
    label: 'Delivery',
    recipientName: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [useCustomAddress, setUseCustomAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [placingOrder, setPlacingOrder] = useState(false);

  // Payment Verification Modal state for Online Payment
  const [pendingPaymentOrder, setPendingPaymentOrder] = useState(null);
  const [verifyingPayment, setVerifyingPayment] = useState(false);

  // Confirmed Orders view
  const [confirmedOrders, setConfirmedOrders] = useState(null);

  useEffect(() => {
    api
      .get('/users/profile')
      .then((res) => {
        const saved = res.data.profile?.deliveryAddresses || [];
        setAddresses(saved);
        if (saved.length === 0) {
          setUseCustomAddress(true);
          setCustomAddress((prev) => ({
            ...prev,
            recipientName: res.data.user?.name || '',
            phone: res.data.user?.phone || '',
            street: res.data.user?.address || '',
          }));
        }
      })
      .catch(() => {});
  }, []);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    const chosenAddress = useCustomAddress ? customAddress : addresses[selectedAddressIdx];

    if (
      !chosenAddress ||
      !chosenAddress.recipientName ||
      !chosenAddress.phone ||
      !chosenAddress.street ||
      !chosenAddress.city ||
      !chosenAddress.state ||
      !chosenAddress.pincode
    ) {
      toast.error('Please provide a complete delivery address including city, state, and PIN code.');
      return;
    }

    setPlacingOrder(true);
    try {
      const { data } = await api.post('/orders', {
        deliveryAddress: chosenAddress,
        paymentMethod,
      });

      await fetchCart();

      if (paymentMethod === 'COD') {
        toast.success(data.message);
        setConfirmedOrders(data.orders);
      } else {
        setPendingPaymentOrder({
          orders: data.orders,
          paymentOrder: data.paymentOrder,
        });
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleTestPaymentAction = async (outcome) => {
    if (!pendingPaymentOrder?.paymentOrder) return;
    setVerifyingPayment(true);
    try {
      const { razorpayOrderId } = pendingPaymentOrder.paymentOrder;
      const simRes = await api.post('/orders/payment/test-complete', {
        razorpayOrderId,
        outcome,
      });

      if (outcome === 'fail' || simRes.data?.failed) {
        toast.error('Online payment failed or was declined. Order remains Payment Failed.');
        setPendingPaymentOrder(null);
        navigate('/buyer/orders');
        return;
      }

      const verifyRes = await api.post('/orders/payment/verify', {
        razorpayOrderId: simRes.data.razorpayOrderId,
        razorpayPaymentId: simRes.data.razorpayPaymentId,
        razorpaySignature: simRes.data.razorpaySignature,
      });

      toast.success(verifyRes.data.message);
      setConfirmedOrders(verifyRes.data.orders);
      setPendingPaymentOrder(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Payment verification failed.'));
    } finally {
      setVerifyingPayment(false);
    }
  };

  if (confirmedOrders) {
    return (
      <div className="card mx-auto max-w-2xl space-y-5 p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <FiCheckCircle className="h-9 w-9" />
        </div>
        <h1 className="font-display text-2xl font-extrabold text-agri-dark">
          Order Confirmed!
        </h1>
        <p className="text-sm text-slate-600">
          Thank you for purchasing quality-verified crops on AgriGrade. Your order has been sent to the farmer(s).
        </p>

        <div className="space-y-3 text-left">
          {confirmedOrders.map((ord) => (
            <div
              key={ord._id}
              className="rounded-xl border border-emerald-200 bg-agri-cream p-4 text-sm"
            >
              <div className="flex items-center justify-between font-bold text-agri-dark">
                <span>Order ID: {ord.orderId}</span>
                <span>{formatCurrency(ord.totalAmount)}</span>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Payment: {ord.paymentMethod} ({ord.paymentStatus}) • Status: {ord.orderStatus}
              </p>
            </div>
          ))}
        </div>

        <div className="flex justify-center gap-3 pt-2">
          <Link to="/buyer/orders" className="btn-primary">
            Track My Orders
          </Link>
          <Link to="/buyer/marketplace" className="btn-secondary">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-agri-dark">
          Shopping Cart & Checkout
        </h1>
        <p className="text-sm text-slate-500">
          Review your verified crop quantities, choose delivery address, and complete checkout.
        </p>
      </div>

      {cart.items.length === 0 ? (
        <EmptyState
          icon={FiShoppingBag}
          title="Your cart is empty"
          description="Explore the AgriGrade marketplace to add quality-graded produce to your cart."
          action={
            <Link to="/buyer/marketplace" className="btn-primary">
              Browse Marketplace
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Cart Items */}
          <div className="space-y-4 lg:col-span-2">
            {cart.items.map((item) => (
              <div
                key={item._id}
                className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={item.cropName}
                    className="h-20 w-20 rounded-xl object-cover shrink-0 border border-slate-100"
                  />
                  <div>
                    <h3 className="font-bold text-slate-900">{item.cropName}</h3>
                    <p className="text-xs text-slate-500">
                      {item.variety} • Farmer: {item.farmerName}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-bold ${getGradeBadgeClass(
                          item.qualityGrade
                        )}`}
                      >
                        Grade {item.qualityGrade}
                      </span>
                      <span className="text-xs font-bold text-agri-dark">
                        {formatCurrency(item.pricePerKg)}/kg
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        item.quantityKg > 1 && updateCartItem(item._id, item.quantityKg - 1)
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 font-bold hover:bg-slate-50"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      max={item.availableQuantityKg}
                      value={item.quantityKg}
                      onChange={(e) => {
                        const val = Math.max(
                          1,
                          Math.min(item.availableQuantityKg, Number(e.target.value) || 1)
                        );
                        updateCartItem(item._id, val);
                      }}
                      className="input-field w-16 py-1 text-center text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        item.quantityKg < item.availableQuantityKg &&
                        updateCartItem(item._id, item.quantityKg + 1)
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 font-bold hover:bg-slate-50"
                    >
                      +
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="font-bold text-slate-900">{formatCurrency(item.lineTotal)}</p>
                    <p className="text-[10px] text-slate-400">
                      Max {item.availableQuantityKg} kg
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeCartItem(item._id)}
                    className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                    title="Remove item"
                  >
                    <FiTrash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Checkout Panel */}
          <form onSubmit={handlePlaceOrder} className="card space-y-5 self-start">
            <h3 className="font-display text-lg font-bold text-agri-dark">
              Checkout Summary
            </h3>

            {/* Delivery Address Selection */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="label-text mb-0">Delivery Address</label>
                {addresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setUseCustomAddress((u) => !u)}
                    className="text-xs font-semibold text-agri-primary hover:underline"
                  >
                    {useCustomAddress ? 'Use Saved Address' : '+ Enter New Address'}
                  </button>
                )}
              </div>

              {!useCustomAddress && addresses.length > 0 ? (
                <div className="space-y-2">
                  {addresses.map((addr, idx) => (
                    <label
                      key={addr._id || idx}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs ${
                        selectedAddressIdx === idx
                          ? 'border-agri-dark bg-agri-light/40'
                          : 'border-slate-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name="savedAddress"
                        checked={selectedAddressIdx === idx}
                        onChange={() => setSelectedAddressIdx(idx)}
                        className="mt-0.5 accent-agri-dark"
                      />
                      <div>
                        <p className="font-bold text-slate-800">
                          {addr.label} — {addr.recipientName}
                        </p>
                        <p className="text-slate-600">{addr.street}</p>
                        <p className="text-slate-500">
                          {[addr.city, addr.state, addr.pincode].filter(Boolean).join(', ')} •{' '}
                          {addr.phone}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    required
                    placeholder="Recipient Name"
                    value={customAddress.recipientName}
                    onChange={(e) =>
                      setCustomAddress({ ...customAddress, recipientName: e.target.value })
                    }
                    className="input-field"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Phone Number"
                    value={customAddress.phone}
                    onChange={(e) =>
                      setCustomAddress({ ...customAddress, phone: e.target.value })
                    }
                    className="input-field"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Street / Locality"
                    value={customAddress.street}
                    onChange={(e) =>
                      setCustomAddress({ ...customAddress, street: e.target.value })
                    }
                    className="input-field"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="City"
                      value={customAddress.city}
                      onChange={(e) =>
                        setCustomAddress({ ...customAddress, city: e.target.value })
                      }
                      className="input-field"
                    />
                    <input
                      type="text"
                      required
                      placeholder="State"
                      value={customAddress.state}
                      onChange={(e) =>
                        setCustomAddress({ ...customAddress, state: e.target.value })
                      }
                      className="input-field"
                    />
                    <input
                      type="text"
                      required
                      placeholder="PIN Code"
                      value={customAddress.pincode}
                      onChange={(e) =>
                        setCustomAddress({ ...customAddress, pincode: e.target.value })
                      }
                      className="input-field"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Payment Method */}
            <div className="space-y-2">
              <label className="label-text">Payment Method</label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('COD')}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-bold ${
                    paymentMethod === 'COD'
                      ? 'border-agri-dark bg-agri-light/50 text-agri-dark'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <FiTruck className="h-4 w-4" />
                  Cash on Delivery
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('RAZORPAY')}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-bold ${
                    paymentMethod === 'RAZORPAY'
                      ? 'border-agri-dark bg-agri-light/50 text-agri-dark'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <FiCreditCard className="h-4 w-4" />
                  Online (Razorpay)
                </button>
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="space-y-2 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal ({cart.totalQuantityKg} kg)</span>
                <span>{formatCurrency(cart.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charges</span>
                <span>
                  {cart.deliveryCharge === 0 ? (
                    <span className="font-bold text-emerald-700">FREE</span>
                  ) : (
                    formatCurrency(cart.deliveryCharge)
                  )}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-extrabold text-agri-dark">
                <span>Total Amount</span>
                <span>{formatCurrency(cart.totalAmount)}</span>
              </div>
            </div>

            <button type="submit" disabled={placingOrder} className="btn-primary w-full py-3">
              {placingOrder
                ? 'Placing Order...'
                : paymentMethod === 'COD'
                ? 'Place Order (Cash on Delivery)'
                : 'Proceed to Payment'}
            </button>
          </form>
        </div>
      )}

      {/* Razorpay Safe Test Mode Verification Modal */}
      {pendingPaymentOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                <FiShield className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Razorpay Test Payment Gateway
                </h3>
                <p className="text-xs text-slate-500">
                  Order Ref: {pendingPaymentOrder.paymentOrder?.razorpayOrderId}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-agri-cream p-4 text-center">
              <p className="text-xs uppercase font-bold text-slate-500">Payable Amount</p>
              <p className="mt-1 font-display text-3xl font-extrabold text-agri-dark">
                {formatCurrency((pendingPaymentOrder.paymentOrder?.amount || 0) / 100)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Signature verification is enforced on the server before marking Paid.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={verifyingPayment}
                onClick={() => handleTestPaymentAction('success')}
                className="btn-primary w-full py-3"
              >
                {verifyingPayment ? 'Verifying Signature...' : 'Complete & Verify Test Payment'}
              </button>
              <button
                type="button"
                disabled={verifyingPayment}
                onClick={() => handleTestPaymentAction('fail')}
                className="btn-danger w-full py-2.5"
              >
                Simulate Payment Failure
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartCheckoutPage;
