import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiSearch,
  FiMapPin,
  FiShoppingCart,
  FiEye,
  FiAward,
  FiFilter,
} from 'react-icons/fi';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import BrandLogo from '../../components/BrandLogo';
import EmptyState from '../../components/EmptyState';
import {
  formatCurrency,
  formatDate,
  getGradeBadgeClass,
  getStatusBadgeClass,
  resolveImageUrl,
} from '../../utils/formatters';

const MarketplacePage = ({ isPublic = false }) => {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [crops, setCrops] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    category: 'all',
    grade: '',
    minPrice: '',
    maxPrice: '',
    location: '',
    sort: 'newest',
  });

  const loadMarketplace = async (activeFilters = filters) => {
    setLoading(true);
    try {
      const params = {};
      if (activeFilters.search.trim()) params.search = activeFilters.search.trim();
      if (activeFilters.category !== 'all') params.category = activeFilters.category;
      if (activeFilters.grade) params.grade = activeFilters.grade;
      if (activeFilters.minPrice) params.minPrice = activeFilters.minPrice;
      if (activeFilters.maxPrice) params.maxPrice = activeFilters.maxPrice;
      if (activeFilters.location.trim()) params.location = activeFilters.location.trim();
      if (activeFilters.sort) params.sort = activeFilters.sort;

      const [cropsRes, catRes] = await Promise.all([
        api.get('/marketplace', { params }),
        api.get('/categories'),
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
    loadMarketplace();
  }, []);

  const handleFilterChange = (key, val) => {
    const next = { ...filters, [key]: val };
    setFilters(next);
    if (['category', 'grade', 'sort'].includes(key)) {
      loadMarketplace(next);
    }
  };

  const handleAddToCart = async (crop) => {
    if (!user) {
      toast.info('Please sign in as a Buyer to add crops to your cart.');
      navigate('/login');
      return;
    }
    if (user.role !== 'buyer') {
      toast.error('Only Buyer accounts can purchase crops from the marketplace.');
      return;
    }
    try {
      await addToCart(crop._id, 1);
      toast.success(`${crop.cropName} added to cart.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const detailPrefix = isPublic ? '/marketplace' : '/buyer/marketplace';

  return (
    <div className={isPublic ? 'min-h-screen bg-agri-cream' : ''}>
      {isPublic && (
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <Link to="/">
              <BrandLogo />
            </Link>
            <div className="flex items-center gap-3">
              {user ? (
                <Link to={`/${user.role}`} className="btn-primary">
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn-secondary">
                    Sign In
                  </Link>
                  <Link to="/register" className="btn-primary">
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>
      )}

      <div className={isPublic ? 'mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6' : 'space-y-6'}>
        <div>
          <h1 className="font-display text-2xl font-extrabold text-agri-dark">
            Quality-Verified Crop Marketplace
          </h1>
          <p className="text-sm text-slate-500">
            Browse admin-inspected, grade-certified harvests directly from farmers.
          </p>
        </div>

        {/* Search & Filter Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadMarketplace();
          }}
          className="card space-y-3"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <FiSearch className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                placeholder="Search crop name, variety..."
                className="input-field pl-10"
              />
            </div>

            <select
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              className="input-field"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={filters.grade}
              onChange={(e) => handleFilterChange('grade', e.target.value)}
              className="input-field"
            >
              <option value="">All Grades</option>
              <option value="A">Grade A — Premium</option>
              <option value="B">Grade B — Good</option>
              <option value="C">Grade C — Standard</option>
            </select>

            <select
              value={filters.sort}
              onChange={(e) => handleFilterChange('sort', e.target.value)}
              className="input-field"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="grade">Sort: Quality Grade</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={filters.location}
              onChange={(e) => handleFilterChange('location', e.target.value)}
              placeholder="Filter by location..."
              className="input-field w-48"
            />
            <input
              type="number"
              min="0"
              value={filters.minPrice}
              onChange={(e) => handleFilterChange('minPrice', e.target.value)}
              placeholder="Min ₹/kg"
              className="input-field w-32"
            />
            <input
              type="number"
              min="0"
              value={filters.maxPrice}
              onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
              placeholder="Max ₹/kg"
              className="input-field w-32"
            />
            <button type="submit" className="btn-primary">
              <FiFilter className="h-4 w-4" /> Apply
            </button>
          </div>
        </form>

        {/* Crops Grid */}
        {loading ? (
          <div className="card p-10 text-center text-sm text-slate-500">
            Loading marketplace listings...
          </div>
        ) : crops.length === 0 ? (
          <EmptyState
            icon={FiAward}
            title="No matching crops found"
            description="Try clearing your filters or check back soon for newly inspected harvests."
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {crops.map((crop) => {
              const inStock = crop.availableQuantityKg > 0 && crop.availability === 'available';
              return (
                <div
                  key={crop._id}
                  className="card flex flex-col justify-between overflow-hidden p-0 transition hover:shadow-soft"
                >
                  <div>
                    <div className="relative h-48 w-full bg-slate-100">
                      <img
                        src={resolveImageUrl(crop.images?.[0]?.url)}
                        alt={crop.cropName}
                        className="h-full w-full object-cover"
                      />
                      <span
                        className={`absolute left-3 top-3 rounded-lg border px-2.5 py-1 text-xs font-extrabold shadow-sm ${getGradeBadgeClass(
                          crop.qualityGrade
                        )}`}
                      >
                        Grade {crop.qualityGrade} • {crop.qualityScore}/10
                      </span>
                      <span
                        className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold capitalize shadow-sm ${getStatusBadgeClass(
                          inStock ? 'available' : 'out_of_stock'
                        )}`}
                      >
                        {inStock ? 'Available' : 'Out of Stock'}
                      </span>
                    </div>

                    <div className="p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-lg font-extrabold text-slate-900">
                            {crop.cropName}
                          </h3>
                          <p className="text-xs font-medium text-slate-500">
                            {crop.category} • Variety: {crop.variety}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-display text-lg font-extrabold text-agri-dark">
                            {formatCurrency(crop.approvedPrice)}
                          </p>
                          <p className="text-[11px] text-slate-500">per kg</p>
                        </div>
                      </div>

                      <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                        <p>
                          <span className="font-semibold text-slate-700">Farmer:</span>{' '}
                          {crop.farmerId?.name}
                        </p>
                        <p className="flex items-center gap-1">
                          <FiMapPin className="h-3.5 w-3.5 text-agri-primary" />
                          {crop.location}
                        </p>
                        <p>
                          <span className="font-semibold text-slate-700">Stock:</span>{' '}
                          {crop.availableQuantityKg} kg available
                        </p>
                        <p>
                          <span className="font-semibold text-slate-700">Harvested:</span>{' '}
                          {formatDate(crop.harvestDate)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 border-t border-slate-100 bg-agri-cream/60 px-5 py-3.5">
                    <Link
                      to={`${detailPrefix}/${crop._id}`}
                      className="btn-secondary flex-1 py-2 text-xs"
                    >
                      <FiEye className="h-3.5 w-3.5" /> Details
                    </Link>
                    <button
                      type="button"
                      disabled={!inStock}
                      onClick={() => handleAddToCart(crop)}
                      className="btn-primary flex-1 py-2 text-xs"
                    >
                      <FiShoppingCart className="h-3.5 w-3.5" />
                      {inStock ? 'Add to Cart' : 'Sold Out'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MarketplacePage;
