import { RoverLanguage } from '../utils/roverScriptEngine';

export type FactoryStepId =
  | 'parts'
  | 'motors'
  | 'decks'
  | 'driver'
  | 'controller'
  | 'sensor'
  | 'power'
  | 'wiring'
  | 'code'
  | 'drive';

export type FactoryPartId =
  | 'acrylic_decks'
  | 'tt_motor'
  | 'wheel'
  | 'brass_standoff'
  | 'm3_screws'
  | 'l298n_driver'
  | 'arduino_uno'
  | 'hcsr04_sensor'
  | 'battery_pack'
  | 'jumper_wires';

export interface FactoryPartSpecRow {
  label: string;
  value: string;
  note?: string;
}

export interface FactoryPartInfo {
  id: FactoryPartId;
  category: string;
  nameAr: string;
  nameEn: string;
  quantityLabel: string;
  description: string;
  specs: FactoryPartSpecRow[];
  assemblyTip: string;
  stepNumber: string;
}

export interface FactoryStepMeta {
  index: number; // 0..9
  numberStr: string; // '01'..'10'
  id: FactoryStepId;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  instructionAr: string;
  highlightedParts: FactoryPartId[];
  defaultSelectedPart: FactoryPartId;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
}

export interface WiringPinConnection {
  id: string;
  fromModule: string;
  fromPin: string;
  toModule: string;
  toPin: string;
  wireColorName: string;
  wireHex: string;
  purpose: string;
}

