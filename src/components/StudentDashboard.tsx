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
  Activity,
  BatteryCharging,
  Printer,
  Wrench,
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
  | 'engineer_factory'
  | 'plc'
  | 'pneumatics'
  | 'arduino'
  | 'calculators';

interface StudentDashboardProps {
  currentUser: StudentUser | null;
  trialStatus: TrialStatus;
  onEnterLab: (tabId: LabTabId) => void;
  onOpenActivationModal?: () => void;
  showOscilloscope?: boolean;
  showMultimeter?: boolean;
  showPowerSupply?: boolean;
  onToggleOscilloscope?: () => void;
  onToggleMultimeter?: () => void;
  onTogglePowerSupply?: () => void;
  onOpenAIAdvisor?: () => void;
  onOpenReportModal?: () => void;
}

const VALID_INTERNAL_TABS: Set<string> = new Set([
  'academic_map',
  'circuit_wizard',
  'workbench',
  'voltmeter',
  'pid',
  'robotics',
  'rover_3d',
  'engineer_factory',
  'plc',
  'pneumatics',
  'arduino',
  'curriculum',
  'calculators',
]);

type LabCategoryFilter = 'all' | 'circuits' | 'robotics_ctrl' | 'automation' | 'study';

function matchesLabCategoryFilter(category: string, filter: LabCategoryFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'circuits') return category === 'electronics' || category === 'circuits';
  if (filter === 'robotics_ctrl') return category === 'robotics' || category === 'control';
  if (filter === 'automation') return category === 'plc' || category === 'pneumatics' || category === 'embedded';
  if (filter === 'study') return category === 'curriculum' || category === 'math';
  return true;
}

function getCategoryLabelAr(category: string): string {
  switch (category) {
    case 'electronics':
      return 'إلكترونيات';
    case 'circuits':
      return 'دوائر كهربائية';
    case 'robotics':
      return 'روبوتات';
    case 'control':
      return 'أنظمة تحكم';
    case 'plc':
      return 'أتمتة PLC';
    case 'pneumatics':
      return 'نيوماتيك';
    case 'embedded':
      return 'أنظمة مدمجة';
    case 'curriculum':
      return 'منهج جامعي';
    case 'math':
      return 'حاسبات';
    default:
      return 'مختبر هندسي';
  }
}

