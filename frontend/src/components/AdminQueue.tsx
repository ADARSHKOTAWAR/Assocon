import React, { useState, useEffect } from 'react';
import { Search, AlertCircle, CheckCircle, Clock, XCircle, ArrowLeft, ArrowRight, Shield, ChevronRight, FileText, Building2, MapPin, Check } from 'lucide-react';
import { platformAPI } from '../services/api.js';

interface AdminQueueProps {
  token: string;
}

export const AdminQueue: React.FC<AdminQueueProps> = ({ token }) => {
  const [applications, setApplications] = useState<any[]>([]);
  const [selectedApp, setSelectedApp] = useState<any | null>(null);
  
  // Query filters state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(''); // Empty = All (excl Draft)
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [loading, setLoading] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);

  // Review Input State
  const [notes, setNotes] = useState('');

  // Fetch applications
  const fetchApplications = async () => {
    setLoading(true);
    setError(null);
    try {
      const params: any = { page, limit: 6 };
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();

      const response = await platformAPI.getApplications(token, params);
      if (response.status === 'success') {
        setApplications(response.data.applications);
        setTotalPages(response.data.pagination.pages);
        setTotalItems(response.data.pagination.total);
      } else {
        setError('Failed to fetch applications.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  // Trigger fetch when parameters change
  useEffect(() => {
    fetchApplications();
    setSelectedApp(null);
  }, [page, statusFilter]);

  // Handle Search submit
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchApplications();
    setSelectedApp(null);
  };

  // Select an application for detail view
  const handleSelectApp = async (id: string) => {
    setError(null);
    setReviewSuccess(null);
    setNotes('');
    try {
      const response = await platformAPI.getApplicationById(id, token);
      if (response.status === 'success') {
        setSelectedApp(response.data);
      } else {
        setError('Failed to load application details.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to load details.');
    }
  };

  // Submit Audit Decision
  const handleStatusChange = async (targetStatus: string) => {
    if (!selectedApp) return;

    setReviewLoading(true);
    setError(null);
    setReviewSuccess(null);

    try {
      const response = await platformAPI.updateStatus(selectedApp._id, { status: targetStatus, notes }, token);
      if (response.status === 'success') {
        setReviewSuccess(`Application ${targetStatus.toLowerCase()} successfully!`);
        setNotes('');
        // Reload details and parent list
        await handleSelectApp(selectedApp._id);
        fetchApplications();
      } else {
        setError('Status transition failed.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to execute transition.');
    } finally {
      setReviewLoading(false);
    }
  };

  // Get status color styling badges
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Submitted':
        return <span className="px-2.5 py-1 text-[10px] font-bold bg-blue-100 text-blue-700 rounded-full flex items-center w-max"><Clock size={10} className="mr-1" /> Submitted</span>;
      case 'Under Review':
        return <span className="px-2.5 py-1 text-[10px] font-bold bg-amber-100 text-amber-700 rounded-full flex items-center w-max"><Clock size={10} className="mr-1" /> Under Review</span>;
      case 'Verification Pending':
        return <span className="px-2.5 py-1 text-[10px] font-bold bg-purple-100 text-purple-700 rounded-full flex items-center w-max"><Clock size={10} className="mr-1" /> Verify Pending</span>;
      case 'Approved':
        return <span className="px-2.5 py-1 text-[10px] font-bold bg-green-100 text-green-700 rounded-full flex items-center w-max"><CheckCircle size={10} className="mr-1" /> Approved</span>;
      case 'Rejected':
        return <span className="px-2.5 py-1 text-[10px] font-bold bg-red-100 text-red-700 rounded-full flex items-center w-max"><XCircle size={10} className="mr-1" /> Rejected</span>;
      default:
        return <span className="px-2.5 py-1 text-[10px] font-bold bg-slate-100 text-slate-700 rounded-full flex items-center w-max">{status}</span>;
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
      
      {/* ================= LEFT SIDE: APPLICATION QUEUE LIST ================= */}
      <div className="md:col-span-5 bg-white/70 backdrop-blur-md border border-slate-100 rounded-3xl shadow-xl overflow-hidden p-6 space-y-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-800 flex items-center space-x-2">
            <Shield className="text-accent-500" size={22} />
            <span>Platform Admin Portal</span>
          </h2>
          <p className="text-slate-500 text-xs mt-1">Audit verification queue ({totalItems} items)</p>
        </div>

        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-grow">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <Search size={16} />
            </span>
            <input
              type="text"
              placeholder="Search by ID or Name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-3 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white text-xs transition-all duration-300"
            />
          </div>
          <button 
            type="submit"
            className="px-4 py-2 bg-primary-700 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-all duration-300 shadow-md shadow-slate-900/5"
          >
            Find
          </button>
        </form>

        {/* Status Filter Tab Pills */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3">
          {[
            { value: '', label: 'All' },
            { value: 'Submitted', label: 'Submitted' },
            { value: 'Under Review', label: 'Review' },
            { value: 'Approved', label: 'Approved' },
            { value: 'Rejected', label: 'Rejected' }
          ].map(tab => (
            <button
              key={tab.value}
              onClick={() => { setStatusFilter(tab.value); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all duration-300 ${
                statusFilter === tab.value 
                  ? 'bg-accent-500 text-white shadow-sm' 
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* List of applications */}
        <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
          {loading ? (
            <div className="text-center py-10 text-xs text-slate-400 animate-pulse">Loading audit queue...</div>
          ) : applications.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-400">No applications matching current filters.</div>
          ) : (
            applications.map(app => (
              <div
                key={app._id}
                onClick={() => handleSelectApp(app._id)}
                className={`p-3.5 border rounded-2xl cursor-pointer transition-all duration-300 flex items-center justify-between group ${
                  selectedApp?._id === app._id 
                    ? 'border-accent-500 bg-accent-500/5 shadow-sm' 
                    : 'border-slate-150 hover:border-slate-350 hover:bg-slate-50/50 bg-white/50'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono font-bold text-slate-800">{app.applicationId}</span>
                    {getStatusBadge(app.status)}
                  </div>
                  <p className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{app.associationId?.name || 'Unknown Association'}</p>
                  <p className="text-[10px] text-slate-400">Submitted {new Date(app.createdAt).toLocaleDateString()}</p>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:text-slate-500 transition-colors" />
              </div>
            ))
          )}
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors flex items-center space-x-1 disabled:opacity-50 disabled:pointer-events-none"
            >
              <ArrowLeft size={12} /> <span>Prev</span>
            </button>
            <span className="font-semibold text-slate-650">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors flex items-center space-x-1 disabled:opacity-50 disabled:pointer-events-none"
            >
              <span>Next</span> <ArrowRight size={12} />
            </button>
          </div>
        )}
      </div>

      {/* ================= RIGHT SIDE: APPLICATION DETAILS & AUDIT PANES ================= */}
      <div className="md:col-span-7 space-y-6">
        
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-xl text-xs flex items-start space-x-2">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {reviewSuccess && (
          <div className="bg-green-50 border-l-4 border-green-500 text-green-700 p-4 rounded-xl text-xs flex items-start space-x-2">
            <CheckCircle size={16} className="mt-0.5 shrink-0" />
            <span>{reviewSuccess}</span>
          </div>
        )}

        {selectedApp ? (
          <div className="bg-white/70 backdrop-blur-md border border-slate-100 rounded-3xl shadow-xl overflow-hidden p-6 sm:p-8 space-y-6 animate-fade-in">
            
            {/* Detail Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-500">{selectedApp.applicationId}</span>
                <h3 className="text-lg font-bold text-slate-800 mt-1">{selectedApp.associationId?.name}</h3>
                <p className="text-slate-400 text-[10px] mt-0.5">Submitted by: {selectedApp.creatorId?.firstName} {selectedApp.creatorId?.lastName} ({selectedApp.creatorId?.email})</p>
              </div>
              <div>
                {getStatusBadge(selectedApp.status)}
              </div>
            </div>

            {/* Main Details sections */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-650">
              
              {/* Association Metadata Panel */}
              <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 space-y-3">
                <h4 className="font-bold text-slate-800 flex items-center pb-1.5 border-b border-slate-150"><Building2 size={14} className="mr-1.5 text-slate-400" /> Association Profile</h4>
                <p><span className="text-slate-400 font-semibold">URL Slug:</span> <span className="font-mono text-[10px]">{selectedApp.associationId?.slug}</span></p>
                <p><span className="text-slate-400 font-semibold">Legal Structure:</span> {selectedApp.associationId?.legalStructure}</p>
                <p><span className="text-slate-400 font-semibold">Establishment:</span> {selectedApp.associationId?.establishmentYear}</p>
                <p><span className="text-slate-400 font-semibold">Sector Category:</span> {selectedApp.associationId?.category}</p>
                <p><span className="text-slate-400 font-semibold">Scope:</span> {selectedApp.associationId?.territoryScope}</p>
                <p><span className="text-slate-400 font-semibold">Official Contact:</span> {selectedApp.associationId?.officialEmail} | {selectedApp.associationId?.officialMobile}</p>
              </div>

              {/* Signatory details Panel */}
              <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 space-y-3">
                <h4 className="font-bold text-slate-800 flex items-center pb-1.5 border-b border-slate-150"><FileText size={14} className="mr-1.5 text-slate-400" /> Authorized Signatory</h4>
                <p><span className="text-slate-400 font-semibold">Full Name:</span> {selectedApp.signatory?.name}</p>
                <p><span className="text-slate-400 font-semibold">Designation:</span> {selectedApp.signatory?.designation}</p>
                <p><span className="text-slate-400 font-semibold">Email Contact:</span> {selectedApp.signatory?.email}</p>
                <p><span className="text-slate-400 font-semibold">Mobile Contact:</span> {selectedApp.signatory?.mobile}</p>
                <p><span className="text-slate-400 font-semibold">Consent Captured:</span> {new Date(selectedApp.signatory?.consentCapturedAt).toLocaleString()}</p>
              </div>

            </div>

            {/* Address Details Panel */}
            {selectedApp.associationId?.address && (
              <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 text-xs text-slate-650 space-y-1.5">
                <h4 className="font-bold text-slate-800 flex items-center pb-1.5 border-b border-slate-150"><MapPin size={14} className="mr-1.5 text-slate-400" /> Physical Address</h4>
                <p>{selectedApp.associationId.address.line1}{selectedApp.associationId.address.line2 ? `, ${selectedApp.associationId.address.line2}` : ''}</p>
                <p>{selectedApp.associationId.address.city}, {selectedApp.associationId.address.state} - {selectedApp.associationId.address.pincode}</p>
                <p>{selectedApp.associationId.address.country}</p>
              </div>
            )}

            {/* Timeline Audit Logs */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700">Audit Action Trail:</h4>
              <div className="border border-slate-200 rounded-2xl p-3.5 space-y-3 bg-slate-50/30 max-h-[140px] overflow-y-auto">
                {selectedApp.verificationTimeline?.map((evt: any, i: number) => (
                  <div key={i} className="flex items-start text-xs border-l-2 border-slate-200 pl-3.5 pb-2 relative last:pb-0">
                    <div className="absolute left-[-5px] top-1.5 h-2.5 w-2.5 rounded-full bg-slate-300"></div>
                    <div className="space-y-0.5">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-800">{evt.stage} ({evt.status})</span>
                        <span className="text-[9px] text-slate-400 font-mono">{new Date(evt.updatedAt).toLocaleString()}</span>
                      </div>
                      <p className="text-slate-500 text-[10px]">Notes: {evt.notes || 'None'}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Compliance Action Panel */}
            {selectedApp.status !== 'Approved' && selectedApp.status !== 'Rejected' ? (
              <div className="pt-4 border-t border-slate-100 space-y-4">
                <h4 className="text-xs font-bold text-slate-700">Compliance Officer Audit Action</h4>
                
                {/* Notes Input */}
                <div>
                  <label className="block text-slate-600 font-medium mb-1 text-[10px]">Review Audit Notes</label>
                  <textarea
                    placeholder="Enter compliance check comments, checklist status, or reason for rejection..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white resize-none h-16 transition-all duration-300"
                  />
                </div>

                {/* Audit Buttons */}
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => handleStatusChange('Under Review')}
                    disabled={reviewLoading || selectedApp.status === 'Under Review'}
                    className="px-4 py-2.5 border border-amber-300 hover:border-amber-400 text-amber-700 bg-amber-50 rounded-xl text-xs font-semibold transition-all duration-300 flex-1 disabled:opacity-50"
                  >
                    Mark Under Review
                  </button>

                  <button
                    onClick={() => handleStatusChange('Rejected')}
                    disabled={reviewLoading}
                    className="px-4 py-2.5 border border-red-200 hover:border-red-300 text-red-700 bg-red-50 rounded-xl text-xs font-semibold transition-all duration-300 flex-1 disabled:opacity-50"
                  >
                    Reject Application
                  </button>

                  <button
                    onClick={() => handleStatusChange('Approved')}
                    disabled={reviewLoading}
                    className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-semibold transition-all duration-300 flex-1 shadow-md shadow-green-600/10 flex items-center justify-center space-x-1.5 disabled:opacity-50"
                  >
                    <Check size={14} />
                    <span>Approve Association</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="pt-4 border-t border-slate-100 text-center py-4 bg-slate-50/50 rounded-2xl">
                <span className="text-xs text-slate-400 font-semibold">This application has already reached a terminal stage ({selectedApp.status}).</span>
              </div>
            )}

          </div>
        ) : (
          <div className="bg-white/70 backdrop-blur-md border border-slate-100 rounded-3xl shadow-xl p-16 text-center space-y-4">
            <div className="h-16 w-16 bg-slate-100 text-slate-350 rounded-2xl flex items-center justify-center mx-auto">
              <FileText size={32} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-700">Audit Detailed Viewer</h3>
              <p className="text-slate-400 text-xs mt-1">Select an application from the queue grid to begin the document review and attestation checks.</p>
            </div>
          </div>
        )}

      </div>

    </div>
  );
};
