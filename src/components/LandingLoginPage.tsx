import React, { useState, useEffect } from 'react';
import { 
  LogIn, 
  KeyRound, 
  Phone, 
  User, 
  Lock, 
  GraduationCap, 
  CheckCircle2, 
  AlertCircle, 
  Cpu, 
  Zap, 
  Bot, 
  Activity, 
  Sparkles,
  Eye,
  EyeOff,
  ArrowLeft,
  Layers,
  MessageCircle,
  Clock,
  Sun,
  Moon,
  ShieldCheck
} from 'lucide-react';
import { authStorage } from '../services/authStorage';
import { AcademicYear, StudentUser } from '../types/mechatronics';
import { YEMENI_UNIVERSITIES } from '../data/curriculumData';
import { useAppTheme } from '../services/themeStorage';
import { PlatformFooter } from './PlatformFooter';
import { PreLoginServicesShowcase } from './PreLoginServicesShowcase';
import { MechatronicsAcademicMap } from './MechatronicsAcademicMap';
import { validateActivationCode } from '../data/activationCodes';

interface LandingLoginPageProps {
  onSuccessLogin: (user: StudentUser) => void;
  onGuestAccess: () => void;
  onStartTrial?: () => void;
}

export const LandingLoginPage: React.FC<LandingLoginPageProps> = ({
  onSuccessLogin,
  onGuestAccess,
  onStartTrial
}) => {
  const [activeTab, setActiveTab] = useState<'login' | 'activate'>('login');
  const [trialStatus, setTrialStatus] = useState(() => authStorage.getTrialStatus());
  const [logoSrc, setLogoSrc] = useState<string>('/assets/aistudio/file_000000000d48821188133d620fdf63d2_8465ede0.png');
  const { isDark, toggleTheme } = useAppTheme();

  useEffect(() => {
    const timer = setInterval(() => {
      setTrialStatus(authStorage.getTrialStatus());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Sign In Form State
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isSubmittingLogin, setIsSubmittingLogin] = useState(false);
  const [loginFeedback, setLoginFeedback] = useState<{ success: boolean; msg: string } | null>(null);

  // Activate / Register Form State
  const [actName, setActName] = useState('');
  const [actPhone, setActPhone] = useState('');
  const [actPassword, setActPassword] = useState('');
  const [actUniv, setActUniv] = useState('جامعة صنعاء');
  const [actLevel, setActLevel] = useState<AcademicYear>(1);
  const [actPackage, setActPackage] = useState<'term1' | 'term2' | 'annual'>('annual');
  const [actCode, setActCode] = useState('');
  const [showActivationInput, setShowActivationInput] = useState(false);
  const [isSubmittingAct, setIsSubmittingAct] = useState(false);
  const [actFeedback, setActFeedback] = useState<{ success: boolean; msg: string } | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginFeedback(null);

    if (!loginPhone.trim() || !loginPassword.trim()) {
      setLoginFeedback({ success: false, msg: 'يرجى كتابة رقم الهاتف وكلمة السر الخاصة بك' });
      return;
    }

    setIsSubmittingLogin(true);
    try {
      const res = await authStorage.loginUserAsync(loginPhone, loginPassword);
      if (res.success && res.user) {
        setLoginFeedback({ success: true, msg: 'تم تسجيل الدخول بنجاح!' });
        setTimeout(() => {
          onSuccessLogin(res.user!);
        }, 400);
      } else {
        setLoginFeedback({ success: false, msg: res.message || 'رقم الهاتف أو كلمة السر غير صحيحة' });
      }
    } catch {
      setLoginFeedback({ success: false, msg: 'حدث خطأ في الاتصال بالنظام' });
    } finally {
      setIsSubmittingLogin(false);
    }
  };

  const handleActivateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActFeedback(null);

    if (!actName.trim() || !actPhone.trim()) {
      setActFeedback({ success: false, msg: 'يرجى ملء الاسم ورقم الهاتف' });
      return;
    }

    if (actPassword.trim().length < 4) {
      setActFeedback({ success: false, msg: 'يرجى تعيين كلمة سر لا تقل عن 4 أحرف أو أرقام للدخول لحسابك لاحقاً' });
      return;
    }

    const pkgNames = {
      term1: 'باقة ترم أول (5000 ريال يمني)',
      term2: 'باقة ترم ثاني (5000 ريال يمني)',
      annual: 'باقة سنوية شاملة (8000 ريال يمني)'
    };

    if (!showActivationInput) {
      setIsSubmittingAct(true);
      try {
        await authStorage.registerUserAsync({
          name: actName,
          phone: actPhone,
          password: actPassword.trim(),
          university: actUniv,
          academicYear: actLevel,
          isAcademySubscriber: true,
        });

        const text = `مرحباً، أرغب بالاشتراك في منصة المختبرات الذكية للميكاترونكس.\nالاسم: ${actName}\nرقم الهاتف: ${actPhone}\nالجامعة: ${actUniv} - المستوى ${actLevel}\nالباقة: ${pkgNames[actPackage]}\nأرجو تزويدي بكود التفعيل.`;
        window.open(`https://wa.me/967785500075?text=${encodeURIComponent(text)}`, '_blank');

        setShowActivationInput(true);
        setActFeedback({
          success: true,
          msg: 'تم إرسال طلب الاشتراك إلى الرقم 785500075 عبر واتساب بنجاح! يرجى إدخال كود التفعيل المستلم أدناه والدخول.'
        });
      } catch (err: any) {
        setActFeedback({ success: false, msg: err.message || 'حدث خطأ أثناء إنشاء الحساب' });
      } finally {
        setIsSubmittingAct(false);
      }
    } else {
      if (!actCode.trim()) {
        setActFeedback({ success: false, msg: 'يرجى إدخال كود التفعيل المرسل عبر واتساب 785500075' });
        return;
      }

      setIsSubmittingAct(true);
      try {
        const valRes = validateActivationCode(actCode, actPackage);
        if (!valRes.valid) {
          setActFeedback({ success: false, msg: valRes.message });
          setIsSubmittingAct(false);
          return;
        }

        const res = await authStorage.activateAndRegisterStudentAsync({
          name: actName,
          phone: actPhone,
          password: actPassword.trim(),
          activationCode: actCode,
          university: actUniv,
          academicYear: actLevel,
          packageType: actPackage,
        });

        if (res.success && res.user) {
          setActFeedback({ success: true, msg: 'تم تفعيل الحساب بنجاح! جاري الدخول إلى المختبر...' });
          setTimeout(() => {
            onSuccessLogin(res.user!);
          }, 500);
        } else {
          setActFeedback({ success: false, msg: res.message || 'كود التفعيل غير صالح' });
        }
      } catch (err: any) {
        setActFeedback({ success: false, msg: err.message || 'حدث خطأ أثناء تفعيل الكود' });
      } finally {
        setIsSubmittingAct(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] dark:bg-[#040915] bg-blueprint-grid text-slate-900 dark:text-slate-100 flex flex-col justify-between selection:bg-[#0088ff] selection:text-white relative overflow-x-hidden font-sans transition-colors">
      
      {/* Top Header - Precision Responsive Layout (Zero Mobile Overflow) */}
      <header className="sticky top-0 z-30 w-full bg-white dark:bg-[#0a1329] border-b border-blue-200 dark:border-[#00d2ff]/20 shadow-sm dark:shadow-lg px-3 sm:px-6 py-2.5 sm:py-3.5 transition-colors">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          
          {/* Brand & Logo Section */}
          <div 
            className="flex items-center gap-2 sm:gap-3 select-none group min-w-0"
            title="المختبرات والمعامل الذكيه في اليمن"
          >
            <div className="relative shrink-0">
              <img 
                src={logoSrc} 
                alt="شعار المختبرات والمعامل الذكيه في اليمن" 
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full shadow-md shadow-blue-500/20 dark:shadow-[#0088ff]/30 border border-blue-300 dark:border-[#00d2ff]/40 object-contain bg-white dark:bg-[#040915]/80 group-hover:scale-105 group-hover:border-[#f59e0b] transition-all"
                onError={() => {
                  if (logoSrc !== '/logo.png') setLogoSrc('/logo.png');
                }}
              />
              <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#f59e0b] border-2 border-white dark:border-[#040915] flex items-center justify-center">
                <Sparkles className="w-2 h-2 text-[#040915]" />
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-xs sm:text-base font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-1 truncate">
                  <span>المختبرات والمعامل الذكيه</span>
                  <span className="text-[#d97706] dark:text-[#f59e0b]">في اليمن</span>
                </h1>
                <span className="hidden xs:inline-block text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-blue-50 dark:bg-[#00d2ff]/10 text-blue-700 dark:text-[#00d2ff] border border-blue-200 dark:border-[#00d2ff]/30 shrink-0">
                  جامعات اليمن
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tracking-wide hidden sm:block truncate">
                Smart Laboratories &amp; Workshops in Yemen • Mechatronics Sim
              </p>
            </div>
          </div>

          {/* Right Action Chips (Responsive & Compact on Mobile) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Day/Night Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center gap-1 px-2 py-1.5 bg-slate-100 hover:bg-blue-50 dark:bg-[#070e1e] dark:hover:bg-[#0f1d3d] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-[#00d2ff]/30 rounded-xl text-[11px] sm:text-xs font-bold transition whitespace-nowrap"
              title={isDark ? 'الوضع النهاري (الأساسي)' : 'الوضع الليلي (اختياري)'}
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-blue-700" />}
              <span className="hidden sm:inline">{isDark ? 'نهاري' : 'ليلي'}</span>
            </button>

            {/* WhatsApp Direct Header Icon Link */}
            <a
              href="https://wa.me/967785500075"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 bg-emerald-50 dark:bg-[#25D366]/15 hover:bg-emerald-100 dark:hover:bg-[#25D366]/25 border border-emerald-300 dark:border-[#25D366]/40 text-emerald-700 dark:text-[#25D366] rounded-xl transition shadow-xs group flex items-center justify-center"
              title="تواصل مباشر عبر الواتساب"
            >
              <WhatsAppIcon className="w-4 h-4 text-[#25D366] group-hover:scale-110 transition-transform shrink-0" />
            </a>

            {/* Free Trial Button */}
            <button
              onClick={() => {
                authStorage.startTrial();
                if (onStartTrial) onStartTrial();
                else onGuestAccess();
              }}
              className="flex items-center gap-1 sm:gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 bg-gradient-to-r from-[#f59e0b] via-[#fbbf24] to-[#f59e0b] hover:from-[#d97706] hover:to-[#f59e0b] text-[#040915] rounded-xl text-[11px] sm:text-xs font-black shadow-md shadow-[#f59e0b]/25 transition active:scale-95 border border-[#fbbf24]/50 whitespace-nowrap"
            >
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#040915] shrink-0" />
              <span className="sm:hidden">تجربة 24h 🚀</span>
              <span className="hidden sm:inline">🚀 تجربة مجانية (24 ساعة)</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-10 w-full z-10 pb-32 sm:pb-16">
        
        {/* MOBILE VIEW (< lg) */}
        <div className="lg:hidden space-y-5">
          
          {/* Mobile Hero Header */}
          <div className="flex flex-col items-center text-center p-4 bg-gradient-to-b from-white via-blue-50/60 to-white dark:from-[#0a1838]/90 dark:via-[#060e22]/90 dark:to-[#0a1838]/90 border border-blue-200 dark:border-[#00d2ff]/30 rounded-3xl shadow-lg relative overflow-hidden">
            {/* Glowing Emblem Image */}
            <div className="relative mb-3">
              <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-[#00d2ff] via-[#0088ff] to-[#f59e0b] opacity-75 ring-2 ring-blue-400/40" />
              <img 
                src={logoSrc} 
                alt="شعار المختبرات والمعامل الذكيه في اليمن" 
                className="relative w-28 h-28 object-contain rounded-full bg-white p-0.5 shadow-md"
                onError={() => {
                  if (logoSrc !== '/logo.png') setLogoSrc('/logo.png');
                }}
              />
            </div>

            <div className="space-y-1.5 max-w-md">
              <h2 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                المختبرات والمعامل الذكيه <span className="text-[#d97706] dark:text-[#f59e0b]">في اليمن</span>
              </h2>
              <p className="text-xs text-blue-700 dark:text-[#00d2ff] font-bold">
                منصة المحاكاة الأولى لمهندسي الميكاترونكس في اليمن
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium leading-relaxed pt-1">
                منصة محاكاة هندسية ذكية شاملة ومتقدمة لتحليل الدوائر الإلكترونية، أنظمة التحكم الآلي PID، الروبوتات الصناعية، والنيوماتيك بكل احترافية.
              </p>
            </div>
          </div>

          {/* Auth Card (Rendered immediately on mobile) */}
          <AuthCard
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            trialStatus={trialStatus}
            onStartTrial={onStartTrial}
            onGuestAccess={onGuestAccess}
            onSuccessLogin={onSuccessLogin}
            loginPhone={loginPhone}
            setLoginPhone={setLoginPhone}
            loginPassword={loginPassword}
            setLoginPassword={setLoginPassword}
            handleLoginSubmit={handleLoginSubmit}
            isSubmittingLogin={isSubmittingLogin}
            loginFeedback={loginFeedback}
            actName={actName}
            setActName={setActName}
            actPhone={actPhone}
            setActPhone={setActPhone}
            actPassword={actPassword}
            setActPassword={setActPassword}
            actUniv={actUniv}
            setActUniv={setActUniv}
            actLevel={actLevel}
            setActLevel={setActLevel}
            actPackage={actPackage}
            setActPackage={setActPackage}
            actCode={actCode}
            setActCode={setActCode}
            showActivationInput={showActivationInput}
            handleActivateSubmit={handleActivateSubmit}
            isSubmittingAct={isSubmittingAct}
            actFeedback={actFeedback}
          />

        </div>

        {/* DESKTOP VIEW (lg+): Two Column Grid */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Column: Brand Hero & Presentation */}
          <div className="lg:col-span-6 space-y-6 text-right">
            
            {/* Official Badge Card */}
            <div className="flex items-center gap-5 p-5 bg-gradient-to-br from-white via-blue-50/70 to-amber-50/40 dark:from-[#0a1838] dark:via-[#060e22] dark:to-[#0d214a] border-2 border-blue-200 dark:border-[#00d2ff]/40 rounded-3xl shadow-xl relative overflow-hidden group">
              <div className="relative shrink-0">
                <div className="absolute -inset-1.5 rounded-full bg-gradient-to-r from-[#00d2ff] via-[#0088ff] to-[#f59e0b] opacity-60 group-hover:opacity-100 transition duration-300 ring-2 ring-blue-400/40" />
                <img 
                  src={logoSrc} 
                  alt="شعار المختبرات والمعامل الذكيه في اليمن" 
                  className="relative w-32 h-32 object-contain rounded-full bg-white p-0.5 shadow-lg transition-transform duration-300 group-hover:scale-105"
                  onError={() => {
                    if (logoSrc !== '/logo.png') setLogoSrc('/logo.png');
                  }}
                />
              </div>

              <div className="space-y-2 text-right">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 dark:bg-[#f59e0b]/15 border border-amber-300 dark:border-[#f59e0b]/40 text-amber-800 dark:text-[#fbbf24] text-[11px] font-black">
                  <Sparkles className="w-3.5 h-3.5 text-[#d97706] dark:text-[#fbbf24]" />
                  <span>الشعار والهوية الرسمية المعتمدة</span>
                </div>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white leading-tight">
                  المختبرات والمعامل الذكيه <br />
                  <span className="text-[#0066cc] dark:text-[#00d2ff]">في اليمن</span>
                </h2>
                <div className="text-xs font-black text-amber-800 dark:text-[#fbbf24] bg-white/90 dark:bg-[#040915]/80 px-3 py-1 rounded-xl border border-blue-200 dark:border-[#00d2ff]/30 inline-block shadow-2xs">
                  منصة المحاكاة الأولى لمهندسي الميكاترونكس في اليمن
                </div>
              </div>
            </div>

            {/* Description & University Scope */}
            <div className="space-y-2">
              <div className="inline-block px-3.5 py-1.5 bg-amber-100 dark:bg-[#f59e0b]/20 border border-amber-300 dark:border-[#f59e0b]/40 rounded-xl text-amber-800 dark:text-[#fbbf24] text-sm font-black shadow-2xs">
                🎓 مختبر محاكاة هندسي شامل متكامل في جيبك
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                منصة محاكاة هندسية ذكية شاملة ومتقدمة لتجربة محاكاة الدوائر الإلكترونية الواقعية، أنظمة التحكم PID، الذراع الروبوتي 3D، النيوماتيك، والـ PLC بكل دقة واحترافية.
              </p>
            </div>

            {/* Mechatronics Matrix (6 Cards) */}
            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <FeatureCard icon={<Zap className="w-5 h-5 text-blue-600 dark:text-[#00d2ff]" />} title="دوائر واقعية" sub="Realistic SPICE Lab" />
              <FeatureCard icon={<Bot className="w-5 h-5 text-[#d97706] dark:text-[#f59e0b]" />} title="ذراع روبوتي 3D" sub="Robotics Manipulator" />
              <FeatureCard icon={<Activity className="w-5 h-5 text-blue-600 dark:text-[#00d2ff]" />} title="تحكم وموالفة PID" sub="Control Systems" />
              <FeatureCard icon={<Cpu className="w-5 h-5 text-[#d97706] dark:text-[#f59e0b]" />} title="PLC & سلمي" sub="Ladder Logic Sim" />
              <FeatureCard icon={<Layers className="w-5 h-5 text-blue-600 dark:text-[#00d2ff]" />} title="أنظمة كهرونيوماتيك" sub="Pneumatics Sim" />
              <FeatureCard icon={<GraduationCap className="w-5 h-5 text-[#d97706] dark:text-[#f59e0b]" />} title="منهاج الجامعات" sub="سنة 1 إلى 5" />
            </div>

          </div>

          {/* Right Column: Auth Card */}
          <div className="lg:col-span-6">
            <AuthCard
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              trialStatus={trialStatus}
              onStartTrial={onStartTrial}
              onGuestAccess={onGuestAccess}
              onSuccessLogin={onSuccessLogin}
              loginPhone={loginPhone}
              setLoginPhone={setLoginPhone}
              loginPassword={loginPassword}
              setLoginPassword={setLoginPassword}
              handleLoginSubmit={handleLoginSubmit}
              isSubmittingLogin={isSubmittingLogin}
              loginFeedback={loginFeedback}
              actName={actName}
              setActName={setActName}
              actPhone={actPhone}
              setActPhone={setActPhone}
              actPassword={actPassword}
              setActPassword={setActPassword}
              actUniv={actUniv}
              setActUniv={setActUniv}
              actLevel={actLevel}
              setActLevel={setActLevel}
              actPackage={actPackage}
              setActPackage={setActPackage}
              actCode={actCode}
              setActCode={setActCode}
              showActivationInput={showActivationInput}
              handleActivateSubmit={handleActivateSubmit}
              isSubmittingAct={isSubmittingAct}
              actFeedback={actFeedback}
            />
          </div>

        </div>

        {/* Interactive Square Services Showcase (Pre-Login & Registration Overview) */}
        <PreLoginServicesShowcase
          onStartFreeTrial={() => {
            authStorage.startTrial();
            if (onStartTrial) onStartTrial();
            else onGuestAccess();
          }}
          onGoToRegister={() => {
            setActiveTab('activate');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

        {/* Mechatronics Academic Map (Pre-Login Overview Showcase - Requires Subscription for Full Interactive Use) */}
        <MechatronicsAcademicMap
          universityName={actUniv}
          previewMode={true}
          onOpenAIAdvisor={() => {}}
          onRequireSubscription={() => {
            setActiveTab('activate');
            setActFeedback({
              success: false,
              msg: 'خريطة الميكاترونكس الأكاديمية التفاعلية والمشرف الذكي متاحة للمشتركين داخل الموقع فقط — أنشئ حسابك واختر الباقة للاشتراك الآن.'
            });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

      </main>

      {/* Floating WhatsApp Quick Action Button */}
      <a
        href="https://wa.me/967785500075"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-40 flex items-center gap-2 px-3.5 py-3 sm:px-4 sm:py-3 bg-[#25D366] hover:bg-[#20ba59] text-[#040915] rounded-full shadow-lg shadow-[#25D366]/40 transition-all hover:scale-105 active:scale-95 group font-sans border-2 border-white/60"
        title="تواصل مباشر عبر الواتساب: 785500075"
      >
        <div className="relative flex items-center justify-center">
          <WhatsAppIcon className="w-6 h-6 text-[#040915]" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-white rounded-full border border-[#25D366]" />
        </div>
        <div className="hidden sm:flex flex-col text-right leading-tight">
          <span className="text-[10px] font-bold text-[#040915]/90">واتساب مباشر</span>
          <span className="text-xs font-black font-mono tracking-wider text-[#040915]" dir="ltr">785500075</span>
        </div>
      </a>

      {/* Footer */}
      <PlatformFooter compact />

    </div>
  );
};

// ========================================================
// Reusable Auth Card Component
// ========================================================
interface AuthCardProps {
  activeTab: 'login' | 'activate';
  setActiveTab: (tab: 'login' | 'activate') => void;
  trialStatus: { isStarted: boolean; isExpired: boolean; remainingSeconds: number; expiresAtFormatted?: string };
  onStartTrial?: () => void;
  onGuestAccess: () => void;
  onSuccessLogin: (user: StudentUser) => void;
  loginPhone: string;
  setLoginPhone: (v: string) => void;
  loginPassword: string;
  setLoginPassword: (v: string) => void;
  handleLoginSubmit: (e: React.FormEvent) => void;
  isSubmittingLogin: boolean;
  loginFeedback: { success: boolean; msg: string } | null;
  actName: string;
  setActName: (v: string) => void;
  actPhone: string;
  setActPhone: (v: string) => void;
  actPassword: string;
  setActPassword: (v: string) => void;
  actUniv: string;
  setActUniv: (v: string) => void;
  actLevel: AcademicYear;
  setActLevel: (v: AcademicYear) => void;
  actPackage: 'term1' | 'term2' | 'annual';
  setActPackage: (p: 'term1' | 'term2' | 'annual') => void;
  actCode: string;
  setActCode: (c: string) => void;
  showActivationInput: boolean;
  handleActivateSubmit: (e: React.FormEvent) => void;
  isSubmittingAct: boolean;
  actFeedback: { success: boolean; msg: string } | null;
}

const AuthCard: React.FC<AuthCardProps> = ({
  activeTab,
  setActiveTab,
  trialStatus,
  onStartTrial,
  onGuestAccess,
  onSuccessLogin,
  loginPhone,
  setLoginPhone,
  loginPassword,
  setLoginPassword,
  handleLoginSubmit,
  isSubmittingLogin,
  loginFeedback,
  actName,
  setActName,
  actPhone,
  setActPhone,
  actPassword,
  setActPassword,
  actUniv,
  setActUniv,
  actLevel,
  setActLevel,
  actPackage,
  setActPackage,
  actCode,
  setActCode,
  showActivationInput,
  handleActivateSubmit,
  isSubmittingAct,
  actFeedback
}) => {
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [showActPass, setShowActPass] = useState(false);
  const [showOwnerBox, setShowOwnerBox] = useState(false);
  const [ownerPasswordInput, setOwnerPasswordInput] = useState('');
  const [ownerLoginError, setOwnerLoginError] = useState<string | null>(null);

  const handleOwnerQuickLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setOwnerLoginError(null);
    if (!ownerPasswordInput.trim()) {
      setOwnerLoginError('يرجى إدخال كلمة مرور المالك');
      return;
    }
    const res = authStorage.loginOwner(ownerPasswordInput);
    if (res.success && res.user) {
      onSuccessLogin(res.user);
    } else {
      setOwnerLoginError(res.message || 'كلمة مرور المالك غير صحيحة');
    }
  };

  return (
    <div className="bg-white dark:bg-[#0a1838] rounded-3xl p-4 sm:p-6 relative border-2 border-slate-200 dark:border-[#00d2ff]/30 shadow-xl" style={{ WebkitTransform: 'translateZ(0)', transform: 'translateZ(0)' }}>
      
      {/* Switch Tabs (Login vs Activate) */}
      <div className="flex border border-slate-200 dark:border-[#00d2ff]/25 rounded-2xl bg-slate-100 dark:bg-[#070e1e] p-1.5 mb-4 shadow-inner">
        <button
          onClick={() => setActiveTab('login')}
          className={`flex-1 py-2.5 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition ${
            activeTab === 'login'
              ? 'bg-gradient-to-r from-[#0088ff] to-[#0055ea] text-white shadow-md shadow-[#0088ff]/25 border border-[#00d2ff]/40'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
          }`}
        >
          <LogIn className={`w-3.5 h-3.5 ${activeTab === 'login' ? 'text-cyan-200' : 'text-blue-600 dark:text-[#00d2ff]'}`} />
          <span>تسجيل الدخول</span>
        </button>

        <button
          onClick={() => setActiveTab('activate')}
          className={`flex-1 py-2.5 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition ${
            activeTab === 'activate'
              ? 'bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#040915] font-black shadow-md shadow-[#f59e0b]/25 border border-[#fbbf24]/50'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
          }`}
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span>إنشاء حساب وتفعيل الكود</span>
        </button>
      </div>

      {/* Tab 1: Sign In */}
      {activeTab === 'login' && (
        <form onSubmit={handleLoginSubmit} className="space-y-3.5">
          {loginFeedback && (
            <div
              className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2.5 ${
                loginFeedback.success
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-300'
              }`}
            >
              {loginFeedback.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
              <span>{loginFeedback.msg}</span>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-blue-600 dark:text-[#00d2ff]" />
              <span>رقم الهاتف:</span>
            </label>
            <input
              type="text"
              value={loginPhone}
              onChange={(e) => setLoginPhone(e.target.value)}
              placeholder="مثال: 771234567"
              dir="ltr"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#070e1e] border border-slate-300 dark:border-[#00d2ff]/25 rounded-xl text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-[#0088ff] dark:focus:border-[#00d2ff] focus:ring-1 focus:ring-[#0088ff] dark:focus:ring-[#00d2ff] transition"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-blue-600 dark:text-[#00d2ff]" />
              <span>كلمة السر الخاصة بك:</span>
            </label>
            <div className="relative">
              <input
                type={showLoginPass ? 'text' : 'password'}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="أدخل كلمة السر الخاصة بك"
                className="w-full px-3.5 pl-10 py-2.5 bg-slate-50 dark:bg-[#070e1e] border border-slate-300 dark:border-[#00d2ff]/25 rounded-xl text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-[#0088ff] dark:focus:border-[#00d2ff] focus:ring-1 focus:ring-[#0088ff] dark:focus:ring-[#00d2ff] transition"
                required
              />
              <button
                type="button"
                onClick={() => setShowLoginPass(!showLoginPass)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
                aria-label={showLoginPass ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
              >
                {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmittingLogin}
            className="w-full py-3 bg-gradient-to-r from-[#0088ff] via-[#0055ea] to-[#0088ff] hover:from-[#0077ee] hover:to-[#0044cc] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#0088ff]/25 border border-[#00d2ff]/40 transition active:scale-[0.99] disabled:opacity-50 mt-2"
          >
            {isSubmittingLogin ? (
              <span>جاري تسجيل الدخول...</span>
            ) : (
              <>
                <LogIn className="w-4 h-4 text-cyan-200 dark:text-[#00d2ff]" />
                <span>تسجيل الدخول وبدء المعمل</span>
              </>
            )}
          </button>
        </form>
      )}

      {/* Tab 2: Activate Account Code */}
      {activeTab === 'activate' && (
        <form onSubmit={handleActivateSubmit} className="space-y-3">
          {actFeedback && (
            <div
              className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2.5 ${
                actFeedback.success
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-300'
              }`}
            >
              {actFeedback.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
              <span>{actFeedback.msg}</span>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-600 dark:text-[#00d2ff]" />
              <span>اسم الطالب الثلاثي:</span>
            </label>
            <input
              type="text"
              value={actName}
              onChange={(e) => setActName(e.target.value)}
              placeholder="المهندس محمد أحمد علي"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-[#070e1e] border border-slate-300 dark:border-[#00d2ff]/25 rounded-xl text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-[#0088ff] dark:focus:border-[#00d2ff] focus:ring-1 focus:ring-[#0088ff] dark:focus:ring-[#0088ff] transition"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-blue-600 dark:text-[#00d2ff]" />
                <span>رقم الهاتف:</span>
              </label>
              <input
                type="text"
                value={actPhone}
                onChange={(e) => setActPhone(e.target.value)}
                placeholder="771234567"
                dir="ltr"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#070e1e] border border-slate-300 dark:border-[#00d2ff]/25 rounded-xl text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-[#0088ff] dark:focus:border-[#00d2ff] focus:ring-1 focus:ring-[#0088ff] dark:focus:ring-[#00d2ff] transition"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-blue-600 dark:text-[#00d2ff]" />
                <span>كلمة السر الخاصة بك:</span>
              </label>
              <div className="relative">
                <input
                  type={showActPass ? 'text' : 'password'}
                  value={actPassword}
                  onChange={(e) => setActPassword(e.target.value)}
                  placeholder="أدخل كلمة سر لحسابك"
                  minLength={4}
                  className="w-full px-3 pl-9 py-2 bg-slate-50 dark:bg-[#070e1e] border border-slate-300 dark:border-[#00d2ff]/25 rounded-xl text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-[#0088ff] dark:focus:border-[#00d2ff] focus:ring-1 focus:ring-[#0088ff] dark:focus:ring-[#00d2ff] transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowActPass(!showActPass)}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
                  aria-label={showActPass ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
                >
                  {showActPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-[#d97706] dark:text-[#f59e0b]" />
                <span>الجامعة:</span>
              </label>
              <input
                type="text"
                value={actUniv}
                onChange={(e) => setActUniv(e.target.value)}
                placeholder="جامعة صنعاء، جامعة عدن..."
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#070e1e] border border-slate-300 dark:border-[#00d2ff]/25 rounded-xl text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-[#0088ff] dark:focus:border-[#00d2ff] focus:ring-1 focus:ring-[#0088ff] dark:focus:ring-[#00d2ff] transition"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-[#00d2ff]" />
                <span>المستوى الدراسي:</span>
              </label>
              <select
                value={actLevel}
                onChange={(e) => setActLevel(Number(e.target.value) as AcademicYear)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#070e1e] border border-slate-300 dark:border-[#00d2ff]/25 rounded-xl text-slate-900 dark:text-slate-200 text-xs focus:outline-none focus:border-[#0088ff] dark:focus:border-[#00d2ff] transition cursor-pointer"
              >
                <option value={1}>المستوى الأول (سنة 1)</option>
                <option value={2}>المستوى الثاني (سنة 2)</option>
                <option value={3}>المستوى الثالث (سنة 3)</option>
                <option value={4}>المستوى الرابع (سنة 4)</option>
                <option value={5}>المستوى الخامس (سنة 5)</option>
              </select>
            </div>
          </div>

          {/* Subscription Packages */}
          <div className="space-y-1.5 pt-1">
            <label className="text-[11px] font-bold text-amber-800 dark:text-[#f59e0b] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-[#f59e0b]" />
              <span>اختر باقة الاشتراك الأكاديمية:</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setActPackage('term1')}
                className={`p-2.5 rounded-xl border text-right transition flex flex-col justify-between ${
                  actPackage === 'term1'
                    ? 'bg-amber-500/15 border-amber-500 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/30'
                    : 'bg-slate-50 dark:bg-[#070e1e] border-slate-200 dark:border-[#00d2ff]/20 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span className="text-[11px] font-bold">باقة ترم أول</span>
                <span className="text-xs font-black text-amber-700 dark:text-[#f59e0b] mt-1">5,000 ر.ي</span>
              </button>

              <button
                type="button"
                onClick={() => setActPackage('term2')}
                className={`p-2.5 rounded-xl border text-right transition flex flex-col justify-between ${
                  actPackage === 'term2'
                    ? 'bg-amber-500/15 border-amber-500 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/30'
                    : 'bg-slate-50 dark:bg-[#070e1e] border-slate-200 dark:border-[#00d2ff]/20 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span className="text-[11px] font-bold">باقة ترم ثاني</span>
                <span className="text-xs font-black text-amber-700 dark:text-[#f59e0b] mt-1">5,000 ر.ي</span>
              </button>

              <button
                type="button"
                onClick={() => setActPackage('annual')}
                className={`p-2.5 rounded-xl border text-right transition flex flex-col justify-between ${
                  actPackage === 'annual'
                    ? 'bg-amber-500/15 border-amber-500 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/30'
                    : 'bg-slate-50 dark:bg-[#070e1e] border-slate-200 dark:border-[#00d2ff]/20 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span className="text-[11px] font-bold">باقة سنوية</span>
                <span className="text-xs font-black text-amber-700 dark:text-[#f59e0b] mt-1">8,000 ر.ي</span>
              </button>
            </div>
          </div>

          {showActivationInput && (
            <div className="space-y-1 pt-1 animate-fade-in">
              <label className="text-[11px] font-bold text-emerald-700 dark:text-[#25D366] flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-emerald-600 dark:text-[#25D366]" />
                <span>أدخل كود التفعيل المستلم من واتساب 785500075:</span>
              </label>
              <input
                type="text"
                value={actCode}
                onChange={(e) => setActCode(e.target.value)}
                placeholder="أدخل كود التفعيل المستلم"
                dir="ltr"
                className="w-full px-3 py-2.5 bg-emerald-50/50 dark:bg-[#070e1e] border-2 border-emerald-500/60 rounded-xl text-emerald-900 dark:text-emerald-200 font-mono text-xs focus:outline-none focus:border-emerald-500 tracking-wider transition"
                required={showActivationInput}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmittingAct}
            className="w-full py-3 bg-gradient-to-r from-[#f59e0b] via-[#fbbf24] to-[#f59e0b] hover:from-[#d97706] hover:to-[#f59e0b] text-[#040915] font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#f59e0b]/25 border border-[#fbbf24]/50 transition active:scale-[0.99] disabled:opacity-50 mt-2"
          >
            {isSubmittingAct ? (
              <span>جاري المعالجة...</span>
            ) : showActivationInput ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#040915]" />
                <span>تفعيل الكود والدخول إلى المختبرات 🚀</span>
              </>
            ) : (
              <>
                <MessageCircle className="w-4 h-4 text-[#040915]" />
                <span>طلب الاشتراك وفتح واتساب 785500075 💬</span>
              </>
            )}
          </button>
        </form>
      )}



      {/* Guest Access & Owner Direct Access */}
      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-[#00d2ff]/15 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={onGuestAccess}
            className="text-xs text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-[#00d2ff] font-medium flex items-center gap-1.5 transition"
          >
            <span>دخول المعاينة السريعة كزائر</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowOwnerBox((prev) => !prev);
              setOwnerLoginError(null);
            }}
            className="text-xs text-amber-700 dark:text-[#fbbf24] hover:underline font-bold flex items-center gap-1 transition"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>دخول المالك</span>
          </button>
        </div>

        {showOwnerBox && (
          <form
            onSubmit={handleOwnerQuickLogin}
            className="p-3 rounded-2xl bg-amber-50/70 dark:bg-[#070e1e] border border-amber-300 dark:border-[#f59e0b]/40 space-y-2 text-right"
          >
            <label className="text-[11px] font-bold text-amber-900 dark:text-[#fbbf24] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>دخول المالك لتصفح الموقع وإدارة المنصة:</span>
            </label>
            {ownerLoginError && (
              <div className="text-[11px] text-rose-700 dark:text-rose-400 font-semibold">
                {ownerLoginError}
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                type="password"
                value={ownerPasswordInput}
                onChange={(e) => setOwnerPasswordInput(e.target.value)}
                placeholder="كلمة مرور المالك"
                dir="ltr"
                className="flex-1 px-3 py-2 bg-white dark:bg-[#040915] border border-amber-300 dark:border-[#f59e0b]/40 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#040915] text-xs font-black transition shrink-0"
              >
                دخول
              </button>
            </div>
          </form>
        )}
      </div>

    </div>
  );
};

// ========================================================
// Reusable Components
// ========================================================
function FeatureCard({ icon, title, sub }: { icon: React.ReactNode; title: string; sub: string }) {
  return (
    <div className="p-2.5 bg-white dark:bg-[#0a1329]/90 border border-slate-200 dark:border-[#00d2ff]/25 hover:border-blue-500 dark:hover:border-[#00d2ff] rounded-xl flex items-center gap-2.5 transition group shadow-2xs">
      <div className="shrink-0 group-hover:scale-110 transition-transform">{icon}</div>
      <div className="min-w-0">
        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{title}</div>
        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{sub}</div>
      </div>
    </div>
  );
}

function FeatureMiniCard({ icon, title, sub }: { icon: React.ReactNode; title: string; sub: string }) {
  return (
    <div className="p-2 bg-white dark:bg-[#0a1329]/80 border border-slate-200 dark:border-[#00d2ff]/20 rounded-xl flex items-center gap-2 shadow-2xs">
      <div className="shrink-0">{icon}</div>
      <div className="min-w-0">
        <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">{title}</div>
        <div className="text-[9px] text-slate-500 dark:text-slate-400 truncate">{sub}</div>
      </div>
    </div>
  );
}

function WhatsAppContactBanner() {
  return (
    <div className="p-3.5 sm:p-4 bg-gradient-to-r from-emerald-50 via-white to-blue-50 dark:from-[#0a1838] dark:via-[#0b241b] dark:to-[#0a1838] border-2 border-emerald-400 dark:border-[#25D366]/40 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg relative overflow-hidden group hover:border-[#25D366] transition-all">
      <div className="flex items-center gap-3 w-full sm:w-auto">
        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#25D366]/15 dark:bg-[#25D366]/20 border border-[#25D366]/40 flex items-center justify-center text-emerald-700 dark:text-[#25D366] shrink-0 shadow-sm group-hover:scale-105 transition-transform">
          <WhatsAppIcon className="w-6 h-6 sm:w-7 sm:h-7 text-[#25D366]" />
        </div>
        <div className="text-right">
          <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
            <span>طلب كود التفعيل والاشتراك والدعم الفني</span>
            <span className="bg-[#25D366] text-[#040915] text-[9px] px-1.5 py-0.2 rounded-full font-black">واتساب متاح</span>
          </div>
          <div className="text-xs sm:text-sm font-black text-emerald-700 dark:text-[#25D366] font-mono tracking-wider flex items-center gap-2 mt-0.5" dir="ltr">
            <span>+967 785500075</span>
          </div>
        </div>
      </div>

      <a
        href="https://wa.me/967785500075"
        target="_blank"
        rel="noopener noreferrer"
        className="w-full sm:w-auto px-4 py-2.5 bg-[#25D366] hover:bg-[#20ba59] text-[#040915] font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-md shadow-[#25D366]/25 transition active:scale-95 shrink-0"
      >
        <WhatsAppIcon className="w-4 h-4 text-[#040915]" />
        <span>مراسلة واتساب الآن</span>
      </a>
    </div>
  );
}

export function WhatsAppIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      {...props}
    >
      <path d="M12.031 2C6.505 2 2.016 6.49 2.016 12.016c0 1.93.55 3.73 1.503 5.257L2 22l4.89-1.488c1.472.827 3.167 1.294 4.965 1.294 5.526 0 10.016-4.49 10.016-10.016C21.87 6.49 17.38 2 12.031 2zm0 18.23c-1.578 0-3.083-.432-4.385-1.183l-.314-.182-3.25.99.932-3.14-.2-.33a8.17 8.17 0 0 1-1.25-4.37c0-4.52 3.676-8.196 8.196-8.196 4.52 0 8.196 3.676 8.196 8.196 0 4.52-3.676 8.196-8.196 8.196zm4.493-6.136c-.247-.124-1.46-.72-1.687-.803-.227-.082-.392-.124-.557.124-.165.247-.639.803-.783.967-.144.165-.289.186-.536.062-.247-.124-1.042-.384-1.986-1.226-.733-.654-1.228-1.463-1.372-1.71-.144-.247-.015-.38.109-.503.111-.111.247-.289.37-.433.124-.144.165-.247.247-.412.082-.165.041-.309-.02-.433-.062-.124-.557-1.34-.763-1.835-.2-.483-.404-.418-.557-.426-.144-.008-.309-.01-.474-.01-.165 0-.433.062-.66.309-.227.247-.866.845-.866 2.062 0 1.216.886 2.392 1.01 2.557.124.165 1.743 2.66 4.223 3.732.59.255 1.05.408 1.41.522.593.188 1.133.161 1.56.097.476-.071 1.46-.597 1.666-1.175.206-.577.206-1.072.144-1.175-.062-.103-.227-.165-.474-.289z" />
    </svg>
  );
}

function formatSecondsToHMS(totalSec: number): string {
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  if (hours > 0) return `${hours} ساعة و ${minutes} دقيقة`;
  if (minutes > 0) return `${minutes} دقيقة و ${seconds} ثانية`;
  return `${seconds} ثانية`;
}
