import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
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
  Video,
  PackageCheck,
  Code2,
  FileCode2,
  Eye,
  ExternalLink,
} from 'lucide-react';
import { PLATFORM_SERVICES, PlatformServiceItem, ServiceArtworkId } from '../data/platformServicesData';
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
import { buildCompanyHtmlArticle } from '../data/companyHtmlArticleData';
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

type StudioSection = 'video_studio' | 'posters' | 'sponsored_ads' | 'html_article';
type VideoGalleryFilter =
  | 'all'
  | 'flagship'
  | 'circuits'
  | 'robotics'
  | 'automation'
  | 'academic';

const REAL_ROVER_DEMO_MP4 = '/assets/aistudio/Facebook_1138108629100707_720P_HD__3508df39.mp4';

const SERVICE_GROUP_MAP: Record<ServiceArtworkId, VideoGalleryFilter> = {
  platform_overview: 'academic',
  realistic_circuits: 'circuits',
  interactive_breadboard: 'circuits',
  fluke_instruments: 'circuits',
  pid_control: 'automation',
  robotic_arm: 'robotics',
  rover_3d: 'robotics',
  engineer_factory: 'robotics',
  academic_map: 'academic',
  digital_library: 'academic',
  plc_ladder: 'automation',
  pneumatics_lab: 'automation',
  arduino_uno: 'robotics',
  ai_reports: 'academic',
};

interface CampaignThumbProps {
  campaign: PromoVideoCampaign;
  logoImg: HTMLImageElement | null;
}

const CampaignVideoThumb: React.FC<CampaignThumbProps> = React.memo(({ campaign, logoImg }) => {
  const thumbRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = thumbRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = 448;
    const H = 252;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    const baseDur = getCampaignBaseDuration(campaign);
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    ctx.scale(W / 1280, H / 720);
    renderPromoVideoFrame(ctx, 1280, 720, campaign, 1.35, baseDur, logoImg, '16:9');
    ctx.restore();
  }, [campaign, logoImg]);

  return (
    <canvas
      ref={thumbRef}
      width={448}
      height={252}
      className="w-full aspect-video object-cover bg-[#030816]"
    />
  );
});

CampaignVideoThumb.displayName = 'CampaignVideoThumb';

