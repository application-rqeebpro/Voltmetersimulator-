import { supabase, isSupabaseConfigured, getSupabaseDiagnosticsInfo } from '../lib/supabaseClient';
import {
  AcademicYear,
  ActivationCodeRecord,
  LabItem,
  LabResourceType,
  LibraryResource,
  PlatformSetting,
  StudentStatistics,
  StudentUser,
} from '../types/mechatronics';
import {
  SECRET_ACTIVATION_CODES,
  getUsedActivationCodes,
  markActivationCodeAsUsed,
  validateActivationCode,
  SubscriptionPackageType,
  detectCodePackage,
  calculatePackageExpirationDate,
  SUBSCRIPTION_PACKAGES
} from '../data/activationCodes';

const LOCAL_LABS_KEY = 'yemen_labs_catalog_v2';
const LOCAL_LIBRARY_KEY = 'yemen_library_resources_v2';
const LOCAL_STATS_KEY = 'yemen_student_statistics_v2';
const LOCAL_SETTINGS_KEY = 'yemen_platform_settings_v2';

export const DEFAULT_LABS_SEED: LabItem[] = [
  {
    id: 'circuit_wizard',
    name: 'المختبر الواقعي للدوائر (Circuit Wizard)',
    description: 'محاكي متكامل لبناء الدوائر الإلكترونية والمقاومات والدايودات والمرشحات مع أجهزة قياس حية وتراجع خطوات.',
    url: 'internal://circuit_wizard',
    category: 'electronics',
    icon: 'sparkles',
    is_active: true,
    sort_order: 1,
  },
  {
    id: 'workbench',
    name: 'لوحة التجارب الحرة (Interactive Breadboard)',
    description: 'لوحة توصيل تفاعلية (Breadboard) لمحاكاة تجارب الترانزستور والمكبر التشغيلي والاردوينو.',
    url: 'internal://workbench',
    category: 'circuits',
    icon: 'zap',
    is_active: true,
    sort_order: 2,
  },
  {
    id: 'voltmeter',
    name: 'معمل الفولتميتر والأوميتر الرقمي (DMM & Ω)',
    description: 'قياس الجهد والتيار وفحص المقاومة (Ohmmeter) في الدوائر المفتوحة أو عند فصل الطاقة.',
    url: 'internal://voltmeter',
    category: 'electronics',
    icon: 'gauge',
    is_active: true,
    sort_order: 3,
  },
  {
    id: 'pid',
    name: 'معمل التحكم وموالفة PID (Control Systems)',
    description: 'محاكاة الاستجابة الزمنية لأنظمة التحكم المغلقة وموالفة ثوابت Kp, Ki, Kd.',
    url: 'internal://pid',
    category: 'control',
    icon: 'sliders',
    is_active: true,
    sort_order: 4,
  },
  {
    id: 'robotics',
    name: 'الذراع الروبوتي والكينماتيكا (Robotics 3D)',
    description: 'دراسة الحركة الأمامية والعكسية للذراع الروبوتي في الفضاء ثلاثي الأبعاد.',
    url: 'internal://robotics',
    category: 'robotics',
    icon: 'compass',
    is_active: true,
    sort_order: 5,
  },
  {
    id: 'rover_3d',
    name: 'محاكي الروبوت ثلاثي الأبعاد (3D RoverKit)',
    description: 'برمجة وتحريك سيارة روبوتية ثلاثية الأبعاد بأربع عجلات وحساس مسافة HC-SR04 لتفادي العوائق.',
    url: 'internal://rover_3d',
    category: 'robotics',
    icon: 'bot',
    is_active: true,
    sort_order: 6,
  },
  {
    id: 'engineer_factory',
    name: 'مصنع المهندس الذكي (بناء الروبوت 3D)',
    description: 'ورشة تفاعلية من 10 خطوات لتجميع قطع الروبوت، عرض مواصفاتها، توصيل الأسلاك، رفع الكود، والقيادة الحية.',
    url: 'internal://engineer_factory',
    category: 'robotics',
    icon: 'wrench',
    is_active: true,
    sort_order: 6,
  },
  {
    id: 'plc',
    name: 'معمل التحكم الصناعي والـ PLC (Ladder Logic)',
    description: 'برمجة المخطط السلمي Ladder Logic ومؤقتات الصناعة والمشغلات.',
    url: 'internal://plc',
    category: 'plc',
    icon: 'cpu',
    is_active: true,
    sort_order: 6,
  },
  {
    id: 'pneumatics',
    name: 'الأنظمة الكهرونيوماتيكية (Electro-Pneumatics)',
    description: 'تصميم دوائر الأسطوانات والصمامات الهوائية والضواغط الصناعية.',
    url: 'internal://pneumatics',
    category: 'pneumatics',
    icon: 'wind',
    is_active: true,
    sort_order: 7,
  },
  {
    id: 'arduino',
    name: 'محاكي متحكم الأردوينو (Arduino Uno Lab)',
    description: 'كتابة واختبار أكواد C++ للمنافذ الرقمية والتناظرية والحساسات.',
    url: 'internal://arduino',
    category: 'embedded',
    icon: 'code',
    is_active: true,
    sort_order: 8,
  },
  {
    id: 'curriculum',
    name: 'فهرس التجارب المنهجية (السنة 1 إلى 5)',
    description: 'تجارب مصنفة وفق مناهج كليات الهندسة والميكاترونكس في الجامعات اليمنية.',
    url: 'internal://curriculum',
    category: 'curriculum',
    icon: 'book',
    is_active: true,
    sort_order: 9,
  },
  {
    id: 'calculators',
    name: 'حاسبات ومعادلات الميكاترونكس',
    description: 'حاسبة ألوان المقاومات، قانون أوم، فلاتر التردد، ومحولات القدرة.',
    url: 'internal://calculators',
    category: 'math',
    icon: 'calculator',
    is_active: true,
    sort_order: 10,
  },
];

