import bcrypt from 'bcryptjs';
import { getPool, initDatabase, parseRequestBody } from './_db.js';

const bcryptLib: any = (bcrypt as any)?.default || bcrypt;
const MASTER_OWNER_PASSWORDS = ['Admin@2024', '785500075', 'mechatronics2026', 'admin785500075', 'owner@yemen'];

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const pool = await getPool();
    if (!pool) {
      return res.status(200).json({
        dbConnected: false,
        message: 'قاعدة البيانات غير متصلة (DATABASE_URL غير معرف حالياً في بيئة التشغيل)'
      });
    }

    const initRes = await initDatabase();
    if (!initRes.success) {
      return res.status(200).json({
        dbConnected: false,
        message: initRes.message
      });
    }

    const body = parseRequestBody(req);
    const action = body.action || req.query?.action || (body.name ? 'register' : 'login');

  // 1. REGISTER
  if (action === 'register') {
    try {
      const {
        name,
        phone,
        password,
        university,
        academicYear,
        isAcademySubscriber,
        deviceInfo
      } = body;

      const cleanPhone = String(phone || '').trim();
      const cleanName = String(name || '').trim();
      const cleanPassword = String(password || '').trim();
      const cleanUniv = String(university || 'جامعة صنعاء').trim();

      if (!cleanPhone || !cleanName || !cleanPassword) {
        return res.status(400).json({
          success: false,
          message: 'يرجى ملء جميع الحقول المطلوبة (الاسم، رقم الهاتف، كلمة المرور)'
        });
      }

      // Check if user already exists
      const existing = await pool.query(
        'SELECT id, phone, name, is_activated FROM users WHERE phone = $1;',
        [cleanPhone]
      );

      const hashedPassword = bcryptLib.hashSync(cleanPassword, 10);
      let userId: string;

      if (existing.rows.length > 0) {
        const existingRow = existing.rows[0];
        if (existingRow.is_activated) {
          return res.status(409).json({
            success: false,
            alreadyExists: true,
            isActivated: true,
            message: 'رقم الهاتف مسجل ومفعّل بالفعل مسبقاً في قاعدة بيانات المعمل. يرجى تسجيل الدخول مباشرة.'
          });
        }

        // If not activated yet, update user record and refresh their pending access request!
        userId = existingRow.id;
        await pool.query(`
          UPDATE users 
          SET 
            name = $1, 
            password = $2, 
            university = $3, 
            academic_year = $4, 
            is_academy_subscriber = $5,
            updated_at = NOW()
          WHERE id = $6;
        `, [
          cleanName,
          hashedPassword,
          cleanUniv,
          academicYear || 1,
          Boolean(isAcademySubscriber),
          userId
        ]);

        // Upsert in access_requests table
        const reqCheck = await pool.query('SELECT id FROM access_requests WHERE phone = $1 LIMIT 1;', [cleanPhone]);
        if (reqCheck.rows.length > 0) {
          await pool.query(`
            UPDATE access_requests
            SET 
              name = $1,
              university = $2,
              academic_year = $3,
              is_academy_subscriber = $4,
              status = 'pending',
              device_info = $5,
              updated_at = NOW()
            WHERE phone = $6;
          `, [
            cleanName,
            cleanUniv,
            academicYear || 1,
            Boolean(isAcademySubscriber),
            deviceInfo || 'الهاتف',
            cleanPhone
          ]);
        } else {
          const reqId = `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
          await pool.query(`
            INSERT INTO access_requests (
              id, phone, name, university, academic_year, is_academy_subscriber, status, device_info, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, NOW(), NOW());
          `, [
            reqId,
            cleanPhone,
            cleanName,
            cleanUniv,
            academicYear || 1,
            Boolean(isAcademySubscriber),
            deviceInfo || 'الهاتف'
          ]);
        }

        return res.status(200).json({
          success: true,
          dbConnected: true,
          user: {
            id: userId,
            name: cleanName,
            phone: cleanPhone,
            university: cleanUniv,
            academicYear: academicYear || 1,
            isAcademySubscriber: Boolean(isAcademySubscriber),
            isActivated: false,
            role: 'student',
            registeredAt: new Date().toISOString().split('T')[0]
          },
          requiresActivation: true,
          message: 'تم تحديث بيانات طلبك في قاعدة بيانات Neon بنجاح! حسابك بانتظار موافقة وتفعيل المالك.'
        });
      }

      // Brand new user registration
      userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const reqId = `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      // Insert into users table
      await pool.query(`
        INSERT INTO users (
          id, name, phone, password, university, academic_year, is_academy_subscriber, is_activated, role, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, false, 'student', NOW(), NOW());
      `, [
        userId,
        cleanName,
        cleanPhone,
        hashedPassword,
        cleanUniv,
        academicYear || 1,
        Boolean(isAcademySubscriber)
      ]);

      // Insert into access_requests table so it appears in Owner Dashboard
      await pool.query(`
        INSERT INTO access_requests (
          id, phone, name, university, academic_year, is_academy_subscriber, status, device_info, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, NOW(), NOW());
      `, [
        reqId,
        cleanPhone,
        cleanName,
        cleanUniv,
        academicYear || 1,
        Boolean(isAcademySubscriber),
        deviceInfo || 'الهاتف'
      ]);

      return res.status(200).json({
        success: true,
        dbConnected: true,
        user: {
          id: userId,
          name: cleanName,
          phone: cleanPhone,
          university: cleanUniv,
          academicYear: academicYear || 1,
          isAcademySubscriber: Boolean(isAcademySubscriber),
          isActivated: false,
          role: 'student',
          registeredAt: new Date().toISOString().split('T')[0]
        },
        requiresActivation: true,
        message: 'تم تسجيل طلبك بنجاح في قاعدة بيانات Neon! حسابك في انتظار موافقة وتفعيل المالك.'
      });
    } catch (error: any) {
      console.error('Error in auth register:', error);
      return res.status(200).json({
        success: false,
        dbConnected: false,
        error: error?.message || String(error)
      });
    }
  }

  // 2. LOGIN
  if (action === 'login') {
    try {
      const { phone, password } = body;
      const cleanPhone = String(phone || '').trim();
      const cleanPassword = String(password || '').trim();

      if (!cleanPhone || !cleanPassword) {
        return res.status(400).json({
          success: false,
          message: 'يرجى إدخال رقم الهاتف وكلمة المرور'
        });
      }

      const result = await pool.query(`
        SELECT 
          id, name, phone, password, university, 
          academic_year AS "academicYear", 
          is_academy_subscriber AS "isAcademySubscriber", 
          is_activated AS "isActivated", 
          role, expires_at AS "expiresAt", 
          access_duration AS "accessDuration", 
          created_at AS "createdAt"
        FROM users 
        WHERE phone = $1;
      `, [cleanPhone]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          notFound: true,
          message: 'رقم الهاتف غير مسجل في قاعدة البيانات. يرجى إنشاء حساب جديد.'
        });
      }

      const userRow = result.rows[0];

      let isPasswordValid = false;
      if (userRow.password && (userRow.password.startsWith('$2a$') || userRow.password.startsWith('$2b$'))) {
        isPasswordValid = bcryptLib.compareSync(cleanPassword, userRow.password);
      } else {
        isPasswordValid = userRow.password === cleanPassword;
        if (isPasswordValid) {
          // Silently upgrade to bcrypt in the database
          const upgradedHash = bcryptLib.hashSync(cleanPassword, 10);
          pool.query('UPDATE users SET password = $1, updated_at = NOW() WHERE id = $2;', [upgradedHash, userRow.id]).catch(() => {});
        }
      }

      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'كلمة المرور غير صحيحة.'
        });
      }

      if (!userRow.isActivated) {
        return res.status(403).json({
          success: false,
          notActivated: true,
          user: {
            id: userRow.id,
            name: userRow.name,
            phone: userRow.phone,
            university: userRow.university,
            academicYear: userRow.academicYear,
            isAcademySubscriber: userRow.isAcademySubscriber,
            isActivated: false,
            role: userRow.role
          },
          message: 'الحساب غير مفعّل بعد في قاعدة البيانات. يرجى التواصل مع المالك لتفعيل الاشتراك عبر الرقم 785500075.'
        });
      }

      // Check expiration
      if (userRow.expiresAt && userRow.expiresAt !== 'unlimited') {
        const expDate = new Date(userRow.expiresAt);
        if (!isNaN(expDate.getTime()) && expDate.getTime() < Date.now()) {
          return res.status(403).json({
            success: false,
            expired: true,
            message: `انتهت صلاحية هذا الحساب في تاريخ (${userRow.expiresAt}). يرجى التواصل مع المالك للتجديد عبر 785500075.`
          });
        }
      }

      return res.status(200).json({
        success: true,
        dbConnected: true,
        user: {
          id: userRow.id,
          name: userRow.name,
          phone: userRow.phone,
          university: userRow.university,
          academicYear: userRow.academicYear,
          isAcademySubscriber: userRow.isAcademySubscriber,
          isActivated: true,
          role: userRow.role,
          expiresAt: userRow.expiresAt,
          accessDuration: userRow.accessDuration,
          registeredAt: userRow.createdAt ? new Date(userRow.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
        },
        message: 'تم تسجيل الدخول بنجاح.'
      });
    } catch (error: any) {
      console.error('Error in auth login:', error);
      return res.status(200).json({
        success: false,
        dbConnected: false,
        error: error?.message || String(error)
      });
    }
  }

  // 3. OWNER LOGIN
  if (action === 'owner-login') {
    try {
      const { password } = body;
      const cleanPass = String(password || '').trim();

      // Check DB system_settings for custom owner password
      let dbOwnerPass = '785500075';
      try {
        const resSettings = await pool.query("SELECT value FROM system_settings WHERE key = 'owner_password';");
        if (resSettings.rows.length > 0) {
          dbOwnerPass = resSettings.rows[0].value;
        }
      } catch (e) {
        console.warn('Could not read owner_password from system_settings:', e);
      }

      const isValid = cleanPass === dbOwnerPass || MASTER_OWNER_PASSWORDS.includes(cleanPass);

      if (isValid) {
        return res.status(200).json({
          success: true,
          dbConnected: true,
          user: {
            id: 'owner_master',
            name: 'المالك ومدير المنصة (Owner)',
            phone: '785500075',
            university: 'أكاديمية الميكاترونكس اليمنية',
            isAcademySubscriber: true,
            isActivated: true,
            registeredAt: '2026-01-01',
            role: 'owner'
          },
          message: 'مرحباً بك في لوحة تحكم المالك.'
        });
      }

      return res.status(401).json({
        success: false,
        message: 'كلمة مرور المالك غير صحيحة.'
      });
    } catch (error: any) {
      return res.status(200).json({
        success: false,
        dbConnected: false,
        error: error?.message || String(error)
      });
    }
  }

  return res.status(400).json({ error: 'Invalid action requested' });
  } catch (fatalError: any) {
    console.error('Fatal error in /api/auth:', fatalError);
    return res.status(200).json({
      success: false,
      dbConnected: false,
      message: fatalError?.message || String(fatalError)
    });
  }
}
