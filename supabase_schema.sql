-- ============================================================================
-- المختبرات والمعامل الذكيه في اليمن — Supabase Complete Schema & RLS Setup
-- Compatible with all 6 tables requested for Student Dashboard & Owner Admin
-- ============================================================================

-- 1. PROFILES TABLE (بيانات الطلاب وحالة الاشتراك)
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  password TEXT,
  university TEXT NOT NULL DEFAULT 'جامعة صنعاء',
  academic_level INT NOT NULL DEFAULT 1 CHECK (academic_level BETWEEN 1 AND 5),
  academic_year INT NOT NULL DEFAULT 1,
  subscription_status TEXT NOT NULL DEFAULT 'pending' CHECK (subscription_status IN ('active', 'trial', 'pending', 'expired')),
  is_activated BOOLEAN NOT NULL DEFAULT FALSE,
  is_academy_subscriber BOOLEAN NOT NULL DEFAULT FALSE,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'owner')),
  expires_at TEXT,
  access_duration TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_phone ON public.profiles(phone);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(subscription_status);

-- 2. ACTIVATION CODES TABLE (أكواد التفعيل الـ 300)
CREATE TABLE IF NOT EXISTS public.activation_codes (
  code TEXT PRIMARY KEY,
  is_used BOOLEAN NOT NULL DEFAULT FALSE,
  used_by TEXT,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. LABS TABLE (المختبرات المتاحة)
CREATE TABLE IF NOT EXISTS public.labs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'electronics',
  icon TEXT NOT NULL DEFAULT 'cpu',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. LIBRARY RESOURCES TABLE (المكتبة: كتب، فيديوهات، مراجع)
CREATE TABLE IF NOT EXISTS public.library_resources (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('book', 'video', 'reference')),
  description TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  cover_url TEXT,
  file_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_library_type ON public.library_resources(resource_type);

-- 5. STUDENT STATISTICS TABLE (إحصائيات الطالب)
CREATE TABLE IF NOT EXISTS public.student_statistics (
  student_id TEXT PRIMARY KEY,
  phone TEXT,
  completed_labs INT NOT NULL DEFAULT 0,
  watched_videos INT NOT NULL DEFAULT 0,
  completed_lab_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  watched_video_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. PLATFORM SETTINGS TABLE (إعدادات المنصة)
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.platform_settings (key, value) VALUES
  ('platform_name', 'المختبرات والمعامل الذكيه في اليمن'),
  ('whatsapp_number', '785500075'),
  ('trial_hours', '24'),
  ('owner_password', 'Admin@2024')
ON CONFLICT (key) DO NOTHING;

-- Seed default Labs so Student Dashboard is populated immediately
INSERT INTO public.labs (id, name, description, url, category, icon, is_active, sort_order) VALUES
  ('circuit_wizard', 'المختبر الواقعي للدوائر (Circuit Wizard)', 'محاكي متكامل لبناء الدوائر الإلكترونية والمقاومات والدايودات والمرشحات مع أجهزة قياس حية وتراجع خطوات.', 'internal://circuit_wizard', 'electronics', 'sparkles', TRUE, 1),
  ('workbench', 'لوحة التجارب الحرة (Interactive Breadboard)', 'لوحة توصيل تفاعلية (Breadboard) لمحاكاة تجارب الترانزستور والمكبر التشغيلي والاردوينو.', 'internal://workbench', 'circuits', 'zap', TRUE, 2),
  ('voltmeter', 'معمل الفولتميتر والأوميتر الرقمي (DMM & Ω)', 'قياس الجهد والتيار وفحص المقاومة (Ohmmeter) في الدوائر المفتوحة أو عند فصل الطاقة.', 'internal://voltmeter', 'electronics', 'gauge', TRUE, 3),
  ('pid', 'معمل التحكم وموالفة PID (Control Systems)', 'محاكاة الاستجابة الزمنية لأنظمة التحكم المغلقة وموالفة ثوابت Kp, Ki, Kd.', 'internal://pid', 'control', 'sliders', TRUE, 4),
  ('robotics', 'الذراع الروبوتي والكينماتيكا (Robotics 3D)', 'دراسة الحركة الأمامية والعكسية للذراع الروبوتي في الفضاء ثلاثي الأبعاد.', 'internal://robotics', 'robotics', 'compass', TRUE, 5),
  ('rover_3d', 'محاكي الروبوت ثلاثي الأبعاد (3D RoverKit)', 'برمجة وتحريك سيارة روبوتية ثلاثية الأبعاد بأربع عجلات وحساس مسافة HC-SR04 لتفادي العوائق.', 'internal://rover_3d', 'robotics', 'bot', TRUE, 6),
  ('engineer_factory', 'مصنع المهندس الذكي (بناء الروبوت 3D)', 'ورشة تفاعلية من 10 خطوات لتجميع قطع الروبوت، عرض مواصفاتها، توصيل الأسلاك، رفع الكود، والقيادة الحية.', 'internal://engineer_factory', 'robotics', 'wrench', TRUE, 6),
  ('plc', 'معمل التحكم الصناعي والـ PLC (Ladder Logic)', 'برمجة المخطط السلمي Ladder Logic ومؤقتات الصناعة والمشغلات.', 'internal://plc', 'plc', 'cpu', TRUE, 6),
  ('pneumatics', 'الأنظمة الكهرونيوماتيكية (Electro-Pneumatics)', 'تصميم دوائر الأسطوانات والصمامات الهوائية والضواغط الصناعية.', 'internal://pneumatics', 'pneumatics', 'wind', TRUE, 7),
  ('arduino', 'محاكي متحكم الأردوينو (Arduino Uno Lab)', 'كتابة واختبار أكواد C++ للمنافذ الرقمية والتناظرية والحساسات.', 'internal://arduino', 'embedded', 'code', TRUE, 8),
  ('curriculum', 'فهرس التجارب المنهجية (السنة 1 إلى 5)', 'تجارب مصنفة وفق مناهج كليات الهندسة والميكاترونكس في الجامعات اليمنية.', 'internal://curriculum', 'curriculum', 'book', TRUE, 9),
  ('calculators', 'حاسبات ومعادلات الميكاترونكس', 'حاسبة ألوان المقاومات، قانون أوم، فلاتر التردد، ومحولات القدرة.', 'internal://calculators', 'math', 'calculator', TRUE, 10)
ON CONFLICT (id) DO NOTHING;

-- Seed default Library Resources (Books, Videos, References)
INSERT INTO public.library_resources (id, title, resource_type, description, url, cover_url) VALUES
  ('lib_book_1', 'أساسيات الدوائر الكهربائية والإلكترونية للمهندسين', 'book', 'مرجع شامل في تحليل التيار المستمر والمتردد وقوانين كيرشوف ونظريات ثيفنن ونورتون مع أمثلة محلولة.', 'https://openstax.org/details/books/university-physics-volume-2', NULL),
  ('lib_book_2', 'هندسة أنظمة التحكم الآلي وموالفة PID', 'book', 'كتاب تطبيقي يغطي نمذجة الأنظمة الميكانيكية والكهربائية ودالة التحويل وتحليل الاستقرار.', 'https://en.wikibooks.org/wiki/Control_Systems', NULL),
  ('lib_vid_1', 'شرح عملي: استخدام الأوميتر وقياس المقاومات في الدوائر المفتوحة', 'video', 'فيديو تدريبي يوضح خطوات فحص المقاومات بأمان وعزل التغذية الكهربائية.', 'https://www.youtube.com/watch?v=ts0FI5xOkNY', NULL),
  ('lib_vid_2', 'برمجة متحكمات PLC والمخطط السلمي من الصفر حتى التطبيق', 'video', 'سلسلة شروحات عملية لبوابات المنطق الصناعية والمؤقتات والمرحلات.', 'https://www.youtube.com/watch?v=y2e3G2kG620', NULL),
  ('lib_ref_1', 'دليل القطع الإلكترونية وألوان المقاومات القياسي (Datasheet)', 'reference', 'جداول مرجعية سريعة لقيم المقاومات والدايودات والترانزستورات الشائعة في السوق اليمني.', 'https://www.electronics-tutorials.ws/resistor/res_2.html', NULL),
  ('lib_ref_2', 'ملخص معادلات الميكاترونكس والحساسات والمشغلات', 'reference', 'ورقة قوانين مكثفة لمشاريع التخرج وطلاب السنوات 1 إلى 5.', 'https://www.arduino.cc/reference/en/', NULL)
ON CONFLICT (id) DO NOTHING;

-- 7. ENGINEER FACTORY PROGRESS TABLE (تقدم الطالب في محاكي الروبوت والمشاريع)
CREATE TABLE IF NOT EXISTS public.engineer_factory_progress (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  lesson_id TEXT NOT NULL,
  lesson_title TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'completed',
  progress_percent INT NOT NULL DEFAULT 100,
  language_used TEXT DEFAULT 'javascript',
  last_distance_cm INT,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_efp_student ON public.engineer_factory_progress(student_id);

-- ============================================================================
-- Row Level Security (RLS) Policies & Storage Bucket Setup
-- Enable clean read/write access via VITE_SUPABASE_ANON_KEY for client sync
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activation_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.labs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.library_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.engineer_factory_progress ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['profiles', 'activation_codes', 'labs', 'library_resources', 'student_statistics', 'platform_settings', 'engineer_factory_progress']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Allow anon all %I" ON public.%I;', t, t);
    EXECUTE format('CREATE POLICY "Allow anon all %I" ON public.%I FOR ALL USING (true) WITH CHECK (true);', t, t);
  END LOOP;
END $$;

-- Storage bucket for uploaded books, PDFs, videos & covers
INSERT INTO storage.buckets (id, name, public)
VALUES ('library-assets', 'library-assets', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read library-assets" ON storage.objects;
CREATE POLICY "Public read library-assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'library-assets');

DROP POLICY IF EXISTS "Public upload library-assets" ON storage.objects;
CREATE POLICY "Public upload library-assets"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'library-assets');
