import { PromoVideoCampaign, PromoVideoScene } from '../data/promoCampaignsData';
import {
  drawEngineeringGrid,
  drawServiceArtwork,
  loadLogoImage,
  roundRectPath,
  wrapTextLines,
} from './posterCanvasRenderer';

export type VideoAspect = '16:9' | '9:16' | '1:1';

export function getVideoDimensions(aspect: VideoAspect): { width: number; height: number } {
  if (aspect === '9:16') return { width: 720, height: 1280 };
  if (aspect === '1:1') return { width: 960, height: 960 };
  return { width: 1280, height: 720 };
}

export function getCampaignBaseDuration(campaign: PromoVideoCampaign): number {
  return campaign.scenes.reduce((sum, s) => sum + s.durationSec, 0) || 18;
}

export function base64ToBlobUrl(base64: string, mimeType = 'audio/wav'): { url: string; blob: Blob } {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return { url: URL.createObjectURL(blob), blob };
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

interface ActiveSceneSlice {
  scene: PromoVideoScene;
  sceneIndex: number;
  sceneProgress: number;
  sceneElapsed: number;
}

export function resolveSceneAtTime(
  campaign: PromoVideoCampaign,
  elapsedSec: number,
  totalDurationSec: number
): ActiveSceneSlice {
  const baseTotal = getCampaignBaseDuration(campaign);
  const scale = totalDurationSec > 0 ? totalDurationSec / baseTotal : 1;
  let cursor = 0;

  for (let i = 0; i < campaign.scenes.length; i++) {
    const s = campaign.scenes[i];
    const scaledDur = s.durationSec * scale;
    if (elapsedSec <= cursor + scaledDur || i === campaign.scenes.length - 1) {
      const localElapsed = Math.max(0, elapsedSec - cursor);
      const prog = Math.min(1, localElapsed / Math.max(0.01, scaledDur));
      return {
        scene: s,
        sceneIndex: i,
        sceneProgress: prog,
        sceneElapsed: localElapsed,
      };
    }
    cursor += scaledDur;
  }

  const lastIdx = Math.max(0, campaign.scenes.length - 1);
  return {
    scene: campaign.scenes[lastIdx],
    sceneIndex: lastIdx,
    sceneProgress: 1,
    sceneElapsed: 0,
  };
}

export function renderPromoVideoFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  campaign: PromoVideoCampaign,
  elapsedSec: number,
  totalDurationSec: number,
  logoImg: HTMLImageElement | null,
  aspect: VideoAspect
): void {
  const { scene, sceneIndex, sceneProgress, sceneElapsed } = resolveSceneAtTime(
    campaign,
    elapsedSec,
    totalDurationSec
  );

  const enterT = easeOutCubic(Math.min(1, sceneElapsed / 0.55));
  const globalProgress = totalDurationSec > 0 ? Math.min(1, elapsedSec / totalDurationSec) : 0;

  // 1. Deep animated dark-blue royal gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#030816');
  bg.addColorStop(0.5, '#081b45');
  bg.addColorStop(1, '#040a1a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle moving grid
  ctx.save();
  ctx.translate((elapsedSec * 14) % 36, (elapsedSec * 10) % 36);
  drawEngineeringGrid(ctx, W + 40, H + 40, true);
  ctx.restore();

  // Ambient reactive corner glow matching current scene accent
  const glowX = W * (0.25 + 0.5 * Math.sin(elapsedSec * 0.7) * 0.4);
  const glowY = H * 0.35;
  const radGlow = ctx.createRadialGradient(glowX, glowY, 10, glowX, glowY, Math.max(W, H) * 0.55);
  radGlow.addColorStop(0, `${scene.accentHex}38`);
  radGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radGlow;
  ctx.fillRect(0, 0, W, H);

  const pad = aspect === '16:9' ? 44 : 40;

  // 2. Top Brand Header Bar (Logo + Platform Name + Live Scene Step)
  const headerY = aspect === '9:16' ? 48 : 26;
  const logoSize = aspect === '9:16' ? 76 : 64;
  const logoCx = W - pad - logoSize / 2;
  const logoCy = headerY + logoSize / 2;

  ctx.save();
  ctx.beginPath();
  ctx.arc(logoCx, logoCy, logoSize / 2 + 4, 0, Math.PI * 2);
  ctx.fillStyle = '#f59e0b';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(logoCx, logoCy, logoSize / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(logoCx - logoSize / 2, logoCy - logoSize / 2, logoSize, logoSize);
  if (logoImg) {
    ctx.drawImage(logoImg, logoCx - logoSize / 2, logoCy - logoSize / 2, logoSize, logoSize);
  }
  ctx.restore();

  // Brand Title & Company Portfolio Credit next to logo
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${aspect === '9:16' ? 24 : 23}px "Cairo", "Noto Sans Arabic", sans-serif`;
  ctx.fillText('المختبرات والمعامل الذكيه في اليمن', W - pad - logoSize - 16, headerY + 2);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 14px "JetBrains Mono", "Cairo", sans-serif';
  ctx.fillText('engaseel-lab.online  •  WA: 785500075', W - pad - logoSize - 16, headerY + 34);

  ctx.fillStyle = '#fbbf24';
  ctx.font = `800 ${aspect === '9:16' ? 13 : 13}px "Cairo", "Noto Sans Arabic", sans-serif`;
  ctx.fillText(
    'أحد أعمال شركة رقيب برو للبرمجة والتسويق الرقمي • rqeebpro.online',
    W - pad - logoSize - 16,
    headerY + 58
  );
  ctx.restore();

  // Scene Step Indicator Pill (Top Left)
  const badgeW = aspect === '9:16' ? 230 : 250;
  const badgeH = 38;
  roundRectPath(ctx, pad, headerY + 12, badgeW, badgeH, 19);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#f59e0b';
  ctx.stroke();

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 16px "Cairo", "Noto Sans Arabic", sans-serif';
  ctx.fillText(scene.badge, pad + badgeW / 2, headerY + 31);
  ctx.restore();

  // 3. Layout-adaptive Artwork + Kinetic Typography
  const slideOffset = (1 - enterT) * 26;

  if (aspect === '16:9') {
    // Side-by-side layout: Artwork left (560x360), Copy right
    const artW = 540;
    const artH = 370;
    const artX = pad;
    const artY = 128;

    ctx.save();
    ctx.globalAlpha = enterT;
    const pulseScale = 1 + Math.sin(elapsedSec * 2.2) * 0.015;
    ctx.translate(artX + artW / 2, artY + artH / 2);
    ctx.scale(pulseScale, pulseScale);
    ctx.translate(-(artX + artW / 2), -(artY + artH / 2));
    drawServiceArtwork(
      ctx,
      scene.artworkId,
      artX,
      artY,
      artW,
      artH,
      scene.accentHex,
      scene.secondaryHex,
      true
    );
    ctx.restore();

    // Right column headline + subline + CTA chips
    const textMaxW = W - pad * 2 - artW - 36;
    const textRight = W - pad;
    let cy = 148 + slideOffset;

    ctx.save();
    ctx.globalAlpha = enterT;
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';

    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 38px "Cairo", "Noto Sans Arabic", sans-serif';
    for (const line of wrapTextLines(ctx, scene.headline, textMaxW).slice(0, 3)) {
      ctx.fillText(line, textRight, cy);
      cy += 50;
    }

    cy += 12;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 22px "Cairo", "Noto Sans Arabic", sans-serif';
    for (const line of wrapTextLines(ctx, scene.subline, textMaxW).slice(0, 3)) {
      ctx.fillText(line, textRight, cy);
      cy += 34;
    }

    // Sponsored Offer Highlight Pill
    cy += 24;
    const offerW = Math.min(textMaxW, 470);
    roundRectPath(ctx, textRight - offerW, cy, offerW, 56, 16);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#34d399';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#6ee7b7';
    ctx.font = '800 19px "Cairo", "Noto Sans Arabic", sans-serif';
    ctx.fillText(`🚀 ${campaign.ctaLabel}`, textRight - offerW / 2, cy + 29);
    ctx.restore();
  } else {
    // Vertical 9:16 (Reels/TikTok) or 1:1 (Square Feed) stacked layout
    const isTall = aspect === '9:16';
    let cy = (isTall ? 162 : 122) + slideOffset;

    ctx.save();
    ctx.globalAlpha = enterT;
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    ctx.fillStyle = '#fbbf24';
    ctx.font = `900 ${isTall ? 38 : 34}px "Cairo", "Noto Sans Arabic", sans-serif`;
    for (const line of wrapTextLines(ctx, scene.headline, W - pad * 2).slice(0, 3)) {
      ctx.fillText(line, W / 2, cy);
      cy += isTall ? 52 : 44;
    }

    cy += 8;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `600 ${isTall ? 23 : 20}px "Cairo", "Noto Sans Arabic", sans-serif`;
    for (const line of wrapTextLines(ctx, scene.subline, W - pad * 2).slice(0, 2)) {
      ctx.fillText(line, W / 2, cy);
      cy += isTall ? 34 : 30;
    }
    ctx.restore();

    const artW = W - pad * 2;
    const artH = isTall ? 430 : 320;
    const artY = isTall ? 385 : 295;

    ctx.save();
    ctx.globalAlpha = enterT;
    const pulseScale = 1 + Math.sin(elapsedSec * 2.2) * 0.014;
    ctx.translate(W / 2, artY + artH / 2);
    ctx.scale(pulseScale, pulseScale);
    ctx.translate(-W / 2, -(artY + artH / 2));
    drawServiceArtwork(
      ctx,
      scene.artworkId,
      pad,
      artY,
      artW,
      artH,
      scene.accentHex,
      scene.secondaryHex,
      true
    );
    ctx.restore();

    // Call to Action Bar above captions
    const ctaY = artY + artH + (isTall ? 36 : 22);
    const ctaH = isTall ? 68 : 54;
    roundRectPath(ctx, pad, ctaY, W - pad * 2, ctaH, 18);
    const ctaGrad = ctx.createLinearGradient(pad, ctaY, W - pad, ctaY + ctaH);
    ctaGrad.addColorStop(0, '#0055ea');
    ctaGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = ctaGrad;
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${isTall ? 22 : 19}px "Cairo", "Noto Sans Arabic", sans-serif`;
    ctx.fillText(
      `🎁 تجربة مجانية 24 ساعة  •  واتساب: 785500075`,
      W / 2,
      ctaY + ctaH / 2 + 1
    );
    ctx.restore();
  }

  // 4. Bottom Kinetic Yemeni Subtitle Strip + Audio Equalizer + Progress Bar
  const captionH = aspect === '9:16' ? 140 : 102;
  const captionY = H - pad - captionH - 22;

  roundRectPath(ctx, pad, captionY, W - pad * 2, captionH, 20);
  ctx.fillStyle = 'rgba(4, 10, 26, 0.88)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.stroke();

  // Animated Equalizer Bars (Left side of subtitle bar)
  ctx.save();
  const eqBaseX = pad + 26;
  const eqBaseY = captionY + captionH / 2 + 16;
  for (let b = 0; b < 7; b++) {
    const barH = 10 + Math.abs(Math.sin(elapsedSec * 7 + b * 0.9)) * 28;
    roundRectPath(ctx, eqBaseX + b * 10, eqBaseY - barH, 6, barH, 3);
    ctx.fillStyle = b % 2 === 0 ? '#00d2ff' : '#f59e0b';
    ctx.fill();
  }
  ctx.restore();

  // Caption text
  ctx.save();
  ctx.globalAlpha = Math.min(1, sceneElapsed * 3);
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${aspect === '9:16' ? 23 : 22}px "Cairo", "Noto Sans Arabic", sans-serif`;
  const capLines = wrapTextLines(ctx, scene.captionText, W - pad * 2 - 130).slice(0, 2);
  if (capLines.length === 1) {
    ctx.fillText(capLines[0], W - pad - 24, captionY + captionH / 2);
  } else if (capLines.length === 2) {
    ctx.fillText(capLines[0], W - pad - 24, captionY + captionH / 2 - 18);
    ctx.fillText(capLines[1], W - pad - 24, captionY + captionH / 2 + 18);
  }
  ctx.restore();

  // Scene dots & Global Timeline Bar
  const barY = H - 24;
  const barW = W - pad * 2;
  roundRectPath(ctx, pad, barY, barW, 8, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();

  roundRectPath(ctx, pad, barY, Math.max(8, barW * globalProgress), 8, 4);
  const progGrad = ctx.createLinearGradient(pad, barY, pad + barW, barY);
  progGrad.addColorStop(0, '#00d2ff');
  progGrad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = progGrad;
  ctx.fill();

  // Subtle scene counter indicator + agency credit on right
  ctx.save();
  ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
  ctx.font = 'bold 12px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(
    `SCENE ${sceneIndex + 1}/${campaign.scenes.length} • ${Math.round(sceneProgress * 100)}%`,
    pad,
    barY - 6
  );
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(251, 191, 36, 0.9)';
  ctx.font = '700 12px "Cairo", "Noto Sans Arabic", sans-serif';
  ctx.fillText('تطوير: شركة رقيب برو للبرمجة والتسويق الرقمي — rqeebpro.online', W - pad, barY - 6);
  ctx.restore();
}

function scheduleSoftAmbientBed(
  audioCtx: AudioContext,
  destNode: AudioNode,
  durationSec: number,
  volume: number
): void {
  // Warm, subtle modern tech chord progression (C minor 9 / Ab maj7 / Fm9 / G7sus)
  const chordRoots = [130.81, 103.83, 87.31, 98.0];
  const stepSec = 2.0;
  const masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(volume, audioCtx.currentTime);
  masterGain.connect(destNode);

  for (let t = 0; t < durationSec; t += stepSec) {
    const chordIdx = Math.floor(t / stepSec) % chordRoots.length;
    const root = chordRoots[chordIdx];
    const start = audioCtx.currentTime + t;
    const end = Math.min(audioCtx.currentTime + durationSec, start + stepSec);

    [root, root * 1.5].forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.5 : 0.25, start + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, end);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(start);
      osc.stop(end + 0.05);
    });
  }
}

export interface ExportVideoResult {
  blob: Blob;
  mimeType: string;
  extension: 'mp4' | 'webm';
  durationSec: number;
}

export async function exportPromoVideoWithAudio(options: {
  campaign: PromoVideoCampaign;
  aspect: VideoAspect;
  audioUrl: string | null;
  includeAmbientMusic: boolean;
  onProgress: (percent: number, message: string) => void;
  abortSignal?: AbortSignal;
}): Promise<ExportVideoResult> {
  const { campaign, aspect, audioUrl, includeAmbientMusic, onProgress, abortSignal } = options;

  if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') {
    throw new Error('المتصفح الحالي لا يدعم تصدير الفيديو عبر MediaRecorder.');
  }

  if (document.fonts) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore
    }
  }

  const logoImg = await loadLogoImage();
  const { width, height } = getVideoDimensions(aspect);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('تعذر تهيئة سياق الرسم لإنشاء الفيديو.');

  const AudioCtxClass =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtxClass();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }
  const dest = audioCtx.createMediaStreamDestination();
  const masterCompressor = audioCtx.createDynamicsCompressor();
  masterCompressor.threshold.setValueAtTime(-16, audioCtx.currentTime);
  masterCompressor.knee.setValueAtTime(18, audioCtx.currentTime);
  masterCompressor.ratio.setValueAtTime(4, audioCtx.currentTime);
  masterCompressor.attack.setValueAtTime(0.004, audioCtx.currentTime);
  masterCompressor.release.setValueAtTime(0.2, audioCtx.currentTime);
  masterCompressor.connect(dest);

  let totalDurationSec = getCampaignBaseDuration(campaign);
  let audioBuffer: AudioBuffer | null = null;

  if (audioUrl) {
    onProgress(5, 'جاري تحميل ودمج مسار التعليق الصوتي اليمني...');
    const res = await fetch(audioUrl);
    const arrBuf = await res.arrayBuffer();
    audioBuffer = await audioCtx.decodeAudioData(arrBuf);
    totalDurationSec = Math.max(audioBuffer.duration + 0.8, 6);
  }

  if (audioBuffer) {
    const srcNode = audioCtx.createBufferSource();
    srcNode.buffer = audioBuffer;
    const voiceGain = audioCtx.createGain();
    voiceGain.gain.value = 1.25;
    srcNode.connect(voiceGain);
    voiceGain.connect(masterCompressor);
    srcNode.start(audioCtx.currentTime + 0.1);
  }

  if (includeAmbientMusic) {
    scheduleSoftAmbientBed(
      audioCtx,
      masterCompressor,
      totalDurationSec,
      audioBuffer ? 0.04 : 0.18
    );
  } else if (!audioBuffer) {
    // Attach silent oscillator so MediaRecorder audio track stays valid
    const silentOsc = audioCtx.createOscillator();
    const silentGain = audioCtx.createGain();
    silentGain.gain.value = 0.0001;
    silentOsc.connect(silentGain);
    silentGain.connect(masterCompressor);
    silentOsc.start();
    silentOsc.stop(audioCtx.currentTime + totalDurationSec + 0.2);
  }

  const canvasStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const mimeCandidates = [
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const chosenMime =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  const recorder = new MediaRecorder(combinedStream, {
    mimeType: chosenMime,
    videoBitsPerSecond: 3_500_000,
    audioBitsPerSecond: 192_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  return new Promise<ExportVideoResult>((resolve, reject) => {
    let rafId = 0;
    let finished = false;
    const startMs = performance.now();

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      combinedStream.getTracks().forEach((t) => t.stop());
      audioCtx.close().catch(() => {});
    };

    if (abortSignal) {
      abortSignal.addEventListener('abort', () => {
        if (!finished) {
          finished = true;
          try {
            recorder.stop();
          } catch {
            // ignore
          }
          cleanup();
          reject(new Error('تم إلغاء تصدير الفيديو.'));
        }
      });
    }

    recorder.onerror = (ev: any) => {
      if (!finished) {
        finished = true;
        cleanup();
        reject(new Error(ev?.error?.message || 'حدث خطأ أثناء تسجيل الفيديو.'));
      }
    };

    recorder.onstop = () => {
      if (!finished) {
        finished = true;
        cleanup();
        const blob = new Blob(chunks, { type: chosenMime });
        const ext = chosenMime.includes('mp4') ? 'mp4' : 'webm';
        resolve({ blob, mimeType: chosenMime, extension: ext, durationSec: totalDurationSec });
      }
    };

    recorder.start(250);

    const stepFrame = () => {
      if (finished) return;
      const elapsedSec = (performance.now() - startMs) / 1000;
      renderPromoVideoFrame(
        ctx,
        width,
        height,
        campaign,
        elapsedSec,
        totalDurationSec,
        logoImg,
        aspect
      );

      const pct = Math.min(99, Math.round((elapsedSec / totalDurationSec) * 100));
      onProgress(
        pct,
        `جاري تسجيل الفيديو الإعلاني (${Math.min(elapsedSec, totalDurationSec).toFixed(1)}ث / ${totalDurationSec.toFixed(1)}ث)...`
      );

      if (elapsedSec >= totalDurationSec) {
        recorder.stop();
        return;
      }
      rafId = requestAnimationFrame(stepFrame);
    };

    stepFrame();
  });
}
