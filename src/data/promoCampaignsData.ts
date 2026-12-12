import { PlatformServiceItem, ServiceArtworkId } from './platformServicesData';

export interface PromoVideoScene {
  id: string;
  badge: string;
  headline: string;
  subline: string;
  captionText: string;
  artworkId: ServiceArtworkId;
  accentHex: string;
  secondaryHex: string;
  durationSec: number;
}

export interface PromoVideoCampaign {
  id: string;
  categoryLabel: string;
  title: string;
  subtitle: string;
  recommendedAspect: '16:9' | '9:16' | '1:1';
  targetAudience: string;
  yemeniVoiceoverScript: string;
  sponsoredHook: string;
  sponsoredBody: string;
  ctaLabel: string;
  hashtags: string;
  scenes: PromoVideoScene[];
}

export interface YemeniVoicePersona {
  id: 'yemeni_energetic' | 'yemeni_youth_reels' | 'yemeni_academic_female';
  label: string;
  description: string;
  voiceName: 'Fenrir' | 'Puck' | 'Kore';
}

export const YEMENI_VOICE_PERSONAS: YemeniVoicePersona[] = [
  {
    id: 'yemeni_energetic',
    label: 'مذيع إعلاني يمني حماسِي (رجالي)',
    description: 'نبرة تجارية قوية وواضحة بلهجة يمنية تناسب الفيديو الكامل والإعلانات الممولة',
    voiceName: 'Fenrir',
  },
  {
    id: 'yemeni_youth_reels',
    label: 'مقدم شبابي يمني سريع (ريلز وتيك توك)',
    description: 'إيقاع حيوي وسريع لجذب انتباه طلاب الجامعات في أول 3 ثوانٍ',
    voiceName: 'Puck',
  },
  {
    id: 'yemeni_academic_female',
    label: 'مذيعة أكاديمية يمنية رصينة (نسائي)',
    description: 'أسلوب تعليمي دافئ وواضح لعرض الخريطة الأكاديمية والمكتبة والتقارير',
    voiceName: 'Kore',
  },
];

