import { useEffect, useState } from 'react';
import { FiPlus, FiTrash2, FiEye, FiEyeOff, FiTag } from 'react-icons/fi';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  formatCurrency,
  getGradeBadgeClass,
  getStatusBadgeClass,
  resolveImageUrl,
} from '../../utils/formatters';

const AdminMarketplacePage = () => {
  const toast = useToast();
  const [crops, setCrops] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [catForm, setCatForm] = useState({
    name: '',
    description: '',
    suggestedPriceMin: 15,
    suggestedPriceMax: 200,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [cropsRes, catRes] = await Promise.all([
        api.get('/crops', { params: { status: 'approved' } }),
        api.get('/categories?includeInactive=true'),
      ]);
      setCrops(cropsRes.data.crops || []);
      setCategories(catRes.data.categories || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTogglePublish = async (crop) => {
    try {
      const { data } = await api.put(`/crops/${crop._id}/publish`, {
        isPublished: !crop.isPublished,
      });
      toast.success(data.message);
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/categories', catForm);
      toast.success(data.message);
      setCatForm({ name: '', description: '', suggestedPriceMin: 15, suggestedPriceMax: 200 });
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Delete this crop category?')) return;
    try {
      await api.delete(`/categories/${id}`);
      toast.success('Category deleted.');
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-agri-dark">
          Marketplace & Category Management
        </h1>
        <p className="text-sm text-slate-500">
          Publish or unpublish quality-approved crop lots and manage platform crop categories.
        </p>
      </div>

      {/* Approved Listings Table */}
      <div className="card space-y-4">
        <h3 className="text-base font-bold text-slate-800">
          Approved Crop Listings ({crops.length})
        </h3>
        {loading ? (
          <p className="text-sm text-slate-500">Loading listings...</p>
        ) : crops.length === 0 ? (
          <p className="text-sm text-slate-500">No approved crops available yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">Crop</th>
                  <th className="py-2.5 pr-4">Grade</th>
                  <th className="py-2.5 pr-4">Price/kg</th>
                  <th className="py-2.5 pr-4">Stock Available</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Marketplace</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {crops.map((crop) => (
                  <tr key={crop._id}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveImageUrl(crop.images?.[0]?.url)}
                          alt={crop.cropName}
                          className="h-10 w-10 rounded-lg object-cover"
                        />
                        <div>
                          <p className="font-bold text-slate-800">
                            {crop.cropName} ({crop.variety})
                          </p>
                          <p className="text-xs text-slate-500">
                            {crop.category} • Farmer: {crop.farmerId?.name}
                          </p>
                        </div>
                      </div>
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
                      {crop.approvedPrice ? formatCurrency(crop.approvedPrice) : 'Not Set'}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{crop.availableQuantityKg} kg</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${getStatusBadgeClass(
                          crop.isPublished ? crop.availability : 'unpublished'
                        )}`}
                      >
                        {crop.isPublished ? crop.availability.replace('_', ' ') : 'Unpublished'}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(crop)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          crop.isPublished
                            ? 'border border-red-200 text-red-600 hover:bg-red-50'
                            : 'bg-agri-dark text-white hover:bg-agri-primary'
                        }`}
                      >
                        {crop.isPublished ? (
                          <>
                            <FiEyeOff className="h-3.5 w-3.5" /> Unpublish
                          </>
                        ) : (
                          <>
                            <FiEye className="h-3.5 w-3.5" /> Publish
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Category Management */}
      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={handleAddCategory} className="card space-y-4 self-start">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FiTag className="h-5 w-5 text-agri-primary" />
            <h3 className="text-base font-bold text-slate-800">Add Crop Category</h3>
          </div>
          <div>
            <label className="label-text">Category Name</label>
            <input
              type="text"
              required
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              className="input-field"
              placeholder="e.g., Spices & Herbs"
            />
          </div>
          <div>
            <label className="label-text">Description</label>
            <input
              type="text"
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              className="input-field"
              placeholder="Short description"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Min Price (₹/kg)</label>
              <input
                type="number"
                value={catForm.suggestedPriceMin}
                onChange={(e) =>
                  setCatForm({ ...catForm, suggestedPriceMin: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Max Price (₹/kg)</label>
              <input
                type="number"
                value={catForm.suggestedPriceMax}
                onChange={(e) =>
                  setCatForm({ ...catForm, suggestedPriceMax: e.target.value })
                }
                className="input-field"
              />
            </div>
          </div>
          <button type="submit" className="btn-primary w-full">
            <FiPlus className="h-4 w-4" /> Create Category
          </button>
        </form>

        <div className="card lg:col-span-2">
          <h3 className="mb-4 text-base font-bold text-slate-800">
            Crop Categories ({categories.length})
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {categories.map((cat) => (
              <div
                key={cat._id}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-agri-cream p-3.5"
              >
                <div>
                  <p className="text-sm font-bold text-agri-dark">{cat.name}</p>
                  <p className="text-xs text-slate-500">{cat.description || 'Active category'}</p>
                  <p className="mt-1 text-[11px] font-semibold text-slate-600">
                    Range: ₹{cat.suggestedPriceMin} – ₹{cat.suggestedPriceMax}/kg
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat._id)}
                  className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                  title="Delete category"
                >
                  <FiTrash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminMarketplacePage;
