import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  FiArrowLeft,
  FiMapPin,
  FiCalendar,
  FiUser,
  FiShoppingCart,
  FiCheckCircle,
} from 'react-icons/fi';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import {
  formatCurrency,
  formatDate,
  getGradeBadgeClass,
  resolveImageUrl,
} from '../../utils/formatters';

const CropDetailsPage = ({ isPublic = false }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ crop: null, farmerProfile: null, qualityReport: null });
  const [activeImg, setActiveImg] = useState(0);
  const [quantityKg, setQuantityKg] = useState(1);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/marketplace/${id}`);
        setData({
          crop: res.data.crop,
          farmerProfile: res.data.farmerProfile,
          qualityReport: res.data.qualityReport,
        });
      } catch (err) {
        toast.error(getErrorMessage(err, 'Crop not found.'));
        navigate(isPublic ? '/marketplace' : '/buyer/marketplace');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleAddToCart = async () => {
    if (!user) {
      toast.info('Please sign in as a Buyer to place orders.');
      navigate('/login');
      return;
    }
    if (user.role !== 'buyer') {
      toast.error('Only Buyer accounts can add crops to cart.');
      return;
    }
    setAdding(true);
    try {
      await addToCart(data.crop._id, Number(quantityKg));
      toast.success(`${quantityKg} kg of ${data.crop.cropName} added to cart.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return <div className="card p-8 text-center text-sm text-slate-500">Loading crop details...</div>;
  }

  const { crop, farmerProfile, qualityReport } = data;
  if (!crop) return null;

  const inStock = crop.availableQuantityKg > 0 && crop.availability === 'available';

  return (
    <div className={isPublic ? 'mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6' : 'space-y-6'}>
      <Link
        to={isPublic ? '/marketplace' : '/buyer/marketplace'}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-agri-dark hover:underline"
      >
        <FiArrowLeft className="h-4 w-4" /> Back to Marketplace
      </Link>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Image Gallery */}
        <div className="space-y-3">
          <div className="h-80 sm:h-96 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <img
              src={resolveImageUrl(crop.images?.[activeImg]?.url)}
              alt={crop.cropName}
              className="h-full w-full object-cover"
            />
          </div>
          {crop.images?.length > 1 && (
            <div className="flex gap-3 overflow-x-auto">
              {crop.images.map((img, idx) => (
                <button
                  key={img._id || idx}
                  type="button"
                  onClick={() => setActiveImg(idx)}
                  className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${
                    activeImg === idx ? 'border-agri-dark' : 'border-transparent'
                  }`}
                >
                  <img
                    src={resolveImageUrl(img.url)}
                    alt="crop thumb"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Crop Details & Purchase Box */}
        <div className="card space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-agri-light px-2.5 py-1 text-xs font-bold text-agri-dark">
                {crop.category}
              </span>
              <span
                className={`rounded-lg border px-2.5 py-1 text-xs font-extrabold ${getGradeBadgeClass(
                  crop.qualityGrade
                )}`}
              >
                Grade {crop.qualityGrade} • Score {crop.qualityScore}/10
              </span>
            </div>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-slate-900">
              {crop.cropName}
            </h1>
            <p className="text-sm font-medium text-slate-500">Variety: {crop.variety}</p>
          </div>

          <div className="flex items-baseline gap-2 border-y border-slate-100 py-4">
            <span className="font-display text-3xl font-extrabold text-agri-dark">
              {formatCurrency(crop.approvedPrice)}
            </span>
            <span className="text-sm text-slate-500">per kg (Admin Approved Price)</span>
          </div>

          <p className="text-sm leading-relaxed text-slate-700">{crop.description}</p>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-agri-cream p-4 text-xs">
            <div className="flex items-center gap-2">
              <FiCheckCircle className="h-4 w-4 text-agri-primary" />
              <div>
                <p className="text-slate-500">Available Stock</p>
                <p className="font-bold text-slate-800">{crop.availableQuantityKg} kg</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <FiCalendar className="h-4 w-4 text-agri-primary" />
              <div>
                <p className="text-slate-500">Harvest Date</p>
                <p className="font-bold text-slate-800">{formatDate(crop.harvestDate)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <FiMapPin className="h-4 w-4 text-agri-primary" />
              <div>
                <p className="text-slate-500">Origin</p>
                <p className="font-bold text-slate-800">{crop.location}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <FiUser className="h-4 w-4 text-agri-primary" />
              <div>
                <p className="text-slate-500">Farmer</p>
                <p className="font-bold text-slate-800">
                  {crop.farmerId?.name}
                  {farmerProfile?.farmName ? ` (${farmerProfile.farmName})` : ''}
                </p>
              </div>
            </div>
          </div>

          {/* Quantity & Add to Cart */}
          <div className="flex flex-wrap items-end gap-3 pt-2">
            <div>
              <label className="label-text">Order Quantity (kg)</label>
              <input
                type="number"
                min="1"
                max={crop.availableQuantityKg}
                disabled={!inStock}
                value={quantityKg}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(crop.availableQuantityKg, Number(e.target.value) || 1));
                  setQuantityKg(val);
                }}
                className="input-field w-32"
              />
            </div>
            <button
              type="button"
              disabled={!inStock || adding}
              onClick={handleAddToCart}
              className="btn-primary flex-1 py-3"
            >
              <FiShoppingCart className="h-4 w-4" />
              {!inStock
                ? 'Out of Stock'
                : adding
                ? 'Adding...'
                : `Add to Cart • ${formatCurrency(crop.approvedPrice * quantityKg)}`}
            </button>
          </div>
        </div>
      </div>

      {/* Quality Inspection Report Section */}
      {qualityReport && (
        <div className="card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-display text-lg font-bold text-agri-dark">
                Verified Quality Inspection Report
              </h2>
              <p className="text-xs text-slate-500">
                Inspected on {formatDate(qualityReport.inspectedAt)} by{' '}
                {qualityReport.adminId?.name || 'AgriGrade Inspector'}
              </p>
            </div>
            <span
              className={`rounded-lg border px-3 py-1 text-sm font-extrabold ${getGradeBadgeClass(
                qualityReport.assignedGrade
              )}`}
            >
              Overall: {qualityReport.overallScore}/10 (Grade {qualityReport.assignedGrade})
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-5">
            {[
              { label: 'Freshness', val: qualityReport.freshnessScore },
              { label: 'Appearance', val: qualityReport.appearanceScore },
              { label: 'Size & Uniformity', val: qualityReport.sizeScore },
              { label: 'Low Physical Damage', val: qualityReport.damageScore },
              { label: 'Cleanliness', val: qualityReport.cleanlinessScore },
            ].map((p) => (
              <div key={p.label} className="rounded-xl bg-agri-cream p-3 text-center">
                <p className="text-xs font-medium text-slate-500">{p.label}</p>
                <p className="mt-1 font-display text-xl font-extrabold text-agri-dark">
                  {p.val} <span className="text-xs font-normal text-slate-400">/ 10</span>
                </p>
              </div>
            ))}
          </div>

          {qualityReport.comments && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              <span className="font-bold text-slate-900">Inspector Comments: </span>
              {qualityReport.comments}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CropDetailsPage;
