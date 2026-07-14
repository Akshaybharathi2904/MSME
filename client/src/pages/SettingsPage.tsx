import React, { useState, useEffect } from 'react';
import { User, Building2, Lock, Save, Eye, EyeOff, Sun, Moon, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authService, businessService } from '../services';
import { Input, Select, Textarea } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useTheme } from '../context/ThemeContext';
import toast from 'react-hot-toast';

const STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi','Jammu & Kashmir','Ladakh','Puducherry'];

const BUSINESS_TYPES = [
  { value: 'sole_proprietorship', label: 'Sole Proprietorship' },
  { value: 'partnership_firm', label: 'Partnership Firm' },
  { value: 'llp', label: 'Limited Liability Partnership (LLP)' },
  { value: 'opc', label: 'One Person Company (OPC)' },
  { value: 'private_limited', label: 'Private Limited Company' },
  { value: 'public_limited', label: 'Public Limited Company' },
  { value: 'cooperative_society', label: 'Cooperative Society' },
  { value: 'trust_ngo', label: 'Trust / NGO' },
  { value: 'section_8', label: 'Section 8 Company' },
  { value: 'other', label: 'Other' },
];

const INDUSTRIES = [
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'retail', label: 'Retail' },
  { value: 'wholesale', label: 'Wholesale' },
  { value: 'it_services', label: 'IT Services' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'education', label: 'Education' },
  { value: 'logistics', label: 'Logistics' },
  { value: 'construction', label: 'Construction' },
  { value: 'agriculture', label: 'Agriculture' },
  { value: 'food_beverage', label: 'Food & Beverage' },
  { value: 'textile_garments', label: 'Textile & Garments' },
  { value: 'pharmaceuticals', label: 'Pharmaceuticals' },
  { value: 'financial_services', label: 'Financial Services' },
  { value: 'hospitality_tourism', label: 'Hospitality & Tourism' },
  { value: 'ecommerce', label: 'E-Commerce' },
  { value: 'consulting', label: 'Consulting' },
  { value: 'other', label: 'Other' },
];

const MSME_CATEGORIES = [
  { value: 'micro', label: 'Micro Enterprise' },
  { value: 'small', label: 'Small Enterprise' },
  { value: 'medium', label: 'Medium Enterprise' },
];

const CIN_REQUIRED_TYPES = ['private_limited', 'public_limited', 'opc', 'section_8'];
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

type Tab = 'profile' | 'business' | 'security';

const tabs: { id: Tab; label: string; icon: any }[] = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'business', label: 'Business', icon: Building2 },
  { id: 'security', label: 'Security', icon: Lock },
];