export const FACTORY_PARTS: Record<FactoryPartId, FactoryPartInfo> = {
  brass_standoff: {
    id: 'brass_standoff',
    category: 'CHASSIS HARDWARE',
    nameAr: 'فواصل نحاسية سداسية (M3 Standoffs)',
    nameEn: 'BRASS STANDOFF, M3',
    quantityLabel: '16 قطعة نحاسية',
    description:
      'فواصل نحاسية سداسية مسننة من الطرفين تفصل بين طبقتي الأكريليك وتثبت اللوحات الإلكترونية بعيداً عن الهيكل.',
    specs: [
      { label: 'THREAD', value: 'M3, female–female', note: 'سن داخلي من الجهتين' },
      { label: '25 MM × 8', value: 'bottom → middle deck', note: 'تترك فراغاً 22 مم لمحركات TT' },
      { label: '15 MM × 4', value: 'middle → top deck', note: 'تثبيت الطبقة العلوية للمتحكم' },
      { label: '10 MM × 4', value: 'controller board', note: 'رفع لوحة Arduino UNO و L298N' },
      { label: 'SCREWS', value: 'M3 × 6 mm × 32', note: 'مسمار من كل طرف لربط محكم' },
    ],
    assemblyTip: 'ثبت الفواصل الـ 25 مم على اللوح السفلي أولاً قبل تركيب الطبقة العلوية.',
    stepNumber: '03',
  },
  acrylic_decks: {
    id: 'acrylic_decks',
    category: 'CHASSIS STRUCTURE',
    nameAr: 'ألواح الهيكل الأكريليك الشفافة (Dual Decks)',
    nameEn: 'CLEAR ACRYLIC 4WD CHASSIS',
    quantityLabel: '2 لوح أكريليك + حوامل',
    description:
      'هيكل مزدوج الطبقات مقصوص بالليزر من الأكريليك الشفاف بسماكة 3 مم مع فتحات جاهزة لمرور الأسلاك وتثبيت المحركات.',
    specs: [
      { label: 'MATERIAL', value: 'Cast Acrylic (3 mm)', note: 'أكريليك شفاف مقاوم للكسر' },
      { label: 'DIMENSIONS', value: '255 × 150 mm', note: 'قاعدة 4WD قياسية' },
      { label: 'SLOTS', value: '4 × Motor T-Slots', note: 'تثبيت محركات TT بالأقواس' },
      { label: 'DECKS', value: 'Lower + Upper Plate', note: 'سفلي للدفع، علوي للإلكترونيات' },
    ],
    assemblyTip: 'اجعل الفتحة العريضة للأمام لتمرير أسلاك حساس المسافة HC-SR04 والمحركات.',
    stepNumber: '03',
  },
  tt_motor: {
    id: 'tt_motor',
    category: 'ACTUATORS',
    nameAr: 'محركات الجيربوكس الصفراء (TT Gear Motors)',
    nameEn: '4 × TT DC GEAR MOTOR (1:48)',
    quantityLabel: '4 محركات + 4 حوامل',
    description:
      'أربعة محركات تيار مستمر مزودة بصندوق تروس بلاستيكي بنسبة تخفيض 1:48 لتوليد عزم كافٍ لتحريك الروبوت رباعي الدفع.',
    specs: [
      { label: 'VOLTAGE', value: '3V – 6V DC', note: 'الجهد المثالي للتشغيل 6V' },
      { label: 'GEAR RATIO', value: '1 : 48 Dual Shaft', note: 'عمود دوران مزدوج للعجلات' },
      { label: 'NO-LOAD RPM', value: '200 RPM @ 6V', note: 'سرعة متوازنة للمناورة' },
      { label: 'STALL CURRENT', value: '≈ 1.2 A per motor', note: 'تعمل عبر مشغل L298N' },
    ],
    assemblyTip: 'تأكد من توجيه أطراف اللحام للداخل نحو مركز الهيكل لسهولة توصيلها مع L298N.',
    stepNumber: '02',
  },
  wheel: {
    id: 'wheel',
    category: 'DRIVETRAIN',
    nameAr: 'عجلات الروبوت المطاطية (Robot Wheels)',
    nameEn: '4 × 65MM TRACTION WHEEL',
    quantityLabel: '4 عجلات (إطار مطاطي)',
    description:
      'أربع عجلات بجنط أصفر خفيف الوزن وإطار مطاطي مسنن يمنح تماسكاً عالياً على سطح الطاولة والممرات.',
    specs: [
      { label: 'DIAMETER', value: '65 mm (Ø)', note: 'ارتفاع مناسب لتجاوز الفواصل' },
      { label: 'TIRE WIDTH', value: '26 mm Rubber Tread', note: 'نقشة مانعة للانزلاق' },
      { label: 'HUB FIT', value: 'TT Flat D-Shaft', note: 'تثبيت مباشر كبس + برغي مركزي' },
    ],
    assemblyTip: 'ادفع العجلة برفق على العمود المشطوف لمحرك TT حتى تتطابق الحافة المسطحة.',
    stepNumber: '03',
  },
  m3_screws: {
    id: 'm3_screws',
    category: 'FASTENERS',
    nameAr: 'مجموعة براغي وصواميل (M3 Screws Kit)',
    nameEn: 'M3 × 6MM & M3 × 30MM SCREWS',
    quantityLabel: '32 برغي + صواميل',
    description:
      'طقم البراغي المعدنية لتثبيت المحركات بالحوامل الأكريليكية وربط اللوحات بالفواصل النحاسية.',
    specs: [
      { label: 'MOTOR BOLTS', value: 'M3 × 30 mm × 8', note: 'لتثبيت محركات TT على الحوامل' },
      { label: 'DECK SCREWS', value: 'M3 × 6 mm × 24', note: 'لربط الفواصل ولوحة UNO' },
      { label: 'NUTS', value: 'M3 Hex Nuts × 8', note: 'صواميل تثبيت محكمة ضد الاهتزاز' },
    ],
    assemblyTip: 'لا تفرط في شد البراغي على الأكريليك لتجنب تشققه.',
    stepNumber: '03',
  },
  l298n_driver: {
    id: 'l298n_driver',
    category: 'POWER DRIVER',
    nameAr: 'مشغل المحركات المزدوج (L298N H-Bridge)',
    nameEn: 'L298N DUAL H-BRIDGE DRIVER',
    quantityLabel: '1 وحدة تحكم قدرة',
    description:
      'دائرة قنطرة H مزدوجة تسمح للأردوينو بالتحكم في سرعة واتجاه دوران محركات اليسار واليمين بتيار يصل إلى 2 أمبير لكل قناة.',
    specs: [
      { label: 'CHANNELS', value: '2 × H-Bridge (2A/Ch)', note: 'قناة للمحركين يساراً وقناة يميناً' },
      { label: 'MOTOR POWER', value: '7.4V – 12V Input', note: 'موصولة بحزمة بطاريات 18650' },
      { label: 'LOGIC 5V', value: 'Onboard 78M05', note: 'يغذي أردوينو عبر منظم 5V' },
      { label: 'CONTROL PINS', value: 'IN1, IN2, IN3, IN4 + ENA/ENB', note: 'تحكم الاتجاه و PWM' },
    ],
    assemblyTip: 'أبقِ الـ 5V Jumper مركباً إذا كانت البطارية أقل من 12 فولت لتغذية الأردوينو.',
    stepNumber: '04',
  },
  arduino_uno: {
    id: 'arduino_uno',
    category: 'MICROCONTROLLER',
    nameAr: 'المتحكم الدقيق (Arduino UNO R3)',
    nameEn: 'ARDUINO UNO (ATMEGA328P)',
    quantityLabel: '1 لوحة أردوينو',
    description:
      'العقل المدبر للروبوت؛ يقرأ مسافة العوائق من حساس الموجات فوق الصوتية ويصدر إشارات PWM والاتجاه إلى مشغل المحركات L298N.',
    specs: [
      { label: 'MCU', value: 'ATmega328P @ 16 MHz', note: 'معمارية 8-bit قياسية' },
      { label: 'DIGITAL I/O', value: '14 Pins (6 PWM)', note: 'منافذ D5, D6, D9, D10 للمحركات' },
      { label: 'OPERATING VOLT', value: '5V Logic Level', note: 'مؤمن عبر منفذ USB أو VIN' },
      { label: 'PROGRAMMING', value: 'USB Type-B / C++', note: 'يدعم الرفع الفوري للأكواد' },
    ],
    assemblyTip: 'ثبت اللوحة بحيث يتجه منفذ الـ USB نحو الجانب أو الخلف لسهولة توصيل الحاسوب.',
    stepNumber: '05',
  },
  hcsr04_sensor: {
    id: 'hcsr04_sensor',
    category: 'ULTRASONIC SENSOR',
    nameAr: 'حساس المسافة بالموجات فوق الصوتية (HC-SR04)',
    nameEn: 'HC-SR04 ULTRASONIC MODULE',
    quantityLabel: '1 حساس + حامل أمامي',
    description:
      'يرسل نبضات صوتية بتردد 40 kHz ويقيس زمن ارتداد الصدى لحساب المسافة الدقيقة أمام الروبوت ومنع التصادم.',
    specs: [
      { label: 'RANGE', value: '2 cm – 400 cm', note: 'دقة قياس ±3 mm' },
      { label: 'BEAM ANGLE', value: '15° Cone', note: 'مخروط كشف أمامي مركز' },
      { label: 'PINS', value: 'VCC, TRIG, ECHO, GND', note: 'TRIG→D12 , ECHO→D13' },
      { label: 'AUTO-STOP', value: 'Threshold ≤ 25 cm', note: 'توقف تلقائي عند الاقتراب' },
    ],
    assemblyTip: 'ركّب الحساس في مقدمة الهيكل بشكل أفقي تماماً لالتقاط العوائق بدقة.',
    stepNumber: '06',
  },
  battery_pack: {
    id: 'battery_pack',
    category: 'POWER SUPPLY',
    nameAr: 'حزمة بطاريات ليثيوم مزدوجة (2×18650 7.4V)',
    nameEn: '2S 18650 LI-ION BATTERY PACK',
    quantityLabel: 'حامل مزدوج + خليتان + مفتاح',
    description:
      'مصدر الطاقة الرئيسي للروبوت بجهد 7.4 فولت (مشحونة حتى 8.4 فولت) مزود بمفتاح تشغيل وفصل رئيسي.',
    specs: [
      { label: 'CELLS', value: '2 × 18650 Li-Ion', note: 'توصيل على التوالي 2S' },
      { label: 'VOLTAGE', value: '7.4V Nominal (8.4V Max)', note: 'قدرة عالية لتشغيل 4 محركات' },
      { label: 'CAPACITY', value: '2200 mAh', note: 'ساعات تشغيل متواصلة' },
      { label: 'SAFETY', value: 'Rocker ON/OFF Switch', note: 'فصل فوري عند التعديل' },
    ],
    assemblyTip: 'أغلق مفتاح الطاقة قبل توصيل أسلاك البطاريات بمقبس L298N.',
    stepNumber: '07',
  },
  jumper_wires: {
    id: 'jumper_wires',
    category: 'CONNECTIVITY',
    nameAr: 'طقم أسلاك التوصيل الملونة (Jumper Wires)',
    nameEn: 'MALE-FEMALE & POWER WIRES',
    quantityLabel: '20 سلك توصيل ملون',
    description:
      'أسلاك توصيل مرنة لنقل إشارات التحكم بين Arduino UNO و L298N وحساس المسافة، إضافة لأسلاك الطاقة السميكة.',
    specs: [
      { label: 'SIGNAL WIRES', value: 'Dupont M-F / M-M 20cm', note: 'لإشارات TRIG, ECHO, IN1–IN4' },
      { label: 'POWER LEADS', value: '22 AWG Red / Black', note: 'من البطارية إلى L298N' },
      { label: 'COMMON GND', value: 'Arduino GND ↔ L298N GND', note: 'أرضي مشترك إلزامي للاستقرار' },
    ],
    assemblyTip: 'تأكد دائماً من توصيل خط الأرضي المشترك (GND) بين البطارية والـ L298N والأردوينو.',
    stepNumber: '08',
  },
};

