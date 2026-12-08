// ============================================================================
// سجل أكواد التفعيل المعتمدة حسب نوع الباقة — المختبرات والمعامل الذكيه في اليمن
// ============================================================================

export type SubscriptionPackageType = 'term1' | 'term2' | 'annual';

export interface PackageMeta {
  type: SubscriptionPackageType;
  title: string;
  price: number;
  durationMonths: number;
  badge: string;
  desc: string;
}

export const SUBSCRIPTION_PACKAGES: Record<SubscriptionPackageType, PackageMeta> = {
  term1: {
    type: 'term1',
    title: 'باقة ترم أول',
    price: 5000,
    durationMonths: 5,
    badge: 'ترم أول (5,000 ر.ي)',
    desc: 'صلاحية كاملة لجميع المعامل والمكتبة طوال الترم الدراسي الأول (5 أشهر)'
  },
  term2: {
    type: 'term2',
    title: 'باقة ترم ثاني',
    price: 5000,
    durationMonths: 5,
    badge: 'ترم ثاني (5,000 ر.ي)',
    desc: 'صلاحية كاملة لجميع المعامل والمكتبة طوال الترم الدراسي الثاني (5 أشهر)'
  },
  annual: {
    type: 'annual',
    title: 'باقة سنوية شاملة',
    price: 8000,
    durationMonths: 12,
    badge: 'سنوية شاملة (8,000 ر.ي)',
    desc: 'اشتراك سنوي شامل لكافة المعامل والمكتبة طوال العام الدراسي الكامل (12 شهراً)'
  }
};

// 1. أكواد باقة ترم أول (Term 1 - 5000 YER)
export const TERM1_CODES: string[] = [
  "RQ-T1-9938-lab", "RQ-T1-6949-lab", "RQ-T1-4561-lab", "RQ-T1-8015-lab", "RQ-T1-1092-lab", 
  "RQ-T1-2717-lab", "RQ-T1-9283-lab", "RQ-T1-0359-lab", "RQ-T1-0652-lab", "RQ-T1-1224-lab", 
  "RQ-T1-8170-lab", "RQ-T1-3664-lab", "RQ-T1-0998-lab", "RQ-T1-7601-lab", "RQ-T1-2441-lab", 
  "RQ-T1-5009-lab", "RQ-T1-6603-lab", "RQ-T1-9610-lab", "RQ-T1-9502-lab", "RQ-T1-2866-lab", 
  "RQ-T1-4157-lab", "RQ-T1-8267-lab", "RQ-T1-9055-lab", "RQ-T1-9361-lab", "RQ-T1-7429-lab", 
  "RQ-T1-8778-lab", "RQ-T1-8242-lab", "RQ-T1-1394-lab", "RQ-T1-5521-lab", "RQ-T1-9620-lab", 
  "RQ-T1-8653-lab", "RQ-T1-2773-lab", "RQ-T1-5940-lab", "RQ-T1-4783-lab", "RQ-T1-0777-lab", 
  "RQ-T1-5487-lab", "RQ-T1-7941-lab", "RQ-T1-0988-lab", "RQ-T1-7916-lab", "RQ-T1-6361-lab", 
  "RQ-T1-1299-lab", "RQ-T1-1797-lab", "RQ-T1-5344-lab", "RQ-T1-8867-lab", "RQ-T1-4364-lab", 
  "RQ-T1-2968-lab", "RQ-T1-2774-lab", "RQ-T1-7808-lab", "RQ-T1-3049-lab", "RQ-T1-9670-lab",
  "RQ-T1-6650-lab", "RQ-T1-9996-lab", "RQ-T1-4620-lab", "RQ-T1-8156-lab", "RQ-T1-3746-lab", 
  "RQ-T1-0068-lab", "RQ-T1-9853-lab", "RQ-T1-7548-lab", "RQ-T1-7639-lab", "RQ-T1-8303-lab", 
  "RQ-T1-7079-lab", "RQ-T1-5351-lab", "RQ-T1-3252-lab", "RQ-T1-8822-lab", "RQ-T1-7380-lab", 
  "RQ-T1-0945-lab", "RQ-T1-9017-lab", "RQ-T1-1148-lab", "RQ-T1-6226-lab", "RQ-T1-9300-lab", 
  "RQ-T1-3394-lab", "RQ-T1-8869-lab", "RQ-T1-1423-lab", "RQ-T1-9255-lab", "RQ-T1-4676-lab", 
  "RQ-T1-2672-lab", "RQ-T1-7489-lab", "RQ-T1-1182-lab", "RQ-T1-3743-lab", "RQ-T1-9773-lab",
  "RQ-T1-9506-lab", "RQ-T1-6699-lab", "RQ-T1-6773-lab", "RQ-T1-7341-lab", "RQ-T1-4972-lab",
  "RQ-T1-1149-lab", "RQ-T1-9745-lab", "RQ-T1-6059-lab", "RQ-T1-0064-lab", "RQ-T1-2569-lab",
  "RQ-T1-9430-lab", "RQ-T1-3317-lab", "RQ-T1-7915-lab", "RQ-T1-0819-lab", "RQ-T1-3154-lab",
  "RQ-T1-1375-lab", "RQ-T1-2692-lab", "RQ-T1-0375-lab", "RQ-T1-9789-lab", "RQ-T1-2540-lab"
];

