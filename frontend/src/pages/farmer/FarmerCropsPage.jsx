import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiEye,
  FiX,
  FiUploadCloud,
  FiAward,
  FiAlertTriangle,
} from 'react-icons/fi';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import EmptyState from '../../components/EmptyState';
import {
  formatCurrency,
  formatDate,
  getGradeBadgeClass,
  getStatusBadgeClass,
  resolveImageUrl,
} from '../../utils/formatters';

const INITIAL_FORM = {
  cropName: '',
  category: '',
  variety: '',
  description: '',
  quantity: '',
  unit: 'kg',
  harvestDate: '',
  location: '',
  expectedPrice: '',
  notes: '',
};

const FarmerCropsPage = () => {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [crops, setCrops] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(searchParams.get('new') === '1');
  const [editingCrop, setEditingCrop] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [removeImageIds, setRemoveImageIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [reportModalCrop, setReportModalCrop] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [cropsRes, catRes] = await Promise.all([
        api.get('/crops/farmer/my-crops'),
        api.get('/categories'),
      ]);
      setCrops(cropsRes.data.crops || []);
      const cats = catRes.data.categories || [];
      setCategories(cats);
      if (cats.length > 0 && !form.category) {
        setForm((prev) => ({ ...prev, category: cats[0].name }));
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openCreateModal = () => {
    setEditingCrop(null);
    setForm({
      ...INITIAL_FORM,
      category: categories[0]?.name || 'Grains & Cereals',
    });
    setSelectedFiles([]);
    setRemoveImageIds([]);
    setModalOpen(true);
  };

  const openEditModal = (crop) => {
    setEditingCrop(crop);
    setForm({
      cropName: crop.cropName,
      category: crop.category,
      variety: crop.variety,
      description: crop.description,
      quantity: crop.quantity,
      unit: crop.unit,
      harvestDate: crop.harvestDate ? crop.harvestDate.slice(0, 10) : '',
      location: crop.location,
      expectedPrice: crop.expectedPrice,
      notes: crop.notes || '',
    });
    setSelectedFiles([]);
    setRemoveImageIds([]);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingCrop(null);
    if (searchParams.get('new')) {
      setSearchParams({});
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        formData.append(key, val);
      });
      selectedFiles.forEach((file) => {
        formData.append('images', file);
      });
      if (editingCrop && removeImageIds.length > 0) {
        formData.append('removeImageIds', removeImageIds.join(','));
      }

      if (editingCrop) {
        await api.put(`/crops/${editingCrop._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Crop updated successfully.');
      } else {
        await api.post('/crops', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Crop submitted for quality inspection!');
      }

      closeModal();
      await fetchData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (crop) => {
    if (!window.confirm(`Delete "${crop.cropName} (${crop.variety})"?`)) return;
    try {
      await api.delete(`/crops/${crop._id}`);
      toast.success('Crop submission deleted.');
      await fetchData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const filteredCrops = crops.filter((c) =>
    statusFilter === 'all' ? true : c.status === statusFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-agri-dark">
            My Crop Submissions & Inspections
          </h1>
          <p className="text-sm text-slate-500">
            Submit harvests, edit pending lots, and review quality inspection reports.
          </p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn-primary">
          <FiPlus className="h-4 w-4" /> Add New Crop
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: `All (${crops.length})` },
          { key: 'pending', label: `Pending (${crops.filter((c) => c.status === 'pending').length})` },
          { key: 'approved', label: `Approved (${crops.filter((c) => c.status === 'approved').length})` },
          { key: 'rejected', label: `Rejected (${crops.filter((c) => c.status === 'rejected').length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              statusFilter === tab.key
                ? 'bg-agri-dark text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Crops Grid */}
      {loading ? (
        <div className="card p-8 text-center text-sm text-slate-500">Loading your crops...</div>
      ) : filteredCrops.length === 0 ? (
        <EmptyState
          icon={FiAward}
          title="No crop submissions found"
          description="Submit your harvest with images and expected pricing to initiate Admin quality inspection."
          action={
            <button type="button" onClick={openCreateModal} className="btn-primary">
              <FiPlus className="h-4 w-4" /> Submit First Crop
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredCrops.map((crop) => {
            const report = crop.latestQualityReport;
            return (
              <div key={crop._id} className="card flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start gap-4">
                    <img
                      src={resolveImageUrl(crop.images?.[0]?.url)}
                      alt={crop.cropName}
                      className="h-24 w-24 rounded-xl object-cover shrink-0 border border-slate-100"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-lg font-bold text-slate-900 truncate">
                          {crop.cropName}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${getStatusBadgeClass(
                            crop.status
                          )}`}
                        >
                          {crop.status}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-slate-500">
                        {crop.category} • Variety: {crop.variety}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                          Total: {crop.quantity} {crop.unit} ({crop.totalQuantityKg} kg)
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                          Available: {crop.availableQuantityKg} kg
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Pricing & Grade Summary */}
                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-agri-cream p-3 text-xs sm:grid-cols-4">
                    <div>
                      <p className="text-slate-500">Expected Price</p>
                      <p className="mt-0.5 font-bold text-slate-800">
                        {formatCurrency(crop.expectedPrice)}/kg
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Approved Price</p>
                      <p className="mt-0.5 font-bold text-agri-dark">
                        {crop.approvedPrice ? `${formatCurrency(crop.approvedPrice)}/kg` : 'Pending'}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Quality Grade</p>
                      <p className="mt-0.5">
                        {crop.qualityGrade ? (
                          <span
                            className={`inline-block rounded border px-2 py-0.5 font-bold ${getGradeBadgeClass(
                              crop.qualityGrade
                            )}`}
                          >
                            Grade {crop.qualityGrade}
                          </span>
                        ) : (
                          <span className="font-semibold text-slate-500">—</span>
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Quality Score</p>
                      <p className="mt-0.5 font-bold text-slate-800">
                        {crop.qualityScore ? `${crop.qualityScore} / 10` : '—'}
                      </p>
                    </div>
                  </div>

                  {crop.status === 'rejected' && crop.rejectionReason && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                      <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <p className="font-bold">Rejection Reason:</p>
                        <p>{crop.rejectionReason}</p>
                      </div>
                    </div>
                  )}

                  {report && report.comments && (
                    <p className="mt-2 text-xs text-slate-600">
                      <span className="font-semibold">Inspector Feedback:</span> {report.comments}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-400">
                    Harvest: {formatDate(crop.harvestDate)} • {crop.location}
                  </span>
                  <div className="flex items-center gap-2">
                    {report && (
                      <button
                        type="button"
                        onClick={() => setReportModalCrop(crop)}
                        className="rounded-lg border border-agri-dark/20 px-3 py-1.5 text-xs font-semibold text-agri-dark hover:bg-agri-light/50"
                      >
                        <FiEye className="mr-1 inline h-3.5 w-3.5" />
                        Inspection Report
                      </button>
                    )}
                    {crop.status !== 'approved' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(crop)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <FiEdit2 className="mr-1 inline h-3.5 w-3.5" />
                          {crop.status === 'rejected' ? 'Edit & Resubmit' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(crop)}
                          className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <FiTrash2 className="mr-1 inline h-3.5 w-3.5" />
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Crop Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-xl font-bold text-agri-dark">
                {editingCrop ? 'Edit Crop Submission' : 'Submit Crop for Quality Inspection'}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Crop Name</label>
                  <input
                    type="text"
                    required
                    value={form.cropName}
                    onChange={(e) => setForm({ ...form, cropName: e.target.value })}
                    className="input-field"
                    placeholder="e.g., Basmati Rice, Organic Wheat"
                  />
                </div>
                <div>
                  <label className="label-text">Category</label>
                  <select
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="input-field"
                  >
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text">Variety</label>
                  <input
                    type="text"
                    required
                    value={form.variety}
                    onChange={(e) => setForm({ ...form, variety: e.target.value })}
                    className="input-field"
                    placeholder="e.g., Pusa 1121, Sharbati"
                  />
                </div>
                <div>
                  <label className="label-text">Expected Price (₹ per kg)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.5"
                    value={form.expectedPrice}
                    onChange={(e) => setForm({ ...form, expectedPrice: e.target.value })}
                    className="input-field"
                    placeholder="e.g., 45"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="label-text">Quantity</label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="0.1"
                      value={form.quantity}
                      onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">Unit</label>
                    <select
                      value={form.unit}
                      onChange={(e) => setForm({ ...form, unit: e.target.value })}
                      className="input-field"
                    >
                      <option value="kg">kg</option>
                      <option value="quintal">quintal (100 kg)</option>
                      <option value="ton">ton (1000 kg)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="label-text">Harvest Date</label>
                  <input
                    type="date"
                    required
                    value={form.harvestDate}
                    onChange={(e) => setForm({ ...form, harvestDate: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="label-text">Farm / Pickup Location</label>
                <input
                  type="text"
                  required
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="input-field"
                  placeholder="District, State"
                />
              </div>

              <div>
                <label className="label-text">Crop Description</label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="input-field"
                  placeholder="Describe farming practices, moisture level, storage, etc."
                />
              </div>

              <div>
                <label className="label-text">Additional Notes (Optional)</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="input-field"
                  placeholder="Any packaging or pickup instructions"
                />
              </div>

              {/* Existing images when editing */}
              {editingCrop && editingCrop.images?.length > 0 && (
                <div>
                  <label className="label-text">Existing Images (click to mark for removal)</label>
                  <div className="flex flex-wrap gap-3">
                    {editingCrop.images.map((img) => {
                      const marked = removeImageIds.includes(img._id);
                      return (
                        <button
                          key={img._id}
                          type="button"
                          onClick={() =>
                            setRemoveImageIds((prev) =>
                              marked ? prev.filter((id) => id !== img._id) : [...prev, img._id]
                            )
                          }
                          className={`relative overflow-hidden rounded-xl border-2 ${
                            marked ? 'border-red-500 opacity-50' : 'border-slate-200'
                          }`}
                        >
                          <img
                            src={resolveImageUrl(img.url)}
                            alt="crop"
                            className="h-16 w-16 object-cover"
                          />
                          {marked && (
                            <span className="absolute inset-0 flex items-center justify-center bg-red-600/70 text-[10px] font-bold text-white">
                              Remove
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="label-text">Upload Crop Images (Max 5, JPG/PNG/WEBP)</label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-agri-cream/50 p-4 text-center hover:border-agri-primary">
                  <FiUploadCloud className="h-6 w-6 text-agri-primary" />
                  <span className="mt-1 text-xs font-medium text-slate-600">
                    {selectedFiles.length > 0
                      ? `${selectedFiles.length} image(s) selected`
                      : 'Click to select crop photos'}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={(e) => setSelectedFiles(Array.from(e.target.files).slice(0, 5))}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeModal} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting
                    ? 'Saving...'
                    : editingCrop
                    ? 'Save Changes'
                    : 'Submit for Inspection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspection Report Modal */}
      {reportModalCrop && reportModalCrop.latestQualityReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-agri-dark">
                  Quality Inspection Scorecard
                </h3>
                <p className="text-xs text-slate-500">
                  {reportModalCrop.cropName} ({reportModalCrop.variety})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportModalCrop(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {[
                { label: 'Freshness', score: reportModalCrop.latestQualityReport.freshnessScore },
                { label: 'Appearance', score: reportModalCrop.latestQualityReport.appearanceScore },
                { label: 'Size & Uniformity', score: reportModalCrop.latestQualityReport.sizeScore },
                { label: 'Physical Damage (10 = None)', score: reportModalCrop.latestQualityReport.damageScore },
                { label: 'Cleanliness', score: reportModalCrop.latestQualityReport.cleanlinessScore },
              ].map((param) => (
                <div key={param.label}>
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>{param.label}</span>
                    <span>{param.score} / 10</span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
                    <div
                      className="h-2 rounded-full bg-agri-primary"
                      style={{ width: `${param.score * 10}%` }}
                    />
                  </div>
                </div>
              ))}

              <div className="mt-4 flex items-center justify-between rounded-xl bg-agri-cream p-3">
                <div>
                  <p className="text-xs text-slate-500">Overall Quality Score</p>
                  <p className="text-lg font-extrabold text-agri-dark">
                    {reportModalCrop.latestQualityReport.overallScore} / 10
                  </p>
                </div>
                <span
                  className={`rounded-lg border px-3 py-1 text-sm font-bold ${getGradeBadgeClass(
                    reportModalCrop.latestQualityReport.assignedGrade
                  )}`}
                >
                  Grade {reportModalCrop.latestQualityReport.assignedGrade}
                </span>
              </div>

              {reportModalCrop.latestQualityReport.comments && (
                <div className="rounded-xl border border-slate-200 p-3 text-xs text-slate-600">
                  <p className="font-bold text-slate-800">Inspector Comments:</p>
                  <p className="mt-1">{reportModalCrop.latestQualityReport.comments}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FarmerCropsPage;
