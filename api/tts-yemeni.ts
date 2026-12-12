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
  const cleanText = typeof text === 'string' ? text.trim() : '';

  if (!cleanText) {
    return res.status(400).json({ error: 'يرجى كتابة نص التعليق الصوتي أولاً.' });
  }

  if (cleanText.length > 3500) {
    return res.status(400).json({ error: 'النص طويل جداً؛ يرجى اختصاره لأقل من 3500 حرف.' });
  }

  if (!ttsAi) {
    return res.status(503).json({
      missingKey: true,
      error: 'مفتاح GEMINI_API_KEY غير مفعّل في إعدادات الخادم (Settings > Secrets). يرجى إضافته لتوليد التعليق الصوتي اليمني بالذكاء الاصطناعي، أو استخدام خيار رفع/تسجيل صوتك المباشر.',
    });
  }

  const safeVoice = ALLOWED_VOICES.has(voiceName) ? voiceName : 'Fenrir';

  const presetStyles: Record<string, string> = {
    yemeni_energetic:
      'Authentic Yemeni Arabic male commercial voiceover narrator (natural Sanaani/Yemeni Arabic accent and cadence), enthusiastic, warm, persuasive tech-promo delivery for university engineering students in Yemen, crisp clear pronunciation with energetic pacing.',
    yemeni_youth_reels:
      'Young Yemeni Arabic content creator voice (natural Yemeni accent), fast-paced, exciting social-media Reels and TikTok hook tone, friendly and engaging.',
    yemeni_academic_female:
      'Articulate Yemeni Arabic female presenter voice (natural Yemeni Arabic tone), confident, reassuring, clear academic narration suitable for educational engineering demos.',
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
