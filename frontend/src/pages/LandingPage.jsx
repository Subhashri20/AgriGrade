import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiCheckCircle,
  FiShield,
  FiTrendingUp,
  FiTruck,
  FiAward,
  FiLayers,
  FiUsers,
  FiArrowRight,
  FiMail,
  FiPhone,
  FiMapPin,
  FiMenu,
  FiX,
} from 'react-icons/fi';
import { FaLeaf, FaTractor, FaStore } from 'react-icons/fa';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

const LandingPage = () => {
  const { user, getDashboardPath } = useAuth();
  const toast = useToast();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [stats, setStats] = useState({
    totalFarmers: 0,
    totalBuyers: 0,
    approvedCrops: 0,
    completedOrders: 0,
  });
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  useEffect(() => {
    api
      .get('/marketplace/stats/public')
      .then((res) => {
        if (res.data?.stats) setStats(res.data.stats);
      })
      .catch(() => {});
  }, []);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    toast.success('Thank you for reaching out! Our AgriGrade team will contact you shortly.');
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="min-h-screen bg-agri-cream text-slate-800">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-emerald-900/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
            <a href="#how-it-works" className="hover:text-agri-dark">How It Works</a>
            <a href="#features" className="hover:text-agri-dark">Features</a>
            <a href="#grading" className="hover:text-agri-dark">Quality Grading</a>
            <a href="#benefits" className="hover:text-agri-dark">Benefits</a>
            <Link to="/marketplace" className="hover:text-agri-dark">Marketplace</Link>
            <a href="#contact" className="hover:text-agri-dark">Contact</a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <Link to={getDashboardPath()} className="btn-primary">
                Go to Dashboard
                <FiArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenu((m) => !m)}
            className="rounded-xl border border-slate-200 p-2 text-slate-700 md:hidden"
            aria-label="Toggle Menu"
          >
            {mobileMenu ? <FiX className="h-5 w-5" /> : <FiMenu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenu && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden space-y-3">
            <div className="flex flex-col gap-2 text-sm font-semibold text-slate-700">
              <a href="#how-it-works" onClick={() => setMobileMenu(false)} className="py-1.5">How It Works</a>
              <a href="#features" onClick={() => setMobileMenu(false)} className="py-1.5">Features</a>
              <a href="#grading" onClick={() => setMobileMenu(false)} className="py-1.5">Quality Grading</a>
              <Link to="/marketplace" onClick={() => setMobileMenu(false)} className="py-1.5">Marketplace</Link>
              <a href="#contact" onClick={() => setMobileMenu(false)} className="py-1.5">Contact</a>
            </div>
            <div className="flex gap-2 pt-2">
              {user ? (
                <Link to={getDashboardPath()} className="btn-primary w-full">Dashboard</Link>
              ) : (
                <>
                  <Link to="/login" className="btn-secondary flex-1">Sign In</Link>
                  <Link to="/register" className="btn-primary flex-1">Register</Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-agri-dark text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1800&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-agri-dark/95 via-agri-dark/85 to-emerald-900/80" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-agri-gold/40 bg-agri-gold/15 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-agri-gold">
                <FaLeaf className="h-3.5 w-3.5" />
                Transparent Agricultural Commerce
              </span>
              <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                Smart Quality. Fair Pricing. Better Farming.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-emerald-100 sm:text-lg">
                AgriGrade bridges farmers and buyers through verified quality inspections,
                standardized Grade A/B/C certification, fair price discovery, and end-to-end
                order tracking.
              </p>

              <div className="mt-8 flex flex-wrap gap-4">
                <Link to="/register" className="btn-gold px-6 py-3 text-base">
                  Join as Farmer or Buyer
                  <FiArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/marketplace"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-base font-semibold text-white backdrop-blur transition hover:bg-white/20"
                >
                  Explore Verified Marketplace
                </Link>
              </div>
            </div>

            {/* Hero Feature Summary Card */}
            <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-md sm:p-8">
              <h3 className="text-lg font-bold text-agri-gold">End-to-End Quality Assurance</h3>
              <p className="mt-1 text-sm text-emerald-100">
                Every harvest goes through a 5-point inspection before reaching buyers.
              </p>
              <div className="mt-6 space-y-3.5">
                {[
                  { label: 'Freshness & Harvest Integrity', grade: '1–10 Scored' },
                  { label: 'Appearance, Size & Uniformity', grade: 'Verified Lots' },
                  { label: 'Damage & Cleanliness Check', grade: 'Grade A / B / C' },
                  { label: 'Fair Grade-Based Price Approval', grade: 'Transparent ₹/kg' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <FiCheckCircle className="h-5 w-5 text-agri-fresh shrink-0" />
                      <span className="text-sm font-medium text-white">{item.label}</span>
                    </div>
                    <span className="rounded-lg bg-agri-gold/20 px-2.5 py-1 text-xs font-bold text-agri-gold">
                      {item.grade}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Statistics Section */}
      <section className="border-b border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {[
              { label: 'Registered Farmers', value: stats.totalFarmers, icon: FaTractor },
              { label: 'Active Buyers', value: stats.totalBuyers, icon: FaStore },
              { label: 'Quality-Approved Lots', value: stats.approvedCrops, icon: FiAward },
              { label: 'Verified Orders', value: stats.completedOrders, icon: FiTruck },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex flex-col items-center rounded-2xl border border-emerald-100 bg-agri-cream p-6 text-center"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-agri-dark text-agri-gold">
                    <Icon className="h-6 w-6" />
                  </div>
                  <p className="mt-3 font-display text-3xl font-extrabold text-agri-dark">
                    {item.value}
                  </p>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {item.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-agri-primary">
              Workflow
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-agri-dark sm:text-4xl">
              How AgriGrade Works
            </h2>
            <p className="mt-3 text-slate-600">
              A structured four-step workflow that protects farmer earnings and guarantees buyer confidence.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Crop Submission',
                desc: 'Farmers list harvest quantity, variety, expected price, and upload multiple crop photos.',
              },
              {
                step: '02',
                title: 'Quality Inspection',
                desc: 'Quality inspectors evaluate freshness, appearance, size, damage, and cleanliness on a 1–10 scale.',
              },
              {
                step: '03',
                title: 'Grade & Fair Pricing',
                desc: 'Crops receive Grade A, B, or C certification and an approved transparent selling price per kg.',
              },
              {
                step: '04',
                title: 'Purchase & Delivery',
                desc: 'Buyers browse verified crops, place orders safely with stock protection, and track delivery.',
              },
            ].map((item) => (
              <div key={item.step} className="card relative overflow-hidden">
                <span className="font-display text-4xl font-extrabold text-agri-light">
                  {item.step}
                </span>
                <h3 className="mt-3 text-lg font-bold text-agri-dark">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-white py-20 border-y border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-agri-primary">
              Platform Capabilities
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-agri-dark sm:text-4xl">
              Built for Modern Agricultural Trade
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: FiShield,
                title: 'Role-Based Dashboards',
                desc: 'Dedicated workspaces for Farmers, Admins, and Buyers with secure HttpOnly JWT authentication.',
              },
              {
                icon: FiAward,
                title: '5-Parameter Inspection',
                desc: 'Objective scoring across freshness, appearance, uniformity, damage, and cleanliness with configurable thresholds.',
              },
              {
                icon: FiTrendingUp,
                title: 'Price History & Analytics',
                desc: 'Compare expected vs approved prices, track crop valuation, and export CSV or print-ready reports.',
              },
              {
                icon: FiLayers,
                title: 'Real-Time Stock Protection',
                desc: 'Atomic inventory updates prevent overselling and automatically restore stock on eligible cancellations.',
              },
              {
                icon: FiTruck,
                title: 'Order & Payment Tracking',
                desc: 'Supports Cash on Delivery and verified Razorpay test checkout with full status history timelines.',
              },
              {
                icon: FiUsers,
                title: 'Instant Notifications',
                desc: 'Automated in-app alerts keep farmers, buyers, and admins informed on inspections, pricing, and orders.',
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card hover:border-agri-fresh/50 transition">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-agri-light text-agri-dark">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quality Grading Explanation */}
      <section id="grading" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-agri-primary">
              Standardized Certification
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-agri-dark sm:text-4xl">
              AgriGrade Quality Tiers
            </h2>
            <p className="mt-3 text-slate-600">
              Grades are computed from five 1–10 inspection metrics using admin-configurable thresholds.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            <div className="card border-t-4 border-t-emerald-600">
              <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                Score 8.0 – 10.0
              </span>
              <h3 className="mt-4 text-xl font-extrabold text-slate-900">
                Grade A — Premium Quality
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Peak freshness, uniform sizing, vibrant appearance, minimal blemishes, and export-ready cleanliness. Commands premium pricing.
              </p>
            </div>

            <div className="card border-t-4 border-t-amber-500">
              <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                Score 6.0 – 7.9
              </span>
              <h3 className="mt-4 text-xl font-extrabold text-slate-900">
                Grade B — Good Quality
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Fresh, reliable produce suitable for retail and wholesale markets with minor natural variation in size or surface finish.
              </p>
            </div>

            <div className="card border-t-4 border-t-orange-500">
              <span className="inline-block rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-800">
                Score 4.0 – 5.9
              </span>
              <h3 className="mt-4 text-xl font-extrabold text-slate-900">
                Grade C — Standard Quality
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Wholesome agricultural yield ideal for food processing, bulk culinary use, and value-driven regional distribution.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Farmer & Buyer Benefits */}
      <section id="benefits" className="bg-agri-dark py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="rounded-3xl border border-white/15 bg-white/5 p-8">
              <span className="inline-flex items-center gap-2 rounded-full bg-agri-gold/20 px-3 py-1 text-xs font-bold text-agri-gold">
                <FaTractor className="h-3.5 w-3.5" /> For Farmers
              </span>
              <h3 className="mt-4 text-2xl font-extrabold">Fair Recognition for Quality Harvests</h3>
              <ul className="mt-5 space-y-3 text-sm text-emerald-100">
                {[
                  'Submit crops easily in kg, quintal, or ton with multi-image uploads',
                  'Receive transparent quality scorecards and actionable inspection feedback',
                  'Compare expected price vs grade-verified approved selling price',
                  'Track buyer orders, sales revenue, and monthly earnings in one dashboard',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <FiCheckCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-agri-fresh" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl border border-white/15 bg-white/5 p-8">
              <span className="inline-flex items-center gap-2 rounded-full bg-agri-fresh/20 px-3 py-1 text-xs font-bold text-agri-fresh">
                <FaStore className="h-3.5 w-3.5" /> For Buyers
              </span>
              <h3 className="mt-4 text-2xl font-extrabold">Verified Produce Direct from Farms</h3>
              <ul className="mt-5 space-y-3 text-sm text-emerald-100">
                {[
                  'Filter marketplace listings by crop, grade (A/B/C), price, and location',
                  'Inspect complete 5-parameter quality reports before purchasing',
                  'Safe cart & checkout with live stock availability protection',
                  'Real-time order tracking from confirmation through final delivery',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <FiCheckCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-agri-gold" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-white border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-extrabold text-agri-dark">
              Trusted Across the Supply Chain
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                quote:
                  'Before AgriGrade, middlemen offered flat low rates regardless of how carefully we sorted our wheat. Now Grade A certification gets us fair market value.',
                author: 'Ramesh Patel',
                role: 'Wheat & Pulse Farmer, Madhya Pradesh',
              },
              {
                quote:
                  'Viewing the 5-point quality report and exact harvest date before ordering gives our retail chain total confidence in every shipment.',
                author: 'Ananya Sharma',
                role: 'Procurement Lead, FreshBasket Mart',
              },
              {
                quote:
                  'The structured inspection workflow and price history log make quality audits transparent and fast for both farmers and wholesale buyers.',
                author: 'Vikram Deshmukh',
                role: 'Senior Quality Inspector',
              },
            ].map((t) => (
              <div key={t.author} className="card bg-agri-cream">
                <p className="text-sm leading-relaxed text-slate-700">“{t.quote}”</p>
                <div className="mt-5 border-t border-slate-200 pt-3">
                  <p className="text-sm font-bold text-agri-dark">{t.author}</p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-agri-primary">
                Get in Touch
              </span>
              <h2 className="mt-2 font-display text-3xl font-extrabold text-agri-dark">
                Have Questions About AgriGrade?
              </h2>
              <p className="mt-3 text-slate-600">
                Reach out to our quality assurance and onboarding team for farmer support, bulk buyer partnerships, or technical inquiries.
              </p>

              <div className="mt-8 space-y-4 text-sm text-slate-700">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-agri-light text-agri-dark">
                    <FiMail className="h-5 w-5" />
                  </span>
                  <span>support@agrigrade.example.com</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-agri-light text-agri-dark">
                    <FiPhone className="h-5 w-5" />
                  </span>
                  <span>+91 1800-200-4560</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-agri-light text-agri-dark">
                    <FiMapPin className="h-5 w-5" />
                  </span>
                  <span>AgriTech Innovation Hub, Pune, Maharashtra</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleContactSubmit} className="card space-y-4">
              <div>
                <label className="label-text">Your Name</label>
                <input
                  type="text"
                  required
                  value={contactForm.name}
                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                  className="input-field"
                  placeholder="Enter your full name"
                />
              </div>
              <div>
                <label className="label-text">Email Address</label>
                <input
                  type="email"
                  required
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                  className="input-field"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="label-text">Message</label>
                <textarea
                  rows={4}
                  required
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  className="input-field"
                  placeholder="How can we help you?"
                />
              </div>
              <button type="submit" className="btn-primary w-full">
                Send Message
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-emerald-950 bg-agri-dark py-10 text-emerald-100">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <BrandLogo light size="sm" />
          <p className="text-xs text-emerald-200/80">
            © {new Date().getFullYear()} AgriGrade — Smart Crop Quality & Pricing Management System.
          </p>
          <div className="flex gap-5 text-xs font-semibold">
            <Link to="/marketplace" className="hover:text-agri-gold">Marketplace</Link>
            <Link to="/login" className="hover:text-agri-gold">Sign In</Link>
            <Link to="/register" className="hover:text-agri-gold">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