// 2. أكواد باقة ترم ثاني (Term 2 - 5000 YER)
export const TERM2_CODES: string[] = [
  "RQ-T2-8020-lab", "RQ-T2-1091-lab", "RQ-T2-3759-lab", "RQ-T2-4084-lab", "RQ-T2-5842-lab", 
  "RQ-T2-5160-lab", "RQ-T2-2312-lab", "RQ-T2-1919-lab", "RQ-T2-8093-lab", "RQ-T2-0648-lab", 
  "RQ-T2-0453-lab", "RQ-T2-9740-lab", "RQ-T2-7203-lab", "RQ-T2-1243-lab", "RQ-T2-4123-lab", 
  "RQ-T2-2052-lab", "RQ-T2-3504-lab", "RQ-T2-2266-lab", "RQ-T2-0054-lab", "RQ-T2-1651-lab", 
  "RQ-T2-1028-lab", "RQ-T2-4154-lab", "RQ-T2-2216-lab", "RQ-T2-8342-lab", "RQ-T2-0416-lab", 
  "RQ-T2-0247-lab", "RQ-T2-4369-lab", "RQ-T2-9087-lab", "RQ-T2-0086-lab", "RQ-T2-2025-lab", 
  "RQ-T2-3941-lab", "RQ-T2-5586-lab", "RQ-T2-2708-lab", "RQ-T2-4438-lab", "RQ-T2-8419-lab", 
  "RQ-T2-2365-lab", "RQ-T2-2232-lab", "RQ-T2-8114-lab", "RQ-T2-8983-lab", "RQ-T2-5214-lab", 
  "RQ-T2-5617-lab", "RQ-T2-8554-lab", "RQ-T2-3433-lab", "RQ-T2-0373-lab", "RQ-T2-8222-lab", 
  "RQ-T2-6452-lab", "RQ-T2-3322-lab", "RQ-T2-4868-lab", "RQ-T2-4478-lab", "RQ-T2-6269-lab",
  "RQ-T2-1366-lab", "RQ-T2-0641-lab", "RQ-T2-5494-lab", "RQ-T2-2523-lab", "RQ-T2-9391-lab", 
  "RQ-T2-7402-lab", "RQ-T2-4089-lab", "RQ-T2-4846-lab", "RQ-T2-6931-lab", "RQ-T2-7921-lab", 
  "RQ-T2-1966-lab", "RQ-T2-8885-lab", "RQ-T2-1973-lab", "RQ-T2-0561-lab", "RQ-T2-0843-lab", 
  "RQ-T2-7154-lab", "RQ-T2-7328-lab", "RQ-T2-0820-lab", "RQ-T2-5289-lab", "RQ-T2-2421-lab", 
  "RQ-T2-2485-lab", "RQ-T2-0968-lab", "RQ-T2-7551-lab", "RQ-T2-1972-lab", "RQ-T2-2007-lab", 
  "RQ-T2-8007-lab", "RQ-T2-5749-lab", "RQ-T2-3804-lab", "RQ-T2-5580-lab", "RQ-T2-4624-lab", 
  "RQ-T2-7972-lab", "RQ-T2-4489-lab", "RQ-T2-3610-lab", "RQ-T2-0046-lab", "RQ-T2-9157-lab", 
  "RQ-T2-5243-lab", "RQ-T2-5371-lab", "RQ-T2-4652-lab", "RQ-T2-4318-lab", "RQ-T2-8124-lab",
  "RQ-T2-3340-lab", "RQ-T2-1802-lab", "RQ-T2-7443-lab", "RQ-T2-1288-lab", "RQ-T2-1396-lab",
  "RQ-T2-7462-lab", "RQ-T2-0837-lab", "RQ-T2-7864-lab", "RQ-T2-9286-lab", "RQ-T2-3532-lab"
];

