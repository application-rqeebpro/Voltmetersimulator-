import { LabTabId } from '../components/StudentDashboard';

export interface RouteSeoMetadata {
  tabId: LabTabId;
  path: string;
  title: string;
  description: string;
  keywords: string;
}

export const SEO_DOMAIN = 'https://engaseel-lab.online';

export const LAB_ROUTE_SEO_MAP: Record<LabTabId, RouteSeoMetadata> = {
  dashboard: {
    tabId: 'dashboard',
    path: '/',
    title: 'المختبرات والمعامل الذكيه في اليمن | محاكي الميكاترونكس – engaseel-lab.online',
    description:
      'منصة engaseel-lab.online للمختبرات والمعامل الذكيه في اليمن: محاكاة الدوائر الإلكترونية، مصنع المهندس الذكي 3D، محاكي أردوينو، PID، PLC، والنيوماتيك لطلاب الهندسة.',
    keywords:
      'engaseel-lab.online, المختبرات والمعامل الذكيه في اليمن, معمل ميكاترونكس افتراضي, محاكي الدوائر الإلكترونية, مصنع المهندس الذكي, جامعات اليمن',
  },
  engineer_factory: {
    tabId: 'engineer_factory',
    path: '/engineer-factory',
    title: 'مصنع المهندس الذكي 3D — بناء وبرمجة الروبوت | engaseel-lab.online',
    description:
      'ورشة تفاعلية ثلاثية الأبعاد من 10 خطوات لبناء وتجميع وبرمجة روبوت 4WD بحساس HC-SR04 وArduino UNO وL298N مع تجربة القيادة الحية عبر engaseel-lab.online.',
    keywords:
      'مصنع المهندس الذكي, بناء روبوت 3D, RoverKit عربي, Arduino UNO L298N HC-SR04, engaseel-lab.online, تعليم الروبوتات في اليمن',
  },
  rover_3d: {
    tabId: 'rover_3d',
    path: '/rover-3d',
    title: 'محاكي الروبوت ثلاثي الأبعاد 3D RoverKit | engaseel-lab.online',
    description:
      'برمجة سيارة روبوتية ثلاثية الأبعاد بأربع عجلات في بيئة Three.js مع محاكاة حساس المسافة HC-SR04 وتفادي العوائق بلغة JavaScript وArduino C++.',
    keywords:
      'محاكي الروبوت ثلاثي الأبعاد, 3D Rover Simulator, حساس HC-SR04, برمجة الروبوت اون لاين, engaseel-lab.online',
  },
  circuit_wizard: {
    tabId: 'circuit_wizard',
    path: '/circuits-lab',
    title: 'المختبر الواقعي لمحاكاة الدوائر الإلكترونية | engaseel-lab.online',
    description:
      'صمّم وحاكِ الدوائر الكهربائية والإلكترونية لحظياً (مقاومات، مكثفات، ترانزستورات، Op-Amp) مع قياس الجهود والتيارات عبر منصة engaseel-lab.online.',
    keywords:
      'محاكي الدوائر الإلكترونية, Circuit Wizard عربي, محاكاة دوائر كهربائية SPICE, المختبرات الذكية في اليمن, engaseel-lab.online',
  },
  workbench: {
    tabId: 'workbench',
    path: '/breadboard',
    title: 'مختبر لوحة التجارب التفاعلية Breadboard | engaseel-lab.online',
    description:
      'توصيل الأسلاك والمكونات الإلكترونية يدوياً على لوحة التجارب الافتراضية مع حماية فورية ضد القصر الكهربائي عبر engaseel-lab.online.',
    keywords:
      'لوحة التجارب الافتراضية, Breadboard Simulator, توصيل الدوائر الإلكترونية, engaseel-lab.online',
  },
  voltmeter: {
    tabId: 'voltmeter',
    path: '/voltmeter',
    title: 'معمل الفولتميتر والأوميتر الرقمي FLUKE وراسم الإشارة | engaseel-lab.online',
    description:
      'قياس الجهد والتيار والمقاومة بالأوميتر وفحص الاستمرارية وتحليل الموجات على راسم الإشارة التفاعلي في منصة engaseel-lab.online.',
    keywords:
      'محاكي الأفوميتر, قياس المقاومة أوميتر, راسم الإشارة Oscilloscope, FLUKE DMM, engaseel-lab.online',
  },
  pid: {
    tabId: 'pid',
    path: '/pid-control',
    title: 'مختبر أنظمة التحكم وموالفة PID | engaseel-lab.online',
    description:
      'اضبط معاملات التناسب والتكامل والتفاضل Kp, Ki, Kd وشاهد منحنى الاستجابة الزمنية Step Response مباشرة عبر engaseel-lab.online.',
    keywords:
      'مختبر تحكم PID, موالفة PID, أنظمة التحكم الآلي, Step Response, engaseel-lab.online',
  },
  robotics: {
    tabId: 'robotics',
    path: '/robotic-arm',
    title: 'محاكي الذراع الروبوتية والكينماتيكا 3D | engaseel-lab.online',
    description:
      'تحكم بمفاصل الذراع الروبوتية الصناعية واحسب الكينماتيكا الأمامية والعكسية ومصفوفات DH ثلاثية الأبعاد عبر engaseel-lab.online.',
    keywords:
      'الذراع الروبوتية 3D, الكينماتيكا العكسية, مصفوفات DH, هندسة الروبوتات في اليمن, engaseel-lab.online',
  },
  plc: {
    tabId: 'plc',
    path: '/plc-lab',
    title: 'مختبر المتحكمات المنطقية الصناعية PLC Ladder Logic | engaseel-lab.online',
    description:
      'برمجة المخطط السلمي Ladder Logic ومفاتيح التلامس والمؤقتات الصناعية ومحاكاة سيور الإنتاج عبر منصة engaseel-lab.online.',
    keywords:
      'محاكي PLC, برمجة Ladder Logic, الأتمتة الصناعية في اليمن, engaseel-lab.online',
  },
  pneumatics: {
    tabId: 'pneumatics',
    path: '/pneumatics',
    title: 'مختبر الأنظمة الكهرونيوماتيكية والهيدروليك | engaseel-lab.online',
    description:
      'محاكاة الأسطوانات الهوائية وصمامات التوجيه 5/2 وضبط ضغط الهواء بالبار وحساب القوة بالنيوتن عبر engaseel-lab.online.',
    keywords:
      'مختبر النيوماتيك, محاكاة الهيدروليك, صمام 5/2, القدرة المائعية, engaseel-lab.online',
  },
  arduino: {
    tabId: 'arduino',
    path: '/arduino-lab',
    title: 'محاكي أردوينو Arduino UNO C++ | engaseel-lab.online',
    description:
      'اكتب وشغّل أكواد Arduino UNO بلغة C++ مع شاشة Serial Monitor وحساسات المسافة ومحركات السيرفو وPWM عبر engaseel-lab.online.',
    keywords:
      'محاكي أردوينو اون لاين, Arduino UNO Simulator, برمجة أردوينو C++, engaseel-lab.online',
  },
  academic_map: {
    tabId: 'academic_map',
    path: '/academic-map',
    title: 'خريطة الميكاترونكس الأكاديمية لجامعات اليمن | engaseel-lab.online',
    description:
      'الدليل الأكاديمي التفاعلي لجميع مقررات ومجالات هندسة الميكاترونكس من السنة الأولى حتى مشروع التخرج في جامعات اليمن.',
    keywords:
      'خريطة الميكاترونكس الأكاديمية, مواد هندسة الميكاترونكس, جامعات اليمن, engaseel-lab.online',
  },
  curriculum: {
    tabId: 'curriculum',
    path: '/curriculum',
    title: 'فهرس التجارب المعملية الجامعية (سنة 1 إلى 5) | engaseel-lab.online',
    description:
      'دليل التجارب العملية المعتمدة في كليات الهندسة باليمن مع القوانين الرياضية وخطوات العمل وتقارير PDF الرسمية.',
    keywords:
      'تجارب الميكاترونكس الجامعية, منهج كلية الهندسة اليمن, تقارير معملية PDF, engaseel-lab.online',
  },
  calculators: {
    tabId: 'calculators',
    path: '/calculators',
    title: 'حاسبات ومعادلات الميكاترونكس والإلكترونيات | engaseel-lab.online',
    description:
      'حاسبة ألوان المقاومات، قانون أوم، فلاتر التردد RC، ونسب التروس الميكانيكية لمهندسي الميكاترونكس عبر engaseel-lab.online.',
    keywords:
      'حاسبة ألوان المقاومات, قانون أوم, معادلات الميكاترونكس, engaseel-lab.online',
  },
};

