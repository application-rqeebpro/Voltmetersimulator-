import { GoogleGenAI } from '@google/genai';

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

  try {
    const { prompt, currentExperiment, academicYear, university } = parseBody(req);

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const apiKey = process.env.GEMINI_API_KEY || '';
    if (!apiKey) {
      return res.status(200).json({
        response: `[ملاحظة: يعمل المساعد بالوضع المعملي الداخلي]
أهلاً بك زميلي مهندس الميكاترونكس في ${university || 'الجامعات اليمنية'}!
بخصوص استفسارك: "${prompt}"

في تجربة ${currentExperiment?.title || 'المعمل الحالي'}:
1. تأكد دائماً من مطابقة القطبية في مصادر التغذية لتجنب تلف عناصر أشباه الموصلات.
2. عند التعامل مع المشغلات (المحركات والسيرفو)، استخدم ديود حماية Flyback Diode لتفريغ التيارات العكسية المحتثة.
3. راجع قيم المقاومات وجهد الإشارة عبر راسم الإشارة (Oscilloscope) للتأكد من عدم وجود تشويش.
يمكنك تفعيل مفتاح GEMINI_API_KEY في إعدادات البيئة للحصول على تحليل ذكي فوري مخصص.`
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const systemInstruction = `أنت البروفيسور والمشرف المعملي الذكي لقسم هندسة الميكاترونكس في الجامعات اليمنية (مثل جامعة صنعاء، عدن، تعز، ذمار، العلوم والتكنولوجيا، إب، وحضرموت).
مهمتك:
1. تقديم إرشادات معملية دقيقة، واقعية، وعلمية لطلاب الميكاترونكس من السنة الأولى حتى الخامسة.
2. مراعاة التحديات العملية والهندسية في اليمن (مثل توفير بدائل للقطع النادرة، ترشيد استهلاك الطاقة، وتصحيح أخطاء التوصيل).
3. شرح القوانين الرياضية والفيزيائية ذات الصلة بدقة واحترافية.
سياق الطالب الحالي:
- الجامعة: ${university || 'الجامعات اليمنية'}
- السنة الدراسية: ${academicYear || 'جميع السنوات'}
- التجربة النشطة: ${currentExperiment ? JSON.stringify(currentExperiment) : 'المختبر الحر'}`;

    const modelResponse = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [
        {
          role: 'user',
          parts: [{ text: `${systemInstruction}\n\nسؤال المهندس:\n${prompt}` }],
        },
      ],
    });

    const reply = modelResponse.text || 'عذراً، لم أستطع توليد إجابة في الوقت الحالي.';
    return res.status(200).json({ response: reply });
  } catch (error: any) {
    console.error('Error generating AI advice:', error);
    return res.status(200).json({
      response: `[تعذر الوصول للخدمة السحابية حالياً — وضع المساعد المحلي]
نصيحة سريعة لتجربتك: راجع التوصيل الأرضي المشترك (Common Ground)، وتأكد من فصل مصدر الجهد عند استخدام الأوميتر (Ohmmeter) لقياس المقاومات.`,
      details: error?.message || String(error),
    });
  }
}