export const OwnerServicesMarketingTab: React.FC = () => {
  const [studioSection, setStudioSection] = useState<StudioSection>('video_studio');

  // =========================================================
  // SECTION 1: VIDEO & YEMENI VOICEOVER STUDIO STATE
  // =========================================================
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(PROMO_VIDEO_CAMPAIGNS[0].id);
  const [customServiceIdForVideo, setCustomServiceIdForVideo] = useState<string>(PLATFORM_SERVICES[0].id);
  const [useCustomServiceVideo, setUseCustomServiceVideo] = useState<boolean>(false);
  const [videoGalleryFilter, setVideoGalleryFilter] = useState<VideoGalleryFilter>('all');

  const activeCampaign: PromoVideoCampaign = useMemo(() => {
    if (useCustomServiceVideo) {
      const svc =
        PLATFORM_SERVICES.find((s) => s.id === customServiceIdForVideo) || PLATFORM_SERVICES[0];
      return buildVideoCampaignFromService(svc);
    }
    return (
      PROMO_VIDEO_CAMPAIGNS.find((c) => c.id === selectedCampaignId) || PROMO_VIDEO_CAMPAIGNS[0]
    );
  }, [useCustomServiceVideo, customServiceIdForVideo, selectedCampaignId]);

  const [videoAspect, setVideoAspect] = useState<VideoAspect>(activeCampaign.recommendedAspect);
  const [voicePersonaId, setVoicePersonaId] = useState<YemeniVoicePersona['id']>('yemeni_energetic');
  const [editableScript, setEditableScript] = useState<string>(activeCampaign.yemeniVoiceoverScript);
  const [includeAmbientMusic, setIncludeAmbientMusic] = useState<boolean>(true);
  const [autoGenerateYemeniVoice, setAutoGenerateYemeniVoice] = useState<boolean>(true);

  // Generated or Uploaded Voiceover State + in-memory cache per (persona + script)
  const voiceCacheRef = useRef<Map<string, { url: string; duration: number }>>(new Map());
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
  const videoStageRef = useRef<HTMLDivElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const voiceAudioElRef = useRef<HTMLAudioElement | null>(null);
  const [isPlayingPreview, setIsPlayingPreview] = useState<boolean>(false);
  const [previewElapsed, setPreviewElapsed] = useState<number>(0);
  const [logoImgState, setLogoImgState] = useState<HTMLImageElement | null>(null);

  // Video Export State (single + batch)
  const [isExportingVideo, setIsExportingVideo] = useState<boolean>(false);
  const [isBatchExporting, setIsBatchExporting] = useState<boolean>(false);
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

  // =========================================================
  // SECTION 4: COMPANY HTML ARTICLE POST STATE (rqeebpro.online)
  // =========================================================
  const [htmlMode, setHtmlMode] = useState<'embed' | 'full_page'>('embed');
  const [htmlIncludeStyles, setHtmlIncludeStyles] = useState<boolean>(true);
  const [htmlIncludePricing, setHtmlIncludePricing] = useState<boolean>(true);
  const [htmlIncludePortfolioCta, setHtmlIncludePortfolioCta] = useState<boolean>(true);
  const [htmlViewTab, setHtmlViewTab] = useState<'preview' | 'code'>('preview');

  const generatedHtmlArticle = useMemo(
    () =>
      buildCompanyHtmlArticle({
        mode: htmlMode,
        includeStyles: htmlIncludeStyles,
        includePricing: htmlIncludePricing,
        includePortfolioCta: htmlIncludePortfolioCta,
      }),
    [htmlMode, htmlIncludeStyles, htmlIncludePricing, htmlIncludePortfolioCta]
  );

  const previewHtmlIframeDoc = useMemo(() => {
    if (htmlMode === 'full_page') {
      if (htmlIncludeStyles) return generatedHtmlArticle;
      return generatedHtmlArticle.replace(
        '</head>',
        `<style>body{font-family:'Cairo',sans-serif;direction:rtl;line-height:1.8;color:#0f172a;max-width:960px;margin:0 auto;padding:24px;}</style></head>`
      );
    }
    return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8" /><link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet" /><style>body{margin:0;padding:20px;background:#ffffff;font-family:'Cairo',sans-serif;color:#0f172a;line-height:1.8;}</style></head><body>${generatedHtmlArticle}</body></html>`;
  }, [generatedHtmlArticle, htmlMode, htmlIncludeStyles]);

  const handleDownloadHtmlFile = () => {
    const fullDoc =
      htmlMode === 'full_page'
        ? generatedHtmlArticle
        : buildCompanyHtmlArticle({
            mode: 'full_page',
            includeStyles: htmlIncludeStyles,
            includePricing: htmlIncludePricing,
            includePortfolioCta: htmlIncludePortfolioCta,
          });
    const blob = new Blob([fullDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rqeebpro-engaseel-lab-article.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Load logo once
  useEffect(() => {
    loadLogoImage().then((img) => {
      if (img) setLogoImgState(img);
    });
  }, []);

  // Probe WAV audio duration cleanly
  const probeAudioDuration = useCallback((url: string, fallbackChars = 200): Promise<number> => {
    return new Promise((resolve) => {
      const probe = new Audio(url);
      let settled = false;
      const done = (dur: number) => {
        if (settled) return;
        settled = true;
        resolve(dur);
      };
      probe.onloadedmetadata = () => {
        if (probe.duration && isFinite(probe.duration) && probe.duration > 0.5) {
          done(probe.duration);
        } else {
          done(Math.max(8, Math.round(fallbackChars / 14)));
        }
      };
      probe.onerror = () => done(Math.max(8, Math.round(fallbackChars / 14)));
      setTimeout(() => done(Math.max(8, Math.round(fallbackChars / 14))), 2500);
    });
  }, []);

  // Sync script & recommended aspect when switching campaigns (preserving cached voice if generated)
  useEffect(() => {
    setEditableScript(activeCampaign.yemeniVoiceoverScript);
    setVideoAspect(activeCampaign.recommendedAspect);
    setIsPlayingPreview(false);
    setPreviewElapsed(0);
    setVoiceError(null);
    setVoiceSuccessMsg(null);
    setExportedVideoUrl(null);
    setExportError(null);

    const cacheKey = `${voicePersonaId}::${activeCampaign.yemeniVoiceoverScript.trim()}`;
    const cached = voiceCacheRef.current.get(cacheKey);
    if (cached) {
      setVoiceAudioUrl(cached.url);
      setVoiceAudioDuration(cached.duration);
    } else {
      setVoiceAudioUrl(null);
      setVoiceAudioDuration(null);
    }
  }, [activeCampaign.id, activeCampaign.recommendedAspect, activeCampaign.yemeniVoiceoverScript, voicePersonaId]);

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

  // Real-time preview loop synced with studio Yemeni WAV audio
  useEffect(() => {
    if (!isPlayingPreview) {
      if (voiceAudioElRef.current) {
        voiceAudioElRef.current.pause();
      }
      return;
    }

    let rafId = 0;
    const startOffset = previewElapsed;
    const startPerf = performance.now();

    if (voiceAudioElRef.current && voiceAudioUrl) {
      try {
        if (voiceAudioElRef.current.src !== voiceAudioUrl) {
          voiceAudioElRef.current.src = voiceAudioUrl;
        }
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

  // Generate or retrieve cached Authentic Yemeni AI Voiceover via /api/tts-yemeni
  const ensureYemeniVoiceover = useCallback(
    async (scriptOverride?: string, updateCurrentState = true): Promise<{ url: string; duration: number } | null> => {
      const cleanScript = (scriptOverride ?? editableScript).trim();
      if (!cleanScript) {
        if (updateCurrentState) setVoiceError('يرجى كتابة نص التعليق الصوتي اليمني أولاً.');
        return null;
      }

      const persona =
        YEMENI_VOICE_PERSONAS.find((p) => p.id === voicePersonaId) || YEMENI_VOICE_PERSONAS[0];
      const cacheKey = `${persona.id}::${cleanScript}`;
      const existing = voiceCacheRef.current.get(cacheKey);
      if (existing) {
        if (updateCurrentState) {
          setVoiceAudioUrl(existing.url);
          setVoiceAudioDuration(existing.duration);
          setVoiceError(null);
          setVoiceSuccessMsg(`التعليق الصوتي اليمني جاهز (${persona.label}).`);
        }
        return existing;
      }

      if (updateCurrentState) {
        setIsGeneratingVoice(true);
        setVoiceError(null);
        setVoiceSuccessMsg(null);
      }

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
        const duration = await probeAudioDuration(url, cleanScript.length);
        const entry = { url, duration };
        voiceCacheRef.current.set(cacheKey, entry);

        if (updateCurrentState) {
          setVoiceAudioUrl(url);
          setVoiceAudioDuration(duration);
          setVoiceSuccessMsg(
            `تم توليد التعليق الصوتي اليمني الحماسي بنجاح (${persona.label}) — جاهز للتشغيل والتصدير!`
          );
        }
        return entry;
      } catch (err: any) {
        if (updateCurrentState) {
          setVoiceError(err?.message || 'حدث خطأ أثناء توليد التعليق الصوتي.');
        }
        return null;
      } finally {
        if (updateCurrentState) {
          setIsGeneratingVoice(false);
        }
      }
    },
    [editableScript, voicePersonaId, probeAudioDuration]
  );

  const handleTogglePlayPreview = async () => {
    if (isPlayingPreview) {
      setIsPlayingPreview(false);
      return;
    }
    if (!voiceAudioUrl && autoGenerateYemeniVoice) {
      await ensureYemeniVoiceover(editableScript, true);
    }
    setIsPlayingPreview(true);
  };

  const handleRestartPreview = async () => {
    setIsPlayingPreview(false);
    setPreviewElapsed(0);
    if (voiceAudioElRef.current) {
      voiceAudioElRef.current.pause();
      voiceAudioElRef.current.currentTime = 0;
    }
    if (!voiceAudioUrl && autoGenerateYemeniVoice) {
      await ensureYemeniVoiceover(editableScript, true);
    }
    setTimeout(() => setIsPlayingPreview(true), 40);
  };

  // Manual button trigger to regenerate Yemeni AI Voiceover
  const handleGenerateYemeniVoice = async () => {
    await ensureYemeniVoiceover(editableScript, true);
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

  // Export single animated video + synced authentic Yemeni voiceover
  const handleExportVideo = useCallback(
    async (overrideCampaign?: PromoVideoCampaign) => {
      if (isExportingVideo || isBatchExporting) return;
      const targetCamp = overrideCampaign || activeCampaign;
      const targetAspect = overrideCampaign ? overrideCampaign.recommendedAspect : videoAspect;

      setIsPlayingPreview(false);
      setIsExportingVideo(true);
      setExportProgress(0);
      setExportStatusMsg(`جاري تجهيز التعليق الصوتي اليمني لفيديو: ${targetCamp.title}...`);
      setExportError(null);
      setExportedVideoUrl(null);

      const controller = new AbortController();
      exportAbortRef.current = controller;

      try {
        let resolvedAudioUrl = overrideCampaign ? null : voiceAudioUrl;
        if (!resolvedAudioUrl && autoGenerateYemeniVoice) {
          const isSameCampaign = targetCamp.id === activeCampaign.id;
          const generated = await ensureYemeniVoiceover(
            isSameCampaign ? editableScript : targetCamp.yemeniVoiceoverScript,
            isSameCampaign
          );
          if (generated?.url) {
            resolvedAudioUrl = generated.url;
          }
        }

        const result: ExportVideoResult = await exportPromoVideoWithAudio({
          campaign: targetCamp,
          aspect: targetAspect,
          audioUrl: resolvedAudioUrl,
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
        setExportStatusMsg('تم إنشاء الفيديو بالتعليق الصوتي اليمني الحماسي! جاهز للتحميل والنشر.');

        const a = document.createElement('a');
        a.href = videoUrl;
        a.download = `engaseel-${targetCamp.id}-${targetAspect.replace(':', 'x')}.${result.extension}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } catch (err: any) {
        setExportError(err?.message || 'حدث خطأ أثناء تصدير الفيديو.');
      } finally {
        setIsExportingVideo(false);
        exportAbortRef.current = null;
      }
    },
    [
      isExportingVideo,
      isBatchExporting,
      activeCampaign,
      videoAspect,
      voiceAudioUrl,
      autoGenerateYemeniVoice,
      editableScript,
      ensureYemeniVoiceover,
      includeAmbientMusic,
    ]
  );

  // Batch export all 5 flagship videos sequentially WITH authentic Yemeni voiceover
  const handleExportFlagshipPack = async () => {
    if (isExportingVideo || isBatchExporting) return;
    setIsPlayingPreview(false);
    setIsBatchExporting(true);
    setExportError(null);
    setExportProgress(0);

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      for (let idx = 0; idx < PROMO_VIDEO_CAMPAIGNS.length; idx++) {
        if (controller.signal.aborted) break;
        const camp = PROMO_VIDEO_CAMPAIGNS[idx];
        setExportStatusMsg(
          `جاري تجهيز الصوت اليمني وتصدير الفيديو ${idx + 1} من ${PROMO_VIDEO_CAMPAIGNS.length}: ${camp.title}`
        );

        let packAudioUrl: string | null = null;
        if (autoGenerateYemeniVoice) {
          const generated = await ensureYemeniVoiceover(camp.yemeniVoiceoverScript, false);
          if (generated?.url) packAudioUrl = generated.url;
        }

        const result = await exportPromoVideoWithAudio({
          campaign: camp,
          aspect: camp.recommendedAspect,
          audioUrl: packAudioUrl,
          includeAmbientMusic,
          onProgress: (pct) => {
            const overall = Math.round(((idx + pct / 100) / PROMO_VIDEO_CAMPAIGNS.length) * 100);
            setExportProgress(overall);
          },
          abortSignal: controller.signal,
        });

        const videoUrl = URL.createObjectURL(result.blob);
        const a = document.createElement('a');
        a.href = videoUrl;
        a.download = `engaseel-${camp.id}-${camp.recommendedAspect.replace(':', 'x')}.${result.extension}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        await new Promise((r) => setTimeout(r, 400));
      }
      setExportProgress(100);
      setExportStatusMsg('تم تصدير حزمة الفيديوهات الإعلانية الخمسة بالصوت اليمني بنجاح!');
    } catch (err: any) {
      setExportError(err?.message || 'تم إيقاف تصدير الحزمة.');
    } finally {
      setIsBatchExporting(false);
      exportAbortRef.current = null;
    }
  };

  const selectCampaignAndAct = (
    target: { type: 'flagship'; campaignId: string } | { type: 'service'; serviceId: string },
    action: 'play' | 'export' | 'select'
  ) => {
    let targetCamp: PromoVideoCampaign;
    if (target.type === 'flagship') {
      setUseCustomServiceVideo(false);
      setSelectedCampaignId(target.campaignId);
      targetCamp =
        PROMO_VIDEO_CAMPAIGNS.find((c) => c.id === target.campaignId) || PROMO_VIDEO_CAMPAIGNS[0];
    } else {
      setCustomServiceIdForVideo(target.serviceId);
      setUseCustomServiceVideo(true);
      const svc =
        PLATFORM_SERVICES.find((s) => s.id === target.serviceId) || PLATFORM_SERVICES[0];
      targetCamp = buildVideoCampaignFromService(svc);
    }

    setTimeout(async () => {
      videoStageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (action === 'play') {
        setPreviewElapsed(0);
        if (autoGenerateYemeniVoice) {
          await ensureYemeniVoiceover(targetCamp.yemeniVoiceoverScript, true);
        }
        setIsPlayingPreview(true);
      } else if (action === 'export') {
        void handleExportVideo(targetCamp);
      }
    }, 120);
  };

  const handleCopyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Build unified video library items for gallery
  const serviceVideoItems = useMemo(
    () =>
      PLATFORM_SERVICES.map((svc) => ({
        service: svc,
        group: SERVICE_GROUP_MAP[svc.id],
        campaign: buildVideoCampaignFromService(svc),
      })),
    []
  );

  const filteredGalleryItems = useMemo(() => {
    if (videoGalleryFilter === 'flagship') return [];
    if (videoGalleryFilter === 'all') return serviceVideoItems;
    return serviceVideoItems.filter((item) => item.group === videoGalleryFilter);
  }, [videoGalleryFilter, serviceVideoItems]);

  const showFlagshipInGallery =
    videoGalleryFilter === 'all' || videoGalleryFilter === 'flagship';

  const showRealRoverMp4 =
    activeCampaign.id === 'engineer_factory_3d' ||
    activeCampaign.id === 'svc_engineer_factory' ||
    activeCampaign.id === 'svc_rover_3d' ||
    videoGalleryFilter === 'robotics';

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

  const fullPlatformCampaign = PROMO_VIDEO_CAMPAIGNS[0];

  return (
    <div className="space-y-5">
      {/* Studio Top Navigation Bar */}
      <div className="bg-white dark:bg-[#060e22] border border-slate-200 dark:border-[#00d2ff]/30 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Megaphone className="w-5 h-5 text-blue-600 dark:text-[#00d2ff]" />
              <h4 className="font-black text-sm sm:text-base text-slate-900 dark:text-white">
                استوديو فيديوهات الشرح والحملات الممولة والصور الإعلانية
              </h4>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              فيديو تعريفي كامل يشرح جميع خدمات المختبرات والمعامل الذكيه في اليمن، وفيديوهات مستقلة لكل مختبر ومعمل مع تعليق صوتي يمني ونصوص حملات ممولة جاهزة للنشر.
            </p>
          </div>
        </div>

        {/* 3 Studio Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setStudioSection('video_studio')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 border transition whitespace-nowrap ${
              studioSection === 'video_studio'
                ? 'bg-[#0055ea] text-white border-[#0055ea] shadow-sm'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
            }`}
          >
            <Film className="w-4 h-4" />
            <span>فيديوهات المختبرات والمعامل ({PROMO_VIDEO_CAMPAIGNS.length + PLATFORM_SERVICES.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setStudioSection('posters')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 border transition whitespace-nowrap ${
              studioSection === 'posters'
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>الصور والبوسترات الإعلانية ({PLATFORM_SERVICES.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setStudioSection('sponsored_ads')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 border transition whitespace-nowrap shrink-0 ${
              studioSection === 'sponsored_ads'
                ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
            }`}
          >
            <Target className="w-4 h-4" />
            <span>حزم الإعلانات الممولة والاستهداف</span>
          </button>

          <button
            type="button"
            onClick={() => setStudioSection('html_article')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 border transition whitespace-nowrap shrink-0 ${
              studioSection === 'html_article'
                ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
            }`}
          >
            <FileCode2 className="w-4 h-4" />
            <span>منشور ومقال HTML (رقيب برو)</span>
          </button>
        </div>
      </div>

      {/* =========================================================
          SECTION 1: VIDEO & YEMENI VOICEOVER STUDIO
         ========================================================= */}
      {studioSection === 'video_studio' && (
        <div className="space-y-5">
          {/* HERO FEATURED CARD: Full Explainer Video for All Smart Labs & Workshops */}
          <div className="bg-gradient-to-l from-[#061433] via-[#0a1f4d] to-[#081739] border border-[#00d2ff]/40 rounded-2xl p-4 sm:p-5 text-white shadow-md">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-7 space-y-2.5">
                <div className="text-xs text-amber-300 font-bold">
                  الفيديو التعريفي الشامل · 7 مشاهد · يغطي جميع المختبرات والخدمات الـ 14
                </div>
                <h5 className="font-black text-base sm:text-lg leading-snug">
                  {fullPlatformCampaign.title}
                </h5>
                <p className="text-xs text-slate-200 leading-relaxed">
                  فيديو إعلاني متكامل يشرح للمهندسين وطلاب الجامعات في اليمن جميع مختبرات المنصة: محاكي الدوائر SPICE، لوحة التجارب، أجهزة القياس FLUKE، مصنع المهندس الذكي 3D، محاكي الروبوت، تحكم PID، الذراع الروبوتية، PLC، النيوماتيك، Arduino UNO، الخريطة الأكاديمية، المكتبة، والمشرف الذكي AI.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      selectCampaignAndAct({ type: 'flagship', campaignId: 'full_platform_tour' }, 'play')
                    }
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#040915] text-xs font-black flex items-center gap-1.5 transition"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>تشغيل فيديو الشرح الكامل الآن</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExportVideo(fullPlatformCampaign)}
                    disabled={isExportingVideo || isBatchExporting}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 transition disabled:opacity-60"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تصدير وتحميل الفيديو الكامل</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        'hero_full_ad',
                        `${fullPlatformCampaign.sponsoredHook}\n\n${fullPlatformCampaign.sponsoredBody}\n\n${fullPlatformCampaign.hashtags}`
                      )
                    }
                    className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    {copiedKey === 'hero_full_ad' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'hero_full_ad' ? 'تم النسخ!' : 'نسخ نص الحملة'}</span>
                  </button>
                </div>
              </div>

              <div
                onClick={() =>
                  selectCampaignAndAct({ type: 'flagship', campaignId: 'full_platform_tour' }, 'play')
                }
                className="lg:col-span-5 relative rounded-xl overflow-hidden border border-[#00d2ff]/40 cursor-pointer group"
              >
                <CampaignVideoThumb campaign={fullPlatformCampaign} logoImg={logoImgState} />
                <div className="absolute inset-0 bg-black/25 group-hover:bg-black/10 transition flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-amber-500 text-[#040915] flex items-center justify-center shadow-lg group-hover:scale-105 transition">
                    <Play className="w-5 h-5 fill-current" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ACTIVE VIDEO PLAYER & YEMENI VOICEOVER STUDIO */}
          <div
            ref={videoStageRef}
            className="grid grid-cols-1 xl:grid-cols-12 gap-4 scroll-mt-4"
          >
            {/* Video Preview + Format + Exporter */}
            <div className="xl:col-span-6 bg-white dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h5 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                    <Video className="w-4 h-4 text-blue-600 dark:text-[#00d2ff] shrink-0" />
                    <span className="truncate">{activeCampaign.title}</span>
                  </h5>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {activeCampaign.categoryLabel} · {activeCampaign.scenes.length} مشاهد · المدة {effectiveTotalDuration.toFixed(0)} ثانية
                  </div>
                </div>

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

                <audio
                  ref={voiceAudioElRef}
                  src={voiceAudioUrl || undefined}
                  preload="auto"
                  className="hidden"
                />
              </div>

              {/* Player Controls + Scene Scrubber */}
              <div className="space-y-2 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTogglePlayPreview}
                      disabled={isGeneratingVoice}
                      className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black flex items-center gap-1.5 shadow transition disabled:opacity-60"
                    >
                      {isGeneratingVoice ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>جاري توليد الصوت اليمني...</span>
                        </>
                      ) : isPlayingPreview ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>إيقاف مؤقت</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>تشغيل الفيديو بالصوت اليمني</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleRestartPreview}
                      disabled={isGeneratingVoice}
                      className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 transition disabled:opacity-60"
                      title="إعادة من البداية"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 flex items-center gap-2">
                    <span>
                      المشهد {activeSceneInfo.sceneIndex + 1}/{activeCampaign.scenes.length}
                    </span>
                    <span className="text-blue-600 dark:text-[#00d2ff] font-bold">
                      {previewElapsed.toFixed(1)}s / {effectiveTotalDuration.toFixed(1)}s
                    </span>
                  </div>
                </div>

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

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-1">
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

                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoGenerateYemeniVoice}
                      onChange={(e) => setAutoGenerateYemeniVoice(e.target.checked)}
                      className="rounded accent-blue-600"
                    />
                    <span>توليد الصوت اليمني الحماسي تلقائياً عند التشغيل والتصدير</span>
                  </label>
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

                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400">
                    {voiceAudioUrl ? 'مسار التعليق الصوتي مرفق' : 'تصدير بالمشاهد والموسيقى (أو أرفق الصوت اليمني)'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleExportVideo()}
                    disabled={isExportingVideo || isBatchExporting}
                    className="flex-1 min-w-[180px] py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-60"
                  >
                    {isExportingVideo ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>جاري إنشاء الفيديو ({exportProgress}%)...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        <span>تصدير وتحميل هذا الفيديو ({videoAspect})</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleExportFlagshipPack}
                    disabled={isExportingVideo || isBatchExporting}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-60"
                    title="تصدير وتحميل الفيديوهات الخمسة الرئيسية للحملات دفعة واحدة"
                  >
                    <PackageCheck className="w-4 h-4 text-amber-400" />
                    <span>{isBatchExporting ? 'جاري التصدير...' : 'حزمة الـ 5 فيديوهات'}</span>
                  </button>

                  {(isExportingVideo || isBatchExporting) && (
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
                    <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                      {exportStatusMsg}
                    </div>
                    {(isExportingVideo || isBatchExporting) && (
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
                        معاينة ملف الفيديو النهائي المُصدّر:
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
              <div className="bg-white dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h5 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Mic className="w-4 h-4 text-amber-500" />
                    <span>التعليق الصوتي اليمني للفيديو (AI + تسجيل مباشر + رفع ملف):</span>
                  </h5>
                </div>

                {/* Yemeni Persona Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                      نص التعليق الصوتي باللهجة اليمنية (قابل للتعديل):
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
                    className="flex-1 min-w-[200px] py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#040915] text-xs font-black flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-60"
                  >
                    {isGeneratingVoice ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>جاري توليد الصوت اليمني...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>توليد تعليق صوتي يمني (AI)</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMicRecord}
                    className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                      isRecordingMic
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {isRecordingMic ? <StopCircle className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    <span>{isRecordingMic ? 'إيقاف التسجيل' : 'سجّل بصوتك'}</span>
                  </button>

                  <label className="px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-200 cursor-pointer transition">
                    <Upload className="w-4 h-4" />
                    <span>رفع صوت</span>
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={handleUploadVoiceFile}
                      className="hidden"
                    />
                  </label>
                </div>

                {voiceError && (
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/40 text-xs text-amber-900 dark:text-amber-200 font-semibold flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>
                      {voiceError} — يمكنك الاستمرار بتشغيل النطق التلقائي أو تسجيل صوتك مباشرة أو تصدير الفيديو بالموسيقى التقنية.
                    </span>
                  </div>
                )}

                {voiceSuccessMsg && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/40 text-xs text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{voiceSuccessMsg}</span>
                  </div>
                )}

                {voiceAudioUrl && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-amber-300 dark:border-amber-500/40 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black text-amber-800 dark:text-amber-300 flex items-center gap-1.5 tabular-nums">
                        <Volume2 className="w-4 h-4" />
                        <span>ملف التعليق الصوتي ({voiceAudioDuration ? `${voiceAudioDuration.toFixed(1)} ثانية` : '...'}):</span>
                      </span>
                      <a
                        href={voiceAudioUrl}
                        download={`engaseel-yemeni-voice-${activeCampaign.id}.wav`}
                        className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#040915] text-[11px] font-black flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        <span>تحميل الصوت</span>
                      </a>
                    </div>
                    <audio src={voiceAudioUrl} controls className="w-full h-9" />
                  </div>
                )}
              </div>

              {/* Sponsored Post Copy for Video Campaign */}
              <div className="bg-white dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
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

          {/* REAL 3D ROVERKIT VIDEO DEMO SHOWCASE (MP4 READY TO DOWNLOAD) */}
          {showRealRoverMp4 && (
            <div className="bg-white dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h5 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                    مقطع عملي جاهز (MP4): استعراض مصنع المهندس الذكي 3D ومحاكي الروبوت
                  </h5>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    فيديو عملي جاهز مباشرة بصيغة MP4 للنشر في ريلز إنستغرام وتيك توك وحالات واتساب.
                  </p>
                </div>
                <a
                  href={REAL_ROVER_DEMO_MP4}
                  download="engaseel-smart-engineer-factory-3d.mp4"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center justify-center gap-1.5 shrink-0 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تحميل ملف MP4 الجاهز</span>
                </a>
              </div>
              <video
                src={REAL_ROVER_DEMO_MP4}
                controls
                playsInline
                preload="metadata"
                className="w-full max-h-72 rounded-xl border border-slate-200 dark:border-slate-800 bg-black"
              />
            </div>
          )}

          {/* FULL VIDEO GALLERY FOR ALL CAMPAIGNS & ALL 14 LABS/WORKSHOPS */}
          <div className="bg-white dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h5 className="font-black text-sm text-slate-900 dark:text-white">
                  مكتبة فيديوهات شرح خدمات المختبرات والمعامل الجاهزة للإعلانات ({PROMO_VIDEO_CAMPAIGNS.length + PLATFORM_SERVICES.length} فيديو)
                </h5>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  اضغط «تشغيل» لمعاينة أي فيديو بالصوت فوراً، أو «تصدير» لتحميله ونشره في حملاتك الممولة.
                </p>
              </div>

              {/* Filter Tabs */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'الكل' },
                  { id: 'flagship', label: 'الفيديوهات الشاملة (5)' },
                  { id: 'circuits', label: 'الدوائر والقياسات (3)' },
                  { id: 'robotics', label: 'الروبوتات 3D والأردوينو (4)' },
                  { id: 'automation', label: 'التحكم وPLC والنيوماتيك (3)' },
                  { id: 'academic', label: 'الأكاديمية والمكتبة AI (4)' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setVideoGalleryFilter(tab.id as VideoGalleryFilter)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition whitespace-nowrap ${
                      videoGalleryFilter === tab.id
                        ? 'bg-[#0055ea] text-white border-[#0055ea]'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Flagship Campaigns Row */}
            {showFlagshipInGallery && (
              <div className="space-y-2.5">
                <div className="text-xs font-black text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                  فيديوهات الحملات الرئيسية (الفيديو الشامل + 4 حملات متخصصة)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {PROMO_VIDEO_CAMPAIGNS.map((camp) => {
                    const isSelected = !useCustomServiceVideo && selectedCampaignId === camp.id;
                    const dur = Math.round(getCampaignBaseDuration(camp));
                    return (
                      <div
                        key={camp.id}
                        className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition ${
                          isSelected
                            ? 'border-blue-500 dark:border-[#00d2ff] bg-blue-50/40 dark:bg-[#0a1d47]/60'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60'
                        }`}
                      >
                        <div>
                          <div
                            onClick={() =>
                              selectCampaignAndAct({ type: 'flagship', campaignId: camp.id }, 'play')
                            }
                            className="relative cursor-pointer group border-b border-slate-200 dark:border-slate-800"
                          >
                            <CampaignVideoThumb campaign={camp} logoImg={logoImgState} />
                            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/5 transition flex items-center justify-center">
                              <div className="w-10 h-10 rounded-full bg-amber-500 text-[#040915] flex items-center justify-center shadow-md group-hover:scale-105 transition">
                                <Play className="w-4 h-4 fill-current" />
                              </div>
                            </div>
                          </div>

                          <div className="p-3 space-y-1">
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {camp.categoryLabel} · {camp.scenes.length} مشاهد · {dur} ثانية · {camp.recommendedAspect}
                            </div>
                            <h6 className="font-black text-xs text-slate-900 dark:text-white leading-snug">
                              {camp.title}
                            </h6>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                              {camp.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="px-3 pb-3 flex gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              selectCampaignAndAct({ type: 'flagship', campaignId: camp.id }, 'play')
                            }
                            className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-black flex items-center justify-center gap-1 transition"
                          >
                            <Play className="w-3 h-3" />
                            <span>تشغيل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportVideo(camp)}
                            disabled={isExportingVideo || isBatchExporting}
                            className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black flex items-center justify-center gap-1 transition disabled:opacity-60"
                          >
                            <Download className="w-3 h-3" />
                            <span>تصدير</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyText(
                                `camp_copy_${camp.id}`,
                                `${camp.sponsoredHook}\n\n${camp.sponsoredBody}\n\n${camp.hashtags}`
                              )
                            }
                            className="px-2.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1"
                            title="نسخ نص الإعلان"
                          >
                            {copiedKey === `camp_copy_${camp.id}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Individual Laboratory & Workshop Videos Grid */}
            {filteredGalleryItems.length > 0 && (
              <div className="space-y-2.5">
                <div className="text-xs font-black text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                  فيديوهات خدمات المختبرات والمعامل الفردية ({filteredGalleryItems.length} خدمة)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredGalleryItems.map(({ service, campaign }) => {
                    const isSelected =
                      useCustomServiceVideo && customServiceIdForVideo === service.id;
                    const dur = Math.round(getCampaignBaseDuration(campaign));
                    return (
                      <div
                        key={service.id}
                        className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition ${
                          isSelected
                            ? 'border-blue-500 dark:border-[#00d2ff] bg-blue-50/40 dark:bg-[#0a1d47]/60'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60'
                        }`}
                      >
                        <div>
                          <div
                            onClick={() =>
                              selectCampaignAndAct({ type: 'service', serviceId: service.id }, 'play')
                            }
                            className="relative cursor-pointer group border-b border-slate-200 dark:border-slate-800"
                          >
                            <CampaignVideoThumb campaign={campaign} logoImg={logoImgState} />
                            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/5 transition flex items-center justify-center">
                              <div className="w-10 h-10 rounded-full bg-white/95 text-[#040915] flex items-center justify-center shadow-md group-hover:scale-105 transition">
                                <Play className="w-4 h-4 fill-current" />
                              </div>
                            </div>
                          </div>

                          <div className="p-3 space-y-1">
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {service.badge} · 3 مشاهد · {dur} ثانية
                            </div>
                            <h6 className="font-black text-xs text-slate-900 dark:text-white leading-snug">
                              {service.title}
                            </h6>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                              {service.summary}
                            </p>
                          </div>
                        </div>

                        <div className="px-3 pb-3 flex gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              selectCampaignAndAct({ type: 'service', serviceId: service.id }, 'play')
                            }
                            className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-black flex items-center justify-center gap-1 transition"
                          >
                            <Play className="w-3 h-3" />
                            <span>تشغيل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportVideo(campaign)}
                            disabled={isExportingVideo || isBatchExporting}
                            className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black flex items-center justify-center gap-1 transition disabled:opacity-60"
                          >
                            <Download className="w-3 h-3" />
                            <span>تصدير</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyText(`svc_copy_${service.id}`, service.socialCaption)
                            }
                            className="px-2.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1"
                            title="نسخ نص الإعلان"
                          >
                            {copiedKey === `svc_copy_${service.id}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================
          SECTION 2: PROMO POSTERS & SPONSORED IMAGES (14 SERVICES)
         ========================================================= */}
      {studioSection === 'posters' && (
        <div className="space-y-4">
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
                  أزرق ملكي مضيء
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
                  نهاري أبيض احترافي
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
                          setStudioSection('video_studio');
                          selectCampaignAndAct({ type: 'service', serviceId: service.id }, 'play');
                        }}
                        className="w-full py-1.5 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 text-blue-700 dark:text-[#00d2ff] border border-blue-200 dark:border-blue-800/50 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <Film className="w-3.5 h-3.5" />
                        <span>تشغيل فيديو هذه الخدمة</span>
                      </button>
                    </div>

                    <div className="flex-1 min-w-0 space-y-2 text-right">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        #{index + 1} · {service.badge} · {service.englishTag}
                        {service.isNew ? ' · جديد للترويج' : ''}
                      </div>

                      <h5 className="font-black text-sm text-slate-900 dark:text-white leading-snug">
                        {service.title}
                      </h5>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {service.detailedExplanation}
                      </p>

                      <div className="text-[11px] font-semibold text-blue-700 dark:text-[#00d2ff]">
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
                  <div className="flex items-center justify-between text-[11px] font-bold text-blue-700 dark:text-blue-300">
                    <span>إعلان ممول Meta (فيسبوك / إنستغرام)</span>
                    <span className="font-mono">1080×1080 / 1200×628</span>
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
                  <div className="flex items-center justify-between text-[11px] font-bold text-amber-800 dark:text-amber-300">
                    <span>إعلان ريلز / تيك توك (فيديو 9:16)</span>
                    <span className="font-mono">1080×1920</span>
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
                      setStudioSection('video_studio');
                      selectCampaignAndAct(
                        { type: 'service', serviceId: selectedAdService.id },
                        'play'
                      );
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Film className="w-3.5 h-3.5 text-[#00d2ff]" />
                    <span>تشغيل الفيديو</span>
                  </button>
                </div>
              </div>

              {/* Card 3: Yemen Audience Targeting Guide */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-700/40 space-y-2.5 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="text-[11px] font-black text-emerald-800 dark:text-emerald-300">
                    خطة الاستهداف الذكي للحملة الممولة في اليمن
                  </div>
                  <ul className="text-[11px] text-slate-700 dark:text-slate-300 space-y-1.5 leading-relaxed">
                    <li>
                      <strong>المدن المستهدفة:</strong> صنعاء، عدن، تعز، ذمار، إب، المكلا / حضرموت، الحديدة.
                    </li>
                    <li>
                      <strong>العمر والشريحة:</strong> 18 – 27 سنة (طلاب كليات الهندسة والعلوم والتكنولوجيا والمعاهد التقنية).
                    </li>
                    <li>
                      <strong>الاهتمامات (Interests):</strong> Mechatronics engineering, Arduino, Robotics, Electrical engineering, PLC, Electronics, AutoCAD, SolidWorks.
                    </li>
                    <li>
                      <strong>تحويل سريع للطلاب:</strong> استخدام التجربة المجانية 24 ساعة أولاً ثم الاشتراك عبر واتساب <span className="font-mono font-bold">785500075</span>.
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

      {/* =========================================================
          SECTION 4: COMPANY HTML ARTICLE GENERATOR (rqeebpro.online)
         ========================================================= */}
      {studioSection === 'html_article' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-1">
                <h5 className="font-black text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <FileCode2 className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  <span>منشور ومقال HTML متكامل لموقع شركة رقيب برو (rqeebpro.online)</span>
                </h5>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  مقال تعريفي وتقني متكامل يستعرض منصة المختبرات والمعامل الذكيه في اليمن (جميع الخدمات الـ 14 والبنية التقنية والباقات) بصفتها أحد أعمال شركة رقيب برو للبرمجة والتسويق الرقمي — انسخ كود HTML مباشرة والصقه في موقع الشركة أو مدونة rqeebpro.online.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyText('company_html_article', generatedHtmlArticle)}
                  className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                    copiedKey === 'company_html_article'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-violet-600 hover:bg-violet-500 text-white shadow-sm'
                  }`}
                >
                  {copiedKey === 'company_html_article' ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>
                    {copiedKey === 'company_html_article' ? 'تم نسخ كود HTML بالكامل!' : 'نسخ كود HTML'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadHtmlFile}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>تحميل ملف .html</span>
                </button>

                <a
                  href="https://rqeebpro.online"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>فتح rqeebpro.online</span>
                </a>
              </div>
            </div>

            {/* Configuration Toolbar */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setHtmlMode('embed')}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition whitespace-nowrap shrink-0 ${
                      htmlMode === 'embed'
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    كود للصق داخل المقال / CMS
                  </button>
                  <button
                    type="button"
                    onClick={() => setHtmlMode('full_page')}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition whitespace-nowrap shrink-0 ${
                      htmlMode === 'full_page'
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    صفحة HTML5 مستقلة + SEO
                  </button>
                </div>

                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer px-2 py-1">
                  <input
                    type="checkbox"
                    checked={htmlIncludeStyles}
                    onChange={(e) => setHtmlIncludeStyles(e.target.checked)}
                    className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                  />
                  <span>تضمين التنسيق الجمالي (CSS)</span>
                </label>

                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer px-2 py-1">
                  <input
                    type="checkbox"
                    checked={htmlIncludePricing}
                    onChange={(e) => setHtmlIncludePricing(e.target.checked)}
                    className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                  />
                  <span>تضمين باقات الاشتراك</span>
                </label>

                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer px-2 py-1">
                  <input
                    type="checkbox"
                    checked={htmlIncludePortfolioCta}
                    onChange={(e) => setHtmlIncludePortfolioCta(e.target.checked)}
                    className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                  />
                  <span>خاتمة أعمال رقيب برو</span>
                </label>
              </div>

              <div className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 self-start xl:self-auto">
                <button
                  type="button"
                  onClick={() => setHtmlViewTab('preview')}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                    htmlViewTab === 'preview'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>معاينة المقال كما يظهر</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHtmlViewTab('code')}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                    htmlViewTab === 'code'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>كود HTML الجاهز للصق</span>
                </button>
              </div>
            </div>

            {/* Output Viewport: Visual Preview or Copyable HTML Code */}
            {htmlViewTab === 'preview' ? (
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white">
                <iframe
                  title="معاينة مقال شركة رقيب برو HTML"
                  srcDoc={previewHtmlIframeDoc}
                  className="w-full h-[640px] border-0 bg-white"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    الصق الكود التالي داخل محرر HTML أو الووردبريس أو صفحة المقالات في موقع rqeebpro.online
                  </span>
                  <span className="font-mono tabular-nums">
                    {generatedHtmlArticle.length.toLocaleString()} chars
                  </span>
                </div>
                <pre
                  dir="ltr"
                  className="text-left font-mono text-[11px] leading-relaxed bg-[#060e22] text-sky-100 p-4 rounded-xl border border-slate-800 max-h-[600px] overflow-auto select-all"
                >
                  {generatedHtmlArticle}
                </pre>
              </div>
            )}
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