export const PROMO_VIDEO_CAMPAIGNS: PromoVideoCampaign[] = [
  {
    id: 'full_platform_tour',
    categoryLabel: 'الفيديو الكامل الشامل ⭐',
    title: 'جولة كاملة في منصة المختبرات والمعامل الذكيه في اليمن',
    subtitle: 'فيديو تعريفي متكامل يستعرض جميع المختبرات الـ 14 والخدمات الهندسية من السنة الأولى حتى التخرج',
    recommendedAspect: '16:9',
    targetAudience: 'كافة طلاب هندسة الميكاترونكس والكهرباء والإلكترونيات في جميع جامعات اليمن',
    ctaLabel: 'ابدأ تجربتك المجانية 24 ساعة الآن',
    sponsoredHook: '🎓 معملك الهندسي الكامل صار في جيبك في اليمن — بدون شراء قطع غالية!',
    sponsoredBody: `أول منصة محاكاة هندسية ذكية في اليمن لطلاب الميكاترونكس والكهرباء (من السنة 1 إلى 5):
✅ 14 مختبراً وخدمة تفاعلية: الدوائر الإلكترونية SPICE، لوحة التجارب، أفوميتر FLUKE وراسم الإشارة.
✅ مصنع المهندس الذكي 3D (10 خطوات لبناء الروبوت) + محاكي الروبوت ثلاثي الأبعاد.
✅ أنظمة التحكم PID + الذراع الروبوتية + PLC Ladder Logic + النيوماتيك + Arduino UNO.
✅ خريطة الميكاترونكس الأكاديمية + المكتبة الرقمية + المشرف الذكي AI وتقارير PDF.

🎁 جرّب كل المختبرات مجاناً لمدة 24 ساعة فور الدخول!
🌐 https://engaseel-lab.online
📲 واتساب التفعيل: 785500075`,
    hashtags: '#المختبرات_والمعامل_الذكيه_في_اليمن #ميكاترونكس #جامعات_اليمن #engaseel_lab',
    yemeniVoiceoverScript:
      'يا باشمهندس في جامعات اليمن، حياك الله! تعبت من قلة المعامل والأدوات الغالية، ولا تخاف تحرق عليك قطعة وأنت تطبق؟ جبت لك اليوم منصة المختبرات والمعامل الذكيه في اليمن! منصة متكاملة فيها أربعة عشر مختبراً وخدمة في جيبك من جوالك أو لابتوبك. صمم دوائرك الإلكترونية وافحصها بأفوميتر فلوك وراسم الإشارة، وابنِ روبوتك خطوة بخطوة في مصنع المهندس الذكي ثلاثي الأبعاد. وكمان برمج الروبوت، وجرب تحكم البي آي دي، والذراع الروبوتية، وبي إل سي المصانع، والنيوماتيك، والأردوينو. ومعاك خريطة الميكاترونكس الأكاديمية والمكتبة والمشرف الذكي اللي يطبع لك تقريرك الرسمي باسم جامعتك! ادخل الآن عبر موقع engaseel-lab.online ولك تجربة مجانية كاملة أربعة وعشرين ساعة، وللاشتراك راسلنا واتساب على سبعة ثمانية خمسة خمسة صفر صفر صفر سبعة خمسة.',
    scenes: [
      {
        id: 's1',
        badge: '01 • الهوية الرسمية',
        headline: 'المختبرات والمعامل الذكيه في اليمن',
        subline: 'أول منصة محاكاة هندسية متكاملة لطلاب الميكاترونكس والكهرباء',
        captionText: 'يا باشمهندس في جامعات اليمن.. معملك الهندسي الكامل صار في جيبك!',
        artworkId: 'platform_overview',
        accentHex: '#0088ff',
        secondaryHex: '#f59e0b',
        durationSec: 6.5,
      },
      {
        id: 's2',
        badge: '02 • الدوائر والقياسات',
        headline: 'محاكي الدوائر SPICE ولوحة التجارب وأجهزة FLUKE',
        subline: 'توصيل عملي وحماية ذكية مع راسم الإشارة والأوميتر والجهد الحي',
        captionText: 'صمّم دوائرك على Breadboard وقِس بالفولتميتر وراسم الإشارة بدون خوف!',
        artworkId: 'realistic_circuits',
        accentHex: '#0284c7',
        secondaryHex: '#38bdf8',
        durationSec: 6.5,
      },
      {
        id: 's3',
        badge: '03 • مصنع المهندس الذكي 3D',
        headline: 'ورشة بناء الروبوت من 10 خطوات تفاعلية',
        subline: 'قطع 3D • مواصفات SPECS • توصيل أسلاك • كود C++ • قيادة حية أمام العوائق',
        captionText: 'ابنِ روبوتك قطعة بقطعة في مصنع المهندس الذكي وجرّبه ثلاثي الأبعاد!',
        artworkId: 'engineer_factory',
        accentHex: '#0b826a',
        secondaryHex: '#f59e0b',
        durationSec: 7.0,
      },
      {
        id: 's4',
        badge: '04 • التحكم والروبوتات',
        headline: 'موالفة PID والذراع الروبوتية 6-DOF و3D RoverKit',
        subline: 'رسم حي للاستجابة الزمنية وحساب الكينماتيكا العكسية ومصفوفات DH',
        captionText: 'اضبط معاملات PID وحرّك الذراع الروبوتية وشاهد النتائج لحظياً!',
        artworkId: 'pid_control',
        accentHex: '#2563eb',
        secondaryHex: '#00d2ff',
        durationSec: 6.5,
      },
      {
        id: 's5',
        badge: '05 • الأتمتة الصناعية والأردوينو',
        headline: 'PLC Ladder Logic • النيوماتيك • Arduino UNO',
        subline: 'سيور إنتاج صناعية وصمامات 5/2 ومحاكي أردوينو بشاشة Serial حية',
        captionText: 'تدرّب على PLC المصانع والنيوماتيك والأردوينو في أي وقت ومن بيتك!',
        artworkId: 'plc_ladder',
        accentHex: '#4f46e5',
        secondaryHex: '#38bdf8',
        durationSec: 6.5,
      },
      {
        id: 's6',
        badge: '06 • الخريطة والمشرف الذكي AI',
        headline: 'خريطة الميكاترونكس 5 سنوات + تقارير PDF جامعية',
        subline: 'المكتبة الرقمية • الحاسبات الهندسية • استشارات المشرف الذكي AI',
        captionText: 'خريطتك الجامعية والمكتبة والمشرف الذكي جاهزين لتجهيز تقاريرك PDF!',
        artworkId: 'academic_map',
        accentHex: '#0284c7',
        secondaryHex: '#22d3ee',
        durationSec: 6.0,
      },
      {
        id: 's7',
        badge: '07 • ابدأ الآن مجاناً',
        headline: 'تجربة مجانية 24 ساعة — engaseel-lab.online',
        subline: 'باقة الترم 5,000 ر.ي • الباقة السنوية 8,000 ر.ي • واتساب: 785500075',
        captionText: 'سجّل الآن وجرّب 24 ساعة مجاناً عبر engaseel-lab.online أو واتساب 785500075!',
        artworkId: 'ai_reports',
        accentHex: '#7c3aed',
        secondaryHex: '#f59e0b',
        durationSec: 6.0,
      },
    ],
  },
  {
    id: 'engineer_factory_3d',
    categoryLabel: 'فيديو الروبوتات 3D 🤖',
    title: 'إعلان مصنع المهندس الذكي 3D ومحاكي الروبوت',
    subtitle: 'فيديو حملة ممولة لطلاب الروبوتات والأردوينو يبرز التجميع 3D من 10 خطوات والقيادة الحية',
    recommendedAspect: '9:16',
    targetAudience: 'طلاب الروبوتات، الأردوينو، ومشاريع التخرج في اليمن',
    ctaLabel: 'ابنِ روبوتك الآن مجاناً',
    sponsoredHook: '🛠️ لا تشتري حقيبة روبوت غالية قبل ما تجمعها وتبرمجها 3D مجاناً!',
    sponsoredBody: `في خدمة «مصنع المهندس الذكي» و«محاكي الروبوت 3D» على منصة المختبرات والمعامل الذكيه في اليمن:
🔩 جمّع الروبوت خطوة بخطوة: هيكل الأكريليك، 4 محركات TT، مشغل L298N، Arduino UNO، وحساس المسافة HC-SR04.
⚡ وصّل الأسلاك الملونة واكتب كود C++ وجرّب قيادة الروبوت أمام العوائق حياً!
🎁 تجربة مجانية 24 ساعة: https://engaseel-lab.online
📲 واتساب: 785500075`,
    hashtags: '#مصنع_المهندس_الذكي #أردوينو #روبوتات #ميكاترونكس_اليمن',
    yemeniVoiceoverScript:
      'شوف كيف تجمع روبوتك وتبرمجه بالكامل من جوالك في اليمن! في مصنع المهندس الذكي ثلاثي الأبعاد داخل منصة engaseel-lab.online، تستعرض كل قطعة وتضغط عليها تقرأ مواصفاتها، وتركّب المحركات والعجلات ومشغل إل تو ناين إيت إن ولوحة الأردوينو أونو خطوة بخطوة، وتوصل الأسلاك وترفع الكود، وتنطلق بالسيارة قدام العوائق بحساس المسافة! ادخل وجربها اليوم مجاناً أربعة وعشرين ساعة، وتواصل معانا على سبعة ثمانية خمسة خمسة صفر صفر صفر سبعة خمسة.',
    scenes: [
      {
        id: 'ef1',
        badge: '01 • طاولة العمل 3D',
        headline: 'مصنع المهندس الذكي — 10 خطوات عملية',
        subline: 'اضغط على أي قطعة (TT Motor, M3, L298N, Arduino) واعرف مواصفاتها',
        captionText: 'جمّع روبوت 4WD كامل داخل ورشة ثلاثية الأبعاد بدون أي تكلفة!',
        artworkId: 'engineer_factory',
        accentHex: '#0b826a',
        secondaryHex: '#f59e0b',
        durationSec: 7.0,
      },
      {
        id: 'ef2',
        badge: '02 • الأسلاك والكود C++',
        headline: 'توصيل الأسلاك + محرر Arduino & JavaScript',
        subline: 'مخطط أسلاك ملونة مع رفع الكود الفوري وتشغيل المحركات',
        captionText: 'وصّل الأسلاك الملونة وارفع كود الأردوينو بضغطة زر!',
        artworkId: 'arduino_uno',
        accentHex: '#0d9488',
        secondaryHex: '#2dd4bf',
        durationSec: 7.0,
      },
      {
        id: 'ef3',
        badge: '03 • القيادة الحية 3D',
        headline: 'اختبر الروبوت وحساس المسافة HC-SR04',
        subline: 'توقف تلقائي أمام العوائق مع قراءة حية بالسنتيمتر في محاكي RoverKit',
        captionText: 'قُد روبوتك حياً أمام العوائق — جرّب الآن مجاناً على engaseel-lab.online!',
        artworkId: 'rover_3d',
        accentHex: '#0088ff',
        secondaryHex: '#00d2ff',
        durationSec: 7.0,
      },
    ],
  },
  {
    id: 'circuits_breadboard_fluke',
    categoryLabel: 'فيديو الدوائر والقياسات ⚡',
    title: 'إعلان الدوائر الإلكترونية ولوحة التجارب وأفوميتر FLUKE',
    subtitle: 'فيديو موجه لطلاب السنتين الأولى والثانية لتطبيق تجارب الدوائر دون حرق أي قطعة',
    recommendedAspect: '9:16',
    targetAudience: 'طلاب الدوائر الكهربائية والإلكترونيات (السنة 1 و 2)',
    ctaLabel: 'جرّب معمل الدوائر مجاناً',
    sponsoredHook: '⚡ كم مرة احترقت عليك قطعة في المعمل؟ الحين طبّق كل دوائرك بأمان 100%!',
    sponsoredBody: `وفرنا لطلاب الهندسة في اليمن:
🔹 المختبر الواقعي لمحاكاة الدوائر SPICE وحفظ المشاريع .cwz.
🔹 لوحة التجارب التفاعلية Breadboard مع تنبيه فوري عند عكس القطبية أو القصر.
🔹 أفوميتر FLUKE + أوميتر Ω + راسم الإشارة ثنائي القناة.
🌐 https://engaseel-lab.online | واتساب: 785500075`,
    hashtags: '#دوائر_إلكترونية #لوحة_التجارب #أفوميتر #هندسة_كهربائية_اليمن',
    yemeniVoiceoverScript:
      'يا طالب الهندسة في السنة الأولى والثانية، لا تحرق ولا مقاومة ولا آي سي بعد اليوم! في منصة المختبرات والمعامل الذكيه في اليمن، معاك مختبر الدوائر الإلكترونية الواقعي ولوحة التجارب بريد بورد بتوصيل الأسلاك الملونة وحماية فورية من التماس الكهرباء، ومعاك جهاز الأفوميتر فلوك والأوميتر وراسم الإشارة قدامك على الشاشة! جرّب كل تجاربك مجاناً لمدة أربعة وعشرين ساعة على engaseel-lab.online، أو راسلنا واتساب سبعة ثمانية خمسة خمسة صفر صفر صفر سبعة خمسة.',
    scenes: [
      {
        id: 'cb1',
        badge: '01 • محاكاة SPICE لحظية',
        headline: 'صمّم واختبر الدوائر الإلكترونية بدقة',
        subline: 'مقاومات، مكثفات، ترانزستورات، Op-Amp مع حفظ المشاريع بصيغة cwz',
        captionText: 'صمّم دائرتك وافحص الجهود والتيارات في كل عقدة لحظياً!',
        artworkId: 'realistic_circuits',
        accentHex: '#0284c7',
        secondaryHex: '#38bdf8',
        durationSec: 7.0,
      },
      {
        id: 'cb2',
        badge: '02 • لوحة التجارب Breadboard',
        headline: 'توصيل الأسلاك العملية بدون أي تلف',
        subline: 'حماية فورية ضد القصر الكهربائي Short Circuit وعكس القطبية',
        captionText: 'ركّب الأسلاك والليدات على Breadboard بأمان تام!',
        artworkId: 'interactive_breadboard',
        accentHex: '#059669',
        secondaryHex: '#34d399',
        durationSec: 6.5,
      },
      {
        id: 'cb3',
        badge: '03 • أجهزة القياس FLUKE',
        headline: 'فولتميتر وأوميتر Ω وراسم إشارة ثنائي القناة',
        subline: 'قياس المقاومات والجهد المستمر والمتردد ورسم الموجات بدقة المعامل',
        captionText: 'افحص دائرتك بأفوميتر FLUKE وراسم الإشارة الآن في engaseel-lab.online!',
        artworkId: 'fluke_instruments',
        accentHex: '#d97706',
        secondaryHex: '#fbbf24',
        durationSec: 6.5,
      },
    ],
  },
  {
    id: 'control_plc_robotics',
    categoryLabel: 'فيديو الأتمتة والتحكم 🏭',
    title: 'إعلان التحكم الآلي PID والذراع الروبوتية وPLC والنيوماتيك',
    subtitle: 'فيديو مخصص لطلاب المستويات المتقدمة (3، 4، 5) ومشاريع التخرج الصناعية',
    recommendedAspect: '16:9',
    targetAudience: 'طلاب التحكم الآلي، الروبوتات، PLC، ومشاريع التخرج',
    ctaLabel: 'افتح معامل الأتمتة الآن',
    sponsoredHook: '🏭 معامل التحكم الآلي وPLC والذراع الروبوتية التي تفتقدها الكثير من الكليات صارت متاحة لك!',
    sponsoredBody: `ارتقِ بمستواك العملي ومشروع تخرجك مع 4 معامل صناعية متقدمة:
📈 موالفة متحكم PID ومنحنيات Step Response وقواعد Ziegler-Nichols.
🦾 محاكي الذراع الروبوتية 6-DOF وحساب الكينماتيكا العكسية ومصفوفات DH.
🏭 برمجة PLC Ladder Logic وسيور الإنتاج + معمل النيوماتيك والهيدروليك 5/2.
🌐 https://engaseel-lab.online | واتساب: 785500075`,
    hashtags: '#PID #PLC #الذراع_الروبوتية #نيوماتيك #ميكاترونكس',
    yemeniVoiceoverScript:
      'لطلاب السنوات المتقدمة ومشاريع التخرج في الميكاترونكس والأتمتة الصناعية! الحين تقدر تطبق تجارب التحكم الآلي بي آي دي وتشوف منحنى الاستجابة وزمن التجاوز مباشرة، وتتحكم في الذراع الروبوتية ثلاثية الأبعاد وتحسب مصفوفات الكينماتيكا، وتبرمج مخططات السلم الصناعي بي إل سي على سيور الإنتاج، وتشغل أسطوانات النيوماتيك وصمامات خمسة على اثنين بحساب القوة بالنيوتن! كل هذا في مكان واحد على engaseel-lab.online، تواصل واتساب سبعة ثمانية خمسة خمسة صفر صفر صفر سبعة خمسة.',
    scenes: [
      {
        id: 'cp1',
        badge: '01 • التحكم الآلي PID',
        headline: 'اضبط Kp و Ki و Kd وشاهد الاستجابة حياً',
        subline: 'حساب Overshoot وزمن الاستقرار وقوالب Ziegler-Nichols',
        captionText: 'افهم تحكم PID ومنحنيات Step Response عملياً بالرسم المباشر!',
        artworkId: 'pid_control',
        accentHex: '#2563eb',
        secondaryHex: '#00d2ff',
        durationSec: 6.5,
      },
      {
        id: 'cp2',
        badge: '02 • الذراع الروبوتية 6-DOF',
        headline: 'الكينماتيكا الأمامية والعكسية ومصفوفات DH',
        subline: 'تحكم كامل بزوايا المفاصل والقبضة وقراءة إحداثيات X, Y, Z',
        captionText: 'حرّك الذراع الروبوتية واحسب الكينماتيكا والعزوم لحظة بلحظة!',
        artworkId: 'robotic_arm',
        accentHex: '#0ea5e9',
        secondaryHex: '#f59e0b',
        durationSec: 6.5,
      },
      {
        id: 'cp3',
        badge: '03 • PLC & النيوماتيك الصناعي',
        headline: 'مخطط السلم Ladder Logic وأسطوانات الهواء 5/2',
        subline: 'محاكاة سيور المصانع وضغط الهواء بالبار وحساب القوة بالنيوتن',
        captionText: 'أتقِن برمجة PLC وأنظمة النيوماتيك على منصة engaseel-lab.online!',
        artworkId: 'plc_ladder',
        accentHex: '#4f46e5',
        secondaryHex: '#38bdf8',
        durationSec: 6.5,
      },
    ],
  },
  {
    id: 'academic_map_ai_pdf',
    categoryLabel: 'فيديو الخريطة والمشرف الذكي 🧭',
    title: 'إعلان خريطة الميكاترونكس الأكاديمية والمكتبة وتقارير PDF',
    subtitle: 'فيديو تعريفي للمسار الجامعي 5 سنوات في جامعات اليمن والمشرف الذكي بالذكاء الاصطناعي',
    recommendedAspect: '1:1',
    targetAudience: 'طلاب الجامعات اليمنية المستجدون والخريجون',
    ctaLabel: 'اكتشف خريطتك الأكاديمية',
    sponsoredHook: '🧭 ضايع بين مواد الميكاترونكس ومحتار كيف تجهّز تقارير المعمل الجامعية؟',
    sponsoredBody: `منصة المختبرات والمعامل الذكيه في اليمن رتبت لك كل مسارك الجامعي:
🗺️ خريطة الميكاترونكس الأكاديمية (من سنة 1 حتى سنة 5) مرتبطة مباشرة بالمختبرات.
📚 مكتبة رقمية ببطاقات مربعة للكتب الهندسية والشروحات والقوانين.
🤖 مشرف ذكي بالذكاء الاصطناعي + توليد تقارير معملية PDF باسمك وجامعتك!
🌐 https://engaseel-lab.online | واتساب: 785500075`,
    hashtags: '#خريطة_الميكاترونكس #تقارير_هندسية #جامعات_اليمن #مكتبة_هندسية',
    yemeniVoiceoverScript:
      'إذا أنت طالب هندسة ميكاترونكس في أي جامعة يمنية ومحتار في ترتيب موادك أو تجهيز تقاريرك المعملية، خريطة الميكاترونكس الأكاديمية في منصة engaseel-lab.online ترتب لك مسار الخمس سنوات من البداية حتى التخرج، وتربط كل مادة بمعملها العملي والمكتبة الرقمية! ومش بس كذا، معاك مشرف ذكي يجاوبك على كل معادلة ويقترح بدائل القطع في السوق اليمني، ويصدّر لك تقريرك المعملي الرسمي PDF باسمك وجامعتك في ثواني! جرّب المنصة الآن مجاناً.',
    scenes: [
      {
        id: 'am1',
        badge: '01 • الخريطة الأكاديمية',
        headline: 'مسار 5 سنوات متكامل لجامعات اليمن',
        subline: 'ربط مباشر بين كل مقرر جامعي ومختبر المحاكاة التطبيقي الخاص به',
        captionText: 'اعرف كل مواد الميكاترونكس من سنة 1 حتى التخرج في خريطة تفاعلية!',
        artworkId: 'academic_map',
        accentHex: '#0284c7',
        secondaryHex: '#22d3ee',
        durationSec: 6.5,
      },
      {
        id: 'am2',
        badge: '02 • المكتبة الرقمية والبطاقات المربعة',
        headline: 'كتب ومراجع وفيديوهات منظمة بدون تشتت',
        subline: 'وصول سريع للكتب والقوانين الهندسية وحفظ تقدم الطالب تلقائياً',
        captionText: 'مكتبتك الهندسية وكل أدواتك مرتبة ببطاقات مربعة سهلة!',
        artworkId: 'digital_library',
        accentHex: '#059669',
        secondaryHex: '#fbbf24',
        durationSec: 6.5,
      },
      {
        id: 'am3',
        badge: '03 • المشرف الذكي وتقارير PDF',
        headline: 'استشارات AI فورية وتقارير جاهزة للتسليم الجامعي',
        subline: 'بدائل القطع في السوق اليمني + حاسبات هندسية + طباعة PDF رسمية',
        captionText: 'اطبع تقريرك باسم جامعتك فوراً من engaseel-lab.online!',
        artworkId: 'ai_reports',
        accentHex: '#7c3aed',
        secondaryHex: '#f59e0b',
        durationSec: 6.5,
      },
    ],
  },
  {
    id: 'sponsored_flash_offer',
    categoryLabel: 'فيديو الحملة الممولة السريعة 🚀',
    title: 'عرض الإطلاق للحملات الممولة — تجربة 24 ساعة مجاناً',
    subtitle: 'فيديو قصير ومباشر عالي التحويل مخصص للإعلانات الممولة على فيسبوك وإنستغرام وتيك توك',
    recommendedAspect: '9:16',
    targetAudience: 'إعلان استهداف طلاب الهندسة في صنعاء وعدن وتعز وإب وذمار وحضرموت',
    ctaLabel: 'اشترك الآن عبر واتساب 785500075',
    sponsoredHook: '🔥 عرض طلاب الهندسة في اليمن: 14 مختبراً ذكياً بتجربة مجانية 24 ساعة واشتراك يبدأ من 5,000 ريال فقط!',
    sponsoredBody: `لا تفوّت العرض الطلابي الأقوى في اليمن 🇾🇪
⚡ جميع مختبرات الميكاترونكس والكهرباء والروبوتات 3D في حساب واحد على جوالك وحاسوبك:
✅ تجربة مجانية كاملة 24 ساعة قبل الدفع.
✅ باقة الترم الدراسي: 5,000 ريال يمني فقط.
✅ الباقة السنوية الشاملة: 8,000 ريال يمني فقط.

🌐 ابدأ تجربتك المجانية الآن: https://engaseel-lab.online
📲 للاشتراك واستلام كود التفعيل فوراً: https://wa.me/967785500075`,
    hashtags: '#عرض_الطلاب #المختبرات_الذكية_اليمن #ميكاترونكس #engaseel_lab',
    yemeniVoiceoverScript:
      'عرض خاص وحصري لكل طلاب الهندسة في اليمن! الآن بس من خمسة آلاف ريال للترم، أو ثمانية آلاف ريال للسنة كاملة، تفتح معك أربعة عشر مختبراً وخدمة ذكية: مصنع المهندس الذكي ثلاثي الأبعاد، محاكي الدوائر، الأردوينو، البي آي دي، البي إل سي، والذراع الروبوتية! والأحلى؟ تدخل تجرب المنصة مجاناً أربعة وعشرين ساعة قبل ما تشترك! افتح الآن engaseel-lab.online أو راسلنا واتساب على سبعة ثمانية خمسة خمسة صفر صفر صفر سبعة خمسة.',
    scenes: [
      {
        id: 'sf1',
        badge: '🔥 عرض طلاب الهندسة في اليمن',
        headline: '14 مختبراً ذكياً بين يديك في أي وقت!',
        subline: 'من الهاتف أو الكمبيوتر — متوافق مع مناهج الجامعات اليمنية',
        captionText: 'أقوى منصة مختبرات هندسية في اليمن صارت جاهزة لخدمتك!',
        artworkId: 'platform_overview',
        accentHex: '#0088ff',
        secondaryHex: '#f59e0b',
        durationSec: 5.5,
      },
      {
        id: 'sf2',
        badge: '🛠️ روبوتات 3D + دوائر + PLC',
        headline: 'مصنع المهندس الذكي 3D والدوائر والأردوينو',
        subline: 'تطبيق عملي كامل مع أجهزة قياس FLUKE وتقارير PDF جامعية',
        captionText: 'مختبرات ثلاثية الأبعاد ودوائر حقيقية في باقة واحدة!',
        artworkId: 'engineer_factory',
        accentHex: '#0b826a',
        secondaryHex: '#f59e0b',
        durationSec: 5.5,
      },
      {
        id: 'sf3',
        badge: '🎁 تجربة مجانية 24 ساعة',
        headline: 'ترم: 5,000 ر.ي  •  سنوية: 8,000 ر.ي',
        subline: 'engaseel-lab.online  •  واتساب التفعيل: 785500075',
        captionText: 'جرّب مجاناً 24 ساعة الآن وتواصل واتساب 785500075!',
        artworkId: 'ai_reports',
        accentHex: '#d97706',
        secondaryHex: '#fbbf24',
        durationSec: 6.0,
      },
    ],
  },
];

