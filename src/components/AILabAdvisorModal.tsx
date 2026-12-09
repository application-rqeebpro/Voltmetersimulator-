import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Bot, Send, Sparkles, X, Loader2 } from 'lucide-react';
import { Experiment } from '../types/mechatronics';

interface AILabAdvisorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentExperiment?: Experiment | null;
  universityName: string;
  academicYear: number;
  initialPrompt?: string;
}

export const AILabAdvisorModal: React.FC<AILabAdvisorModalProps> = ({
  isOpen,
  onClose,
  currentExperiment,
  universityName,
  academicYear,
  initialPrompt,
}) => {
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([
    {
      role: 'assistant',
      text: `أهلاً بك يا باشمهندس في منصة المختبرات والمعامل الذكيه في اليمن! 
أنا المساعد الهندسي الذكي للمنصة لمساعدتك في كل ما يتعلق بالتوصيلات الواقعية، تحليل الدوائر، معادلات أنظمة التحكم PID، كود الأردوينو، محاكاة الروبوتات، وبرمجة الـ PLC خصيصاً لطلاب ${universityName}.
كيف يمكنني مساعدتك في تجربتك اليوم؟`
    }
  ]);
  const [input, setInput] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const lastDispatchedPromptRef = useRef<string>('');

  const quickQuestions = [
    'كيف أضبط بارامترات متحكم PID عملياً بدون حدوث تجاوز خطير (Overshoot)؟',
    'ما هو بديل شريحة L298N إذا لم تتوفر في السوق المحلي باليمن؟',
    'لماذا نحتاج دايود حماية Flyback Diode عند قيادة محرك أو مرحل بترانزستور؟',
    'كيف أصمم نظام تتبع شمسي ثنائي المحور لمشاريع الطاقة في اليمن؟',
    'ما الفرق بين التلامس NO و NC في برمجة مخطط السلم PLC Ladder؟'
  ];

  const handleSend = useCallback(async (questionText?: string) => {
    const textToSend = (questionText ?? input).trim();
    if (!textToSend || isLoading) return;

    const userMsg = { role: 'user' as const, text: textToSend };
    setMessages(prev => [...prev, userMsg]);
    if (!questionText) setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/ai-lab-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: textToSend,
          currentExperiment,
          university: universityName,
          academicYear
        })
      });

      if (!res.ok) throw new Error('فشل الرد من الخادم');
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', text: data.response }]);
    } catch {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: `[إجابة المعلم الافتراضي الذكي]:
بخصوص سؤالك: "${textToSend}":
1. راجع أولاً مخطط الدائرة وتأكد من مطابقة جهود التغذية وعدم وجود قصر (Short Circuit).
2. في بيئة العمل الهندسية باليمن، يمكنك دائماً استخدام الترانزستورات الشائعة مثل TIP120 أو MOSFET IRFZ44N كبدائل فعالة وعالية القدرة لقيادة المحركات.
3. تأكد من تأريض جميع الإشارات التناظرية لضمان دقة القراءات على راسم الإشارة (Oscilloscope).`
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, currentExperiment, universityName, academicYear]);

  useEffect(() => {
    if (!isOpen) {
      lastDispatchedPromptRef.current = '';
      return;
    }
    const cleanInitial = initialPrompt?.trim();
    if (cleanInitial && lastDispatchedPromptRef.current !== cleanInitial) {
      lastDispatchedPromptRef.current = cleanInitial;
      void handleSend(cleanInitial);
    }
  }, [isOpen, initialPrompt, handleSend]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-[#040915]/85 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-[#0a1329] border-2 border-slate-200 dark:border-[#00d2ff]/40 rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden font-sans text-slate-900 dark:text-slate-100 ring-1 ring-amber-300/40 dark:ring-[#f59e0b]/30">
        {/* Modal Header */}
        <div className="p-4 bg-slate-50 dark:bg-[#060c1d] border-b border-slate-200 dark:border-[#00d2ff]/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white dark:bg-[#0e2554] text-sky-600 dark:text-[#00d2ff] border border-sky-200 dark:border-[#00d2ff]/40 flex items-center justify-center p-0.5 shadow-md shrink-0">
              <img src="/assets/aistudio/file_000000000d48821188133d620fdf63d2_8465ede0.png" alt="الشعار" className="w-full h-full object-contain rounded-full" />
            </div>
            <div>
              <h3 className="font-black text-sm text-slate-900 dark:text-white">
                المشرف الذكي — المختبرات والمعامل الذكيه في اليمن (AI Tutor)
              </h3>
              <span className="text-xs text-sky-700 dark:text-[#00d2ff] font-mono">
                {universityName} • {currentExperiment ? currentExperiment.title : 'استشارات معملية وهندسية شاملة'}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-slate-200 dark:hover:bg-[#0e2554] transition border border-slate-200 dark:border-[#00d2ff]/20"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Questions Chips */}
        <div className="px-4 py-2.5 bg-slate-100/80 dark:bg-[#060c1d]/90 border-b border-slate-200 dark:border-[#00d2ff]/20 flex items-center gap-2 overflow-x-auto no-scrollbar text-xs">
          <span className="text-amber-700 dark:text-[#fbbf24] whitespace-nowrap font-bold flex items-center gap-1 shrink-0 text-[11px]">
            <Sparkles className="w-3.5 h-3.5" />
            أسئلة شائعة:
          </span>
          {quickQuestions.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(q)}
              className="px-2.5 py-1 bg-white dark:bg-[#0e2554] hover:bg-sky-50 dark:hover:bg-[#153472] text-slate-700 dark:text-slate-200 hover:text-sky-800 dark:hover:text-white rounded-xl whitespace-nowrap transition text-[11px] shrink-0 border border-slate-200 dark:border-[#00d2ff]/20 shadow-xs"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Chat History */}
        <div className="p-4 flex-1 overflow-y-auto space-y-3.5 text-xs leading-relaxed bg-slate-50/70 dark:bg-[#0a1329]">
          {messages.map((m, index) => (
            <div
              key={index}
              className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-sky-100 dark:bg-[#0e2554] text-sky-700 dark:text-[#00d2ff] border border-sky-200 dark:border-[#00d2ff]/30 flex items-center justify-center shrink-0 p-1">
                  <Bot className="w-4 h-4 text-sky-600 dark:text-[#00d2ff]" />
                </div>
              )}
              <div
                className={`max-w-[85%] p-3.5 rounded-2xl whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-gradient-to-r from-[#0088ff] to-[#0055ea] text-white rounded-br-none shadow-md ring-1 ring-sky-400 dark:ring-[#00d2ff]/30'
                    : 'bg-white dark:bg-[#060c1d] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-[#00d2ff]/20 rounded-bl-none shadow'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-2.5 items-center text-sky-700 dark:text-[#00d2ff]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>المعلم الافتراضي يحلل استفسارك الهندسي...</span>
            </div>
          )}
        </div>

        {/* Chat Input Bar */}
        <div className="p-3 bg-white dark:bg-[#060c1d] border-t border-slate-200 dark:border-[#00d2ff]/20 flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="اكتب استفسارك الهندسي، فحص خطأ دائرة، أو شرح معادلة..."
            className="flex-1 bg-slate-50 dark:bg-[#0a1329] border border-slate-300 dark:border-[#00d2ff]/30 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-[#00d2ff] focus:ring-1 focus:ring-sky-500 dark:focus:ring-[#00d2ff]"
          />
          <button
            onClick={() => handleSend()}
            disabled={isLoading || !input.trim()}
            className="p-2.5 bg-gradient-to-r from-[#0088ff] to-[#0055ea] hover:from-[#0070d6] hover:to-[#0040b0] disabled:opacity-50 text-white rounded-xl transition shadow shadow-[#0088ff]/30 ring-1 ring-sky-400 dark:ring-[#00d2ff]/40"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
