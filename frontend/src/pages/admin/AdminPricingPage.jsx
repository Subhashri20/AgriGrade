import { useEffect, useState } from 'react';
import { FiDollarSign, FiClock, FiEdit2, FiX } from 'react-icons/fi';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  formatCurrency,
  formatDateTime,
  getGradeBadgeClass,
} from '../../utils/formatters';

const AdminPricingPage = () => {
  const toast = useToast();
  const [crops, setCrops] = useState([]);
  const [multipliers, setMultipliers] = useState({ A: 1.15, B: 1.0, C: 0.85 });
  const [loading, setLoading] = useState(true);

  const [editCrop, setEditCrop] = useState(null);
  const [priceForm, setPriceForm] = useState({ approvedPrice: '', comments: '', publish: true });
  const [saving, setSaving] = useState(false);

  const [historyCrop, setHistoryCrop] = useState(null);
  const [historyData, setHistoryData] = useState({ summary: null, history: [] });

  const loadPricing = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/pricing');
      setCrops(data.crops || []);
      if (data.gradeMultipliers) setMultipliers(data.gradeMultipliers);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPricing();
  }, []);

  const openPriceModal = (crop) => {
    const mult = multipliers[crop.qualityGrade] || 1;
    const suggested = Number((crop.expectedPrice * mult).toFixed(2));
    setEditCrop(crop);
    setPriceForm({
      approvedPrice: crop.approvedPrice || suggested,
      comments: crop.pricingComments || '',
      publish: crop.isPublished ?? true,
    });
  };

  const handleSavePrice = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put(`/pricing/${editCrop._id}`, {
        approvedPrice: Number(priceForm.approvedPrice),
        comments: priceForm.comments,
        publish: priceForm.publish,
      });
      toast.success(data.message);
      setEditCrop(null);
      await loadPricing();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openHistoryModal = async (crop) => {
    setHistoryCrop(crop);
    try {
      const { data } = await api.get(`/pricing/history/${crop._id}`);
      setHistoryData({ summary: data.summary, history: data.history || [] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-agri-dark">
          Crop Pricing & Valuation Management
        </h1>
        <p className="text-sm text-slate-500">
          Set grade-based selling prices, compare expected vs approved rates, and audit price history.
        </p>
      </div>

      <div className="card flex flex-wrap items-center gap-4 bg-agri-cream text-xs">
        <span className="font-bold text-agri-dark">Active Grade Multipliers:</span>
        <span className="rounded-lg bg-emerald-100 px-2.5 py-1 font-bold text-emerald-800">
          Grade A: ×{multipliers.A}
        </span>
        <span className="rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-800">
          Grade B: ×{multipliers.B}
        </span>
        <span className="rounded-lg bg-orange-100 px-2.5 py-1 font-bold text-orange-800">
          Grade C: ×{multipliers.C}
        </span>
      </div>

      <div className="card overflow-hidden p-0">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading approved crops...</div>
        ) : crops.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No approved crops available for pricing yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-agri-cream text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Crop & Farmer</th>
                  <th className="px-4 py-3.5">Grade / Score</th>
                  <th className="px-4 py-3.5">Qty (kg)</th>
                  <th className="px-4 py-3.5">Expected</th>
                  <th className="px-4 py-3.5">Approved</th>
                  <th className="px-4 py-3.5">Difference</th>
                  <th className="px-4 py-3.5">Total Crop Value</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {crops.map((crop) => (
                  <tr key={crop._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-slate-800">
                        {crop.cropName} ({crop.variety})
                      </p>
                      <p className="text-xs text-slate-500">Farmer: {crop.farmerId?.name}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded border px-2 py-0.5 text-xs font-bold ${getGradeBadgeClass(
                          crop.qualityGrade
                        )}`}
                      >
                        Grade {crop.qualityGrade} ({crop.qualityScore}/10)
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-700">
                      {crop.totalQuantityKg} kg
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {formatCurrency(crop.expectedPrice)}/kg
                    </td>
                    <td className="px-4 py-3.5 font-bold text-agri-dark">
                      {crop.approvedPrice ? `${formatCurrency(crop.approvedPrice)}/kg` : 'Not Set'}
                    </td>
                    <td className="px-4 py-3.5">
                      {crop.approvedPrice ? (
                        <span
                          className={`text-xs font-bold ${
                            crop.priceDifference >= 0 ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {crop.priceDifference >= 0 ? '+' : ''}
                          {formatCurrency(crop.priceDifference)}/kg
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      {crop.approvedPrice ? formatCurrency(crop.totalCropValue) : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => openPriceModal(crop)}
                          className="rounded-lg bg-agri-dark px-3 py-1.5 text-xs font-semibold text-white hover:bg-agri-primary"
                        >
                          <FiEdit2 className="mr-1 inline h-3.5 w-3.5" />
                          {crop.approvedPrice ? 'Edit Price' : 'Set Price'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openHistoryModal(crop)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <FiClock className="mr-1 inline h-3.5 w-3.5" />
                          History
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Set/Edit Price Modal */}
      {editCrop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-agri-dark">
                  Set Approved Selling Price
                </h3>
                <p className="text-xs text-slate-500">
                  {editCrop.cropName} • Grade {editCrop.qualityGrade} • {editCrop.totalQuantityKg} kg
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditCrop(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSavePrice} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-agri-cream p-3 text-xs">
                <div>
                  <p className="text-slate-500">Farmer Expected</p>
                  <p className="font-bold text-slate-800">
                    {formatCurrency(editCrop.expectedPrice)}/kg
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Grade Suggested</p>
                  <p className="font-bold text-agri-dark">
                    {formatCurrency(
                      editCrop.expectedPrice * (multipliers[editCrop.qualityGrade] || 1)
                    )}
                    /kg
                  </p>
                </div>
              </div>

              <div>
                <label className="label-text">Approved Price (₹ per kg)</label>
                <div className="relative">
                  <FiDollarSign className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.5"
                    value={priceForm.approvedPrice}
                    onChange={(e) =>
                      setPriceForm({ ...priceForm, approvedPrice: e.target.value })
                    }
                    className="input-field pl-10"
                  />
                </div>
              </div>

              {priceForm.approvedPrice > 0 && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs space-y-1">
                  <p>
                    <span className="font-semibold">Total Crop Value / Farmer Earnings:</span>{' '}
                    <span className="font-bold text-agri-dark">
                      {formatCurrency(editCrop.totalQuantityKg * Number(priceForm.approvedPrice))}
                    </span>
                  </p>
                  <p>
                    <span className="font-semibold">Difference vs Expected:</span>{' '}
                    <span className="font-bold">
                      {formatCurrency(Number(priceForm.approvedPrice) - editCrop.expectedPrice)}/kg
                    </span>
                  </p>
                </div>
              )}

              <div>
                <label className="label-text">Pricing Comments</label>
                <textarea
                  rows={2}
                  value={priceForm.comments}
                  onChange={(e) => setPriceForm({ ...priceForm, comments: e.target.value })}
                  className="input-field"
                  placeholder="Basis for pricing decision..."
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={priceForm.publish}
                  onChange={(e) => setPriceForm({ ...priceForm, publish: e.target.checked })}
                  className="h-4 w-4 rounded accent-agri-dark"
                />
                Publish listing on Buyer Marketplace
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditCrop(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : 'Save Approved Price'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Price History Modal */}
      {historyCrop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-agri-dark">
                  Price History — {historyCrop.cropName}
                </h3>
                <p className="text-xs text-slate-500">Audit log of approved pricing decisions</p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryCrop(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 max-h-80 space-y-3 overflow-y-auto">
              {historyData.history.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No price changes logged yet.
                </p>
              ) : (
                historyData.history.map((entry) => (
                  <div
                    key={entry._id}
                    className="rounded-xl border border-slate-200 bg-agri-cream/60 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span>Approved: {formatCurrency(entry.approvedPrice)}/kg</span>
                      <span className="text-slate-500">{formatDateTime(entry.changedAt)}</span>
                    </div>
                    <p className="mt-1 text-slate-600">
                      Expected: {formatCurrency(entry.expectedPrice)}/kg • Total Value:{' '}
                      {formatCurrency(entry.totalCropValue)} • By: {entry.adminId?.name || 'Admin'}
                    </p>
                    {entry.comments && (
                      <p className="mt-1 italic text-slate-500">“{entry.comments}”</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPricingPage;
