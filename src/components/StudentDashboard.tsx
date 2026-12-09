import React, { useEffect, useState, useMemo } from 'react';
import {
  Sparkles,
  CheckCircle2,
  PlayCircle,
  BookOpen,
  Video,
  FileText,
  ExternalLink,
  Cpu,
  Zap,
  Gauge,
  Sliders,
  Compass,
  Wind,
  Calculator,
  Award,
  Clock,
  GraduationCap,
  Search,
  ArrowLeft,
  Layers,
  Code2,
  Bot,
} from 'lucide-react';
import {
  LabItem,
  LabResourceType,
  LibraryResource,
  StudentStatistics,
  StudentUser,
} from '../types/mechatronics';
import { supabasePlatformService } from '../services/supabasePlatformService';
import { TrialStatus } from '../services/authStorage';

export type LabTabId =
  | 'dashboard'
  | 'academic_map'
  | 'curriculum'
  | 'circuit_wizard'
  | 'workbench'
  | 'voltmeter'
  | 'pid'
  | 'robotics'
  | 'rover_3d'
  | 'plc'
  | 'pneumatics'
  | 'arduino'
  | 'calculators';

interface StudentDashboardProps {
  currentUser: StudentUser | null;
  trialStatus: TrialStatus;
  onEnterLab: (tabId: LabTabId) => void;
  onOpenActivationModal?: () => void;
}

const VALID_INTERNAL_TABS: Set<string> = new Set([
  'academic_map',
  'circuit_wizard',
  'workbench',
  'voltmeter',
  'pid',
  'robotics',
  'rover_3d',
  'plc',
  'pneumatics',
  'arduino',
  'curriculum',
  'calculators',
]);