export const FACTORY_STEPS: FactoryStepMeta[] = [
  {
    index: 0,
    numberStr: '01',
    id: 'parts',
    titleAr: 'القطع',
    titleEn: 'Parts',
    subtitleAr: 'استعراض جميع مكونات حقيبة الروبوت على طاولة العمل',
    instructionAr:
      'اضغط على أي قطعة فوق بساط العمل الأخضر لعرض مواصفاتها الهندسية الكاملة قبل بدء التركيب.',
    highlightedParts: [
      'acrylic_decks',
      'tt_motor',
      'wheel',
      'brass_standoff',
      'l298n_driver',
      'arduino_uno',
      'hcsr04_sensor',
      'battery_pack',
      'jumper_wires',
    ],
    defaultSelectedPart: 'brass_standoff',
    cameraPosition: [0, 6.4, 5.2],
    cameraTarget: [0, 0.1, 0.1],
  },
  {
    index: 1,
    numberStr: '02',
    id: 'motors',
    titleAr: 'المحركات',
    titleEn: 'Motors',
    subtitleAr: 'تثبيت 4 محركات TT على الهيكل السفلي',
    instructionAr:
      'تُركب المحركات الأربعة الصفراء بواسطة حوامل الـ T-Slot في زوايا اللوح السفلي الشفاف.',
    highlightedParts: ['tt_motor', 'acrylic_decks'],
    defaultSelectedPart: 'tt_motor',
    cameraPosition: [2.8, 2.2, 3.0],
    cameraTarget: [0, 0.3, 0],
  },
  {
    index: 2,
    numberStr: '03',
    id: 'decks',
    titleAr: 'الطبقات',
    titleEn: 'Decks',
    subtitleAr: 'تركيب الفواصل النحاسية M3 واللوح العلوي والعجلات',
    instructionAr:
      'اربط الفواصل النحاسية M3 (25مم) فوق اللوح السفلي ثم ثبّت الطبقة العلوية وركّب العجلات الأربع.',
    highlightedParts: ['brass_standoff', 'wheel', 'acrylic_decks'],
    defaultSelectedPart: 'brass_standoff',
    cameraPosition: [3.2, 2.35, 3.1],
    cameraTarget: [0, 0.4, 0],
  },
  {
    index: 3,
    numberStr: '04',
    id: 'driver',
    titleAr: 'المشغل',
    titleEn: 'Driver',
    subtitleAr: 'تركيب وحدة قيادة المحركات L298N',
    instructionAr:
      'ثبّت وحدة L298N الحمراء ذات المشتت الحراري على السطح لتوجيه القدرة نحو المحركات الأربعة.',
    highlightedParts: ['l298n_driver'],
    defaultSelectedPart: 'l298n_driver',
    cameraPosition: [2.5, 2.5, 2.6],
    cameraTarget: [0, 0.45, 0.05],
  },
  {
    index: 4,
    numberStr: '05',
    id: 'controller',
    titleAr: 'المتحكم',
    titleEn: 'Controller',
    subtitleAr: 'تثبيت لوحة Arduino UNO R3 فوق الطبقة العلوية',
    instructionAr:
      'اربط لوحة Arduino UNO باستخدام فواصل 10 مم في القسم الأمامي من الطبقة العلوية.',
    highlightedParts: ['arduino_uno'],
    defaultSelectedPart: 'arduino_uno',
    cameraPosition: [2.3, 2.6, 2.4],
    cameraTarget: [0, 0.55, -0.15],
  },
  {
    index: 5,
    numberStr: '06',
    id: 'sensor',
    titleAr: 'الحساس',
    titleEn: 'Sensor',
    subtitleAr: 'تثبيت حساس المسافة الأمامي HC-SR04',
    instructionAr:
      'ركّب حساس الموجات فوق الصوتية في الحامل الأمامي ليواجه مسار حركة الروبوت بشكل مباشر.',
    highlightedParts: ['hcsr04_sensor'],
    defaultSelectedPart: 'hcsr04_sensor',
    cameraPosition: [1.8, 1.9, -2.9],
    cameraTarget: [0, 0.45, -0.75],
  },
  {
    index: 6,
    numberStr: '07',
    id: 'power',
    titleAr: 'الطاقة',
    titleEn: 'Power',
    subtitleAr: 'تركيب حزمة بطاريات 18650 ومفتاح التشغيل',
    instructionAr:
      'ثبّت حامل بطاريات الليثيوم المزدوج (7.4V) في الجزء الخلفي من اللوح العلوي لتحقيق توازن الوزن.',
    highlightedParts: ['battery_pack'],
    defaultSelectedPart: 'battery_pack',
    cameraPosition: [2.4, 2.3, 2.7],
    cameraTarget: [0, 0.55, 0.4],
  },
  {
    index: 7,
    numberStr: '08',
    id: 'wiring',
    titleAr: 'الأسلاك',
    titleEn: 'Wiring',
    subtitleAr: 'توصيل الأسلاك الملونة بين البطارية و L298N و Arduino',
    instructionAr:
      'راجع جدول التوصيل على اليمين وتابع مسار كل سلك ثلاثي الأبعاد لضمان قطبية وإشارات صحيحة.',
    highlightedParts: ['jumper_wires', 'l298n_driver', 'arduino_uno'],
    defaultSelectedPart: 'jumper_wires',
    cameraPosition: [2.5, 2.7, 2.2],
    cameraTarget: [0, 0.55, 0],
  },
  {
    index: 8,
    numberStr: '09',
    id: 'code',
    titleAr: 'الكود',
    titleEn: 'Code',
    subtitleAr: 'كتابة ورفع الكود البرمجي إلى لوحة Arduino UNO',
    instructionAr:
      'افحص الكود البرمجي أو عدّله ثم اضغط "رفع الكود والانتقال للقيادة" لتشغيل الروبوت.',
    highlightedParts: ['arduino_uno'],
    defaultSelectedPart: 'arduino_uno',
    cameraPosition: [2.4, 2.2, 2.8],
    cameraTarget: [0, 0.48, 0],
  },
  {
    index: 9,
    numberStr: '10',
    id: 'drive',
    titleAr: 'القيادة',
    titleEn: 'Drive',
    subtitleAr: 'اختبار القيادة الحية وتجنب العوائق بحساس HC-SR04',
    instructionAr:
      'حرّك الروبوت بالأزرار أو الأسهم أو شغّل الكود التلقائي وراقب التوقف الذكي أمام العوائق!',
    highlightedParts: ['hcsr04_sensor', 'wheel'],
    defaultSelectedPart: 'hcsr04_sensor',
    cameraPosition: [0, 3.2, 4.7],
    cameraTarget: [0, 0.4, -1.2],
  },
];

