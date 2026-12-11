import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiShoppingBag, FiXCircle } from 'react-icons/fi';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import OrderTimeline from '../../components/OrderTimeline';
import EmptyState from '../../components/EmptyState';
import {
  formatCurrency,
  formatDateTime,
  getStatusBadgeClass,
} from '../../utils/formatters';

const BuyerOrdersPage = () => {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = statusFilter !== 'all' ? { status: statusFilter } : {};
      const { data } = await api.get('/orders', { params });
      setOrders(data.orders || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  const handleCancelOrder = async (order) => {
    if (!window.confirm(`Cancel order ${order.orderId}? Stock will be restored.`)) return;
    try {
      const { data } = await api.put(`/orders/${order._id}/cancel`, {
        reason: 'Cancelled by buyer',
      });
      toast.success(data.message);
      await fetchOrders();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-agri-dark">
            My Orders & Tracking
          </h1>
          <p className="text-sm text-slate-500">
            Track order status from confirmation to delivery or cancel eligible orders.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-44"
        >
          <option value="all">All Orders</option>
          {['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map(
            (s) => (
              <option key={s} value={s}>
                {s}
              </option>
            )
          )}
        </select>
      </div>

      {loading ? (
        <div className="card p-8 text-center text-sm text-slate-500">Loading your orders...</div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={FiShoppingBag}
          title="No orders found"
          description="Browse quality-verified crops in the marketplace to place your first order."
          action={
            <Link to="/buyer/marketplace" className="btn-primary">
              Go to Marketplace
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const canCancel = ['Pending', 'Confirmed'].includes(order.orderStatus);
            return (
              <div key={order._id} className="card space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-base font-extrabold text-agri-dark">
                        {order.orderId}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${getStatusBadgeClass(
                          order.paymentStatus
                        )}`}
                      >
                        {order.paymentMethod}: {order.paymentStatus}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Farmer: {order.farmerId?.name} • Placed {formatDateTime(order.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-lg font-extrabold text-slate-900">
                      {formatCurrency(order.totalAmount)}
                    </span>
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => handleCancelOrder(order)}
                        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <FiXCircle className="mr-1 inline h-3.5 w-3.5" />
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  {order.items.map((item) => (
                    <div
                      key={item._id}
                      className="flex items-center justify-between rounded-xl bg-agri-cream px-3.5 py-2 text-xs"
                    >
                      <span className="font-semibold text-slate-800">
                        {item.cropName} ({item.variety}) • Grade {item.qualityGrade} •{' '}
                        {item.quantityKg} kg × {formatCurrency(item.pricePerKg)}
                      </span>
                      <span className="font-bold text-slate-900">
                        {formatCurrency(item.itemTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="text-xs text-slate-500">
                  Delivery to: {order.deliveryAddress?.recipientName},{' '}
                  {order.deliveryAddress?.street}, {order.deliveryAddress?.city},{' '}
                  {order.deliveryAddress?.state} - {order.deliveryAddress?.pincode}
                </div>

                <OrderTimeline status={order.orderStatus} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BuyerOrdersPage;
