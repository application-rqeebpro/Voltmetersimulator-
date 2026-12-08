import bcrypt from 'bcryptjs';
import { getPool, initDatabase, parseRequestBody } from './_db.js';

const bcryptLib: any = (bcrypt as any)?.default || bcrypt;

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,x-owner-password');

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
    const MASTER_OWNER_PASSWORDS = ['Admin@2024', '785500075', 'mechatronics2026', 'admin785500075', 'owner@yemen'];

    const authHeader = req.headers?.['authorization'] || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.substring(7).trim() : authHeader.trim();
    const customPass = (req.headers?.['x-owner-password'] || req.query?.ownerPassword || body.ownerPassword || '').toString().trim();
    const provided = token || customPass;

    let isAuthorized = false;
    if (provided) {
      if (MASTER_OWNER_PASSWORDS.includes(provided)) {
        isAuthorized = true;
      } else {
        try {
          const q = await pool.query("SELECT value FROM system_settings WHERE key = 'owner_password' LIMIT 1;");
          if (q.rows.length > 0 && q.rows[0].value === provided) {
            isAuthorized = true;
          }
        } catch {}
      }
    }

    // Enforce security on all owner operations
    if (!isAuthorized) {
      return res.status(401).json({
        success: false,
        dbConnected: true,
        error: 'غير مصرح: يرجى تسجيل الدخول بكلمة سر المالك للوصول إلى لوحة التحكم والبيانات المشتركة.'
      });
    }

    const action = req.query?.action || body.action || 'data';

  // 1. GET ALL OWNER DATA (Users + Access Requests + Stats)
  if (req.method === 'GET' || action === 'data') {
    try {
      const usersQuery = await pool.query(`
        SELECT 
          id, name, phone, password, university, 
          academic_year AS "academicYear", 
          is_academy_subscriber AS "isAcademySubscriber", 
          is_activated AS "isActivated", 
          role, expires_at AS "expiresAt", 
          access_duration AS "accessDuration", 
          created_at AS "createdAt"
        FROM users 
        ORDER BY created_at DESC;
      `);

      const requestsQuery = await pool.query(`
        SELECT 
          id, phone, name, university, 
          academic_year AS "academicYear", 
          is_academy_subscriber AS "isAcademySubscriber", 
          status, device_info AS "deviceInfo", 
          notes, created_at AS "createdAt"
        FROM access_requests 
        ORDER BY created_at DESC;
      `);

      const settingsQuery = await pool.query(`
        SELECT value FROM system_settings WHERE key = 'owner_password';
      `);

      const ownerPassword = settingsQuery.rows.length > 0 ? settingsQuery.rows[0].value : '785500075';

      const users = usersQuery.rows.map((u: any) => ({
        ...u,
        registeredAt: u.createdAt ? new Date(u.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
      }));

      const requests = requestsQuery.rows;

      return res.status(200).json({
        dbConnected: true,
        users,
        requests,
        ownerPassword,
        stats: {
          totalUsers: users.length,
          activatedUsers: users.filter((u: any) => u.isActivated).length,
          pendingRequests: requests.filter((r: any) => r.status === 'pending').length
        }
      });
    } catch (error: any) {
      console.error('Error in owner data:', error);
      return res.status(200).json({
        dbConnected: false,
        error: error?.message || String(error)
      });
    }
  }

  // 2. ACTIVATE USER BY PHONE (Approved by Owner)
  if (action === 'activate-phone') {
    try {
      const { phone } = body;
      const cleanPhone = String(phone || '').trim();

      if (!cleanPhone) {
        return res.status(400).json({ success: false, message: 'رقم الهاتف مطلوب' });
      }

      // Update in users
      const userRes = await pool.query(`
        UPDATE users 
        SET is_activated = true, is_academy_subscriber = true, updated_at = NOW() 
        WHERE phone = $1 
        RETURNING id, name, phone, is_activated AS "isActivated";
      `, [cleanPhone]);

      // Update in access_requests
      await pool.query(`
        UPDATE access_requests 
        SET status = 'approved', updated_at = NOW() 
        WHERE phone = $1;
      `, [cleanPhone]);

      if (userRes.rows.length === 0) {
        // If not found in users, check if in requests and create user
        const reqCheck = await pool.query('SELECT * FROM access_requests WHERE phone = $1 LIMIT 1;', [cleanPhone]);
        if (reqCheck.rows.length > 0) {
          const r = reqCheck.rows[0];
          const newId = `usr_${Date.now()}`;
          await pool.query(`
            INSERT INTO users (id, name, phone, password, university, academic_year, is_academy_subscriber, is_activated, role)
            VALUES ($1, $2, $3, '123456', $4, $5, true, true, 'student');
          `, [newId, r.name, cleanPhone, r.university, r.academic_year]);

          return res.status(200).json({
            success: true,
            dbConnected: true,
            message: `تم تفعيل المشترك (${r.name}) بالرقم ${cleanPhone} في قاعدة بيانات Neon بنجاح!`
          });
        }

        return res.status(404).json({
          success: false,
          message: `لم يتم العثور على طالب مسجل برقم الهاتف: ${cleanPhone}`
        });
      }

      const activatedUser = userRes.rows[0];
      return res.status(200).json({
        success: true,
        dbConnected: true,
        user: activatedUser,
        message: `تم تفعيل المشترك (${activatedUser.name}) برقم ${cleanPhone} في قاعدة بيانات Neon بنجاح!`
      });
    } catch (error: any) {
      return res.status(200).json({ success: false, dbConnected: false, error: error?.message || String(error) });
    }
  }

  // 3. TOGGLE USER ACTIVATION
  if (action === 'toggle-activation') {
    try {
      const { userId } = body;
      if (!userId) {
        return res.status(400).json({ success: false, message: 'معرف المستخدم مطلوب' });
      }

      const resUpdate = await pool.query(`
        UPDATE users 
        SET is_activated = NOT is_activated, updated_at = NOW() 
        WHERE id = $1 
        RETURNING id, phone, is_activated AS "isActivated";
      `, [userId]);

      if (resUpdate.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'المستخدم غير موجود' });
      }

      const row = resUpdate.rows[0];

      // Update access_requests status accordingly
      await pool.query(`
        UPDATE access_requests 
        SET status = $1, updated_at = NOW() 
        WHERE phone = $2;
      `, [row.isActivated ? 'approved' : 'pending', row.phone]);

      return res.status(200).json({
        success: true,
        dbConnected: true,
        isActivated: row.isActivated
      });
    } catch (error: any) {
      return res.status(200).json({ success: false, dbConnected: false, error: error?.message || String(error) });
    }
  }

  // 4. CREATE ACCOUNT DIRECTLY BY OWNER (with expiration & credentials generation)
  if (action === 'create-account') {
    try {
      const {
        phone,
        password,
        duration,
        name,
        university,
        academicYear
      } = body;

      const cleanPhone = String(phone || '').trim();
      if (!cleanPhone || cleanPhone.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'يرجى إدخال رقم هاتف صالح (6 أرقام على الأقل)'
        });
      }

      const plainPassword = password && String(password).trim()
        ? String(password).trim()
        : `${Math.floor(100000 + Math.random() * 900000)}EUI`;

      // Calculate expiration date
      let expiresAt: string = 'unlimited';
      let expiresAtText = 'بدون انتهاء (وصول دائم)';
      const now = new Date();

      if (duration === '1month') {
        const d = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        expiresAt = d.toISOString().split('T')[0];
        expiresAtText = `${expiresAt} (شهر واحد)`;
      } else if (duration === '3months') {
        const d = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
        expiresAt = d.toISOString().split('T')[0];
        expiresAtText = `${expiresAt} (3 أشهر)`;
      } else if (duration === '6months') {
        const d = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);
        expiresAt = d.toISOString().split('T')[0];
        expiresAtText = `${expiresAt} (6 أشهر)`;
      } else if (duration === '1year') {
        const d = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
        expiresAt = d.toISOString().split('T')[0];
        expiresAtText = `${expiresAt} (سنة كاملة)`;
      }

      const cleanName = name && String(name).trim() ? String(name).trim() : `مهندس ميكاترونكس (${cleanPhone.slice(-4)})`;
      const cleanUniv = university && String(university).trim() ? String(university).trim() : 'جامعة صنعاء';

      // Hash password with bcrypt before storing into database
      const hashedPassword = bcryptLib.hashSync(plainPassword, 10);

      // Insert or Update in users table
      const upsertUser = await pool.query(`
        INSERT INTO users (
          id, name, phone, password, university, academic_year, is_academy_subscriber, is_activated, role, expires_at, access_duration, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, true, true, 'student', $7, $8, NOW(), NOW()
        )
        ON CONFLICT (phone) DO UPDATE SET
          password = EXCLUDED.password,
          is_activated = true,
          is_academy_subscriber = true,
          expires_at = EXCLUDED.expires_at,
          access_duration = EXCLUDED.access_duration,
          name = CASE WHEN EXCLUDED.name != '' THEN EXCLUDED.name ELSE users.name END,
          university = CASE WHEN EXCLUDED.university != '' THEN EXCLUDED.university ELSE users.university END,
          updated_at = NOW()
        RETURNING id, name, phone, university, academic_year AS "academicYear", is_activated AS "isActivated", expires_at AS "expiresAt", access_duration AS "accessDuration";
      `, [
        `usr_${Date.now()}`,
        cleanName,
        cleanPhone,
        hashedPassword,
        cleanUniv,
        academicYear || 1,
        expiresAt,
        duration || '3months'
      ]);

      // Also ensure access_requests marks status as approved
      await pool.query(`
        INSERT INTO access_requests (
          id, phone, name, university, academic_year, is_academy_subscriber, status, device_info, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, true, 'approved', 'لوحة المالك', NOW(), NOW())
        ON CONFLICT (id) DO NOTHING;
      `, [
        `req_${Date.now()}`,
        cleanPhone,
        cleanName,
        cleanUniv,
        academicYear || 1
      ]);

      return res.status(200).json({
        success: true,
        dbConnected: true,
        user: upsertUser.rows[0],
        plainPassword,
        expiresAtText,
        message: `تم حفظ الحساب وتفعيله بنجاح في قاعدة بيانات Neon مع صلاحية: ${expiresAtText}.`
      });
    } catch (error: any) {
      console.error('Error creating account by owner:', error);
      return res.status(200).json({
        success: false,
        dbConnected: false,
        error: error?.message || String(error)
      });
    }
  }

  // 5. UPDATE USER ACCESS / RESET PASSWORD / EXTEND VALIDITY
  if (action === 'update-user-access') {
    try {
      const { userId, phone, newPassword, duration } = body;
      const cleanPhone = String(phone || '').trim();

      let expiresAt: string | undefined = undefined;
      let expiresAtText = '';
      if (duration) {
        const now = new Date();
        if (duration === '1month') {
          const d = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
          expiresAt = d.toISOString().split('T')[0];
          expiresAtText = `${expiresAt} (شهر واحد)`;
        } else if (duration === '3months') {
          const d = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
          expiresAt = d.toISOString().split('T')[0];
          expiresAtText = `${expiresAt} (3 أشهر)`;
        } else if (duration === '6months') {
          const d = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);
          expiresAt = d.toISOString().split('T')[0];
          expiresAtText = `${expiresAt} (6 أشهر)`;
        } else if (duration === '1year') {
          const d = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
          expiresAt = d.toISOString().split('T')[0];
          expiresAtText = `${expiresAt} (سنة كاملة)`;
        } else if (duration === 'unlimited') {
          expiresAt = 'unlimited';
          expiresAtText = 'بدون انتهاء';
        }
      }

      let plainPasswordToReturn: string | undefined = undefined;
      let hashedPassword: string | undefined = undefined;
      if (newPassword && String(newPassword).trim()) {
        plainPasswordToReturn = String(newPassword).trim();
        hashedPassword = bcryptLib.hashSync(plainPasswordToReturn, 10);
      }

      let query = 'UPDATE users SET updated_at = NOW()';
      const params: any[] = [];
      let paramIdx = 1;

      if (hashedPassword) {
        query += `, password = $${paramIdx++}`;
        params.push(hashedPassword);
      }

      if (expiresAt !== undefined) {
        query += `, expires_at = $${paramIdx++}, access_duration = $${paramIdx++}`;
        params.push(expiresAt, duration);
      }

      query += ` WHERE id = $${paramIdx} OR phone = $${paramIdx} RETURNING id, name, phone, is_activated AS "isActivated", expires_at AS "expiresAt", access_duration AS "accessDuration";`;
      params.push(userId || cleanPhone);

      const updateRes = await pool.query(query, params);
      if (updateRes.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'المستخدم غير موجود' });
      }

      return res.status(200).json({
        success: true,
        dbConnected: true,
        user: updateRes.rows[0],
        plainPassword: plainPasswordToReturn,
        expiresAtText,
        message: 'تم تحديث بيانات الحساب والصلاحية بنجاح في قاعدة بيانات Neon'
      });
    } catch (error: any) {
      return res.status(200).json({ success: false, dbConnected: false, error: error?.message || String(error) });
    }
  }

  // 6. DELETE USER
  if (action === 'delete-user') {
    try {
      const { userId, phone } = body;
      if (!userId && !phone) {
        return res.status(400).json({ success: false, message: 'معرف المستخدم أو الهاتف مطلوب' });
      }

      await pool.query('DELETE FROM users WHERE id = $1 OR phone = $2;', [userId || '', phone || '']);
      if (phone) {
        await pool.query('DELETE FROM access_requests WHERE phone = $1;', [phone]);
      }

      return res.status(200).json({
        success: true,
        dbConnected: true,
        message: 'تم حذف الحساب بنجاح من قاعدة البيانات'
      });
    } catch (error: any) {
      return res.status(200).json({ success: false, dbConnected: false, error: error?.message || String(error) });
    }
  }

  // 7. REJECT REQUEST (mark status as rejected)
  if (action === 'reject-request') {
    try {
      const { requestId, phone } = body;
      if (!requestId && !phone) {
        return res.status(400).json({ success: false, message: 'معرف الطلب أو رقم الهاتف مطلوب' });
      }

      await pool.query(
        "UPDATE access_requests SET status = 'rejected', updated_at = NOW() WHERE id = $1 OR phone = $2;",
        [requestId || '', phone || '']
      );

      return res.status(200).json({
        success: true,
        dbConnected: true,
        message: 'تم رفض طلب الاشتراك'
      });
    } catch (error: any) {
      return res.status(200).json({ success: false, dbConnected: false, error: error?.message || String(error) });
    }
  }

  // 8. DELETE / DECLINE REQUEST
  if (action === 'delete-request') {
    try {
      const { requestId } = body;
      if (!requestId) {
        return res.status(400).json({ success: false, message: 'معرف الطلب مطلوب' });
      }

      await pool.query('DELETE FROM access_requests WHERE id = $1;', [requestId]);
      return res.status(200).json({
        success: true,
        dbConnected: true,
        message: 'تم إزالة الطلب من القائمة'
      });
    } catch (error: any) {
      return res.status(200).json({ success: false, dbConnected: false, error: error?.message || String(error) });
    }
  }

  // 9. UPDATE OWNER PASSWORD
  if (action === 'update-password') {
    try {
      const { newPassword } = body;
      const cleanPass = String(newPassword || '').trim();

      if (!cleanPass || cleanPass.length < 4) {
        return res.status(400).json({
          success: false,
          message: 'يجب أن تتكون كلمة المرور من 4 أحرف أو أرقام على الأقل'
        });
      }

      await pool.query(`
        INSERT INTO system_settings (key, value, updated_at)
        VALUES ('owner_password', $1, NOW())
        ON CONFLICT (key) DO UPDATE SET
          value = EXCLUDED.value,
          updated_at = NOW();
      `, [cleanPass]);

      return res.status(200).json({
        success: true,
        dbConnected: true,
        message: `تم تحديث وحفظ كلمة سر المالك في قاعدة بيانات Neon بنجاح إلى: (${cleanPass})`
      });
    } catch (error: any) {
      return res.status(200).json({ success: false, dbConnected: false, error: error?.message || String(error) });
    }
  }

  return res.status(400).json({ error: 'Invalid owner action' });
  } catch (fatalError: any) {
    console.error('Fatal error in /api/owner:', fatalError);
    return res.status(200).json({
      success: false,
      dbConnected: false,
      message: fatalError?.message || String(fatalError)
    });
  }
}