export const WIRING_CONNECTIONS: WiringPinConnection[] = [
  {
    id: 'w_bat_vcc',
    fromModule: 'Battery 7.4V',
    fromPin: '+ (Red)',
    toModule: 'L298N',
    toPin: '12V IN',
    wireColorName: 'أحمر',
    wireHex: '#ef4444',
    purpose: 'تغذية القدرة الرئيسية للمحركات',
  },
  {
    id: 'w_bat_gnd',
    fromModule: 'Battery 7.4V',
    fromPin: '- (Black)',
    toModule: 'L298N + UNO',
    toPin: 'GND',
    wireColorName: 'أسود',
    wireHex: '#1e293b',
    purpose: 'خط الأرضي المشترك للنظام',
  },
  {
    id: 'w_l298_5v',
    fromModule: 'L298N',
    fromPin: '5V OUT',
    toModule: 'Arduino UNO',
    toPin: '5V',
    wireColorName: 'برتقالي',
    wireHex: '#f97316',
    purpose: 'تغذية منظم الجهد للأردوينو',
  },
  {
    id: 'w_in1_in2',
    fromModule: 'Arduino UNO',
    fromPin: 'D5, D6',
    toModule: 'L298N',
    toPin: 'IN1, IN2',
    wireColorName: 'أزرق / سماوي',
    wireHex: '#0ea5e9',
    purpose: 'التحكم بعجلات الجانب الأيسر',
  },
  {
    id: 'w_in3_in4',
    fromModule: 'Arduino UNO',
    fromPin: 'D9, D10',
    toModule: 'L298N',
    toPin: 'IN3, IN4',
    wireColorName: 'بنفسجي',
    wireHex: '#a855f7',
    purpose: 'التحكم بعجلات الجانب الأيمن',
  },
  {
    id: 'w_trig',
    fromModule: 'Arduino UNO',
    fromPin: 'D12',
    toModule: 'HC-SR04',
    toPin: 'TRIG',
    wireColorName: 'أخضر',
    wireHex: '#22c55e',
    purpose: 'إرسال نبضة الموجات فوق الصوتية',
  },
  {
    id: 'w_echo',
    fromModule: 'Arduino UNO',
    fromPin: 'D13',
    toModule: 'HC-SR04',
    toPin: 'ECHO',
    wireColorName: 'أصفر',
    wireHex: '#eab308',
    purpose: 'استقبال زمن ارتداد الصدى',
  },
];

