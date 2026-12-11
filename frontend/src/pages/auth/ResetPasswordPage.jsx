import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FiLock, FiKey } from 'react-icons/fi';
import BrandLogo from '../../components/BrandLogo';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    token: searchParams.get('token') || '',
    password: '',
    confirmPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', form);
      toast.success(data.message);
      navigate('/login');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-agri-cream px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link to="/">
            <BrandLogo />
          </Link>
          <h1 className="mt-5 font-display text-2xl font-extrabold text-slate-900">
            Reset Password
          </h1>
          <p className="mt-1 text-sm text-slate-500">Enter your reset token and new password</p>
        </div>

        <div className="card p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label-text">Reset Token</label>
              <div className="relative">
                <FiKey className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={form.token}
                  onChange={(e) => setForm({ ...form, token: e.target.value })}
                  className="input-field pl-10"
                  placeholder="Paste reset token"
                />
              </div>
            </div>

            <div>
              <label className="label-text">New Password</label>
              <div className="relative">
                <FiLock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="input-field pl-10"
                  placeholder="Min 6 characters"
                />
              </div>
            </div>

            <div>
              <label className="label-text">Confirm New Password</label>
              <div className="relative">
                <FiLock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  className="input-field pl-10"
                  placeholder="Repeat new password"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Updating...' : 'Reset Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
