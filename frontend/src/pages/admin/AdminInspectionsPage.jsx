import { useEffect, useState } from 'react';
import { FiCheckCircle, FiXCircle, FiSliders, FiX, FiClipboard } from 'react-icons/fi';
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

const AdminInspectionsPage = () => {
  const toast = useToast();
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');

  const [settings, setSettings] = useState({
    gradeAMin: 8.0,
    gradeBMin: 6.0,
    gradeCMin: 4.0,
    gradeAMultiplier: 1.15,
    gradeBMultiplier: 1.0,
    gradeCMultiplier: 0.85,
  });
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [inspectCrop, setInspectCrop] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [scores, setScores] = useState({
    freshnessScore: 8,
    appearanceScore: 8,
    sizeScore: 8,
    damageScore: 8,
    cleanlinessScore: 8,
  });
  const [decision, setDecision] = useState('approved');
  const [assignedGradeOverride, setAssignedGradeOverride] = useState('');
  const [comments, setComments] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [approvedPrice, setApprovedPrice] = useState('');
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cropsRes, settingsRes] = await Promise.all([
        api.get('/crops', { params: filter !== 'all' ? { status: filter } : {} }),
        api.get('/quality/settings'),
      ]);
      setCrops(cropsRes.data.crops || []);
      if (settingsRes.data?.settings) {
        setSettings(settingsRes.data.settings);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filter]);

  const computedOverall = Number(
    (
      (Number(scores.freshnessScore) +
        Number(scores.appearanceScore) +
        Number(scores.sizeScore) +
        Number(scores.damageScore) +
        Number(scores.cleanlinessScore)) /
      5
    ).toFixed(2)
  );

  const suggestedGrade =
    computedOverall >= settings.gradeAMin
      ? 'A'
      : computedOverall >= settings.gradeBMin
      ? 'B'
      : computedOverall >= settings.gradeCMin
      ? 'C'
      : 'Rejected';

  const openInspectionModal = (crop) => {
    setInspectCrop(crop);
    setActiveImage(0);
    setScores({
      freshnessScore: 8,
      appearanceScore: 8,
      sizeScore: 8,
      damageScore: 8,
      cleanlinessScore: 8,
    });
    setDecision('approved');
    setAssignedGradeOverride('');
    setComments('');
    setRejectionReason('');
    setApprovedPrice(crop.approvedPrice || crop.expectedPrice || '');
    setPublishImmediately(true);
  };

  const handleSubmitInspection = async (e) => {
    e.preventDefault();
    if (decision === 'rejected' && !rejectionReason.trim()) {
      toast.error('Please provide a rejection reason.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...scores,
        decision,
        assignedGrade:
          decision === 'approved'
            ? assignedGradeOverride || (suggestedGrade === 'Rejected' ? 'C' : suggestedGrade)
            : 'Rejected',
        comments,
        rejectionReason,
        approvedPrice: decision === 'approved' && approvedPrice ? Number(approvedPrice) : undefined,
        publishImmediately: decision === 'approved' ? publishImmediately : false,
      };
      const { data } = await api.post(`/quality/inspect/${inspectCrop._id}`, payload);
      toast.success(data.message);
      setInspectCrop(null);
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveThresholds = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/quality/settings', settings);
      setSettings(data.settings);
      setSettingsOpen(false);
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-agri-dark">
            Crop Quality Inspection Queue
          </h1>
          <p className="text-sm text-slate-500">
            Manually inspect crop submissions across 5 parameters, assign grades, and approve or reject lots.
          </p>
        </div>
        <button type="button" onClick={() => setSettingsOpen(true)} className="btn-secondary">
          <FiSliders className="h-4 w-4" /> Grade Thresholds
        </button>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'pending', label: 'Pending Inspection' },
          { key: 'approved', label: 'Approved' },
          { key: 'rejected', label: 'Rejected' },
          { key: 'all', label: 'All Submissions' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              filter === tab.key
                ? 'bg-agri-dark text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card p-8 text-center text-sm text-slate-500">Loading crops...</div>
      ) : crops.length === 0 ? (
        <EmptyState
          icon={FiClipboard}
          title="No crop submissions in this queue"
          description="New crop submissions from farmers will appear here for manual quality inspection."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {crops.map((crop) => (
            <div key={crop._id} className="card flex flex-col justify-between gap-4">
              <div>
                <div className="relative h-44 w-full overflow-hidden rounded-xl bg-slate-100">
                  <img
                    src={resolveImageUrl(crop.images?.[0]?.url)}
                    alt={crop.cropName}
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-bold capitalize shadow ${getStatusBadgeClass(
                      crop.status
                    )}`}
                  >
                    {crop.status}
                  </span>
                </div>

                <div className="mt-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-900">{crop.cropName}</h3>
                    {crop.qualityGrade && (
                      <span
                        className={`rounded border px-2 py-0.5 text-xs font-bold ${getGradeBadgeClass(
                          crop.qualityGrade
                        )}`}
                      >
                        Grade {crop.qualityGrade}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {crop.category} • {crop.variety}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-600">
                    Farmer: {crop.farmerId?.name} ({crop.location})
                  </p>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-agri-cream p-3 text-xs">
                  <div>
                    <p className="text-slate-500">Quantity</p>
                    <p className="font-bold text-slate-800">{crop.totalQuantityKg} kg</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Expected Price</p>
                    <p className="font-bold text-slate-800">
                      {formatCurrency(crop.expectedPrice)}/kg
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Harvest Date</p>
                    <p className="font-semibold text-slate-700">{formatDate(crop.harvestDate)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Score</p>
                    <p className="font-bold text-agri-dark">
                      {crop.qualityScore ? `${crop.qualityScore}/10` : 'Uninspected'}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openInspectionModal(crop)}
                className="btn-primary w-full"
              >
                {crop.status === 'pending' ? 'Inspect & Grade Crop' : 'Re-inspect / Review'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Inspection Modal */}
      {inspectCrop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-display text-xl font-bold text-agri-dark">
                  Inspect Crop: {inspectCrop.cropName} ({inspectCrop.variety})
                </h2>
                <p className="text-xs text-slate-500">
                  Farmer: {inspectCrop.farmerId?.name} • {inspectCrop.totalQuantityKg} kg •
                  Expected: {formatCurrency(inspectCrop.expectedPrice)}/kg
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectCrop(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitInspection} className="mt-4 grid gap-6 md:grid-cols-2">
              {/* Left: Crop Images & Info */}
              <div className="space-y-3">
                <div className="h-56 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  <img
                    src={resolveImageUrl(inspectCrop.images?.[activeImage]?.url)}
                    alt={inspectCrop.cropName}
                    className="h-full w-full object-cover"
                  />
                </div>
                {inspectCrop.images?.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto">
                    {inspectCrop.images.map((img, idx) => (
                      <button
                        key={img._id || idx}
                        type="button"
                        onClick={() => setActiveImage(idx)}
                        className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 ${
                          activeImage === idx ? 'border-agri-dark' : 'border-transparent'
                        }`}
                      >
                        <img
                          src={resolveImageUrl(img.url)}
                          alt="thumb"
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}

                <div className="rounded-xl bg-agri-cream p-3 text-xs space-y-1">
                  <p className="font-bold text-slate-800">Description</p>
                  <p className="text-slate-600">{inspectCrop.description}</p>
                  {inspectCrop.notes && (
                    <p className="pt-1 text-slate-500">
                      <span className="font-semibold">Farmer Notes:</span> {inspectCrop.notes}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
                  <p className="font-bold">Manual Quality Inspection Mode</p>
                  <p className="mt-0.5 text-emerald-700">
                    Overall score is computed automatically from your 5 parameter ratings. Architecture is AI-ready for future image model integration.
                  </p>
                </div>
              </div>

              {/* Right: Scoring Controls */}
              <div className="space-y-3.5">
                {[
                  { key: 'freshnessScore', label: '1. Freshness' },
                  { key: 'appearanceScore', label: '2. Appearance' },
                  { key: 'sizeScore', label: '3. Size & Uniformity' },
                  { key: 'damageScore', label: '4. Physical Damage (10 = No Damage)' },
                  { key: 'cleanlinessScore', label: '5. Cleanliness' },
                ].map((param) => (
                  <div key={param.key}>
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>{param.label}</span>
                      <span className="text-agri-dark font-bold">{scores[param.key]} / 10</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={scores[param.key]}
                      onChange={(e) =>
                        setScores({ ...scores, [param.key]: Number(e.target.value) })
                      }
                      className="mt-1 w-full accent-agri-dark"
                    />
                  </div>
                ))}

                {/* Auto-calculated Overall Score & Grade */}
                <div className="flex items-center justify-between rounded-xl bg-agri-dark px-4 py-3 text-white">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-emerald-200">
                      6. Overall Quality Score
                    </p>
                    <p className="text-xl font-extrabold">{computedOverall} / 10</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wider text-emerald-200">
                      Auto Grade
                    </p>
                    <span className="text-lg font-extrabold text-agri-gold">
                      {suggestedGrade === 'Rejected' ? 'Below C' : `Grade ${suggestedGrade}`}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDecision('approved')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold ${
                      decision === 'approved'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-200'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <FiCheckCircle className="h-4 w-4" /> Approve Crop
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecision('rejected')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold ${
                      decision === 'rejected'
                        ? 'border-red-600 bg-red-50 text-red-800 ring-2 ring-red-200'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <FiXCircle className="h-4 w-4" /> Reject Crop
                  </button>
                </div>

                {decision === 'approved' ? (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="label-text">Assign Grade</label>
                        <select
                          value={
                            assignedGradeOverride ||
                            (suggestedGrade === 'Rejected' ? 'C' : suggestedGrade)
                          }
                          onChange={(e) => setAssignedGradeOverride(e.target.value)}
                          className="input-field"
                        >
                          <option value="A">Grade A — Premium</option>
                          <option value="B">Grade B — Good</option>
                          <option value="C">Grade C — Standard</option>
                        </select>
                      </div>
                      <div>
                        <label className="label-text">Approved Price (₹/kg)</label>
                        <input
                          type="number"
                          min="1"
                          step="0.5"
                          value={approvedPrice}
                          onChange={(e) => setApprovedPrice(e.target.value)}
                          className="input-field"
                          placeholder="Set selling price"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={publishImmediately}
                        onChange={(e) => setPublishImmediately(e.target.checked)}
                        className="h-4 w-4 rounded accent-agri-dark"
                      />
                      Publish to Buyer Marketplace immediately (if price is set)
                    </label>
                  </>
                ) : (
                  <div>
                    <label className="label-text">Rejection Reason (Required)</label>
                    <textarea
                      rows={2}
                      required
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      className="input-field"
                      placeholder="Explain why the crop did not pass inspection..."
                    />
                  </div>
                )}

                <div>
                  <label className="label-text">Inspection Comments</label>
                  <textarea
                    rows={2}
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    className="input-field"
                    placeholder="Feedback for farmer and buyer report..."
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setInspectCrop(null)}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="btn-primary">
                    {submitting ? 'Submitting...' : 'Complete Inspection'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Configurable Grade Thresholds Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-lg font-bold text-agri-dark">
                Configure Quality Grade Thresholds
              </h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveThresholds} className="mt-4 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label-text">Grade A Min</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="10"
                    value={settings.gradeAMin}
                    onChange={(e) =>
                      setSettings({ ...settings, gradeAMin: Number(e.target.value) })
                    }
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Grade B Min</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="10"
                    value={settings.gradeBMin}
                    onChange={(e) =>
                      setSettings({ ...settings, gradeBMin: Number(e.target.value) })
                    }
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Grade C Min</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="10"
                    value={settings.gradeCMin}
                    onChange={(e) =>
                      setSettings({ ...settings, gradeCMin: Number(e.target.value) })
                    }
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label-text">Grade A Mult.</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.5"
                    value={settings.gradeAMultiplier}
                    onChange={(e) =>
                      setSettings({ ...settings, gradeAMultiplier: Number(e.target.value) })
                    }
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Grade B Mult.</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.5"
                    value={settings.gradeBMultiplier}
                    onChange={(e) =>
                      setSettings({ ...settings, gradeBMultiplier: Number(e.target.value) })
                    }
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Grade C Mult.</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.3"
                    value={settings.gradeCMultiplier}
                    onChange={(e) =>
                      setSettings({ ...settings, gradeCMultiplier: Number(e.target.value) })
                    }
                    className="input-field"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Thresholds
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminInspectionsPage;