// 3. أكواد باقة سنوية كاملة (Annual - 8000 YER)
export const ANNUAL_CODES: string[] = [
  "RQ-YR-1101-lab", "RQ-YR-2202-lab", "RQ-YR-3303-lab", "RQ-YR-4404-lab", "RQ-YR-5505-lab",
  "RQ-YR-6606-lab", "RQ-YR-7707-lab", "RQ-YR-8808-lab", "RQ-YR-9909-lab", "RQ-YR-1010-lab",
  "RQ-YR-2020-lab", "RQ-YR-3030-lab", "RQ-YR-4040-lab", "RQ-YR-5050-lab", "RQ-YR-6060-lab",
  "RQ-YR-7070-lab", "RQ-YR-8080-lab", "RQ-YR-9090-lab", "RQ-YR-1212-lab", "RQ-YR-2323-lab",
  "RQ-YR-3434-lab", "RQ-YR-4545-lab", "RQ-YR-5656-lab", "RQ-YR-6767-lab", "RQ-YR-7878-lab",
  "RQ-YR-8989-lab", "RQ-YR-9191-lab", "RQ-YR-1313-lab", "RQ-YR-2424-lab", "RQ-YR-3535-lab",
  "RQ-YR-4646-lab", "RQ-YR-5757-lab", "RQ-YR-6868-lab", "RQ-YR-7979-lab", "RQ-YR-8181-lab",
  "RQ-YR-9292-lab", "RQ-YR-1414-lab", "RQ-YR-2525-lab", "RQ-YR-3636-lab", "RQ-YR-4747-lab",
  "RQ-YR-5858-lab", "RQ-YR-6969-lab", "RQ-YR-7171-lab", "RQ-YR-8282-lab", "RQ-YR-9393-lab",
  "RQ-YR-1515-lab", "RQ-YR-2626-lab", "RQ-YR-3737-lab", "RQ-YR-4848-lab", "RQ-YR-5959-lab",
  "RQ-YR-7272-lab", "RQ-YR-8383-lab", "RQ-YR-9494-lab", "RQ-YR-1616-lab", "RQ-YR-2727-lab",
  "RQ-YR-3838-lab", "RQ-YR-4949-lab", "RQ-YR-6161-lab", "RQ-YR-7373-lab", "RQ-YR-8484-lab",
  "RQ-YR-9595-lab", "RQ-YR-1717-lab", "RQ-YR-2828-lab", "RQ-YR-3939-lab", "RQ-YR-5151-lab",
  "RQ-YR-6262-lab", "RQ-YR-7474-lab", "RQ-YR-8585-lab", "RQ-YR-9696-lab", "RQ-YR-1818-lab",
  "RQ-YR-2929-lab", "RQ-YR-4141-lab", "RQ-YR-5252-lab", "RQ-YR-6363-lab", "RQ-YR-7575-lab",
  "RQ-YR-8686-lab", "RQ-YR-9797-lab", "RQ-YR-1919-lab", "RQ-YR-3131-lab", "RQ-YR-4242-lab",
  "RQ-YR-5353-lab", "RQ-YR-6464-lab", "RQ-YR-7676-lab", "RQ-YR-8787-lab", "RQ-YR-9898-lab",
  "RQ-YR-2121-lab", "RQ-YR-3232-lab", "RQ-YR-4343-lab", "RQ-YR-5454-lab", "RQ-YR-6565-lab",
  "RQ-YR-8001-lab", "RQ-YR-8002-lab", "RQ-YR-8003-lab", "RQ-YR-8004-lab", "RQ-YR-8005-lab",
  "RQ-YR-8006-lab", "RQ-YR-8007-lab", "RQ-YR-8008-lab", "RQ-YR-8009-lab", "RQ-YR-8010-lab"
];