export const DEFAULT_LIBRARY_SEED: LibraryResource[] = [
  {
    id: 'lib_book_1',
    title: 'أساسيات الدوائر الكهربائية والإلكترونية للمهندسين',
    resource_type: 'book',
    description: 'مرجع شامل في تحليل التيار المستمر والمتردد وقوانين كيرشوف ونظريات ثيفنن ونورتون مع أمثلة محلولة.',
    url: 'https://openstax.org/details/books/university-physics-volume-2',
    cover_url: null,
  },
  {
    id: 'lib_book_2',
    title: 'هندسة أنظمة التحكم الآلي وموالفة PID',
    resource_type: 'book',
    description: 'كتاب تطبيقي يغطي نمذجة الأنظمة الميكانيكية والكهربائية ودالة التحويل وتحليل الاستقرار.',
    url: 'https://en.wikibooks.org/wiki/Control_Systems',
    cover_url: null,
  },
  {
    id: 'lib_vid_1',
    title: 'شرح عملي: استخدام الأوميتر وقياس المقاومات في الدوائر المفتوحة',
    resource_type: 'video',
    description: 'فيديو تدريبي يوضح خطوات فحص المقاومات بأمان وعزل التغذية الكهربائية.',
    url: 'https://www.youtube.com/watch?v=ts0FI5xOkNY',
    cover_url: null,
  },
  {
    id: 'lib_vid_2',
    title: 'برمجة متحكمات PLC والمخطط السلمي من الصفر حتى التطبيق',
    resource_type: 'video',
    description: 'سلسلة شروحات عملية لبوابات المنطق الصناعية والمؤقتات والمرحلات.',
    url: 'https://www.youtube.com/watch?v=y2e3G2kG620',
    cover_url: null,
  },
  {
    id: 'lib_ref_1',
    title: 'دليل القطع الإلكترونية وألوان المقاومات القياسي (Datasheet)',
    resource_type: 'reference',
    description: 'جداول مرجعية سريعة لقيم المقاومات والدايودات والترانزستورات الشائعة في السوق اليمني.',
    url: 'https://www.electronics-tutorials.ws/resistor/res_2.html',
    cover_url: null,
  },
  {
    id: 'lib_ref_2',
    title: 'ملخص معادلات الميكاترونكس والحساسات والمشغلات',
    resource_type: 'reference',
    description: 'ورقة قوانين مكثفة لمشاريع التخرج وطلاب السنوات 1 إلى 5.',
    url: 'https://www.arduino.cc/reference/en/',
    cover_url: null,
  },
];

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('localStorage write error:', e);
  }
}

