import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Check,
  Cpu,
  Gauge,
  Layers,
  Sparkles,
  X,
} from 'lucide-react';
import { PLATFORM_SERVICES, PlatformServiceItem, ServiceArtworkId } from '../data/platformServicesData';

interface PreLoginServicesShowcaseProps {
  onStartFreeTrial: () => void;
  onGoToRegister: () => void;
}

const SERVICE_IMAGE_MAP: Partial<Record<ServiceArtworkId, string>> = {
  realistic_circuits: '/assets/services/circuit_sim_lab_1796744325915.jpg',
  interactive_breadboard: '/assets/services/breadboard_workbench_1796744325201.jpg',
  fluke_instruments: '/assets/services/digital_multimeter_lab_1796744326354.jpg',
  pid_control: '/assets/services/pid_control_lab_1796744326598.jpg',
  robotic_arm: '/assets/services/robotic_arm_lab_1796744326251.jpg',
  plc_ladder: '/assets/services/plc_automation_lab_1796744326753.jpg',
};

const TechnicalVisualFallback: React.FC<{ service: PlatformServiceItem }> = ({ service }) => {
  const renderArtwork = () => {
    switch (service.id) {
      case 'platform_overview':
        return (
          <svg viewBox="0 0 320 320" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id="ovBg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#081633" />
                <stop offset="100%" stopColor="#0f2957" />
              </linearGradient>
            </defs>
            <rect width="320" height="320" fill="url(#ovBg)" />
            <g stroke="#1e40af" strokeOpacity="0.35" strokeWidth="1">
              <path d="M0 80 H320 M0 160 H320 M0 240 H320 M80 0 V320 M160 0 V320 M240 0 V320" />
            </g>
            <circle cx="160" cy="136" r="66" fill="#0b1f44" stroke="#38bdf8" strokeWidth="2.5" />
            <circle cx="160" cy="136" r="46" fill="none" stroke="#f59e0b" strokeWidth="2" strokeDasharray="8 5" />
            <path d="M126 136 L146 136 L154 114 L166 158 L174 136 L194 136" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="64" y="64" width="22" height="22" rx="5" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.5" />
            <rect x="234" y="64" width="22" height="22" rx="5" fill="#b45309" stroke="#fbbf24" strokeWidth="1.5" />
            <rect x="64" y="186" width="22" height="22" rx="5" fill="#0f766e" stroke="#2dd4bf" strokeWidth="1.5" />
            <rect x="234" y="186" width="22" height="22" rx="5" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.5" />
          </svg>
        );
      case 'rover_3d':
        return (
          <svg viewBox="0 0 320 320" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id="rvBg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#07132a" />
                <stop offset="100%" stopColor="#0f254f" />
              </linearGradient>
            </defs>
            <rect width="320" height="320" fill="url(#rvBg)" />
            <g stroke="#1e3a8a" strokeOpacity="0.4" strokeWidth="1">
              <path d="M0 70 H320 M0 140 H320 M0 210 H320 M70 0 V320 M140 0 V320 M210 0 V320" />
            </g>
            {/* Ultrasonic Waves */}
            <path d="M160 72 Q192 52 224 72" fill="none" stroke="#00d2ff" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
            <path d="M172 88 Q192 75 212 88" fill="none" stroke="#00d2ff" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
            {/* Obstacle Cube */}
            <rect x="220" y="54" width="42" height="42" rx="6" fill="#f59e0b" stroke="#fde68a" strokeWidth="2" />
            {/* Rover Wheels */}
            <rect x="92" y="114" width="22" height="40" rx="5" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
            <rect x="206" y="114" width="22" height="40" rx="5" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
            <rect x="92" y="180" width="22" height="40" rx="5" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
            <rect x="206" y="180" width="22" height="40" rx="5" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
            {/* Rover Chassis */}
            <rect x="112" y="106" width="96" height="122" rx="12" fill="#1e293b" stroke="#38bdf8" strokeWidth="2.5" />
            <rect x="128" y="128" width="64" height="72" rx="8" fill="#0369a1" stroke="#00d2ff" strokeWidth="1.5" />
            {/* HC-SR04 Sensor Head */}
            <rect x="134" y="96" width="52" height="14" rx="4" fill="#0284c7" stroke="#bae6fd" strokeWidth="1.5" />
            <circle cx="148" cy="103" r="4" fill="#e2e8f0" />
            <circle cx="172" cy="103" r="4" fill="#e2e8f0" />
          </svg>
        );
      case 'engineer_factory':
        return (
          <svg viewBox="0 0 320 320" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id="efMatBg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#085948" />
                <stop offset="100%" stopColor="#0b826a" />
              </linearGradient>
            </defs>
            <rect width="320" height="320" fill="url(#efMatBg)" />
            <g stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1">
              <path d="M0 64 H320 M0 128 H320 M0 192 H320 M0 256 H320 M64 0 V320 M128 0 V320 M192 0 V320 M256 0 V320" />
            </g>
            {/* 4 Yellow/Black Wheels */}
            <rect x="74" y="88" width="26" height="44" rx="6" fill="#111827" stroke="#facc15" strokeWidth="2.5" />
            <rect x="220" y="88" width="26" height="44" rx="6" fill="#111827" stroke="#facc15" strokeWidth="2.5" />
            <rect x="74" y="162" width="26" height="44" rx="6" fill="#111827" stroke="#facc15" strokeWidth="2.5" />
            <rect x="220" y="162" width="26" height="44" rx="6" fill="#111827" stroke="#facc15" strokeWidth="2.5" />
            {/* 4 Yellow TT Motors */}
            <rect x="104" y="98" width="22" height="28" rx="4" fill="#f59e0b" />
            <rect x="194" y="98" width="22" height="28" rx="4" fill="#f59e0b" />
            <rect x="104" y="168" width="22" height="28" rx="4" fill="#f59e0b" />
            <rect x="194" y="168" width="22" height="28" rx="4" fill="#f59e0b" />
            {/* Clear Acrylic Chassis */}
            <rect x="108" y="82" width="104" height="132" rx="12" fill="#e0f2fe" fillOpacity="0.28" stroke="#bae6fd" strokeWidth="2.5" />
            {/* Red L298N + Blue Arduino UNO */}
            <rect x="134" y="156" width="52" height="38" rx="5" fill="#dc2626" />
            <rect x="130" y="102" width="60" height="44" rx="5" fill="#0284c7" />
            {/* Jumper Wire Arch */}
            <path d="M148 156 C140 130, 178 130, 168 144" fill="none" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
            {/* Front HC-SR04 Eyes */}
            <rect x="136" y="72" width="48" height="12" rx="3" fill="#0369a1" stroke="#e0f2fe" strokeWidth="1.5" />
            <circle cx="148" cy="78" r="3.5" fill="#f8fafc" />
            <circle cx="172" cy="78" r="3.5" fill="#f8fafc" />
          </svg>
        );
      case 'pneumatics_lab':
        return (
          <svg viewBox="0 0 320 320" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id="pnBg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#071b2e" />
                <stop offset="100%" stopColor="#0c3650" />
              </linearGradient>
            </defs>
            <rect width="320" height="320" fill="url(#pnBg)" />
            <rect x="52" y="92" width="136" height="58" rx="8" fill="#164e63" stroke="#22d3ee" strokeWidth="2.5" />
            <rect x="114" y="96" width="16" height="50" fill="#fbbf24" />
            <rect x="130" y="114" width="132" height="14" rx="4" fill="#cbd5e1" />
            <rect x="256" y="103" width="14" height="36" rx="3" fill="#0ea5e9" />
            <path d="M76 150 V192 H120 M162 150 V192 H144" fill="none" stroke="#38bdf8" strokeWidth="3.5" />
            <rect x="108" y="176" width="52" height="34" rx="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
            <circle cx="222" cy="186" r="22" fill="#0f172a" stroke="#22d3ee" strokeWidth="2.5" />
            <path d="M222 186 L234 174" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
          </svg>
        );
      case 'arduino_uno':
        return (
          <svg viewBox="0 0 320 320" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id="ardBg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#051c24" />
                <stop offset="100%" stopColor="#0b3b42" />
              </linearGradient>
            </defs>
            <rect width="320" height="320" fill="url(#ardBg)" />
            <rect x="52" y="72" width="216" height="142" rx="14" fill="#0f766e" stroke="#2dd4bf" strokeWidth="2.5" />
            <rect x="44" y="96" width="32" height="28" rx="4" fill="#cbd5e1" />
            <rect x="44" y="156" width="28" height="28" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
            <rect x="116" y="128" width="96" height="34" rx="4" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
            <g fill="#fbbf24">
              <rect x="92" y="80" width="12" height="8" rx="1.5" />
              <rect x="112" y="80" width="12" height="8" rx="1.5" />
              <rect x="132" y="80" width="12" height="8" rx="1.5" />
              <rect x="152" y="80" width="12" height="8" rx="1.5" />
              <rect x="172" y="80" width="12" height="8" rx="1.5" />
              <rect x="192" y="80" width="12" height="8" rx="1.5" />
              <rect x="112" y="198" width="12" height="8" rx="1.5" />
              <rect x="132" y="198" width="12" height="8" rx="1.5" />
              <rect x="152" y="198" width="12" height="8" rx="1.5" />
              <rect x="172" y="198" width="12" height="8" rx="1.5" />
            </g>
            <circle cx="232" cy="108" r="6" fill="#22c55e" />
            <circle cx="212" cy="108" r="6" fill="#f59e0b" />
          </svg>
        );
      case 'ai_reports':
        return (
          <svg viewBox="0 0 320 320" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id="aiBg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#171036" />
                <stop offset="100%" stopColor="#2a1659" />
              </linearGradient>
            </defs>
            <rect width="320" height="320" fill="url(#aiBg)" />
            <rect x="78" y="54" width="144" height="184" rx="14" fill="#0f172a" stroke="#a78bfa" strokeWidth="2.5" />
            <path d="M104 94 H196 M104 120 H182 M104 146 H164" stroke="#c4b5fd" strokeWidth="5" strokeLinecap="round" />
            <rect x="104" y="172" width="94" height="38" rx="8" fill="#1e1b4b" stroke="#6366f1" strokeWidth="1.5" />
            <path d="M116 196 L134 184 L152 192 L172 178 L186 186" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="222" cy="186" r="34" fill="#312e81" stroke="#fbbf24" strokeWidth="2.5" />
            <path d="M222 168 V204 M204 186 H240 M210 174 L234 198 M234 174 L210 198" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        );
      case 'academic_map':
        return (
          <svg viewBox="0 0 320 320" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id="mapBg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#071936" />
                <stop offset="100%" stopColor="#0d3261" />
              </linearGradient>
            </defs>
            <rect width="320" height="320" fill="url(#mapBg)" />
            <g stroke="#1e40af" strokeOpacity="0.35" strokeWidth="1">
              <path d="M0 80 H320 M0 160 H320 M0 240 H320 M80 0 V320 M160 0 V320 M240 0 V320" />
            </g>
            <path d="M56 175 L108 118 L160 164 L212 108 L264 152" fill="none" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="56" cy="175" r="18" fill="#0f2957" stroke="#38bdf8" strokeWidth="2.5" />
            <circle cx="108" cy="118" r="18" fill="#0f2957" stroke="#38bdf8" strokeWidth="2.5" />
            <circle cx="160" cy="164" r="18" fill="#0f2957" stroke="#38bdf8" strokeWidth="2.5" />
            <circle cx="212" cy="108" r="18" fill="#0f2957" stroke="#38bdf8" strokeWidth="2.5" />
            <circle cx="264" cy="152" r="22" fill="#f59e0b" stroke="#fde68a" strokeWidth="2.5" />
          </svg>
        );
      case 'digital_library':
        return (
          <svg viewBox="0 0 320 320" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id="libBg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#062324" />
                <stop offset="100%" stopColor="#0c4240" />
              </linearGradient>
            </defs>
            <rect width="320" height="320" fill="url(#libBg)" />
            <rect x="46" y="76" width="68" height="106" rx="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
            <rect x="126" y="64" width="76" height="122" rx="12" fill="#064e3b" stroke="#34d399" strokeWidth="2.5" />
            <polygon points="156,110 178,124 156,138" fill="#ffffff" />
            <rect x="214" y="76" width="64" height="106" rx="10" fill="#1e1b4b" stroke="#fbbf24" strokeWidth="2" />
            <path d="M58 100 H102 M58 118 H94 M226 100 H266 M226 118 H258" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
          </svg>
        );
      default:
        return (
          <div
            className="w-full h-full flex items-center justify-center"
            style={{
              background: `linear-gradient(135deg, ${service.accentHex}33 0%, #091329 55%, ${service.secondaryHex}33 100%)`,
            }}
          >
            <Cpu className="w-16 h-16 text-sky-300 opacity-85" />
          </div>
        );
    }
  };

  return <div className="w-full h-full relative">{renderArtwork()}</div>;
};

