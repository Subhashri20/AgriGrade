import { useEffect, useState } from 'react';
import { FiSearch, FiShoppingBag, FiXCircle } from 'react-icons/fi';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import OrderTimeline from '../../components/OrderTimeline';
import EmptyState from '../../components/EmptyState';
import {
  formatCurrency,
  formatDateTime,
  getStatusBadgeClass,
} from '../../utils/formatters';

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

const AdminOrdersPage = () => {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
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

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      const { data } = await api.put(`/orders/${orderId}/status`, {
        orderStatus: nextStatus,
      });
      toast.success(data.message);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleCancelOrder = async (order) => {
    const reason = window.prompt(`Enter cancellation reason for ${order.orderId}:`, 'Admin cancelled');
    if (reason === null) return;
    try {
      const { data } = await api.put(`/orders/${order._id}/cancel`, { reason });
      toast.success(data.message);
      await fetchOrders();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-agri-dark">
          Order & Fulfillment Management
        </h1>
        <p className="text-sm text-slate-500">
          Track buyer and farmer order details, verify payment status, and update delivery stages.
        </p>
      </div>

      <div className="card flex flex-wrap items-center gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchOrders();
          }}
          className="relative flex-1 min-w-[220px]"
        >
          <FiSearch className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, crop, or city..."
            className="input-field pl-10"
          />
        </form>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-44"
        >
          <option value="all">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button type="button" onClick={fetchOrders} className="btn-primary">
          Filter
        </button>
      </div>

      {loading ? (
        <div className="card p-8 text-center text-sm text-slate-500">Loading orders...</div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={FiShoppingBag}
          title="No orders found"
          description="Orders placed by buyers will appear here."
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order._id} className="card space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-base font-extrabold text-agri-dark">
                      {order.orderId}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${getStatusBadgeClass(
                        order.orderStatus
                      )}`}
                    >
                      {order.orderStatus}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${getStatusBadgeClass(
                        order.paymentStatus
                      )}`}
                    >
                      {order.paymentMethod}: {order.paymentStatus}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Placed: {formatDateTime(order.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    disabled={order.orderStatus === 'Cancelled' || order.orderStatus === 'Delivered'}
                    value={order.orderStatus}
                    onChange={(e) => handleStatusChange(order._id, e.target.value)}
                    className="input-field w-40 py-1.5 text-xs font-semibold"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  {!['Cancelled', 'Delivered'].includes(order.orderStatus) && (
                    <button
                      type="button"
                      onClick={() => handleCancelOrder(order)}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <FiXCircle className="mr-1 inline h-3.5 w-3.5" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-4 text-xs sm:grid-cols-3">
                <div className="rounded-xl bg-agri-cream p-3">
                  <p className="font-bold text-slate-700">Buyer Information</p>
                  <p className="mt-1 font-semibold text-slate-900">{order.buyerId?.name}</p>
                  <p className="text-slate-600">{order.buyerId?.email}</p>
                  <p className="text-slate-600">{order.buyerId?.phone}</p>
                </div>
                <div className="rounded-xl bg-agri-cream p-3">
                  <p className="font-bold text-slate-700">Farmer Information</p>
                  <p className="mt-1 font-semibold text-slate-900">{order.farmerId?.name}</p>
                  <p className="text-slate-600">{order.farmerId?.email}</p>
                  <p className="text-slate-600">{order.farmerId?.phone}</p>
                </div>
                <div className="rounded-xl bg-agri-cream p-3">
                  <p className="font-bold text-slate-700">Delivery Address</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {order.deliveryAddress?.recipientName}
                  </p>
                  <p className="text-slate-600">
                    {order.deliveryAddress?.street}, {order.deliveryAddress?.city},{' '}
                    {order.deliveryAddress?.state} - {order.deliveryAddress?.pincode}
                  </p>
                  <p className="text-slate-600">Phone: {order.deliveryAddress?.phone}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                {order.items.map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs"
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
                <div className="flex justify-end gap-4 pt-1 text-xs font-bold text-slate-700">
                  <span>Subtotal: {formatCurrency(order.subtotal)}</span>
                  <span>Delivery: {formatCurrency(order.deliveryCharge)}</span>
                  <span className="text-sm text-agri-dark">
                    Total: {formatCurrency(order.totalAmount)}
                  </span>
                </div>
              </div>

              <OrderTimeline status={order.orderStatus} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminOrdersPage;