export const FACTORY_CODE_PRESETS: {
  id: string;
  title: string;
  language: RoverLanguage;
  code: string;
}[] = [
  {
    id: 'factory_cpp_auto',
    title: 'كود المصنع الكامل (Arduino C++ / HC-SR04)',
    language: 'cpp',
    code: `// Smart Engineer Factory — 4WD Autonomous Rover Sketch
const int TRIG_PIN = 12;
const int ECHO_PIN = 13;

void setup() {
  Serial.println("تم تهيئة مشغل L298N وحساس HC-SR04 بنجاح");
}

void loop() {
  int distance = getDistance();
  Serial.println("قراءة حساس المسافة: " + distance + " cm");

  if (distance <= 30) {
    Serial.println("عائق أمام الروبوت! توقف ومناورة");
    stop();
    delay(300);
    moveBackward(450);
    turnRight(680);
  } else {
    moveForward(850);
  }
}`,
  },
  {
    id: 'factory_js_explore',
    title: 'جولة استكشاف ذكية (JavaScript)',
    language: 'javascript',
    code: `// تحكم مباشر بمحركات الـ 4WD وتفادي العوائق تلقائياً
log("تشغيل روبوت مصنع المهندس الذكي...");

for (let i = 0; i < 4; i++) {
  const dist = getDistance();
  log("المسافة الحالية: " + dist + " cm");

  if (dist > 36) {
    moveForward(1100);
  } else {
    log("تجنب العائق والانعطاف يساراً");
    moveBackward(420);
    turnLeft(660);
  }
}

stop();
log("انتهت دورة الاختبار الميداني.");`,
  },
];
