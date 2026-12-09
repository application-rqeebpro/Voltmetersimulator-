import React, { useState, useEffect, useCallback } from 'react';
import {
  Download,
  Copy,
  Check,
  Sparkles,
  Image as ImageIcon,
  Maximize2,
  X,
  Share2,
  Loader2,
  CheckCircle2,
  Layers,
  Smartphone,
  Square
} from 'lucide-react';
import { PLATFORM_SERVICES, PlatformServiceItem } from '../data/platformServicesData';
import {
  PosterFormat,
  PosterTheme,
  renderServicePosterDataUrl
} from '../utils/posterCanvasRenderer';

export const OwnerServicesMarketingTab: React.FC = () => {
  const [posterFormat, setPosterFormat] = useState<PosterFormat>('square');
  const [posterTheme, setPosterTheme] = useState<PosterTheme>('daylight');
  const [postersMap, setPostersMap] = useState<Record<string, string>>({});
  const [isRenderingAll, setIsRenderingAll] = useState<boolean>(false);
  const [isDownloadingAll, setIsDownloadingAll] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewService, setPreviewService] = useState<PlatformServiceItem | null>(null);
  const [serviceFilter, setServiceFilter] = useState<'all' | 'new'>('all');

  const newServicesCount = PLATFORM_SERVICES.filter((s) => s.isNew).length;
  const visibleServices =
    serviceFilter === 'new'
      ? PLATFORM_SERVICES.filter((s) => s.isNew)
      : PLATFORM_SERVICES;

  const generateAllPosters = useCallback(async (format: PosterFormat, theme: PosterTheme) => {
    setIsRenderingAll(true);
    const nextMap: Record<string, string> = {};
    for (const service of PLATFORM_SERVICES) {
      const dataUrl = await renderServicePosterDataUrl(service, { format, theme });
      if (dataUrl) {
        nextMap[service.id] = dataUrl;
      }
    }
    setPostersMap(nextMap);
    setIsRenderingAll(false);
  }, []);

  useEffect(() => {
    void generateAllPosters(posterFormat, posterTheme);
  }, [posterFormat, posterTheme, generateAllPosters]);

  const handleDownloadPoster = async (service: PlatformServiceItem) => {
    let url = postersMap[service.id];
    if (!url) {
      url = await renderServicePosterDataUrl(service, {
        format: posterFormat,
        theme: posterTheme
      });
    }
    if (!url) return;

    const a = document.createElement('a');
    a.href = url;
    const dimTag = posterFormat === 'story' ? '1080x1920' : '1080x1080';
    a.download = `engaseel-${service.id}-${posterTheme}-${dimTag}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadAllPosters = async () => {
    if (isDownloadingAll) return;
    setIsDownloadingAll(true);
    try {
      for (const service of PLATFORM_SERVICES) {
        await handleDownloadPoster(service);
        await new Promise((r) => setTimeout(r, 260));
      }
    } finally {
      setIsDownloadingAll(false);
    }
  };

  const handleCopyCaption = (service: PlatformServiceItem) => {
    navigator.clipboard.writeText(service.socialCaption);
    setCopiedId(service.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-4">
      {/* Studio Toolbar Header */}
      <div className="bg-gradient-to-r from-blue-50 via-white to-amber-50/70 dark:from-[#0a1838] dark:via-[#060e22] dark:to-[#0d214a] border border-blue-200 dark:border-[#00d2ff]/30 rounded-2xl p-4 space-y-3 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <ImageIcon className="w-5 h-5 text-blue-600 dark:text-[#00d2ff]" />
              <h4 className="font-black text-sm text-slate-900 dark:text-white">
                استوديو شرح الخدمات وتصاميم النشر على مواقع التواصل الاجتماعي
              </h4>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-[#f59e0b]/20 text-amber-800 dark:text-[#fbbf24] border border-amber-300 dark:border-[#f59e0b]/40">
                {PLATFORM_SERVICES.length} تصاميم جاهزة للتحميل PNG
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              شرح تعريفي شامل لكل خدمة في المنصة مع تصميم بوستر هندسي احترافي عالي الدقة يحمل الشعار الرسمي ورقم الواتساب <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">785500075</span> ونص منشور جاهز للنسخ والنشر المباشر.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadAllPosters}
            disabled={isRenderingAll || isDownloadingAll}
            className="px-4 py-2.5 bg-gradient-to-r from-[#0088ff] to-[#0055ea] hover:from-[#0070d6] hover:to-[#0040b0] text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-lg shadow-[#0088ff]/25 transition active:scale-95 disabled:opacity-60 shrink-0"
          >
            {isDownloadingAll ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري تنزيل الحزمة كاملة...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-[#fbbf24]" />
                <span>تحميل جميع الصور ({PLATFORM_SERVICES.length})</span>
              </>
            )}
          </button>
        </div>

        {/* Format & Theme Selector Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-[#00d2ff]" />
              <span>مقاس التصميم:</span>
            </span>
            <button
              type="button"
              onClick={() => setPosterFormat('square')}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border transition ${
                posterFormat === 'square'
                  ? 'bg-[#0055ea] text-white border-[#0055ea] shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              <Square className="w-3.5 h-3.5" />
              <span>مربع 1080×1080 (فيسبوك / إنستغرام)</span>
            </button>
            <button
              type="button"
              onClick={() => setPosterFormat('story')}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border transition ${
                posterFormat === 'story'
                  ? 'bg-[#0055ea] text-white border-[#0055ea] shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>ستوري 1080×1920 (حالة واتساب / ريلز)</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400">نمط الألوان:</span>
            <button
              type="button"
              onClick={() => setPosterTheme('royal')}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                posterTheme === 'royal'
                  ? 'bg-[#081b45] text-[#fbbf24] border-[#00d2ff] shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              🌌 أزرق ملكي مضيء
            </button>
            <button
              type="button"
              onClick={() => setPosterTheme('daylight')}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                posterTheme === 'daylight'
                  ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              ☀️ نهاري أبيض احترافي
            </button>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400">عرض الخدمات:</span>
            <button
              type="button"
              onClick={() => setServiceFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                serviceFilter === 'all'
                  ? 'bg-[#0055ea] text-white border-[#0055ea] shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              الكل ({PLATFORM_SERVICES.length})
            </button>
            <button
              type="button"
              onClick={() => setServiceFilter('new')}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition flex items-center gap-1 ${
                serviceFilter === 'new'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>الخدمات الجديدة ({newServicesCount})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Services & Posters Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {visibleServices.map((service, index) => {
          const posterSrc = postersMap[service.id];
          const isCopied = copiedId === service.id;

          return (
            <div
              key={service.id}
              className="bg-white dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col gap-3.5 shadow-sm hover:border-blue-400 dark:hover:border-[#00d2ff]/50 transition"
            >
              {/* Top Row: Poster Preview + Explanation */}
              <div className="flex flex-col sm:flex-row gap-3.5">
                {/* Poster Image Preview */}
                <div className="sm:w-44 shrink-0 flex flex-col gap-2">
                  <div
                    onClick={() => setPreviewService(service)}
                    className={`relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 cursor-pointer group ${
                      posterFormat === 'story' ? 'aspect-[9/16] max-h-64 mx-auto w-36 sm:w-full' : 'aspect-square w-full'
                    }`}
                    title="اضغط للتكبير"
                  >
                    {posterSrc && !isRenderingAll ? (
                      <img
                        src={posterSrc}
                        alt={service.title}
                        className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-500 text-[11px]">
                        <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                        <span>جاري التصميم...</span>
                      </div>
                    )}

                    <div className="absolute top-2 left-2 p-1.5 rounded-lg bg-slate-900/70 text-white opacity-0 group-hover:opacity-100 transition">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownloadPoster(service)}
                    disabled={!posterSrc || isRenderingAll}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 transition shadow-xs disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تحميل الصورة PNG</span>
                  </button>
                </div>

                {/* Detailed Service Explanation */}
                <div className="flex-1 min-w-0 space-y-2 text-right">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                        #{index + 1} • {service.badge}
                      </span>
                      {service.isNew && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-black bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40">
                          جديد للترويج ✨
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">
                      {service.englishTag}
                    </span>
                  </div>

                  <h5 className="font-black text-sm text-slate-900 dark:text-white leading-snug">
                    {service.title}
                  </h5>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {service.detailedExplanation}
                  </p>

                  <div className="text-[11px] font-semibold text-blue-700 dark:text-[#00d2ff] bg-blue-50 dark:bg-blue-950/30 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-800/40 inline-block">
                    الفئة المستهدفة: {service.targetAudience}
                  </div>

                  <ul className="space-y-1 pt-0.5">
                    {service.highlights.map((h, i) => (
                      <li key={i} className="text-[11px] text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Ready Social Media Post Copy Box */}
              <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Share2 className="w-3.5 h-3.5 text-blue-600 dark:text-[#00d2ff]" />
                    <span>نص المنشور الجاهز لمواقع التواصل:</span>
                  </span>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleCopyCaption(service)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition border ${
                        isCopied
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white dark:bg-slate-800 text-blue-700 dark:text-[#00d2ff] border-blue-200 dark:border-slate-700 hover:bg-blue-50'
                      }`}
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'تم النسخ!' : 'نسخ المنشور'}</span>
                    </button>

                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(service.socialCaption)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#25D366]/15 hover:bg-[#25D366]/25 text-emerald-800 dark:text-[#25D366] border border-[#25D366]/40 flex items-center gap-1 transition"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>نشر واتساب</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => setPreviewService(service)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 flex items-center gap-1 transition"
                    >
                      <Maximize2 className="w-3 h-3" />
                      <span>معاينة</span>
                    </button>
                  </div>
                </div>

                <pre className="text-[11px] text-slate-600 dark:text-slate-300 whitespace-pre-wrap font-sans leading-relaxed max-h-28 overflow-y-auto bg-white dark:bg-slate-950 p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800">
                  {service.socialCaption}
                </pre>
              </div>
            </div>
          );
        })}
      </div>

      {/* Fullscreen Lightbox Poster Preview */}
      {previewService && (
        <div
          onClick={() => setPreviewService(null)}
          className="fixed inset-0 z-[70] bg-slate-900/75 dark:bg-black/85 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#0a1329] border-2 border-blue-200 dark:border-[#00d2ff]/40 rounded-3xl max-w-2xl w-full p-5 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <h4 className="font-black text-sm text-slate-900 dark:text-white">
                  {previewService.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setPreviewService(null)}
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-100 dark:bg-slate-950 rounded-2xl p-3 flex items-center justify-center border border-slate-200 dark:border-slate-800">
              {postersMap[previewService.id] ? (
                <img
                  src={postersMap[previewService.id]}
                  alt={previewService.title}
                  className="max-h-[58vh] w-auto object-contain rounded-xl shadow-lg"
                />
              ) : (
                <Loader2 className="w-8 h-8 animate-spin text-blue-600 my-16" />
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleDownloadPoster(previewService)}
                className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 transition shadow"
              >
                <Download className="w-4 h-4" />
                <span>تحميل الصورة عالية الدقة (PNG)</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopyCaption(previewService)}
                className="flex-1 py-2.5 px-4 bg-[#0055ea] hover:bg-[#0044bb] text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 transition shadow"
              >
                {copiedId === previewService.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedId === previewService.id ? 'تم نسخ نص المنشور!' : 'نسخ نص منشور السوشيال ميديا'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
