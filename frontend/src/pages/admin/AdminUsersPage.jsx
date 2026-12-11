import { useEffect, useState } from 'react';
import { FiSearch, FiEye, FiUserCheck, FiUserX, FiX } from 'react-icons/fi';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, getStatusBadgeClass } from '../../utils/formatters';

const AdminUsersPage = () => {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selectedDetail, setSelectedDetail] = useState(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = {};
      if (roleFilter !== 'all') params.role = roleFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();

      const { data } = await api.get('/users', { params });
      setUsers(data.users || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchUsers();
  };

  const handleToggleStatus = async (user) => {
    try {
      const { data } = await api.put(`/users/${user._id}/status`, {
        isActive: !user.isActive,
      });
      toast.success(data.message);
      setUsers((prev) =>
        prev.map((u) => (u._id === user._id ? { ...u, isActive: data.user.isActive } : u))
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const viewProfile = async (userId) => {
    try {
      const { data } = await api.get(`/users/${userId}`);
      setSelectedDetail(data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-agri-dark">
          Farmer & Buyer Management
        </h1>
        <p className="text-sm text-slate-500">
          Search registered users, inspect profile details, and activate or deactivate accounts.
        </p>
      </div>

      {/* Filters */}
      <div className="card flex flex-wrap items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-[220px]">
          <FiSearch className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone, or address..."
            className="input-field pl-10"
          />
        </form>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="input-field w-40"
        >
          <option value="all">All Roles</option>
          <option value="farmer">Farmers</option>
          <option value="buyer">Buyers</option>
          <option value="admin">Admins</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-40"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Deactivated</option>
        </select>
        <button type="button" onClick={fetchUsers} className="btn-primary">
          Search
        </button>
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No matching users found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-agri-cream text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Phone</th>
                  <th className="px-5 py-3.5">Address</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Joined</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-800">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-lg bg-agri-light px-2.5 py-0.5 text-xs font-bold uppercase text-agri-dark">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{u.phone}</td>
                    <td className="px-5 py-3.5 text-slate-600 max-w-[200px] truncate">
                      {u.address}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${getStatusBadgeClass(
                          u.isActive ? 'active' : 'inactive'
                        )}`}
                      >
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => viewProfile(u._id)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <FiEye className="mr-1 inline h-3.5 w-3.5" />
                          Profile
                        </button>
                        {u.role !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(u)}
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                              u.isActive
                                ? 'border border-red-200 text-red-600 hover:bg-red-50'
                                : 'border border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {u.isActive ? (
                              <>
                                <FiUserX className="mr-1 inline h-3.5 w-3.5" /> Deactivate
                              </>
                            ) : (
                              <>
                                <FiUserCheck className="mr-1 inline h-3.5 w-3.5" /> Activate
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* User Profile Detail Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-agri-dark">
                  {selectedDetail.user.name}
                </h3>
                <p className="text-xs text-slate-500 uppercase font-bold">
                  {selectedDetail.user.role} Account
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-agri-cream p-3 text-xs">
                <div>
                  <p className="text-slate-500">Email</p>
                  <p className="font-semibold text-slate-800">{selectedDetail.user.email}</p>
                </div>
                <div>
                  <p className="text-slate-500">Phone</p>
                  <p className="font-semibold text-slate-800">{selectedDetail.user.phone}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-slate-500">Address</p>
                  <p className="font-semibold text-slate-800">{selectedDetail.user.address}</p>
                </div>
              </div>

              {selectedDetail.user.role === 'farmer' && (
                <div className="rounded-xl border border-slate-200 p-3 text-xs space-y-1.5">
                  <p className="font-bold text-agri-dark">Farmer Profile & Stats</p>
                  <p>Farm Name: {selectedDetail.profile?.farmName || 'Not specified'}</p>
                  <p>Farm Size: {selectedDetail.profile?.farmSizeAcres || 0} acres</p>
                  <p>
                    Crops Submitted: {selectedDetail.stats?.cropsCount || 0} (Approved:{' '}
                    {selectedDetail.stats?.approvedCount || 0})
                  </p>
                  <p>Orders Received: {selectedDetail.stats?.ordersCount || 0}</p>
                </div>
              )}

              {selectedDetail.user.role === 'buyer' && (
                <div className="rounded-xl border border-slate-200 p-3 text-xs space-y-1.5">
                  <p className="font-bold text-agri-dark">Buyer Profile & Stats</p>
                  <p>Business: {selectedDetail.profile?.businessName || 'Individual'}</p>
                  <p>Buyer Type: {selectedDetail.profile?.buyerType || 'Individual'}</p>
                  <p>Total Orders: {selectedDetail.stats?.ordersCount || 0}</p>
                  <p>Total Spent: {formatCurrency(selectedDetail.stats?.totalSpent || 0)}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsersPage;