export function buildVideoCampaignFromService(service: PlatformServiceItem): PromoVideoCampaign {
  return {
    id: `svc_${service.id}`,
    categoryLabel: `فيديو خدمة: ${service.badge}`,
    title: `إعلان: ${service.title}`,
    subtitle: service.summary,
    recommendedAspect: '9:16',
    targetAudience: service.targetAudience,
    ctaLabel: 'جرّب الخدمة مجاناً 24 ساعة',
    sponsoredHook: `🚀 ${service.title} — الآن على منصة المختبرات والمعامل الذكيه في اليمن!`,
    sponsoredBody: service.socialCaption,
    hashtags: '#المختبرات_والمعامل_الذكيه_في_اليمن #engaseel_lab #هندسة_الميكاترونكس',
    yemeniVoiceoverScript: `يا باشمهندس، تعرّف على خدمة ${service.title} في منصة المختبرات والمعامل الذكيه في اليمن! ${service.summary} مع ميزات قوية أهمها: ${service.highlights.join('، وأيضاً ')}. تقدر تجربها الآن مجاناً لمدة أربعة وعشرين ساعة عبر موقع engaseel-lab.online، أو تتواصل معنا واتساب على سبعة ثمانية خمسة خمسة صفر صفر صفر سبعة خمسة.`,
    scenes: [
      {
        id: `${service.id}_1`,
        badge: `01 • ${service.badge}`,
        headline: service.title,
        subline: service.summary,
        captionText: `اكتشف ${service.title} داخل منصة المختبرات الذكية!`,
        artworkId: service.id,
        accentHex: service.accentHex,
        secondaryHex: service.secondaryHex,
        durationSec: 6.5,
      },
      {
        id: `${service.id}_2`,
        badge: '02 • أبرز المميزات الهندسية',
        headline: service.highlights[0],
        subline: `${service.highlights[1]} • ${service.highlights[2]}`,
        captionText: service.highlights.join(' — '),
        artworkId: service.id,
        accentHex: service.accentHex,
        secondaryHex: service.secondaryHex,
        durationSec: 6.5,
      },
      {
        id: `${service.id}_3`,
        badge: '03 • ابدأ التجربة المجانية',
        headline: 'تجربة مجانية 24 ساعة — engaseel-lab.online',
        subline: `الفئة المستهدفة: ${service.targetAudience} • واتساب: 785500075`,
        captionText: 'ادخل الآن عبر engaseel-lab.online أو راسلنا واتساب 785500075!',
        artworkId: service.id,
        accentHex: '#0055ea',
        secondaryHex: '#fbbf24',
        durationSec: 6.0,
      },
    ],
  };
}
