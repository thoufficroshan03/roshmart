import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  User, MapPin, Users, Sun, Moon, Globe, Bell, FileText,
  Trash2, Plus, CheckCircle2, LogOut, UserPlus, ShieldCheck,
  AlertTriangle, Check, Navigation, Loader2,
} from 'lucide-react';
import { API_URL, extractErrorMessage } from '../utils/format';
import { detectCurrentLocation } from '../utils/location';

export default function ProfileView({
  token,
  username,
  accounts,
  onSwitchAccount,
  onAddAccount,
  onRemoveAccount,
  onLogout,
  onSelectLocation,
  onProfileUpdated,
  theme,
  onThemeChange,
  language,
  onLanguageChange,
  onShowMsg,
  onAddressesChanged,
  onAccountDeleted,
  t,
}) {
  const [section, setSection] = useState('profile');
  const [locatingAddr, setLocatingAddr] = useState(false);

  const handleDetectAddressLocation = async () => {
    setLocatingAddr(true);
    try {
      const loc = await detectCurrentLocation();
      setAddrForm((prev) => ({
        ...prev,
        address_line: loc.fullAddress || loc.label,
        city: loc.city || prev.city,
        pincode: loc.pincode || prev.pincode,
      }));
      onSelectLocation?.(loc);
      onShowMsg(`Filled address from current location (${loc.area || loc.label}).`);
    } catch (err) {
      onShowMsg(err.message || 'Could not access current location.', true);
    } finally {
      setLocatingAddr(false);
    }
  };
  const [profile, setProfile] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    notify_orders: true,
    notify_offers: true,
    notify_sms: false,
    date_joined: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    full_name: '',
    phone: '',
    address_line: '',
    city: '',
    pincode: '',
    is_default: false,
  });
  const [showAddAddr, setShowAddAddr] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState('');
  const [deleting, setDeleting] = useState(false);

  const authHeaders = useCallback(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    Promise.all([
      axios.get(`${API_URL}/profile/`, authHeaders()),
      axios.get(`${API_URL}/addresses/`, authHeaders()),
    ])
      .then(([pRes, aRes]) => {
        if (cancelled) return;
        setProfile((prev) => ({ ...prev, ...pRes.data }));
        onProfileUpdated?.(pRes.data);
        setAddresses(aRes.data);
        onAddressesChanged?.(aRes.data);
      })
      .catch(() => {
        if (!cancelled) onShowMsg('Could not load profile details.', true);
      });
    return () => {
      cancelled = true;
    };
  }, [token, authHeaders, onShowMsg, onAddressesChanged, onProfileUpdated]);

  const saveProfile = async (patch, successText = 'Profile updated!') => {
    setSavingProfile(true);
    try {
      const res = await axios.patch(`${API_URL}/profile/`, patch, authHeaders());
      setProfile((prev) => ({ ...prev, ...res.data }));
      onProfileUpdated?.(res.data);
      onShowMsg(successText);
    } catch (err) {
      onShowMsg(extractErrorMessage(err.response?.data, 'Could not update profile.'), true);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (!addrForm.address_line.trim()) {
      onShowMsg('Enter the street address.', true);
      return;
    }
    try {
      const res = await axios.post(`${API_URL}/addresses/`, addrForm, authHeaders());
      const updated = [res.data, ...addresses.map((a) => (res.data.is_default ? { ...a, is_default: false } : a))];
      setAddresses(updated);
      onAddressesChanged?.(updated);
      setAddrForm({ label: 'Home', full_name: '', phone: '', address_line: '', city: '', pincode: '', is_default: false });
      setShowAddAddr(false);
      onShowMsg('Address saved!');
    } catch (err) {
      onShowMsg(extractErrorMessage(err.response?.data, 'Could not save address.'), true);
    }
  };

  const setDefaultAddress = async (id) => {
    try {
      await axios.patch(`${API_URL}/addresses/${id}/`, { is_default: true }, authHeaders());
      const updated = addresses.map((a) => ({ ...a, is_default: a.id === id }));
      setAddresses(updated);
      onAddressesChanged?.(updated);
      onShowMsg('Default address updated.');
    } catch {
      onShowMsg('Could not update address.', true);
    }
  };

  const deleteAddress = async (id) => {
    try {
      await axios.delete(`${API_URL}/addresses/${id}/`, authHeaders());
      const updated = addresses.filter((a) => a.id !== id);
      setAddresses(updated);
      onAddressesChanged?.(updated);
      onShowMsg('Address removed.');
    } catch {
      onShowMsg('Could not remove address.', true);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmDelete.trim().toUpperCase() !== 'DELETE') {
      onShowMsg('Type DELETE to confirm permanent account deletion.', true);
      return;
    }
    setDeleting(true);
    try {
      await axios.delete(`${API_URL}/profile/`, authHeaders());
      onShowMsg('Account deleted permanently.');
      onAccountDeleted(username);
    } catch {
      onShowMsg('Could not delete account. Please try again.', true);
    } finally {
      setDeleting(false);
    }
  };

  const initials = (profile.first_name || username || 'U').slice(0, 1).toUpperCase();

  return (
    <section className="profile-page">
      <div className="profile-layout">
        {/* Left Navigation Sidebar */}
        <aside className="profile-sidebar">
          <div className="profile-user-card">
            <div className="profile-avatar">{initials}</div>
            <div>
              <strong>{profile.first_name ? `${profile.first_name} ${profile.last_name}` : username}</strong>
              <span>@{username}</span>
            </div>
          </div>

          <nav className="profile-nav">
            <button type="button" className={section === 'profile' ? 'active' : ''} onClick={() => setSection('profile')}>
              <User size={17} /> {t.profileSettings}
            </button>
            <button type="button" className={section === 'addresses' ? 'active' : ''} onClick={() => setSection('addresses')}>
              <MapPin size={17} /> {t.savedAddresses} <em>{addresses.length}</em>
            </button>
            <button type="button" className={section === 'accounts' ? 'active' : ''} onClick={() => setSection('accounts')}>
              <Users size={17} /> {t.accounts} <em>{accounts.length}</em>
            </button>
            <button type="button" className={section === 'prefs' ? 'active' : ''} onClick={() => setSection('prefs')}>
              <Sun size={17} /> {t.preferences}
            </button>
            <button type="button" className={section === 'terms' ? 'active' : ''} onClick={() => setSection('terms')}>
              <FileText size={17} /> {t.termsPolicies}
            </button>
            <button type="button" className={`danger ${section === 'danger' ? 'active' : ''}`} onClick={() => setSection('danger')}>
              <Trash2 size={17} /> {t.deleteAccount}
            </button>
            {onLogout && (
              <button type="button" className="danger profile-logout-btn" onClick={onLogout}>
                <LogOut size={17} /> Log Out
              </button>
            )}
          </nav>
        </aside>

        {/* Right Panel Content */}
        <div className="profile-content">
          {section === 'profile' && (
            <div className="profile-card">
              <h2>Personal Information</h2>
              <p className="muted-text">Update your name, email, and contact number.</p>
              <form
                className="profile-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  saveProfile({
                    first_name: profile.first_name.trim(),
                    last_name: profile.last_name.trim(),
                    email: profile.email.trim(),
                    phone: profile.phone.trim(),
                  });
                }}
              >
                <div className="form-row-2">
                  <label>
                    <span>First Name</span>
                    <input
                      className="input"
                      type="text"
                      value={profile.first_name}
                      onChange={(e) => setProfile({ ...profile, first_name: e.target.value })}
                    />
                  </label>
                  <label>
                    <span>Last Name</span>
                    <input
                      className="input"
                      type="text"
                      value={profile.last_name}
                      onChange={(e) => setProfile({ ...profile, last_name: e.target.value })}
                    />
                  </label>
                </div>
                <div className="form-row-2">
                  <label>
                    <span>Email Address</span>
                    <input
                      className="input"
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    />
                  </label>
                  <label>
                    <span>Phone Number</span>
                    <input
                      className="input"
                      type="tel"
                      inputMode="tel"
                      placeholder="10-digit mobile number"
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    />
                  </label>
                </div>
                <button type="submit" className="btn" disabled={savingProfile}>
                  {savingProfile ? 'Saving…' : 'Save Profile Changes'}
                </button>
              </form>
            </div>
          )}

          {section === 'addresses' && (
            <div className="profile-card">
              <div className="profile-card-head">
                <div>
                  <h2>{t.savedAddresses}</h2>
                  <p className="muted-text">Add multiple delivery addresses for faster checkout.</p>
                </div>
                <button type="button" className="btn" onClick={() => setShowAddAddr((s) => !s)}>
                  <Plus size={16} /> Add Address
                </button>
              </div>

              {showAddAddr && (
                <form className="addr-add-form" onSubmit={handleAddAddress}>
                  <button
                    type="button"
                    className="cd-gps-btn"
                    disabled={locatingAddr}
                    onClick={handleDetectAddressLocation}
                  >
                    {locatingAddr ? <Loader2 size={14} className="spin-icon" /> : <Navigation size={14} />}
                    <span>{locatingAddr ? 'Detecting current location…' : 'Use Current Location'}</span>
                  </button>
                  <div className="form-row-3">
                    <select
                      className="input"
                      value={addrForm.label}
                      onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                    >
                      <option value="Home">Home</option>
                      <option value="Work">Work</option>
                      <option value="Other">Other</option>
                    </select>
                    <input
                      className="input"
                      type="text"
                      placeholder="Full Name"
                      value={addrForm.full_name}
                      onChange={(e) => setAddrForm({ ...addrForm, full_name: e.target.value })}
                    />
                    <input
                      className="input"
                      type="tel"
                      placeholder="Phone"
                      value={addrForm.phone}
                      onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                    />
                  </div>
                  <textarea
                    className="input"
                    rows="2"
                    required
                    placeholder="House / Flat No., Street, Landmark..."
                    value={addrForm.address_line}
                    onChange={(e) => setAddrForm({ ...addrForm, address_line: e.target.value })}
                  />
                  <div className="form-row-2">
                    <input
                      className="input"
                      type="text"
                      placeholder="City"
                      value={addrForm.city}
                      onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    />
                    <input
                      className="input"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Pincode"
                      value={addrForm.pincode}
                      onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value.replace(/\D/g, '') })}
                    />
                  </div>
                  <label className="fk-check-row">
                    <input
                      type="checkbox"
                      checked={addrForm.is_default}
                      onChange={(e) => setAddrForm({ ...addrForm, is_default: e.target.checked })}
                    />
                    <span>Set as default delivery address</span>
                  </label>
                  <div className="empty-actions" style={{ justifyContent: 'flex-start' }}>
                    <button type="submit" className="btn">Save Address</button>
                    <button type="button" className="btn btn-outline" onClick={() => setShowAddAddr(false)}>Cancel</button>
                  </div>
                </form>
              )}

              <div className="addr-list">
                {addresses.length === 0 ? (
                  <p className="muted-text">No saved addresses yet. Add one above!</p>
                ) : (
                  addresses.map((a) => (
                    <div className={`addr-card ${a.is_default ? 'default' : ''}`} key={a.id}>
                      <div>
                        <div className="addr-head">
                          <span className="addr-label">{a.label}</span>
                          {a.is_default && <span className="addr-default-pill"><CheckCircle2 size={12} /> Default</span>}
                        </div>
                        {a.full_name && <strong>{a.full_name} {a.phone && `• ${a.phone}`}</strong>}
                        <p>{a.address_line}{a.city ? `, ${a.city}` : ''}{a.pincode ? ` - ${a.pincode}` : ''}</p>
                      </div>
                      <div className="addr-actions">
                        {!a.is_default && (
                          <button type="button" className="btn btn-outline" onClick={() => setDefaultAddress(a.id)}>
                            Set Default
                          </button>
                        )}
                        <button type="button" className="cd-remove-btn" onClick={() => deleteAddress(a.id)} aria-label="Delete address">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {section === 'accounts' && (
            <div className="profile-card">
              <div className="profile-card-head">
                <div>
                  <h2>Multiple Accounts</h2>
                  <p className="muted-text">Add and switch between multiple RoshMart accounts instantly.</p>
                </div>
                <button type="button" className="btn" onClick={onAddAccount}>
                  <UserPlus size={16} /> Add Account
                </button>
              </div>

              <div className="accounts-list">
                {accounts.map((acc) => {
                  const isCurrent = acc.username === username;
                  return (
                    <div className={`account-row ${isCurrent ? 'current' : ''}`} key={acc.username}>
                      <div className="account-info">
                        <div className="profile-avatar small">{acc.username.slice(0, 1).toUpperCase()}</div>
                        <div>
                          <strong>{acc.username}</strong>
                          <span>{isCurrent ? 'Active session' : 'Saved account'}</span>
                        </div>
                      </div>
                      <div className="account-actions">
                        {isCurrent ? (
                          <span className="addr-default-pill"><Check size={12} /> Active</span>
                        ) : (
                          <button type="button" className="btn btn-outline" onClick={() => onSwitchAccount(acc.username)}>
                            Switch
                          </button>
                        )}
                        <button
                          type="button"
                          className="cd-remove-btn"
                          onClick={() => onRemoveAccount(acc.username)}
                          aria-label={`Logout ${acc.username}`}
                        >
                          <LogOut size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {section === 'prefs' && (
            <div className="profile-card">
              <h2>Appearance, Language &amp; Notifications</h2>
              <p className="muted-text">Personalize how RoshMart looks and notifies you.</p>

              <div className="pref-group">
                <h3><Sun size={16} /> Theme Mode</h3>
                <div className="pref-toggle-group">
                  <button
                    type="button"
                    className={`pref-option ${theme === 'light' ? 'active' : ''}`}
                    onClick={() => {
                      onThemeChange('light');
                      saveProfile({ theme: 'light' }, 'Switched to Light Mode.');
                    }}
                  >
                    <Sun size={18} /> {t.lightMode}
                  </button>
                  <button
                    type="button"
                    className={`pref-option ${theme === 'dark' ? 'active' : ''}`}
                    onClick={() => {
                      onThemeChange('dark');
                      saveProfile({ theme: 'dark' }, 'Switched to Dark Mode.');
                    }}
                  >
                    <Moon size={18} /> {t.darkMode}
                  </button>
                </div>
              </div>

              <div className="pref-group">
                <h3><Globe size={16} /> {t.language}</h3>
                <div className="pref-toggle-group">
                  <button
                    type="button"
                    className={`pref-option ${language === 'en' ? 'active' : ''}`}
                    onClick={() => {
                      onLanguageChange('en');
                      saveProfile({ language: 'en' }, 'Language changed to English.');
                    }}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    className={`pref-option ${language === 'ta' ? 'active' : ''}`}
                    onClick={() => {
                      onLanguageChange('ta');
                      saveProfile({ language: 'ta' }, 'மொழி தமிழ் ஆக மாற்றப்பட்டது.');
                    }}
                  >
                    தமிழ் (Tamil)
                  </button>
                </div>
              </div>

              <div className="pref-group">
                <h3><Bell size={16} /> Notification Preferences</h3>
                <div className="pref-switches">
                  <label className="fk-switch-row">
                    <span>Order Status &amp; Delivery Updates</span>
                    <input
                      type="checkbox"
                      checked={Boolean(profile.notify_orders)}
                      onChange={(e) => saveProfile({ notify_orders: e.target.checked }, 'Notification preference saved.')}
                    />
                  </label>
                  <label className="fk-switch-row">
                    <span>Flash Deals, Coupons &amp; Restaurant Offers</span>
                    <input
                      type="checkbox"
                      checked={Boolean(profile.notify_offers)}
                      onChange={(e) => saveProfile({ notify_offers: e.target.checked }, 'Notification preference saved.')}
                    />
                  </label>
                  <label className="fk-switch-row">
                    <span>SMS Alerts on Delivery Arrival</span>
                    <input
                      type="checkbox"
                      checked={Boolean(profile.notify_sms)}
                      onChange={(e) => saveProfile({ notify_sms: e.target.checked }, 'Notification preference saved.')}
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {section === 'terms' && (
            <div className="profile-card terms-card">
              <h2><ShieldCheck size={20} /> Terms, Conditions &amp; Policies</h2>
              <div className="terms-block">
                <h3>1. Cash on Delivery Only Policy</h3>
                <p>RoshMart currently accepts Cash on Delivery (COD) only. Online payments (UPI, Cards, Net Banking, Wallets) are unavailable. Please inspect your package and pay the exact server-verified bill total including applicable delivery charge and 5% GST upon delivery.</p>
              </div>
              <div className="terms-block">
                <h3>2. Delivery Charges &amp; GST</h3>
                <p>Orders with item subtotal of ₹499 or above enjoy FREE delivery. Orders below ₹499 carry a flat ₹40 delivery fee. Transparent 5% GST is calculated automatically on the item subtotal.</p>
              </div>
              <div className="terms-block">
                <h3>3. Cancellation &amp; Returns</h3>
                <p>Orders may be cancelled anytime prior to delivery from My Orders; product stock is restored automatically upon cancellation. Eligible products carry a 7-day replacement guarantee from delivery.</p>
              </div>
              <div className="terms-block">
                <h3>4. Privacy &amp; Account Data</h3>
                <p>Your addresses, order history, and reviews are private to your account. You can permanently delete your account and associated personal data at any time from the Delete Account section.</p>
              </div>
              <div className="terms-block">
                <h3>5. Help &amp; Customer Support</h3>
                <p>For assistance with orders, refunds, or restaurant deliveries, contact support@roshmart.local during 9 AM – 10 PM IST.</p>
              </div>
            </div>
          )}

          {section === 'danger' && (
            <div className="profile-card danger-card">
              <h2><AlertTriangle size={20} /> Delete Account Permanently</h2>
              <p className="muted-text">
                This will permanently remove <strong>@{username}</strong>, your profile, saved addresses, orders, and reviews. This action cannot be undone.
              </p>
              <label className="delete-confirm-box">
                <span>Type <strong>DELETE</strong> to confirm</span>
                <input
                  className="input"
                  type="text"
                  placeholder="Type DELETE"
                  value={confirmDelete}
                  onChange={(e) => setConfirmDelete(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="btn btn-danger-solid"
                disabled={deleting || confirmDelete.trim().toUpperCase() !== 'DELETE'}
                onClick={handleDeleteAccount}
              >
                <Trash2 size={16} /> {deleting ? 'Deleting…' : 'Permanently Delete My Account'}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