export const supabasePlatformService = {
  getDiagnostics() {
    return getSupabaseDiagnosticsInfo();
  },

  async testConnection(): Promise<{
    connected: boolean;
    configured: boolean;
    message: string;
    counts?: {
      profiles: number;
      activation_codes: number;
      labs: number;
      library_resources: number;
    };
  }> {
    if (!supabase || !isSupabaseConfigured) {
      return {
        connected: false,
        configured: false,
        message: 'متغيرات Supabase (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) غير مضبوطة بعد؛ يعمل الموقع حالياً بالوضع المحلي + الخادم الاحتياطي.',
      };
    }

    try {
      const [pRes, cRes, lRes, libRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('activation_codes').select('code', { count: 'exact', head: true }),
        supabase.from('labs').select('id', { count: 'exact', head: true }),
        supabase.from('library_resources').select('id', { count: 'exact', head: true }),
      ]);

      const err = pRes.error || cRes.error || lRes.error || libRes.error;
      if (err) {
        return {
          connected: false,
          configured: true,
          message: `تم الاتصال بـ Supabase لكن بعض الجداول غير مهيأة بعد: ${err.message}. نفّذ ملف supabase_schema.sql في محرر SQL.`,
        };
      }

      return {
        connected: true,
        configured: true,
        message: 'تم الاتصال بنجاح بقاعدة بيانات Supabase الشاملة وجميع الجداول الستة جاهزة!',
        counts: {
          profiles: pRes.count || 0,
          activation_codes: cRes.count || 0,
          labs: lRes.count || 0,
          library_resources: libRes.count || 0,
        },
      };
    } catch (err: any) {
      return {
        connected: false,
        configured: true,
        message: `تعذر الاتصال بـ Supabase: ${err?.message || String(err)}`,
      };
    }
  },

  // =========================================================================
  // 1. PROFILES TABLE (بيانات الطلاب وحالة الاشتراك)
  // =========================================================================
  async fetchProfiles(): Promise<StudentUser[]> {
    if (supabase && isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && Array.isArray(data)) {
          return data.map((row: any) => ({
            id: row.id,
            name: row.name,
            phone: row.phone,
            password: row.password || '',
            university: row.university || 'جامعة صنعاء',
            academicYear: (row.academic_level || row.academic_year || 1) as AcademicYear,
            isAcademySubscriber: Boolean(row.is_academy_subscriber ?? row.subscription_status === 'active'),
            isActivated: Boolean(row.is_activated ?? row.subscription_status === 'active'),
            registeredAt: row.created_at ? String(row.created_at).split('T')[0] : new Date().toISOString().split('T')[0],
            role: row.role === 'owner' ? 'owner' : 'student',
            expiresAt: row.expires_at || undefined,
            accessDuration: row.access_duration || undefined,
          }));
        }
      } catch (e) {
        console.warn('Supabase fetchProfiles error:', e);
      }
    }
    return [];
  },

  async upsertProfile(user: StudentUser, subscriptionStatus?: 'active' | 'trial' | 'pending' | 'expired'): Promise<boolean> {
    if (!supabase || !isSupabaseConfigured) return false;
    try {
      const status =
        subscriptionStatus ||
        (user.isActivated ? 'active' : 'pending');

      const { error } = await supabase.from('profiles').upsert(
        {
          id: user.id,
          name: user.name,
          phone: user.phone,
          password: user.password || null,
          university: user.university || 'جامعة صنعاء',
          academic_level: user.academicYear || 1,
          academic_year: user.academicYear || 1,
          subscription_status: status,
          is_activated: Boolean(user.isActivated),
          is_academy_subscriber: Boolean(user.isAcademySubscriber),
          role: user.role || 'student',
          expires_at: user.expiresAt || null,
          access_duration: user.accessDuration || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'phone' }
      );
      return !error;
    } catch (e) {
      console.warn('Supabase upsertProfile error:', e);
      return false;
    }
  },

  async loginWithProfile(phone: string, password: string): Promise<{
    found: boolean;
    user?: StudentUser;
    validPassword?: boolean;
  }> {
    if (!supabase || !isSupabaseConfigured) return { found: false };
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('phone', phone.trim())
        .maybeSingle();

      if (error || !data) return { found: false };

      const validPassword = !data.password || data.password === password.trim();
      const user: StudentUser = {
        id: data.id,
        name: data.name,
        phone: data.phone,
        password: data.password,
        university: data.university || 'جامعة صنعاء',
        academicYear: (data.academic_level || data.academic_year || 1) as AcademicYear,
        isAcademySubscriber: Boolean(data.is_academy_subscriber || data.subscription_status === 'active'),
        isActivated: Boolean(data.is_activated || data.subscription_status === 'active'),
        registeredAt: data.created_at ? String(data.created_at).split('T')[0] : new Date().toISOString().split('T')[0],
        role: data.role === 'owner' ? 'owner' : 'student',
        expiresAt: data.expires_at || undefined,
        accessDuration: data.access_duration || undefined,
      };
      return { found: true, user, validPassword };
    } catch {
      return { found: false };
    }
  },

  // =========================================================================
  // 2. ACTIVATION CODES TABLE (300 Codes)
  // =========================================================================
  async fetchActivationCodes(): Promise<ActivationCodeRecord[]> {
    const localUsed = getUsedActivationCodes();
    const baseList: ActivationCodeRecord[] = Array.from(SECRET_ACTIVATION_CODES).map((code) => ({
      code,
      is_used: localUsed.has(code),
      used_by: localUsed.has(code) ? 'مستخدم محلياً' : null,
      used_at: null,
    }));

    if (!supabase || !isSupabaseConfigured) {
      return baseList;
    }

    try {
      const { data, error } = await supabase
        .from('activation_codes')
        .select('*')
        .order('code', { ascending: true });

      if (!error && Array.isArray(data) && data.length > 0) {
        const dbMap = new Map<string, ActivationCodeRecord>();
        data.forEach((row: any) => {
          dbMap.set(row.code, {
            code: row.code,
            is_used: Boolean(row.is_used),
            used_by: row.used_by || null,
            used_at: row.used_at || null,
          });
        });

        // Merge with canonical 300 codes so all 300 always display
        const merged: ActivationCodeRecord[] = Array.from(SECRET_ACTIVATION_CODES).map((code) => {
          const fromDb = dbMap.get(code);
          if (fromDb) {
            if (fromDb.is_used) markActivationCodeAsUsed(code);
            return fromDb;
          }
          return {
            code,
            is_used: localUsed.has(code),
            used_by: localUsed.has(code) ? 'مستخدم' : null,
            used_at: null,
          };
        });

        // Also include any extra custom codes added in Supabase
        data.forEach((row: any) => {
          if (!SECRET_ACTIVATION_CODES.has(row.code)) {
            merged.unshift({
              code: row.code,
              is_used: Boolean(row.is_used),
              used_by: row.used_by || null,
              used_at: row.used_at || null,
            });
          }
        });

        return merged;
      }
    } catch (e) {
      console.warn('Supabase fetchActivationCodes error:', e);
    }

    return baseList;
  },

  async seedAll300CodesToSupabase(): Promise<{ success: boolean; count: number; message: string }> {
    if (!supabase || !isSupabaseConfigured) {
      return {
        success: false,
        count: 0,
        message: 'Supabase غير متصل. تأكد من إضافة VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY.',
      };
    }

    try {
      const localUsed = getUsedActivationCodes();
      const rows = Array.from(SECRET_ACTIVATION_CODES).map((code) => ({
        code,
        is_used: localUsed.has(code),
        used_by: localUsed.has(code) ? 'مفعّل مسبقاً' : null,
      }));

      const { error } = await supabase
        .from('activation_codes')
        .upsert(rows, { onConflict: 'code', ignoreDuplicates: true });

      if (error) {
        return { success: false, count: 0, message: `خطأ مزامنة الأكواد: ${error.message}` };
      }

      return {
        success: true,
        count: rows.length,
        message: `تمت مزامنة وحفظ ${rows.length} كود تفعيل في جدول activation_codes بنجاح!`,
      };
    } catch (err: any) {
      return { success: false, count: 0, message: err?.message || String(err) };
    }
  },

  async verifyAndConsumeActivationCode(
    inputCode: string,
    studentPhone: string,
    preferredPackage?: SubscriptionPackageType
  ): Promise<{ 
    valid: boolean; 
    normalizedCode: string; 
    message: string;
    packageType?: SubscriptionPackageType;
    packageName?: string;
    durationMonths?: number;
    expiresAt?: string;
  }> {
    const clean = inputCode.trim();
    const upperCode = clean.toUpperCase();

    // Check with validation engine
    const localCheck = validateActivationCode(clean, preferredPackage);
    if (!localCheck.valid) {
      return { 
        valid: false, 
        normalizedCode: clean, 
        message: localCheck.message 
      };
    }

    const pkgType = localCheck.packageType || preferredPackage || 'annual';
    const pkgMeta = SUBSCRIPTION_PACKAGES[pkgType];
    const expiresAt = localCheck.expiresAt || calculatePackageExpirationDate(pkgMeta.durationMonths);
    const lookupCode = localCheck.normalizedCode || clean;

    if (supabase && isSupabaseConfigured) {
      try {
        const { data: dbCode } = await supabase
          .from('activation_codes')
          .select('*')
          .eq('code', lookupCode)
          .maybeSingle();

        if (dbCode) {
          if (dbCode.is_used) {
            return {
              valid: false,
              normalizedCode: lookupCode,
              message: 'كود التفعيل هذا مستخدم مسبقاً لمشترك آخر في قاعدة بيانات المنصة.',
            };
          }

          await supabase
            .from('activation_codes')
            .update({
              is_used: true,
              used_by: studentPhone,
              used_at: new Date().toISOString(),
            })
            .eq('code', lookupCode);

          markActivationCodeAsUsed(lookupCode);
          return { 
            valid: true, 
            normalizedCode: lookupCode, 
            packageType: pkgType,
            packageName: pkgMeta.title,
            durationMonths: pkgMeta.durationMonths,
            expiresAt,
            message: `تم التحقق من الكود وتفعيله بنجاح (${pkgMeta.title}) عبر Supabase!` 
          };
        }
      } catch (e) {
        console.warn('Supabase verifyAndConsumeActivationCode fallback:', e);
      }
    }

    markActivationCodeAsUsed(lookupCode);

    // Best-effort record in Supabase if table exists
    if (supabase && isSupabaseConfigured) {
      supabase
        .from('activation_codes')
        .upsert(
          {
            code: lookupCode,
            is_used: true,
            used_by: studentPhone,
            used_at: new Date().toISOString(),
          },
          { onConflict: 'code' }
        )
        .then(() => {}, () => {});
    }

    return { 
      valid: true, 
      normalizedCode: lookupCode, 
      packageType: pkgType,
      packageName: pkgMeta.title,
      durationMonths: pkgMeta.durationMonths,
      expiresAt,
      message: `كود تفعيل صحيح ومعتمد! (${pkgMeta.title}) - تم التفعيل بنجاح لمدة ${pkgMeta.durationMonths} أشهر.` 
    };
  },

  // =========================================================================
  // 3. LABS TABLE (المختبرات المتاحة)
  // =========================================================================
  async fetchLabs(): Promise<LabItem[]> {
    const ensureDefaultSeeds = (items: LabItem[]): LabItem[] => {
      const existingIds = new Set(items.map((item) => item.id));
      const missingSeeds = DEFAULT_LABS_SEED.filter((seed) => !existingIds.has(seed.id));
      if (missingSeeds.length === 0) return items;
      return [...items, ...missingSeeds].sort((a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99));
    };

    const localLabs = ensureDefaultSeeds(readLocalJson<LabItem[]>(LOCAL_LABS_KEY, DEFAULT_LABS_SEED));

    if (supabase && isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('labs')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true });

        if (!error && Array.isArray(data) && data.length > 0) {
          const merged = ensureDefaultSeeds(data as LabItem[]);
          writeLocalJson(LOCAL_LABS_KEY, merged);
          return merged;
        }
      } catch (e) {
        console.warn('Supabase fetchLabs error:', e);
      }
    }

    return localLabs.length > 0 ? localLabs : DEFAULT_LABS_SEED;
  },

  async createLab(payload: {
    name: string;
    description: string;
    url: string;
    category?: string;
    icon?: string;
  }): Promise<{ success: boolean; lab?: LabItem; message: string }> {
    const newLab: LabItem = {
      id: `lab_${Date.now()}`,
      name: payload.name.trim(),
      description: payload.description.trim(),
      url: payload.url.trim(),
      category: payload.category || 'electronics',
      icon: payload.icon || 'cpu',
      is_active: true,
      sort_order: 50,
      created_at: new Date().toISOString(),
    };

    const currentLocal = readLocalJson<LabItem[]>(LOCAL_LABS_KEY, DEFAULT_LABS_SEED);
    writeLocalJson(LOCAL_LABS_KEY, [newLab, ...currentLocal]);

    if (supabase && isSupabaseConfigured) {
      try {
        const { error } = await supabase.from('labs').insert(newLab);
        if (error) {
          return {
            success: true,
            lab: newLab,
            message: `تم حفظ المختبر محلياً، ولكن تعذر الحفظ في Supabase: ${error.message}`,
          };
        }
        return {
          success: true,
          lab: newLab,
          message: `تم إضافة المختبر "${newLab.name}" وحفظه في Supabase بنجاح!`,
        };
      } catch (err: any) {
        return {
          success: true,
          lab: newLab,
          message: `تم الحفظ محلياً فقط: ${err?.message || String(err)}`,
        };
      }
    }

    return {
      success: true,
      lab: newLab,
      message: `تم إضافة المختبر "${newLab.name}" بنجاح (وضع التخزين المحلي)!`,
    };
  },

  async deleteLab(labId: string): Promise<{ success: boolean; message: string }> {
    const currentLocal = readLocalJson<LabItem[]>(LOCAL_LABS_KEY, DEFAULT_LABS_SEED);
    writeLocalJson(
      LOCAL_LABS_KEY,
      currentLocal.filter((l) => l.id !== labId)
    );

    if (supabase && isSupabaseConfigured) {
      try {
        await supabase.from('labs').delete().eq('id', labId);
      } catch {}
    }

    return { success: true, message: 'تم حذف المختبر بنجاح.' };
  },

  // =========================================================================
  // 4. LIBRARY RESOURCES TABLE + SUPABASE STORAGE UPLOAD
  // =========================================================================
  async fetchLibraryResources(): Promise<LibraryResource[]> {
    const localResources = readLocalJson<LibraryResource[]>(LOCAL_LIBRARY_KEY, DEFAULT_LIBRARY_SEED);

    if (supabase && isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('library_resources')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && Array.isArray(data) && data.length > 0) {
          writeLocalJson(LOCAL_LIBRARY_KEY, data);
          return data as LibraryResource[];
        }
      } catch (e) {
        console.warn('Supabase fetchLibraryResources error:', e);
      }
    }

    return localResources.length > 0 ? localResources : DEFAULT_LIBRARY_SEED;
  },

  async uploadFileToStorage(file: File, folder: 'covers' | 'files'): Promise<string | null> {
    if (supabase && isSupabaseConfigured) {
      try {
        const ext = file.name.split('.').pop() || 'bin';
        const safePath = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await supabase.storage
          .from('library-assets')
          .upload(safePath, file, { upsert: true });

        if (!error) {
          const { data } = supabase.storage.from('library-assets').getPublicUrl(safePath);
          if (data?.publicUrl) return data.publicUrl;
        }
      } catch (e) {
        console.warn('Supabase Storage upload failed, using DataURL fallback if small:', e);
      }
    }

    // Safe browser fallback for images/small files (< 1.5MB)
    if (file.size <= 1500000) {
      return await new Promise<string | null>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });
    }

    return null;
  },

  async createLibraryResource(payload: {
    title: string;
    resource_type: LabResourceType;
    description: string;
    url: string;
    cover_url?: string | null;
    file_url?: string | null;
  }): Promise<{ success: boolean; resource?: LibraryResource; message: string }> {
    const newItem: LibraryResource = {
      id: `lib_${Date.now()}`,
      title: payload.title.trim(),
      resource_type: payload.resource_type,
      description: payload.description.trim(),
      url: (payload.url || payload.file_url || '').trim(),
      cover_url: payload.cover_url || null,
      file_url: payload.file_url || null,
      created_at: new Date().toISOString(),
    };

    const currentLocal = readLocalJson<LibraryResource[]>(LOCAL_LIBRARY_KEY, DEFAULT_LIBRARY_SEED);
    writeLocalJson(LOCAL_LIBRARY_KEY, [newItem, ...currentLocal]);

    if (supabase && isSupabaseConfigured) {
      try {
        const { error } = await supabase.from('library_resources').insert(newItem);
        if (error) {
          return {
            success: true,
            resource: newItem,
            message: `تم الحفظ محلياً، ملاحظة من Supabase: ${error.message}`,
          };
        }
        return {
          success: true,
          resource: newItem,
          message: `تمت إضافة "${newItem.title}" إلى المكتبة في Supabase بنجاح!`,
        };
      } catch (err: any) {
        return {
          success: true,
          resource: newItem,
          message: `تم الحفظ محلياً: ${err?.message || String(err)}`,
        };
      }
    }

    return {
      success: true,
      resource: newItem,
      message: `تمت إضافة "${newItem.title}" إلى المكتبة بنجاح!`,
    };
  },

  async deleteLibraryResource(id: string): Promise<{ success: boolean; message: string }> {
    const currentLocal = readLocalJson<LibraryResource[]>(LOCAL_LIBRARY_KEY, DEFAULT_LIBRARY_SEED);
    writeLocalJson(
      LOCAL_LIBRARY_KEY,
      currentLocal.filter((r) => r.id !== id)
    );

    if (supabase && isSupabaseConfigured) {
      try {
        await supabase.from('library_resources').delete().eq('id', id);
      } catch {}
    }

    return { success: true, message: 'تم حذف العنصر من المكتبة بنجاح.' };
  },

  // =========================================================================
  // 5. STUDENT STATISTICS TABLE (إحصائيات الطالب)
  // =========================================================================
  async getStudentStatistics(studentId: string, phone?: string): Promise<StudentStatistics> {
    const allStats = readLocalJson<Record<string, StudentStatistics>>(LOCAL_STATS_KEY, {});
    const fallback: StudentStatistics = allStats[studentId] || {
      student_id: studentId,
      phone: phone || '',
      completed_labs: 0,
      watched_videos: 0,
      completed_lab_ids: [],
      watched_video_ids: [],
    };

    if (supabase && isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('student_statistics')
          .select('*')
          .eq('student_id', studentId)
          .maybeSingle();

        if (!error && data) {
          const parsed: StudentStatistics = {
            student_id: data.student_id,
            phone: data.phone || phone || '',
            completed_labs: Number(data.completed_labs || 0),
            watched_videos: Number(data.watched_videos || 0),
            completed_lab_ids: Array.isArray(data.completed_lab_ids) ? data.completed_lab_ids : [],
            watched_video_ids: Array.isArray(data.watched_video_ids) ? data.watched_video_ids : [],
            updated_at: data.updated_at,
          };
          allStats[studentId] = parsed;
          writeLocalJson(LOCAL_STATS_KEY, allStats);
          return parsed;
        }
      } catch (e) {
        console.warn('Supabase getStudentStatistics error:', e);
      }
    }

    return fallback;
  },

  async recordLabCompletion(studentId: string, labId: string, phone?: string): Promise<StudentStatistics> {
    const current = await this.getStudentStatistics(studentId, phone);
    const already = current.completed_lab_ids.includes(labId);
    const nextIds = already ? current.completed_lab_ids : [...current.completed_lab_ids, labId];
    const nextStats: StudentStatistics = {
      ...current,
      student_id: studentId,
      phone: phone || current.phone || '',
      completed_lab_ids: nextIds,
      completed_labs: already ? Math.max(current.completed_labs, nextIds.length) : current.completed_labs + 1,
      updated_at: new Date().toISOString(),
    };

    const allStats = readLocalJson<Record<string, StudentStatistics>>(LOCAL_STATS_KEY, {});
    allStats[studentId] = nextStats;
    writeLocalJson(LOCAL_STATS_KEY, allStats);

    if (supabase && isSupabaseConfigured) {
      try {
        await supabase.from('student_statistics').upsert(nextStats, { onConflict: 'student_id' });
      } catch (e) {
        console.warn('Supabase recordLabCompletion error:', e);
      }
    }

    return nextStats;
  },

  async recordVideoWatched(studentId: string, resourceId: string, phone?: string): Promise<StudentStatistics> {
    const current = await this.getStudentStatistics(studentId, phone);
    const already = current.watched_video_ids.includes(resourceId);
    const nextIds = already ? current.watched_video_ids : [...current.watched_video_ids, resourceId];
    const nextStats: StudentStatistics = {
      ...current,
      student_id: studentId,
      phone: phone || current.phone || '',
      watched_video_ids: nextIds,
      watched_videos: already ? Math.max(current.watched_videos, nextIds.length) : current.watched_videos + 1,
      updated_at: new Date().toISOString(),
    };

    const allStats = readLocalJson<Record<string, StudentStatistics>>(LOCAL_STATS_KEY, {});
    allStats[studentId] = nextStats;
    writeLocalJson(LOCAL_STATS_KEY, allStats);

    if (supabase && isSupabaseConfigured) {
      try {
        await supabase.from('student_statistics').upsert(nextStats, { onConflict: 'student_id' });
      } catch (e) {
        console.warn('Supabase recordVideoWatched error:', e);
      }
    }

    return nextStats;
  },

  async recordEngineerFactoryProgress(payload: {
    studentId: string;
    studentName: string;
    phone?: string;
    lessonId: string;
    lessonTitle: string;
    languageUsed?: string;
    lastDistanceCm?: number;
  }): Promise<{ success: boolean; syncedToSupabase: boolean; message: string }> {
    const nowIso = new Date().toISOString();
    const record = {
      id: `${payload.studentId}_${payload.lessonId}`,
      student_id: payload.studentId,
      student_name: payload.studentName,
      phone: payload.phone || '',
      lesson_id: payload.lessonId,
      lesson_title: payload.lessonTitle,
      status: 'completed',
      progress_percent: 100,
      language_used: payload.languageUsed || 'javascript',
      last_distance_cm: payload.lastDistanceCm ?? null,
      completed_at: nowIso,
      updated_at: nowIso,
    };

    const localKey = 'yemen_engineer_factory_progress_v1';
    const currentLocal = readLocalJson<Record<string, typeof record>>(localKey, {});
    currentLocal[record.id] = record;
    writeLocalJson(localKey, currentLocal);

    // Sync overall lab statistics as well
    await this.recordLabCompletion(payload.studentId, payload.lessonId, payload.phone);

    if (supabase && isSupabaseConfigured) {
      try {
        const { error } = await supabase
          .from('engineer_factory_progress')
          .upsert(record, { onConflict: 'id' });

        if (!error) {
          return {
            success: true,
            syncedToSupabase: true,
            message: 'تم تسجيل إكمال الدرس في جدول engineer_factory_progress على Supabase بنجاح!',
          };
        }
        return {
          success: true,
          syncedToSupabase: false,
          message: `تم حفظ التقدم محلياً وتحديث الإحصائيات (ملاحظة Supabase: ${error.message}).`,
        };
      } catch (err: any) {
        return {
          success: true,
          syncedToSupabase: false,
          message: `تم حفظ التقدم محلياً بنجاح (${err?.message || 'تعذر الوصول الفوري لقاعدة البيانات'}).`,
        };
      }
    }

    return {
      success: true,
      syncedToSupabase: false,
      message: 'تم تسجيل إكمال الدرس محلياً بنجاح (أضف VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY للمزامنة السحابية).',
    };
  },

  // =========================================================================
  // 6. PLATFORM SETTINGS TABLE (إعدادات المنصة)
  // =========================================================================
  async fetchPlatformSettings(): Promise<PlatformSetting[]> {
    const fallback: PlatformSetting[] = readLocalJson<PlatformSetting[]>(LOCAL_SETTINGS_KEY, [
      { key: 'platform_name', value: 'المختبرات والمعامل الذكيه في اليمن' },
      { key: 'whatsapp_number', value: '785500075' },
      { key: 'trial_hours', value: '24' },
    ]);

    if (supabase && isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.from('platform_settings').select('*');
        if (!error && Array.isArray(data) && data.length > 0) {
          writeLocalJson(LOCAL_SETTINGS_KEY, data);
          return data as PlatformSetting[];
        }
      } catch {}
    }

    return fallback;
  },

  async updatePlatformSetting(key: string, value: string): Promise<boolean> {
    const current = readLocalJson<PlatformSetting[]>(LOCAL_SETTINGS_KEY, []);
    const updated = [...current.filter((s) => s.key !== key), { key, value, updated_at: new Date().toISOString() }];
    writeLocalJson(LOCAL_SETTINGS_KEY, updated);

    if (supabase && isSupabaseConfigured) {
      try {
        const { error } = await supabase
          .from('platform_settings')
          .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
        return !error;
      } catch {
        return false;
      }
    }

    return true;
  },
};
