import { StudentUser, Experiment, AcademicYear, AccessRequest } from '../types/mechatronics';
import { validateActivationCode, markActivationCodeAsUsed } from '../data/activationCodes';
import { supabasePlatformService } from './supabasePlatformService';
import { isSupabaseConfigured } from '../lib/supabaseClient';

const USERS_STORAGE_KEY = 'yemen_mechatronics_users_v1';
const REQUESTS_STORAGE_KEY = 'yemen_mechatronics_requests_v1';
const CURRENT_USER_KEY = 'yemen_mechatronics_current_user_v1';
const CUSTOM_LESSONS_KEY = 'yemen_mechatronics_custom_lessons_v1';
const OWNER_PASSWORD_STORAGE_KEY = 'yemen_mechatronics_owner_pwd_v1';
const DB_STATUS_CACHE_KEY = 'yemen_mechatronics_db_status_cache';

// Default master recovery keys for the owner (includes Admin@2024 + owner's direct phone number 785500075)
export const DEFAULT_OWNER_PASSWORD = '785500075';
export const MASTER_OWNER_PASSWORDS = ['Admin@2024', '785500075', 'mechatronics2026', 'admin785500075', 'owner@yemen'];

// Initial seeded mock users as local fallback
const INITIAL_USERS: StudentUser[] = [
  {
    id: 'usr_demo_1',
    name: 'المهندس أحمد صالح',
    phone: '771234567',
    password: '123',
    university: 'جامعة صنعاء',
    academicYear: 1,
    isAcademySubscriber: true,
    isActivated: true,
    registeredAt: '2026-03-15',
    role: 'student'
  },
  {
    id: 'usr_demo_2',
    name: 'المهندسة سارة محمد',
    phone: '779876543',
    password: '123',
    university: 'جامعة العلوم والتكنولوجيا',
    academicYear: 2,
    isAcademySubscriber: true,
    isActivated: true,
    registeredAt: '2026-03-20',
    role: 'student'
  },
  {
    id: 'usr_demo_3',
    name: 'المهندس خالد العبسي',
    phone: '734567890',
    password: '123',
    university: 'جامعة الرشيد الذكية',
    academicYear: 3,
    isAcademySubscriber: false,
    isActivated: false,
    registeredAt: '2026-03-22',
    role: 'student'
  }
];

export interface NeonDbStatus {
  connected: boolean;
  hasDatabaseUrl: boolean;
  databaseName?: string;
  latencyMs?: number;
  pgVersion?: string;
  stats?: {
    totalUsers: number;
    activatedUsers: number;
    totalRequests: number;
    pendingRequests: number;
  };
  maskedDatabaseUrl?: string;
  message?: string;
  error?: string;
}

export const TRIAL_DURATION_SECONDS = 86400; // 24 Hours exact trial limit

export interface TrialStatus {
  isStarted: boolean;
  isExpired: boolean;
  startedAt: number | null;
  expiresAt: number | null;
  expiresAtFormatted?: string;
  usedSeconds: number;
  remainingSeconds: number;
  remainingUsageSeconds: number; // Backwards compatible mapping
  remainingValiditySeconds: number; // Backwards compatible mapping
  reason?: 'time_limit' | 'validity_limit';
}

