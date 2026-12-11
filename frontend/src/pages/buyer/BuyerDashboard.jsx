import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiShoppingBag,
  FiClock,
  FiCheckCircle,
  FiXCircle,
  FiDollarSign,
  FiArrowRight,
  FiShoppingCart,
} from 'react-icons/fi';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/StatCard';
import {
  formatCurrency,
  formatDateTime,
  getStatusBadgeClass,
} from '../../utils/formatters';

const BuyerDashboard = () => {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalOrders: 0,
    activeOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    totalPurchaseAmount: 0,
  });
  const [recentPurchases, setRecentPurchases] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/orders/buyer/dashboard');
        setStats(data.stats);
        setRecentPurchases(data.recentPurchases || []);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [toast]);

  if (loading) {
    return <div className="card p-8 text-center text-sm text-slate-500">Loading buyer dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-agri-dark">
            Buyer Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Track your verified crop orders, active deliveries, and purchase history.
          </p>
        </div>
        <Link to="/buyer/marketplace" className="btn-primary">
          <FiShoppingCart className="h-4 w-4" /> Browse Marketplace
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard title="Total Orders" value={stats.totalOrders} icon={FiShoppingBag} accent="blue" />
        <StatCard title="Active Orders" value={stats.activeOrders} icon={FiClock} accent="gold" />
        <StatCard title="Completed" value={stats.completedOrders} icon={FiCheckCircle} accent="green" />
        <StatCard title="Cancelled" value={stats.cancelledOrders} icon={FiXCircle} accent="red" />
        <StatCard
          title="Total Purchased"
          value={formatCurrency(stats.totalPurchaseAmount)}
          icon={FiDollarSign}
          accent="gold"
        />
      </div>

      <div className="card">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-800">Recent Purchases</h3>
          <Link
            to="/buyer/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-agri-primary hover:underline"
          >
            View All Orders <FiArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentPurchases.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            You have not placed any orders yet.{' '}
            <Link to="/buyer/marketplace" className="font-bold text-agri-dark underline">
              Explore quality-verified crops
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">Order ID</th>
                  <th className="py-2.5 pr-4">Farmer</th>
                  <th className="py-2.5 pr-4">Items</th>
                  <th className="py-2.5 pr-4">Total</th>
                  <th className="py-2.5 pr-4">Payment</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentPurchases.map((order) => (
                  <tr key={order._id}>
                    <td className="py-3 pr-4 font-bold text-agri-dark">{order.orderId}</td>
                    <td className="py-3 pr-4 text-slate-700">{order.farmerId?.name}</td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {order.items.map((i) => `${i.cropName} (${i.quantityKg} kg)`).join(', ')}
                    </td>
                    <td className="py-3 pr-4 font-bold text-slate-900">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${getStatusBadgeClass(
                          order.paymentStatus
                        )}`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${getStatusBadgeClass(
                          order.orderStatus
                        )}`}
                      >
                        {order.orderStatus}
                      </span>
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {formatDateTime(order.createdAt)}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default BuyerDashboard;
