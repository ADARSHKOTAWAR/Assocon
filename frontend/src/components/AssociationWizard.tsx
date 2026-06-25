import React, { useState, useEffect, useRef } from 'react';
import { FileText, MapPin, ShieldCheck, AlertCircle, Calendar, Mail, Phone, User, Globe, ArrowRight, ArrowLeft, Building2, Check } from 'lucide-react';
import { associationAPI, ApplyAssociationPayload } from '../services/api.js';

interface AssociationWizardProps {
  token: string;
  onSuccess: (applicationId: string, associationId: string) => void;
  onCancel: () => void;
}

type StepType = 1 | 2 | 3;
type SlugStatus = 'IDLE' | 'CHECKING' | 'AVAILABLE' | 'TAKEN';

export const AssociationWizard: React.FC<AssociationWizardProps> = ({
  token,
  onSuccess,
  onCancel
}) => {
  const [step, setStep] = useState<StepType>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    legalStructure: 'Society',
    establishmentYear: '',
    territoryScope: 'National',
    category: '',
    officialEmail: '',
    officialMobile: '',
    address: {
      line1: '',
      line2: '',
      city: '',
      state: '',
      pincode: '',
      country: 'India'
    },
    signatory: {
      name: '',
      designation: 'President',
      email: '',
      mobile: ''
    },
    agreeToTerms: false
  });

  // Slug State
  const [slugStatus, setSlugStatus] = useState<SlugStatus>('IDLE');
  const slugDebounceRef = useRef<any>(null);

  // List options
  const legalStructures = ['Society', 'Trust', 'Section 8 Company', 'Cooperative', 'Partnership', 'Other'];
  const territoryScopes = ['Local', 'District', 'State', 'National', 'International'];
  const designations = ['President', 'Vice President', 'Secretary', 'Treasurer', 'Trustee', 'Executive Member'];

  // Handle Input Changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError(null);
  };

  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      address: {
        ...prev.address,
        [name]: value
      }
    }));
    setError(null);
  };

  const handleSignatoryChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      signatory: {
        ...prev.signatory,
        [name]: value
      }
    }));
    setError(null);
  };

  // Auto-slug generation from name
  useEffect(() => {
    if (step !== 1 || !formData.name) {
      if (!formData.name) {
        setFormData(prev => ({ ...prev, slug: '' }));
        setSlugStatus('IDLE');
      }
      return;
    }

    const generatedSlug = formData.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    setFormData(prev => ({ ...prev, slug: generatedSlug }));
  }, [formData.name, step]);

  // Debounced backend check for slug availability
  useEffect(() => {
    if (!formData.slug) {
      setSlugStatus('IDLE');
      return;
    }

    setSlugStatus('CHECKING');

    if (slugDebounceRef.current) {
      clearTimeout(slugDebounceRef.current);
    }

    slugDebounceRef.current = setTimeout(async () => {
      try {
        const response = await associationAPI.checkSlug(formData.slug, token);
        if (response.status === 'success') {
          setSlugStatus(response.available ? 'AVAILABLE' : 'TAKEN');
        } else {
          setSlugStatus('IDLE');
        }
      } catch (err) {
        console.error('Failed to verify slug availability:', err);
        setSlugStatus('IDLE');
      }
    }, 450);

    return () => {
      if (slugDebounceRef.current) {
        clearTimeout(slugDebounceRef.current);
      }
    };
  }, [formData.slug, token]);

  // Step Validation logic
  const validateStep = (): boolean => {
    if (step === 1) {
      if (!formData.name.trim()) { setError('Association name is required'); return false; }
      if (!formData.slug.trim()) { setError('URL slug is required'); return false; }
      if (slugStatus === 'TAKEN') { setError('The generated URL slug is already taken. Please customize the name.'); return false; }
      if (!formData.legalStructure) { setError('Legal structure is required'); return false; }
      if (!/^\d{4}$/.test(formData.establishmentYear)) { setError('Establishment year must be a 4-digit number'); return false; }
      if (parseInt(formData.establishmentYear, 10) > new Date().getFullYear()) { setError('Establishment year cannot be in the future'); return false; }
      if (!formData.officialEmail.trim() || !/\S+@\S+\.\S+/.test(formData.officialEmail)) { setError('Valid official email address is required'); return false; }
      if (formData.officialMobile.trim().length < 10) { setError('Official contact number must be at least 10 digits'); return false; }
    } else if (step === 2) {
      if (!formData.territoryScope) { setError('Territory scope is required'); return false; }
      if (!formData.category.trim()) { setError('Category sector is required'); return false; }
      if (!formData.address.line1.trim()) { setError('Address Line 1 is required'); return false; }
      if (!formData.address.city.trim()) { setError('City is required'); return false; }
      if (!formData.address.state.trim()) { setError('State is required'); return false; }
      if (formData.address.pincode.trim().length < 5) { setError('Pincode must be at least 5 digits'); return false; }
      if (!formData.address.country.trim()) { setError('Country is required'); return false; }
    } else if (step === 3) {
      if (!formData.signatory.name.trim()) { setError('Signatory name is required'); return false; }
      if (!formData.signatory.designation) { setError('Signatory designation is required'); return false; }
      if (!formData.signatory.email.trim() || !/\S+@\S+\.\S+/.test(formData.signatory.email)) { setError('Valid signatory email address is required'); return false; }
      if (formData.signatory.mobile.trim().length < 10) { setError('Signatory mobile number must be at least 10 digits'); return false; }
      if (!formData.agreeToTerms) { setError('You must attest and consent to proceed'); return false; }
    }
    setError(null);
    return true;
  };

  const handleNext = () => {
    if (validateStep()) {
      setStep(prev => (prev + 1) as StepType);
    }
  };

  const handleBack = () => {
    setError(null);
    setStep(prev => (prev - 1) as StepType);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep()) return;

    setLoading(true);
    setError(null);

    try {
      const payload: ApplyAssociationPayload = {
        name: formData.name,
        legalStructure: formData.legalStructure,
        establishmentYear: formData.establishmentYear,
        territoryScope: formData.territoryScope,
        category: formData.category,
        officialEmail: formData.officialEmail,
        officialMobile: formData.officialMobile,
        address: formData.address,
        signatory: formData.signatory
      };

      const response = await associationAPI.apply(payload, token);
      if (response.status === 'success') {
        onSuccess(response.applicationId, response.associationId);
      } else {
        setError(response.error || 'Failed to submit onboarding application.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || 'Server error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-white/70 backdrop-blur-md border border-slate-100 rounded-3xl shadow-xl overflow-hidden p-8 sm:p-10">
      
      {/* Wizard Header */}
      <div className="flex items-center justify-between mb-8 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800 flex items-center space-x-2">
            <Building2 className="text-accent-500" size={24} />
            <span>Association Onboarding</span>
          </h2>
          <p className="text-slate-500 text-xs mt-1">Register your organization to establish its digital workspace.</p>
        </div>
        <button 
          onClick={onCancel}
          className="text-xs text-slate-400 hover:text-slate-600 transition-colors flex items-center"
        >
          <ArrowLeft size={12} className="mr-1" /> Cancel
        </button>
      </div>

      {/* Steps Progress Indicator */}
      <div className="flex items-center justify-between max-w-md mx-auto mb-8 relative">
        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 bg-slate-100 z-0">
          <div 
            className="h-full bg-accent-500 transition-all duration-300"
            style={{ width: `${((step - 1) / 2) * 100}%` }}
          ></div>
        </div>
        
        {/* Step 1 Badge */}
        <div className="relative z-10 flex flex-col items-center">
          <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-300 ${
            step === 1 ? 'bg-accent-500 text-white shadow-lg shadow-accent-500/20' : 
            step > 1 ? 'bg-green-500 text-white' : 'bg-slate-100 text-slate-400'
          }`}>
            {step > 1 ? <Check size={14} /> : '1'}
          </div>
          <span className="text-[10px] font-semibold text-slate-500 mt-2">Details</span>
        </div>

        {/* Step 2 Badge */}
        <div className="relative z-10 flex flex-col items-center">
          <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-300 ${
            step === 2 ? 'bg-accent-500 text-white shadow-lg shadow-accent-500/20' : 
            step > 2 ? 'bg-green-500 text-white' : 'bg-slate-100 text-slate-400'
          }`}>
            {step > 2 ? <Check size={14} /> : '2'}
          </div>
          <span className="text-[10px] font-semibold text-slate-500 mt-2">Location</span>
        </div>

        {/* Step 3 Badge */}
        <div className="relative z-10 flex flex-col items-center">
          <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-300 ${
            step === 3 ? 'bg-accent-500 text-white shadow-lg shadow-accent-500/20' : 'bg-slate-100 text-slate-400'
          }`}>
            '3'
          </div>
          <span className="text-[10px] font-semibold text-slate-500 mt-2">Attest</span>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-xl mb-6 text-sm flex items-start space-x-2">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Wizard Form Content */}
      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* ================= STEP 1: BASIC INFORMATION ================= */}
        {step === 1 && (
          <div className="space-y-5 animate-fade-in">
            <h3 className="text-base font-bold text-slate-700 flex items-center border-b border-slate-100 pb-2">
              <FileText className="mr-2 text-slate-400" size={18} /> Step 1: Basic Information
            </h3>

            {/* Association Name */}
            <div>
              <label className="block text-slate-700 font-medium mb-1.5 text-sm">Association Name *</label>
              <input
                type="text"
                name="name"
                placeholder="e.g. Indian Medical Association"
                value={formData.name}
                onChange={handleInputChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                required
              />
            </div>

            {/* URL Slug Path */}
            <div>
              <label className="block text-slate-700 font-medium mb-1.5 text-sm">URL Path Slug *</label>
              <div className="flex rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 focus-within:border-accent-500 focus-within:bg-white transition-all duration-300">
                <span className="bg-slate-100 px-3 py-3 text-slate-400 text-xs flex items-center border-r border-slate-200 select-none font-mono">
                  assocon.com/a/
                </span>
                <input
                  type="text"
                  name="slug"
                  placeholder="slug-path"
                  value={formData.slug}
                  onChange={handleInputChange}
                  className="w-full bg-transparent py-3 px-4 text-slate-800 outline-none text-sm font-mono"
                  required
                />
              </div>
              
              {/* Slug Availability Badge */}
              <div className="mt-2 pl-2 text-xs flex items-center space-x-1">
                {slugStatus === 'CHECKING' && (
                  <span className="text-amber-500 flex items-center font-medium animate-pulse">Checking availability...</span>
                )}
                {slugStatus === 'AVAILABLE' && (
                  <span className="text-green-600 flex items-center font-medium">✓ Custom path is available</span>
                )}
                {slugStatus === 'TAKEN' && (
                  <span className="text-red-500 flex items-center font-medium">✗ Path is already taken. Please customize name.</span>
                )}
                {slugStatus === 'IDLE' && (
                  <span className="text-slate-400">Path must contain only letters, numbers, and hyphens.</span>
                )}
              </div>
            </div>

            {/* Legal Structure & Establishment Year */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 font-medium mb-1.5 text-sm">Legal Structure *</label>
                <select
                  name="legalStructure"
                  value={formData.legalStructure}
                  onChange={handleInputChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-slate-800 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm appearance-none cursor-pointer"
                >
                  {legalStructures.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1.5 text-sm">Establishment Year *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Calendar size={16} />
                  </span>
                  <input
                    type="text"
                    name="establishmentYear"
                    placeholder="YYYY"
                    maxLength={4}
                    value={formData.establishmentYear}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 pl-10 pr-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Official Contact Details */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 font-medium mb-1.5 text-sm">Official Email *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Mail size={16} />
                  </span>
                  <input
                    type="email"
                    name="officialEmail"
                    placeholder="e.g. contact@IMA.org"
                    value={formData.officialEmail}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 pl-10 pr-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1.5 text-sm">Official Mobile Number *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Phone size={16} />
                  </span>
                  <input
                    type="tel"
                    name="officialMobile"
                    placeholder="Official mobile contact"
                    value={formData.officialMobile}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 pl-10 pr-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                    required
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 2: OPERATIONS & LOCATION ================= */}
        {step === 2 && (
          <div className="space-y-5 animate-fade-in">
            <h3 className="text-base font-bold text-slate-700 flex items-center border-b border-slate-100 pb-2">
              <MapPin className="mr-2 text-slate-400" size={18} /> Step 2: Location & Operations
            </h3>

            {/* Scope & Sector Category */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 font-medium mb-1.5 text-sm">Territory Scope *</label>
                <select
                  name="territoryScope"
                  value={formData.territoryScope}
                  onChange={handleInputChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-slate-800 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm appearance-none cursor-pointer"
                >
                  {territoryScopes.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1.5 text-sm">Category Sector *</label>
                <input
                  type="text"
                  name="category"
                  placeholder="e.g. Professional Association, Guild, Chamber"
                  value={formData.category}
                  onChange={handleInputChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                  required
                />
              </div>
            </div>

            {/* Address Line 1 */}
            <div>
              <label className="block text-slate-700 font-medium mb-1.5 text-sm">Address Line 1 *</label>
              <input
                type="text"
                name="line1"
                placeholder="Building, street address, area info"
                value={formData.address.line1}
                onChange={handleAddressChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                required
              />
            </div>

            {/* Address Line 2 */}
            <div>
              <label className="block text-slate-700 font-medium mb-1.5 text-sm">Address Line 2 (Optional)</label>
              <input
                type="text"
                name="line2"
                placeholder="Apartment, suite, unit (optional)"
                value={formData.address.line2}
                onChange={handleAddressChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
              />
            </div>

            {/* City, State, Pincode */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-700 font-medium mb-1.5 text-sm">City *</label>
                <input
                  type="text"
                  name="city"
                  placeholder="City"
                  value={formData.address.city}
                  onChange={handleAddressChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1.5 text-sm">State *</label>
                <input
                  type="text"
                  name="state"
                  placeholder="State"
                  value={formData.address.state}
                  onChange={handleAddressChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1.5 text-sm">Pincode *</label>
                <input
                  type="text"
                  name="pincode"
                  placeholder="Zip/Pincode"
                  value={formData.address.pincode}
                  onChange={handleAddressChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                  required
                />
              </div>
            </div>

            {/* Country */}
            <div>
              <label className="block text-slate-700 font-medium mb-1.5 text-sm">Country *</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <Globe size={16} />
                </span>
                <input
                  type="text"
                  name="country"
                  placeholder="Country"
                  value={formData.address.country}
                  onChange={handleAddressChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 pl-10 pr-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                  required
                />
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 3: GOVERNANCE SIGNATORY ================= */}
        {step === 3 && (
          <div className="space-y-5 animate-fade-in">
            <h3 className="text-base font-bold text-slate-700 flex items-center border-b border-slate-100 pb-2">
              <ShieldCheck className="mr-2 text-slate-400" size={18} /> Step 3: Legal Signatory & Attestation
            </h3>

            {/* Signatory Name */}
            <div>
              <label className="block text-slate-700 font-medium mb-1.5 text-sm">Signatory Full Name *</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <User size={16} />
                </span>
                <input
                  type="text"
                  name="name"
                  placeholder="Legal representative name"
                  value={formData.signatory.name}
                  onChange={handleSignatoryChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 pl-10 pr-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                  required
                />
              </div>
            </div>

            {/* Signatory Designation */}
            <div>
              <label className="block text-slate-700 font-medium mb-1.5 text-sm">Designation *</label>
              <select
                name="designation"
                value={formData.signatory.designation}
                onChange={handleSignatoryChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-slate-800 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm appearance-none cursor-pointer"
              >
                {designations.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {/* Signatory Contact Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 font-medium mb-1.5 text-sm">Signatory Email *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Mail size={16} />
                  </span>
                  <input
                    type="email"
                    name="email"
                    placeholder="Signatory email address"
                    value={formData.signatory.email}
                    onChange={handleSignatoryChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 pl-10 pr-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1.5 text-sm">Signatory Mobile *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Phone size={16} />
                  </span>
                  <input
                    type="tel"
                    name="mobile"
                    placeholder="Signatory mobile contact"
                    value={formData.signatory.mobile}
                    onChange={handleSignatoryChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 pl-10 pr-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Attestation Checkbox */}
            <div className="pt-4 border-t border-slate-100">
              <label className="flex items-start cursor-pointer group">
                <input
                  type="checkbox"
                  checked={formData.agreeToTerms}
                  onChange={(e) => {
                    setFormData(prev => ({ ...prev, agreeToTerms: e.target.checked }));
                    setError(null);
                  }}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-accent-500 focus:ring-accent-500 cursor-pointer"
                />
                <span className="ml-3 text-xs text-slate-500 leading-normal group-hover:text-slate-700 transition-colors">
                  I hereby attest that the details provided are accurate. I designate {formData.signatory.name || 'the signatory'} as the official legal representative, capture their consent, and agree to the validation audits timeline. *
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Wizard Actions Footer */}
        <div className="flex items-center justify-between pt-6 border-t border-slate-100">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={loading}
              className="px-6 py-3 border border-slate-200 hover:border-slate-300 text-slate-600 hover:bg-slate-50 rounded-2xl font-semibold text-xs transition-all duration-300 flex items-center space-x-1.5 disabled:opacity-50"
            >
              <ArrowLeft size={14} />
              <span>Back</span>
            </button>
          ) : (
            <div></div> // empty spacer
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-3 bg-primary-700 hover:bg-slate-800 text-white rounded-2xl font-semibold text-xs transition-all duration-300 flex items-center space-x-1.5 shadow-md shadow-slate-900/5 group"
            >
              <span>Continue</span>
              <ArrowRight size={14} className="transform group-hover:translate-x-0.5 transition-transform" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={loading || !formData.agreeToTerms}
              className="px-8 py-3.5 bg-primary-700 hover:bg-slate-800 text-white rounded-2xl font-semibold text-xs transition-all duration-300 flex items-center space-x-1.5 shadow-md shadow-slate-900/5 disabled:opacity-75 disabled:pointer-events-none"
            >
              {loading ? (
                <span>Submitting Application...</span>
              ) : (
                <>
                  <span>Submit Application</span>
                  <Check size={14} />
                </>
              )}
            </button>
          )}
        </div>

      </form>
    </div>
  );
};
