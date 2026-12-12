import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  Square,
  Film,
  Mic,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Megaphone,
  Upload,
  StopCircle,
  Target,
  Monitor,
  AlertCircle,
  Music,
} from 'lucide-react';
import { PLATFORM_SERVICES, PlatformServiceItem } from '../data/platformServicesData';
import {
  PosterFormat,
  PosterTheme,
  loadLogoImage,
  renderServicePosterDataUrl,
} from '../utils/posterCanvasRenderer';
import {
  PROMO_VIDEO_CAMPAIGNS,
  PromoVideoCampaign,
  YEMENI_VOICE_PERSONAS,
  YemeniVoicePersona,
  buildVideoCampaignFromService,
} from '../data/promoCampaignsData';
import {
  ExportVideoResult,
  VideoAspect,
  base64ToBlobUrl,
  exportPromoVideoWithAudio,
  getCampaignBaseDuration,
  getVideoDimensions,
  renderPromoVideoFrame,
  resolveSceneAtTime,
} from '../utils/promoVideoRenderer';

type StudioSection = 'video_studio' | 'posters' | 'sponsored_ads';

export const OwnerServicesMarketingTab: React.FC = () => {
  const [studioSection, setStudioSection] = useState<StudioSection>('video_studio');

  // =========================================================
  // SECTION 1: VIDEO & YEMENI VOICEOVER STUDIO STATE
  // =========================================================
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(PROMO_VIDEO_CAMPAIGNS[0].id);
  const [customServiceIdForVideo, setCustomServiceIdForVideo] = useState<string>(PLATFORM_SERVICES[0].id);
  const [useCustomServiceVideo, setUseCustomServiceVideo] = useState<boolean>(false);

  const activeCampaign: PromoVideoCampaign = useCustomServiceVideo
    ? buildVideoCampaignFromService(
        PLATFORM_SERVICES.find((s) => s.id === customServiceIdForVideo) || PLATFORM_SERVICES[0]
      )
    : PROMO_VIDEO_CAMPAIGNS.find((c) => c.id === selectedCampaignId) || PROMO_VIDEO_CAMPAIGNS[0];

  const [videoAspect, setVideoAspect] = useState<VideoAspect>(activeCampaign.recommendedAspect);
  const [voicePersonaId, setVoicePersonaId] = useState<YemeniVoicePersona['id']>('yemeni_energetic');
  const [editableScript, setEditableScript] = useState<string>(activeCampaign.yemeniVoiceoverScript);
  const [includeAmbientMusic, setIncludeAmbientMusic] = useState<boolean>(true);

  // Generated or Uploaded Voiceover State (keyed per campaign or current active)
  const [voiceAudioUrl, setVoiceAudioUrl] = useState<string | null>(null);
  const [voiceAudioDuration, setVoiceAudioDuration] = useState<number | null>(null);
  const [isGeneratingVoice, setIsGeneratingVoice] = useState<boolean>(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceSuccessMsg, setVoiceSuccessMsg] = useState<string | null>(null);

  // Optional direct microphone recording for owner's own voice
  const [isRecordingMic, setIsRecordingMic] = useState<boolean>(false);
  const micRecorderRef = useRef<MediaRecorder | null>(null);
  const micChunksRef = useRef<BlobPart[]>([]);

  // Live Canvas Video Playback State
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const voiceAudioElRef = useRef<HTMLAudioElement | null>(null);
  const [isPlayingPreview, setIsPlayingPreview] = useState<boolean>(false);
  const [previewElapsed, setPreviewElapsed] = useState<number>(0);
  const [logoImgState, setLogoImgState] = useState<HTMLImageElement | null>(null);

  // Video Export State
  const [isExportingVideo, setIsExportingVideo] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportStatusMsg, setExportStatusMsg] = useState<string>('');
  const [exportedVideoUrl, setExportedVideoUrl] = useState<string | null>(null);
  const [exportedVideoExt, setExportedVideoExt] = useState<'mp4' | 'webm'>('webm');
  const [exportError, setExportError] = useState<string | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  // Copy states
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // =========================================================
  // SECTION 2: POSTERS STATE
  // =========================================================
  const [posterFormat, setPosterFormat] = useState<PosterFormat>('square');
  const [posterTheme, setPosterTheme] = useState<PosterTheme>('daylight');
  const [postersMap, setPostersMap] = useState<Record<string, string>>({});
  const [isRenderingAll, setIsRenderingAll] = useState<boolean>(false);
  const [isDownloadingAll, setIsDownloadingAll] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewService, setPreviewService] = useState<PlatformServiceItem | null>(null);
  const [serviceFilter, setServiceFilter] = useState<'all' | 'new'>('all');

  // =========================================================
  // SECTION 3: SPONSORED ADS PLANNER STATE
  // =========================================================
  const [selectedAdServiceId, setSelectedAdServiceId] = useState<string>(PLATFORM_SERVICES[0].id);

  // Load logo once
  useEffect(() => {
    loadLogoImage().then((img) => {
      if (img) setLogoImgState(img);
    });
  }, []);

  // Sync script & recommended aspect when switching campaigns
  useEffect(() => {
    setEditableScript(activeCampaign.yemeniVoiceoverScript);
    setVideoAspect(activeCampaign.recommendedAspect);
    setIsPlayingPreview(false);
    setPreviewElapsed(0);
    setVoiceAudioUrl(null);
    setVoiceAudioDuration(null);
    setVoiceError(null);
    setVoiceSuccessMsg(null);
    setExportedVideoUrl(null);
    setExportError(null);
  }, [activeCampaign.id]);

  const effectiveTotalDuration =
    voiceAudioDuration && voiceAudioDuration > 2
      ? voiceAudioDuration + 0.8
      : getCampaignBaseDuration(activeCampaign);

  // Draw static or animated frame on preview canvas
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height } = getVideoDimensions(videoAspect);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    renderPromoVideoFrame(
      ctx,
      width,
      height,
      activeCampaign,
      previewElapsed,
      effectiveTotalDuration,
      logoImgState,
      videoAspect
    );
  }, [activeCampaign, previewElapsed, effectiveTotalDuration, logoImgState, videoAspect, studioSection]);

  // Real-time preview loop
  useEffect(() => {
    if (!isPlayingPreview) return;
    let rafId = 0;
    const startOffset = previewElapsed;
    const startPerf = performance.now();

    if (voiceAudioElRef.current && voiceAudioUrl) {
      try {
        voiceAudioElRef.current.currentTime = Math.min(
          startOffset,
          Math.max(0, (voiceAudioDuration || 1) - 0.1)
        );
        void voiceAudioElRef.current.play();
      } catch {
        // ignore audio play block
      }
    }

    const tick = () => {
      const nextTime = startOffset + (performance.now() - startPerf) / 1000;
      if (nextTime >= effectiveTotalDuration) {
        setPreviewElapsed(0);
        setIsPlayingPreview(false);
        if (voiceAudioElRef.current) {
          voiceAudioElRef.current.pause();
          voiceAudioElRef.current.currentTime = 0;
        }
        return;
      }
      setPreviewElapsed(nextTime);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (voiceAudioElRef.current) {
        voiceAudioElRef.current.pause();
      }
    };
  }, [isPlayingPreview, effectiveTotalDuration, voiceAudioUrl, voiceAudioDuration]);

  const handleTogglePlayPreview = () => {
    setIsPlayingPreview((prev) => !prev);
  };

  const handleRestartPreview = () => {
    setIsPlayingPreview(false);
    setPreviewElapsed(0);
    if (voiceAudioElRef.current) {
      voiceAudioElRef.current.pause();
      voiceAudioElRef.current.currentTime = 0;
    }
    setTimeout(() => setIsPlayingPreview(true), 40);
  };

  // Generate Authentic Yemeni AI Voiceover via /api/tts-yemeni
  const handleGenerateYemeniVoice = async () => {
    const cleanScript = editableScript.trim();
    if (!cleanScript) {
      setVoiceError('يرجى كتابة نص التعليق الصوتي اليمني أولاً.');
      return;
    }
    const persona =
      YEMENI_VOICE_PERSONAS.find((p) => p.id === voicePersonaId) || YEMENI_VOICE_PERSONAS[0];

    setIsGeneratingVoice(true);
    setVoiceError(null);
    setVoiceSuccessMsg(null);

    try {
      const res = await fetch('/api/tts-yemeni', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanScript,
          voiceName: persona.voiceName,
          dialectPreset: persona.id,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.audioBase64) {
        throw new Error(data?.error || 'تعذر توليد التعليق الصوتي اليمني.');
      }

      const { url } = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
      setVoiceAudioUrl(url);

      // Probe WAV duration
      const probe = new Audio(url);
      probe.onloadedmetadata = () => {
        if (probe.duration && isFinite(probe.duration)) {
          setVoiceAudioDuration(probe.duration);
        }
      };

      setVoiceSuccessMsg(
        `تم توليد التعليق الصوتي اليمني بنجاح (${persona.label}) — جاهز للاستماع ودمجه مع الفيديو!`
      );
    } catch (err: any) {
      setVoiceError(err?.message || 'حدث خطأ أثناء توليد التعليق الصوتي.');
    } finally {
      setIsGeneratingVoice(false);
    }
  };

  // Upload custom audio file
  const handleUploadVoiceFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setVoiceAudioUrl(url);
    setVoiceError(null);
    setVoiceSuccessMsg(`تم إرفاق الملف الصوتي: ${file.name}`);
    const probe = new Audio(url);
    probe.onloadedmetadata = () => {
      if (probe.duration && isFinite(probe.duration)) {
        setVoiceAudioDuration(probe.duration);
      }
    };
  };

  // Record owner's own voice directly via microphone
  const handleToggleMicRecord = async () => {
    if (isRecordingMic && micRecorderRef.current) {
      micRecorderRef.current.stop();
      setIsRecordingMic(false);
      return;
    }
    setVoiceError(null);
    setVoiceSuccessMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      micChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) micChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(micChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setVoiceAudioUrl(url);
        setVoiceSuccessMsg('تم حفظ تسجيلك الصوتي اليمني بنجاح — جاهز للدمج مع الفيديو!');
        const probe = new Audio(url);
        probe.onloadedmetadata = () => {
          if (probe.duration && isFinite(probe.duration)) {
            setVoiceAudioDuration(probe.duration);
          }
        };
      };
      micRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingMic(true);
    } catch {
      setVoiceError('تعذر الوصول إلى الميكروفون. يرجى منح إذن الميكروفون في المتصفح.');
    }
  };

  // Export animated video + synced Yemeni audio
  const handleExportVideo = async () => {
    if (isExportingVideo) return;
    setIsPlayingPreview(false);
    setIsExportingVideo(true);
    setExportProgress(0);
    setExportStatusMsg('جاري تجهيز مشاهد الفيديو...');
    setExportError(null);
    setExportedVideoUrl(null);

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const result: ExportVideoResult = await exportPromoVideoWithAudio({
        campaign: activeCampaign,
        aspect: videoAspect,
        audioUrl: voiceAudioUrl,
        includeAmbientMusic,
        onProgress: (pct, msg) => {
          setExportProgress(pct);
          setExportStatusMsg(msg);
        },
        abortSignal: controller.signal,
      });

      const videoUrl = URL.createObjectURL(result.blob);
      setExportedVideoUrl(videoUrl);
      setExportedVideoExt(result.extension);
      setExportProgress(100);
      setExportStatusMsg('تم إنشاء الفيديو الإعلاني بجودة عالية! جاهز للتحميل والنشر.');

      // Trigger download immediately
      const a = document.createElement('a');
      a.href = videoUrl;
      a.download = `engaseel-${activeCampaign.id}-${videoAspect.replace(':', 'x')}.${result.extension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err: any) {
      setExportError(err?.message || 'حدث خطأ أثناء تصدير الفيديو.');
    } finally {
      setIsExportingVideo(false);
      exportAbortRef.current = null;
    }
  };

  const handleCopyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // =========================================================
  // SECTION 2: POSTERS LOGIC
  // =========================================================
  const newServicesCount = PLATFORM_SERVICES.filter((s) => s.isNew).length;
  const visibleServices =
    serviceFilter === 'new' ? PLATFORM_SERVICES.filter((s) => s.isNew) : PLATFORM_SERVICES;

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
    if (studioSection === 'posters' || Object.keys(postersMap).length === 0) {
      void generateAllPosters(posterFormat, posterTheme);
    }
  }, [posterFormat, posterTheme, generateAllPosters, studioSection]);

  const handleDownloadPoster = async (service: PlatformServiceItem) => {
    let url = postersMap[service.id];
    if (!url) {
      url = await renderServicePosterDataUrl(service, {
        format: posterFormat,
        theme: posterTheme,
      });
    }
    if (!url) return;

    const a = document.createElement('a');
    a.href = url;
    const dimTag =
      posterFormat === 'story' ? '1080x1920' : posterFormat === 'landscape' ? '1200x628' : '1080x1080';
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

  const activeSceneInfo = resolveSceneAtTime(activeCampaign, previewElapsed, effectiveTotalDuration);
  const selectedAdService =
    PLATFORM_SERVICES.find((s) => s.id === selectedAdServiceId) || PLATFORM_SERVICES[0];

  return (
    <div className="space-y-4">
      {/* Studio Top Navigation Bar */}
      <div className="bg-gradient-to-r from-blue-50 via-white to-amber-50/70 dark:from-[#0a1838] dark:via-[#060e22] dark:to-[#0d214a] border border-blue-200 dark:border-[#00d2ff]/30 rounded-2xl p-3.5 sm:p-4 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Megaphone className="w-5 h-5 text-blue-600 dark:text-[#00d2ff]" />
              <h4 className="font-black text-sm sm:text-base text-slate-900 dark:text-white">
                استوديو الإعلانات الممولة والفيديو (بتعليق صوتي يمني) والصور التسويقية
              </h4>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-[#f59e0b]/20 text-amber-800 dark:text-[#fbbf24] border border-amber-300 dark:border-[#f59e0b]/40">
                فيديوهات + تعليق صوتي يمني + صور HD
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              أنتِج الفيديو التعريفي الكامل للمنصة وفيديوهات إعلانية متنوعة بتعليق صوتي يمني، مع بوسترات وصور بجميع المقاسات ونصوص حملات ممولة جاهزة للنشر على فيسبوك وإنستغرام وتيك توك وواتساب.
            </p>
          </div>
        </div>

        {/* 3 Studio Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setStudioSection('video_studio')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 border transition ${
              studioSection === 'video_studio'
                ? 'bg-gradient-to-r from-[#0055ea] to-[#0088ff] text-white border-[#0088ff] shadow-md'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
            }`}
          >
            <Film className="w-4 h-4" />
            <span>استوديو الفيديو والتعليق الصوتي اليمني ({PROMO_VIDEO_CAMPAIGNS.length} + 14 خدمة)</span>
          </button>

          <button
            type="button"
            onClick={() => setStudioSection('posters')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 border transition ${
              studioSection === 'posters'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-emerald-600 shadow-md'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>الصور والبوسترات الإعلانية ({PLATFORM_SERVICES.length} خدمة)</span>
          </button>

          <button
            type="button"
            onClick={() => setStudioSection('sponsored_ads')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 border transition ${
              studioSection === 'sponsored_ads'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 border-amber-500 shadow-md'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
            }`}
          >
            <Target className="w-4 h-4" />
            <span>حزم الإعلانات الممولة والاستهداف</span>
          </button>
        </div>
      </div>

      {/* =========================================================
          SECTION 1: VIDEO & YEMENI VOICEOVER STUDIO
         ========================================================= */}
      {studioSection === 'video_studio' && (
        <div className="space-y-4">
          {/* Campaign Preset Selector Grid */}
          <div className="bg-white dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Film className="w-4 h-4 text-blue-600 dark:text-[#00d2ff]" />
                <h5 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                  1. اختر نوع الفيديو الترويجي (الفيديو الكامل أو الفيديوهات المتنوعة):
                </h5>
              </div>
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                كل فيديو قابل للتعديل والتصدير مع صوت يمني
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {PROMO_VIDEO_CAMPAIGNS.map((camp) => {
                const isSelected = !useCustomServiceVideo && selectedCampaignId === camp.id;
                return (
                  <button
                    key={camp.id}
                    type="button"
                    onClick={() => {
                      setUseCustomServiceVideo(false);
                      setSelectedCampaignId(camp.id);
                    }}
                    className={`p-3 rounded-xl border text-right transition flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-[#0a1d47] border-blue-500 dark:border-[#00d2ff] ring-2 ring-blue-500/20'
                        : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300">
                        {camp.categoryLabel}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        {camp.scenes.length} مشاهد • {camp.recommendedAspect}
                      </span>
                    </div>
                    <div className="font-black text-xs text-slate-900 dark:text-white leading-snug">
                      {camp.title}
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 line-clamp-2">
                      {camp.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Or generate a custom video for ANY of the 14 individual services */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
                أو أنشئ فيديو إعلاني مخصص لأي خدمة من الـ 14 خدمة:
              </span>
              <select
                value={customServiceIdForVideo}
                onChange={(e) => {
                  setCustomServiceIdForVideo(e.target.value);
                  setUseCustomServiceVideo(true);
                }}
                className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-blue-500"
              >
                {PLATFORM_SERVICES.map((svc, idx) => (
                  <option key={svc.id} value={svc.id}>
                    #{idx + 1} — {svc.title} ({svc.badge})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setUseCustomServiceVideo(true)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition shrink-0 ${
                  useCustomServiceVideo
                    ? 'bg-emerald-600 text-white shadow'
                    : 'bg-blue-600 hover:bg-blue-500 text-white'
                }`}
              >
                تفعيل فيديو الخدمة
              </button>
            </div>
          </div>

          {/* Main 2-Column Video Workspace: Left = Live Canvas Video Player & Export | Right = Yemeni Voiceover & Script */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Video Preview + Format + Exporter */}
            <div className="xl:col-span-6 bg-white dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Play className="w-4 h-4 text-blue-600 dark:text-[#00d2ff]" />
                  <span>2. معاينة الفيديو الحيّة والتصدير:</span>
                </h5>

                {/* Aspect Ratio Buttons */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setVideoAspect('16:9')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition ${
                      videoAspect === '16:9'
                        ? 'bg-[#0055ea] text-white border-[#0055ea]'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Monitor className="w-3 h-3" />
                    <span>16:9 يوتيوب</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVideoAspect('9:16')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition ${
                      videoAspect === '9:16'
                        ? 'bg-[#0055ea] text-white border-[#0055ea]'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" />
                    <span>9:16 ريلز/تيك توك</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVideoAspect('1:1')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition ${
                      videoAspect === '1:1'
                        ? 'bg-[#0055ea] text-white border-[#0055ea]'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Square className="w-3 h-3" />
                    <span>1:1 مربع</span>
                  </button>
                </div>
              </div>

              {/* Canvas Video Stage */}
              <div className="bg-[#030816] rounded-2xl p-2.5 border border-slate-800 flex flex-col items-center justify-center relative">
                <canvas
                  ref={previewCanvasRef}
                  className={`rounded-xl shadow-2xl border border-[#00d2ff]/25 bg-[#030816] ${
                    videoAspect === '9:16'
                      ? 'max-h-[430px] w-auto aspect-[9/16]'
                      : videoAspect === '1:1'
                      ? 'max-h-[380px] w-auto aspect-square'
                      : 'w-full aspect-video'
                  }`}
                />

                {/* Hidden synchronized audio element */}
                {voiceAudioUrl && (
                  <audio ref={voiceAudioElRef} src={voiceAudioUrl} preload="auto" className="hidden" />
                )}
              </div>

              {/* Player Controls + Scene Scrubber */}
              <div className="space-y-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTogglePlayPreview}
                      className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black flex items-center gap-1.5 shadow transition"
                    >
                      {isPlayingPreview ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isPlayingPreview ? 'إيقاف مؤقت' : 'تشغيل المعاينة بالصوت'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleRestartPreview}
                      className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 transition"
                      title="إعادة من البداية"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 flex items-center gap-2">
                    <span>
                      المشهد {activeSceneInfo.sceneIndex + 1}/{activeCampaign.scenes.length}
                    </span>
                    <span className="text-blue-600 dark:text-[#00d2ff] font-bold">
                      {previewElapsed.toFixed(1)}s / {effectiveTotalDuration.toFixed(1)}s
                    </span>
                  </div>
                </div>

                {/* Interactive Timeline Slider */}
                <input
                  type="range"
                  min={0}
                  max={effectiveTotalDuration}
                  step={0.1}
                  value={previewElapsed}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setIsPlayingPreview(false);
                    setPreviewElapsed(val);
                  }}
                  className="w-full accent-blue-600 cursor-pointer"
                />

                {/* Scene Quick Jump Chips */}
                <div className="flex flex-wrap gap-1 pt-1">
                  {activeCampaign.scenes.map((sc, idx) => {
                    const baseTotal = getCampaignBaseDuration(activeCampaign);
                    let startSum = 0;
                    for (let i = 0; i < idx; i++) startSum += activeCampaign.scenes[i].durationSec;
                    const targetTime = (startSum / baseTotal) * effectiveTotalDuration + 0.05;
                    const active = activeSceneInfo.sceneIndex === idx;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => {
                          setIsPlayingPreview(false);
                          setPreviewElapsed(targetTime);
                        }}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition ${
                          active
                            ? 'bg-amber-500 text-slate-950 border-amber-500'
                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {sc.badge}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Export Options & Action */}
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-500/30 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeAmbientMusic}
                      onChange={(e) => setIncludeAmbientMusic(e.target.checked)}
                      className="rounded accent-emerald-600 w-4 h-4"
                    />
                    <Music className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>إضافة خلفية موسيقية تقنية هادئة للفيديو</span>
                  </label>

                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    {voiceAudioUrl ? '✅ مسار الصوت اليمني مرفق' : 'ℹ️ بدون تعليق صوتي بعد (سيتم التصدير بالموسيقى)'}
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleExportVideo}
                    disabled={isExportingVideo}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition disabled:opacity-60"
                  >
                    {isExportingVideo ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>جاري إنشاء الفيديو ({exportProgress}%)...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4 text-[#fbbf24]" />
                        <span>تصدير وتحميل الفيديو النهائي ({videoAspect})</span>
                      </>
                    )}
                  </button>

                  {isExportingVideo && (
                    <button
                      type="button"
                      onClick={() => exportAbortRef.current?.abort()}
                      className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
                    >
                      إلغاء
                    </button>
                  )}
                </div>

                {exportStatusMsg && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                      {exportStatusMsg}
                    </div>
                    {isExportingVideo && (
                      <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-200"
                          style={{ width: `${exportProgress}%` }}
                        />
                      </div>
                    )}
                  </div>
                )}

                {exportError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/40 text-xs text-rose-700 dark:text-rose-300 font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{exportError}</span>
                  </div>
                )}

                {exportedVideoUrl && (
                  <div className="pt-2 space-y-2 border-t border-emerald-200 dark:border-emerald-800/40">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-emerald-800 dark:text-emerald-300">
                        🎬 معاينة ملف الفيديو النهائي المُصدّر:
                      </span>
                      <a
                        href={exportedVideoUrl}
                        download={`engaseel-${activeCampaign.id}-${videoAspect.replace(':', 'x')}.${exportedVideoExt}`}
                        className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>حفظ الفيديو (.{exportedVideoExt})</span>
                      </a>
                    </div>
                    <video
                      src={exportedVideoUrl}
                      controls
                      className="w-full max-h-60 rounded-xl border border-slate-300 dark:border-slate-700 bg-black"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Yemeni Voiceover Generator + Sponsored Ad Copy */}
            <div className="xl:col-span-6 space-y-4">
              {/* Voiceover Studio Card */}
              <div className="bg-white dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h5 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Mic className="w-4 h-4 text-amber-500" />
                    <span>3. التعليق الصوتي اليمني الأصيل (AI + تسجيل مباشر):</span>
                  </h5>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300">
                    لهجة يمنية احترافية
                  </span>
                </div>

                {/* Yemeni Persona Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {YEMENI_VOICE_PERSONAS.map((persona) => (
                    <button
                      key={persona.id}
                      type="button"
                      onClick={() => setVoicePersonaId(persona.id)}
                      className={`p-2.5 rounded-xl border text-right transition ${
                        voicePersonaId === persona.id
                          ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 text-amber-900 dark:text-amber-200 ring-1 ring-amber-500/30'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="font-black text-[11px]">{persona.label}</div>
                      <div className="text-[10px] opacity-80 mt-0.5 line-clamp-2">{persona.description}</div>
                    </button>
                  ))}
                </div>

                {/* Editable Yemeni Script */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      نص التعليق الصوتي باللهجة اليمنية (يمكنك التعديل بحرية):
                    </label>
                    <button
                      type="button"
                      onClick={() => setEditableScript(activeCampaign.yemeniVoiceoverScript)}
                      className="text-[10px] font-bold text-blue-600 dark:text-[#00d2ff] hover:underline"
                    >
                      استعادة النص الأصلي
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    value={editableScript}
                    onChange={(e) => setEditableScript(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:border-amber-500"
                    placeholder="اكتب نص الإعلان باللهجة اليمنية..."
                  />
                </div>

                {/* Voice Actions: AI Generate / Mic Record / File Upload */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleGenerateYemeniVoice}
                    disabled={isGeneratingVoice}
                    className="flex-1 min-w-[200px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#f59e0b] to-[#d97706] hover:from-[#fbbf24] hover:to-[#b45309] text-[#040915] text-xs font-black flex items-center justify-center gap-2 shadow-md transition disabled:opacity-60"
                  >
                    {isGeneratingVoice ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>جاري توليد الصوت اليمني...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>توليد التعليق الصوتي اليمني بالذكاء الاصطناعي</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMicRecord}
                    className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                      isRecordingMic
                        ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                        : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {isRecordingMic ? <StopCircle className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    <span>{isRecordingMic ? 'إيقاف التسجيل' : 'سجّل بصوتك'}</span>
                  </button>

                  <label className="px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-200 cursor-pointer transition">
                    <Upload className="w-4 h-4" />
                    <span>رفع صوت MP3/WAV</span>
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={handleUploadVoiceFile}
                      className="hidden"
                    />
                  </label>
                </div>

                {voiceError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/40 text-xs text-rose-700 dark:text-rose-300 font-bold flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{voiceError}</span>
                  </div>
                )}

                {voiceSuccessMsg && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/40 text-xs text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{voiceSuccessMsg}</span>
                  </div>
                )}

                {/* Audio Preview & Download WAV */}
                {voiceAudioUrl && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-amber-300 dark:border-amber-500/40 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                        <Volume2 className="w-4 h-4" />
                        <span>ملف التعليق الصوتي اليمني الجاهز ({voiceAudioDuration ? `${voiceAudioDuration.toFixed(1)} ثانية` : '...'}):</span>
                      </span>
                      <a
                        href={voiceAudioUrl}
                        download={`engaseel-yemeni-voice-${activeCampaign.id}.wav`}
                        className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#040915] text-[11px] font-black flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        <span>تحميل الصوت WAV</span>
                      </a>
                    </div>
                    <audio src={voiceAudioUrl} controls className="w-full h-9" />
                  </div>
                )}
              </div>

              {/* Sponsored Post Copy for Video Campaign */}
              <div className="bg-white dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5 shadow-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-black text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Share2 className="w-4 h-4 text-blue-600 dark:text-[#00d2ff]" />
                    <span>نص الإعلان الممول المرافق لهذا الفيديو:</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          `video_ad_${activeCampaign.id}`,
                          `${activeCampaign.sponsoredHook}\n\n${activeCampaign.sponsoredBody}\n\n${activeCampaign.hashtags}`
                        )
                      }
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition ${
                        copiedKey === `video_ad_${activeCampaign.id}`
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-[#00d2ff] border-blue-200 dark:border-slate-700'
                      }`}
                    >
                      {copiedKey === `video_ad_${activeCampaign.id}` ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedKey === `video_ad_${activeCampaign.id}` ? 'تم النسخ!' : 'نسخ الإعلان الممول'}
                      </span>
                    </button>

                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `${activeCampaign.sponsoredHook}\n\n${activeCampaign.sponsoredBody}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#25D366]/15 hover:bg-[#25D366]/25 text-emerald-800 dark:text-[#25D366] border border-[#25D366]/40 flex items-center gap-1"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>واتساب</span>
                    </a>
                  </div>
                </div>

                <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1.5 rounded-lg border border-amber-200 dark:border-amber-700/40">
                  جملة الجذب الأولى (Hook): {activeCampaign.sponsoredHook}
                </div>

                <pre className="text-[11px] text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-sans leading-relaxed max-h-36 overflow-y-auto bg-slate-50 dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  {activeCampaign.sponsoredBody}
                  {'\n\n'}
                  {activeCampaign.hashtags}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          SECTION 2: PROMO POSTERS & SPONSORED IMAGES (14 SERVICES)
         ========================================================= */}
      {studioSection === 'posters' && (
        <div className="space-y-4">
          {/* Format & Theme Selector Bar */}
          <div className="bg-white dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="text-xs text-slate-600 dark:text-slate-300">
                اختر مقاس الصورة المناسب لحملتك (مربع، ستوري/ريلز، أو بانر إعلان ممول أفقي) وحمّل الصور عالية الدقة فوراً.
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
                  <span>ستوري 1080×1920 (واتساب / ريلز)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPosterFormat('landscape')}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border transition ${
                    posterFormat === 'landscape'
                      ? 'bg-[#0055ea] text-white border-[#0055ea] shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>بانر إعلان ممول 1200×628</span>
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
                  <span>الجديدة ({newServicesCount})</span>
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
                  <div className="flex flex-col sm:flex-row gap-3.5">
                    <div className="sm:w-48 shrink-0 flex flex-col gap-2">
                      <div
                        onClick={() => setPreviewService(service)}
                        className={`relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 cursor-pointer group ${
                          posterFormat === 'story'
                            ? 'aspect-[9/16] max-h-64 mx-auto w-36 sm:w-full'
                            : posterFormat === 'landscape'
                            ? 'aspect-[1200/628] w-full'
                            : 'aspect-square w-full'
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
                          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-500 text-[11px] py-10">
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

                      <button
                        type="button"
                        onClick={() => {
                          setCustomServiceIdForVideo(service.id);
                          setUseCustomServiceVideo(true);
                          setStudioSection('video_studio');
                        }}
                        className="w-full py-1.5 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 text-blue-700 dark:text-[#00d2ff] border border-blue-200 dark:border-blue-800/50 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <Film className="w-3.5 h-3.5" />
                        <span>تحويل لفيديو بصوت يمني</span>
                      </button>
                    </div>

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
        </div>
      )}

      {/* =========================================================
          SECTION 3: SPONSORED AD CAMPAIGNS KIT (META / TIKTOK / WA)
         ========================================================= */}
      {studioSection === 'sponsored_ads' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h5 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Target className="w-4 h-4 text-amber-500" />
                  <span>تجهيز حملة إعلانية ممولة (فيسبوك، إنستغرام، تيك توك، واتساب)</span>
                </h5>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  اختر الخدمة لإنشاء نصوص الإعلان الممول، العنوان الجاذب، خطة الاستهداف في اليمن، وزر الدعوة للإجراء (CTA).
                </p>
              </div>
              <select
                value={selectedAdServiceId}
                onChange={(e) => setSelectedAdServiceId(e.target.value)}
                className="bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
              >
                {PLATFORM_SERVICES.map((svc, idx) => (
                  <option key={svc.id} value={svc.id}>
                    #{idx + 1} — {svc.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 pt-2">
              {/* Card 1: Meta (Facebook & Instagram) Sponsored Ad */}
              <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/40 space-y-2.5 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-blue-600 text-white">
                      إعلان ممول Meta (فيسبوك / إنستغرام)
                    </span>
                    <span className="text-[10px] font-mono text-blue-700 dark:text-blue-300">
                      1080×1080 أو 1200×628
                    </span>
                  </div>
                  <div className="text-xs font-black text-slate-900 dark:text-white">
                    العنوان (Headline): جرّب {selectedAdService.title} مجاناً 24 ساعة!
                  </div>
                  <pre className="text-[11px] text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-sans leading-relaxed bg-white dark:bg-slate-950 p-2.5 rounded-xl border border-blue-200/70 dark:border-slate-800 max-h-48 overflow-y-auto">
                    {selectedAdService.socialCaption}
                  </pre>
                  <div className="text-[10px] font-bold text-blue-800 dark:text-blue-300">
                    زر الإجراء الموصى به (CTA): «تعرّف على المزيد» → https://engaseel-lab.online أو «إرسال رسالة واتساب» → 785500075
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      `meta_${selectedAdService.id}`,
                      `العنوان: جرّب ${selectedAdService.title} مجاناً 24 ساعة!\n\n${selectedAdService.socialCaption}`
                    )
                  }
                  className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black flex items-center justify-center gap-1.5 transition"
                >
                  {copiedKey === `meta_${selectedAdService.id}` ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedKey === `meta_${selectedAdService.id}` ? 'تم النسخ!' : 'نسخ إعلان Meta كاملاً'}
                  </span>
                </button>
              </div>

              {/* Card 2: TikTok / Reels Short Sponsored Hook */}
              <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-700/40 space-y-2.5 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-slate-950">
                      إعلان ريلز / تيك توك (فيديو 9:16)
                    </span>
                    <span className="text-[10px] font-mono text-amber-800 dark:text-amber-300">
                      1080×1920
                    </span>
                  </div>
                  <div className="text-xs font-black text-slate-900 dark:text-white">
                    جملة الجذب في أول 3 ثوانٍ: «يا طالب الهندسة في اليمن.. لا تضيع وقتك بدون تطبيق عملي!»
                  </div>
                  <pre className="text-[11px] text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-sans leading-relaxed bg-white dark:bg-slate-950 p-2.5 rounded-xl border border-amber-200/70 dark:border-slate-800 max-h-48 overflow-y-auto">
                    {`🚀 ${selectedAdService.title}\n✅ ${selectedAdService.highlights.join('\n✅ ')}\n\n🎁 تجربة مجانية 24 ساعة عبر engaseel-lab.online\n📲 واتساب التفعيل المباشر: 785500075\n#ميكاترونكس #جامعات_اليمن #هندسة`}
                  </pre>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        `reels_${selectedAdService.id}`,
                        `🚀 ${selectedAdService.title}\n✅ ${selectedAdService.highlights.join('\n✅ ')}\n\n🎁 تجربة مجانية 24 ساعة عبر engaseel-lab.online\n📲 واتساب: 785500075`
                      )
                    }
                    className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#040915] text-xs font-black flex items-center justify-center gap-1.5 transition"
                  >
                    {copiedKey === `reels_${selectedAdService.id}` ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>نسخ نص الريلز</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomServiceIdForVideo(selectedAdService.id);
                      setUseCustomServiceVideo(true);
                      setStudioSection('video_studio');
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Film className="w-3.5 h-3.5 text-[#00d2ff]" />
                    <span>توليد الفيديو</span>
                  </button>
                </div>
              </div>

              {/* Card 3: Yemen Audience Targeting Guide */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-700/40 space-y-2.5 flex flex-col justify-between">
                <div className="space-y-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white inline-block">
                    خطة الاستهداف الذكي للحملة الممولة في اليمن
                  </span>
                  <ul className="text-[11px] text-slate-700 dark:text-slate-300 space-y-1.5 leading-relaxed">
                    <li>
                      <strong>📍 المدن المستهدفة:</strong> صنعاء، عدن، تعز، ذمار، إب، المكلا / حضرموت، الحديدة.
                    </li>
                    <li>
                      <strong>🎓 العمر والشريحة:</strong> 18 – 27 سنة (طلاب كليات الهندسة والعلوم والتكنولوجيا والمعاهد التقنية).
                    </li>
                    <li>
                      <strong>🎯 الاهتمامات (Interests):</strong> Mechatronics engineering, Arduino, Robotics, Electrical engineering, PLC, Electronics, AutoCAD, SolidWorks.
                    </li>
                    <li>
                      <strong>💬 تحويل سريع للطلاب:</strong> استخدام التجربة المجانية 24 ساعة أولاً ثم الاشتراك عبر واتساب <span className="font-mono font-bold">785500075</span>.
                    </li>
                  </ul>
                </div>

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(selectedAdService.socialCaption)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-[#040915] text-xs font-black flex items-center justify-center gap-1.5 transition"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>نشر في مجموعات واتساب الطلابية</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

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
