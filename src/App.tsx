import React, { useState, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { 
  EXPERIMENTS_CATALOG, 
  YEMENI_UNIVERSITIES 
} from './data/curriculumData';
import { 
  AcademicYear, 
  Experiment, 
  OscilloscopeState, 
  MultimeterState, 
  PowerSupplyState,
  UniversityInfo 
} from './types/mechatronics';

import { Oscilloscope } from './components/Oscilloscope';
import { DigitalMultimeter } from './components/DigitalMultimeter';
import { DCPowerSupply } from './components/DCPowerSupply';
import { InteractiveBreadboard } from './components/InteractiveBreadboard';
import { PIDControlLab } from './components/PIDControlLab';
import { RoboticArmLab } from './components/RoboticArmLab';
import { PLCLadderLab } from './components/PLCLadderLab';
import { PneumaticsLab } from './components/PneumaticsLab';
import { ArduinoSimulator } from './components/ArduinoSimulator';
import { ScienceCalculators } from './components/ScienceCalculators';
import { AILabAdvisorModal } from './components/AILabAdvisorModal';
import { LabReportModal } from './components/LabReportModal';
import { VoltmeterSimulator } from './components/VoltmeterSimulator';
import { CircuitWizardLab } from './components/CircuitWizardLab';
import { RoverSimulatorLab } from './components/RoverSimulatorLab';
import { EngineerFactoryLab } from './components/EngineerFactoryLab';

import { StudentAuthModal } from './components/StudentAuthModal';
import { OwnerPortalPage } from './components/OwnerPortalPage';
import { OwnerAdminModal } from './components/OwnerAdminModal';
import { LandingLoginPage, WhatsAppIcon } from './components/LandingLoginPage';
import { PWAInstallButton } from './components/PWAInstallButton';
import { StudentDashboard, LabTabId } from './components/StudentDashboard';
import { MechatronicsAcademicMap } from './components/MechatronicsAcademicMap';
import { PlatformFooter } from './components/PlatformFooter';
import { authStorage } from './services/authStorage';
import { supabasePlatformService } from './services/supabasePlatformService';
import { isAdminPortalContext } from './utils/portalRouting';
import { resolveInitialTabFromPath, applyRouteSeoMetadata } from './utils/seoManager';

import { 
  Cpu, 
  Activity, 
  Bot, 
  FileText, 
  HelpCircle, 
  Wind, 
  Calculator, 
  Sliders, 
  Layers, 
  CheckCircle2, 
  BookOpen, 
  GraduationCap, 
  Sparkles, 
  Zap, 
  Play, 
  RotateCcw,
  Gauge,
  Compass,
  ArrowRight,
  ShieldCheck,
  User,
  LogIn,
  LogOut,
  KeyRound,
  Menu,
  X,
  SlidersHorizontal,
  ChevronDown,
  Sun,
  Moon,
  FilePlus,
  FolderOpen,
  Trash2,
  Printer,
  Wrench
} from 'lucide-react';
import { useAppTheme } from './services/themeStorage';

export default function App() {
  const [forceBrowseSite, setForceBrowseSite] = useState<boolean>(false);
  const adminPortalActive = isAdminPortalContext() && !forceBrowseSite;

  React.useEffect(() => {
    if (adminPortalActive && typeof document !== 'undefined') {
      document.title = 'بوابة المالك | المختبرات والمعامل الذكيه – engaseel-lab.online';
    }
  }, [adminPortalActive]);

  if (adminPortalActive) {
    return <OwnerPortalPage onBrowseSite={() => setForceBrowseSite(true)} />;
  }

  return (
    <StudentLabApp
      onReturnToAdminPortal={
        isAdminPortalContext() ? () => setForceBrowseSite(false) : undefined
      }
    />
  );
}

interface StudentLabAppProps {
  onReturnToAdminPortal?: () => void;
}

function StudentLabApp({ onReturnToAdminPortal }: StudentLabAppProps) {
  // Theme (Day Mode default)
  const { isDark, toggleTheme } = useAppTheme();
  // Main Menu Drawer / File Menu Toggle (works on both desktop & mobile)
  const [mainMenuOpen, setMainMenuOpen] = useState<boolean>(false);
  // Selected University & Academic Year
  const [selectedUniv, setSelectedUniv] = useState<UniversityInfo>(YEMENI_UNIVERSITIES[0]);
  const [selectedYear, setSelectedYear] = useState<AcademicYear | 'all'>('all');

  // Active Main Navigation Tab (Resolved from SEO path or defaults to Student Dashboard)
  const [activeTab, setActiveTab] = useState<LabTabId>(() => resolveInitialTabFromPath());

  // Currently Selected Experiment
  const [currentExp, setCurrentExp] = useState<Experiment>(EXPERIMENTS_CATALOG[0]);

  // Floating / Docked Lab Instruments
  const [showOscilloscope, setShowOscilloscope] = useState<boolean>(false);
  const [showMultimeter, setShowMultimeter] = useState<boolean>(false);
  const [showPowerSupply, setShowPowerSupply] = useState<boolean>(false);

  // Modals
  const [showAIAdvisor, setShowAIAdvisor] = useState<boolean>(false);
  const [aiAdvisorInitialPrompt, setAiAdvisorInitialPrompt] = useState<string>('');
  const [showReportModal, setShowReportModal] = useState<boolean>(false);

  // Instruments Live States
  const [scopeState, setScopeState] = useState<OscilloscopeState>({
    enabled: true,
    timePerDiv: 5,
    voltsPerDivCH1: 2,
    voltsPerDivCH2: 2,
    yPosCH1: 0,
    yPosCH2: 0,
    ch1Enabled: true,
    ch2Enabled: true,
    run: true,
    frequencyCH1: 50,
    vppCH1: 5.0,
    frequencyCH2: 100,
    vppCH2: 2.5,
    waveCH1: 'sine',
    waveCH2: 'square'
  });

  const [dmmState, setDmmState] = useState<MultimeterState>({
    enabled: true,
    mode: 'V_DC',
    value: 5.0,
    unit: 'V',
    probeRedConnectedTo: null,
    probeBlackConnectedTo: null,
    beep: false
  });

  const [powerState, setPowerState] = useState<PowerSupplyState>({
    enabled: true,
    setVoltage: 5.0,
    setCurrentLimit: 2.0,
    measuredVoltage: 5.0,
    measuredCurrent: 0.025
  });

  const handleProbeMeasurement = useCallback((v: number, i: number, _r: number) => {
    setPowerState(prev => {
      if (Math.abs(prev.measuredCurrent - i) < 0.0001 && Math.abs(prev.measuredVoltage - v) < 0.0001) {
        return prev;
      }
      return { ...prev, measuredVoltage: v, measuredCurrent: i };
    });
  }, []);

  const [currentUser, setCurrentUser] = useState(() => authStorage.getCurrentUser());
  const [isGuestPreview, setIsGuestPreview] = useState<boolean>(false);
  const [showStudentAuthModal, setShowStudentAuthModal] = useState<boolean>(false);
  const [showOwnerAdminModal, setShowOwnerAdminModal] = useState<boolean>(false);

  const [trialStatus, setTrialStatus] = useState(() => authStorage.getTrialStatus());

  // Sync dynamic SEO title, description, keywords, OpenGraph & canonical URL
  React.useEffect(() => {
    const isInsideLab = Boolean(currentUser || isGuestPreview);
    applyRouteSeoMetadata(activeTab, isInsideLab);
  }, [activeTab, currentUser, isGuestPreview]);

  // Active 24-hour trial usage interval timer (User requirement: exit immediately when expired)
  React.useEffect(() => {
    if (!currentUser && (isGuestPreview || trialStatus.isStarted)) {
      const timer = setInterval(() => {
        const updated = authStorage.recordTrialUsage(1);
        setTrialStatus(updated);
        // User rule: "وبعد انتهاء الوقت يقوم بالخروج مباشرة ويتم الدخول بكود تفعيل واشتراك"
        if (updated.isExpired) {
          setIsGuestPreview(false); // Force immediate exit out of the lab
          setShowStudentAuthModal(true); // Direct activation & subscription modal
        }
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [currentUser, isGuestPreview, trialStatus.isStarted]);

  const [customLessons, setCustomLessons] = useState<Experiment[]>(() => authStorage.getCustomLessons());

  // Merge custom lessons added by owner with default catalog
  const allCatalog = [...customLessons, ...EXPERIMENTS_CATALOG];
  const filteredExperiments = selectedYear === 'all' 
    ? allCatalog 
    : allCatalog.filter(e => e.year === selectedYear);

  const handleSelectExperiment = (exp: Experiment) => {
    setCurrentExp(exp);
    // Switch to corresponding interactive lab mode
    if (exp.mode === 'pid') setActiveTab('pid');
    else if (exp.mode === 'robotics') setActiveTab('robotics');
    else if (exp.mode === 'plc') setActiveTab('plc');
    else if (exp.mode === 'pneumatics') setActiveTab('pneumatics');
    else if (exp.mode === 'arduino') setActiveTab('arduino');
    else setActiveTab('circuit_wizard');
  };

  const handleCompleteExperiment = () => {
    const studentKey = currentUser?.id || 'guest_trial_student';
    supabasePlatformService
      .recordLabCompletion(studentKey, currentExp?.id || activeTab, currentUser?.phone)
      .catch(() => {});
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  // Render Landing / Login Gateway Screen before entering the Virtual Lab if not logged in
  if (!currentUser && !isGuestPreview) {
    return (
      <>
        <LandingLoginPage
          onSuccessLogin={(user) => {
            setCurrentUser(user);
          }}
          onGuestAccess={() => {
            const st = authStorage.getTrialStatus();
            if (st.isExpired) {
              setShowStudentAuthModal(true);
            } else {
              if (!st.isStarted) authStorage.startTrial();
              setIsGuestPreview(true);
            }
          }}
          onStartTrial={() => {
            const st = authStorage.startTrial();
            setTrialStatus(st);
            if (st.isExpired) {
              setShowStudentAuthModal(true);
            } else {
              setIsGuestPreview(true);
            }
          }}
        />
      </>
    );
  }

  return (
    <div
      onClick={() => {
        if (mainMenuOpen) setMainMenuOpen(false);
      }}
      className="min-h-screen bg-[#f4f7fb] dark:bg-[#040915] bg-blueprint-grid text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-[#0088ff] selection:text-white transition-colors"
    >
      {/* Top Engineering University Brand Bar */}
      <header className="bg-white/95 dark:bg-[#0a1329]/95 border-b border-blue-200 dark:border-[#00d2ff]/20 sticky top-0 z-40 backdrop-blur-md pt-safe shadow-sm dark:shadow-lg transition-colors">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 flex items-center justify-between gap-2">
          {/* Logo & Platform Title */}
          <div 
            className="flex items-center gap-2.5 min-w-0 select-none group"
            title="المختبرات والمعامل الذكيه في اليمن"
          >
            <div className="relative shrink-0">
              <img 
                src="/assets/aistudio/file_000000000d48821188133d620fdf63d2_8465ede0.png" 
                alt="شعار المختبرات والمعامل الذكيه في اليمن" 
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-blue-300 dark:border-[#00d2ff]/40 object-contain shadow-md shadow-blue-500/15 dark:shadow-[#0088ff]/30 group-hover:scale-105 group-hover:border-[#f59e0b] transition-all bg-white dark:bg-[#040915]/60"
              />
              <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#f59e0b] border-2 border-white dark:border-[#0a1329] flex items-center justify-center">
                <Sparkles className="w-2 h-2 text-[#040915]" />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-xs sm:text-base font-black tracking-tight text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                  <span>المختبرات والمعامل الذكيه</span>
                  <span className="text-[#d97706] dark:text-[#f59e0b]">في اليمن</span>
                </h1>
                <span className="px-2 py-0.2 rounded-full text-[9px] sm:text-[10px] font-bold bg-blue-50 dark:bg-[#00d2ff]/10 text-blue-700 dark:text-[#00d2ff] border border-blue-200 dark:border-[#00d2ff]/30 shrink-0">
                  جامعات اليمن
                </span>
              </div>
              <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 truncate hidden sm:block font-mono">
                Smart Laboratories &amp; Workshops in Yemen • Mechatronics Sim
              </p>
            </div>
          </div>

          {/* Lab Access Status, Theme Toggle & File-like Main Menu */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Day / Night Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 dark:bg-[#070e1e] dark:hover:bg-[#0f1d3d] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-[#00d2ff]/30 text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap"
              title={isDark ? 'تبديل إلى الوضع النهاري (الأساسي)' : 'تبديل إلى الوضع الليلي'}
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="hidden sm:inline">نهاري</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                  <span className="hidden sm:inline">ليلي</span>
                </>
              )}
            </button>

            {/* Free Trial Badge Status (if trial active & not signed in as full user) */}
            {!currentUser && trialStatus.isStarted && (
              <div 
                onClick={() => {
                  if (trialStatus.isExpired) setShowStudentAuthModal(true);
                }}
                className={`hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black border cursor-pointer transition ${
                  trialStatus.isExpired 
                    ? 'bg-rose-50 dark:bg-rose-950/80 border-rose-300 dark:border-rose-500/50 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900' 
                    : 'bg-amber-50 dark:bg-[#f59e0b]/15 border-amber-300 dark:border-[#f59e0b]/40 text-amber-800 dark:text-[#f59e0b] hover:bg-amber-100 dark:hover:bg-[#f59e0b]/25 shadow-xs'
                }`}
                title={trialStatus.isExpired ? 'انتهت فترة الدخول المجاني (24 ساعة)' : `ينتهي الدخول المجاني في: ${trialStatus.expiresAtFormatted || ''}`}
              >
                <Sparkles className="w-3.5 h-3.5 text-[#d97706] dark:text-[#f59e0b] animate-pulse shrink-0" />
                <span className="truncate">
                  {trialStatus.isExpired 
                    ? '⚠️ انتهت التجربة (24 ساعة)' 
                    : `⏱️ متبقي تجريبي 24س: ${formatSecondsToHM(trialStatus.remainingSeconds)}`}
                </span>
              </div>
            )}

            {/* Owner Panel Quick Switch (When logged in as Owner) */}
            {currentUser?.role === 'owner' && (
              <button
                type="button"
                onClick={() => {
                  if (onReturnToAdminPortal) onReturnToAdminPortal();
                  else setShowOwnerAdminModal(true);
                }}
                className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#040915] text-xs font-black flex items-center gap-1.5 shadow-sm transition whitespace-nowrap shrink-0"
                title="الانتقال إلى لوحة تحكم المالك وإدارة الخدمات وبوسترات التواصل الاجتماعي"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>لوحة المالك</span>
              </button>
            )}

            {/* User Account / Login Status */}
            {currentUser ? (
              <div className="flex items-center gap-1.5 bg-blue-50 dark:bg-[#0e2554] border border-blue-200 dark:border-[#00d2ff]/30 px-2.5 sm:px-3 py-1 rounded-xl text-xs shadow-xs">
                <User className="w-3.5 h-3.5 text-blue-600 dark:text-[#00d2ff] shrink-0" />
                <span className="font-bold text-slate-800 dark:text-slate-100 max-w-[90px] sm:max-w-[110px] truncate">{currentUser.name}</span>
                <span className="px-1.5 py-0.2 text-[9px] font-bold bg-amber-100 dark:bg-[#f59e0b]/20 text-amber-800 dark:text-[#f59e0b] rounded-md border border-amber-300 dark:border-[#f59e0b]/30 hidden xs:inline">
                  {currentUser.role === 'owner' ? 'المالك' : 'مُفعّل'}
                </span>
                <button
                  onClick={() => {
                    authStorage.setCurrentUser(null);
                    setCurrentUser(null);
                  }}
                  className="mr-0.5 p-1 hover:bg-rose-50 dark:hover:bg-[#162852] text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg transition"
                  title="تسجيل الخروج"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowStudentAuthModal(true)}
                className="px-2.5 sm:px-3 py-1.5 bg-gradient-to-r from-[#0088ff] to-[#0055ea] hover:from-[#0077ee] hover:to-[#0044cc] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-[#0088ff]/25 border border-[#00d2ff]/40 transition active:scale-95 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 text-cyan-200 dark:text-[#00d2ff]" />
                <span className="hidden sm:inline">تسجيل الدخول / تفعيل كود</span>
                <span className="sm:hidden">دخول</span>
              </button>
            )}

            {/* Quick WhatsApp Support Link */}
            <a
              href="https://wa.me/967785500075"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/40 text-emerald-700 dark:text-[#25D366] rounded-xl text-xs font-bold transition shadow-xs"
              title="تواصل مباشر عبر الواتساب: 785500075"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
              <span className="font-mono text-[11px]" dir="ltr">785500075</span>
            </a>

            {/* Desktop Quick Actions (lg+) */}
            <div className="hidden xl:flex items-center gap-1.5">
              <PWAInstallButton variant="primary" />

              {/* University Dropdown */}
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-[#070e1e] border border-slate-200 dark:border-[#00d2ff]/25 rounded-xl px-2.5 py-1.5 text-xs">
                <GraduationCap className="w-3.5 h-3.5 text-[#d97706] dark:text-[#f59e0b]" />
                <select
                  value={selectedUniv.id}
                  onChange={(e) => {
                    const u = YEMENI_UNIVERSITIES.find(x => x.id === e.target.value);
                    if (u) setSelectedUniv(u);
                  }}
                  className="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer max-w-[120px] truncate"
                >
                  {YEMENI_UNIVERSITIES.map(u => (
                    <option key={u.id} value={u.id} className="bg-white dark:bg-[#0a1329] text-slate-900 dark:text-white">
                      {u.nameAr}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => setShowAIAdvisor(true)}
                className="px-2.5 py-1.5 bg-gradient-to-r from-[#0088ff] to-[#00d2ff] hover:from-[#0077ee] hover:to-[#00bbee] text-white dark:text-[#040915] rounded-xl text-xs font-black flex items-center gap-1.5 transition shadow-md shadow-[#0088ff]/20"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>المشرف (AI)</span>
              </button>

              <button
                onClick={() => setShowReportModal(true)}
                className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 dark:bg-[#f59e0b]/15 dark:hover:bg-[#f59e0b]/25 text-amber-800 dark:text-[#f59e0b] border border-amber-300 dark:border-[#f59e0b]/40 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>تقرير (PDF)</span>
              </button>
            </div>

            {/* File-Style Main Menu Button (القائمة الرئيسية - Works on Desktop & Mobile) */}
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMainMenuOpen((prev) => !prev);
                }}
                className={`px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-black flex items-center gap-1.5 transition shadow-xs whitespace-nowrap ${
                  mainMenuOpen
                    ? 'bg-[#0055ea] text-white border-[#0055ea]'
                    : 'bg-blue-50 hover:bg-blue-100 dark:bg-[#070e1e] dark:hover:bg-[#0f1d3d] text-blue-800 dark:text-[#00d2ff] border-blue-200 dark:border-[#00d2ff]/30'
                }`}
                aria-label="القائمة الرئيسية"
                aria-expanded={mainMenuOpen}
              >
                {mainMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                <span>القائمة الرئيسية</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${mainMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* File-Like Main Menu Dropdown Panel */}
              {mainMenuOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute left-0 top-full mt-2 w-72 sm:w-80 bg-white dark:bg-[#0a1329] border border-slate-200 dark:border-[#00d2ff]/35 rounded-2xl shadow-2xl p-2 z-50 text-xs text-slate-800 dark:text-slate-100 divide-y divide-slate-100 dark:divide-slate-800 max-h-[82vh] overflow-y-auto"
                >
                  {/* Section 1: File / Project Actions */}
                  <div className="pb-2 space-y-1">
                    <div className="px-2.5 py-1 text-[10px] font-black text-blue-700 dark:text-[#00d2ff] flex items-center justify-between">
                      <span>ملف ومشاريع المختبر (File)</span>
                      <span className="font-mono text-slate-400">Ctrl+N</span>
                    </div>
                    <button
                      onClick={() => {
                        setActiveTab('circuit_wizard');
                        setMainMenuOpen(false);
                        setTimeout(() => {
                          window.dispatchEvent(new CustomEvent('cw-menu-action', { detail: 'new' }));
                        }, 60);
                      }}
                      className="w-full text-right px-2.5 py-2 rounded-xl hover:bg-blue-50 dark:hover:bg-[#0e2554] flex items-center justify-between font-bold text-slate-800 dark:text-slate-100 transition"
                    >
                      <span className="flex items-center gap-2">
                        <FilePlus className="w-4 h-4 text-blue-600 dark:text-[#00d2ff]" />
                        <span>مشروع جديد (New Project)</span>
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">Ctrl+N</span>
                    </button>
                    <button
                      onClick={() => {
                        setActiveTab('circuit_wizard');
                        setMainMenuOpen(false);
                        setTimeout(() => {
                          window.dispatchEvent(new CustomEvent('cw-menu-action', { detail: 'open_samples' }));
                        }, 60);
                      }}
                      className="w-full text-right px-2.5 py-2 rounded-xl hover:bg-blue-50 dark:hover:bg-[#0e2554] flex items-center justify-between font-medium transition"
                    >
                      <span className="flex items-center gap-2">
                        <FolderOpen className="w-4 h-4 text-amber-600 dark:text-[#f59e0b]" />
                        <span>فتح نماذج الدوائر الجاهزة (Open)</span>
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">Ctrl+O</span>
                    </button>
                    <button
                      onClick={() => {
                        setActiveTab('circuit_wizard');
                        setMainMenuOpen(false);
                        setTimeout(() => {
                          window.dispatchEvent(new CustomEvent('cw-menu-action', { detail: 'save' }));
                        }, 60);
                      }}
                      className="w-full text-right px-2.5 py-2 rounded-xl hover:bg-blue-50 dark:hover:bg-[#0e2554] flex items-center justify-between font-medium transition"
                    >
                      <span className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>حفظ المشروع بصيغة cwz (Save)</span>
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">Ctrl+S</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowReportModal(true);
                        setMainMenuOpen(false);
                      }}
                      className="w-full text-right px-2.5 py-2 rounded-xl hover:bg-amber-50 dark:hover:bg-[#f59e0b]/15 flex items-center justify-between font-medium transition"
                    >
                      <span className="flex items-center gap-2">
                        <Printer className="w-4 h-4 text-amber-600 dark:text-[#f59e0b]" />
                        <span>تصدير التقرير المعملي الرسمي (PDF)</span>
                      </span>
                    </button>
                  </div>

                  {/* Section 2: Quick Lab Switching */}
                  <div className="py-2 space-y-1">
                    <div className="px-2.5 py-1 text-[10px] font-black text-blue-700 dark:text-[#00d2ff]">
                      الانتقال السريع بين المختبرات
                    </div>
                    <div className="grid grid-cols-2 gap-1 px-1">
                      {[
                        { id: 'dashboard', label: '🏠 لوحة الطالب والمكتبة' },
                        { id: 'circuit_wizard', label: '🔬 المختبر الواقعي' },
                        { id: 'workbench', label: '⚡ لوحة التجارب' },
                        { id: 'voltmeter', label: '📟 الفولتميتر والأوميتر' },
                        { id: 'curriculum', label: '📚 فهرس المنهج' },
                        { id: 'pid', label: '🎛️ تحكم PID' },
                        { id: 'robotics', label: '🦾 الذراع الروبوتي' },
                        { id: 'rover_3d', label: '🚗 محاكي الروبوت 3D' },
                        { id: 'engineer_factory', label: '🛠️ مصنع المهندس الذكي' },
                        { id: 'plc', label: '🏭 معمل PLC' },
                        { id: 'pneumatics', label: '💨 نيوماتيك' },
                        { id: 'arduino', label: '🔌 أردوينو Uno' },
                        { id: 'calculators', label: '🧮 الحاسبات' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => {
                            setActiveTab(tab.id as typeof activeTab);
                            setMainMenuOpen(false);
                          }}
                          className={`text-right px-2 py-1.5 rounded-lg text-[11px] font-bold transition truncate ${
                            activeTab === tab.id
                              ? 'bg-[#0055ea] text-white'
                              : 'hover:bg-slate-100 dark:hover:bg-[#0e2554] text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Section 3: Instruments & AI & University */}
                  <div className="py-2 space-y-1.5">
                    <div className="px-2.5 py-0.5 text-[10px] font-black text-blue-700 dark:text-[#00d2ff] flex items-center gap-1">
                      <Wrench className="w-3 h-3" />
                      <span>أجهزة القياس والأدوات المساعدة</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1 px-1">
                      <button
                        onClick={() => setShowOscilloscope((v) => !v)}
                        className={`py-1.5 px-1 rounded-lg text-[10px] font-bold border transition ${
                          showOscilloscope
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 dark:bg-[#070e1e] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        الراسم Scope
                      </button>
                      <button
                        onClick={() => setShowMultimeter((v) => !v)}
                        className={`py-1.5 px-1 rounded-lg text-[10px] font-bold border transition ${
                          showMultimeter
                            ? 'bg-amber-500 text-slate-950 border-amber-500'
                            : 'bg-slate-50 dark:bg-[#070e1e] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        أفوميتر Ω
                      </button>
                      <button
                        onClick={() => setShowPowerSupply((v) => !v)}
                        className={`py-1.5 px-1 rounded-lg text-[10px] font-bold border transition ${
                          showPowerSupply
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-slate-50 dark:bg-[#070e1e] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        قدرة DC
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        setShowAIAdvisor(true);
                        setMainMenuOpen(false);
                      }}
                      className="w-full py-2 px-3 bg-gradient-to-r from-[#0088ff] to-[#0055ea] text-white rounded-xl font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
                    >
                      <Bot className="w-4 h-4" />
                      <span>استشارة المشرف المعملي الذكي (AI)</span>
                    </button>

                    <div className="bg-slate-50 dark:bg-[#070e1e] border border-slate-200 dark:border-[#00d2ff]/20 rounded-xl p-2 flex items-center justify-between gap-2">
                      <span className="text-slate-600 dark:text-slate-400 font-bold flex items-center gap-1 shrink-0">
                        <GraduationCap className="w-3.5 h-3.5 text-[#d97706] dark:text-[#f59e0b]" />
                        <span>الجامعة:</span>
                      </span>
                      <select
                        value={selectedUniv.id}
                        onChange={(e) => {
                          const u = YEMENI_UNIVERSITIES.find(x => x.id === e.target.value);
                          if (u) setSelectedUniv(u);
                        }}
                        className="bg-white dark:bg-[#040915] text-slate-900 dark:text-white font-semibold rounded-lg px-2 py-1 text-[11px] border border-slate-300 dark:border-slate-700 focus:outline-none max-w-[165px]"
                      >
                        {YEMENI_UNIVERSITIES.map(u => (
                          <option key={u.id} value={u.id}>
                            {u.nameAr}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="pt-0.5">
                      <PWAInstallButton variant="primary" />
                    </div>
                  </div>

                  {/* Section 4: Theme, Owner & Account Exit */}
                  <div className="pt-2 space-y-1">
                    {currentUser?.role === 'owner' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMainMenuOpen(false);
                          if (onReturnToAdminPortal) onReturnToAdminPortal();
                          else setShowOwnerAdminModal(true);
                        }}
                        className="w-full text-right px-2.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 flex items-center gap-2 font-black transition"
                      >
                        <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>فتح لوحة تحكم المالك والترويج</span>
                      </button>
                    )}

                    <button
                      onClick={toggleTheme}
                      className="w-full text-right px-2.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#0e2554] flex items-center justify-between font-bold transition"
                    >
                      <span className="flex items-center gap-2">
                        {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-600" />}
                        <span>{isDark ? 'تفعيل الوضع النهاري (الأساسي)' : 'تفعيل الوضع الليلي'}</span>
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {isDark ? 'ليلي' : 'نهاري'}
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        if (currentUser) {
                          authStorage.setCurrentUser(null);
                          setCurrentUser(null);
                        } else {
                          setIsGuestPreview(false);
                        }
                        setMainMenuOpen(false);
                      }}
                      className="w-full text-right px-2.5 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-400 flex items-center gap-2 font-bold transition"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{currentUser ? 'تسجيل الخروج' : 'العودة لصفحة البداية'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Academic Years (Shown for Curriculum) & Quick Instruments Bar */}
        {(activeTab === 'curriculum' || showOscilloscope || showMultimeter || showPowerSupply) && (
          <div className="border-t border-slate-200 dark:border-[#00d2ff]/20 bg-slate-50/95 dark:bg-[#060c1d]/90 px-2 sm:px-4 backdrop-blur-md">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between py-1.5 gap-2 text-xs">
              {/* Academic Years Filter - Scrollable chips */}
              {activeTab === 'curriculum' && (
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
                  <span className="text-slate-600 dark:text-slate-400 font-semibold ml-1 shrink-0 text-[11px]">السنوات الهندسية:</span>
                  <button
                    onClick={() => setSelectedYear('all')}
                    className={`px-2.5 py-1 rounded-lg transition font-medium shrink-0 text-xs ${
                      selectedYear === 'all'
                        ? 'bg-gradient-to-r from-[#0088ff] to-[#0055ea] text-white font-bold ring-1 ring-[#00d2ff] shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-[#0a1329]'
                    }`}
                  >
                    الكل
                  </button>
                  {([1, 2, 3, 4, 5] as const).map(yr => (
                    <button
                      key={yr}
                      onClick={() => setSelectedYear(yr)}
                      className={`px-2 py-1 rounded-lg transition font-medium whitespace-nowrap shrink-0 text-xs ${
                        selectedYear === yr
                          ? 'bg-gradient-to-r from-[#0088ff] to-[#0055ea] text-white font-bold ring-1 ring-[#00d2ff] shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-[#0a1329]'
                      }`}
                    >
                      {yr === 1 && 'س1 تأسيس كهربائي'}
                      {yr === 2 && 'س2 دوائر وإلكترونيات'}
                      {yr === 3 && 'س3 مشغلات وحساسات'}
                      {yr === 4 && 'س4 تحكم كلاسيكي وPLC'}
                      {yr === 5 && 'س5 روبوتات ومشاريع'}
                    </button>
                  ))}
                </div>
              )}

              {/* Quick Floating Instruments Toggle Drawer */}
              <div className="flex items-center gap-1 bg-white dark:bg-[#0a1329] p-1 rounded-xl border border-blue-200 dark:border-[#00d2ff]/30 text-[11px] overflow-x-auto no-scrollbar shrink-0 shadow-2xs">
                <span className="text-blue-700 dark:text-[#00d2ff] px-1 font-semibold shrink-0 hidden sm:inline">أجهزة القياس:</span>
                <button
                  onClick={() => setShowOscilloscope(!showOscilloscope)}
                  className={`px-2 py-1 rounded-lg transition font-medium shrink-0 ${
                    showOscilloscope ? 'bg-emerald-600 text-white font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  الراسم (Scope)
                </button>
                <button
                  onClick={() => setShowMultimeter(!showMultimeter)}
                  className={`px-2 py-1 rounded-lg transition font-medium shrink-0 flex items-center gap-1 ${
                    showMultimeter ? 'bg-[#f59e0b] text-[#040915] font-black shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                  title="أداة قياس المقاومة وفحص الدوائر المفتوحة والأفوميتر"
                >
                  <span>أوميتر وملتيميتر (DMM / Ω)</span>
                </button>
                <button
                  onClick={() => setShowPowerSupply(!showPowerSupply)}
                  className={`px-2 py-1 rounded-lg transition font-medium shrink-0 ${
                    showPowerSupply ? 'bg-rose-600 text-white font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  مجهز القدرة (DC)
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Lab Mode Tabs Navigation - Clean Concise Labels */}
      <div className="bg-white dark:bg-[#070e1e] border-b border-slate-200 dark:border-[#00d2ff]/20 px-2 sm:px-4 sticky top-[57px] sm:top-[61px] z-30 transition-colors">
        <div className="max-w-7xl mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar py-2 text-xs">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 font-bold ${
              activeTab === 'dashboard'
                ? 'bg-[#0055ea] text-white shadow-sm'
                : 'text-blue-700 dark:text-[#00d2ff] hover:bg-blue-50 dark:hover:bg-[#0e2554]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>الرئيسية</span>
          </button>

          <button
            onClick={() => setActiveTab('academic_map')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 font-bold ${
              activeTab === 'academic_map'
                ? 'bg-[#0055ea] text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0a1329]'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-cyan-600 dark:text-[#00d2ff] shrink-0" />
            <span>خريطة الميكاترونكس</span>
          </button>

          <button
            onClick={() => setActiveTab('circuit_wizard')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 font-bold ${
              activeTab === 'circuit_wizard'
                ? 'bg-[#0055ea] text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0a1329]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>المختبر الواقعي</span>
          </button>

          <button
            onClick={() => setActiveTab('workbench')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 font-bold ${
              activeTab === 'workbench'
                ? 'bg-[#0055ea] text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0a1329]'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-blue-600 dark:text-[#00d2ff] shrink-0" />
            <span>لوحة التجارب</span>
          </button>

          <button
            onClick={() => setActiveTab('voltmeter')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 font-bold ${
              activeTab === 'voltmeter'
                ? 'bg-amber-500 text-[#040915] shadow-sm font-black'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0a1329]'
            }`}
          >
            <Gauge className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>الفولتميتر والأوميتر</span>
          </button>

          <button
            onClick={() => setActiveTab('pid')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 font-bold ${
              activeTab === 'pid'
                ? 'bg-[#0055ea] text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0a1329]'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 text-blue-600 dark:text-[#00d2ff] shrink-0" />
            <span>تحكم PID</span>
          </button>

          <button
            onClick={() => setActiveTab('robotics')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 font-bold ${
              activeTab === 'robotics'
                ? 'bg-[#0055ea] text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0a1329]'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-amber-600 dark:text-[#f59e0b] shrink-0" />
            <span>الذراع الروبوتي</span>
          </button>

          <button
            onClick={() => setActiveTab('rover_3d')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 font-bold ${
              activeTab === 'rover_3d'
                ? 'bg-[#0055ea] text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0a1329]'
            }`}
          >
            <Bot className="w-3.5 h-3.5 text-blue-600 dark:text-[#00d2ff] shrink-0" />
            <span>محاكي الروبوت 3D</span>
          </button>

          <button
            onClick={() => setActiveTab('engineer_factory')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 font-bold ${
              activeTab === 'engineer_factory'
                ? 'bg-[#0b826a] text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0a1329]'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>مصنع المهندس الذكي</span>
          </button>

          <button
            onClick={() => setActiveTab('plc')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 font-bold ${
              activeTab === 'plc'
                ? 'bg-[#0055ea] text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0a1329]'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 text-blue-600 dark:text-[#00d2ff] shrink-0" />
            <span>معمل PLC</span>
          </button>

          <button
            onClick={() => setActiveTab('pneumatics')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 font-bold ${
              activeTab === 'pneumatics'
                ? 'bg-[#0055ea] text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0a1329]'
            }`}
          >
            <Wind className="w-3.5 h-3.5 text-blue-600 dark:text-[#00d2ff] shrink-0" />
            <span>النيوماتيك</span>
          </button>

          <button
            onClick={() => setActiveTab('arduino')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 font-bold ${
              activeTab === 'arduino'
                ? 'bg-[#0055ea] text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0a1329]'
            }`}
          >
            <Code2Icon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>أردوينو Uno</span>
          </button>

          <button
            onClick={() => setActiveTab('curriculum')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 font-bold ${
              activeTab === 'curriculum'
                ? 'bg-[#0055ea] text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0a1329]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-[#f59e0b] shrink-0" />
            <span>فهرس التجارب</span>
          </button>

          <button
            onClick={() => setActiveTab('calculators')}
            className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 font-bold ${
              activeTab === 'calculators'
                ? 'bg-[#0055ea] text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0a1329]'
            }`}
          >
            <Calculator className="w-3.5 h-3.5 text-amber-600 dark:text-[#f59e0b] shrink-0" />
            <span>الحاسبات</span>
          </button>
        </div>
      </div>

      {/* Main Content Area with Strict Subscription / Trial Protection */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-1.5 sm:p-4 space-y-4 sm:space-y-6">
        {!authStorage.canAccessProtectedContent(currentUser, trialStatus, isGuestPreview) ? (
          <div className="glass-panel rounded-3xl p-8 max-w-xl mx-auto my-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center mx-auto text-amber-500">
              <KeyRound className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              المحتوى محمي للمشتركين فقط
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              لا يمكن عرض المختبرات أو المكتبة والمراجع إلا لحساب مشترك ومفعّل، أو ضمن فترة التجربة المجانية النشطة لمدة 24 ساعة.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
              <button
                type="button"
                onClick={() => setShowStudentAuthModal(true)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0088ff] to-[#0055ea] text-white text-xs font-black shadow-lg"
              >
                إدخال كود التفعيل الآن
              </button>
              <a
                href="https://wa.me/967785500075"
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-xl bg-[#25D366] text-[#040915] text-xs font-black"
              >
                طلب كود عبر واتساب (785500075)
              </a>
            </div>
          </div>
        ) : (
          <>
        {/* Floating/Docked Instruments Drawer if enabled */}
        {(showOscilloscope || showMultimeter || showPowerSupply) && (
          <div className="bg-white/95 dark:bg-[#0a1329]/95 border-2 border-blue-200 dark:border-[#00d2ff]/40 rounded-3xl p-4 shadow-xl flex flex-col gap-4 backdrop-blur-md">
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-[#00d2ff]/20 pb-2">
              <span className="font-bold text-xs text-blue-700 dark:text-[#00d2ff] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#d97706] dark:text-[#f59e0b]" />
                محطة أجهزة القياس والتغذية المعملية المتصلة (Docked Laboratory Instrumentation)
              </span>
              <button
                onClick={() => {
                  setShowOscilloscope(false);
                  setShowMultimeter(false);
                  setShowPowerSupply(false);
                }}
                className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#040915] border border-slate-200 dark:border-slate-700 transition font-bold"
              >
                إغلاق الأجهزة ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
              {showPowerSupply && (
                <DCPowerSupply
                  state={powerState}
                  onChange={(s) => setPowerState(prev => ({ ...prev, ...s }))}
                />
              )}

              {showMultimeter && (
                <div className={showPowerSupply ? "lg:col-span-2" : "lg:col-span-3"}>
                  <DigitalMultimeter
                    state={dmmState}
                    onChange={(s) => setDmmState(prev => ({ ...prev, ...s }))}
                    measuredVoltage={powerState.enabled ? powerState.setVoltage : 0}
                    measuredCurrent={powerState.enabled ? powerState.measuredCurrent : 0}
                    measuredResistance={330}
                  />
                </div>
              )}

              {showOscilloscope && (
                <div className="lg:col-span-3">
                  <Oscilloscope
                    state={scopeState}
                    onChange={(s) => setScopeState(prev => ({ ...prev, ...s }))}
                    sourceSignal={{
                      ch1Amp: powerState.enabled ? powerState.setVoltage : 0,
                      ch1Freq: 50,
                      ch2Amp: 2.5,
                      ch2Freq: 100
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Quick Back-to-Home Wayfinding Strip inside any Lab */}
        {activeTab !== 'dashboard' && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#0a1329] border border-slate-200 dark:border-slate-800 rounded-2xl px-3.5 py-2 text-xs shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className="inline-flex items-center gap-1.5 text-blue-700 dark:text-[#00d2ff] hover:underline font-black"
            >
              <ArrowRight className="w-4 h-4 shrink-0" />
              <span>العودة للوحة الرئيسية (الخدمات والأدوات والمكتبة)</span>
            </button>

            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={() => setShowOscilloscope((v) => !v)}
                className={`px-2.5 py-1 rounded-lg font-bold transition ${
                  showOscilloscope
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-[#060c1d] text-slate-700 dark:text-slate-300'
                }`}
              >
                الراسم Scope
              </button>
              <button
                type="button"
                onClick={() => setShowMultimeter((v) => !v)}
                className={`px-2.5 py-1 rounded-lg font-bold transition ${
                  showMultimeter
                    ? 'bg-amber-500 text-[#040915]'
                    : 'bg-slate-100 dark:bg-[#060c1d] text-slate-700 dark:text-slate-300'
                }`}
              >
                أفوميتر Ω
              </button>
              <button
                type="button"
                onClick={() => setShowPowerSupply((v) => !v)}
                className={`px-2.5 py-1 rounded-lg font-bold transition ${
                  showPowerSupply
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-100 dark:bg-[#060c1d] text-slate-700 dark:text-slate-300'
                }`}
              >
                قدرة DC
              </button>
            </div>
          </div>
        )}

        {/* Tab 0: Student Dashboard (Stats + Square Services + Square Tools + Square Library) */}
        {activeTab === 'dashboard' && (
          <StudentDashboard
            currentUser={currentUser}
            trialStatus={trialStatus}
            onEnterLab={(tabId) => setActiveTab(tabId)}
            onOpenActivationModal={() => setShowStudentAuthModal(true)}
            showOscilloscope={showOscilloscope}
            showMultimeter={showMultimeter}
            showPowerSupply={showPowerSupply}
            onToggleOscilloscope={() => {
              setShowOscilloscope((prev) => {
                if (!prev) window.scrollTo({ top: 0, behavior: 'smooth' });
                return !prev;
              });
            }}
            onToggleMultimeter={() => {
              setShowMultimeter((prev) => {
                if (!prev) window.scrollTo({ top: 0, behavior: 'smooth' });
                return !prev;
              });
            }}
            onTogglePowerSupply={() => {
              setShowPowerSupply((prev) => {
                if (!prev) window.scrollTo({ top: 0, behavior: 'smooth' });
                return !prev;
              });
            }}
            onOpenAIAdvisor={() => setShowAIAdvisor(true)}
            onOpenReportModal={() => setShowReportModal(true)}
          />
        )}

        {/* Tab 0.5: Mechatronics Academic Map (Interactive Inside Site for Subscribers / Active Trial) */}
        {activeTab === 'academic_map' && (
          <MechatronicsAcademicMap
            universityName={selectedUniv.nameAr}
            onOpenAIAdvisor={(promptText) => {
              setAiAdvisorInitialPrompt(promptText);
              setShowAIAdvisor(true);
            }}
          />
        )}

        {/* Tab 1: Curriculum Experiments Catalog */}
        {activeTab === 'curriculum' && (
          <div className="space-y-6">
            {/* Banner */}
            <div className="bg-gradient-to-r from-white via-blue-50/70 to-amber-50/50 dark:from-[#0a1838] dark:via-[#060e22] dark:to-[#0d214a] border border-blue-200 dark:border-[#00d2ff]/30 rounded-3xl p-6 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-4 shadow-lg">
              <div className="space-y-2 z-10">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-[#f59e0b]/15 text-amber-800 dark:text-[#fbbf24] border border-amber-300 dark:border-[#f59e0b]/40">
                  <Sparkles className="w-3.5 h-3.5 text-[#d97706] dark:text-[#fbbf24]" />
                  منهاج هندسة الميكاترونكس المعتمد في كليات الهندسة باليمن
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                  معمل التجارب العملية لجميع السنوات الدراسية (السنة 1 إلى 5)
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                  صُمم هذا المعمل لتمكين طلاب الميكاترونكس في كليات الهندسة باليمن ({selectedUniv.nameAr} وغيرها) من محاكاة وتطبيق الدروس العلمية والنظرية واقعياً على مدار سنوات الدراسة، من الدوائر التأسيسية حتى الروبوتات والـ PLC ومشاريع الطاقة الشمسية وحلول المياه.
                </p>
              </div>

              <div className="flex flex-col gap-2 z-10 shrink-0">
                <button
                  onClick={() => setShowAIAdvisor(true)}
                  className="px-4 py-2.5 bg-gradient-to-r from-[#0088ff] to-[#0055ea] hover:from-[#0070d6] hover:to-[#0040b0] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition shadow-lg shadow-[#0088ff]/25 ring-1 ring-[#00d2ff]/40"
                >
                  <Bot className="w-4 h-4 text-[#fbbf24]" />
                  <span>اسأل المعلم الافتراضي الذكي</span>
                </button>
              </div>
            </div>

            {/* Experiment Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredExperiments.map(exp => (
                <div
                  key={exp.id}
                  className="bg-white dark:bg-[#0a1329]/90 border border-slate-200 dark:border-[#00d2ff]/20 hover:border-blue-500 dark:hover:border-[#00d2ff] rounded-2xl p-5 flex flex-col justify-between gap-4 transition shadow-sm hover:shadow-md dark:shadow-lg dark:hover:shadow-[#00d2ff]/10 group"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-amber-100 dark:bg-[#f59e0b]/15 text-amber-800 dark:text-[#fbbf24] border border-amber-300 dark:border-[#f59e0b]/30">
                        {exp.levelBadge}
                      </span>
                      <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        مستوى: {exp.difficulty}
                      </span>
                    </div>

                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-[#00d2ff] transition">
                      {exp.title}
                    </h3>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {exp.titleEn}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {exp.theory}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      <span>النمط:</span>
                      <span className="text-blue-700 dark:text-[#00d2ff] font-bold">{exp.mode.toUpperCase()}</span>
                    </div>

                    <button
                      onClick={() => handleSelectExperiment(exp)}
                      className="px-3.5 py-1.5 bg-blue-50 dark:bg-[#0e2554] hover:bg-gradient-to-r hover:from-[#0088ff] hover:to-[#0055ea] text-blue-700 dark:text-[#00d2ff] hover:text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs border border-blue-200 dark:border-[#00d2ff]/30"
                    >
                      <span>دخول وتطبيق المعمل</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: Free Workbench & Breadboard */}
        {activeTab === 'workbench' && (
          <div className="space-y-4">
            {/* Active Experiment Header bar if working on a specific experiment */}
            {currentExp && (
              <div className="bg-white dark:bg-[#0a1329] border border-blue-200 dark:border-[#00d2ff]/30 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs shadow-sm">
                <div>
                  <span className="text-amber-700 dark:text-[#fbbf24] font-bold text-[11px] block">{currentExp.levelBadge}</span>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">{currentExp.title}</h3>
                  <span className="text-slate-500 dark:text-slate-400 font-mono">{currentExp.titleEn}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCompleteExperiment}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-md"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تحقيق نتائج التجربة بنجاح</span>
                  </button>
                  <button
                    onClick={() => setShowReportModal(true)}
                    className="px-3 py-1.5 bg-gradient-to-r from-[#0088ff] to-[#0055ea] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    <FileText className="w-4 h-4" />
                    <span>توليد التقرير المعملي</span>
                  </button>
                </div>
              </div>
            )}

            <InteractiveBreadboard
              supplyVoltage={powerState.setVoltage}
              isSupplyOn={powerState.enabled}
              onProbeMeasurement={handleProbeMeasurement}
            />

            {/* Experiment Step-by-Step Procedure Accordion */}
            {currentExp && (
              <div className="bg-white dark:bg-[#0a1329] border border-slate-200 dark:border-[#00d2ff]/30 rounded-2xl p-5 space-y-4 text-xs shadow-sm">
                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm border-r-4 border-[#0088ff] dark:border-[#00d2ff] pr-2">
                  خطوات العمل المعملي والتوصيل القياسي:
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {currentExp.steps.map((st, idx) => (
                    <div key={idx} className="bg-slate-50 dark:bg-[#060c1d] p-3 rounded-xl border border-slate-200 dark:border-slate-800/80 flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-[#0088ff]/30 text-blue-700 dark:text-[#00d2ff] font-mono font-bold flex items-center justify-center shrink-0 text-[11px] border border-blue-300 dark:border-[#00d2ff]/40">
                        {idx + 1}
                      </span>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{st}</p>
                    </div>
                  ))}
                </div>

                {/* Theoretical Equations */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                  <span className="font-bold text-amber-700 dark:text-[#fbbf24] block mb-2">القوانين الرياضية الحاكمة:</span>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    {currentExp.equations.map((eq, i) => (
                      <div key={i} className="bg-slate-50 dark:bg-[#060c1d] p-2.5 rounded-xl border border-blue-200 dark:border-[#00d2ff]/20 text-center space-y-1">
                        <span className="text-[11px] text-blue-700 dark:text-[#00d2ff] font-bold block">{eq.name}</span>
                        <code className="text-xs font-mono text-emerald-700 dark:text-emerald-400 block bg-white dark:bg-[#040915] p-1 rounded border border-slate-200 dark:border-slate-800">{eq.formula}</code>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block">{eq.explanation}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab: Full Circuit Wizard Laboratory */}
        {activeTab === 'circuit_wizard' && <CircuitWizardLab />}

        {/* Tab: Dedicated Voltmeter & Multimeter Laboratory */}
        {activeTab === 'voltmeter' && <VoltmeterSimulator />}

        {/* Tab: PID Control Systems Lab */}
        {activeTab === 'pid' && <PIDControlLab />}

        {/* Tab 4: Robotics Manipulator Lab */}
        {activeTab === 'robotics' && <RoboticArmLab />}

        {/* Tab 4.5: 3D RoverKit Autonomous Simulator */}
        {activeTab === 'rover_3d' && <RoverSimulatorLab currentUser={currentUser} />}

        {/* Tab 4.6: Smart Engineer Factory (10-Step 3D Kit Workbench) */}
        {activeTab === 'engineer_factory' && <EngineerFactoryLab currentUser={currentUser} />}

        {/* Tab 5: Industrial PLC Ladder Lab */}
        {activeTab === 'plc' && <PLCLadderLab />}

        {/* Tab 6: Electro-Pneumatics Lab */}
        {activeTab === 'pneumatics' && <PneumaticsLab />}

        {/* Tab 7: Arduino Uno Microcontroller Lab */}
        {activeTab === 'arduino' && <ArduinoSimulator />}

        {/* Tab 8: Science Engineering Calculations Suite */}
        {activeTab === 'calculators' && <ScienceCalculators />}
          </>
        )}
      </main>

      {/* AI Lab Advisor Modal */}
      <AILabAdvisorModal
        isOpen={showAIAdvisor}
        onClose={() => {
          setShowAIAdvisor(false);
          setAiAdvisorInitialPrompt('');
        }}
        currentExperiment={currentExp}
        universityName={selectedUniv.nameAr}
        academicYear={currentExp ? currentExp.year : 1}
        initialPrompt={aiAdvisorInitialPrompt}
      />

      {/* Official Lab Report Modal */}
      {currentExp && (
        <LabReportModal
          isOpen={showReportModal}
          onClose={() => setShowReportModal(false)}
          experiment={currentExp}
          university={selectedUniv}
        />
      )}

      {/* Student Login & Account Activation Modal */}
      <StudentAuthModal
        isOpen={showStudentAuthModal}
        onClose={() => setShowStudentAuthModal(false)}
        onSuccess={(user) => {
          setCurrentUser(user);
        }}
      />

      {/* Owner Control Panel Modal (Accessible when Owner is browsing the main site) */}
      {currentUser?.role === 'owner' && (
        <OwnerAdminModal
          isOpen={showOwnerAdminModal}
          onClose={() => setShowOwnerAdminModal(false)}
          onBrowseSite={() => setShowOwnerAdminModal(false)}
          onLessonAdded={(lesson) => setCustomLessons((prev) => [lesson, ...prev])}
        />
      )}

      {/* Trial Expired Overlay Modal */}
      {!currentUser && trialStatus.isStarted && trialStatus.isExpired && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 dark:bg-[#040915]/95 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0a1329] border-2 border-[#f59e0b]/60 rounded-3xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl animate-in zoom-in-95 text-slate-900 dark:text-slate-100 ring-1 ring-[#00d2ff]/30">
            <div className="w-16 h-16 bg-amber-100 dark:bg-[#f59e0b]/20 border border-[#f59e0b]/40 rounded-2xl flex items-center justify-center mx-auto text-amber-600 dark:text-[#fbbf24] shadow-lg shadow-[#f59e0b]/20">
              <Sparkles className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                انتهت فترة الدخول المجاني (24 ساعة كاملة)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                انتهت الـ 24 ساعة المحددة للدخول المجاني من بداية استخدامك لمنصة المختبرات والمعامل الذكيه في اليمن.
                {trialStatus.expiresAtFormatted && (
                  <span className="block mt-1 text-amber-700 dark:text-[#fbbf24] font-semibold">
                    انتهت الصلاحية في: {trialStatus.expiresAtFormatted}
                  </span>
                )}
                للمتابعة والاستمرار في استخدام معامل المنهاج، يتطلب الدخول بكود تفعيل واشتراك.
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-[#060c1d] p-3.5 rounded-2xl border border-blue-200 dark:border-[#00d2ff]/30 text-right text-xs space-y-1.5">
              <div className="font-bold text-amber-700 dark:text-[#fbbf24] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-[#00d2ff] shrink-0" />
                <span>كيفية الاستمرار والتفعيل الفوري؟</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                يرجى التواصل مع إدارة المنصة للحصول على كود التفعيل عبر الواتساب/الهاتف: <strong className="text-blue-700 dark:text-[#00d2ff] text-xs font-mono font-bold">785500075</strong>
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => setShowStudentAuthModal(true)}
                className="w-full py-3 bg-gradient-to-r from-[#0088ff] to-[#0055ea] hover:from-[#0070d6] hover:to-[#0040b0] text-white font-bold text-xs rounded-xl shadow-lg shadow-[#0088ff]/30 transition active:scale-95 flex items-center justify-center gap-2 ring-1 ring-[#00d2ff]"
              >
                <KeyRound className="w-4 h-4 text-[#fbbf24]" />
                <span>إدخال كود التفعيل والاشتراك الآن</span>
              </button>

              <button
                onClick={() => {
                  setIsGuestPreview(false);
                }}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 dark:bg-[#0e2554] dark:hover:bg-[#153472] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-medium text-xs rounded-xl transition border border-slate-200 dark:border-[#00d2ff]/20"
              >
                الخروج لصفحة الدخول الرئيسية
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <PlatformFooter />
    </div>
  );
}

function formatSecondsToHM(totalSec: number): string {
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  if (hours > 0) {
    return `${hours} ساعة و ${minutes} دقيقة`;
  }
  if (minutes > 0) {
    return `${minutes} دقيقة و ${seconds} ثانية`;
  }
  return `${seconds} ثانية`;
}

function Code2Icon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  );
}