export const PreLoginServicesShowcase: React.FC<PreLoginServicesShowcaseProps> = ({
  onStartFreeTrial,
  onGoToRegister,
}) => {
  const [selectedService, setSelectedService] = useState<PlatformServiceItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!selectedService) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedService(null);
      } else if (e.key === 'ArrowLeft') {
        const idx = PLATFORM_SERVICES.findIndex((s) => s.id === selectedService.id);
        const nextIdx = (idx + 1) % PLATFORM_SERVICES.length;
        setSelectedService(PLATFORM_SERVICES[nextIdx]);
      } else if (e.key === 'ArrowRight') {
        const idx = PLATFORM_SERVICES.findIndex((s) => s.id === selectedService.id);
        const prevIdx = (idx - 1 + PLATFORM_SERVICES.length) % PLATFORM_SERVICES.length;
        setSelectedService(PLATFORM_SERVICES[prevIdx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedService]);

  const selectedIndex = selectedService
    ? PLATFORM_SERVICES.findIndex((s) => s.id === selectedService.id)
    : -1;

  const handleCycleService = (dir: 1 | -1) => {
    if (selectedIndex < 0) return;
    const nextIdx = (selectedIndex + dir + PLATFORM_SERVICES.length) % PLATFORM_SERVICES.length;
    setSelectedService(PLATFORM_SERVICES[nextIdx]);
  };

  return (
    <section
      id="platform-services-showcase"
      aria-labelledby="services-showcase-heading"
      className="mt-8 sm:mt-12 pt-8 border-t border-slate-200 dark:border-slate-800/80"
    >
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div className="space-y-1.5 text-right max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-[#00d2ff]">
            <Layers className="w-4 h-4 shrink-0" />
            <span>دليل خدمات المنصة التفاعلية</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{PLATFORM_SERVICES.length} خدمات رئيسية</span>
          </div>
          <h2
            id="services-showcase-heading"
            className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight text-balance"
          >
            استعرض خدمات المختبرات والمعامل الذكيه قبل الدخول
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            اضغط على أي بطاقة خدمة أدناه لعرض شرح تفصيلي لما تقدمه الخدمة والأدوات المتاحة للطلاب والمهندسين داخل المنصة.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartFreeTrial}
          className="self-start md:self-auto px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#040915] text-xs font-black transition whitespace-nowrap shrink-0 flex items-center gap-2 shadow-sm"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>ابدأ التجربة المجانية (24 ساعة)</span>
        </button>
      </div>

      {/* Square Service Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
        {PLATFORM_SERVICES.map((service, idx) => {
          const imgSrc = SERVICE_IMAGE_MAP[service.id];
          const showImg = Boolean(imgSrc) && !failedImages[service.id];
          const numStr = String(idx + 1).padStart(2, '0');

          return (
            <button
              key={service.id}
              type="button"
              onClick={() => setSelectedService(service)}
              className="group relative aspect-square w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-[#00d2ff]/25 bg-slate-900 text-right transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0088ff] shadow-sm hover:shadow-xl"
            >
              {/* Visual Layer (1:1 Photograph or Technical SVG Fallback) */}
              {showImg ? (
                <img
                  src={imgSrc}
                  alt={service.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [service.id]: true }))
                  }
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 transition-transform duration-300 group-hover:scale-105">
                  <TechnicalVisualFallback service={service} />
                </div>
              )}

              {/* Measured Gradient Scrim for WCAG AA Contrast */}
              <div
                className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/45 to-slate-950/15 group-hover:via-slate-950/55 transition-colors"
                aria-hidden="true"
              />

              {/* Top Editorial Index & Category Text (Zero-Pill Clean) */}
              <div className="absolute top-2.5 right-2.5 left-2.5 flex items-center justify-between text-[11px] text-slate-200/95 font-medium">
                <span className="truncate">{service.badge}</span>
                <span className="font-mono tabular-nums text-amber-300 font-bold shrink-0">
                  {numStr}
                </span>
              </div>

              {/* Bottom Title & Interactive Hint */}
              <div className="absolute inset-x-0 bottom-0 p-3 sm:p-3.5 space-y-1.5">
                <h3 className="text-xs sm:text-sm font-black text-white leading-snug line-clamp-2">
                  {service.title}
                </h3>
                <div className="flex items-center justify-between text-[11px] text-sky-300 font-semibold pt-0.5">
                  <span>عرض تفاصيل الخدمة</span>
                  <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1 shrink-0" />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Service Explanation Dialog Modal */}
      {selectedService && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-3 sm:p-6"
          onClick={() => setSelectedService(null)}
        >
          <div
            className="bg-white dark:bg-[#0b152d] border border-slate-200 dark:border-[#00d2ff]/35 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl text-right"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Top Visual Banner */}
            <div className="relative h-52 sm:h-64 w-full bg-slate-900 overflow-hidden">
              {SERVICE_IMAGE_MAP[selectedService.id] && !failedImages[selectedService.id] ? (
                <img
                  src={SERVICE_IMAGE_MAP[selectedService.id]}
                  alt={selectedService.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <TechnicalVisualFallback service={selectedService} />
              )}

              <div
                className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-black/25"
                aria-hidden="true"
              />

              {/* Close & Prev/Next Controls */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedService(null)}
                  aria-label="إغلاق نافذة الخدمة"
                  className="w-9 h-9 rounded-xl bg-slate-950/75 hover:bg-slate-950 text-white border border-white/20 flex items-center justify-center transition"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCycleService(-1)}
                    aria-label="الخدمة السابقة"
                    className="w-9 h-9 rounded-xl bg-slate-950/75 hover:bg-slate-950 text-white border border-white/20 flex items-center justify-center transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <span className="px-2.5 py-1.5 rounded-xl bg-slate-950/75 text-slate-200 text-[11px] font-mono tabular-nums border border-white/15">
                    {selectedIndex + 1} / {PLATFORM_SERVICES.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCycleService(1)}
                    aria-label="الخدمة التالية"
                    className="w-9 h-9 rounded-xl bg-slate-950/75 hover:bg-slate-950 text-white border border-white/20 flex items-center justify-center transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Title Over Visual */}
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 space-y-1">
                <div className="flex items-center gap-2 text-xs text-sky-300 font-medium">
                  <span>{selectedService.badge}</span>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr" className="font-mono text-slate-300">
                    {selectedService.englishTag}
                  </span>
                </div>
                <h3
                  id="service-modal-title"
                  className="text-lg sm:text-xl font-black text-white leading-snug"
                >
                  {selectedService.title}
                </h3>
              </div>
            </div>

            {/* Modal Body: What the Service Does */}
            <div className="p-5 sm:p-6 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-[#00d2ff]">
                  <Gauge className="w-4 h-4 shrink-0" />
                  <span>ما تقوم به هذه الخدمة:</span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                  {selectedService.detailedExplanation}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  أبرز المزايا والأدوات داخل الخدمة:
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  {selectedService.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-bold text-slate-800 dark:text-slate-200">الفئة المستهدفة: </span>
                  <span>{selectedService.targetAudience}</span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedService(null);
                      onGoToRegister();
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold transition whitespace-nowrap"
                  >
                    تسجيل / تفعيل
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedService(null);
                      onStartFreeTrial();
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#040915] text-xs font-black transition whitespace-nowrap flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>جرّبها مجاناً 24 ساعة</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