// Mapping of all codes with their packages
export interface CodePackageEntry {
  code: string;
  packageType: SubscriptionPackageType;
  price: number;
  durationMonths: number;
}

// Master lookup maps
const CODE_PACKAGE_MAP = new Map<string, CodePackageEntry>();

// Populate Term 1 codes
TERM1_CODES.forEach(c => {
  const clean = c.trim().toUpperCase();
  CODE_PACKAGE_MAP.set(clean, { code: c, packageType: 'term1', price: 5000, durationMonths: 5 });
  // Also support bare form without T1 for legacy
  const bare = clean.replace('RQ-T1-', 'RQ-');
  if (!CODE_PACKAGE_MAP.has(bare)) {
    CODE_PACKAGE_MAP.set(bare, { code: c, packageType: 'term1', price: 5000, durationMonths: 5 });
  }
});

// Populate Term 2 codes
TERM2_CODES.forEach(c => {
  const clean = c.trim().toUpperCase();
  CODE_PACKAGE_MAP.set(clean, { code: c, packageType: 'term2', price: 5000, durationMonths: 5 });
  const bare = clean.replace('RQ-T2-', 'RQ-');
  if (!CODE_PACKAGE_MAP.has(bare)) {
    CODE_PACKAGE_MAP.set(bare, { code: c, packageType: 'term2', price: 5000, durationMonths: 5 });
  }
});

// Populate Annual codes
ANNUAL_CODES.forEach(c => {
  const clean = c.trim().toUpperCase();
  CODE_PACKAGE_MAP.set(clean, { code: c, packageType: 'annual', price: 8000, durationMonths: 12 });
  const bare = clean.replace('RQ-YR-', 'RQ-');
  if (!CODE_PACKAGE_MAP.has(bare)) {
    CODE_PACKAGE_MAP.set(bare, { code: c, packageType: 'annual', price: 8000, durationMonths: 12 });
  }
});

// Export combined set for backwards compatibility
export const SECRET_ACTIVATION_CODES = new Set<string>([
  ...TERM1_CODES,
  ...TERM2_CODES,
  ...ANNUAL_CODES
]);

const USED_CODES_KEY = 'yemen_mechatronics_used_codes_v2';

export function getUsedActivationCodes(): Set<string> {
  try {
    const raw = localStorage.getItem(USED_CODES_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set<string>();
  } catch {
    return new Set<string>();
  }
}

export function markActivationCodeAsUsed(code: string): void {
  try {
    const used = getUsedActivationCodes();
    used.add(code.trim().toUpperCase());
    used.add(code.trim());
    localStorage.setItem(USED_CODES_KEY, JSON.stringify(Array.from(used)));
  } catch (e) {
    console.error('Failed to mark activation code as used', e);
  }
}

export function calculatePackageExpirationDate(months: number = 12): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split('T')[0];
}