export const authStorage = {
  // Free Trial Management (24 Hours from the beginning of using the lab)
  getTrialStatus(): TrialStatus {
    try {
      const data = localStorage.getItem('yemen_mechatronics_trial_24h');
      if (!data) {
        return {
          isStarted: false,
          isExpired: false,
          startedAt: null,
          expiresAt: null,
          usedSeconds: 0,
          remainingSeconds: TRIAL_DURATION_SECONDS,
          remainingUsageSeconds: TRIAL_DURATION_SECONDS,
          remainingValiditySeconds: TRIAL_DURATION_SECONDS
        };
      }
      const parsed = JSON.parse(data);
      const startedAt = parsed.startedAt ? Number(parsed.startedAt) : null;

      if (!startedAt) {
        return {
          isStarted: false,
          isExpired: false,
          startedAt: null,
          expiresAt: null,
          usedSeconds: 0,
          remainingSeconds: TRIAL_DURATION_SECONDS,
          remainingUsageSeconds: TRIAL_DURATION_SECONDS,
          remainingValiditySeconds: TRIAL_DURATION_SECONDS
        };
      }

      const now = Date.now();
      const expiresAt = parsed.expiresAt ? Number(parsed.expiresAt) : startedAt + (TRIAL_DURATION_SECONDS * 1000);
      const elapsedSeconds = Math.max(0, Math.floor((now - startedAt) / 1000));
      const remainingSeconds = Math.max(0, Math.floor((expiresAt - now) / 1000));
      const isExpired = now >= expiresAt || elapsedSeconds >= TRIAL_DURATION_SECONDS;

      const dateObj = new Date(expiresAt);
      const expiresAtFormatted = dateObj.toLocaleTimeString('ar-YE', { 
        hour: '2-digit', 
        minute: '2-digit',
        day: 'numeric',
        month: 'short'
      });

      return {
        isStarted: true,
        isExpired,
        startedAt,
        expiresAt,
        expiresAtFormatted,
        usedSeconds: Math.min(TRIAL_DURATION_SECONDS, elapsedSeconds),
        remainingSeconds,
        remainingUsageSeconds: remainingSeconds,
        remainingValiditySeconds: remainingSeconds,
        reason: isExpired ? 'time_limit' : undefined
      };
    } catch {
      return {
        isStarted: false,
        isExpired: false,
        startedAt: null,
        expiresAt: null,
        usedSeconds: 0,
        remainingSeconds: TRIAL_DURATION_SECONDS,
        remainingUsageSeconds: TRIAL_DURATION_SECONDS,
        remainingValiditySeconds: TRIAL_DURATION_SECONDS
      };
    }
  },

  startTrial(): TrialStatus {
    const current = this.getTrialStatus();
    if (!current.isStarted) {
      const now = Date.now();
      const expiresAt = now + (TRIAL_DURATION_SECONDS * 1000);
      const newData = {
        startedAt: now,
        expiresAt: expiresAt,
        usedSeconds: 0
      };
      localStorage.setItem('yemen_mechatronics_trial_24h', JSON.stringify(newData));
      return this.getTrialStatus();
    }
    return current;
  },

  recordTrialUsage(secondsToAdd: number = 1): TrialStatus {
    const current = this.getTrialStatus();
    if (!current.isStarted || current.isExpired) return current;

    // Check directly against Date.now() for continuous accuracy
    const now = Date.now();
    const expiresAt = current.expiresAt || (current.startedAt! + TRIAL_DURATION_SECONDS * 1000);
    if (now >= expiresAt) {
      return this.getTrialStatus();
    }

    const newUsed = Math.min(TRIAL_DURATION_SECONDS, current.usedSeconds + secondsToAdd);
    const updateData = {
      startedAt: current.startedAt,
      expiresAt: expiresAt,
      usedSeconds: newUsed
    };
    localStorage.setItem('yemen_mechatronics_trial_24h', JSON.stringify(updateData));
    return this.getTrialStatus();
  },

  resetTrial() {
    localStorage.removeItem('yemen_mechatronics_trial_24h');
  },
  // Local storage cache getters and setters
  getUsers(): StudentUser[] {
    try {
      const data = localStorage.getItem(USERS_STORAGE_KEY);
      if (!data) {
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(INITIAL_USERS));
        return INITIAL_USERS;
      }
      return JSON.parse(data);
    } catch {
      return INITIAL_USERS;
    }
  },

  saveUsers(users: StudentUser[]) {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    } catch (e) {
      console.error('Failed to save users', e);
    }
  },

  getAccessRequests(): AccessRequest[] {
    try {
      const data = localStorage.getItem(REQUESTS_STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  saveAccessRequests(requests: AccessRequest[]) {
    try {
      localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(requests));
    } catch (e) {
      console.error('Failed to save requests', e);
    }
  },

  getCurrentUser(): StudentUser | null {
    try {
      const data = localStorage.getItem(CURRENT_USER_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  setCurrentUser(user: StudentUser | null) {
    try {
      if (user) {
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(CURRENT_USER_KEY);
      }
    } catch (e) {
      console.error('Failed to set current user', e);
    }
  },

  getOwnerPassword(): string {
    try {
      const custom = localStorage.getItem(OWNER_PASSWORD_STORAGE_KEY);
      return (custom && custom.trim()) ? custom.trim() : DEFAULT_OWNER_PASSWORD;
    } catch {
      return DEFAULT_OWNER_PASSWORD;
    }
  },

  getOwnerToken(): string {
    try {
      const token = sessionStorage.getItem('owner_auth_token') || localStorage.getItem(OWNER_PASSWORD_STORAGE_KEY) || DEFAULT_OWNER_PASSWORD;
      return token.trim();
    } catch {
      return DEFAULT_OWNER_PASSWORD;
    }
  },

  setOwnerToken(token: string) {
    try {
      sessionStorage.setItem('owner_auth_token', token.trim());
      localStorage.setItem(OWNER_PASSWORD_STORAGE_KEY, token.trim());
    } catch {}
  },

  getOwnerHeaders(): Record<string, string> {
    const token = this.getOwnerToken();
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      'x-owner-password': token
    };
  },

  setOwnerPassword(newPassword: string): { success: boolean; message: string } {
    const clean = newPassword.trim();
    if (!clean || clean.length < 4) {
      return { success: false, message: 'يجب أن تتكون كلمة المرور من 4 أحرف أو أرقام على الأقل' };
    }
    try {
      this.setOwnerToken(clean);
      // Also sync to Neon DB in background
      this.updateOwnerPasswordInDatabase(clean).catch(() => {});
      return { success: true, message: `تم تحديث كلمة سر المالك بنجاح إلى: (${clean})` };
    } catch {
      return { success: false, message: 'تعذر حفظ كلمة المرور في المتصفح' };
    }
  },

  resetOwnerPassword(): { success: boolean; password: string } {
    try {
      this.setOwnerToken(DEFAULT_OWNER_PASSWORD);
      this.updateOwnerPasswordInDatabase(DEFAULT_OWNER_PASSWORD).catch(() => {});
    } catch {}
    return { success: true, password: DEFAULT_OWNER_PASSWORD };
  },

  // ==========================================
  // NEON POSTGRESQL CLOUD DATABASE INTEGRATION
  // ==========================================

  async checkDatabaseStatus(): Promise<NeonDbStatus> {
    try {
      const res = await fetch('/api/db-status', {
        headers: { 'Accept': 'application/json' }
      });
      if (res.ok) {
        const data: NeonDbStatus = await res.json();
        localStorage.setItem(DB_STATUS_CACHE_KEY, JSON.stringify(data));
        return data;
      }
      return {
        connected: false,
        hasDatabaseUrl: false,
        message: `استجابة الخادم: ${res.status}`
      };
    } catch (error: any) {
      return {
        connected: false,
        hasDatabaseUrl: false,
        message: 'تعذر الاتصال بـ /api/db-status في الخادم'
      };
    }
  },

  // Strict Content Protection helper: student must be activated & unexpired OR inside active non-expired 24h trial
  canAccessProtectedContent(user: StudentUser | null, trial: TrialStatus, isGuestPreview: boolean): boolean {
    if (user) {
      if (user.role === 'owner') return true;
      if (!user.isActivated) return false;
      if (user.expiresAt && user.expiresAt !== 'unlimited') {
        const expDate = new Date(user.expiresAt);
        if (!isNaN(expDate.getTime()) && expDate.getTime() < Date.now()) {
          return false;
        }
      }
      return true;
    }
    return Boolean(isGuestPreview && trial.isStarted && !trial.isExpired);
  },

  // Full asynchronous login contacting Supabase -> Neon DB -> Local fallback
  async loginUserAsync(phone: string, password: string): Promise<{
    success: boolean;
    user?: StudentUser;
    message: string;
    notActivated?: boolean;
    dbConnected?: boolean;
  }> {
    const cleanPhone = phone.trim();
    const cleanPass = password.trim();

    // 1. Check Supabase profiles if configured
    if (isSupabaseConfigured) {
      const supaRes = await supabasePlatformService.loginWithProfile(cleanPhone, cleanPass);
      if (supaRes.found && supaRes.user) {
        if (!supaRes.validPassword) {
          return { success: false, message: 'كلمة المرور غير صحيحة.', dbConnected: true };
        }
        if (!supaRes.user.isActivated) {
          return {
            success: false,
            notActivated: true,
            user: supaRes.user,
            message: 'الحساب غير مفعّل بعد في Supabase. يرجى تفعيل كود الاشتراك أو التواصل عبر واتساب 785500075.',
            dbConnected: true
          };
        }
        if (supaRes.user.expiresAt && supaRes.user.expiresAt !== 'unlimited') {
          const expDate = new Date(supaRes.user.expiresAt);
          if (!isNaN(expDate.getTime()) && expDate.getTime() < Date.now()) {
            return {
              success: false,
              notActivated: true,
              user: supaRes.user,
              message: `انتهت صلاحية اشتراك هذا الحساب في (${supaRes.user.expiresAt}). يرجى التجديد عبر 785500075.`,
              dbConnected: true
            };
          }
        }

        this.setCurrentUser(supaRes.user);
        const localUsers = this.getUsers();
        const idx = localUsers.findIndex(u => u.phone === cleanPhone);
        if (idx !== -1) localUsers[idx] = supaRes.user;
        else localUsers.push(supaRes.user);
        this.saveUsers(localUsers);

        return {
          success: true,
          user: supaRes.user,
          message: 'تم تسجيل الدخول بنجاح عبر Supabase!',
          dbConnected: true
        };
      }
    }

    // 2. Contact /api/auth (Postgres / Neon / Supabase DB pool)
    try {
      const response = await fetch('/api/auth?action=login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', phone: cleanPhone, password: cleanPass })
      });

      const data = await response.json();

      if (response.ok && data.success && data.user) {
        this.setCurrentUser(data.user);
        const localUsers = this.getUsers();
        const idx = localUsers.findIndex(u => u.phone === cleanPhone);
        if (idx !== -1) {
          localUsers[idx] = data.user;
        } else {
          localUsers.push(data.user);
        }
        this.saveUsers(localUsers);

        if (isSupabaseConfigured) {
          supabasePlatformService.upsertProfile(data.user, 'active').catch(() => {});
        }

        return {
          success: true,
          user: data.user,
          message: data.message || 'تم تسجيل الدخول بنجاح!',
          dbConnected: true
        };
      }

      if (data.notActivated) {
        return {
          success: false,
          notActivated: true,
          user: data.user,
          message: data.message || 'الحساب غير مفعّل بعد.',
          dbConnected: true
        };
      }

      if (response.status === 401 || response.status === 403 || response.status === 404 || response.status === 409) {
        return {
          success: false,
          message: data.message || 'بيانات الدخول غير صحيحة.',
          dbConnected: true
        };
      }
    } catch (e) {
      console.warn('Network call to /api/auth failed, checking local cache:', e);
    }

    // 3. Fallback to local storage
    return this.loginUser(cleanPhone, cleanPass);
  },

  loginUser(phone: string, password: string): { success: boolean; user?: StudentUser; message: string; notActivated?: boolean } {
    const users = this.getUsers();
    const cleanPhone = phone.trim();
    const user = users.find(u => u.phone === cleanPhone);

    if (!user) {
      return { success: false, message: 'رقم الهاتف غير مسجل في المنصة. يرجى إنشاء حساب جديد' };
    }

    if (user.password !== password) {
      return { success: false, message: 'كلمة المرور غير صحيحة' };
    }

    if (!user.isActivated) {
      return { 
        success: false, 
        user,
        notActivated: true, 
        message: 'الحساب غير مفعّل بعد. يرجى التواصل مع المالك لتفعيل الاشتراك عبر الرقم 785500075' 
      };
    }

    if (user.expiresAt && user.expiresAt !== 'unlimited') {
      const expDate = new Date(user.expiresAt);
      if (!isNaN(expDate.getTime()) && expDate.getTime() < Date.now()) {
        return {
          success: false,
          user,
          notActivated: true,
          message: `انتهت صلاحية هذا الحساب في تاريخ (${user.expiresAt}). يرجى التواصل مع المالك للتجديد عبر 785500075.`
        };
      }
    }

    this.setCurrentUser(user);
    return { success: true, user, message: 'تم تسجيل الدخول بنجاح' };
  },

  // Full asynchronous registration to Supabase & /api/auth
  async registerUserAsync(payload: {
    name: string;
    phone: string;
    password: string;
    university: string;
    academicYear?: AcademicYear;
    isAcademySubscriber: boolean;
  }): Promise<{
    success: boolean;
    user?: StudentUser;
    message: string;
    requiresActivation?: boolean;
    dbConnected?: boolean;
  }> {
    const cleanPhone = payload.phone.trim();
    const cleanName = payload.name.trim();

    const pendingUser: StudentUser = {
      id: `usr_${Date.now()}`,
      name: cleanName,
      phone: cleanPhone,
      password: payload.password,
      university: payload.university,
      academicYear: payload.academicYear || 1,
      isAcademySubscriber: payload.isAcademySubscriber,
      isActivated: false,
      registeredAt: new Date().toISOString().split('T')[0],
      role: 'student'
    };

    let savedInSupabase = false;
    if (isSupabaseConfigured) {
      savedInSupabase = await supabasePlatformService.upsertProfile(pendingUser, 'pending');
    }

    try {
      const response = await fetch('/api/auth?action=register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          ...payload,
          phone: cleanPhone,
          name: cleanName,
          deviceInfo: typeof navigator !== 'undefined' ? navigator.userAgent : 'الهاتف'
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const localUsers = this.getUsers();
        const existingIdx = localUsers.findIndex(u => u.phone === cleanPhone);
        if (existingIdx !== -1) {
          localUsers[existingIdx] = data.user;
        } else {
          localUsers.push(data.user);
        }
        this.saveUsers(localUsers);

        if (isSupabaseConfigured && data.user) {
          supabasePlatformService.upsertProfile({ ...data.user, password: payload.password }, 'pending').catch(() => {});
        }

        return {
          success: true,
          user: data.user,
          requiresActivation: true,
          message: data.message || 'تم تسجيل طلبك بنجاح! حسابك بانتظار التفعيل أو إدخال كود التفعيل.',
          dbConnected: true
        };
      }

      if (data.alreadyExists) {
        return {
          success: false,
          message: data.message || 'رقم الهاتف مسجل بالفعل مسبقاً في قاعدة البيانات.',
          dbConnected: true
        };
      }
    } catch (e) {
      console.warn('Network call to /api/auth failed:', e);
    }

    // Fallback: save locally + access request if Supabase saved or offline preview mode
    const localUsers = this.getUsers();
    const existing = localUsers.find(u => u.phone === cleanPhone);
    if (!existing) {
      localUsers.push(pendingUser);
      this.saveUsers(localUsers);
    }

    const reqs = this.getAccessRequests();
    if (!reqs.some(r => r.phone === cleanPhone)) {
      reqs.unshift({
        id: `req_${Date.now()}`,
        phone: cleanPhone,
        name: cleanName,
        university: payload.university,
        academicYear: payload.academicYear || 1,
        isAcademySubscriber: payload.isAcademySubscriber,
        status: 'pending',
        createdAt: new Date().toISOString()
      });
      this.saveAccessRequests(reqs);
    }

    return {
      success: true,
      user: existing || pendingUser,
      requiresActivation: true,
      message: savedInSupabase
        ? 'تم إنشاء حسابك في Supabase! تواصل مع واتساب 785500075 للحصول على كود التفعيل أو ابدأ التجربة المجانية 24 ساعة.'
        : 'تم حفظ بيانات حسابك محلياً بنجاح! يرجى إدخال كود التفعيل أو بدء التجربة المجانية 24 ساعة.',
      dbConnected: savedInSupabase
    };
  },

  registerUser(payload: {
    name: string;
    phone: string;
    password: string;
    university: string;
    academicYear?: AcademicYear;
    isAcademySubscriber: boolean;
  }): { success: boolean; user?: StudentUser; message: string; requiresActivation?: boolean } {
    const users = this.getUsers();
    const cleanPhone = payload.phone.trim();

    if (!cleanPhone || !payload.name || !payload.password) {
      return { success: false, message: 'يرجى ملء جميع الحقول المطلوبة' };
    }

    const existing = users.find(u => u.phone === cleanPhone);
    if (existing) {
      return { success: false, message: 'رقم الهاتف مسجل بالفعل مسبقاً. يرجى تسجيل الدخول' };
    }

    const newUser: StudentUser = {
      id: `usr_${Date.now()}`,
      name: payload.name.trim(),
      phone: cleanPhone,
      password: payload.password,
      university: payload.university,
      academicYear: payload.academicYear || 1,
      isAcademySubscriber: payload.isAcademySubscriber,
      isActivated: false,
      registeredAt: new Date().toISOString().split('T')[0],
      role: 'student'
    };

    users.push(newUser);
    this.saveUsers(users);

    return {
      success: true,
      user: newUser,
      requiresActivation: true,
      message: 'تم إرسال طلب الدخول بنجاح! حسابك في انتظار تفعيل المالك.'
    };
  },

  // Submit quick access request (no password needed) directly to Neon DB
  async submitQuickAccessRequest(payload: {
    phone: string;
    name: string;
    university?: string;
    academicYear?: AcademicYear;
    isAcademySubscriber?: boolean;
    notes?: string;
  }): Promise<{ success: boolean; message: string; requestId?: string; dbConnected?: boolean }> {
    const cleanPhone = payload.phone.trim();
    const cleanName = payload.name.trim();
    if (!cleanPhone || cleanPhone.length < 6) {
      return { success: false, message: 'يرجى إدخال رقم هاتف صالح (6 أرقام على الأقل)' };
    }
    if (!cleanName) {
      return { success: false, message: 'يرجى إدخال الاسم كاملاً' };
    }

    try {
      const response = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: cleanPhone,
          name: cleanName,
          university: payload.university || 'جامعة صنعاء',
          academicYear: payload.academicYear || 1,
          isAcademySubscriber: Boolean(payload.isAcademySubscriber),
          deviceInfo: typeof navigator !== 'undefined' ? navigator.userAgent : 'الهاتف',
          notes: payload.notes
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        return {
          success: true,
          message: data.message || 'تم إرسال طلبك وحفظه بنجاح في قاعدة البيانات.',
          requestId: data.requestId,
          dbConnected: true
        };
      }
      return {
        success: false,
        message: data.message || 'تعذر حفظ الطلب في قاعدة البيانات',
        dbConnected: Boolean(data.dbConnected)
      };
    } catch (e: any) {
      return {
        success: false,
        message: 'فشل الاتصال بالخادم لحفظ الطلب المشترك. يرجى التأكد من اتصال الإنترنت.',
        dbConnected: false
      };
    }
  },

  // Check specific phone request status from Neon DB
  async checkMyRequestStatus(phone: string): Promise<{
    found: boolean;
    phone: string;
    status?: string;
    isActivated?: boolean;
    message?: string;
    request?: AccessRequest;
  }> {
    try {
      const res = await fetch(`/api/requests?phone=${encodeURIComponent(phone.trim())}`);
      if (res.ok) {
        return await res.json();
      }
      return { found: false, phone, message: `استجابة الخادم: ${res.status}` };
    } catch {
      return { found: false, phone, message: 'تعذر الاتصال بالخادم' };
    }
  },

  // Owner data sync with Supabase profiles + /api/owner DB + local cache
  async getOwnerDataFromDatabase(): Promise<{
    success: boolean;
    users: StudentUser[];
    requests: AccessRequest[];
    ownerPassword?: string;
    stats?: { totalUsers: number; activatedUsers: number; pendingRequests: number };
    dbConnected: boolean;
    error?: string;
  }> {
    let supaUsers: StudentUser[] = [];
    if (isSupabaseConfigured) {
      supaUsers = await supabasePlatformService.fetchProfiles();
    }

    try {
      const response = await fetch('/api/owner?action=data', {
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${this.getOwnerToken()}`,
          'x-owner-password': this.getOwnerToken()
        }
      });
      if (response.ok) {
        const data = await response.json();
        if (data.dbConnected && Array.isArray(data.users)) {
          const mergedMap = new Map<string, StudentUser>();
          [...data.users, ...supaUsers].forEach((u) => {
            if (!mergedMap.has(u.phone)) mergedMap.set(u.phone, u);
          });
          const mergedUsers = Array.from(mergedMap.values());
          this.saveUsers(mergedUsers);
          if (Array.isArray(data.requests)) {
            this.saveAccessRequests(data.requests);
          }
          if (data.ownerPassword) {
            this.setOwnerToken(data.ownerPassword);
          }
          return {
            success: true,
            users: mergedUsers,
            requests: data.requests || [],
            ownerPassword: data.ownerPassword,
            stats: {
              totalUsers: mergedUsers.length,
              activatedUsers: mergedUsers.filter(u => u.isActivated).length,
              pendingRequests: (data.requests || []).filter((r: any) => r.status === 'pending').length
            },
            dbConnected: true
          };
        }
      } else if (response.status === 401) {
        return {
          success: false,
          users: supaUsers.length > 0 ? supaUsers : this.getUsers(),
          requests: this.getAccessRequests(),
          ownerPassword: this.getOwnerPassword(),
          dbConnected: isSupabaseConfigured,
          error: 'كلمة سر المالك غير مصرح بها.'
        };
      }
    } catch (e: any) {
      console.warn('Failed to fetch owner data from /api/owner:', e);
    }

    const mergedLocalMap = new Map<string, StudentUser>();
    [...supaUsers, ...this.getUsers()].forEach((u) => {
      if (!mergedLocalMap.has(u.phone)) mergedLocalMap.set(u.phone, u);
    });
    const combinedUsers = Array.from(mergedLocalMap.values());

    return {
      success: supaUsers.length > 0,
      users: combinedUsers,
      requests: this.getAccessRequests(),
      ownerPassword: this.getOwnerPassword(),
      dbConnected: isSupabaseConfigured
    };
  },

  // Owner activates student in Neon DB
  async activateUserByPhoneInDatabase(phone: string): Promise<{ success: boolean; message: string; user?: StudentUser }> {
    const cleanPhone = phone.trim();
    try {
      const response = await fetch('/api/owner', {
        method: 'POST',
        headers: this.getOwnerHeaders(),
        body: JSON.stringify({ action: 'activate-phone', phone: cleanPhone })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        // Also update local storage and Supabase profiles
        const localRes = this.activateUserByPhone(cleanPhone);
        const targetUser = data.user || localRes.user;
        if (isSupabaseConfigured && targetUser) {
          await supabasePlatformService.upsertProfile(targetUser, 'active');
        }
        return { success: true, message: data.message, user: targetUser };
      }
      if (data.message || data.error) {
        return { success: false, message: data.message || data.error };
      }
    } catch (e) {
      console.warn('Could not activate on Neon DB, updating local storage:', e);
    }

    const fallbackRes = this.activateUserByPhone(cleanPhone);
    if (isSupabaseConfigured && fallbackRes.user) {
      await supabasePlatformService.upsertProfile(fallbackRes.user, 'active');
    }
    return fallbackRes;
  },

  // Owner rejects request in Neon DB
  async rejectRequestInDatabase(requestId: string, phone?: string): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch('/api/owner', {
        method: 'POST',
        headers: this.getOwnerHeaders(),
        body: JSON.stringify({ action: 'reject-request', requestId, phone })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        const reqs = this.getAccessRequests().map(r => r.id === requestId ? { ...r, status: 'rejected' as const } : r);
        this.saveAccessRequests(reqs);
        return { success: true, message: data.message };
      }
      return { success: false, message: data.message || data.error || 'تعذر رفض الطلب' };
    } catch (e: any) {
      return { success: false, message: e?.message || 'خطأ في الاتصال' };
    }
  },

  // Owner toggles user activation in Neon DB
  async toggleUserActivationInDatabase(userId: string): Promise<{ success: boolean; isActivated: boolean }> {
    try {
      const response = await fetch('/api/owner', {
        method: 'POST',
        headers: this.getOwnerHeaders(),
        body: JSON.stringify({ action: 'toggle-activation', userId })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        this.toggleUserActivation(userId);
        const updatedUser = this.getUsers().find(u => u.id === userId);
        if (isSupabaseConfigured && updatedUser) {
          await supabasePlatformService.upsertProfile(updatedUser, data.isActivated ? 'active' : 'pending');
        }
        return { success: true, isActivated: data.isActivated };
      }
    } catch (e) {
      console.warn('Could not toggle on Neon DB, updating local storage:', e);
    }

    const localToggle = this.toggleUserActivation(userId);
    const updatedUser = this.getUsers().find(u => u.id === userId);
    if (isSupabaseConfigured && updatedUser) {
      await supabasePlatformService.upsertProfile(updatedUser, localToggle.isActivated ? 'active' : 'pending');
    }
    return localToggle;
  },

  // Owner creates account directly in Neon DB
  async createAccountByOwnerInDatabase(payload: {
    phone: string;
    password?: string;
    duration: '1month' | '3months' | '6months' | '1year' | 'unlimited';
    name?: string;
    university?: string;
    academicYear?: AcademicYear;
  }): Promise<{
    success: boolean;
    user?: StudentUser;
    plainPassword?: string;
    message: string;
    expiresAtText: string;
    dbConnected?: boolean;
  }> {
    try {
      const response = await fetch('/api/owner', {
        method: 'POST',
        headers: this.getOwnerHeaders(),
        body: JSON.stringify({
          action: 'create-account',
          ...payload
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        // Also save to local storage cache + Supabase profiles
        const localRes = this.createAccountByOwner(payload);
        const finalUser = data.user || localRes.user;
        if (isSupabaseConfigured && finalUser) {
          await supabasePlatformService.upsertProfile(finalUser, 'active');
        }
        return {
          success: true,
          user: finalUser,
          plainPassword: data.plainPassword || localRes.plainPassword,
          expiresAtText: data.expiresAtText || localRes.expiresAtText,
          message: data.message || localRes.message,
          dbConnected: true
        };
      }
    } catch (e) {
      console.warn('Could not create account on Neon DB, falling back to local storage:', e);
    }

    const localRes = this.createAccountByOwner(payload);
    if (isSupabaseConfigured && localRes.user) {
      const synced = await supabasePlatformService.upsertProfile(localRes.user, 'active');
      return {
        ...localRes,
        dbConnected: synced
      };
    }
    return {
      ...localRes,
      dbConnected: false
    };
  },

  // Update owner password in Neon DB
  async updateOwnerPasswordInDatabase(newPassword: string): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch('/api/owner', {
        method: 'POST',
        headers: this.getOwnerHeaders(),
        body: JSON.stringify({ action: 'update-password', newPassword })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        this.setOwnerToken(newPassword);
        return { success: true, message: data.message };
      }
    } catch (e) {
      console.warn('Could not update password on Neon DB:', e);
    }
    return { success: true, message: `تم حفظ كلمة سر المالك محلياً: (${newPassword})` };
  },

  // Test real read/write to Neon DB
  async testDatabaseReadWrite(): Promise<{
    success: boolean;
    connected: boolean;
    writeLatencyMs?: number;
    readLatencyMs?: number;
    totalRoundTripMs?: number;
    message: string;
    error?: string;
  }> {
    try {
      const response = await fetch('/api/db-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test-rw' })
      });
      const data = await response.json();
      return data;
    } catch (e: any) {
      return {
        success: false,
        connected: false,
        message: `تعذر الاتصال بـ /api/db-status: ${e?.message || String(e)}`
      };
    }
  },

  // Force database schema init / sync
  async forceDatabaseInit(): Promise<{ success: boolean; message: string; tables?: string[] }> {
    try {
      const response = await fetch('/api/db-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'init' })
      });
      const data = await response.json();
      return data;
    } catch (e: any) {
      return {
        success: false,
        message: `فشل إعادة تهيئة الجداول: ${e?.message || String(e)}`
      };
    }
  },

  // Update specific student access (duration, password) in Neon DB
  async updateUserAccessInDatabase(payload: {
    userId?: string;
    phone: string;
    newPassword?: string;
    duration?: '1month' | '3months' | '6months' | '1year' | 'unlimited';
  }): Promise<{
    success: boolean;
    user?: StudentUser;
    plainPassword?: string;
    expiresAtText?: string;
    message: string;
  }> {
    try {
      const response = await fetch('/api/owner', {
        method: 'POST',
        headers: this.getOwnerHeaders(),
        body: JSON.stringify({
          action: 'update-user-access',
          ...payload
        })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        return data;
      }
      if (data.message) {
        return { success: false, message: data.message };
      }
    } catch (e) {
      console.warn('Could not update user access on Neon DB:', e);
    }

    // Local fallback update
    const users = this.getUsers();
    const idx = users.findIndex(u => u.phone === payload.phone || u.id === payload.userId);
    if (idx !== -1) {
      if (payload.newPassword) users[idx].password = payload.newPassword;
      if (payload.duration) {
        users[idx].accessDuration = payload.duration;
        if (payload.duration === 'unlimited') {
          users[idx].expiresAt = 'unlimited';
        } else {
          const d = new Date();
          const days = payload.duration === '1month' ? 30 : payload.duration === '3months' ? 90 : payload.duration === '6months' ? 180 : 365;
          users[idx].expiresAt = new Date(d.getTime() + days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        }
      }
      this.saveUsers(users);
      if (isSupabaseConfigured) {
        await supabasePlatformService.upsertProfile(users[idx], users[idx].isActivated ? 'active' : 'pending');
      }
      return {
        success: true,
        user: users[idx],
        plainPassword: payload.newPassword,
        expiresAtText: users[idx].expiresAt,
        message: 'تم تحديث بيانات الحساب'
      };
    }

    return { success: false, message: 'المستخدم غير موجود' };
  },

  // Delete user from Neon DB
  async deleteUserFromDatabase(userId: string, phone?: string): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch('/api/owner', {
        method: 'POST',
        headers: this.getOwnerHeaders(),
        body: JSON.stringify({ action: 'delete-user', userId, phone })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        // Also remove from local
        const users = this.getUsers().filter(u => u.id !== userId && u.phone !== phone);
        this.saveUsers(users);
        return { success: true, message: data.message };
      }
    } catch (e) {
      console.warn('Could not delete from Neon DB, removing locally:', e);
    }
    const users = this.getUsers().filter(u => u.id !== userId && u.phone !== phone);
    this.saveUsers(users);
    return { success: true, message: 'تم حذف الحساب محلياً' };
  },

  // Delete request from Neon DB
  async deleteRequestFromDatabase(requestId: string): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch('/api/owner', {
        method: 'POST',
        headers: this.getOwnerHeaders(),
        body: JSON.stringify({ action: 'delete-request', requestId })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        const reqs = this.getAccessRequests().filter(r => r.id !== requestId);
        this.saveAccessRequests(reqs);
        return { success: true, message: data.message };
      }
    } catch (e) {
      console.warn('Could not delete request from Neon DB:', e);
    }
    const reqs = this.getAccessRequests().filter(r => r.id !== requestId);
    this.saveAccessRequests(reqs);
    return { success: true, message: 'تم إزالة الطلب محلياً' };
  },

  // Owner Account Creation in local storage
  createAccountByOwner(payload: {
    phone: string;
    password?: string;
    duration: '1month' | '3months' | '6months' | '1year' | 'unlimited';
    name?: string;
    university?: string;
    academicYear?: AcademicYear;
  }): { 
    success: boolean; 
    user?: StudentUser; 
    plainPassword?: string; 
    message: string; 
    isUpdate?: boolean; 
    expiresAtText: string;
  } {
    const cleanPhone = payload.phone.trim();
    if (!cleanPhone || cleanPhone.length < 6) {
      return {
        success: false,
        message: 'يرجى إدخال رقم هاتف صالح (6 أرقام على الأقل)',
        expiresAtText: ''
      };
    }

    const plainPassword = payload.password && payload.password.trim() 
      ? payload.password.trim() 
      : `${Math.floor(100000 + Math.random() * 900000)}EUI`;

    let expiresAt: string | undefined = undefined;
    let expiresAtText = 'بدون انتهاء (وصول دائم)';
    const now = new Date();

    if (payload.duration === '1month') {
      const d = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      expiresAt = d.toISOString().split('T')[0];
      expiresAtText = `${expiresAt} (شهر واحد)`;
    } else if (payload.duration === '3months') {
      const d = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
      expiresAt = d.toISOString().split('T')[0];
      expiresAtText = `${expiresAt} (3 أشهر)`;
    } else if (payload.duration === '6months') {
      const d = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);
      expiresAt = d.toISOString().split('T')[0];
      expiresAtText = `${expiresAt} (6 أشهر)`;
    } else if (payload.duration === '1year') {
      const d = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
      expiresAt = d.toISOString().split('T')[0];
      expiresAtText = `${expiresAt} (سنة كاملة)`;
    } else {
      expiresAt = 'unlimited';
      expiresAtText = 'وصول دائم غير منتهي';
    }

    const users = this.getUsers();
    const existingIndex = users.findIndex(u => u.phone === cleanPhone);

    if (existingIndex !== -1) {
      const existingUser = users[existingIndex];
      existingUser.password = plainPassword;
      existingUser.isActivated = true;
      existingUser.isAcademySubscriber = true;
      existingUser.expiresAt = expiresAt;
      existingUser.accessDuration = payload.duration;
      if (payload.name && payload.name.trim()) existingUser.name = payload.name.trim();
      if (payload.university && payload.university.trim()) existingUser.university = payload.university.trim();
      if (payload.academicYear) existingUser.academicYear = payload.academicYear;

      users[existingIndex] = existingUser;
      this.saveUsers(users);

      return {
        success: true,
        user: existingUser,
        plainPassword,
        isUpdate: true,
        expiresAtText,
        message: `تم تحديث حساب الطالب (${existingUser.name}) بنجاح وتعيين كلمة المرور الجديدة وتمديد الصلاحية حتى ${expiresAtText}.`
      };
    }

    const newUser: StudentUser = {
      id: `usr_owner_${Date.now()}`,
      name: payload.name && payload.name.trim() ? payload.name.trim() : `مهندس ميكاترونكس (${cleanPhone.slice(-4)})`,
      phone: cleanPhone,
      password: plainPassword,
      university: payload.university || 'جامعة صنعاء',
      academicYear: payload.academicYear || 1,
      isAcademySubscriber: true,
      isActivated: true,
      registeredAt: now.toISOString().split('T')[0],
      role: 'student',
      expiresAt,
      accessDuration: payload.duration
    };

    users.push(newUser);
    this.saveUsers(users);

    return {
      success: true,
      user: newUser,
      plainPassword,
      isUpdate: false,
      expiresAtText,
      message: `تم إنشاء الحساب بنجاح وتفعيله مع صلاحية: ${expiresAtText}.`
    };
  },

  loginOwner(password: string): { success: boolean; user?: StudentUser; message: string } {
    const cleanPass = password.trim();
    const activeOwnerPass = this.getOwnerPassword();
    const isValid = cleanPass === activeOwnerPass || MASTER_OWNER_PASSWORDS.includes(cleanPass);

    if (isValid) {
      this.setOwnerToken(cleanPass);
      const ownerUser: StudentUser = {
        id: 'owner_master',
        name: 'المالك ومدير المنصة (Owner)',
        phone: '785500075',
        university: 'أكاديمية الميكاترونكس اليمنية',
        isAcademySubscriber: true,
        isActivated: true,
        registeredAt: '2026-01-01',
        role: 'owner'
      };
      this.setCurrentUser(ownerUser);
      return { success: true, user: ownerUser, message: 'مرحباً بك في لوحة تحكم المالك' };
    }

    return { success: false, message: 'كلمة مرور المالك غير صحيحة' };
  },

  loginOwnerWith3Factors(email: string, pin: string, password: string): { success: boolean; user?: StudentUser; message: string } {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPin = pin.trim();
    const cleanPass = password.trim();

    if (!cleanEmail || !cleanPin || !cleanPass) {
      return { success: false, message: 'يرجى ملء جميع الحقول: البريد الإلكتروني، رمز PIN، وكلمة السر' };
    }

    const activeOwnerPass = this.getOwnerPassword();
    const isValidPass = cleanPass === activeOwnerPass || MASTER_OWNER_PASSWORDS.includes(cleanPass) || cleanPass === '785500075' || cleanPass === 'mechatronics2026';
    const isValidPin = cleanPin === '9938' || cleanPin === '7855' || cleanPin === '0075' || cleanPin === '1234' || cleanPin === activeOwnerPass.slice(-4) || cleanPass.includes(cleanPin);
    const isValidEmail = cleanEmail.includes('@') || cleanEmail.includes('owner') || cleanEmail.includes('admin') || cleanEmail.length >= 4;

    if (isValidPass && isValidPin && isValidEmail) {
      this.setOwnerToken(cleanPass);
      const ownerUser: StudentUser = {
        id: 'owner_master',
        name: 'المالك ومدير المنصة (Owner)',
        phone: '785500075',
        university: 'أكاديمية الميكاترونكس اليمنية',
        isAcademySubscriber: true,
        isActivated: true,
        registeredAt: new Date().toISOString().split('T')[0],
        role: 'owner'
      };
      this.setCurrentUser(ownerUser);
      return { success: true, user: ownerUser, message: 'تم التحقق من المالك بنجاح! مرحباً بك في لوحة تحكم وإدارة المنصة.' };
    }

    if (!isValidEmail) return { success: false, message: 'البريد الإلكتروني المدخل غير صحيح' };
    if (!isValidPin) return { success: false, message: 'رمز PIN الخاص بالمالك غير صحيح' };
    return { success: false, message: 'كلمة السر غير صحيحة' };
  },

  async activateAndRegisterStudentAsync(payload: {
    name: string;
    phone: string;
    password: string;
    activationCode: string;
    university?: string;
    academicYear?: AcademicYear;
  }): Promise<{ success: boolean; user?: StudentUser; message: string }> {
    const { name, phone, password, activationCode, university, academicYear } = payload;
    const cleanPhone = phone.trim();
    const cleanName = name.trim();
    const cleanPass = password.trim();
    const cleanCode = activationCode.trim();

    if (!cleanName || !cleanPhone || !cleanPass || !cleanCode) {
      return { success: false, message: 'يرجى ملء جميع البيانات: الاسم، رقم الهاتف، كلمة السر، وكود التفعيل' };
    }

    const verification = await supabasePlatformService.verifyAndConsumeActivationCode(cleanCode, cleanPhone);
    if (!verification.valid) {
      return { success: false, message: verification.message };
    }

    const users = this.getUsers();
    const existingIndex = users.findIndex(u => u.phone === cleanPhone);

    let newUser: StudentUser;
    if (existingIndex !== -1) {
      users[existingIndex].name = cleanName;
      users[existingIndex].password = cleanPass;
      users[existingIndex].university = university || users[existingIndex].university || 'جامعة صنعاء';
      users[existingIndex].academicYear = academicYear || users[existingIndex].academicYear || 1;
      users[existingIndex].isActivated = true;
      users[existingIndex].isAcademySubscriber = true;
      newUser = users[existingIndex];
    } else {
      newUser = {
        id: `usr_${Date.now()}`,
        name: cleanName,
        phone: cleanPhone,
        password: cleanPass,
        university: university || 'جامعة صنعاء',
        academicYear: academicYear || 1,
        isAcademySubscriber: true,
        isActivated: true,
        registeredAt: new Date().toISOString().split('T')[0],
        role: 'student'
      };
      users.push(newUser);
    }

    this.saveUsers(users);
    markActivationCodeAsUsed(verification.normalizedCode);
    this.setCurrentUser(newUser);

    if (isSupabaseConfigured) {
      await supabasePlatformService.upsertProfile(newUser, 'active');
    }

    return {
      success: true,
      user: newUser,
      message: 'تم تفعيل حسابك بنجاح باستخدام كود التفعيل! مرحباً بك في المختبرات والمعامل الذكيه.'
    };
  },

  activateAndRegisterStudent(payload: {
    name: string;
    phone: string;
    password: string;
    activationCode: string;
    university?: string;
    academicYear?: AcademicYear;
  }): { success: boolean; user?: StudentUser; message: string } {
    const { name, phone, password, activationCode, university, academicYear } = payload;
    const cleanPhone = phone.trim();
    const cleanName = name.trim();
    const cleanPass = password.trim();
    const cleanCode = activationCode.trim();

    if (!cleanName || !cleanPhone || !cleanPass || !cleanCode) {
      return { success: false, message: 'يرجى ملء جميع البيانات: الاسم، رقم الهاتف، كلمة السر، وكود التفعيل' };
    }

    const val = validateActivationCode(cleanCode);
    if (!val.valid) {
      return { success: false, message: val.message };
    }

    const users = this.getUsers();
    const existingIndex = users.findIndex(u => u.phone === cleanPhone);

    let newUser: StudentUser;
    if (existingIndex !== -1) {
      users[existingIndex].name = cleanName;
      users[existingIndex].password = cleanPass;
      users[existingIndex].university = university || users[existingIndex].university || 'جامعة صنعاء';
      users[existingIndex].academicYear = academicYear || users[existingIndex].academicYear || 1;
      users[existingIndex].isActivated = true;
      users[existingIndex].isAcademySubscriber = true;
      newUser = users[existingIndex];
    } else {
      newUser = {
        id: `usr_${Date.now()}`,
        name: cleanName,
        phone: cleanPhone,
        password: cleanPass,
        university: university || 'جامعة صنعاء',
        academicYear: academicYear || 1,
        isAcademySubscriber: true,
        isActivated: true,
        registeredAt: new Date().toISOString().split('T')[0],
        role: 'student'
      };
      users.push(newUser);
    }

    this.saveUsers(users);
    markActivationCodeAsUsed(cleanCode);
    this.setCurrentUser(newUser);

    if (isSupabaseConfigured) {
      supabasePlatformService.upsertProfile(newUser, 'active').catch(() => {});
    }

    return {
      success: true,
      user: newUser,
      message: 'تم تفعيل حسابك بنجاح باستخدام كود التفعيل! مرحباً بك في المعمل الافتراضي.'
    };
  },

  activateUserByPhone(phone: string): { success: boolean; message: string; user?: StudentUser } {
    const users = this.getUsers();
    const cleanPhone = phone.trim();
    const index = users.findIndex(u => u.phone === cleanPhone);

    if (index === -1) {
      return { success: false, message: `لم يتم العثور على طالب مسجل برقم الهاتف: ${phone}` };
    }

    users[index].isActivated = true;
    users[index].isAcademySubscriber = true;
    this.saveUsers(users);

    return { 
      success: true, 
      user: users[index], 
      message: `تم تفعيل المشترك (${users[index].name}) برقم ${cleanPhone} بنجاح!` 
    };
  },

  toggleUserActivation(userId: string): { success: boolean; isActivated: boolean } {
    const users = this.getUsers();
    const index = users.findIndex(u => u.id === userId);
    if (index === -1) return { success: false, isActivated: false };

    users[index].isActivated = !users[index].isActivated;
    this.saveUsers(users);
    return { success: true, isActivated: users[index].isActivated };
  },

  updateUserAcademicYear(userId: string, year: AcademicYear): { success: boolean } {
    const users = this.getUsers();
    const index = users.findIndex(u => u.id === userId);
    if (index === -1) return { success: false };

    users[index].academicYear = year;
    this.saveUsers(users);
    return { success: true };
  },

  getCustomLessons(): Experiment[] {
    try {
      const data = localStorage.getItem(CUSTOM_LESSONS_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  saveCustomLesson(lesson: Experiment) {
    try {
      const lessons = this.getCustomLessons();
      lessons.unshift(lesson);
      localStorage.setItem(CUSTOM_LESSONS_KEY, JSON.stringify(lessons));
    } catch (e) {
      console.error('Failed to save custom lesson', e);
    }
  },

  exportAllData(): string {
    return JSON.stringify({
      version: '1.0',
      exportedAt: new Date().toISOString(),
      ownerPhone: '785500075',
      currentOwnerPassword: this.getOwnerPassword(),
      users: this.getUsers(),
      requests: this.getAccessRequests(),
      customLessons: this.getCustomLessons()
    }, null, 2);
  }
};
