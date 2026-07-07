import React, { useState } from 'react';
import { Complaint, AIReport, ConstituencyStats } from '../types';
import { 
  Briefcase, TrendingUp, AlertTriangle, FileText, LayoutGrid, MapPin, 
  RefreshCw, CheckCircle2, Award, Users, ChevronRight, BarChart2, Calendar, Check, X, ClipboardList
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../lib/translations';

interface RepresentativeDashboardProps {
  complaints: Complaint[];
  reports: AIReport[];
  onGenerateReport: (representativeName: string, constituencyName: string) => Promise<void>;
  onRepresentativeApprove: (complaintId: string, remarks: string, isApproved: boolean) => Promise<void>;
  isLoading: boolean;
}

const COLORS = ['#f97316', '#3b82f6', '#6366f1', '#eab308', '#ec4899', '#a855f7'];

export default function RepresentativeDashboard({
  complaints, reports, onGenerateReport, onRepresentativeApprove, isLoading
}: RepresentativeDashboardProps) {
  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'analytics' | 'approvals' | 'reports'>('analytics');
  const [selectedWard, setSelectedWard] = useState<number | null>(null);
  const [selectedReport, setSelectedReport] = useState<AIReport | null>(null);
  const [selectedApprovalComplaint, setSelectedApprovalComplaint] = useState<Complaint | null>(null);
  const [approvalRemarks, setApprovalRemarks] = useState('');
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);

  // Hardcoded Ward divisions for the interactive constituency SVG Map with translated names
  const WARDS_DATA = [
    { id: 1, name: language === 'en' ? 'Ward 1 - Karol Bagh' : 'वार्ड 1 - करोल बाग', x: 20, y: 20, w: 45, h: 45, complaintsCount: 3, color: 'bg-emerald-100 border-emerald-300 text-emerald-800' },
    { id: 2, name: language === 'en' ? 'Ward 2 - Connaught Place' : 'वार्ड 2 - कनॉट प्लेस', x: 70, y: 20, w: 55, h: 45, complaintsCount: 5, color: 'bg-emerald-200 border-emerald-400 text-emerald-800' },
    { id: 3, name: language === 'en' ? 'Ward 3 - Dwarka Hub' : 'वार्ड 3 - द्वारका हब', x: 130, y: 20, w: 50, h: 95, complaintsCount: 14, color: 'bg-orange-200 border-orange-400 text-orange-900 font-extrabold ring-2 ring-orange-400 animate-pulse' },
    { id: 4, name: language === 'en' ? 'Ward 4 - Rajouri Garden' : 'वार्ड 4 - राजौरी गार्डन', x: 20, y: 70, w: 45, h: 45, complaintsCount: 8, color: 'bg-blue-100 border-blue-300 text-blue-800' },
    { id: 5, name: language === 'en' ? 'Ward 5 - Chandni Chowk' : 'वार्ड 5 - चांदनी चौक', x: 70, y: 70, w: 55, h: 45, complaintsCount: 11, color: 'bg-orange-100 border-orange-300 text-orange-800' },
    { id: 6, name: language === 'en' ? 'Ward 6 - Saket Green' : 'वार्ड 6 - साकेत ग्रीन', x: 20, y: 120, w: 105, h: 45, complaintsCount: 2, color: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
    { id: 7, name: language === 'en' ? 'Ward 7 - Mayur Vihar' : 'वार्ड 7 - मयूर विहार', x: 130, y: 120, w: 50, h: 45, complaintsCount: 7, color: 'bg-blue-100 border-blue-300 text-blue-800' }
  ];

  // Calculate stats on-the-fly for Recharts and analytical insights!
  const totalCount = complaints.length;
  const resolvedCount = complaints.filter(c => c.status === 'resolved' || c.status === 'closed').length;
  const resolutionRate = totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 100;
  
  const activeUrgencyAvg = complaints.length > 0 
    ? parseFloat((complaints.reduce((acc, c) => acc + (c.aiAnalysis?.urgency || 4), 0) / complaints.length).toFixed(1)) 
    : 0;

  // Pie Chart: Complaint distributions by Category
  const categoryMap: Record<string, number> = {};
  complaints.forEach((c) => {
    const cat = c.aiAnalysis?.category || 'General';
    categoryMap[cat] = (categoryMap[cat] || 0) + 1;
  });
  const pieData = Object.entries(categoryMap).map(([name, value]) => ({ name, value }));

  // Bar Chart: Department Workload & solved counts
  const deptPerformance: Record<string, { assigned: number; solved: number }> = {
    'Public Works Department (PWD)': { assigned: 0, solved: 0 },
    'Municipal Sanitation & Waste Division': { assigned: 0, solved: 0 },
    'Water Supply & Sewerage Board': { assigned: 0, solved: 0 },
    'State Electricity Board': { assigned: 0, solved: 0 },
    'Health & Public Welfare Department': { assigned: 0, solved: 0 },
    'General Administration Department': { assigned: 0, solved: 0 }
  };

  complaints.forEach((c) => {
    const dept = c.department || c.aiAnalysis?.departmentRecommendation || 'General Administration Department';
    if (deptPerformance[dept]) {
      deptPerformance[dept].assigned += 1;
      if (c.status === 'resolved' || c.status === 'closed') {
        deptPerformance[dept].solved += 1;
      }
    }
  });

  const barData = Object.entries(deptPerformance).map(([name, stats]) => ({
    name: name.split(' ')[0], // Short name for label
    [language === 'en' ? 'Assigned Works' : 'सौंपे गए कार्य']: stats.assigned,
    [language === 'en' ? 'Solved Works' : 'सुलझाए गए कार्य']: stats.solved
  }));

  // Find priority list: high-urgency unresolved complaints
  const priorityQueue = complaints
    .filter(c => c.status !== 'resolved' && c.status !== 'closed')
    .sort((a, b) => (b.aiAnalysis?.urgency || 0) - (a.aiAnalysis?.urgency || 0))
    .slice(0, 4);

  // Filter complaints awaiting representative approval
  const pendingApprovals = complaints.filter(c => c.status === 'resolved_pending_approval' && c.representative_status === 'pending');

  const handleDecision = async (complaintId: string, isApproved: boolean) => {
    const remarks = approvalRemarks || (isApproved ? 'Work meets necessary safety and quality standards.' : 'Requested revision due to insufficient completion proof.');
    setIsSubmitLoading(true);
    await onRepresentativeApprove(complaintId, remarks, isApproved);
    setSelectedApprovalComplaint(null);
    setApprovalRemarks('');
    setIsSubmitLoading(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 sm:px-8 space-y-8">
      {/* Top Navigation */}
      <div className="flex border-b border-slate-200 mb-6 flex-wrap">
        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 py-3 px-6 text-sm font-bold border-b-2 transition-all font-display cursor-pointer ${
            activeTab === 'analytics'
              ? 'border-[#000080] text-[#000080]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp size={16} /> {t('constituencyHotspots')}
        </button>
        <button
          onClick={() => setActiveTab('approvals')}
          className={`flex items-center gap-2 py-3 px-6 text-sm font-bold border-b-2 transition-all font-display relative cursor-pointer ${
            activeTab === 'approvals'
              ? 'border-[#000080] text-[#000080]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ClipboardList size={16} /> 
          <span>Work Approvals</span>
          {pendingApprovals.length > 0 && (
            <span className="absolute top-2 right-1.5 h-4 min-w-4 px-1 bg-red-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center animate-bounce">
              {pendingApprovals.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`flex items-center gap-2 py-3 px-6 text-sm font-bold border-b-2 transition-all font-display cursor-pointer ${
            activeTab === 'reports'
              ? 'border-[#000080] text-[#000080]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText size={16} /> {t('repBriefs')} ({reports.length})
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'analytics' && (
          <motion.div
            key="analytics"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="space-y-6"
          >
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

            {/* Statistical Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('totalComplaints')}</span>
                  <span className="text-2xl font-extrabold text-slate-900 font-display mt-0.5">{totalCount}</span>
                  <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider block mt-1">{t('geotagged')}</span>
                </div>
                <Briefcase className="text-[#000080] h-8 w-8 opacity-10" />
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('resolutionRate')}</span>
                  <span className="text-2xl font-extrabold text-emerald-600 font-display mt-0.5">{resolutionRate}%</span>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mt-1">{resolvedCount} {language === 'en' ? 'RESOLVED' : 'हल किए गए'}</span>
                </div>
                <CheckCircle2 className="text-emerald-500 h-8 w-8 opacity-10" />
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('constituencyUrgencyAvg')}</span>
                  <span className="text-2xl font-extrabold text-indigo-600 font-display mt-0.5">{activeUrgencyAvg}/10</span>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mt-1">{language === 'en' ? 'Weighted average score' : 'भारित औसत स्कोर'}</span>
                </div>
                <AlertTriangle className="text-indigo-500 h-8 w-8 opacity-10" />
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{language === 'en' ? 'Active Constituents' : 'सक्रिय निर्वाचन क्षेत्र के लोग'}</span>
                  <span className="text-2xl font-extrabold text-[#000080] font-display mt-0.5">3,480</span>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mt-1">{language === 'en' ? 'Portal adoption rate' : 'पोर्टल अपनाने की दर'}</span>
                </div>
                <Users className="text-[#000080] h-8 w-8 opacity-10" />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Interactive Ward Grid Heatmap Overlay */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm col-span-1 lg:col-span-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-1 flex items-center gap-1.5 font-display">
                    <MapPin size={16} className="text-[#000080] animate-bounce" /> {t('geospatialTriage')}
                  </h3>
                  <p className="text-xxs text-slate-500 mb-4 leading-relaxed font-sans">
                    {t('geospatialTriageDesc')}
                  </p>
                </div>

                <div className="relative border border-slate-200 rounded-xl p-2 bg-slate-900 flex justify-center items-center h-64 overflow-hidden shadow-inner">
                  <svg viewBox="0 0 200 180" className="w-full h-full">
                    {WARDS_DATA.map((w) => {
                      const isSelected = selectedWard === w.id;
                      return (
                        <g 
                          key={w.id} 
                          onClick={() => setSelectedWard(isSelected ? null : w.id)}
                          className="cursor-pointer group"
                        >
                          <rect
                            x={w.x}
                            y={w.y}
                            width={w.w}
                            height={w.h}
                            rx="4"
                            className={`stroke-2 transition-all ${
                              isSelected 
                                ? 'fill-[#000080] stroke-white' 
                                : w.id === 3 
                                ? 'fill-red-800/80 stroke-red-500 hover:fill-red-700/95'
                                : w.id === 5 || w.id === 4
                                ? 'fill-amber-800/80 stroke-amber-500 hover:fill-amber-700/95'
                                : 'fill-slate-800 stroke-slate-600 hover:fill-slate-700/90'
                            }`}
                          />
                          <text
                            x={w.x + w.w / 2}
                            y={w.y + w.h / 2}
                            textAnchor="middle"
                            alignmentBaseline="middle"
                            className="font-bold text-[8px] fill-white pointer-events-none select-none"
                          >
                            W{w.id}
                          </text>
                          <title>{`${w.name}\n${w.complaintsCount} ${language === 'en' ? 'Active Grievances' : 'सक्रिय शिकायतें'}`}</title>
                        </g>
                      );
                    })}
                  </svg>

                  <div className="absolute bottom-2 right-2 bg-black/80 px-2 py-1 rounded text-xxs border border-slate-700 text-white flex items-center gap-1.5 font-mono">
                    <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>
                    <span>{language === 'en' ? 'W3 Dwarka: Hotspot Alert' : 'वार्ड 3 द्वारका: हॉटस्पॉट अलर्ट'}</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 text-xxs text-slate-500 space-y-1">
                  <p className="font-bold text-slate-700 uppercase">{language === 'en' ? 'Selected Ward Metrics:' : 'चयनित वार्ड मेट्रिक्स:'}</p>
                  {selectedWard ? (
                    <div>
                      <p className="text-xs font-bold text-[#000080]">
                        {WARDS_DATA.find(w => w.id === selectedWard)?.name}
                      </p>
                      <p className="mt-1">
                        {language === 'en' 
                          ? `Contains ${WARDS_DATA.find(w => w.id === selectedWard)?.complaintsCount} active citizen grievances. Priority level is marked as high.`
                          : `इसमें ${WARDS_DATA.find(w => w.id === selectedWard)?.complaintsCount} सक्रिय नागरिक शिकायतें हैं। प्राथमिकता स्तर उच्च चिह्नित है।`
                        }
                      </p>
                    </div>
                  ) : (
                    <p className="italic">{language === 'en' ? 'Click a ward block to inspect specific localized problem clusters.' : 'विशिष्ट स्थानीयकृत समस्या समूहों का निरीक्षण करने के लिए वार्ड ब्लॉक पर क्लिक करें।'}</p>
                  )}
                </div>
              </div>

              {/* Recharts Graphical Panels */}
              <div className="lg:col-span-2 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <h4 className="text-xs font-bold text-slate-900 mb-3 flex items-center gap-1 font-display">
                      <BarChart2 size={14} className="text-[#000080]" /> {t('activeWorkloads')}
                    </h4>
                    <div className="h-48 text-xxs font-mono">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={barData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                          <YAxis tick={{ fontSize: 9 }} />
                          <Tooltip />
                          <Legend wrapperStyle={{ fontSize: 9 }} />
                          <Bar dataKey={language === 'en' ? 'Assigned Works' : 'सौंपे गए कार्य'} fill="#000080" />
                          <Bar dataKey={language === 'en' ? 'Solved Works' : 'सुलझाए गए कार्य'} fill="#10b981" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <h4 className="text-xs font-bold text-slate-900 mb-3 flex items-center gap-1 font-display">
                      <TrendingUp size={14} className="text-[#000080]" /> {t('categoryDistribution')}
                    </h4>
                    <div className="h-48 text-xxs">
                      {pieData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={pieData}
                              cx="50%"
                              cy="50%"
                              innerRadius={40}
                              outerRadius={65}
                              fill="#8884d8"
                              paddingAngle={4}
                              dataKey="value"
                              label={{ fontSize: 8 }}
                            >
                              {pieData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-slate-400 italic font-sans text-xs">
                          {language === 'en' ? 'Insufficient complaint category data to draw visual.' : 'दृश्य आरेखित करने के लिए अपर्याप्त शिकायत श्रेणी डेटा।'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Strategic Priority works ranking list */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                  <h4 className="text-xs font-bold text-slate-900 mb-3 flex items-center gap-1.5 font-display">
                    <AlertTriangle size={14} className="text-red-500 animate-pulse" /> {language === 'en' ? 'Critical Priority Development Actions (AI-Sorted)' : 'महत्वपूर्ण प्राथमिकता विकास कार्य (एआई-क्रमबद्ध)'}
                  </h4>
                  <div className="space-y-3">
                    {priorityQueue.length === 0 ? (
                      <p className="text-xxs text-slate-400 py-4 text-center italic">{language === 'en' ? 'All constituency complaints solved! No active priorities.' : 'निर्वाचन क्षेत्र की सभी शिकायतों का समाधान हो गया! कोई सक्रिय प्राथमिकता नहीं है।'}</p>
                    ) : (
                      priorityQueue.map((item, index) => (
                        <div key={item.id} className="flex items-center justify-between p-4 bg-red-50/20 border border-red-100 rounded-xl">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="h-6 w-6 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] font-extrabold">
                                {index + 1}
                              </span>
                              <span className="text-xs font-bold text-slate-900 leading-tight font-display">{item.title}</span>
                            </div>
                            <p className="text-xs text-slate-500 ml-8 line-clamp-1 italic">"{item.aiAnalysis?.summary}"</p>
                          </div>
                          <div className="text-right">
                            <span className="inline-block px-3 py-1 bg-red-100 text-red-700 rounded-full text-xxs font-extrabold border border-red-200">
                              {t('urgency')}: {item.aiAnalysis?.urgency}/10
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* WORK APPROVALS TAB */}
        {activeTab === 'approvals' && (
          <motion.div
            key="approvals"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            {/* List on Left */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 font-display">
                <ClipboardList size={14} className="text-[#000080]" /> Works Pending MP Review
              </h3>
              <p className="text-xxs text-slate-500 leading-relaxed">
                Review completed infrastructure reports and authorize final sign-offs for citizens.
              </p>

              <div className="divide-y divide-slate-100 max-h-[480px] overflow-y-auto">
                {pendingApprovals.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-xxs italic">
                    🎉 Excellent! No works are currently pending your MP approval.
                  </div>
                ) : (
                  pendingApprovals.map((comp) => {
                    const isSelected = selectedApprovalComplaint?.id === comp.id;
                    return (
                      <button
                        key={comp.id}
                        onClick={() => {
                          setSelectedApprovalComplaint(comp);
                          setApprovalRemarks('');
                        }}
                        className={`w-full text-left p-4 hover:bg-slate-50/50 transition-all flex items-center justify-between gap-2 rounded-xl mt-1.5 cursor-pointer ${
                          isSelected ? 'bg-blue-50/20 font-bold border-l-4 border-[#000080]' : ''
                        }`}
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-slate-900 line-clamp-1 font-display flex items-center gap-1.5">
                            {comp.title}
                            {comp.isAudio && <span className="text-[10px] text-emerald-600 flex-shrink-0" title="Voice Filed">🎙️</span>}
                          </p>
                          <p className="text-xxs text-slate-500 font-bold uppercase tracking-wider">Dept: {comp.department}</p>
                          <p className="text-xxs text-slate-400">By: {comp.assigned_officer || 'Supervisor'}</p>
                        </div>
                        <ChevronRight size={14} className="text-slate-400 flex-shrink-0" />
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Verification Detail View */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-2 min-h-[450px] flex flex-col justify-between">
              {selectedApprovalComplaint ? (
                <div className="space-y-5">
                  <div className="border-b border-slate-100 pb-3 mb-1">
                    <span className="text-[10px] font-bold text-[#000080] uppercase tracking-wider block">Grievance Audit Node</span>
                    <h2 className="text-base font-extrabold text-slate-900 font-display">{selectedApprovalComplaint.title}</h2>
                    <p className="text-xxs text-slate-500 mt-1">Submitted by Citizen <b>{selectedApprovalComplaint.citizenName}</b> • Department: <b>{selectedApprovalComplaint.department}</b></p>
                  </div>

                  {/* Description */}
                  <div className="space-y-1 bg-slate-50 p-4 rounded-xl border border-slate-150">
                    <span className="text-[9px] font-bold text-slate-400 uppercase flex items-center gap-1.5">
                      <span>Grievance Description:</span>
                      {selectedApprovalComplaint.isAudio && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[9px] font-bold rounded-md uppercase tracking-wider">
                          🎙️ Voice Filed
                        </span>
                      )}
                    </span>
                    <p className="text-xxs text-slate-600 leading-relaxed font-medium">{selectedApprovalComplaint.description}</p>
                    
                    {selectedApprovalComplaint.isAudio && selectedApprovalComplaint.originalTranscription && (
                      <div className="mt-2 p-2.5 bg-white border border-slate-200 rounded-lg text-[10px] text-slate-500 italic">
                        <strong>Original Audio Transcription:</strong> "{selectedApprovalComplaint.originalTranscription}"
                        {selectedApprovalComplaint.detectedLanguage && (
                          <span className="block mt-0.5 text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                            Detected Language: {selectedApprovalComplaint.detectedLanguage}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Side by Side Before / After Photos */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">📷 Before Image (Citizen Report)</span>
                      {selectedApprovalComplaint.imageUrl ? (
                        <img 
                          src={selectedApprovalComplaint.imageUrl} 
                          alt="Before Work" 
                          className="h-28 w-full object-cover rounded-xl border border-slate-200"
                        />
                      ) : (
                        <div className="h-28 w-full bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xxs italic">No Photo Submitted</div>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">📷 After Image (Supervisor Upload)</span>
                      {selectedApprovalComplaint.completion_photo ? (
                        <img 
                          src={selectedApprovalComplaint.completion_photo} 
                          alt="After Work" 
                          className="h-28 w-full object-cover rounded-xl border border-slate-200"
                        />
                      ) : (
                        <div className="h-28 w-full bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xxs italic">No photo attached</div>
                      )}
                    </div>
                  </div>

                  {/* Completion Report */}
                  <div className="bg-emerald-50/40 p-4 border border-emerald-200 rounded-xl space-y-1">
                    <span className="text-[9px] font-extrabold text-emerald-800 uppercase tracking-wider block">👷 Field Supervisor Completion Report:</span>
                    <p className="text-xxs text-slate-600 leading-relaxed font-semibold italic">
                      "{selectedApprovalComplaint.completion_report || 'No report submitted yet.'}"
                    </p>
                    <p className="text-[9px] text-slate-400 font-bold mt-1 uppercase">Field Officer: {selectedApprovalComplaint.assigned_officer || 'Supervisor'}</p>
                  </div>

                  {/* Remarks Input */}
                  <div className="space-y-2 pt-2">
                    <label className="text-[9px] font-extrabold text-slate-500 uppercase tracking-wider">Representative Audit Remarks</label>
                    <textarea
                      value={approvalRemarks}
                      onChange={(e) => setApprovalRemarks(e.target.value)}
                      placeholder="Add strategic feedback, commendations, or specific guidelines for correction..."
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xxs text-slate-700 h-16 resize-none"
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleDecision(selectedApprovalComplaint.id, false)}
                      disabled={isSubmitLoading}
                      className="flex-1 py-2.5 bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <X size={14} /> Reject & Order Redo
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(selectedApprovalComplaint.id, true)}
                      disabled={isSubmitLoading}
                      className="flex-1 py-2.5 bg-emerald-600 text-white hover:bg-emerald-700 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check size={14} /> Approve Work & Seal
                    </button>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-16">
                  <ClipboardList size={48} className="text-slate-200 mb-3 animate-pulse" />
                  <h3 className="text-sm font-bold text-slate-800 font-display">Select a completed grievance to audit</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-[240px] leading-relaxed font-sans">
                    Use the sidebar on the left to inspect detailed before/after comparison logs.
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* AI GOVERNANCE REPORTS TAB */}
        {activeTab === 'reports' && (
          <motion.div
            key="reports"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            {/* Reports History Selector */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 font-display">
                <Calendar size={14} className="text-[#000080]" /> {t('aiBriefsHistory')}
              </h3>

              {/* Click to generate report button */}
              <button
                type="button"
                onClick={() => onGenerateReport(language === 'en' ? "MP Vikram Singh" : "सांसद विक्रम सिंह", language === 'en' ? "Dwarka Smart Constituency" : "द्वारका स्मार्ट निर्वाचन क्षेत्र")}
                disabled={isLoading}
                className="w-full py-3 bg-[#000080] text-white font-bold text-xs rounded-xl hover:bg-[#000080]/90 transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" /> {t('generatingBrief')}
                  </>
                ) : (
                  <>
                    <Award size={14} /> {t('generateBriefBtn')}
                  </>
                )}
              </button>

              <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                {reports.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-xxs italic">{t('noBriefsYet')}</div>
                ) : (
                  reports.map((rep) => {
                    const isSelected = selectedReport?.id === rep.id;
                    return (
                      <button
                        key={rep.id}
                        onClick={() => setSelectedReport(rep)}
                        className={`w-full text-left p-4 hover:bg-slate-50/50 transition-all flex items-center justify-between gap-2 rounded-xl mt-1.5 cursor-pointer ${
                          isSelected ? 'bg-blue-50/20 font-bold border-l-4 border-[#000080]' : ''
                        }`}
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-slate-900 line-clamp-1 font-display">{rep.title}</p>
                          <p className="text-xxs text-slate-400 font-medium">{new Date(rep.generatedAt).toLocaleString()}</p>
                        </div>
                        <ChevronRight size={14} className="text-slate-400 flex-shrink-0" />
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Core Markdown Report Viewer Panel */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-2 min-h-[400px] flex flex-col justify-between">
              {selectedReport ? (
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-3 mb-3">
                    <span className="text-[10px] font-bold text-[#000080] uppercase tracking-wider block">JanMitra AI Document Vault</span>
                    <h2 className="text-lg font-extrabold text-slate-900 font-display">{selectedReport.title}</h2>
                    <p className="text-xxs text-slate-400 mt-1">{t('reportDate')}: {new Date(selectedReport.generatedAt).toLocaleDateString()} by Strategic AI Engine</p>
                  </div>
                  
                  {/* Styled output markdown container */}
                  <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap font-sans bg-slate-50/50 p-6 rounded-2xl border border-slate-150 prose prose-sm max-h-[480px] overflow-y-auto font-medium">
                    {selectedReport.content}
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-16">
                  <FileText size={48} className="text-slate-200 mb-3 animate-pulse" />
                  <h3 className="text-sm font-bold text-slate-800 font-display">{language === 'en' ? 'No Intelligence Brief Selected' : 'कोई इंटेलिजेंस ब्रीफ नहीं चुना गया'}</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-[240px] leading-relaxed font-sans">{t('clickGenerateBrief')}</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
