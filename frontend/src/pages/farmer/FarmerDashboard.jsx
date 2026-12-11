import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiPackage,
  FiClock,
  FiCheckCircle,
  FiXCircle,
  FiTrendingUp,
  FiDollarSign,
  FiPlus,
  FiArrowRight,
} from 'react-icons/fi';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/StatCard';
import {
  formatCurrency,
  formatDate,
  getGradeBadgeClass,
  getStatusBadgeClass,
  resolveImageUrl,
} from '../../utils/formatters';

const FarmerDashboard = () => {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalSubmitted: 0,
    pendingInspections: 0,
    approvedCrops: 0,
    rejectedCrops: 0,
    totalQuantitySoldKg: 0,
    totalEarnings: 0,
    salesOverview: [],
  });
  const [crops, setCrops] = useState([]);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const { data } = await api.get('/crops/farmer/my-crops');
        setStats(data.stats);
        setCrops(data.crops || []);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [toast]);

  if (loading) {
    return <div className="card p-8 text-center text-sm text-slate-500">Loading farmer dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-agri-dark">
            Farmer Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Track your crop inspections, assigned grades, approved prices, and sales earnings.
          </p>
        </div>
        <Link to="/farmer/crops?new=1" className="btn-primary">
          <FiPlus className="h-4 w-4" /> Submit New Crop
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Crops Submitted"
          value={stats.totalSubmitted}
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
          title="Total Quantity Sold"
          value={`${stats.totalQuantitySoldKg} kg`}
          icon={FiTrendingUp}
          accent="blue"
        />
        <StatCard
          title="Total Earnings"
          value={formatCurrency(stats.totalEarnings)}
          icon={FiDollarSign}
          accent="gold"
        />
      </div>

      {/* Sales Overview Chart & Recent Submissions */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="card lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-800">Sales Overview</h3>
              <p className="text-xs text-slate-500">Monthly revenue from buyer orders (₹)</p>
            </div>
          </div>
          {stats.salesOverview.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              No sales data recorded yet. Approved crops sold will appear here.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.salesOverview}>
                  <defs>
                    <linearGradient id="farmerRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#166534" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#166534" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Earnings"
                    stroke="#166534"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#farmerRev)"
                    {...{ dataKey: 'earnings' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-800">Recent Submissions</h3>
            <Link
              to="/farmer/crops"
              className="inline-flex items-center gap-1 text-xs font-semibold text-agri-primary hover:underline"
            >
              View All <FiArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {crops.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">
              No crops submitted yet.
            </p>
          ) : (
            <div className="space-y-3">
              {crops.slice(0, 5).map((crop) => (
                <div
                  key={crop._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-agri-cream/60 p-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={resolveImageUrl(crop.images?.[0]?.url)}
                      alt={crop.cropName}
                      className="h-11 w-11 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-800">{crop.cropName}</p>
                      <p className="text-xs text-slate-500">
                        {crop.totalQuantityKg} kg • {formatDate(crop.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${getStatusBadgeClass(
                        crop.status
                      )}`}
                    >
                      {crop.status}
                    </span>
                    {crop.qualityGrade && (
                      <p
                        className={`rounded border px-2 py-0.5 text-[10px] font-bold ${getGradeBadgeClass(
                          crop.qualityGrade
                        )}`}
                      >
                        Grade {crop.qualityGrade}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FarmerDashboard;