function getLabIcon(iconName: string) {
  switch (iconName) {
    case 'sparkles':
      return <Sparkles className="w-6 h-6 text-amber-500 dark:text-amber-400" />;
    case 'zap':
      return <Zap className="w-6 h-6 text-blue-600 dark:text-[#00d2ff]" />;
    case 'gauge':
      return <Gauge className="w-6 h-6 text-amber-600 dark:text-amber-400" />;
    case 'sliders':
      return <Sliders className="w-6 h-6 text-blue-600 dark:text-[#00d2ff]" />;
    case 'compass':
      return <Compass className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />;
    case 'wind':
      return <Wind className="w-6 h-6 text-sky-600 dark:text-[#00d2ff]" />;
    case 'code':
      return <Code2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />;
    case 'book':
      return <BookOpen className="w-6 h-6 text-amber-600 dark:text-amber-400" />;
    case 'calculator':
      return <Calculator className="w-6 h-6 text-indigo-600 dark:text-[#00d2ff]" />;
    case 'bot':
      return <Bot className="w-6 h-6 text-blue-600 dark:text-[#00d2ff]" />;
    case 'wrench':
      return <Wrench className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />;
    default:
      return <Cpu className="w-6 h-6 text-blue-600 dark:text-[#00d2ff]" />;
  }
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  currentUser,
  trialStatus,
  onEnterLab,
  onOpenActivationModal,
  showOscilloscope = false,
  showMultimeter = false,
  showPowerSupply = false,
  onToggleOscilloscope,
  onToggleMultimeter,
  onTogglePowerSupply,
  onOpenAIAdvisor,
  onOpenReportModal,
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
  const [labFilter, setLabFilter] = useState<LabCategoryFilter>('all');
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

  // Include Academic Map inside the square services/labs hub so students find everything in one place
  const allLabsAndMap = useMemo(() => {
    const hasMap = labs.some((l) => l.id === 'academic_map');
    const academicMapEntry: LabItem = {
      id: 'academic_map',
      name: 'خريطة الميكاترونكس الأكاديمية',
      description: 'دليل تفاعلي لجميع مواد وتخصصات الميكاترونكس من السنة الأولى حتى التخرج.',
      url: 'internal://academic_map',
      category: 'curriculum',
      icon: 'compass',
      is_active: true,
      sort_order: 11,
    };
    return hasMap ? labs : [...labs, academicMapEntry];
  }, [labs]);

  const filteredLabs = useMemo(() => {
    return allLabsAndMap.filter((lab) => matchesLabCategoryFilter(lab.category, labFilter));
  }, [allLabsAndMap, labFilter]);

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

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const remainingHours = Math.floor(trialStatus.remainingSeconds / 3600);
  const remainingMinutes = Math.floor((trialStatus.remainingSeconds % 3600) / 60);

  const labTools = [
    {
      id: 'tool_scope',
      title: 'راسم الإشارة (Oscilloscope)',
      subtitle: 'عرض وتحليل الموجات والترددات ثنائية القناة',
      category: 'جهاز قياس',
      isActive: showOscilloscope,
      icon: <Activity className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />,
      actionLabel: showOscilloscope ? 'مفعّل بالأعلى ✓' : 'تشغيل الراسم',
      onClick: () => onToggleOscilloscope?.(),
    },
    {
      id: 'tool_dmm',
      title: 'الأفوميتر والأوميتر (DMM / Ω)',
      subtitle: 'قياس الجهد والتيار والمقاومات والاستمرارية',
      category: 'جهاز قياس',
      isActive: showMultimeter,
      icon: <Gauge className="w-6 h-6 text-amber-600 dark:text-amber-400" />,
      actionLabel: showMultimeter ? 'مفعّل بالأعلى ✓' : 'تشغيل الأفوميتر',
      onClick: () => onToggleMultimeter?.(),
    },
    {
      id: 'tool_dc',
      title: 'مجهز القدرة (DC Power)',
      subtitle: 'ضبط جهد التغذية وحد التيار للدوائر',
      category: 'مصدر طاقة',
      isActive: showPowerSupply,
      icon: <BatteryCharging className="w-6 h-6 text-rose-600 dark:text-rose-400" />,
      actionLabel: showPowerSupply ? 'مفعّل بالأعلى ✓' : 'تشغيل المصدر',
      onClick: () => onTogglePowerSupply?.(),
    },
    {
      id: 'tool_ai',
      title: 'المشرف المعملي الذكي (AI)',
      subtitle: 'اسأل عن المعادلات وبدائل القطع في اليمن',
      category: 'مساعد ذكي',
      isActive: false,
      icon: <Bot className="w-6 h-6 text-blue-600 dark:text-[#00d2ff]" />,
      actionLabel: 'فتح المحادثة',
      onClick: () => onOpenAIAdvisor?.(),
    },
    {
      id: 'tool_pdf',
      title: 'تقرير المختبر الرسمي (PDF)',
      subtitle: 'توليد وطباعة تقرير عملي باسمك وجامعتك',
      category: 'تقارير جامعية',
      isActive: false,
      icon: <Printer className="w-6 h-6 text-amber-600 dark:text-[#f59e0b]" />,
      actionLabel: 'إنشاء تقرير',
      onClick: () => onOpenReportModal?.(),
    },
    {
      id: 'tool_map',
      title: 'خريطة الميكاترونكس الأكاديمية',
      subtitle: 'تصفح المواد والتخصصات حسب السنة الدراسية',
      category: 'مسار دراسي',
      isActive: false,
      icon: <Compass className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />,
      actionLabel: 'استعراض الخريطة',
      onClick: () => onEnterLab('academic_map'),
    },
  ];

  return (
    <div className="space-y-7 pb-10">
      {/* 1. Student Welcome Header + Compact Quick Wayfinding */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-blue-700 dark:text-[#00d2ff]">
              <span>لوحة الطالب الموحدة</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-600 dark:text-slate-300 font-medium">
                {currentUser?.university || 'جامعات اليمن الهندسية'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-600 dark:text-slate-300 font-medium">
                السنة {currentUser?.academicYear || 1}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight text-balance">
              أهلاً بك،{' '}
              <span className="text-blue-700 dark:text-[#00d2ff]">
                {currentUser ? currentUser.name : 'مهندس المستقبل'}
              </span>
            </h2>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
              {currentUser ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {currentUser.role === 'owner'
                      ? 'صلاحية المالك الكاملة — تصفح واستخدام جميع الخدمات'
                      : 'اشتراك فعّال ومعتمد'}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-bold">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span className="tabular-nums">
                    فترة تجربة مجانية: متبقي {remainingHours}س و {remainingMinutes}د
                  </span>
                </span>
              )}
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>
              <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                <Award className="w-3.5 h-3.5 text-blue-600 dark:text-[#00d2ff]" />
                <span>المختبرات المنجزة: {stats.completed_labs}</span>
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>
              <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                <Video className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>المراجع المشاهدة: {stats.watched_videos}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onEnterLab('circuit_wizard')}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0088ff] to-[#0055ea] hover:from-[#0077ee] hover:to-[#0044cc] text-white text-xs font-black flex items-center gap-2 shadow-md shadow-[#0088ff]/20 transition whitespace-nowrap shrink-0"
            >
              <PlayCircle className="w-4 h-4 shrink-0" />
              <span>دخول المختبر الواقعي</span>
            </button>

            {!currentUser && onOpenActivationModal && (
              <button
                type="button"
                onClick={onOpenActivationModal}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#040915] text-xs font-black flex items-center gap-2 transition whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>تفعيل الاشتراك</span>
              </button>
            )}
          </div>
        </div>

        {/* Fast Section Jump Directory so Students Never Get Lost */}
        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 ml-1">
            الوصول السريع:
          </span>
          <button
            type="button"
            onClick={() => scrollToSection('dashboard-services-grid')}
            className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-[#0e2554] dark:hover:bg-[#163472] text-blue-800 dark:text-[#00d2ff] text-xs font-bold transition whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <Cpu className="w-3.5 h-3.5 shrink-0" />
            <span>الخدمات والمختبرات ({allLabsAndMap.length})</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('dashboard-tools-grid')}
            className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 text-xs font-bold transition whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <Wrench className="w-3.5 h-3.5 shrink-0" />
            <span>أدوات المختبر والقياس ({labTools.length})</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('dashboard-library-grid')}
            className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 text-xs font-bold transition whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>المكتبة والمراجع ({resources.length})</span>
          </button>
        </div>
      </section>

      {/* 2. SERVICES & LABORATORIES — Square Cards Grid */}
      <section id="dashboard-services-grid" className="space-y-4 scroll-mt-28">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-blue-600 dark:text-[#00d2ff] shrink-0" />
              <span>الخدمات والمختبرات الهندسية</span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              اختر أي بطاقة للدخول المباشر إلى بيئة المحاكاة والتطبيق العملي
            </p>
          </div>

          {/* Interactive Category Segmented Filter */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#0a1329] border border-slate-200 dark:border-slate-800 overflow-x-auto no-scrollbar text-xs font-bold">
            {[
              { id: 'all', label: 'الكل' },
              { id: 'circuits', label: 'الدوائر والقياس' },
              { id: 'robotics_ctrl', label: 'الروبوتات والتحكم' },
              { id: 'automation', label: 'PLC والأردوينو' },
              { id: 'study', label: 'المناهج والحاسبات' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLabFilter(tab.id as LabCategoryFilter)}
                className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap shrink-0 ${
                  labFilter === tab.id
                    ? 'bg-[#0055ea] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className="aspect-square rounded-2xl bg-white dark:bg-[#0a1329] border border-slate-200 dark:border-slate-800 p-4 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
            {filteredLabs.map((lab) => {
              const isCompleted = stats.completed_lab_ids.includes(lab.id);
              return (
                <button
                  key={lab.id}
                  type="button"
                  onClick={() => handleOpenLab(lab)}
                  className="group aspect-square w-full rounded-2xl bg-white dark:bg-[#0b152d] border border-slate-200 dark:border-[#00d2ff]/25 hover:border-blue-500 dark:hover:border-[#00d2ff] p-3.5 sm:p-4 flex flex-col justify-between text-right transition-transform duration-200 hover:-translate-y-1 shadow-sm hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0088ff]"
                >
                  {/* Top: Square Icon + Unboxed Category/Done Metadata */}
                  <div className="flex items-start justify-between gap-2 w-full">
                    <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-[#071024] border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      {getLabIcon(lab.icon)}
                    </div>

                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 text-left leading-tight">
                      <span className="block">{getCategoryLabelAr(lab.category)}</span>
                      {isCompleted && (
                        <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          <span>منجز</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Middle: Concise Title + Short Summary */}
                  <div className="space-y-1 my-auto py-1">
                    <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-[#00d2ff] transition-colors line-clamp-2 leading-snug">
                      {lab.name}
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed hidden sm:block">
                      {lab.description}
                    </p>
                  </div>

                  {/* Bottom: Clean Action Footer */}
                  <div className="w-full pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-black text-blue-700 dark:text-[#00d2ff]">
                    <span>دخول المختبر</span>
                    <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1 shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. LAB TOOLS & INSTRUMENTS — Square Cards Grid */}
      <section id="dashboard-tools-grid" className="space-y-4 scroll-mt-28">
        <div className="space-y-0.5">
          <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Wrench className="w-5 h-5 text-amber-600 dark:text-[#f59e0b] shrink-0" />
            <span>أدوات المختبر والقياس والمساعدة</span>
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            أجهزة القياس الحية والمشرف الذكي وتوليد التقارير في بطاقات سريعة الوصول
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-4">
          {labTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={tool.onClick}
              className={`group aspect-square w-full rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between text-right transition-transform duration-200 hover:-translate-y-1 shadow-sm hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0088ff] border ${
                tool.isActive
                  ? 'bg-blue-50 dark:bg-[#0e2554] border-blue-500 dark:border-[#00d2ff] ring-1 ring-blue-500/30'
                  : 'bg-white dark:bg-[#0b152d] border-slate-200 dark:border-[#00d2ff]/25 hover:border-blue-500 dark:hover:border-[#00d2ff]'
              }`}
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-[#071024] border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  {tool.icon}
                </div>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {tool.category}
                </span>
              </div>

              <div className="space-y-1 my-auto py-1">
                <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug line-clamp-2">
                  {tool.title}
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed hidden sm:block">
                  {tool.subtitle}
                </p>
              </div>

              <div
                className={`w-full pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] font-black ${
                  tool.isActive
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-blue-700 dark:text-[#00d2ff]'
                }`}
              >
                <span>{tool.actionLabel}</span>
                <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1 shrink-0" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4. ENGINEERING LIBRARY & REFERENCES — Square Cards Grid */}
      <section id="dashboard-library-grid" className="space-y-4 scroll-mt-28">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>المكتبة والمراجع الهندسية</span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              كتب، شروحات فيديو، وجداول مرجعية منظمة في بطاقات مربعة سهلة التصفح
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="ابحث في المكتبة..."
                className="w-full sm:w-48 pr-8 pl-3 py-1.5 rounded-xl bg-white dark:bg-[#0a1329] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0088ff]"
              />
            </div>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1 bg-white dark:bg-[#0a1329] p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold overflow-x-auto no-scrollbar">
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
                  className={`px-3 py-1 rounded-lg transition whitespace-nowrap shrink-0 ${
                    libraryFilter === tab.id
                      ? 'bg-[#0055ea] text-white shadow-sm'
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
          <div className="text-center py-10 text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-[#0b152d] border border-dashed border-slate-300 dark:border-slate-800 rounded-2xl">
            لا توجد موارد مطابقة في هذا التصنيف حالياً.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
            {filteredResources.map((item) => {
              const isWatched = stats.watched_video_ids.includes(item.id);
              const meta =
                item.resource_type === 'book'
                  ? {
                      label: 'كتاب هندسي',
                      action: 'فتح الكتاب',
                      icon: <BookOpen className="w-6 h-6 text-blue-600 dark:text-[#00d2ff]" />,
                    }
                  : item.resource_type === 'video'
                  ? {
                      label: 'فيديو تطبيقي',
                      action: 'مشاهدة الفيديو',
                      icon: <Video className="w-6 h-6 text-amber-600 dark:text-amber-400" />,
                    }
                  : {
                      label: 'مرجع علمي',
                      action: 'عرض المرجع',
                      icon: <FileText className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />,
                    };

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenResource(item)}
                  className="group relative aspect-square w-full rounded-2xl bg-white dark:bg-[#0b152d] border border-slate-200 dark:border-[#00d2ff]/25 hover:border-blue-500 dark:hover:border-[#00d2ff] overflow-hidden text-right transition-transform duration-200 hover:-translate-y-1 shadow-sm hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0088ff] flex flex-col justify-between"
                >
                  {item.cover_url ? (
                    <>
                      <img
                        src={item.cover_url}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div
                        className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/55 to-slate-950/20"
                        aria-hidden="true"
                      />
                      <div className="relative z-10 p-3.5 flex items-center justify-between text-[11px] font-bold text-sky-200 w-full">
                        <span>{meta.label}</span>
                        {isWatched && (
                          <span className="text-emerald-300 inline-flex items-center gap-0.5">
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span>تم الاطلاع</span>
                          </span>
                        )}
                      </div>
                      <div className="relative z-10 p-3.5 space-y-1.5 w-full">
                        <h4 className="text-xs sm:text-sm font-black text-white leading-snug line-clamp-2">
                          {item.title}
                        </h4>
                        <div className="flex items-center justify-between text-[11px] font-bold text-sky-300 pt-1">
                          <span>{meta.action}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="p-3.5 sm:p-4 flex-1 w-full flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2 w-full">
                        <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-[#071024] border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                          {meta.icon}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 text-left leading-tight">
                          <span className="block">{meta.label}</span>
                          {isWatched && (
                            <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                              <span>تم الاطلاع</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1 my-auto py-1">
                        <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-[#00d2ff] transition-colors line-clamp-2 leading-snug">
                          {item.title}
                        </h4>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed hidden sm:block">
                          {item.description}
                        </p>
                      </div>

                      <div className="w-full pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-black text-blue-700 dark:text-[#00d2ff]">
                        <span>{meta.action}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
