import { useEffect, useState } from 'react';
import { FiDownload, FiPrinter, FiFilter } from 'react-icons/fi';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  exportToCSV,
  formatCurrency,
  formatDate,
  getGradeBadgeClass,
  getStatusBadgeClass,
} from '../../utils/formatters';

const AdminReportsPage = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('sales');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const [salesData, setSalesData] = useState({ summary: {}, monthlyRevenue: [], orders: [] });
  const [cropsData, setCropsData] = useState({ summary: {}, crops: [] });
  const [qualityData, setQualityData] = useState({ summary: {}, reports: [] });
  const [usersData, setUsersData] = useState({ summary: {}, users: [] });

  const loadReport = async (tab = activeTab) => {
    setLoading(true);
    try {
      const params = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (search.trim()) params.search = search.trim();

      if (tab === 'sales') {
        const { data } = await api.get('/reports/sales', { params });
        setSalesData(data);
      } else if (tab === 'crops') {
        const { data } = await api.get('/reports/crops', { params });
        setCropsData(data);
      } else if (tab === 'quality') {
        const { data } = await api.get('/reports/quality', { params });
        setQualityData(data);
      } else if (tab === 'users') {
        const { data } = await api.get('/reports/users', { params });
        setUsersData(data);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport(activeTab);
  }, [activeTab]);

  const handleExportCSV = () => {
    if (activeTab === 'sales') {
      exportToCSV(
        'agrigrade-sales-report',
        ['Order ID', 'Buyer', 'Farmer', 'Total Amount', 'Payment Status', 'Order Status', 'Date'],
        (salesData.orders || []).map((o) => [
          o.orderId,
          o.buyerId?.name || '',
          o.farmerId?.name || '',
          o.totalAmount,
          o.paymentStatus,
          o.orderStatus,
          formatDate(o.createdAt),
        ])
      );
    } else if (activeTab === 'crops') {
      exportToCSV(
        'agrigrade-crops-pricing-report',
        ['Crop Name', 'Category', 'Variety', 'Farmer', 'Qty (kg)', 'Expected Price', 'Approved Price', 'Grade', 'Status', 'Total Value'],
        (cropsData.crops || []).map((c) => [
          c.cropName,
          c.category,
          c.variety,
          c.farmerId?.name || '',
          c.totalQuantityKg,
          c.expectedPrice,
          c.approvedPrice || '',
          c.qualityGrade || '',
          c.status,
          c.totalCropValue,
        ])
      );
    } else if (activeTab === 'quality') {
      exportToCSV(
        'agrigrade-quality-report',
        ['Crop', 'Freshness', 'Appearance', 'Size', 'Damage', 'Cleanliness', 'Overall Score', 'Grade', 'Decision', 'Date'],
        (qualityData.reports || []).map((r) => [
          r.cropId?.cropName || '',
          r.freshnessScore,
          r.appearanceScore,
          r.sizeScore,
          r.damageScore,
          r.cleanlinessScore,
          r.overallScore,
          r.assignedGrade,
          r.decision,
          formatDate(r.inspectedAt),
        ])
      );
    } else if (activeTab === 'users') {
      exportToCSV(
        'agrigrade-users-report',
        ['Name', 'Email', 'Phone', 'Role', 'Address', 'Status', 'Registered On'],
        (usersData.users || []).map((u) => [
          u.name,
          u.email,
          u.phone,
          u.role,
          u.address,
          u.isActive ? 'Active' : 'Inactive',
          formatDate(u.createdAt),
        ])
      );
    }
    toast.success('CSV exported successfully.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-agri-dark">
            Reports & Analytics
          </h1>
          <p className="text-sm text-slate-500">
            Generate date-filtered reports across sales, crops, quality grades, and user registrations.
          </p>
        </div>
        <div className="no-print flex gap-2">
          <button type="button" onClick={handleExportCSV} className="btn-secondary">
            <FiDownload className="h-4 w-4" /> Export CSV
          </button>
          <button type="button" onClick={() => window.print()} className="btn-primary">
            <FiPrinter className="h-4 w-4" /> Print Report
          </button>
        </div>
      </div>

      {/* Report Type Tabs */}
      <div className="no-print flex flex-wrap gap-2">
        {[
          { key: 'sales', label: 'Orders, Sales & Revenue' },
          { key: 'crops', label: 'Crop Submissions & Pricing' },
          { key: 'quality', label: 'Quality & Grade Distribution' },
          { key: 'users', label: 'Farmer & Buyer Registrations' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === tab.key
                ? 'bg-agri-dark text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Date Range & Search Filters */}
      <div className="no-print card flex flex-wrap items-end gap-3">
        <div>
          <label className="label-text">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="input-field"
          />
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="label-text">Search Keyword</label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="input-field"
          />
        </div>
        <button type="button" onClick={() => loadReport(activeTab)} className="btn-primary">
          <FiFilter className="h-4 w-4" /> Apply Filters
        </button>
      </div>

      {loading ? (
        <div className="card p-8 text-center text-sm text-slate-500">Generating report...</div>
      ) : (
        <>
          {/* TAB 1: SALES & REVENUE */}
          {activeTab === 'sales' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="card">
                  <p className="text-xs font-bold uppercase text-slate-500">Total Orders</p>
                  <p className="mt-1 text-2xl font-extrabold text-agri-dark">
                    {salesData.summary?.totalOrders || 0}
                  </p>
                </div>
                <div className="card">
                  <p className="text-xs font-bold uppercase text-slate-500">Active / Completed</p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                    {salesData.summary?.activeOrCompletedOrders || 0}
                  </p>
                </div>
                <div className="card">
                  <p className="text-xs font-bold uppercase text-slate-500">Quantity Sold</p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-800">
                    {salesData.summary?.totalQuantityKg || 0} kg
                  </p>
                </div>
                <div className="card">
                  <p className="text-xs font-bold uppercase text-slate-500">Total Revenue</p>
                  <p className="mt-1 text-2xl font-extrabold text-amber-600">
                    {formatCurrency(salesData.summary?.totalRevenue || 0)}
                  </p>
                </div>
              </div>

              {salesData.monthlyRevenue?.length > 0 && (
                <div className="card">
                  <h3 className="mb-3 text-sm font-bold text-slate-800">Monthly Revenue Report</h3>
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={salesData.monthlyRevenue}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip formatter={(v) => formatCurrency(v)} />
                        <Bar dataKey="revenue" name="Revenue" fill="#166534" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              <div className="card overflow-x-auto p-0">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-agri-cream text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Order ID</th>
                      <th className="px-4 py-3">Buyer</th>
                      <th className="px-4 py-3">Farmer</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(salesData.orders || []).map((o) => (
                      <tr key={o._id}>
                        <td className="px-4 py-3 font-bold text-agri-dark">{o.orderId}</td>
                        <td className="px-4 py-3">{o.buyerId?.name}</td>
                        <td className="px-4 py-3">{o.farmerId?.name}</td>
                        <td className="px-4 py-3 font-bold">{formatCurrency(o.totalAmount)}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${getStatusBadgeClass(o.paymentStatus)}`}>
                            {o.paymentStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${getStatusBadgeClass(o.orderStatus)}`}>
                            {o.orderStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">{formatDate(o.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: CROPS & PRICING */}
          {activeTab === 'crops' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="card">
                  <p className="text-xs font-bold uppercase text-slate-500">Total Crops</p>
                  <p className="mt-1 text-2xl font-extrabold text-agri-dark">
                    {cropsData.summary?.totalCrops || 0}
                  </p>
                </div>
                <div className="card">
                  <p className="text-xs font-bold uppercase text-slate-500">Approved</p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                    {cropsData.summary?.approved || 0}
                  </p>
                </div>
                <div className="card">
                  <p className="text-xs font-bold uppercase text-slate-500">Pending</p>
                  <p className="mt-1 text-2xl font-extrabold text-amber-600">
                    {cropsData.summary?.pending || 0}
                  </p>
                </div>
                <div className="card">
                  <p className="text-xs font-bold uppercase text-slate-500">Total Volume</p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-800">
                    {cropsData.summary?.totalVolumeKg || 0} kg
                  </p>
                </div>
              </div>

              <div className="card overflow-x-auto p-0">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-agri-cream text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Crop</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Farmer</th>
                      <th className="px-4 py-3">Qty (kg)</th>
                      <th className="px-4 py-3">Expected</th>
                      <th className="px-4 py-3">Approved</th>
                      <th className="px-4 py-3">Grade</th>
                      <th className="px-4 py-3">Total Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(cropsData.crops || []).map((c) => (
                      <tr key={c._id}>
                        <td className="px-4 py-3 font-bold text-slate-800">{c.cropName}</td>
                        <td className="px-4 py-3 text-xs">{c.category}</td>
                        <td className="px-4 py-3 text-xs">{c.farmerId?.name}</td>
                        <td className="px-4 py-3">{c.totalQuantityKg}</td>
                        <td className="px-4 py-3">{formatCurrency(c.expectedPrice)}</td>
                        <td className="px-4 py-3 font-bold text-agri-dark">
                          {c.approvedPrice ? formatCurrency(c.approvedPrice) : '—'}
                        </td>
                        <td className="px-4 py-3">
                          {c.qualityGrade ? (
                            <span className={`rounded border px-2 py-0.5 text-xs font-bold ${getGradeBadgeClass(c.qualityGrade)}`}>
                              {c.qualityGrade}
                            </span>
                          ) : (
                            c.status
                          )}
                        </td>
                        <td className="px-4 py-3 font-bold">
                          {c.totalCropValue ? formatCurrency(c.totalCropValue) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: QUALITY & GRADE DISTRIBUTION */}
          {activeTab === 'quality' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="card">
                  <p className="text-xs font-bold uppercase text-slate-500">Total Inspections</p>
                  <p className="mt-1 text-2xl font-extrabold text-agri-dark">
                    {qualityData.summary?.totalInspections || 0}
                  </p>
                </div>
                <div className="card">
                  <p className="text-xs font-bold uppercase text-slate-500">Average Score</p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                    {qualityData.summary?.averageScore || 0} / 10
                  </p>
                </div>
              </div>

              {qualityData.summary?.gradeDistribution?.length > 0 && (
                <div className="card">
                  <h3 className="mb-3 text-sm font-bold text-slate-800">Grade Distribution</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={qualityData.summary.gradeDistribution}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="grade" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="count" name="Inspected Crops" fill="#eab308" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              <div className="card overflow-x-auto p-0">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-agri-cream text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Crop</th>
                      <th className="px-4 py-3">Fresh</th>
                      <th className="px-4 py-3">Appear</th>
                      <th className="px-4 py-3">Size</th>
                      <th className="px-4 py-3">Damage</th>
                      <th className="px-4 py-3">Clean</th>
                      <th className="px-4 py-3">Overall</th>
                      <th className="px-4 py-3">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(qualityData.reports || []).map((r) => (
                      <tr key={r._id}>
                        <td className="px-4 py-3 font-bold text-slate-800">
                          {r.cropId?.cropName || 'Removed Crop'}
                        </td>
                        <td className="px-4 py-3">{r.freshnessScore}</td>
                        <td className="px-4 py-3">{r.appearanceScore}</td>
                        <td className="px-4 py-3">{r.sizeScore}</td>
                        <td className="px-4 py-3">{r.damageScore}</td>
                        <td className="px-4 py-3">{r.cleanlinessScore}</td>
                        <td className="px-4 py-3 font-bold text-agri-dark">{r.overallScore}/10</td>
                        <td className="px-4 py-3">
                          <span className={`rounded border px-2 py-0.5 text-xs font-bold ${getGradeBadgeClass(r.assignedGrade)}`}>
                            {r.assignedGrade}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: USERS */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="card">
                  <p className="text-xs font-bold uppercase text-slate-500">Total Users</p>
                  <p className="mt-1 text-2xl font-extrabold text-agri-dark">
                    {usersData.summary?.totalUsers || 0}
                  </p>
                </div>
                <div className="card">
                  <p className="text-xs font-bold uppercase text-slate-500">Farmers</p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                    {usersData.summary?.farmersCount || 0}
                  </p>
                </div>
                <div className="card">
                  <p className="text-xs font-bold uppercase text-slate-500">Buyers</p>
                  <p className="mt-1 text-2xl font-extrabold text-blue-700">
                    {usersData.summary?.buyersCount || 0}
                  </p>
                </div>
                <div className="card">
                  <p className="text-xs font-bold uppercase text-slate-500">Active Accounts</p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-800">
                    {usersData.summary?.activeCount || 0}
                  </p>
                </div>
              </div>

              <div className="card overflow-x-auto p-0">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-agri-cream text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Phone</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Registered</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(usersData.users || []).map((u) => (
                      <tr key={u._id}>
                        <td className="px-4 py-3 font-bold text-slate-800">{u.name}</td>
                        <td className="px-4 py-3 text-xs">{u.email}</td>
                        <td className="px-4 py-3 text-xs">{u.phone}</td>
                        <td className="px-4 py-3 uppercase text-xs font-bold text-agri-dark">{u.role}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${getStatusBadgeClass(u.isActive ? 'active' : 'inactive')}`}>
                            {u.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">{formatDate(u.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AdminReportsPage;