export function resolveInitialTabFromPath(): LabTabId {
  if (typeof window === 'undefined') return 'dashboard';
  const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const match = Object.values(LAB_ROUTE_SEO_MAP).find((item) => item.path === cleanPath);
  return match ? match.tabId : 'dashboard';
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applyRouteSeoMetadata(tabId: LabTabId, syncHistoryPath = false): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const meta = LAB_ROUTE_SEO_MAP[tabId] || LAB_ROUTE_SEO_MAP.dashboard;

  if (syncHistoryPath && window.location.pathname !== meta.path && !window.location.search.includes('portal=owner')) {
    try {
      window.history.replaceState(null, '', meta.path);
    } catch {
      // Ignore history restriction in embedded frames
    }
  }

  document.title = meta.title;
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('name', 'keywords', meta.keywords);
  upsertMetaTag('property', 'og:title', meta.title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('name', 'twitter:title', meta.title);
  upsertMetaTag('name', 'twitter:description', meta.description);

  const dynamicCanonical =
    window.location.hostname === 'engaseel-lab.online'
      ? `${window.location.origin}${window.location.pathname}`
      : `${SEO_DOMAIN}${meta.path}`;

  upsertCanonicalLink(dynamicCanonical);
  upsertMetaTag('property', 'og:url', dynamicCanonical);
}
