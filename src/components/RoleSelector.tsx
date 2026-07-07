import React, { useState } from 'react';
import { UserRole } from '../types';
import { User, Shield, Briefcase, Menu, X, Lock, Unlock, KeyRound, AlertTriangle, Languages } from 'lucide-react';
import { useLanguage } from '../lib/translations';

interface RoleSelectorProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  userName: string;
  onLockPortal?: () => void;
}

export default function RoleSelector({ currentRole, onRoleChange, userName, onLockPortal }: RoleSelectorProps) {
  const { language, setLanguage, t } = useLanguage();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [pendingRole, setPendingRole] = useState<UserRole | null>(null);
  const [passwordValue, setPasswordValue] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  
  // Keep track of unlocked roles for the active session (resets on refresh for clean evaluation testing)
  const [unlockedRoles, setUnlockedRoles] = useState<{ [key in UserRole]?: boolean }>({
    citizen: true
  });

  const roles: { type: UserRole; label: string; icon: any; desc: string }[] = [
    {
      type: 'citizen',
      label: t('citizenPortal'),
      icon: User,
      desc: t('citizenPortalDesc')
    },
    {
      type: 'official',
      label: t('officialPortal'),
      icon: Shield,
      desc: t('officialPortalDesc')
    },
    {
      type: 'representative',
      label: t('representativePortal'),
      icon: Briefcase,
      desc: t('representativePortalDesc')
    }
  ];

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingRole) return;

    const trimmedPassword = passwordValue.trim();
    setIsAuthenticating(true);
    setPasswordError('');

    try {
      const response = await fetch('/api/authenticate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: pendingRole,
          password: trimmedPassword
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setUnlockedRoles((prev) => ({ ...prev, [pendingRole]: true }));
        onRoleChange(pendingRole);
        setShowPasswordModal(false);
        setPendingRole(null);
      } else {
        setPasswordError(data.error || t('incorrectKey'));
      }
    } catch (err) {
      setPasswordError('Server connection error. Please try again.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const lockRole = (role: UserRole) => {
    setUnlockedRoles((prev) => ({ ...prev, [role]: false }));
    onRoleChange('citizen');
  };

  // Dynamic dashboard branding colorschemes relevant to each Indian Government Portal role
  const themes = {
    citizen: {
      sidebarBg: 'bg-[#180A00]', // Deep saffron/bronze charcoal
      sidebarBorder: 'border-[#3D1A00]',
      innerBg: 'bg-[#291200]',
      innerBorder: 'border-[#4A2000]',
      hoverBg: 'hover:bg-[#3D1A00]/70',
      activeBg: 'bg-gradient-to-r from-[#FF9933] to-[#FF671F] shadow-lg shadow-orange-500/20',
      textAccent: 'text-[#FF9933]',
    },
    official: {
      sidebarBg: 'bg-[#031505]', // Deep forest/emerald green
      sidebarBorder: 'border-[#0A300C]',
      innerBg: 'bg-[#07240A]',
      innerBorder: 'border-[#115415]',
      hoverBg: 'hover:bg-[#115415]/70',
      activeBg: 'bg-gradient-to-r from-[#138808] to-[#0d5f05] shadow-lg shadow-emerald-500/20',
      textAccent: 'text-[#138808]',
    },
    representative: {
      sidebarBg: 'bg-[#03091B]', // Deep Ashoka Navy Blue
      sidebarBorder: 'border-[#0B1E43]',
      innerBg: 'bg-[#061233]',
      innerBorder: 'border-[#112A66]',
      hoverBg: 'hover:bg-[#112A66]/70',
      activeBg: 'bg-gradient-to-r from-[#134074] to-[#000080] shadow-lg shadow-blue-500/20',
      textAccent: 'text-[#3B82F6]',
    }
  };

  const currentTheme = themes[currentRole] || themes.citizen;

  return (
    <>
      <aside className={`w-full md:w-64 ${currentTheme.sidebarBg} flex flex-col flex-shrink-0 border-r ${currentTheme.sidebarBorder} text-white font-sans relative transition-all duration-300`}>
        {/* Tricolor Ribbon on top of sidebar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#FF9933] via-white to-[#138808]" />

        {/* Brand & Mobile Toggle */}
        <div className="p-6 flex items-center justify-between md:justify-start gap-3">
          <div className="flex items-center gap-3">
            {/* Elegant mini National Emblem representation */}
            <div className="w-9 h-9 bg-white border border-slate-300 rounded-full flex items-center justify-center shadow-xs relative overflow-hidden group">
              <svg className="w-7 h-7" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="50" cy="50" r="45" stroke="#D97706" strokeWidth="2.5" />
                <circle cx="50" cy="50" r="35" stroke="#000080" strokeWidth="1.5" />
                <circle cx="50" cy="50" r="14" stroke="#000080" strokeWidth="2" />
                {[...Array(12)].map((_, i) => (
                  <line
                    key={i}
                    x1="50"
                    y1="50"
                    x2={50 + 14 * Math.cos((i * 30 * Math.PI) / 180)}
                    y2={50 + 14 * Math.sin((i * 30 * Math.PI) / 180)}
                    stroke="#000080"
                    strokeWidth="1.5"
                  />
                ))}
              </svg>
            </div>
            <div>
              <h1 className="text-white font-black text-sm tracking-tight font-display uppercase text-[#FF9933]">JANMITRA</h1>
              <p className="text-[8px] font-bold text-slate-300 uppercase tracking-widest leading-none">Public Grievance Portal</p>
            </div>
          </div>
          
          {/* Mobile menu toggle */}
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden text-slate-300 hover:text-white focus:outline-none transition-colors"
            aria-label="Toggle Menu"
          >
            {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* Global Language Toggle inside the Sidebar */}
        <div className="px-6 pb-2">
          <div className={`flex items-center justify-between ${currentTheme.innerBg} border ${currentTheme.innerBorder} rounded-xl p-2 text-xs transition-all duration-300`}>
            <span className="flex items-center gap-1.5 text-slate-400 font-bold px-1 text-[10px] uppercase">
              <Languages size={12} className={currentTheme.textAccent} /> {language === 'en' ? 'Lang' : 'भाषा'}
            </span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as any)}
              className={`${currentTheme.sidebarBg} text-white border ${currentTheme.innerBorder} rounded-lg px-2 py-1 text-xs font-bold focus:outline-none focus:border-[#FF9933] cursor-pointer transition-all duration-300`}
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
        </div>

        {/* Navigation list */}
        <nav className={`flex-1 px-4 mt-4 space-y-2 ${isMobileMenuOpen ? 'block' : 'hidden md:block'}`}>
          <p className="text-[10px] font-bold text-[#8ea8c3] uppercase tracking-widest px-4 mb-2">
            {language === 'en' ? 'Active Portal' : 'सक्रिय पोर्टल'}
          </p>
          {roles.filter((r) => r.type === currentRole).map((r) => {
            const Icon = r.icon;
            const isActive = currentRole === r.type;
            const isUnlocked = unlockedRoles[r.type] === true;
            
            const activeColorClass = currentTheme.activeBg;

            return (
              <div key={r.type} className="relative group">
                <button
                  onClick={() => {
                    if (r.type === 'citizen' || isUnlocked) {
                      onRoleChange(r.type);
                      setIsMobileMenuOpen(false);
                    } else {
                      setPendingRole(r.type);
                      setPasswordValue('');
                      setPasswordError('');
                      setShowPasswordModal(true);
                    }
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 text-sm font-semibold transition-all duration-200 rounded-xl text-left cursor-pointer ${
                    isActive
                      ? `text-white ${activeColorClass} pr-10`
                      : `text-slate-300 hover:text-white ${currentTheme.hoverBg}`
                  }`}
                  title={r.desc}
                >
                  <div className="flex items-center gap-3">
                    <Icon size={18} className={isActive ? 'text-white' : 'text-slate-400'} />
                    <span>{r.label}</span>
                  </div>

                  {/* Icon status tags for role gate visualization */}
                  {!isActive && r.type !== 'citizen' && !isUnlocked && (
                    <Lock size={13} className="text-slate-500 group-hover:text-slate-300 transition-colors" />
                  )}
                  {!isActive && r.type !== 'citizen' && isUnlocked && (
                    <Unlock size={13} className="text-emerald-400" title="Unlocked" />
                  )}
                </button>

                {/* Instant Secure Lock button for evaluation */}
                {isActive && r.type !== 'citizen' && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      lockRole(r.type);
                    }}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-200 hover:text-white ${currentTheme.hoverBg} rounded-lg transition-all cursor-pointer`}
                    title={t('lockPortalTitle')}
                  >
                    <Lock size={13} />
                  </button>
                )}
              </div>
            );
          })}

          {onLockPortal && (
            <div className={`pt-4 border-t ${currentTheme.sidebarBorder} mt-4`}>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onLockPortal();
                }}
                className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold ${currentTheme.innerBg} hover:${currentTheme.innerBg}/80 text-slate-300 hover:text-white rounded-xl border ${currentTheme.sidebarBorder} transition-all cursor-pointer focus:outline-none`}
              >
                <Lock size={12} className="text-[#FF9933]" />
                <span>{t('lockSignOut')}</span>
              </button>
            </div>
          )}
        </nav>


      </aside>

      {/* Password Verification Modal Gate */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs font-sans">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            
            {/* Header */}
            <div className="p-6 pb-4 flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-orange-50 border border-orange-100 text-[#FF671F] rounded-full flex items-center justify-center mb-3 shadow-xs">
                <Lock size={20} className="animate-pulse" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 font-display">{t('secureAuthRequired')}</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {t('secureAuthDesc')} <span className="text-[#000080] font-bold">{pendingRole === 'official' ? t('officialPortal') : t('representativePortal')}</span>.
              </p>
            </div>

            {/* Input Form */}
            <form onSubmit={handlePasswordSubmit} className="p-6 pt-0 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  {t('accessKey')}
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={passwordValue}
                    onChange={(e) => {
                      setPasswordValue(e.target.value);
                      setPasswordError('');
                    }}
                    placeholder="••••••••"
                    disabled={isAuthenticating}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-[#000080] focus:ring-1 focus:ring-[#000080] placeholder-slate-400 transition-all font-mono"
                    autoFocus
                  />
                  <KeyRound size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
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

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPendingRole(null);
                  }}
                  disabled={isAuthenticating}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 disabled:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer border border-slate-200"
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
                    t('unlockProceed')
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
