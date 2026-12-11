import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiUsers,
  FiPackage,
  FiClock,
  FiCheckCircle,
  FiXCircle,
  FiShoppingBag,
  FiDollarSign,
  FiTrendingUp,
} from 'react-icons/fi';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/StatCard';
import { formatCurrency } from '../../utils/formatters';

const CHART_COLORS = ['#14532d', '#22c55e', '#eab308', '#3b82f6', '#ef4444', '#8b5cf6'];

const AdminDashboard = () => {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    stats: {
      totalFarmers: 0,
      totalBuyers: 0,
      totalCrops: 0,
      pendingInspections: 0,
      approvedCrops: 0,
      rejectedCrops: 0,
      totalOrders: 0,
      totalSales: 0,
      deliveredRevenue: 0,
    },
    charts: {
      cropsByCategory: [],
      qualityDistribution: [],
      monthlySales: [],
      orderStatusDistribution: [],
    },
  });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/reports/dashboard');
        setData({
          stats: res.data.stats,
          charts: res.data.charts,
        });
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [toast]);

  if (loading) {
    return <div className="card p-8 text-center text-sm text-slate-500">Loading Admin dashboard...</div>;
  }

  const { stats, charts } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-agri-dark">
            Admin Overview & Analytics
          </h1>
          <p className="text-sm text-slate-500">
            Real-time platform metrics across farmers, buyers, quality inspections, and orders.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/inspections" className="btn-primary">
            Pending Inspections ({stats.pendingInspections})
          </Link>
          <Link to="/admin/reports" className="btn-secondary">
            View Reports
          </Link>
        </div>
      </div>

      {/* 9 Statistics Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Registered Farmers"
          value={stats.totalFarmers}
          icon={FiUsers}
          accent="green"
        />
        <StatCard
          title="Registered Buyers"
          value={stats.totalBuyers}
          icon={FiUsers}
          accent="blue"
        />
        <StatCard
          title="Total Crops Submitted"
          value={stats.totalCrops}
          icon={FiPackage}
          accent="green"
        />
        <StatCard
          title="Pending Inspections"
          value={stats.pendingInspections}
          icon={FiClock}
          accent="gold"
        />
        <StatCard
          title="Approved Crops"
          value={stats.approvedCrops}
          icon={FiCheckCircle}
          accent="green"
        />
        <StatCard
          title="Rejected Crops"
          value={stats.rejectedCrops}
          icon={FiXCircle}
          accent="red"
        />
        <StatCard
          title="Total Orders"
          value={stats.totalOrders}
          icon={FiShoppingBag}
          accent="blue"
        />
        <StatCard
          title="Total Active Sales"
          value={formatCurrency(stats.totalSales)}
          icon={FiTrendingUp}
          accent="gold"
        />
        <StatCard
          title="Delivered Revenue"
          value={formatCurrency(stats.deliveredRevenue)}
          icon={FiDollarSign}
          accent="purple"
        />
      </div>

      {/* 4 Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Chart 1: Crop Submissions by Category */}
        <div className="card">
          <h3 className="mb-4 text-base font-bold text-slate-800">
            Crop Submissions by Category
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.cropsByCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Submissions" fill="#166534" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Crop Quality Distribution */}
        <div className="card">
          <h3 className="mb-4 text-base font-bold text-slate-800">
            Crop Quality Distribution
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.qualityDistribution.filter((d) => d.count > 0)}
                  dataKey="count"
                  nameKey="grade"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label
                >
                  {charts.qualityDistribution.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Monthly Sales */}
        <div className="card">
          <h3 className="mb-4 text-base font-bold text-slate-800">
            Monthly Sales Overview (₹)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthlySales}>
                <defs>
                  <linearGradient id="adminSalesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#eab308" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#eab308" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#ca8a04"
                  strokeWidth={2.5}
                  fill="url(#adminSalesGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Order Status Distribution */}
        <div className="card">
          <h3 className="mb-4 text-base font-bold text-slate-800">
            Order Status Distribution
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.orderStatusDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Orders" fill="#22c55e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