function getLabIcon(iconName: string) {
  switch (iconName) {
    case 'sparkles':
      return <Sparkles className="w-5 h-5 text-amber-400" />;
    case 'zap':
      return <Zap className="w-5 h-5 text-[#00d2ff]" />;
    case 'gauge':
      return <Gauge className="w-5 h-5 text-amber-400" />;
    case 'sliders':
      return <Sliders className="w-5 h-5 text-[#00d2ff]" />;
    case 'compass':
      return <Compass className="w-5 h-5 text-amber-400" />;
    case 'wind':
      return <Wind className="w-5 h-5 text-[#00d2ff]" />;
    case 'code':
      return <Code2 className="w-5 h-5 text-emerald-400" />;
    case 'book':
      return <BookOpen className="w-5 h-5 text-amber-400" />;
    case 'calculator':
      return <Calculator className="w-5 h-5 text-[#00d2ff]" />;
    case 'bot':
      return <Bot className="w-5 h-5 text-[#00d2ff]" />;
    default:
      return <Cpu className="w-5 h-5 text-[#00d2ff]" />;
  }
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  currentUser,
  trialStatus,
  onEnterLab,
  onOpenActivationModal,
}) => {
  const studentKey = currentUser?.id || 'guest_trial_student';
  const [labs, setLabs] = useState<LabItem[]>([]);
  const [resources, setResources] = useState<LibraryResource[]>([]);
  const [stats, setStats] = useState<StudentStatistics>({
    student_id: studentKey,
    phone: currentUser?.phone || '',
    completed_labs: 0,
    watched_videos: 0,
    completed_lab_ids: [],
    watched_video_ids: [],
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [libraryFilter, setLibraryFilter] = useState<'all' | LabResourceType>('all');
  const [librarySearch, setLibrarySearch] = useState<string>('');

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setIsLoading(true);
      try {
        const [fetchedLabs, fetchedLib, fetchedStats] = await Promise.all([
          supabasePlatformService.fetchLabs(),
          supabasePlatformService.fetchLibraryResources(),
          supabasePlatformService.getStudentStatistics(studentKey, currentUser?.phone),
        ]);
        if (!active) return;
        setLabs(fetchedLabs);
        setResources(fetchedLib);
        setStats(fetchedStats);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, [studentKey, currentUser?.phone]);

  const filteredResources = useMemo(() => {
    return resources.filter((item) => {
      const matchesType = libraryFilter === 'all' || item.resource_type === libraryFilter;
      const q = librarySearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  }, [resources, libraryFilter, librarySearch]);

  const handleOpenLab = async (lab: LabItem) => {
    const updatedStats = await supabasePlatformService.recordLabCompletion(
      studentKey,
      lab.id,
      currentUser?.phone
    );
    setStats(updatedStats);

    if (lab.url.startsWith('internal://')) {
      const targetTab = lab.url.replace('internal://', '').trim();
      if (VALID_INTERNAL_TABS.has(targetTab)) {
        onEnterLab(targetTab as LabTabId);
        return;
      }
    }

    if (VALID_INTERNAL_TABS.has(lab.id)) {
      onEnterLab(lab.id as LabTabId);
      return;
    }

    if (lab.url && (lab.url.startsWith('http://') || lab.url.startsWith('https://'))) {
      window.open(lab.url, '_blank', 'noopener,noreferrer');
    } else {
      onEnterLab('circuit_wizard');
    }
  };

  const handleOpenResource = async (res: LibraryResource) => {
    if (res.resource_type === 'video' || res.url) {
      const updated = await supabasePlatformService.recordVideoWatched(
        studentKey,
        res.id,
        currentUser?.phone
      );
      setStats(updated);
    }
    const targetUrl = res.file_url || res.url;
    if (targetUrl) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const remainingHours = Math.floor(trialStatus.remainingSeconds / 3600);
  const remainingMinutes = Math.floor((trialStatus.remainingSeconds % 3600) / 60);

  return (
    <div className="space-y-6 pb-8">
      {/* 1. Student Welcome & Glassmorphic Hero Header */}
      <section className="glass-panel rounded-3xl p-5 sm:p-7 relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-60 h-60 bg-[#0088ff]/15 dark:bg-[#00d2ff]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-56 h-56 bg-[#f59e0b]/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-black bg-blue-500/10 dark:bg-[#00d2ff]/15 text-blue-700 dark:text-[#00d2ff] border border-blue-400/30 dark:border-[#00d2ff]/30">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>لوحة تحكم الطالب الذكية • المختبرات والمعامل الذكيه في اليمن</span>
            </div>

            <h2 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              أهلاً بك،{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-l from-[#0088ff] to-[#00d2ff] dark:from-[#00d2ff] dark:to-[#fbbf24]">
                {currentUser ? currentUser.name : 'مهندس المستقبل (الفترة التجريبية)'}
              </span>
            </h2>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 font-semibold">
                <GraduationCap className="w-3.5 h-3.5 text-amber-500" />
                <span>{currentUser?.university || 'جامعات اليمن الهندسية'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 font-semibold">
                <Layers className="w-3.5 h-3.5 text-[#00d2ff]" />
                <span>المستوى الدراسي: السنة {currentUser?.academicYear || 1}</span>
              </span>
              {currentUser ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-black">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>اشتراك فعّال ومعتمد</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 font-black">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    تجربة مجانية: متبقي {remainingHours}س و {remainingMinutes}د
                  </span>
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onEnterLab('circuit_wizard')}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0088ff] to-[#0055ea] hover:from-[#0077ee] hover:to-[#0044cc] text-white text-xs font-black flex items-center gap-2 shadow-lg shadow-[#0088ff]/25 border border-[#00d2ff]/40 transition active:scale-95"
            >
              <PlayCircle className="w-4 h-4" />
              <span>تشغيل المختبر الواقعي فوراً</span>
            </button>

            <button
              type="button"
              onClick={() => onEnterLab('academic_map')}
              className="px-4 py-2.5 rounded-xl bg-cyan-50 hover:bg-cyan-100 dark:bg-[#0e2554] dark:hover:bg-[#153472] text-cyan-800 dark:text-[#00d2ff] text-xs font-black flex items-center gap-2 border border-cyan-300 dark:border-[#00d2ff]/40 shadow-sm transition active:scale-95"
            >
              <Compass className="w-4 h-4" />
              <span>خريطة الميكاترونكس الأكاديمية</span>
            </button>

            {!currentUser && onOpenActivationModal && (
              <button
                type="button"
                onClick={onOpenActivationModal}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#f59e0b] to-[#fbbf24] text-[#040915] text-xs font-black flex items-center gap-2 shadow-lg shadow-[#f59e0b]/25 transition active:scale-95"
              >
                <Sparkles className="w-4 h-4" />
                <span>تفعيل الاشتراك الدائم</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 2. Statistics Cards (Fetched from student_statistics) */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-panel rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-[#00d2ff]/50 transition">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
              المختبرات المنجزة
            </span>
            <div className="text-3xl font-black text-slate-900 dark:text-white font-mono">
              {stats.completed_labs}
            </div>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold block">
              من أصل {labs.length || 10} مختبرات متاحة
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0088ff]/20 to-[#00d2ff]/20 border border-[#00d2ff]/30 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6 text-[#0088ff] dark:text-[#00d2ff]" />
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-amber-400/50 transition">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
              الفيديوهات والمراجع المشاهدة
            </span>
            <div className="text-3xl font-black text-slate-900 dark:text-white font-mono">
              {stats.watched_videos}
            </div>
            <span className="text-[11px] text-amber-600 dark:text-amber-400 font-bold block">
              إجمالي عناصر المكتبة: {resources.length}
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-300/20 border border-amber-400/30 flex items-center justify-center shrink-0">
            <Video className="w-6 h-6 text-amber-600 dark:text-amber-400" />
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-emerald-400/50 transition">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
              نسبة التقدم العملي
            </span>
            <div className="text-3xl font-black text-slate-900 dark:text-white font-mono">
              {labs.length > 0 ? Math.min(100, Math.round((stats.completed_labs / labs.length) * 100)) : 0}%
            </div>
            <span className="text-[11px] text-blue-600 dark:text-[#00d2ff] font-bold block">
              مزامنة فورية مع سجل الطالب
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-400/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
          </div>
        </div>
      </section>

      {/* 3. Available Laboratories Section (from `labs` table) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-[#0088ff] dark:text-[#00d2ff]" />
              <span>المختبرات المتاحة</span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              اختر المختبر الهندسي المطلوب للدخول إلى بيئة المحاكاة والتطبيق العملي مباشرة
            </p>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-xl bg-blue-500/10 dark:bg-[#00d2ff]/10 text-blue-700 dark:text-[#00d2ff] border border-blue-400/25 self-start sm:self-auto">
            {labs.length} مختبرات نشطة
          </span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="glass-panel rounded-2xl p-5 h-44 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {labs.map((lab) => {
              const isCompleted = stats.completed_lab_ids.includes(lab.id);
              return (
                <div
                  key={lab.id}
                  className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#00d2ff]/60 dark:hover:shadow-[0_0_24px_-6px_rgba(0,210,255,0.35)] transition group"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/15 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                        {getLabIcon(lab.icon)}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {isCompleted && (
                          <span className="px-2 py-0.5 rounded-lg text-[10px] font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>منجز</span>
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-blue-500/10 dark:bg-[#00d2ff]/10 text-blue-700 dark:text-[#00d2ff] border border-blue-400/25 uppercase font-mono">
                          {lab.category}
                        </span>
                      </div>
                    </div>

                    <h4 className="text-sm font-black text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-[#00d2ff] transition">
                      {lab.name}
                    </h4>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                      {lab.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenLab(lab)}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0088ff] to-[#0055ea] hover:from-[#0077ee] hover:to-[#0044cc] text-white text-xs font-black flex items-center justify-center gap-2 shadow-md shadow-[#0088ff]/20 border border-[#00d2ff]/30 transition active:scale-[0.98]"
                  >
                    <span>دخول المختبر</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Library & References Section (from `library_resources` table) */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-amber-500" />
              <span>المكتبة والمراجع الهندسية</span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              كتب، شروحات فيديو، ومراجع معتمدة مصنفة لدعم مسيرتك في الميكاترونكس
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="ابحث في الكتب والفيديوهات..."
                className="w-full sm:w-56 pr-8 pl-3 py-2 rounded-xl bg-white/80 dark:bg-[#060c1d]/80 border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#00d2ff]"
              />
            </div>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1 bg-slate-100/90 dark:bg-[#060c1d]/90 p-1 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold overflow-x-auto no-scrollbar">
              {[
                { id: 'all', label: 'الكل' },
                { id: 'book', label: 'كتب' },
                { id: 'video', label: 'فيديوهات' },
                { id: 'reference', label: 'مراجع' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLibraryFilter(tab.id as 'all' | LabResourceType)}
                  className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                    libraryFilter === tab.id
                      ? 'bg-gradient-to-r from-[#0088ff] to-[#0055ea] text-white shadow'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredResources.length === 0 ? (
          <div className="text-center py-10 text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-white/15 rounded-2xl">
            لا توجد موارد مطابقة في هذا التصنيف حالياً.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredResources.map((item) => {
              const isWatched = stats.watched_video_ids.includes(item.id);
              const typeBadge =
                item.resource_type === 'book'
                  ? { label: 'كتاب هندسي', color: 'bg-blue-500/15 text-blue-700 dark:text-[#00d2ff] border-blue-400/30', icon: <BookOpen className="w-3.5 h-3.5" /> }
                  : item.resource_type === 'video'
                  ? { label: 'فيديو تطبيقي', color: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/30', icon: <Video className="w-3.5 h-3.5" /> }
                  : { label: 'مرجع علمي', color: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/30', icon: <FileText className="w-3.5 h-3.5" /> };

              return (
                <div
                  key={item.id}
                  className="bg-white/70 dark:bg-[#070f24]/80 border border-slate-200 dark:border-white/12 hover:border-[#00d2ff]/50 rounded-2xl overflow-hidden flex flex-col justify-between transition group"
                >
                  {item.cover_url ? (
                    <div className="h-36 w-full overflow-hidden bg-slate-900">
                      <img
                        src={item.cover_url}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    </div>
                  ) : (
                    <div className="h-20 bg-gradient-to-r from-blue-50 via-sky-50 to-indigo-50 dark:from-[#0a1838] dark:via-[#0e2554] dark:to-[#08132d] flex items-center justify-between px-4 border-b border-slate-200 dark:border-white/10">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black border ${typeBadge.color}`}>
                        {typeBadge.icon}
                        <span>{typeBadge.label}</span>
                      </span>
                      {isWatched && (
                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>تم الاطلاع</span>
                        </span>
                      )}
                    </div>
                  )}

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      {item.cover_url && (
                        <div className="flex items-center justify-between gap-2">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border ${typeBadge.color}`}>
                            {typeBadge.icon}
                            <span>{typeBadge.label}</span>
                          </span>
                          {isWatched && (
                            <span className="text-[10px] font-bold text-emerald-500">تم الاطلاع ✓</span>
                          )}
                        </div>
                      )}
                      <h4 className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                        {item.title}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                        {item.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenResource(item)}
                      className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-blue-600 dark:bg-white/5 dark:hover:bg-[#0088ff] text-slate-800 hover:text-white dark:text-slate-100 border border-slate-200 dark:border-white/15 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <span>
                        {item.resource_type === 'video'
                          ? 'مشاهدة الفيديو'
                          : item.resource_type === 'book'
                          ? 'فتح / تحميل الكتاب'
                          : 'عرض المرجع'}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
