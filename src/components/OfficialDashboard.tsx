import React, { useState } from 'react';
import { Complaint, ComplaintStatus } from '../types';
import { 
  ShieldCheck, AlertCircle, FileSearch, CheckCircle2, ChevronRight, 
  MapPin, Clock, ArrowRight, Check, X, RefreshCw, Send, AlertTriangle, Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../lib/translations';

interface OfficialDashboardProps {
  complaints: Complaint[];
  onUpdateComplaintStatus: (complaintId: string, status: ComplaintStatus) => Promise<void>;
  onAssignOfficer: (complaintId: string, officerName: string) => Promise<void>;
  onCompleteWork: (complaintId: string, completionPhoto: string, completionReport: string) => Promise<void>;
  onOfficerVerifyResolve: (complaintId: string) => Promise<void>;
  onReassignDepartment: (complaintId: string, department: string) => Promise<void>;
  isLoading: boolean;
}

const DEPARTMENTS = [
  'Public Works Department (PWD)',
  'Municipal Sanitation & Waste Division',
  'Water Supply & Sewerage Board',
  'State Electricity Board',
  'Health & Public Welfare Department',
  'General Administration Department'
];

const SAMPLE_OFFICERS = [
  'Engineer Amit Sharma',
  'Officer Sarah Jenkins',
  'Inspector Rajesh Kumar',
  'Supervisor Priya Patel'
];

const SAMPLE_AFTER_PHOTOS = [
  { url: 'https://images.unsplash.com/photo-1542060748-10c28b629f6f?auto=format&fit=crop&w=600&q=80', label: 'Repaved Road Finish' },
  { url: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=600&q=80', label: 'Cleared Garbage Area' },
  { url: 'https://images.unsplash.com/photo-1581094288338-2314dddb7eed?auto=format&fit=crop&w=600&q=80', label: 'Repaired Water Pipeline' },
  { url: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=600&q=80', label: 'Functional Streetlights' }
];

export default function OfficialDashboard({
  complaints, 
  onUpdateComplaintStatus, 
  onAssignOfficer,
  onCompleteWork,
  onOfficerVerifyResolve,
  onReassignDepartment, 
  isLoading
}: OfficialDashboardProps) {
  const { language, t } = useLanguage();
  const [filterStatus, setFilterStatus] = useState<ComplaintStatus | 'all'>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [customDept, setCustomDept] = useState('');
  const [officerInput, setOfficerInput] = useState('');
  const [completionPhotoUrl, setCompletionPhotoUrl] = useState('');
  const [completionReportInput, setCompletionReportInput] = useState('');
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Filter complaints list
  const filteredComplaints = complaints.filter((c) => {
    const matchStatus = filterStatus === 'all' || c.status === filterStatus;
    const matchCategory = filterCategory === 'all' || c.aiAnalysis?.category === filterCategory;
    return matchStatus && matchCategory;
  });

  const handleApproveAssignment = async (complaint: Complaint) => {
    if (!complaint.aiAnalysis) return;
    setIsActionLoading(true);
    await onReassignDepartment(complaint.id, complaint.aiAnalysis.departmentRecommendation);
    await onUpdateComplaintStatus(complaint.id, 'assigned');
    
    const updated = { 
      ...complaint, 
      status: 'assigned' as ComplaintStatus,
      department: complaint.aiAnalysis.departmentRecommendation,
      aiAnalysis: { ...complaint.aiAnalysis, departmentRecommendation: complaint.aiAnalysis.departmentRecommendation }
    };
    setSelectedComplaint(updated);
    setIsActionLoading(false);
  };

  const handleManualReassign = async (complaintId: string) => {
    if (!customDept) return;
    setIsActionLoading(true);
    await onReassignDepartment(complaintId, customDept);
    await onUpdateComplaintStatus(complaintId, 'assigned');
    
    if (selectedComplaint && selectedComplaint.id === complaintId) {
      setSelectedComplaint({ 
        ...selectedComplaint, 
        status: 'assigned' as ComplaintStatus,
        department: customDept,
        aiAnalysis: selectedComplaint.aiAnalysis ? { ...selectedComplaint.aiAnalysis, departmentRecommendation: customDept } : undefined
      });
    }
    setCustomDept('');
    setIsActionLoading(false);
  };

  const handleAssignOfficerAction = async (complaintId: string) => {
    const selectedOfficer = officerInput || SAMPLE_OFFICERS[0];
    setIsActionLoading(true);
    await onAssignOfficer(complaintId, selectedOfficer);
    if (selectedComplaint && selectedComplaint.id === complaintId) {
      setSelectedComplaint({
        ...selectedComplaint,
        status: 'assigned',
        assigned_officer: selectedOfficer
      });
    }
    setOfficerInput('');
    setIsActionLoading(false);
  };

  const handleStartWorkAction = async (complaintId: string) => {
    setIsActionLoading(true);
    await onUpdateComplaintStatus(complaintId, 'in_progress');
    if (selectedComplaint && selectedComplaint.id === complaintId) {
      setSelectedComplaint({
        ...selectedComplaint,
        status: 'in_progress'
      });
    }
    setIsActionLoading(false);
  };

  const handleCompleteWorkAction = async (complaintId: string) => {
    const photo = completionPhotoUrl || SAMPLE_AFTER_PHOTOS[0].url;
    const report = completionReportInput || 'The reported issue has been successfully resolved on-site. Necessary infrastructure repairs have been completed and verified.';
    
    setIsActionLoading(true);
    await onCompleteWork(complaintId, photo, report);
    if (selectedComplaint && selectedComplaint.id === complaintId) {
      setSelectedComplaint({
        ...selectedComplaint,
        status: 'resolved_pending_approval',
        completion_photo: photo,
        completion_report: report,
        representative_status: 'pending'
      });
    }
    setCompletionPhotoUrl('');
    setCompletionReportInput('');
    setIsActionLoading(false);
  };

  const handleVerifyResolveAction = async (complaintId: string) => {
    setIsActionLoading(true);
    await onOfficerVerifyResolve(complaintId);
    if (selectedComplaint && selectedComplaint.id === complaintId) {
      setSelectedComplaint({
        ...selectedComplaint,
        status: 'resolved'
      });
    }
    setIsActionLoading(false);
  };

  const categories = Array.from(new Set(complaints.map(c => c.aiAnalysis?.category).filter(Boolean)));

  const localizedStatus = {
    pending: t('pending'),
    assigned: t('assigned'),
    in_progress: t('in_progress'),
    resolved_pending_approval: language === 'en' ? 'Pending MP Approval' : 'प्रतिनिधि अनुमोदन लंबित',
    resolved: t('resolved'),
    closed: language === 'en' ? 'Closed' : 'बंद'
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 sm:px-8 space-y-8">
      {/* SLA & Performance Diagnostics */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">⚡ Administrative Performance SLAs</h3>
          <p className="text-xxs text-slate-500 mt-0.5">Real-time telemetry of triage routing accuracy and average dispatch latency.</p>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-center">
            <span className="text-[10px] font-bold block text-slate-400">{t('routingAccuracy')}</span>
            <span className="text-lg font-black text-orange-500">98%</span>
          </div>
          <div className="h-6 w-px bg-slate-800"></div>
          <div className="text-center">
            <span className="text-[10px] font-bold block text-slate-400">{t('avgResponse')}</span>
            <span className="text-lg font-black text-emerald-500">4 Hrs</span>
          </div>
          <div className="h-6 w-px bg-slate-800"></div>
          <div className="text-center">
            <span className="text-[10px] font-bold block text-slate-400">{t('geotagged')} Integrity</span>
            <span className="text-lg font-black text-blue-400">100%</span>
          </div>
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('pendingReviewMetrics')}</p>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-amber-600 font-display">{complaints.filter(c => c.status === 'pending').length}</span>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{t('unassigned')}</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('assignedQueues')}</p>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-blue-600 font-display">{complaints.filter(c => c.status === 'assigned').length}</span>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{t('activeWorks')}</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('inProgressMetrics')}</p>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-indigo-600 font-display">{complaints.filter(c => c.status === 'in_progress').length}</span>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{t('onSiteTeams')}</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{language === 'en' ? 'Awaiting Approval' : 'अनुमोदन लंबित'}</p>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-violet-600 font-display">{complaints.filter(c => c.status === 'resolved_pending_approval').length}</span>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{language === 'en' ? 'With MP Office' : 'सांसद कार्यालय'}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left/Center Triage List View */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          {/* Filters Area */}
          <div className="p-5 border-b border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 font-display">
              <ShieldCheck size={16} className="text-[#138808]" /> {t('adminActionQueue')}
            </h2>

            <div className="flex items-center gap-2">
              {/* Status Select */}
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/5 focus:border-[#138808] transition-all animate-none"
              >
                <option value="all">{t('allStatuses')}</option>
                <option value="pending">{t('pending')}</option>
                <option value="assigned">{t('assigned')}</option>
                <option value="in_progress">{t('in_progress')}</option>
                <option value="resolved_pending_approval">{language === 'en' ? 'Pending MP Approval' : 'अनुमोदन लंबित'}</option>
                <option value="resolved">{t('resolved')}</option>
                <option value="closed">{language === 'en' ? 'Closed' : 'बंद'}</option>
              </select>

              {/* Category Select */}
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/5 focus:border-[#138808] transition-all animate-none"
              >
                <option value="all">{t('allCategories')}</option>
                {categories.map((cat: any) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Grievance list body */}
          <div className="divide-y divide-slate-100 overflow-y-auto max-h-[600px] flex-1">
            {filteredComplaints.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                <FileSearch size={32} className="mx-auto mb-2 text-slate-300" />
                <p className="text-xs font-bold">{t('noComplaintsFound')}</p>
                <p className="text-xxs text-slate-500 mt-1">{language === 'en' ? 'Try switching categories or statuses in the filters dropdown.' : 'फ़िल्टर ड्रॉपडाउन में श्रेणियां या स्थितियां बदलने का प्रयास करें।'}</p>
              </div>
            ) : (
              filteredComplaints.map((complaint) => {
                const isSelected = selectedComplaint?.id === complaint.id;
                const urgencyColor = complaint.aiAnalysis?.urgency && complaint.aiAnalysis.urgency >= 7
                  ? 'bg-red-50 text-red-600 border-red-200'
                  : 'bg-amber-50 text-amber-600 border-amber-100';

                return (
                  <button
                    key={complaint.id}
                    onClick={() => {
                      setSelectedComplaint(complaint);
                      setCustomDept('');
                      setOfficerInput('');
                      setCompletionPhotoUrl('');
                      setCompletionReportInput('');
                    }}
                    className={`w-full text-left p-5 hover:bg-slate-50/50 transition-all flex items-center justify-between gap-4 border-l-4 cursor-pointer ${
                      isSelected ? 'bg-[#138808]/5 border-[#138808]' : 'border-transparent'
                    }`}
                  >
                    <div className="space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 line-clamp-1 font-display">{complaint.title}</span>
                        <span className={`px-2 py-0.5 border text-[10px] font-bold uppercase rounded-full ${
                          complaint.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                          complaint.status === 'assigned' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                          complaint.status === 'in_progress' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                          complaint.status === 'resolved_pending_approval' ? 'bg-violet-50 text-violet-700 border-violet-200 animate-pulse' :
                          complaint.status === 'resolved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                          'bg-slate-50 text-slate-700 border-slate-200'
                        }`}>
                          {localizedStatus[complaint.status]}
                        </span>
                        {complaint.aiAnalysis?.urgency && (
                          <span className={`px-2 py-0.5 border rounded-full text-[10px] font-bold ${urgencyColor}`}>
                            {t('urgency')}: {complaint.aiAnalysis.urgency}/10
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1.5">
                        <span>{language === 'en' ? `By ${complaint.citizenName}` : `द्वारा ${complaint.citizenName}`}</span>
                        <span>•</span>
                        <span>Dept: {complaint.department || complaint.aiAnalysis?.departmentRecommendation.split(' ')[0] || 'Unassigned'}</span>
                        <span>•</span>
                        <span>{new Date(complaint.createdAt).toLocaleDateString()}</span>
                        {complaint.isAudio && (
                          <>
                            <span>•</span>
                            <span className="text-emerald-600 flex items-center gap-0.5 font-extrabold bg-emerald-50 px-1 py-0.5 rounded border border-emerald-100">🎙️ {language === 'en' ? 'Voice' : 'आवाज'}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <ChevronRight size={14} className="text-slate-400 flex-shrink-0" />
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Action Control Panel */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between min-h-[500px] h-fit">
          <AnimatePresence mode="wait">
            {selectedComplaint ? (
              <motion.div
                key={selectedComplaint.id}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="space-y-5 h-full flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4 mb-4">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('inspectGrievance')}</span>
                      <h3 className="text-xs font-bold text-slate-900 leading-snug line-clamp-1 font-display">{selectedComplaint.title}</h3>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">ID: {selectedComplaint.id.substring(0, 6)}</span>
                  </div>

                  <div className="space-y-4 text-xs text-slate-700">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mb-1">
                        <span>{language === 'en' ? 'Submitted Description & Evidence' : 'प्रस्तुत विवरण और साक्ष्य'}</span>
                        {selectedComplaint.isAudio && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[9px] font-bold rounded-md uppercase tracking-wider">
                            🎙️ {language === 'en' ? 'Voice Filed' : 'आवाज द्वारा दर्ज'}
                          </span>
                        )}
                      </span>
                      <p className="leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-150 text-slate-600 text-xs">{selectedComplaint.description}</p>
                      
                      {selectedComplaint.isAudio && selectedComplaint.originalTranscription && (
                        <div className="mt-2 p-3 bg-slate-50/50 border border-slate-200 rounded-xl text-[10px] text-slate-500 italic">
                          <strong>{language === 'en' ? 'Original Audio Transcription' : 'मूल ऑडियो ट्रांसक्रिप्शन'}:</strong> "{selectedComplaint.originalTranscription}"
                          {selectedComplaint.detectedLanguage && (
                            <span className="block mt-0.5 text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                              {language === 'en' ? 'Detected Language' : 'खोजी गई भाषा'}: {selectedComplaint.detectedLanguage}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {selectedComplaint.imageUrl && (
                      <div>
                        <img 
                          src={selectedComplaint.imageUrl} 
                          alt="Before Work Evidence" 
                          className="max-h-32 w-full object-contain rounded-xl border border-slate-200"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}

                    {/* Department and Officer Assignment Status */}
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 space-y-2">
                      <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        <span>Assigned Department:</span>
                        <span className="text-slate-800">{selectedComplaint.department || 'Unassigned'}</span>
                      </div>
                      <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        <span>Assigned Field Officer:</span>
                        <span className="text-slate-800">{selectedComplaint.assigned_officer || 'None'}</span>
                      </div>
                    </div>

                    {/* Workflow controls */}
                    <div className="space-y-4 pt-4 border-t border-slate-100">
                      <h4 className="text-[10px] font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 font-display">
                        <Layers size={12} className="text-[#138808]" /> {language === 'en' ? 'Workflow Action Panel' : 'कार्यप्रवाह नियंत्रण'}
                      </h4>

                      {/* STEP 1: Pending -> Route & Assign department */}
                      {selectedComplaint.status === 'pending' && (
                        <div className="space-y-3">
                          <button
                            type="button"
                            onClick={() => handleApproveAssignment(selectedComplaint)}
                            disabled={isActionLoading}
                            className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-[#138808] text-white font-bold text-xs rounded-xl hover:bg-[#138808]/90 transition-all shadow-sm cursor-pointer"
                          >
                            <Check size={14} /> Approve AI Recommended Department
                          </button>

                          <div className="relative flex py-1.5 items-center">
                            <div className="flex-grow border-t border-slate-200"></div>
                            <span className="flex-shrink mx-2 text-[9px] text-slate-400 uppercase font-bold tracking-wider">Or Manual Route</span>
                            <div className="flex-grow border-t border-slate-200"></div>
                          </div>

                          <div className="space-y-2">
                            <select
                              value={customDept}
                              onChange={(e) => setCustomDept(e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/5 focus:border-[#138808]"
                            >
                              <option value="">{language === 'en' ? 'Choose custom department...' : 'विभाग चुनें...'}</option>
                              {DEPARTMENTS.map((dept) => (
                                <option key={dept} value={dept}>{dept}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => handleManualReassign(selectedComplaint.id)}
                              disabled={!customDept || isActionLoading}
                              className="w-full py-2 bg-slate-900 text-white font-bold text-xs rounded-xl hover:bg-black transition-all disabled:opacity-50 cursor-pointer"
                            >
                              Route & Dispatch
                            </button>
                          </div>
                        </div>
                      )}

                      {/* STEP 2: Assigned -> Needs Officer assigned */}
                      {selectedComplaint.status === 'assigned' && !selectedComplaint.assigned_officer && (
                        <div className="space-y-3">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Assign Field Officer to Begin Work</label>
                          <select
                            value={officerInput}
                            onChange={(e) => setOfficerInput(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/5 focus:border-[#138808]"
                          >
                            <option value="">Choose a field supervisor...</option>
                            {SAMPLE_OFFICERS.map(off => (
                              <option key={off} value={off}>{off}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleAssignOfficerAction(selectedComplaint.id)}
                            disabled={isActionLoading}
                            className="w-full py-2 bg-[#138808] text-white font-bold text-xs rounded-xl hover:bg-[#138808]/90 transition-all cursor-pointer"
                          >
                            Assign Supervisor
                          </button>
                        </div>
                      )}

                      {/* STEP 3: Officer Assigned -> Start On-Site Work */}
                      {selectedComplaint.status === 'assigned' && selectedComplaint.assigned_officer && (
                        <div className="space-y-3 bg-blue-50/50 p-4 border border-blue-200 rounded-2xl">
                          <p className="text-xxs font-semibold text-blue-800 leading-relaxed">
                            Supervisor <b>{selectedComplaint.assigned_officer}</b> has been assigned. Move the grievance to active work in progress.
                          </p>
                          <button
                            type="button"
                            onClick={() => handleStartWorkAction(selectedComplaint.id)}
                            disabled={isActionLoading}
                            className="w-full py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 transition-all cursor-pointer"
                          >
                            🏗️ Move to In Progress
                          </button>
                        </div>
                      )}

                      {/* STEP 4: In Progress -> Complete work with report & after photo */}
                      {selectedComplaint.status === 'in_progress' && (
                        <div className="space-y-4 bg-amber-50/40 p-4 border border-amber-200 rounded-2xl">
                          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">Submit Completion Report & On-site Photos</span>
                          
                          <div className="space-y-1.5">
                            <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">After-Work Photo Evidence</label>
                            <select
                              value={completionPhotoUrl}
                              onChange={(e) => setCompletionPhotoUrl(e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xxs font-bold text-slate-700"
                            >
                              <option value="">Select on-site verification photo...</option>
                              {SAMPLE_AFTER_PHOTOS.map(p => (
                                <option key={p.url} value={p.url}>{p.label}</option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Engineering Work Report</label>
                            <textarea
                              value={completionReportInput}
                              onChange={(e) => setCompletionReportInput(e.target.value)}
                              placeholder="Describe materials used, repairs performed, and testing status..."
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xxs text-slate-700 h-20 resize-none"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => handleCompleteWorkAction(selectedComplaint.id)}
                            disabled={isActionLoading}
                            className="w-full py-2.5 bg-emerald-600 text-white font-bold text-xs rounded-xl hover:bg-emerald-700 transition-all cursor-pointer"
                          >
                            🚀 File Report & Ask Representative Approval
                          </button>
                        </div>
                      )}

                      {/* STEP 5: Resolved Pending Approval -> Shows status to Official */}
                      {selectedComplaint.status === 'resolved_pending_approval' && (
                        <div className="p-4 bg-violet-50 border border-violet-200 rounded-2xl space-y-3">
                          <div className="flex items-center gap-1.5 text-violet-800 font-bold text-xxs uppercase tracking-wider">
                            <span className="h-2 w-2 rounded-full bg-violet-600 animate-pulse"></span>
                            Awaiting Representative Verification
                          </div>
                          <p className="text-xxs leading-relaxed text-violet-700">
                            On-site work filed by supervisor. Currently submitted to <b>MP Vikram Singh</b> for strategic review, audit, and signature.
                          </p>
                          {selectedComplaint.representative_status === 'approved' && (
                            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-2 mt-2">
                              <span className="text-xxs font-black text-emerald-800 uppercase tracking-wider block">✔ Approval Received!</span>
                              <p className="text-xxs italic text-slate-600">"{selectedComplaint.representative_remarks}"</p>
                              <button
                                type="button"
                                onClick={() => handleVerifyResolveAction(selectedComplaint.id)}
                                disabled={isActionLoading}
                                className="w-full py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl hover:bg-emerald-700 transition-all cursor-pointer"
                              >
                                Mark Complaint Verified & Resolved
                              </button>
                            </div>
                          )}
                          {selectedComplaint.representative_status === 'rejected' && (
                            <div className="bg-red-50 border border-red-200 rounded-xl p-3 space-y-1.5 mt-2">
                              <span className="text-xxs font-black text-red-800 uppercase tracking-wider block">✘ Representative Rejected Work</span>
                              <p className="text-xxs text-slate-600">Reason: "{selectedComplaint.representative_remarks}"</p>
                              <button
                                type="button"
                                onClick={() => handleStartWorkAction(selectedComplaint.id)}
                                disabled={isActionLoading}
                                className="w-full py-2 bg-slate-900 text-white font-bold text-xs rounded-xl hover:bg-black transition-all cursor-pointer"
                              >
                                Re-assign to In Progress for Redo
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* STEP 6: Resolved -> Done, Awaiting feedback */}
                      {selectedComplaint.status === 'resolved' && (
                        <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-2xl text-center">
                          <CheckCircle2 size={32} className="text-emerald-600 mx-auto mb-1.5" />
                          <span className="text-xxs font-extrabold text-emerald-800 uppercase tracking-wider">Grievance Verified Resolved</span>
                          <p className="text-xxs text-slate-500 mt-1">
                            The representative has verified, and the citizen has been notified. Awaiting citizen final feedback and rating.
                          </p>
                        </div>
                      )}

                      {/* STEP 7: Closed -> Work closed */}
                      {selectedComplaint.status === 'closed' && (
                        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-center">
                          <ShieldCheck size={32} className="text-slate-400 mx-auto mb-1.5" />
                          <span className="text-xxs font-extrabold text-slate-600 uppercase tracking-wider">Grievance Case Closed</span>
                          <p className="text-xxs text-slate-500 mt-1 font-medium">
                            Rating received: <b>{selectedComplaint.citizen_rating}/5 Stars</b>.
                          </p>
                          {selectedComplaint.citizen_feedback && (
                            <p className="text-xxs italic text-slate-500 mt-1.5 bg-white border border-slate-150 p-2.5 rounded-xl">
                              "{selectedComplaint.citizen_feedback}"
                            </p>
                          )}
                        </div>
                      )}

                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty-state"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-12"
              >
                <ShieldCheck size={48} className="text-slate-200 mb-3 animate-pulse" />
                <h3 className="text-sm font-bold text-slate-800 font-display">{language === 'en' ? 'No grievance selected' : 'कोई शिकायत नहीं चुनी गई'}</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-[200px] leading-relaxed font-sans">{t('selectFromLeft')}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