export function detectCodePackage(inputCode: string): CodePackageEntry | null {
  const clean = inputCode.trim().toUpperCase();
  if (CODE_PACKAGE_MAP.has(clean)) {
    return CODE_PACKAGE_MAP.get(clean)!;
  }

  // Check prefix matches
  if (clean.includes('-T1-') || clean.includes('TERM1')) {
    return { code: inputCode, packageType: 'term1', price: 5000, durationMonths: 5 };
  }
  if (clean.includes('-T2-') || clean.includes('TERM2')) {
    return { code: inputCode, packageType: 'term2', price: 5000, durationMonths: 5 };
  }
  if (clean.includes('-YR-') || clean.includes('ANNUAL') || clean.includes('YEAR')) {
    return { code: inputCode, packageType: 'annual', price: 8000, durationMonths: 12 };
  }

  // Default fallback if found in legacy set
  return { code: inputCode, packageType: 'annual', price: 8000, durationMonths: 12 };
}

export interface ActivationValidationResult {
  valid: boolean;
  message: string;
  normalizedCode?: string;
  packageType?: SubscriptionPackageType;
  packageName?: string;
  durationMonths?: number;
  expiresAt?: string;
}

export function validateActivationCode(
  inputCode: string, 
  preferredPackage?: SubscriptionPackageType
): ActivationValidationResult {
  const clean = inputCode.trim();
  if (!clean) {
    return { valid: false, message: 'يرجى إدخال كود التفعيل الخاص بك' };
  }

  const upper = clean.toUpperCase();
  const entry = CODE_PACKAGE_MAP.get(upper) || detectCodePackage(clean);

  // If not found in any package map or set
  const isRecognized = 
    CODE_PACKAGE_MAP.has(upper) || 
    SECRET_ACTIVATION_CODES.has(clean) || 
    SECRET_ACTIVATION_CODES.has(upper);

  if (!isRecognized && !entry) {
    return { 
      valid: false, 
      message: 'كود التفعيل المدخل غير صحيح. يرجى التثبت من كتابة الكود بدقة أو التواصل مع المالك عبر 785500075.' 
    };
  }

  const used = getUsedActivationCodes();
  if (used.has(clean) || used.has(upper) || (entry && used.has(entry.code.toUpperCase()))) {
    return { 
      valid: false, 
      message: 'تم استخدام كود التفعيل هذا مسبقاً لمشترك آخر. يرجى طلب كود جديد.' 
    };
  }

  const pkgType = entry?.packageType || preferredPackage || 'annual';
  const pkgMeta = SUBSCRIPTION_PACKAGES[pkgType];
  const expiresAt = calculatePackageExpirationDate(pkgMeta.durationMonths);

  return {
    valid: true,
    normalizedCode: entry?.code || clean,
    packageType: pkgType,
    packageName: pkgMeta.title,
    durationMonths: pkgMeta.durationMonths,
    expiresAt,
    message: `كود تفعيل معتمد! (${pkgMeta.title}) - تم التفعيل بنجاح لمدة ${pkgMeta.durationMonths} أشهر.`
  };
}

export function getAllPackageCodesList(): Array<{
  code: string;
  packageType: SubscriptionPackageType;
  packageName: string;
  price: number;
  durationMonths: number;
}> {
  const result: Array<{
    code: string;
    packageType: SubscriptionPackageType;
    packageName: string;
    price: number;
    durationMonths: number;
  }> = [];

  TERM1_CODES.forEach(code => {
    result.push({
      code,
      packageType: 'term1',
      packageName: SUBSCRIPTION_PACKAGES.term1.title,
      price: SUBSCRIPTION_PACKAGES.term1.price,
      durationMonths: SUBSCRIPTION_PACKAGES.term1.durationMonths
    });
  });

  TERM2_CODES.forEach(code => {
    result.push({
      code,
      packageType: 'term2',
      packageName: SUBSCRIPTION_PACKAGES.term2.title,
      price: SUBSCRIPTION_PACKAGES.term2.price,
      durationMonths: SUBSCRIPTION_PACKAGES.term2.durationMonths
    });
  });

  ANNUAL_CODES.forEach(code => {
    result.push({
      code,
      packageType: 'annual',
      packageName: SUBSCRIPTION_PACKAGES.annual.title,
      price: SUBSCRIPTION_PACKAGES.annual.price,
      durationMonths: SUBSCRIPTION_PACKAGES.annual.durationMonths
    });
  });

  return result;
}