export const SettingsPage = () => {
  const { user, updateUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<Tab>('profile');
  const [profileForm, setProfileForm] = useState({ name: user?.name || '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false });
  const [businessForm, setBusinessForm] = useState<any>({ country: 'India' });
  const [businessErrors, setBusinessErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const showCIN = CIN_REQUIRED_TYPES.includes(businessForm.businessType || '');

  useEffect(() => {
    businessService.getProfile().then(({ data }) => {
      if (data.profile) setBusinessForm(data.profile);
    }).catch(() => {});
  }, []);

  const setBusiness = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setBusinessForm((p: any) => ({ ...p, [field]: e.target.value }));
    if (businessErrors[field]) setBusinessErrors(p => ({ ...p, [field]: '' }));
  };

  const validateBusiness = () => {
    const errs: Record<string, string> = {};
    if (!businessForm.businessType) errs.businessType = 'Business type is required';
    if (!businessForm.industry) errs.industry = 'Industry is required';
    if (!businessForm.businessName?.trim()) errs.businessName = 'Business name is required';
    if (!businessForm.state) errs.state = 'State is required';
    if (businessForm.gstNumber && !GST_REGEX.test(businessForm.gstNumber.toUpperCase()))
      errs.gstNumber = 'Invalid GST format (e.g. 22AAAAA0000A1Z5)';
    if (businessForm.panNumber && !PAN_REGEX.test(businessForm.panNumber.toUpperCase()))
      errs.panNumber = 'Invalid PAN format (e.g. AAAAA0000A)';
    if (businessForm.numberOfEmployees && Number(businessForm.numberOfEmployees) < 1)
      errs.numberOfEmployees = 'Must be a positive number';
    if (businessForm.annualTurnover && Number(businessForm.annualTurnover) < 0)
      errs.annualTurnover = 'Must be a positive number';
    if (showCIN && !businessForm.cinNumber?.trim())
      errs.cinNumber = 'CIN is required for this business type';
    setBusinessErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await authService.updateProfile(profileForm);
      updateUser(data.user);
      toast.success('Profile updated successfully');
    } catch { toast.error('Failed to update profile'); }
    finally { setSaving(false); }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) return toast.error('Passwords do not match');
    if (passwordForm.newPassword.length < 6) return toast.error('Password must be at least 6 characters');
    setSaving(true);
    try {
      await authService.changePassword({ currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword });
      toast.success('Password changed successfully');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) { toast.error(err.response?.data?.message || 'Failed to change password'); }
    finally { setSaving(false); }
  };

  const saveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateBusiness()) return;
    setSaving(true);
    try {
      const payload = {
        ...businessForm,
        gstNumber: businessForm.gstNumber?.toUpperCase(),
        panNumber: businessForm.panNumber?.toUpperCase(),
      };
      await businessService.saveProfile(payload);
      toast.success('Business profile updated! Compliance rules assigned.');
    } catch { toast.error('Failed to update business profile'); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-slate-100">Settings</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">Manage your account and business settings</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-slate-800/80 rounded-xl w-fit">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeTab === id
                ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 shadow-sm'
                : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-300'
            }`}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-indigo-400 to-violet-500 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <span className="text-white text-xl font-bold">{user?.name?.[0]?.toUpperCase()}</span>
              </div>
              <div>
                <p className="text-base font-bold text-gray-900 dark:text-slate-100">{user?.name}</p>
                <p className="text-sm text-gray-500 dark:text-slate-400">{user?.email}</p>
                <span className="inline-flex items-center gap-1 mt-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 capitalize">
                  <Shield size={10} /> {user?.role}
                </span>
              </div>
            </div>
          </div>
          <div className="card p-6">
            <h2 className="text-sm font-bold text-gray-900 dark:text-slate-100 mb-5">Personal Information</h2>
            <form onSubmit={saveProfile} className="space-y-4">
              <Input label="Full Name" value={profileForm.name} onChange={e => setProfileForm({ name: e.target.value })} />
              <Input label="Email Address" value={user?.email || ''} disabled className="opacity-60 cursor-not-allowed" />
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700">
                <div className="flex items-center gap-3">
                  {isDark ? <Moon size={18} className="text-indigo-400" /> : <Sun size={18} className="text-amber-500" />}
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">{isDark ? 'Dark Mode' : 'Light Mode'}</p>
                    <p className="text-xs text-gray-500 dark:text-slate-400">Toggle between light and dark theme</p>
                  </div>
                </div>
                <button type="button" onClick={toggleTheme}
                  className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${isDark ? 'bg-indigo-600' : 'bg-gray-300'}`}>
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${isDark ? 'translate-x-6' : ''}`} />
                </button>
              </div>
              <Button type="submit" loading={saving} icon={<Save size={15} />}>Save Changes</Button>
            </form>
          </div>
        </div>
      )}

      {/* Business Tab */}
      {activeTab === 'business' && (
        <div className="card p-6">
          <form onSubmit={saveBusiness} className="space-y-6">

            {/* Legal Entity & Industry — top priority */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-3">Legal Entity & Industry</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Business Type (Legal Entity) *"
                  value={businessForm.businessType || ''}
                  onChange={setBusiness('businessType')}
                  options={BUSINESS_TYPES}
                  error={businessErrors.businessType}
                />
                <Select
                  label="Industry *"
                  value={businessForm.industry || ''}
                  onChange={setBusiness('industry')}
                  options={INDUSTRIES}
                  error={businessErrors.industry}
                />
              </div>
              {businessForm.businessType && businessForm.industry && (
                <div className="mt-3 p-3 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl border border-indigo-100 dark:border-indigo-500/20">
                  <p className="text-xs text-indigo-600 dark:text-indigo-300">
                    Compliance rules will be assigned for: <strong>{BUSINESS_TYPES.find(b => b.value === businessForm.businessType)?.label}</strong> · <strong>{INDUSTRIES.find(i => i.value === businessForm.industry)?.label}</strong>
                  </p>
                </div>
              )}
            </div>

            {/* Basic Info */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-3">Business Information</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Business Name *" value={businessForm.businessName || ''} onChange={setBusiness('businessName')} error={businessErrors.businessName} />
                <Input label="Business Email" type="email" value={businessForm.businessEmail || ''} onChange={setBusiness('businessEmail')} />
                <Input label="GST Number" placeholder="22AAAAA0000A1Z5" value={businessForm.gstNumber || ''} onChange={setBusiness('gstNumber')} error={businessErrors.gstNumber} />
                <Input label="PAN Number" placeholder="AAAAA0000A" value={businessForm.panNumber || ''} onChange={setBusiness('panNumber')} error={businessErrors.panNumber} />
                <Input label="Udyam Registration Number" placeholder="UDYAM-XX-00-0000000" value={businessForm.udyamNumber || ''} onChange={setBusiness('udyamNumber')} />
                {showCIN && (
                  <Input label="CIN Number *" placeholder="U12345MH2020PTC123456" value={businessForm.cinNumber || ''} onChange={setBusiness('cinNumber')} error={businessErrors.cinNumber} />
                )}
                <Input label="Number of Employees" type="number" min="1" value={businessForm.numberOfEmployees || ''} onChange={setBusiness('numberOfEmployees')} error={businessErrors.numberOfEmployees} />
                <div>
                  <Input label="Annual Turnover (₹)" type="number" min="0" placeholder="5000000" value={businessForm.annualTurnover || ''} onChange={setBusiness('annualTurnover')} error={businessErrors.annualTurnover} />
                  {businessForm.annualTurnover && (
                    <p className="text-xs text-gray-400 mt-1">₹ {Number(businessForm.annualTurnover).toLocaleString('en-IN')}</p>
                  )}
                </div>
                <Input label="Year of Establishment" type="number" placeholder="2020" min="1900" max={new Date().getFullYear()} value={businessForm.yearOfEstablishment || ''} onChange={setBusiness('yearOfEstablishment')} />
                <Select label="MSME Category" value={businessForm.msmeCategory || ''} onChange={setBusiness('msmeCategory')} options={MSME_CATEGORIES} />
                <Input label="Phone" value={businessForm.phone || ''} onChange={setBusiness('phone')} />
                <Input label="Website" value={businessForm.website || ''} onChange={setBusiness('website')} />
              </div>
            </div>

            {/* Location */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-3">Location</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="City" value={businessForm.city || ''} onChange={setBusiness('city')} />
                <Select label="State *" value={businessForm.state || ''} onChange={setBusiness('state')} options={STATES.map(s => ({ value: s, label: s }))} error={businessErrors.state} />
                <Input label="Pincode" type="number" value={businessForm.pincode || ''} onChange={setBusiness('pincode')} />
                <Input label="Country" value={businessForm.country || 'India'} onChange={setBusiness('country')} />
              </div>
              <div className="mt-4">
                <Textarea label="Complete Business Address" value={businessForm.address || ''} onChange={setBusiness('address')} rows={3} placeholder="Full address including street, area, landmark..." />
              </div>
            </div>

            <Button type="submit" loading={saving} icon={<Save size={15} />}>Update Business Profile</Button>
          </form>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <div className="card p-6">
          <h2 className="text-sm font-bold text-gray-900 dark:text-slate-100 mb-5">Change Password</h2>
          <form onSubmit={savePassword} className="space-y-4 max-w-sm">
            {(['currentPassword', 'newPassword', 'confirmPassword'] as const).map((field) => {
              const labels = { currentPassword: 'Current Password', newPassword: 'New Password', confirmPassword: 'Confirm New Password' };
              const keys = { currentPassword: 'current', newPassword: 'new', confirmPassword: 'confirm' } as const;
              const key = keys[field];
              return (
                <div key={field}>
                  <label className="label">{labels[field]}</label>
                  <div className="relative">
                    <input
                      type={showPasswords[key] ? 'text' : 'password'}
                      className="input pr-11"
                      value={passwordForm[field]}
                      onChange={e => setPasswordForm(p => ({ ...p, [field]: e.target.value }))}
                      placeholder="••••••••"
                    />
                    <button type="button"
                      onClick={() => setShowPasswords(p => ({ ...p, [key]: !p[key] }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 transition-colors">
                      {showPasswords[key] ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              );
            })}
            <div className="p-3.5 bg-amber-50 dark:bg-amber-500/10 rounded-xl border border-amber-100 dark:border-amber-500/20">
              <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">Password requirements:</p>
              <ul className="text-xs text-amber-600 dark:text-amber-300 mt-1 space-y-0.5 list-disc list-inside">
                <li>Minimum 6 characters</li>
                <li>Mix of letters and numbers recommended</li>
              </ul>
            </div>
            <Button type="submit" loading={saving} icon={<Lock size={15} />}>Change Password</Button>
          </form>
        </div>
      )}
    </div>
  );
};
