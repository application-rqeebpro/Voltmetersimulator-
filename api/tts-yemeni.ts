import { GoogleGenAI } from '@google/genai';

const ALLOWED_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);

const apiKey = process.env.GEMINI_API_KEY || '';
const ttsAi = apiKey
  ? new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

function parseBody(req: any): Record<string, any> {
  if (!req || !req.body) return {};
  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof req.body === 'object' ? req.body : {};
}

/**
 * Normalizes mixed URLs, technical Latin acronyms, and phone numbers into
 * smooth, natural Arabic phonetic phrasing so the TTS voice never stumbles
 * or breaks letters mid-sentence.
 */
function sanitizeTextForArabicTts(raw: string): string {
  let text = raw.trim();

  const replacements: Array<[RegExp, string]> = [
    [/https?:\/\/(www\.)?engaseel-lab\.online\/?/gi, 'مَوقِع إنجاسيل لاب دُوت أُونْلايْن'],
    [/engaseel-lab\.online/gi, 'إنجاسيل لاب دُوت أُونْلايْن'],
    [/https?:\/\/(www\.)?rqeebpro\.online\/?/gi, 'مَوقِع رَقِيب بْرُو دُوت أُونْلايْن'],
    [/rqeebpro\.online/gi, 'رَقِيب بْرُو دُوت أُونْلايْن'],
    [/رقيب برو/g, 'رَقِيب بْرُو'],
    [/\+967[\s-]?785500075/g, 'سَبْعَة ثَمانْيَة خَمْسَة خَمْسَة، ثَلاثَة أَصْفار، سَبْعَة خَمْسَة'],
    [/785500075/g, 'سَبْعَة ثَمانْيَة خَمْسَة خَمْسَة، ثَلاثَة أَصْفار، سَبْعَة خَمْسَة'],
    [/\b3D\b/gi, 'ثُلاثِي الأَبْعاد'],
    [/\b6-DOF\b/gi, 'ذاتِ السِّتَّة مَحاوِر'],
    [/\bHC-SR04\b/gi, 'حَسّاسِ المَسافَة فَوقِ الصَّوْتِي'],
    [/\bL298N\b/gi, 'مُشَغِّلِ المُحَرِّكات'],
    [/\bArduino\s*UNO\b/gi, 'أَرْدُوينو أُونُو'],
    [/\bArduino\b/gi, 'أَرْدُوينو'],
    [/\bRoverKit\b/gi, 'رُوفَر كِت'],
    [/\bBreadboard\b/gi, 'لَوْحَةِ التَّجارِبِ بْرِيدْ بُورْد'],
    [/\bFLUKE\b/gi, 'فْلُوك'],
    [/\bSPICE\b/gi, 'سْبايْس'],
    [/\bLadder\s*Logic\b/gi, 'مُخَطَّطِ السُّلَّمِ الصِّناعِي'],
    [/\bOscilloscope\b/gi, 'راسِمِ الإِشارَة'],
    [/\bOp-?Amp\b/gi, 'مُضَخِّمِ العَمَلِيّات'],
    [/\bZiegler-?Nichols\b/gi, 'زِيغْلَر نِيكُولْز'],
    [/\bStep\s*Response\b/gi, 'الاِسْتِجابَةِ الزَّمَنِيَّة'],
    [/\bOvershoot\b/gi, 'التَّجاوُز'],
    [/\bSerial\s*Monitor\b/gi, 'شاشَةِ البَياناتِ التَّسَلْسُلِيَّة'],
    [/\bShort\s*Circuit\b/gi, 'القَصْرِ الكَهْرَبائِي'],
    [/\bPLC\b/gi, 'بِي إِلْ سِي'],
    [/\bPID\b/gi, 'بِي آي دِي'],
    [/\bPWM\b/gi, 'بِي دَبْلْيُو إِم'],
    [/\bPDF\b/gi, 'بِي دِي إِف'],
    [/\bAI\b/g, 'الذَّكاءِ الاِصْطِناعِي'],
    [/\bDH\b/g, 'دِي إِتْش'],
    [/\bDC\b/g, 'التَّيّارِ المُسْتَمِرّ'],
    [/\bAC\b/g, 'التَّيّارِ المُتَرَدِّد'],
    [/\bTTS\b/gi, 'التَّعْلِيقِ الصَّوْتِي'],
    [/\.cwz\b/gi, 'سِي دَبْلْيُو زِد'],
    [/\bMP4\b/gi, 'فِيدْيُو'],
    [/\s+/g, ' '],
  ];

  for (const [pattern, target] of replacements) {
    text = text.replace(pattern, target);
  }

  return text.trim();
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { text, voiceName, voiceStyle, dialectPreset } = parseBody(req);
  const rawText = typeof text === 'string' ? text.trim() : '';

  if (!rawText) {
    return res.status(400).json({ error: 'يرجى كتابة نص التعليق الصوتي أولاً.' });
  }

  if (rawText.length > 3500) {
    return res.status(400).json({ error: 'النص طويل جداً؛ يرجى اختصاره لأقل من 3500 حرف.' });
  }

  if (!ttsAi) {
    return res.status(503).json({
      missingKey: true,
      error: 'مفتاح GEMINI_API_KEY غير مفعّل في إعدادات الخادم (Settings > Secrets). يرجى إضافته لتوليد التعليق الصوتي اليمني بالذكاء الاصطناعي.',
    });
  }

  const cleanText = sanitizeTextForArabicTts(rawText);
  const safeVoice = ALLOWED_VOICES.has(voiceName) ? voiceName : 'Fenrir';

  const presetStyles: Record<string, string> = {
    yemeni_energetic:
      "Authentic Yemeni Arabic (natural Sana'ani Yemeni accent) enthusiastic male commercial voiceover narrator. Exciting, charismatic, warm, persuasive promo energy for Yemeni university engineering students. Crystal-clear, crisp articulation of every Arabic letter and vowel with steady confident studio broadcast delivery and natural breathing pauses—never rushed or slurred.",
    yemeni_broadcast_charon:
      "Authoritative, resonant Yemeni Arabic (natural Sana'ani/Yemeni accent) senior television promo narrator. Deep, commanding, enthusiastic yet super clear voiceover tone with crisp studio diction on every Arabic syllable, natural pauses at commas, and inspiring energy.",
    yemeni_youth_reels:
      "Upbeat young Yemeni Arabic tech creator voice (authentic Yemeni dialect). High-energy, motivating, friendly social media Reels and TikTok commercial hook tone, speaking cleanly and clearly with zero mumbled or broken syllables.",
    yemeni_academic_female:
      "Articulate, confident Yemeni Arabic female presenter (natural Yemeni Arabic dialect). Enthusiastic, warm, inspiring educational promo voiceover with crystal-clear pronunciation of every Arabic letter and natural cadence.",
  };

  const finalStyle =
    (typeof voiceStyle === 'string' && voiceStyle.trim()) ||
    presetStyles[dialectPreset] ||
    presetStyles.yemeni_energetic;

  const modelsToTry = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
  let lastError: any = null;

  for (const modelName of modelsToTry) {
    try {
      const response = await ttsAi.models.generateContent({
        model: modelName,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  speaker: 'YemeniNarrator',
                  style: finalStyle,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: safeVoice },
            },
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find((p: any) => p?.inlineData?.data);
      const base64Audio = audioPart?.inlineData?.data;

      if (base64Audio) {
        return res.status(200).json({
          success: true,
          audioBase64: base64Audio,
          mimeType: audioPart?.inlineData?.mimeType || 'audio/wav',
          voiceName: safeVoice,
          modelUsed: modelName,
          normalizedText: cleanText,
        });
      }
    } catch (err: any) {
      lastError = err;
      console.warn(`TTS generation attempt failed for ${modelName}:`, err?.message || err);
    }
  }

  return res.status(502).json({
    error: 'تعذر توليد التعليق الصوتي عبر الخدمة السحابية حالياً. تأكد من صلاحية مفتاح GEMINI_API_KEY وحاول مجدداً.',
    details: lastError?.message || String(lastError || 'No audio returned'),
  });
}
