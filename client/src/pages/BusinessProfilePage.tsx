import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, ArrowRight, ArrowLeft, CheckCircle, MapPin, FileText, Upload, X } from 'lucide-react';
import { businessService } from '../services';
import { Input, Select, Textarea } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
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

// Business types that require CIN
const CIN_REQUIRED_TYPES = ['private_limited', 'public_limited', 'opc', 'section_8'];

const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

const EMPTY_FORM = {
  businessName: '', gstNumber: '', panNumber: '', phone: '', website: '',
  state: '', address: '', businessType: '', industry: '', annualTurnover: '',
  numberOfEmployees: '', msmeCategory: '', udyamNumber: '', cinNumber: '',
  yearOfEstablishment: '', businessEmail: '', city: '',
  pincode: '', country: 'India', natureOfBusiness: '', businessDescription: '',
  logoUrl: '',
};

const steps = [
  { id: 1, label: 'Entity & Industry', icon: Building2 },
  { id: 2, label: 'Business Info', icon: FileText },
  { id: 3, label: 'Location', icon: MapPin },
  { id: 4, label: 'Review', icon: CheckCircle },
];

export const BusinessProfilePage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [form, setForm] = useState(EMPTY_FORM);
  const [logoPreview, setLogoPreview] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const showCIN = CIN_REQUIRED_TYPES.includes(form.businessType);

  useEffect(() => {
    businessService.getProfile().then(res => {
      const p = res.data.profile;
      if (p) {
        setForm({
          businessName: p.businessName || '',
          gstNumber: p.gstNumber || '',
          panNumber: p.panNumber || '',
          phone: p.phone || '',
          website: p.website || '',
          state: p.state || '',
          address: p.address || '',
          businessType: p.businessType || '',
          industry: p.industry || '',
          annualTurnover: p.annualTurnover != null ? String(p.annualTurnover) : '',
          numberOfEmployees: p.numberOfEmployees != null ? String(p.numberOfEmployees) : '',
          msmeCategory: p.msmeCategory || '',
          udyamNumber: p.udyamNumber || '',
          cinNumber: p.cinNumber || '',
          yearOfEstablishment: p.yearOfEstablishment != null ? String(p.yearOfEstablishment) : '',
          businessEmail: p.businessEmail || '',
          city: p.city || '',
          pincode: p.pincode || '',
          country: p.country || 'India',
          natureOfBusiness: p.natureOfBusiness || '',
          businessDescription: p.businessDescription || '',
          logoUrl: p.logoUrl || '',
        });
        if (p.logoUrl) setLogoPreview(p.logoUrl);
      }
    }).catch(() => {});
  }, []);

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const val = e.target.value;
    setForm(p => ({ ...p, [field]: val }));
    if (errors[field]) setErrors(p => ({ ...p, [field]: '' }));
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error('Logo must be under 2MB'); return; }
    
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      setLogoPreview(base64String);
      setForm(p => ({ ...p, logoUrl: base64String }));
    };
    reader.readAsDataURL(file);
  };

  const validate = (step: number): boolean => {
    const newErrors: Record<string, string> = {};
    if (step === 1) {
      if (!form.businessType) newErrors.businessType = 'Business type is required';
      if (!form.industry) newErrors.industry = 'Industry is required';
    }
    if (step === 2) {
      if (!form.businessName.trim()) newErrors.businessName = 'Business name is required';
      if (form.gstNumber && !GST_REGEX.test(form.gstNumber.toUpperCase()))
        newErrors.gstNumber = 'Invalid GST format (e.g. 22AAAAA0000A1Z5)';
      if (form.panNumber && !PAN_REGEX.test(form.panNumber.toUpperCase()))
        newErrors.panNumber = 'Invalid PAN format (e.g. AAAAA0000A)';
      if (form.numberOfEmployees && Number(form.numberOfEmployees) < 1)
        newErrors.numberOfEmployees = 'Must be a positive number';
      if (form.annualTurnover && Number(form.annualTurnover) < 0)
        newErrors.annualTurnover = 'Must be a positive number';
      if (showCIN && !form.cinNumber.trim())
        newErrors.cinNumber = 'CIN is required for this business type';
    }
    if (step === 3) {
      if (!form.state) newErrors.state = 'State is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (!validate(currentStep)) return;
    setCurrentStep(s => Math.min(s + 1, 4));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate(currentStep)) return;
    setLoading(true);
    try {
      const payload = {
        ...form,
        gstNumber: form.gstNumber.toUpperCase(),
        panNumber: form.panNumber.toUpperCase(),
      };
      await businessService.saveProfile(payload);
      toast.success('Business profile saved! Compliance rules assigned.');
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  const filledFields = Object.values(form).filter(v => v !== '' && v !== 'India').length;
  const completionPct = Math.min(Math.round((filledFields / (Object.keys(form).length - 1)) * 100), 100);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0a0a14] flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl mb-4 shadow-lg shadow-indigo-500/30">
            <Building2 size={22} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Business Profile</h1>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
            We'll assign applicable compliance rules based on your business details
          </p>
        </div>

        {/* Steps */}
        <div className="flex items-center justify-between mb-6 px-2">
          {steps.map((step, i) => {
            const Icon = step.icon;
            const isCompleted = currentStep > step.id;
            const isActive = currentStep === step.id;
            return (
              <React.Fragment key={step.id}>
                <div className="flex flex-col items-center gap-1.5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                    isCompleted ? 'bg-emerald-500 shadow-md shadow-emerald-500/30' :
                    isActive ? 'bg-indigo-600 shadow-md shadow-indigo-500/30' :
                    'bg-gray-200 dark:bg-slate-700'
                  }`}>
                    {isCompleted
                      ? <CheckCircle size={16} className="text-white" />
                      : <Icon size={16} className={isActive ? 'text-white' : 'text-gray-400 dark:text-slate-500'} />
                    }
                  </div>
                  <span className={`text-xs font-semibold hidden sm:block ${
                    isActive ? 'text-indigo-600 dark:text-indigo-400' :
                    isCompleted ? 'text-emerald-600 dark:text-emerald-400' :
                    'text-gray-400 dark:text-slate-500'
                  }`}>{step.label}</span>
                </div>
                {i < steps.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-2 rounded-full transition-all ${
                    currentStep > step.id ? 'bg-emerald-400' : 'bg-gray-200 dark:bg-slate-700'
                  }`} />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Completion bar */}
        <div className="card p-4 mb-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-gray-700 dark:text-slate-300">Profile Completion</p>
            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{completionPct}%</span>
          </div>
          <div className="w-full bg-gray-100 dark:bg-slate-700 rounded-full h-1.5">
            <div
              className="bg-gradient-to-r from-indigo-500 to-emerald-500 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="card p-6 mb-5">

            {/* Step 1: Entity & Industry */}
            {currentStep === 1 && (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-4">Legal Entity & Industry</p>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mb-4">
                    These two fields determine which compliance requirements apply to your business.
                  </p>
                </div>
                <Select
                  label="Business Type (Legal Entity) *"
                  id="businessType"
                  value={form.businessType}
                  onChange={set('businessType')}
                  options={BUSINESS_TYPES}
                  error={errors.businessType}
                />
                <Select
                  label="Industry *"
                  id="industry"
                  value={form.industry}
                  onChange={set('industry')}
                  options={INDUSTRIES}
                  error={errors.industry}
                />
                {form.businessType && form.industry && (
                  <div className="p-3.5 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl border border-indigo-100 dark:border-indigo-500/20">
                    <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400 mb-1">Compliance rules will be assigned for:</p>
                    <p className="text-xs text-indigo-600 dark:text-indigo-300">
                      {BUSINESS_TYPES.find(b => b.value === form.businessType)?.label} · {INDUSTRIES.find(i => i.value === form.industry)?.label}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Business Info */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-1">Business Information</p>

                {/* Logo upload */}
                <div>
                  <label className="label">Company Logo</label>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl border-2 border-dashed border-gray-300 dark:border-slate-600 flex items-center justify-center overflow-hidden bg-gray-50 dark:bg-slate-700/50 flex-shrink-0">
                      {logoPreview
                        ? <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
                        : <Building2 size={24} className="text-gray-300 dark:text-slate-600" />
                      }
                    </div>
                    <div className="flex gap-2">
                      <label className="btn-secondary text-xs cursor-pointer flex items-center gap-1.5">
                        <Upload size={13} /> Upload Logo
                        <input type="file" className="hidden" accept="image/*" onChange={handleLogoChange} />
                      </label>
                      {logoPreview && (
                        <button type="button" onClick={() => { setLogoPreview(''); setForm(p => ({ ...p, logoUrl: '' })); }}
                          className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 transition-colors">
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">PNG, JPG up to 2MB</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input label="Business Name *" placeholder="Acme Pvt Ltd" value={form.businessName} onChange={set('businessName')} error={errors.businessName} />
                  <Input label="Business Email" type="email" placeholder="contact@business.com" value={form.businessEmail} onChange={set('businessEmail')} />
                  <Input
                    label="GST Number"
                    placeholder="22AAAAA0000A1Z5"
                    value={form.gstNumber}
                    onChange={set('gstNumber')}
                    error={errors.gstNumber}
                  />
                  <Input
                    label="PAN Number"
                    placeholder="AAAAA0000A"
                    value={form.panNumber}
                    onChange={set('panNumber')}
                    error={errors.panNumber}
                  />
                  <Input label="Udyam Registration Number" placeholder="UDYAM-XX-00-0000000" value={form.udyamNumber} onChange={set('udyamNumber')} />
                  {showCIN && (
                    <Input
                      label="CIN Number *"
                      placeholder="U12345MH2020PTC123456"
                      value={form.cinNumber}
                      onChange={set('cinNumber')}
                      error={errors.cinNumber}
                    />
                  )}
                  <Input
                    label="Number of Employees"
                    type="number"
                    placeholder="25"
                    min="1"
                    value={form.numberOfEmployees}
                    onChange={set('numberOfEmployees')}
                    error={errors.numberOfEmployees}
                  />
                  <div className="relative">
                    <Input
                      label="Annual Turnover (₹)"
                      type="number"
                      placeholder="5000000"
                      min="0"
                      value={form.annualTurnover}
                      onChange={set('annualTurnover')}
                      error={errors.annualTurnover}
                    />
                    {form.annualTurnover && (
                      <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">
                        ₹ {Number(form.annualTurnover).toLocaleString('en-IN')}
                      </p>
                    )}
                  </div>
                  <Input
                    label="Year of Establishment"
                    type="number"
                    placeholder="2020"
                    min="1900"
                    max={new Date().getFullYear()}
                    value={form.yearOfEstablishment}
                    onChange={set('yearOfEstablishment')}
                  />
                  <Select label="MSME Category" value={form.msmeCategory} onChange={set('msmeCategory')} options={MSME_CATEGORIES} />
                  <Input label="Phone" placeholder="+91 98765 43210" value={form.phone} onChange={set('phone')} />
                  <Input label="Website" placeholder="https://yourcompany.com" value={form.website} onChange={set('website')} />
                </div>
              </div>
            )}

            {/* Step 3: Location */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-1">Location Details</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input label="City" placeholder="Mumbai" value={form.city} onChange={set('city')} />
                  <Select label="State *" value={form.state} onChange={set('state')} options={STATES.map(s => ({ value: s, label: s }))} error={errors.state} />
                  <Input label="Pincode" type="number" placeholder="400001" value={form.pincode} onChange={set('pincode')} />
                  <Input label="Country" value={form.country} onChange={set('country')} />
                </div>
                <Textarea label="Complete Business Address" placeholder="Full address including street, area, landmark..." value={form.address} onChange={set('address')} rows={3} />
                <Textarea label="Nature of Business" placeholder="Describe the nature of your business activities..." value={form.natureOfBusiness} onChange={set('natureOfBusiness')} rows={2} />
              </div>
            )}

            {/* Step 4: Review */}
            {currentStep === 4 && (
              <div className="space-y-4">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-1">Review & Submit</p>
                <div className="space-y-3">
                  {[
                    { section: 'Legal Entity', items: [
                      { label: 'Business Type', value: BUSINESS_TYPES.find(b => b.value === form.businessType)?.label },
                      { label: 'Industry', value: INDUSTRIES.find(i => i.value === form.industry)?.label },
                    ]},
                    { section: 'Business Info', items: [
                      { label: 'Business Name', value: form.businessName },
                      { label: 'GST Number', value: form.gstNumber },
                      { label: 'PAN Number', value: form.panNumber },
                      ...(showCIN ? [{ label: 'CIN Number', value: form.cinNumber }] : []),
                      { label: 'Employees', value: form.numberOfEmployees },
                      { label: 'Annual Turnover', value: form.annualTurnover ? `₹ ${Number(form.annualTurnover).toLocaleString('en-IN')}` : '' },
                    ]},
                    { section: 'Location', items: [
                      { label: 'City', value: form.city },
                      { label: 'State', value: form.state },
                      { label: 'Pincode', value: form.pincode },
                    ]},
                  ].map(({ section, items }) => (
                    <div key={section} className="p-4 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-100 dark:border-slate-700">
                      <p className="text-xs font-bold text-gray-500 dark:text-slate-400 mb-2">{section}</p>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                        {items.filter(i => i.value).map(({ label, value }) => (
                          <div key={label}>
                            <span className="text-xs text-gray-400 dark:text-slate-500">{label}: </span>
                            <span className="text-xs font-semibold text-gray-700 dark:text-slate-300">{value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="p-3.5 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl border border-emerald-100 dark:border-emerald-500/20">
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">
                    ✓ Compliance requirements will be automatically generated based on your Business Type and Industry after saving.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCurrentStep(s => Math.max(s - 1, 1))}
              disabled={currentStep === 1}
              className="btn-secondary flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowLeft size={15} /> Previous
            </button>
            {currentStep < 4 ? (
              <button type="button" onClick={handleNext} className="btn-primary flex items-center gap-2">
                Next <ArrowRight size={15} />
              </button>
            ) : (
              <Button type="submit" loading={loading} icon={<CheckCircle size={15} />}>
                Save & Continue to Dashboard
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
