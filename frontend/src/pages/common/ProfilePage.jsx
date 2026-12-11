import { useEffect, useState } from 'react';
import { FiUser, FiLock, FiMapPin, FiPlus, FiTrash2, FiSave } from 'react-icons/fi';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';

const ProfilePage = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPwd, setChangingPwd] = useState(false);

  const [basic, setBasic] = useState({ name: '', phone: '', address: '' });
  const [farmerData, setFarmerData] = useState({
    farmName: '',
    farmLocation: '',
    farmSizeAcres: 0,
    farmingExperienceYears: 0,
    primaryCropsText: '',
    bio: '',
    bankDetails: { accountHolderName: '', accountNumber: '', ifscCode: '', upiId: '' },
  });
  const [buyerData, setBuyerData] = useState({
    businessName: '',
    buyerType: 'Individual',
    gstNumber: '',
    deliveryAddresses: [],
  });

  const [newAddress, setNewAddress] = useState({
    label: 'Warehouse',
    recipientName: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    isDefault: false,
  });

  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });

  const loadProfile = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users/profile');
      const u = data.user;
      const p = data.profile;
      setBasic({ name: u.name || '', phone: u.phone || '', address: u.address || '' });

      if (u.role === 'farmer' && p) {
        setFarmerData({
          farmName: p.farmName || '',
          farmLocation: p.farmLocation || '',
          farmSizeAcres: p.farmSizeAcres || 0,
          farmingExperienceYears: p.farmingExperienceYears || 0,
          primaryCropsText: (p.primaryCrops || []).join(', '),
          bio: p.bio || '',
          bankDetails: p.bankDetails || {
            accountHolderName: '',
            accountNumber: '',
            ifscCode: '',
            upiId: '',
          },
        });
      }

      if (u.role === 'buyer' && p) {
        setBuyerData({
          businessName: p.businessName || '',
          buyerType: p.buyerType || 'Individual',
          gstNumber: p.gstNumber || '',
          deliveryAddresses: p.deliveryAddresses || [],
        });
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...basic };
      if (user?.role === 'farmer') {
        payload.farmerProfile = {
          farmName: farmerData.farmName,
          farmLocation: farmerData.farmLocation,
          farmSizeAcres: Number(farmerData.farmSizeAcres) || 0,
          farmingExperienceYears: Number(farmerData.farmingExperienceYears) || 0,
          primaryCrops: farmerData.primaryCropsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          bio: farmerData.bio,
          bankDetails: farmerData.bankDetails,
        };
      } else if (user?.role === 'buyer') {
        payload.buyerProfile = {
          businessName: buyerData.businessName,
          buyerType: buyerData.buyerType,
          gstNumber: buyerData.gstNumber,
        };
      }
      await api.put('/users/profile', payload);
      await refreshUser();
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/users/addresses', newAddress);
      setBuyerData((prev) => ({ ...prev, deliveryAddresses: data.deliveryAddresses }));
      setNewAddress({
        label: 'Office',
        recipientName: '',
        phone: '',
        street: '',
        city: '',
        state: '',
        pincode: '',
        isDefault: false,
      });
      toast.success('Delivery address added.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteAddress = async (addressId) => {
    try {
      const { data } = await api.delete(`/users/addresses/${addressId}`);
      setBuyerData((prev) => ({ ...prev, deliveryAddresses: data.deliveryAddresses }));
      toast.success('Address removed.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmNewPassword) {
      toast.error('New password and confirm password do not match.');
      return;
    }
    setChangingPwd(true);
    try {
      const { data } = await api.put('/auth/change-password', pwdForm);
      toast.success(data.message);
      setPwdForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setChangingPwd(false);
    }
  };

  if (loading) {
    return <div className="card p-8 text-center text-sm text-slate-500">Loading profile...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-agri-dark">Account & Profile</h1>
        <p className="text-sm text-slate-500">
          Manage your personal details, role-specific information, and security settings.
        </p>
      </div>

      {/* Account Summary Banner */}
      <div className="card flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-agri-dark to-emerald-800 text-white">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-agri-gold text-xl font-extrabold text-agri-dark">
            {user?.name?.charAt(0)?.toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-bold">{user?.name}</h2>
            <p className="text-xs text-emerald-200">{user?.email}</p>
          </div>
        </div>
        <div className="text-right text-xs text-emerald-100">
          <p className="uppercase font-bold text-agri-gold">Role: {user?.role}</p>
          <p className="mt-0.5">Member since {formatDate(user?.createdAt)}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile Form */}
        <form onSubmit={handleSaveProfile} className="card space-y-5 lg:col-span-2">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FiUser className="h-5 w-5 text-agri-primary" />
            <h3 className="text-base font-bold text-slate-800">Personal & Role Details</h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Full Name</label>
              <input
                type="text"
                required
                value={basic.name}
                onChange={(e) => setBasic({ ...basic, name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Phone Number</label>
              <input
                type="text"
                required
                value={basic.phone}
                onChange={(e) => setBasic({ ...basic, phone: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label-text">Primary Address</label>
            <input
              type="text"
              required
              value={basic.address}
              onChange={(e) => setBasic({ ...basic, address: e.target.value })}
              className="input-field"
            />
          </div>

          {user?.role === 'farmer' && (
            <>
              <div className="border-t border-slate-100 pt-4">
                <h4 className="mb-3 text-sm font-bold text-agri-dark">Farm Information</h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label-text">Farm Name</label>
                    <input
                      type="text"
                      value={farmerData.farmName}
                      onChange={(e) => setFarmerData({ ...farmerData, farmName: e.target.value })}
                      className="input-field"
                      placeholder="e.g., Green Valley Farms"
                    />
                  </div>
                  <div>
                    <label className="label-text">Farm Location</label>
                    <input
                      type="text"
                      value={farmerData.farmLocation}
                      onChange={(e) =>
                        setFarmerData({ ...farmerData, farmLocation: e.target.value })
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">Farm Size (Acres)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={farmerData.farmSizeAcres}
                      onChange={(e) =>
                        setFarmerData({ ...farmerData, farmSizeAcres: e.target.value })
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">Experience (Years)</label>
                    <input
                      type="number"
                      min="0"
                      value={farmerData.farmingExperienceYears}
                      onChange={(e) =>
                        setFarmerData({
                          ...farmerData,
                          farmingExperienceYears: e.target.value,
                        })
                      }
                      className="input-field"
                    />
                  </div>
                </div>
                <div className="mt-4">
                  <label className="label-text">Primary Crops (comma separated)</label>
                  <input
                    type="text"
                    value={farmerData.primaryCropsText}
                    onChange={(e) =>
                      setFarmerData({ ...farmerData, primaryCropsText: e.target.value })
                    }
                    className="input-field"
                    placeholder="Wheat, Basmati Rice, Soybeans"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h4 className="mb-3 text-sm font-bold text-agri-dark">Payout Bank / UPI Details</h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label-text">Account Holder</label>
                    <input
                      type="text"
                      value={farmerData.bankDetails.accountHolderName}
                      onChange={(e) =>
                        setFarmerData({
                          ...farmerData,
                          bankDetails: {
                            ...farmerData.bankDetails,
                            accountHolderName: e.target.value,
                          },
                        })
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">Account Number</label>
                    <input
                      type="text"
                      value={farmerData.bankDetails.accountNumber}
                      onChange={(e) =>
                        setFarmerData({
                          ...farmerData,
                          bankDetails: {
                            ...farmerData.bankDetails,
                            accountNumber: e.target.value,
                          },
                        })
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">IFSC Code</label>
                    <input
                      type="text"
                      value={farmerData.bankDetails.ifscCode}
                      onChange={(e) =>
                        setFarmerData({
                          ...farmerData,
                          bankDetails: { ...farmerData.bankDetails, ifscCode: e.target.value },
                        })
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">UPI ID</label>
                    <input
                      type="text"
                      value={farmerData.bankDetails.upiId}
                      onChange={(e) =>
                        setFarmerData({
                          ...farmerData,
                          bankDetails: { ...farmerData.bankDetails, upiId: e.target.value },
                        })
                      }
                      className="input-field"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {user?.role === 'buyer' && (
            <div className="border-t border-slate-100 pt-4">
              <h4 className="mb-3 text-sm font-bold text-agri-dark">Buyer Organization</h4>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="label-text">Business Name</label>
                  <input
                    type="text"
                    value={buyerData.businessName}
                    onChange={(e) => setBuyerData({ ...buyerData, businessName: e.target.value })}
                    className="input-field"
                    placeholder="Optional"
                  />
                </div>
                <div>
                  <label className="label-text">Buyer Type</label>
                  <select
                    value={buyerData.buyerType}
                    onChange={(e) => setBuyerData({ ...buyerData, buyerType: e.target.value })}
                    className="input-field"
                  >
                    <option value="Individual">Individual</option>
                    <option value="Wholesaler">Wholesaler</option>
                    <option value="Retailer">Retailer</option>
                    <option value="Food Processor">Food Processor</option>
                    <option value="Exporter">Exporter</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">GST Number</label>
                  <input
                    type="text"
                    value={buyerData.gstNumber}
                    onChange={(e) => setBuyerData({ ...buyerData, gstNumber: e.target.value })}
                    className="input-field"
                    placeholder="Optional"
                  />
                </div>
              </div>
            </div>
          )}

          <button type="submit" disabled={saving} className="btn-primary">
            <FiSave className="h-4 w-4" />
            {saving ? 'Saving Changes...' : 'Save Profile'}
          </button>
        </form>

        {/* Change Password */}
        <form onSubmit={handleChangePassword} className="card space-y-4 self-start">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FiLock className="h-5 w-5 text-agri-primary" />
            <h3 className="text-base font-bold text-slate-800">Change Password</h3>
          </div>

          <div>
            <label className="label-text">Current Password</label>
            <input
              type="password"
              required
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={pwdForm.confirmNewPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, confirmNewPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <button type="submit" disabled={changingPwd} className="btn-secondary w-full">
            {changingPwd ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* Buyer Delivery Addresses Management */}
      {user?.role === 'buyer' && (
        <div className="card space-y-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FiMapPin className="h-5 w-5 text-agri-primary" />
            <h3 className="text-base font-bold text-slate-800">Saved Delivery Addresses</h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {buyerData.deliveryAddresses.map((addr) => (
              <div
                key={addr._id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-agri-cream p-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-agri-light px-2 py-0.5 text-xs font-bold text-agri-dark">
                      {addr.label}
                    </span>
                    {addr.isDefault && (
                      <span className="text-[11px] font-semibold text-emerald-700">Default</span>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-bold text-slate-800">{addr.recipientName}</p>
                  <p className="text-xs text-slate-600">{addr.street}</p>
                  <p className="text-xs text-slate-600">
                    {[addr.city, addr.state, addr.pincode].filter(Boolean).join(', ')}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Phone: {addr.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAddress(addr._id)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                >
                  <FiTrash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddAddress} className="border-t border-slate-100 pt-4">
            <h4 className="mb-3 text-sm font-bold text-slate-700">Add New Delivery Address</h4>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Label (Home / Warehouse)"
                value={newAddress.label}
                onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                required
                placeholder="Recipient Name"
                value={newAddress.recipientName}
                onChange={(e) => setNewAddress({ ...newAddress, recipientName: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                required
                placeholder="Phone Number"
                value={newAddress.phone}
                onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                required
                placeholder="Street / Locality"
                value={newAddress.street}
                onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                className="input-field sm:col-span-3"
              />
              <input
                type="text"
                required
                placeholder="City"
                value={newAddress.city}
                onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                required
                placeholder="State"
                value={newAddress.state}
                onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                required
                placeholder="PIN Code"
                value={newAddress.pincode}
                onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                className="input-field"
              />
            </div>
            <button type="submit" className="btn-secondary mt-3">
              <FiPlus className="h-4 w-4" /> Add Delivery Address
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
