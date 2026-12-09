import React, { useState } from 'react';
import { 
  Cpu, 
  Wrench, 
  Laptop, 
  Sparkles, 
  BookOpen, 
  ArrowRight, 
  CheckCircle2, 
  Layers, 
  CpuIcon, 
  ShieldCheck,
  Compass,
  Zap,
  GraduationCap,
  Lock
} from 'lucide-react';

interface MechatronicsAcademicMapProps {
  onOpenAIAdvisor: (promptText: string) => void;
  universityName?: string;
  previewMode?: boolean;
  onRequireSubscription?: () => void;
}

export const MechatronicsAcademicMap: React.FC<MechatronicsAcademicMapProps> = ({
  onOpenAIAdvisor,
  universityName = 'جامعة صنعاء / الجامعات اليمنية',
  previewMode = false,
  onRequireSubscription,
}) => {
  const [activeStage, setActiveStage] = useState<number>(1);

  const stages = [
    {
      id: 1,
      title: 'المرحلة الأولى: السنة التحضيرية / الأولى',
      subtitle: 'تأسيس لغة التخاطب الهندسي، البرمجة والعلوم الأساسية',
      badge: 'الأساسيات والرياضيات',
      color: 'from-blue-500 to-cyan-500',
      borderColor: 'border-cyan-500/30',
      bgColor: 'bg-cyan-500/5',
      icon: <GraduationCap className="w-6 h-6 text-cyan-500" />,
      description: 'تركز هذه المرحلة على بناء أساس متين في الرياضيات والفيزياء، وتعلم مبادئ البرمجة بلغة C/C++، والرسم الهندسي ثنائي الأبعاد بواسطة برنامج AutoCAD، بالإضافة إلى التعرف على ورش التصنيع الأساسية.',
      software: [
        { name: 'AutoCAD (2D)', desc: 'الرسم الهندسي والمخططات الميكانيكية ثنائية الأبعاد', icon: '📐' },
        { name: 'C/C++', desc: 'لغة البرمجة الأساسية لتطوير الخوارزميات وهياكل البيانات', icon: '💻' },
        { name: 'MATLAB (مقدمة)', desc: 'الحسابات الرياضية المتقدمة وتحليل البيانات الأولية', icon: '📊' }
      ],
      labs: [
        { name: 'معمل الفيزياء والكيمياء', desc: 'تجارب الميكانيكا الكلاسيكية، الكهربية، والديناميكا الحرارية', icon: '🧪' },
        { name: 'ورش التصنيع الأساسية', desc: 'الخراطة التقليدية، اللحام، التشكيل اليدوي، والأمن والسلامة', icon: '🛠️' },
        { name: 'معمل الحاسوب', desc: 'التدريب العملي على بيئات البرمجة والرسم الهندسي', icon: '🖥️' }
      ]
    },
    {
      id: 2,
      title: 'المرحلة الثانية: السنة الثانية والثالثة',
      subtitle: 'التخصص المتوسط، تصميم القطع، بناء الدوائر الإلكترونية والمتحكمات',
      badge: 'التخصص ودمج الأنظمة',
      color: 'from-amber-500 to-orange-500',
      borderColor: 'border-amber-500/30',
      bgColor: 'bg-amber-500/5',
      icon: <Cpu className="w-6 h-6 text-amber-500" />,
      description: 'الانتقال إلى قلب الهندسة الميكاترونية؛ تصميم الأجزاء ثلاثية الأبعاد ببرامج CAD، بناء واختبار الدوائر الإلكترونية واللوحات المطبوعة PCB، وبرمجة المتحكمات الدقيقة مثل Arduino و STM32.',
      software: [
        { name: 'SolidWorks / Inventor (3D CAD)', desc: 'التصميم الميكانيكي ثلاثي الأبعاد وتحليل التجميعات', icon: '🧊' },
        { name: 'Proteus / Multisim', desc: 'محاكاة الدوائر الإلكترونية التناظرية والرقمية', icon: '⚡' },
        { name: 'Arduino IDE', desc: 'برمجة المتحكمات الدقيقة وتوصيل الحساسات والمحركات', icon: '🔌' },
        { name: 'Altium Designer / KiCad', desc: 'تصميم لوحات الدوائر المطبوعة (PCB Design)', icon: '🖨️' },
        { name: 'Simulink', desc: 'نمذجة ومحاكاة الأنظمة الديناميكية المعقدة', icon: '📈' }
      ],
      labs: [
        { name: 'معمل الدوائر الكهربائية والإلكترونية', desc: 'استخدام أجهزة راسم الإشارة (Oscilloscope) والمحولات ومقاييس متعددة', icon: '🔬' },
        { name: 'معمل القياسات والحساسات', desc: 'معايرة الحساسات (حرارة، ضغط، مسافة) ودراسة الأخطاء', icon: '📏' },
        { name: 'معمل الميكانيكا ومقاومة المواد', desc: 'اختبارات الشد، الصلادة، ودراسة الجهود الميكانيكية', icon: '⚙️' },
        { name: 'معمل المتحكمات الدقيقة', desc: 'تطبيق عملي على منصات Arduino, PIC, STM32', icon: '🧠' }
      ]
    },
    {
      id: 3,
      title: 'المرحلة الثالثة: السنة الرابعة والخامسة',
      subtitle: 'التحكم المتقدم، الأتمتة الصناعية، الروبوتات والذكاء الاصطناعي',
      badge: 'الاحتراف ومشاريع التخرج',
      color: 'from-purple-500 to-indigo-600',
      borderColor: 'border-purple-500/30',
      bgColor: 'bg-purple-500/5',
      icon: <Wrench className="w-6 h-6 text-purple-500" />,
      description: 'مرحلة الإتقان والاحتراف الهندسي؛ دراسة أنظمة التحكم المتقدمة PID، برمجة المتحكمات المنطقية القابلة للبرمجة PLC وأنظمة SCADA، الروبوتات الصناعية ROS ولغة Python، والتصنيع الرقمي CNC.',
      software: [
        { name: 'PLC (TIA Portal, RSLogix)', desc: 'برمجة خطوط الإنتاج والمتحكمات الصناعية الكبرى', icon: '🏭' },
        { name: 'FluidSIM', desc: 'محاكاة الدوائر الهيدروليكية والنيوماتيكية (الهوائية)', icon: '🌊' },
        { name: 'LabVIEW', desc: 'أنظمة القياس الافتراضية وتطوير واجهات المراقبة والتحكم', icon: '💻' },
        { name: 'ROS + Python', desc: 'أنظمة تشغيل الروبوتات وخوارزميات الذكاء الاصطناعي', icon: '🤖' },
        { name: 'ANSYS', desc: 'تحليل العناصر المحدودة (FEA) والديناميكا الحرارية المتقدمة', icon: '🌪️' }
      ],
      labs: [
        { name: 'معمل التحكم الآلي (PID)', desc: 'توليف وضبط متحكمات السرعة والحرارة والموقع عملياً', icon: '🎛️' },
        { name: 'معمل الأتمتة الصناعية (PLC & SCADA)', desc: 'ربط الحساسات والمحركات الصناعية بلوحات سيمنز وألن برادلي', icon: '🏢' },
        { name: 'معمل الهيدروليك والنيوماتيك', desc: 'بناء الدوائر الهوائية والهيدروليكية عالية الضغط', icon: '💧' },
        { name: 'معمل الروبوتات (Robotic Arms)', desc: 'برمجة وتحريك الأذرع الصناعية وتحقيق المسارات', icon: '🦾' },
        { name: 'معمل التصنيع الرقمي (CNC & 3D Printing)', desc: 'التشغيل الرقمي والطباعة ثلاثية الأبعاد لمشاريع التخرج', icon: '🖨️' }
      ]
    }
  ];

  return (
    <div className={`w-full ${previewMode ? 'py-10 px-4 sm:px-6 lg:px-8 mt-8 rounded-3xl border border-slate-200 dark:border-[#00d2ff]/20' : 'py-6 px-3 sm:px-6 rounded-3xl border border-slate-200 dark:border-[#00d2ff]/20'} bg-gradient-to-b from-white via-sky-50/40 to-slate-50 dark:from-[#040915] dark:via-[#060c1d] dark:to-[#0a1329] transition-colors font-sans`}>
      <div className="max-w-6xl mx-auto">
        
        {/* Section Header */}
        <div className="text-center mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-700 dark:text-[#00d2ff] text-xs font-bold mb-4 shadow-sm">
            <Compass className="w-4 h-4" />
            <span>
              {previewMode
                ? 'نموذج توضيحي ضمن خدمات المنصة (يتطلب الاشتراك للاستخدام التفاعلي)'
                : 'الخريطة الأكاديمية الشاملة لطلاب الميكاترونكس في اليمن'}
            </span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            🗺️ خريطة الميكاترونكس الأكاديمية
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            {previewMode
              ? 'تعرف على المنهج الدراسي المتكامل، البرمجيات الهندسية، والمعامل التخصصية المتوفرة داخل المنصة من السنة الأولى وحتى التخرج. للتفاعل مع الخريطة وتشغيل الشرح الذكي يجب الاشتراك والدخول للموقع.'
              : 'استعرض المنهج الدراسي المتكامل، البرامج الهندسية المعتمدة، والمعامل التخصصية من السنة الأولى وحتى مشروع التخرج، مع إمكانية الشرح الفوري عبر المشرف الذكي.'}
          </p>

          {previewMode && (
            <div className="mt-5 max-w-3xl mx-auto bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-500/40 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-right shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-400/40 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-amber-900 dark:text-amber-200">
                    هذه معاينة توضيحية لخدمة خريطة الميكاترونكس الأكاديمية
                  </h4>
                  <p className="text-[11px] sm:text-xs text-amber-800/90 dark:text-amber-300/90 mt-0.5">
                    الخدمة الكاملة والتفاعل مع المشرف الذكي متاحة للمشتركين داخل الموقع فقط.
                  </p>
                </div>
              </div>
              {onRequireSubscription && (
                <button
                  type="button"
                  onClick={onRequireSubscription}
                  className="w-full sm:w-auto px-4 py-2.5 bg-gradient-to-r from-[#f59e0b] to-[#d97706] hover:from-[#fbbf24] hover:to-[#b45309] text-[#040915] rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-md shrink-0 transition active:scale-95"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>اشترك الآن للاستخدام الكامل</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Stage Selector Tabs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {stages.map((stage) => {
            const isActive = activeStage === stage.id;
            return (
              <button
                key={stage.id}
                onClick={() => setActiveStage(stage.id)}
                className={`text-right p-5 rounded-2xl border transition-all duration-300 relative overflow-hidden flex flex-col justify-between ${
                  isActive
                    ? 'bg-white dark:bg-[#0e2554] border-cyan-500 dark:border-[#00d2ff] shadow-xl ring-2 ring-cyan-500/20 dark:ring-[#00d2ff]/30 scale-[1.02]'
                    : 'bg-white/70 dark:bg-[#0a1329]/80 border-slate-200 dark:border-[#00d2ff]/20 hover:border-cyan-500/50 hover:bg-white dark:hover:bg-[#0e2554]/50 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isActive ? 'bg-cyan-500/20 text-cyan-500 dark:text-[#00d2ff]' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
                    {stage.icon}
                  </div>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                    isActive ? 'bg-cyan-500 text-white shadow-xs' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}>
                    {stage.badge}
                  </span>
                </div>
                <div>
                  <h3 className={`font-black text-base mb-1 ${isActive ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                    {stage.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {stage.subtitle}
                  </p>
                </div>
                {isActive && (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-500 to-blue-600" />
                )}
              </button>
            );
          })}
        </div>

        {/* Active Stage Details Card */}
        {stages.filter(s => s.id === activeStage).map((stage) => (
          <div 
            key={stage.id}
            className="bg-white dark:bg-[#0a1329] border border-slate-200 dark:border-[#00d2ff]/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden"
          >
            {/* Top Banner inside card */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#00d2ff]/20 mb-8">
              <div>
                <span className="text-xs font-bold text-cyan-600 dark:text-[#00d2ff] uppercase tracking-wider">
                  {stage.badge}
                </span>
                <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                  {stage.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 max-w-3xl leading-relaxed">
                  {stage.description}
                </p>
              </div>

              <div className="flex items-center gap-2 self-start md:self-auto bg-cyan-500/10 dark:bg-[#00d2ff]/10 border border-cyan-500/30 dark:border-[#00d2ff]/30 px-4 py-2.5 rounded-2xl">
                <Sparkles className="w-5 h-5 text-cyan-500 dark:text-[#00d2ff]" />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {universityName}
                </span>
              </div>
            </div>

            {/* Grid for Software Programs & Labs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Left Column: Software Programs */}
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100 dark:border-[#00d2ff]/10">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                    💻
                  </div>
                  <h4 className="font-black text-base text-slate-900 dark:text-white">
                    البرمجيات والأدوات الهندسية المعتمدة
                  </h4>
                </div>

                <div className="space-y-3">
                  {stage.software.map((sw, idx) => (
                    <div 
                      key={idx}
                      className="group bg-slate-50 hover:bg-sky-50/60 dark:bg-[#060c1d] dark:hover:bg-[#0e2554]/60 border border-slate-200 dark:border-[#00d2ff]/20 hover:border-cyan-500/50 rounded-2xl p-4 transition-all duration-200 flex items-center justify-between gap-4 shadow-xs"
                    >
                      <div className="flex items-center gap-3.5">
                        <span className="text-2xl p-2 bg-white dark:bg-[#0a1329] rounded-xl shadow-xs border border-slate-200 dark:border-slate-700">
                          {sw.icon}
                        </span>
                        <div>
                          <h5 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-[#00d2ff] transition">
                            {sw.name}
                          </h5>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {sw.desc}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (previewMode) {
                            onRequireSubscription?.();
                          } else {
                            onOpenAIAdvisor(`اشرح لي أداة ${sw.name} وما هي استخداماتها الأساسية في مشاريع وتطبيقات الميكاترونكس؟`);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-sm ${
                          previewMode
                            ? 'bg-slate-200 dark:bg-slate-800 hover:bg-amber-500 hover:text-[#040915] text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700'
                            : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white'
                        }`}
                      >
                        {previewMode ? <Lock className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                        <span>{previewMode ? 'للمشتركين' : 'اشرح لي هذا'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Laboratories */}
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100 dark:border-[#00d2ff]/10">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                    ⚙️
                  </div>
                  <h4 className="font-black text-base text-slate-900 dark:text-white">
                    المعامل والورش التخصصية العملية
                  </h4>
                </div>

                <div className="space-y-3">
                  {stage.labs.map((lab, idx) => (
                    <div 
                      key={idx}
                      className="group bg-slate-50 hover:bg-amber-50/60 dark:bg-[#060c1d] dark:hover:bg-[#0e2554]/60 border border-slate-200 dark:border-[#00d2ff]/20 hover:border-amber-500/50 rounded-2xl p-4 transition-all duration-200 flex items-center justify-between gap-4 shadow-xs"
                    >
                      <div className="flex items-center gap-3.5">
                        <span className="text-2xl p-2 bg-white dark:bg-[#0a1329] rounded-xl shadow-xs border border-slate-200 dark:border-slate-700">
                          {lab.icon}
                        </span>
                        <div>
                          <h5 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition">
                            {lab.name}
                          </h5>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {lab.desc}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (previewMode) {
                            onRequireSubscription?.();
                          } else {
                            onOpenAIAdvisor(`اشرح لي تفاصيل ${lab.name} والأجهزة والمعدات المستخدمة فيه لطلاب الميكاترونكس في اليمن.`);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-sm ${
                          previewMode
                            ? 'bg-slate-200 dark:bg-slate-800 hover:bg-amber-500 hover:text-[#040915] text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700'
                            : 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white'
                        }`}
                      >
                        {previewMode ? <Lock className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                        <span>{previewMode ? 'للمشتركين' : 'اشرح لي هذا'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Bottom Note */}
            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-[#00d2ff]/20 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>جميع البرامج والمعامل مطابقة للمناهج الهندسية المعتمدة في الجامعات اليمنية والعربية.</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (previewMode) {
                    onRequireSubscription?.();
                  } else {
                    onOpenAIAdvisor(`لدي استفسار عام حول المنهج الدراسي الكامل وخريطة مادة الميكاترونكس للسنة ${stage.id}. هل يمكنك إرشادي؟`);
                  }
                }}
                className="text-cyan-700 dark:text-[#00d2ff] hover:underline font-bold flex items-center gap-1.5"
              >
                {previewMode && <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />}
                <span>
                  {previewMode ? 'اشترك لاستخدام المشرف الذكي لهذه المرحلة' : 'اسأل المشرف الذكي عن هذه المرحلة'}
                </span>
                <ArrowRight className="w-3.5 h-3.5 rotate-180" />
              </button>
            </div>

          </div>
        ))}

      </div>
    </div>
  );
};
