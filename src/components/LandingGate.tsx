import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Shield, Briefcase, Lock, KeyRound, AlertTriangle, ArrowRight, Eye, EyeOff, Languages, Phone, Smartphone, CheckCircle, RefreshCw } from 'lucide-react';
import { UserRole } from '../types';
import { useLanguage } from '../lib/translations';

interface LandingGateProps {
  onUnlock: (role: UserRole) => void;
}

export default function LandingGate({ onUnlock }: LandingGateProps) {
  const { language, setLanguage, t } = useLanguage();
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [passwordValue, setPasswordValue] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // OTP Login States for Citizen Portal
  const [phoneValue, setPhoneValue] = useState('');
  const [otpValue, setOtpValue] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Countdown timer effect
  useEffect(() => {
    let interval: any;
    if (countdown > 0) {
      interval = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [countdown]);

  const roles = [
    {
      type: 'citizen' as UserRole,
      label: t('citizenPortal'),
      icon: User,
      desc: t('citizenPortalDesc'),
      color: 'border-orange-150 hover:border-orange-500 bg-orange-50/20 hover:bg-orange-50/50 text-slate-800',
      iconBg: 'bg-orange-100 text-[#FF671F] border border-orange-200',
      tagBg: 'bg-orange-100/80 border border-orange-200 text-orange-800',
      tag: 'OTP Login Required',
      requiresPassword: false,
      requiresOtp: true,
    },
    {
      type: 'official' as UserRole,
      label: t('officialPortal'),
      icon: Shield,
      desc: t('officialPortalDesc'),
      color: 'border-emerald-150 hover:border-emerald-500 bg-emerald-50/20 hover:bg-emerald-50/50 text-slate-800',
      iconBg: 'bg-emerald-100 text-[#138808] border border-emerald-200',
      tagBg: 'bg-emerald-100/80 border border-emerald-200 text-emerald-800',
      tag: 'PWD & Board Access',
      requiresPassword: true,
      requiresOtp: false,
    },
    {
      type: 'representative' as UserRole,
      label: t('representativePortal'),
      icon: Briefcase,
      desc: t('representativePortalDesc'),
      color: 'border-blue-150 hover:border-blue-500 bg-blue-50/20 hover:bg-blue-50/50 text-slate-800',
      iconBg: 'bg-blue-100 text-[#000080] border border-blue-200',
      tagBg: 'bg-blue-100/80 border border-blue-200 text-blue-800',
      tag: 'MP Office Access',
      requiresPassword: true,
      requiresOtp: false,
    }
  ];

  const handleRoleClick = (roleType: UserRole, requiresPassword: boolean, requiresOtp?: boolean) => {
    setSelectedRole(roleType);
    setPasswordValue('');
    setPasswordError('');
    setShowPassword(false);
    setPhoneValue('');
    setOtpValue('');
    setIsOtpSent(false);
    setOtpError('');
    setCountdown(0);
    
    if (!requiresPassword && !requiresOtp) {
      onUnlock(roleType);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const sanitizedPhone = phoneValue.replace(/\D/g, '');
    if (sanitizedPhone.length < 10) {
      setOtpError('Please enter a valid 10-digit mobile number');
      return;
    }

    setIsSendingOtp(true);
    setOtpError('');

    try {
      const response = await fetch('/api/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: sanitizedPhone })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setIsOtpSent(true);
        setCountdown(59);
      } else {
        setOtpError(data.error || 'Failed to send OTP. Please try again.');
      }
    } catch (err) {
      setOtpError('Network error sending OTP. Please try again.');
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpValue.trim().length === 0) {
      setOtpError('Please enter the verification code');
      return;
    }

    setIsAuthenticating(true);
    setOtpError('');

    try {
      const response = await fetch('/api/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber: phoneValue.replace(/\D/g, ''),
          otp: otpValue.trim()
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        onUnlock('citizen');
      } else {
        setOtpError(data.error || 'Incorrect OTP code.');
      }
    } catch (err) {
      setOtpError('Network error verifying OTP. Please try again.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;

    const trimmedPassword = passwordValue.trim();
    setIsAuthenticating(true);
    setPasswordError('');

    try {
      const response = await fetch('/api/authenticate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: selectedRole,
          password: trimmedPassword
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        onUnlock(selectedRole);
      } else {
        setPasswordError(data.error || t('incorrectKey'));
      }
    } catch (err) {
      setPasswordError('Server connection error. Please try again.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#FFFDF9] via-[#FFFFFF] to-[#F5FCF7] flex flex-col justify-between p-6 sm:p-12 pt-16 sm:pt-20 text-slate-800 font-sans relative overflow-hidden">
      {/* Top Tricolor Ribbon */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#FF9933] via-white to-[#138808] z-30 shadow-xs" />
      
      {/* Official Government Top Bar */}
      <div className="absolute top-1.5 left-0 right-0 bg-slate-900 text-slate-300 text-[10px] py-1.5 px-6 sm:px-12 z-20 border-b border-slate-800 font-serif">
        <div className="max-w-7xl mx-auto w-full flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-1.5 bg-[#FF9933]"></span>
            <span className="inline-block w-2.5 h-1.5 bg-white"></span>
            <span className="inline-block w-2.5 h-1.5 bg-[#138808]"></span>
            <span className="font-bold tracking-wider">भारत सरकार | GOVERNMENT OF INDIA</span>
          </div>
          <div className="flex items-center gap-4 text-[9px] tracking-wider">
            <span className="hidden md:inline">राष्ट्रीय लोक शिकायत पोर्टल</span>
            <span className="hidden md:inline">|</span>
            <span className="text-amber-500 font-extrabold uppercase">OFFICIAL PORTAL</span>
          </div>
        </div>
      </div>
      
      {/* Dynamic Background Accents */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-[#FF9933]/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-[#138808]/5 rounded-full blur-[140px] pointer-events-none" />

      {/* Top Brand Header */}
      <header className="max-w-7xl mx-auto w-full flex items-center justify-between z-10 gap-4 flex-wrap pb-6 border-b border-slate-200/60">
        <div className="flex items-center gap-4">
          {/* Authentic Government Emblem/Crest Seal */}
          <div className="relative w-14 h-14 bg-gradient-to-b from-white to-slate-100 border border-slate-300 rounded-full flex items-center justify-center shadow-md group">
            <svg className="w-11 h-11" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Outer circular gold border with fine ticks */}
              <circle cx="50" cy="50" r="46" stroke="#D97706" strokeWidth="1.5" strokeDasharray="3 2" />
              <circle cx="50" cy="50" r="42" stroke="#000080" strokeWidth="1" />
              
              {/* Central Saffron & Green Ashoka Chakra / Dharma Wheel */}
              <circle cx="50" cy="50" r="18" stroke="#000080" strokeWidth="1.5" />
              {/* 24 spokes */}
              {[...Array(24)].map((_, i) => (
                <line
                  key={i}
                  x1="50"
                  y1="50"
                  x2={50 + 18 * Math.cos((i * 15 * Math.PI) / 180)}
                  y2={50 + 18 * Math.sin((i * 15 * Math.PI) / 180)}
                  stroke="#000080"
                  strokeWidth="0.75"
                />
              ))}
              <circle cx="50" cy="50" r="3" fill="#000080" />
              
              {/* Surrounding elegant laurels or leaves representing peace and public service */}
              <path d="M 22,50 C 22,25 35,22 46,22" stroke="#138808" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.6" />
              <path d="M 78,50 C 78,25 65,22 54,22" stroke="#138808" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.6" />
              <path d="M 22,50 C 22,75 35,78 46,78" stroke="#FF9933" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.6" />
              <path d="M 78,50 C 78,75 65,78 54,78" stroke="#FF9933" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.6" />
            </svg>
            <div className="absolute inset-0 rounded-full border border-dashed border-[#000080]/20 pointer-events-none group-hover:rotate-45 transition-transform duration-1000" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-slate-950 font-black text-2xl tracking-tight font-display text-[#000080]">JANMITRA</h1>
              <span className="bg-[#FF9933]/10 border border-[#FF9933]/30 text-[#FF671F] text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase">GOI</span>
            </div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1 flex-wrap">
              <span>National Public Grievance & Smart Triage Portal</span>
              <span className="text-slate-300 hidden sm:inline">•</span>
              <span className="text-emerald-700">Digital India Initiative</span>
            </p>
          </div>
        </div>

        {/* Multilingual language switcher */}
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-white border border-slate-200 rounded-xl p-2 shadow-xs text-xs">
            <span className="flex items-center gap-1.5 text-slate-500 font-bold px-1 text-[10px] uppercase">
              <Languages size={12} className="text-[#000080]" /> {language === 'en' ? 'Lang' : 'भाषा'}
            </span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as any)}
              className="bg-slate-50 text-slate-800 border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold focus:outline-none focus:border-[#000080] cursor-pointer transition-all"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
              <option value="te">తెలుగు</option>
              <option value="ta">தமிழ்</option>
              <option value="kn">ಕನ್ನಡ</option>
              <option value="ml">മലയാളം</option>
              <option value="ur">اردو</option>
            </select>
          </div>

          <div className="hidden md:flex items-center gap-2 bg-emerald-50 border border-emerald-200/60 px-4 py-2 rounded-xl text-xxs font-semibold text-emerald-800 shadow-xs">
            <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full animate-ping"></span>
            <span>{t('secProtocolActive')}</span>
          </div>
        </div>
      </header>

      {/* Dynamic Keyframe Animations for Flag Wave & Levitation */}
      <style>{`
        @keyframes flag-wave {
          0%, 100% { transform: skewY(0deg) scaleY(1); }
          50% { transform: skewY(3deg) scaleY(0.97) rotate(1deg); }
        }
        @keyframes float-slow {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-8px) rotate(0.5deg); }
        }
        @keyframes float-slower {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-12px); }
        }
        @keyframes pulse-ring {
          0% { transform: scale(0.95); opacity: 0.5; }
          50% { transform: scale(1.1); opacity: 0.8; }
          100% { transform: scale(0.95); opacity: 0.5; }
        }
        .animate-flag-wave {
          animation: flag-wave 3s ease-in-out infinite;
          transform-origin: left center;
        }
        .animate-float {
          animation: float-slow 6s ease-in-out infinite;
        }
        .animate-float-slower {
          animation: float-slower 8s ease-in-out infinite;
        }
        .animate-pulse-ring {
          animation: pulse-ring 4s ease-in-out infinite;
        }
      `}</style>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto w-full my-auto py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center z-10">
        
        {/* Left Side: System Introduction & Portal Access Selection */}
        <div className="col-span-1 lg:col-span-6 space-y-8 text-left">
          <div className="space-y-4">
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 bg-[#FFF3E0] border border-[#FFE0B2] px-4 py-2 rounded-xl text-xs font-bold text-[#E65100] uppercase tracking-wider shadow-xs"
            >
              🏛️ {t('govSmartPortal')}
            </motion.div>
            
            <motion.h2
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-display leading-tight"
            >
              Government Smart Governance Portal
            </motion.h2>

            <motion.p 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-base text-slate-600 leading-relaxed max-w-xl font-sans font-medium"
            >
              {t('systemDesc')}
            </motion.p>
          </div>

          {/* Interactive Portal Gate Selector Card Area */}
          <div className="w-full bg-white/70 backdrop-blur-md border border-slate-200/80 p-6 sm:p-8 rounded-3xl shadow-xl shadow-slate-100/40 relative">
            <AnimatePresence mode="wait">
              {!selectedRole ? (
                <motion.div
                  key="role-selection"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  <div className="text-left border-b border-slate-100 pb-4">
                    <h3 className="text-lg font-black text-slate-900 font-display tracking-tight flex items-center gap-2">
                      <span className="w-1 h-5 bg-[#000080] rounded-full inline-block"></span>
                      {t('selectPortal')}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">{t('gateSubtitle')}</p>
                  </div>

                  <div className="space-y-4">
                    {roles.map((r, idx) => {
                      const Icon = r.icon;
                      return (
                        <motion.button
                          key={r.type}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.3, delay: idx * 0.08 }}
                          onClick={() => handleRoleClick(r.type, r.requiresPassword, r.requiresOtp)}
                          className={`w-full p-4 text-left border rounded-2xl transition-all duration-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group cursor-pointer hover:shadow-md ${r.color}`}
                        >
                          <div className="flex items-start gap-4">
                            <div className={`p-3 rounded-xl flex-shrink-0 transition-transform group-hover:scale-105 duration-300 ${r.iconBg}`}>
                              <Icon size={18} />
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm text-slate-900 font-display tracking-tight">{r.label}</span>
                                <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded tracking-wider ${r.tagBg}`}>
                                  {r.tag}
                                </span>
                              </div>
                              <p className="text-xxs text-slate-500 leading-relaxed font-sans max-w-sm">
                                {r.desc}
                              </p>
                            </div>
                          </div>
                          
                          <div className="self-end sm:self-auto flex items-center gap-1.5 text-xs font-bold text-slate-700 group-hover:translate-x-1.5 group-hover:text-slate-950 transition-all duration-300">
                            <span>{t('proceed')}</span>
                            <ArrowRight size={13} className="text-[#FF671F]" />
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>
              ) : selectedRole === 'citizen' ? (
                <motion.div
                  key="citizen-otp-gate"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  {/* Back button */}
                  <button
                    onClick={() => {
                      setSelectedRole(null);
                      setPhoneValue('');
                      setOtpValue('');
                      setIsOtpSent(false);
                      setOtpError('');
                    }}
                    className="text-xs text-slate-500 hover:text-[#000080] font-bold transition-colors flex items-center gap-1.5 focus:outline-none cursor-pointer"
                  >
                    ← Back to choices
                  </button>

                  <div className="text-left border-b border-slate-100 pb-4">
                    <div className="w-11 h-11 bg-orange-50 border border-orange-100 text-[#FF671F] rounded-full flex items-center justify-center mb-3 shadow-xs">
                      <Smartphone size={18} className={isSendingOtp ? "animate-bounce" : "animate-pulse"} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 font-display tracking-tight">
                      {isOtpSent ? "Verify OTP Code" : "Citizen Secure OTP Login"}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed font-sans font-medium">
                      {isOtpSent 
                        ? "Enter the 4-digit national gateway verification passcode sent to your device." 
                        : "Enter your 10-digit mobile number to authorize secure citizen public grievance filing."}
                    </p>
                  </div>

                  {!isOtpSent ? (
                    <form onSubmit={handleSendOtp} className="space-y-5">
                      <div className="space-y-1.5 text-left">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                          Indian Mobile Number
                        </label>
                        <div className="relative flex rounded-xl border border-slate-200 overflow-hidden focus-within:border-[#000080] focus-within:ring-1 focus-within:ring-[#000080] transition-all bg-slate-50">
                          <div className="flex items-center gap-1.5 px-3 bg-slate-100 border-r border-slate-200 text-xs font-bold text-slate-600 select-none">
                            <span className="text-[14px]">🇮🇳</span>
                            <span>+91</span>
                          </div>
                          <input
                            type="tel"
                            pattern="[0-9]*"
                            maxLength={10}
                            value={phoneValue}
                            onChange={(e) => {
                              const val = e.target.value.replace(/\D/g, '');
                              setPhoneValue(val);
                              setOtpError('');
                            }}
                            placeholder="Enter 10-digit number"
                            className="w-full bg-transparent px-4 py-3 text-sm text-slate-900 focus:outline-none placeholder-slate-400 font-mono tracking-wider font-semibold"
                            autoFocus
                          />
                        </div>
                        {otpError && (
                          <p className="text-xs text-red-600 font-semibold flex items-center gap-1.5 mt-1.5">
                            <AlertTriangle size={12} /> {otpError}
                          </p>
                        )}
                      </div>

                      {/* Official SMS Disclaimer */}
                      <div className="bg-orange-50/40 border border-orange-100 rounded-xl p-3.5 text-left space-y-1 shadow-xxs">
                        <p className="text-[9px] font-bold text-orange-800 uppercase tracking-wider flex items-center gap-1.5">
                          📲 National OTP Gateway Authorization
                        </p>
                        <p className="text-[10px] text-slate-500 leading-normal font-sans font-medium">
                          OTP is dispatched instantly via government communication networks. Message and data rates are waived for public utility portals.
                        </p>
                      </div>

                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRole(null);
                            setPhoneValue('');
                            setOtpError('');
                          }}
                          className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 font-bold text-xs rounded-xl transition-all cursor-pointer border border-slate-200"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isSendingOtp || phoneValue.length < 10}
                          className="flex-1 py-3 bg-[#000080] hover:bg-[#000080]/90 disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {isSendingOtp ? (
                            <>
                              <RefreshCw size={13} className="animate-spin" />
                              <span>Dispatching...</span>
                            </>
                          ) : (
                            <>
                              <span>Send OTP Code</span>
                              <ArrowRight size={14} />
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyOtp} className="space-y-5">
                      <div className="space-y-1.5 text-left">
                        <div className="flex justify-between items-center">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                            Verification Passcode (OTP)
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setIsOtpSent(false);
                              setOtpValue('');
                              setOtpError('');
                            }}
                            className="text-[10px] font-bold text-[#FF671F] hover:underline"
                          >
                            Change Number
                          </button>
                        </div>
                        <div className="relative">
                          <input
                            type="text"
                            pattern="[0-9]*"
                            maxLength={6}
                            value={otpValue}
                            onChange={(e) => {
                              setOtpValue(e.target.value.replace(/\D/g, ''));
                              setOtpError('');
                            }}
                            placeholder="Enter 4-digit OTP"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-center text-lg text-slate-900 focus:outline-none focus:border-[#000080] focus:ring-1 focus:ring-[#000080] placeholder-slate-400 transition-all font-mono tracking-widest font-extrabold"
                            autoFocus
                          />
                        </div>
                        {otpError && (
                          <p className="text-xs text-red-600 font-semibold flex items-center gap-1.5 mt-1.5">
                            <AlertTriangle size={12} /> {otpError}
                          </p>
                        )}
                      </div>

                      {/* Demo code banner */}
                      <div className="bg-[#FFF8E1] border border-[#FFE082] rounded-xl p-3.5 text-left space-y-1 shadow-xxs">
                        <p className="text-[9px] font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                          🔐 Sandboxed Filing Session
                        </p>
                        <p className="text-[10px] text-slate-700 leading-normal font-sans font-bold">
                          For evaluation testing, enter demonstration OTP: <span className="text-[#000080] font-black text-xs font-mono bg-white px-2 py-0.5 rounded border border-[#FFE082]">1947</span>
                        </p>
                      </div>

                      <div className="flex gap-3">
                        <button
                          type="button"
                          disabled={countdown > 0 || isSendingOtp}
                          onClick={handleSendOtp}
                          className="flex-1 py-3 bg-slate-50 hover:bg-slate-100 disabled:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer border border-slate-200 flex items-center justify-center gap-1.5"
                        >
                          {countdown > 0 ? (
                            <span>Resend in {countdown}s</span>
                          ) : (
                            <>
                              <RefreshCw size={12} />
                              <span>Resend OTP</span>
                            </>
                          )}
                        </button>
                        <button
                          type="submit"
                          disabled={isAuthenticating || otpValue.length === 0}
                          className="flex-1 py-3 bg-[#000080] hover:bg-[#000080]/90 disabled:bg-slate-400 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {isAuthenticating ? (
                            <>
                              <RefreshCw size={13} className="animate-spin animate-duration-1000" />
                              <span>Authorizing...</span>
                            </>
                          ) : (
                            <>
                              <span>Verify & Unlock</span>
                              <ArrowRight size={14} />
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="password-gate"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  {/* Back button */}
                  <button
                    onClick={() => {
                      setSelectedRole(null);
                      setPasswordValue('');
                      setPasswordError('');
                    }}
                    className="text-xs text-slate-500 hover:text-[#000080] font-bold transition-colors flex items-center gap-1.5 focus:outline-none cursor-pointer"
                  >
                    ← Back to choices
                  </button>

                  <div className="text-left border-b border-slate-100 pb-4">
                    <div className="w-11 h-11 bg-orange-50 border border-orange-100 text-[#FF671F] rounded-full flex items-center justify-center mb-3 shadow-xs">
                      <Lock size={18} className="animate-pulse" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 font-display tracking-tight">{t('secureAuthRequired')}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {t('secureAuthDesc')} <span className="text-[#000080] font-bold">{selectedRole === 'official' ? t('officialPortal') : t('representativePortal')}</span>.
                    </p>
                  </div>

                  <form onSubmit={handlePasswordSubmit} className="space-y-5">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                        {t('accessKey')}
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={passwordValue}
                          onChange={(e) => {
                            setPasswordValue(e.target.value);
                            setPasswordError('');
                          }}
                          placeholder="••••••••"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-4 pr-12 py-3 text-sm text-slate-900 focus:outline-none focus:border-[#000080] focus:ring-1 focus:ring-[#000080] placeholder-slate-400 transition-all font-mono"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors focus:outline-none cursor-pointer"
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      {passwordError && (
                        <p className="text-xs text-red-600 font-semibold flex items-center gap-1.5 mt-1.5">
                          <AlertTriangle size={12} /> {passwordError}
                        </p>
                      )}
                    </div>

                    {/* Official Security Disclaimer */}
                    <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-3.5 text-left space-y-1 shadow-xxs">
                      <p className="text-[9px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                        🛡️ National Gate Access Policy
                      </p>
                      <p className="text-[10px] text-slate-500 leading-normal font-sans font-medium">
                        Access is restricted to authorized personnel. Session activities are recorded and audited in compliance with national cyber-governance frameworks.
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRole(null);
                          setPasswordValue('');
                          setPasswordError('');
                        }}
                        className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 font-bold text-xs rounded-xl transition-all cursor-pointer border border-slate-200"
                        disabled={isAuthenticating}
                      >
                        {t('cancel')}
                      </button>
                      <button
                        type="submit"
                        disabled={isAuthenticating}
                        className="flex-1 py-3 bg-[#000080] hover:bg-[#000080]/90 disabled:bg-slate-400 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {isAuthenticating ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            <span>Verifying...</span>
                          </>
                        ) : (
                          <>
                            <span>{t('unlockProceed')}</span>
                            <ArrowRight size={14} />
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Side: Beautiful Indian Government Illustration Overlay & Dynamic Smartphone Mockup */}
        <div className="col-span-1 lg:col-span-6 flex items-center justify-center relative w-full h-[520px] select-none">
          
          {/* Main Decorative Globe / Sky Container */}
          <div className="absolute inset-0 max-w-[460px] max-h-[460px] m-auto rounded-full bg-gradient-to-tr from-amber-500/10 via-[#FFFDF9] to-emerald-500/10 border border-slate-200/50 shadow-inner flex items-center justify-center">
            
            {/* Dynamic clouds drifting behind */}
            <div className="absolute top-[20%] left-[10%] w-24 h-8 bg-white/70 rounded-full blur-md opacity-60 animate-float" />
            <div className="absolute top-[12%] right-[15%] w-32 h-10 bg-white/70 rounded-full blur-md opacity-60 animate-float-slower" />

            {/* Dotted Connections linking Central Emblem to Float Nodes */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 400 400">
              <path d="M 200,160 Q 110,130 90,160" fill="none" stroke="#64748B" strokeWidth="1.5" strokeDasharray="4 4" className="opacity-40" />
              <path d="M 200,160 Q 200,70 230,85" fill="none" stroke="#64748B" strokeWidth="1.5" strokeDasharray="4 4" className="opacity-40" />
              <path d="M 200,160 Q 290,120 310,170" fill="none" stroke="#64748B" strokeWidth="1.5" strokeDasharray="4 4" className="opacity-40" />
            </svg>

            {/* Premium Parliament Building SVG Graphic */}
            <svg viewBox="0 0 400 320" className="absolute bottom-4 w-[90%] h-[70%] opacity-90 select-none z-0">
              <defs>
                <linearGradient id="parlGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ECEFF1" />
                  <stop offset="100%" stopColor="#CFD8DC" />
                </linearGradient>
                <linearGradient id="domeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#B0BEC5" />
                  <stop offset="100%" stopColor="#78909C" />
                </linearGradient>
              </defs>
              
              {/* Ground & base terrace */}
              <rect x="50" y="270" width="300" height="15" fill="#B0BEC5" rx="2" />
              <rect x="60" y="255" width="280" height="15" fill="#90A4AE" rx="2" />
              <rect x="75" y="245" width="250" height="10" fill="#78909C" rx="1" />

              {/* Main circular columns structure - Sansad Bhavan */}
              <rect x="80" y="170" width="240" height="75" fill="url(#parlGrad)" stroke="#B0BEC5" strokeWidth="0.5" />
              
              {/* Pillars (Vertical colonnade) */}
              {[...Array(24)].map((_, idx) => (
                <rect key={idx} x={88 + idx * 9.5} y="170" width="3" height="75" fill="#546E7A" opacity="0.8" />
              ))}
              <rect x="80" y="165" width="240" height="8" fill="#78909C" />
              
              {/* Central Dome Structure */}
              <path d="M 160,165 C 160,105 240,105 240,165 Z" fill="url(#domeGrad)" stroke="#546E7A" strokeWidth="0.5" />
              <rect x="180" y="100" width="40" height="15" fill="#546E7A" rx="1" />
              
              {/* Flagpole & Waving National Flag */}
              <line x1="200" y1="100" x2="200" y2="55" stroke="#37474F" strokeWidth="1.5" />
              <g className="animate-flag-wave">
                <rect x="200" y="55" width="20" height="4.5" fill="#FF9933" />
                <rect x="200" y="59.5" width="20" height="4.5" fill="#FFFFFF" />
                <rect x="200" y="64" width="20" height="4.5" fill="#138808" />
                <circle cx="210" cy="61.75" r="1.5" stroke="#000080" strokeWidth="0.4" fill="none" />
              </g>

              {/* Surrounding beautiful trees & greenery at base */}
              <path d="M 30,270 C 40,240 65,240 75,270" fill="#138808" opacity="0.85" />
              <path d="M 60,270 C 70,230 95,230 110,270" fill="#0E6F0B" opacity="0.9" />
              <path d="M 285,270 C 300,230 325,230 340,270" fill="#0E6F0B" opacity="0.9" />
              <path d="M 320,270 C 330,240 350,240 365,270" fill="#138808" opacity="0.85" />
            </svg>

            {/* Floating Portal Problem Icon Nodes */}
            {/* Water Node */}
            <motion.div 
              whileHover={{ scale: 1.15 }}
              className="absolute left-[15%] top-[25%] w-12 h-12 rounded-full bg-[#E6F4EA] border border-[#A3E2B8] flex items-center justify-center text-[#137333] shadow-md cursor-pointer group"
              title="Water Supply & Pipe Leakages"
            >
              <div className="absolute inset-0 rounded-full bg-emerald-400/20 animate-pulse-ring" />
              <svg className="w-5 h-5 group-hover:scale-110 transition-transform duration-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22a7 7 0 0 0 7-7c0-4.3-7-11-7-11S5 10.7 5 15a7 7 0 0 0 7 7z" />
              </svg>
            </motion.div>

            {/* Road/Infrastructure Node */}
            <motion.div 
              whileHover={{ scale: 1.15 }}
              className="absolute left-[54%] top-[14%] w-12 h-12 rounded-full bg-[#E8F0FE] border border-[#ADC1F9] flex items-center justify-center text-[#1A73E8] shadow-md cursor-pointer group"
              title="Roads, Potholes & Infrastructure"
            >
              <div className="absolute inset-0 rounded-full bg-blue-400/20 animate-pulse-ring" />
              <svg className="w-5 h-5 group-hover:scale-110 transition-transform duration-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="M9 3v18" />
                <path d="M15 3v18" />
                <path d="M3 9h18" />
                <path d="M3 15h18" />
              </svg>
            </motion.div>

            {/* Garbage/Trash Node */}
            <motion.div 
              whileHover={{ scale: 1.15 }}
              className="absolute right-[14%] top-[28%] w-12 h-12 rounded-full bg-[#E6F4F8] border border-[#A2D2DF] flex items-center justify-center text-[#007A87] shadow-md cursor-pointer group"
              title="Sanitation & Waste Disposal"
            >
              <div className="absolute inset-0 rounded-full bg-teal-400/20 animate-pulse-ring" />
              <svg className="w-5 h-5 group-hover:scale-110 transition-transform duration-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </motion.div>

            {/* National Emblem Medallion */}
            <div className="absolute top-[32%] left-[43%] w-16 h-16 bg-white/95 border border-slate-250 rounded-full flex flex-col items-center justify-center shadow-lg z-10 p-1">
              {/* Lion Capital Silhouette */}
              <svg className="w-9 h-9" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M50,15 C45,15 42,18 42,22 C42,25 45,28 47,30 C43,32 40,36 40,42 C40,46 42,48 44,50 C41,53 38,58 38,64 C38,69 41,72 45,74 L45,82 L55,82 L55,74 C59,72 62,69 62,64 C62,58 59,53 56,50 C58,48 60,46 60,42 C60,36 57,32 53,30 C55,28 58,25 58,22 C58,18 55,15 50,15 Z" fill="#C5A059" />
                <circle cx="50" cy="88" r="4" fill="#000080" />
                <line x1="40" x2="60" y1="88" y2="88" stroke="#000080" strokeWidth="2" />
              </svg>
              <span className="text-[7px] font-extrabold text-[#000080] tracking-tight uppercase leading-none mt-0.5">सत्यमेव जयते</span>
            </div>

          </div>

          {/* Saffron/Green Floating Hand Holding Smartphone Mockup */}
          <motion.div 
            initial={{ opacity: 0, x: 40, y: 40 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ type: "spring", stiffness: 60, damping: 15, delay: 0.4 }}
            className="absolute bottom-2 right-4 w-[210px] h-[415px] bg-slate-900 rounded-[36px] p-2.5 shadow-2xl z-20 border-4 border-slate-800/90 flex flex-col justify-between animate-float overflow-hidden"
          >
            {/* Glossy overlay sheen */}
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent pointer-events-none rounded-[32px] z-30" />

            {/* Smartphone screen contents */}
            <div className="bg-slate-50 w-full h-full rounded-[26px] overflow-hidden flex flex-col justify-between text-slate-800 font-sans relative">
              
              {/* Dynamic Island / Camera Notch */}
              <div className="absolute top-1 left-1/2 -translate-x-1/2 w-16 h-3.5 bg-black rounded-full z-40 flex items-center justify-between px-2 text-[6px] text-white/40 font-mono">
                <span>5:01</span>
                <span className="w-1 h-1 bg-[#138808] rounded-full"></span>
              </div>

              {/* Status bar top */}
              <div className="h-6 flex items-end justify-between px-4 text-[6.5px] font-bold text-slate-400 tracking-wide select-none">
                <span>Dwarka Sector 4</span>
                <div className="flex items-center gap-1">
                  <span>5G</span>
                  <span className="w-2.5 h-1.5 bg-slate-400 rounded-xs inline-block"></span>
                </div>
              </div>

              {/* App Content */}
              <div className="flex-1 px-3.5 pt-3 space-y-3.5">
                {/* Logo Area */}
                <div className="text-center">
                  <div className="inline-flex items-center gap-1">
                    <span className="font-black text-[13px] tracking-tight text-[#000080]">JANMITRA</span>
                    <span className="bg-[#FF9933]/15 text-[#E65100] text-[6px] font-black px-1 py-0.2 rounded">GOI</span>
                  </div>
                  <p className="text-[6.5px] font-extrabold text-slate-400 uppercase tracking-widest mt-0.2">Report. Track. Resolve.</p>
                </div>

                {/* Dashboard grid mock buttons (2x2 grid) */}
                <div className="grid grid-cols-2 gap-2 pb-1">
                  
                  {/* Card 1 */}
                  <div className="bg-emerald-50 border border-emerald-100/80 rounded-xl p-2 flex flex-col items-center justify-center text-center shadow-xs">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 mb-1">
                      <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </div>
                    <span className="text-[7.5px] font-black text-slate-900 leading-none">Report Issue</span>
                  </div>

                  {/* Card 2 */}
                  <div className="bg-orange-50 border border-orange-100/80 rounded-xl p-2 flex flex-col items-center justify-center text-center shadow-xs">
                    <div className="w-5 h-5 rounded-full bg-orange-100 flex items-center justify-center text-[#FF671F] mb-1">
                      <svg className="w-2.5 h-2.5 animate-pulse" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                    </div>
                    <span className="text-[7.5px] font-black text-slate-900 leading-none">Track Status</span>
                  </div>

                  {/* Card 3 */}
                  <div className="bg-blue-50 border border-blue-100/80 rounded-xl p-2 flex flex-col items-center justify-center text-center shadow-xs">
                    <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 mb-1">
                      <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      </svg>
                    </div>
                    <span className="text-[7.5px] font-black text-slate-900 leading-none">View Updates</span>
                  </div>

                  {/* Card 4 */}
                  <div className="bg-purple-50 border border-purple-100/80 rounded-xl p-2 flex flex-col items-center justify-center text-center shadow-xs">
                    <div className="w-5 h-5 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 mb-1">
                      <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                    </div>
                    <span className="text-[7.5px] font-black text-slate-900 leading-none">Feedback</span>
                  </div>

                </div>

                {/* Micro illustration inside phone */}
                <div className="border-t border-slate-150 pt-2.5 flex flex-col items-center text-center space-y-1">
                  <svg className="w-14 h-7 text-slate-300" viewBox="0 0 100 50">
                    <rect x="10" y="35" width="80" height="15" fill="currentColor" rx="1" />
                    <circle cx="50" cy="25" r="15" fill="currentColor" />
                    <line x1="50" y1="10" x2="50" y2="25" stroke="currentColor" />
                  </svg>
                  <p className="text-[6.5px] font-black text-slate-500 uppercase tracking-widest leading-none">
                    Building better communities together.
                  </p>
                </div>

              </div>

              {/* Home indicator bar inside phone */}
              <div className="h-4 flex items-center justify-center pb-1">
                <div className="w-16 h-1 bg-slate-300 rounded-full" />
              </div>

            </div>
          </motion.div>

        </div>

      </main>

      {/* Bottom Footer */}
      <footer className="max-w-7xl mx-auto w-full border-t border-slate-200/85 pt-6 text-center text-[10px] text-slate-400 font-bold uppercase tracking-widest z-10 flex flex-col sm:flex-row justify-between items-center gap-3 select-none">
        <span>{t('ministryFooter')}</span>
        <span>© 2026 JanMitra AI. All Security Clearance Active.</span>
      </footer>
    </div>
  );
}

