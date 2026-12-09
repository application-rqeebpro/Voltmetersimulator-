import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Mail,
  Lock,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Sun,
  Moon,
  Globe,
  LogOut
} from 'lucide-react';
import { authStorage } from '../services/authStorage';
import { StudentUser } from '../types/mechatronics';
import { useAppTheme } from '../services/themeStorage';
import { OwnerAdminModal } from './OwnerAdminModal';
import { PlatformFooter } from './PlatformFooter';
import { ADMIN_PORTAL_HOST, getStudentPortalOrigin } from '../utils/portalRouting';

interface OwnerPortalPageProps {
  onBrowseSite?: () => void;
}

export const OwnerPortalPage: React.FC<OwnerPortalPageProps> = ({ onBrowseSite }) => {
  const { isDark, toggleTheme } = useAppTheme();
  const [ownerUser, setOwnerUser] = useState<StudentUser | null>(() => {
    const saved = authStorage.getCurrentUser();
    return saved?.role === 'owner' ? saved : null;
  });

  // Auth Mode: Quick local password (Admin@2024) or 3-Factor Auth
  const [authMode, setAuthMode] = useState<'local_password' | 'three_factor'>('local_password');
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState<{ success: boolean; msg: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const studentPortalUrl = getStudentPortalOrigin();

  useEffect(() => {
    document.title = 'لوحة تحكم المالك والإدارة | المختبرات والمعامل الذكيه في اليمن';

    // Prevent indexing of the dedicated admin portal domain & secret path
    let robotsMeta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.name = 'robots';
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.content = 'noindex, nofollow';
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (authMode === 'local_password') {
      if (!password.trim()) {
        setFeedback({ success: false, msg: 'يرجى إدخال كلمة مرور المالك المحلية' });
        return;
      }
      setIsSubmitting(true);
      setTimeout(() => {
        const res = authStorage.loginOwner(password);
        if (res.success && res.user) {
          setFeedback({ success: true, msg: res.message });
          setTimeout(() => setOwnerUser(res.user!), 250);
        } else {
          setFeedback({ success: false, msg: res.message });
        }
        setIsSubmitting(false);
      }, 200);
      return;
    }

    if (!email.trim() || !pin.trim() || !password.trim()) {
      setFeedback({
        success: false,
        msg: 'يرجى إدخال جميع البيانات المطلوبة: البريد الإلكتروني، رمز PIN، وكلمة السر'
      });
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      const res = authStorage.loginOwnerWith3Factors(email, pin, password);
      if (res.success && res.user) {
        setFeedback({ success: true, msg: res.message });
        setTimeout(() => {
          setOwnerUser(res.user!);
        }, 350);
      } else {
        setFeedback({ success: false, msg: res.message });
      }
      setIsSubmitting(false);
    }, 350);
  };

  const handleLogout = () => {
    authStorage.setCurrentUser(null);
    setOwnerUser(null);
    setEmail('');
    setPin('');
    setPassword('');
    setFeedback(null);
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] dark:bg-[#040915] bg-blueprint-grid text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors">
      {/* Dedicated Admin Portal Top Bar */}
      <header className="sticky top-0 z-40 bg-white dark:bg-[#0a1329] border-b border-blue-200 dark:border-[#00d2ff]/25 shadow-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/assets/aistudio/file_000000000d48821188133d620fdf63d2_8465ede0.png"
              alt="شعار المختبرات والمعامل الذكيه في اليمن"
              className="w-10 h-10 rounded-full border border-amber-300 dark:border-[#f59e0b]/50 object-contain bg-white dark:bg-[#040915] shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xs sm:text-base font-black text-slate-900 dark:text-white truncate">
                  بوابة المالك والإدارة المستقلة
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-100 dark:bg-[#f59e0b]/20 text-amber-800 dark:text-[#fbbf24] border border-amber-300 dark:border-[#f59e0b]/40" dir="ltr">
                  {ADMIN_PORTAL_HOST}
                </span>
              </div>
              <p className="text-[10px] sm:text-xs text-blue-700 dark:text-[#00d2ff] font-semibold truncate">
                المختبرات والمعامل الذكيه في اليمن
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 dark:bg-[#070e1e] dark:hover:bg-[#0f1d3d] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-[#00d2ff]/30 text-xs font-bold flex items-center gap-1.5 transition"
              title={isDark ? 'التبديل إلى الوضع النهاري (الأساسي)' : 'الوضع الليلي (اختياري)'}
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-blue-700" />}
              <span className="hidden sm:inline">{isDark ? 'نهاري (أساسي)' : 'ليلي (اختياري)'}</span>
            </button>

            {ownerUser && onBrowseSite ? (
              <button
                type="button"
                onClick={onBrowseSite}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#0088ff] to-[#0055ea] hover:from-[#0077ee] hover:to-[#0044cc] text-white text-xs font-black flex items-center gap-1.5 shadow-sm transition whitespace-nowrap"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>دخول وتصفح المختبرات</span>
              </button>
            ) : (
              <a
                href={studentPortalUrl}
                className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-[#0e2554] dark:hover:bg-[#153472] text-blue-700 dark:text-[#00d2ff] border border-blue-200 dark:border-[#00d2ff]/30 text-xs font-bold flex items-center gap-1.5 transition"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>موقع المختبر الرئيسي</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}

            {ownerUser && (
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/40 text-xs font-bold flex items-center gap-1.5 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">خروج</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8">
        {ownerUser ? (
          <OwnerAdminModal
            isOpen={true}
            standalone={true}
            onClose={handleLogout}
            onLogout={handleLogout}
            onBrowseSite={onBrowseSite}
          />
        ) : (
          <div className="min-h-[70vh] flex items-center justify-center">
            <div className="bg-white dark:bg-[#0a1329] border-2 border-amber-400 dark:border-[#f59e0b]/40 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100 ring-1 ring-sky-200 dark:ring-[#00d2ff]/30">
              {/* Auth Card Header */}
              <div className="bg-gradient-to-r from-amber-50 via-white to-sky-50 dark:from-[#0a1838] dark:via-[#060e22] dark:to-[#0d214a] p-5 border-b border-slate-200 dark:border-[#00d2ff]/20 flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-white dark:bg-[#0e2554] border border-amber-300 dark:border-[#f59e0b]/40 flex items-center justify-center p-0.5 shadow-md shrink-0">
                  <img
                    src="/assets/aistudio/file_000000000d48821188133d620fdf63d2_8465ede0.png"
                    alt="شعار المالك"
                    className="w-full h-full object-contain rounded-full"
                  />
                </div>
                <div>
                  <h2 className="font-black text-base text-slate-900 dark:text-white">
                    تسجيل دخول المالك والمدير
                  </h2>
                  <p className="text-[11px] text-amber-700 dark:text-[#fbbf24]">
                    المسار السري /rqeebpro-labs • {ADMIN_PORTAL_HOST}
                  </p>
                </div>
              </div>

              {/* Mode Switcher */}
              <div className="px-5 pt-4 flex gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('local_password');
                    setFeedback(null);
                  }}
                  className={`flex-1 py-2 rounded-xl font-bold border transition ${
                    authMode === 'local_password'
                      ? 'bg-[#0055ea] text-white border-[#0055ea]'
                      : 'bg-slate-100 dark:bg-[#060c1d] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  كلمة مرور محلية سريعة
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('three_factor');
                    setFeedback(null);
                  }}
                  className={`flex-1 py-2 rounded-xl font-bold border transition ${
                    authMode === 'three_factor'
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-slate-100 dark:bg-[#060c1d] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  التحقق الثلاثي (3FA)
                </button>
              </div>

              {/* Owner Auth Form */}
              <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
                {feedback && (
                  <div
                    className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2.5 ${
                      feedback.success
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                        : 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-300'
                    }`}
                  >
                    {feedback.success ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    )}
                    <span>{feedback.msg}</span>
                  </div>
                )}

                {authMode === 'three_factor' && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-sky-600 dark:text-[#00d2ff]" />
                        <span>1. البريد الإلكتروني للمالك:</span>
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="owner@engaseel.online"
                        dir="ltr"
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#060c1d] border border-slate-300 dark:border-[#00d2ff]/30 rounded-xl text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-amber-500 dark:focus:border-[#fbbf24] focus:ring-1 focus:ring-amber-500 dark:focus:ring-[#fbbf24] transition"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-amber-600 dark:text-[#fbbf24]" />
                        <span>2. رمز PIN السري:</span>
                      </label>
                      <input
                        type="password"
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                        placeholder="••••"
                        maxLength={10}
                        dir="ltr"
                        className="w-full px-3.5 py-2.5 bg-amber-50/60 dark:bg-[#060c1d] border border-amber-300 dark:border-[#00d2ff]/30 rounded-xl text-amber-800 dark:text-[#fbbf24] text-xs tracking-widest focus:outline-none focus:border-amber-500 dark:focus:border-[#fbbf24] focus:ring-1 focus:ring-amber-500 dark:focus:ring-[#fbbf24] transition font-mono"
                        required
                      />
                    </div>
                  </>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-sky-600 dark:text-[#00d2ff]" />
                    <span>{authMode === 'three_factor' ? '3. كلمة السر الكبرى للمالك:' : 'كلمة مرور الإدارة المحلية:'}</span>
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#060c1d] border border-slate-300 dark:border-[#00d2ff]/30 rounded-xl text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-amber-500 dark:focus:border-[#fbbf24] focus:ring-1 focus:ring-amber-500 dark:focus:ring-[#fbbf24] transition font-mono"
                    required
                  />
                  {authMode === 'local_password' && (
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      دخول محلي فوري بكلمة سر المالك المعتمدة.
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 bg-gradient-to-r from-[#f59e0b] to-[#d97706] hover:from-[#fbbf24] hover:to-[#b45309] text-white dark:text-[#040915] font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#f59e0b]/25 transition active:scale-[0.99] disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span>جاري التحقق من هوية المالك...</span>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>دخول لوحة تحكم المالك</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
      <PlatformFooter compact />
    </div>
  );
};
