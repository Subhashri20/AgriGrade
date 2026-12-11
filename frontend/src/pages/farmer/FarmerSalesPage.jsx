import { useEffect, useState } from 'react';
import { FiShoppingBag, FiDollarSign, FiCheckCircle } from 'react-icons/fi';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/StatCard';
import OrderTimeline from '../../components/OrderTimeline';
import EmptyState from '../../components/EmptyState';
import {
  formatCurrency,
  formatDateTime,
  getGradeBadgeClass,
  getStatusBadgeClass,
} from '../../utils/formatters';

const FarmerSalesPage = () => {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [approvedCrops, setApprovedCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const loadSales = async () => {
      try {
        const [ordersRes, cropsRes] = await Promise.all([
          api.get('/orders'),
          api.get('/crops/farmer/my-crops'),
        ]);
        setOrders(ordersRes.data.orders || []);
        setApprovedCrops(
          (cropsRes.data.crops || []).filter((c) => c.status === 'approved')
        );
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    loadSales();
  }, [toast]);

  const nonCancelled = orders.filter((o) => o.orderStatus !== 'Cancelled');
  const completedOrders = orders.filter((o) => o.orderStatus === 'Delivered');
  const totalEarnings = nonCancelled.reduce((s, o) => s + o.subtotal, 0);

  const filteredOrders = orders.filter((o) =>
    statusFilter === 'all' ? true : o.orderStatus === statusFilter
  );

  if (loading) {
    return <div className="card p-8 text-center text-sm text-slate-500">Loading sales & orders...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-agri-dark">
          Sales & Buyer Orders
        </h1>
        <p className="text-sm text-slate-500">
          Monitor your approved marketplace listings, buyer orders, delivery status, and earnings.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Approved Listings"
          value={approvedCrops.length}
          icon={FiCheckCircle}
          accent="green"
        />
        <StatCard
          title="Completed Sales"
          value={completedOrders.length}
          subtitle={`${orders.length} total orders`}
          icon={FiShoppingBag}
          accent="blue"
        />
        <StatCard
          title="Gross Crop Revenue"
          value={formatCurrency(totalEarnings)}
          icon={FiDollarSign}
          accent="gold"
        />
      </div>

      {/* Approved Crop Listings Summary */}
      <div className="card">
        <h3 className="mb-3 text-base font-bold text-slate-800">Your Approved Marketplace Lots</h3>
        {approvedCrops.length === 0 ? (
          <p className="text-sm text-slate-500">No approved crop listings yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">Crop</th>
                  <th className="py-2.5 pr-4">Grade</th>
                  <th className="py-2.5 pr-4">Approved Price</th>
                  <th className="py-2.5 pr-4">Stock Remaining</th>
                  <th className="py-2.5">Marketplace</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {approvedCrops.map((crop) => (
                  <tr key={crop._id}>
                    <td className="py-3 pr-4 font-semibold text-slate-800">
                      {crop.cropName} <span className="text-xs text-slate-500">({crop.variety})</span>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded border px-2 py-0.5 text-xs font-bold ${getGradeBadgeClass(
                          crop.qualityGrade
                        )}`}
                      >
                        Grade {crop.qualityGrade}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-bold text-agri-dark">
                      {crop.approvedPrice ? `${formatCurrency(crop.approvedPrice)}/kg` : 'Awaiting Price'}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {crop.availableQuantityKg} / {crop.totalQuantityKg} kg
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${getStatusBadgeClass(
                          crop.isPublished ? crop.availability : 'unpublished'
                        )}`}
                      >
                        {crop.isPublished ? crop.availability : 'Unpublished'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Buyer Orders Filter & List */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-800">Buyer Orders History</h3>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field w-48"
          >
            <option value="all">All Order Statuses</option>
            {['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              )
            )}
          </select>
        </div>

        {filteredOrders.length === 0 ? (
          <EmptyState
            icon={FiShoppingBag}
            title="No buyer orders yet"
            description="Orders placed by buyers for your approved crops will appear here with full tracking."
          />
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <div key={order._id} className="card space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <p className="text-sm font-extrabold text-agri-dark">{order.orderId}</p>
                    <p className="text-xs text-slate-500">
                      Buyer: {order.buyerId?.name} • {formatDateTime(order.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusBadgeClass(
                        order.paymentStatus
                      )}`}
                    >
                      Payment: {order.paymentStatus} ({order.paymentMethod})
                    </span>
                    <span className="text-base font-extrabold text-slate-900">
                      {formatCurrency(order.subtotal)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  {order.items.map((item) => (
                    <div
                      key={item._id}
                      className="flex items-center justify-between rounded-xl bg-agri-cream px-3 py-2 text-sm"
                    >
                      <span className="font-semibold text-slate-800">
                        {item.cropName} ({item.variety}) — {item.quantityKg} kg ×{' '}
                        {formatCurrency(item.pricePerKg)}
                      </span>
                      <span className="font-bold text-slate-900">
                        {formatCurrency(item.itemTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                <OrderTimeline status={order.orderStatus} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default FarmerSalesPage;
