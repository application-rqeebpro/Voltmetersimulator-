export interface UnifiedPoolClient {
  query(text: string, values?: any[]): Promise<{ rows: any[]; rowCount?: number | null }>;
  release(): void;
}

export interface UnifiedPool {
  query(text: string, values?: any[]): Promise<{ rows: any[]; rowCount?: number | null }>;
  connect(): Promise<UnifiedPoolClient>;
  on(event: string, listener: (...args: any[]) => void): any;
}

let pool: UnifiedPool | null = null;
let initPromise: Promise<void> | null = null;

export function getDatabaseUrl(): string | undefined {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.SUPABASE_DB_URL
  );
}

function isNeonDatabaseUrl(connectionString: string): boolean {
  return connectionString.toLowerCase().includes('neon.tech');
}

export function parseRequestBody(req: any): Record<string, any> {
  if (!req || !req.body) return {};
  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof req.body === 'object' ? req.body : {};
}

export async function getPool(): Promise<UnifiedPool | null> {
  const connectionString = getDatabaseUrl();
  if (!connectionString) {
    return null;
  }

  if (!pool) {
    try {
      if (isNeonDatabaseUrl(connectionString)) {
        const neonMod: any = await import('@neondatabase/serverless');
        const NeonPool = neonMod.Pool || neonMod.default?.Pool;
        const neonConfig = neonMod.neonConfig || neonMod.default?.neonConfig;
        try {
          const wsMod: any = await import('ws');
          const wsImpl = wsMod.default || wsMod;
          if (neonConfig && !neonConfig.webSocketConstructor && wsImpl) {
            neonConfig.webSocketConstructor = wsImpl;
          }
        } catch {
          // WebSocket fallback not required when global WebSocket exists
        }

        if (!NeonPool) return null;
        pool = new NeonPool({
          connectionString,
          ssl: true,
          max: 10,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 10000,
        }) as unknown as UnifiedPool;
      } else {
        const pgMod: any = await import('pg');
        const PgPool = pgMod.Pool || pgMod.default?.Pool;
        if (!PgPool) return null;

        const isLocalhost =
          connectionString.includes('localhost') ||
          connectionString.includes('127.0.0.1');

        pool = new PgPool({
          connectionString,
          ssl: isLocalhost ? false : { rejectUnauthorized: false },
          max: 10,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 10000,
        }) as unknown as UnifiedPool;
      }

      pool.on('error', (err: any) => {
        console.error('Unexpected error on idle PostgreSQL client:', err);
      });
    } catch (err) {
      console.error('Failed to initialize PostgreSQL pool:', err);
      pool = null;
      return null;
    }
  }

  return pool;
}

export async function initDatabase(): Promise<{ success: boolean; message: string; tables?: string[] }> {
  const p = await getPool();
  if (!p) {
    return {
      success: false,
      message: 'متغير البيئة DATABASE_URL غير متوفر في الخادم',
    };
  }

  if (!initPromise) {
    initPromise = (async () => {
      let client: UnifiedPoolClient | null = null;
      try {
        client = await p.connect();

        // 1. Users table (حسابات الطلاب والمهندسين)
        await client.query(`
          CREATE TABLE IF NOT EXISTS users (
            id VARCHAR(64) PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            phone VARCHAR(50) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            university VARCHAR(255) NOT NULL,
            academic_year INT DEFAULT 1,
            is_academy_subscriber BOOLEAN DEFAULT FALSE,
            is_activated BOOLEAN DEFAULT FALSE,
            role VARCHAR(32) DEFAULT 'student',
            expires_at VARCHAR(64),
            access_duration VARCHAR(64),
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
          )
        `);

        const userMigrations = [
          `ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(32) DEFAULT 'student'`,
          `ALTER TABLE users ADD COLUMN IF NOT EXISTS expires_at VARCHAR(64)`,
          `ALTER TABLE users ADD COLUMN IF NOT EXISTS access_duration VARCHAR(64)`,
          `ALTER TABLE users ADD COLUMN IF NOT EXISTS is_academy_subscriber BOOLEAN DEFAULT FALSE`,
          `ALTER TABLE users ADD COLUMN IF NOT EXISTS is_activated BOOLEAN DEFAULT FALSE`,
          `ALTER TABLE users ADD COLUMN IF NOT EXISTS university VARCHAR(255) DEFAULT 'جامعة صنعاء'`,
          `ALTER TABLE users ADD COLUMN IF NOT EXISTS academic_year INT DEFAULT 1`,
          `CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone)`,
        ];
        for (const sql of userMigrations) {
          await client.query(sql).catch(() => {});
        }

        // 2. Access requests table (طلبات الدخول والاشتراك المرسلة من أي هاتف)
        await client.query(`
          CREATE TABLE IF NOT EXISTS access_requests (
            id VARCHAR(64) PRIMARY KEY,
            phone VARCHAR(50) NOT NULL,
            name VARCHAR(255) NOT NULL,
            university VARCHAR(255) NOT NULL,
            academic_year INT DEFAULT 1,
            is_academy_subscriber BOOLEAN DEFAULT FALSE,
            status VARCHAR(32) DEFAULT 'pending',
            device_info TEXT,
            notes TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
          )
        `);

        const reqMigrations = [
          `ALTER TABLE access_requests ADD COLUMN IF NOT EXISTS status VARCHAR(32) DEFAULT 'pending'`,
          `ALTER TABLE access_requests ADD COLUMN IF NOT EXISTS device_info TEXT`,
          `ALTER TABLE access_requests ADD COLUMN IF NOT EXISTS notes TEXT`,
          `ALTER TABLE access_requests ADD COLUMN IF NOT EXISTS is_academy_subscriber BOOLEAN DEFAULT FALSE`,
          `ALTER TABLE access_requests ADD COLUMN IF NOT EXISTS university VARCHAR(255) DEFAULT 'جامعة صنعاء'`,
          `ALTER TABLE access_requests ADD COLUMN IF NOT EXISTS academic_year INT DEFAULT 1`,
          `CREATE INDEX IF NOT EXISTS idx_access_requests_phone ON access_requests(phone)`,
          `CREATE INDEX IF NOT EXISTS idx_access_requests_status ON access_requests(status)`,
        ];
        for (const sql of reqMigrations) {
          await client.query(sql).catch(() => {});
        }

        // 3. System settings table (إعدادات النظام وكلمة سر المالك)
        await client.query(`
          CREATE TABLE IF NOT EXISTS system_settings (
            key VARCHAR(64) PRIMARY KEY,
            value TEXT NOT NULL,
            updated_at TIMESTAMPTZ DEFAULT NOW()
          )
        `);

        await client.query(`
          INSERT INTO system_settings (key, value, updated_at)
          VALUES ('owner_password', '785500075', NOW())
          ON CONFLICT (key) DO NOTHING
        `);
      } catch (err) {
        initPromise = null;
        throw err;
      } finally {
        if (client) {
          try {
            client.release();
          } catch {}
        }
      }
    })();
  }

  try {
    await initPromise;
    return {
      success: true,
      message: 'تم التحقق من الجداول وتحديث الهيكل بنجاح في قاعدة البيانات',
      tables: ['users', 'access_requests', 'system_settings'],
    };
  } catch (error: any) {
    initPromise = null;
    return {
      success: false,
      message: `فشل تهيئة جداول قاعدة البيانات: ${error?.message || String(error)}`,
    };
  }
}

export async function testDatabaseConnection() {
  const p = await getPool();
  if (!p) {
    return {
      connected: false,
      hasDatabaseUrl: Boolean(getDatabaseUrl()),
      message: 'متغير DATABASE_URL غير معرف حالياً في بيئة التشغيل',
    };
  }

  const startTime = Date.now();
  try {
    const initRes = await initDatabase();
    if (!initRes.success) {
      return {
        connected: false,
        hasDatabaseUrl: true,
        error: initRes.message,
        message: initRes.message,
      };
    }

    const result = await p.query(`
      SELECT 
        NOW() AS server_time,
        current_database() AS database_name,
        version() AS pg_version,
        (SELECT COUNT(*) FROM users) AS total_users,
        (SELECT COUNT(*) FROM users WHERE is_activated = true) AS activated_users,
        (SELECT COUNT(*) FROM access_requests) AS total_requests,
        (SELECT COUNT(*) FROM access_requests WHERE status = 'pending') AS pending_requests
    `);

    const latency = Date.now() - startTime;
    const row = result.rows[0] || {};

    return {
      connected: true,
      hasDatabaseUrl: true,
      latencyMs: latency,
      databaseName: row.database_name,
      pgVersion: row.pg_version,
      stats: {
        totalUsers: parseInt(row.total_users || '0', 10),
        activatedUsers: parseInt(row.activated_users || '0', 10),
        totalRequests: parseInt(row.total_requests || '0', 10),
        pendingRequests: parseInt(row.pending_requests || '0', 10),
      },
      initResult: initRes,
      message: `تم الاتصال بنجاح بقاعدة البيانات (${row.database_name}) بزمن استجابة ${latency}ms`,
    };
  } catch (error: any) {
    return {
      connected: false,
      hasDatabaseUrl: true,
      error: error?.message || String(error),
      message: `تعذر الاتصال بقاعدة البيانات: ${error?.message || String(error)}`,
    };
  }
}

export async function testReadWriteDatabase() {
  const p = await getPool();
  if (!p) {
    return {
      success: false,
      connected: false,
      message: 'DATABASE_URL غير متوفر لاختبار الكتابة والقراءة',
    };
  }

  const testKey = `_rw_test_${Date.now()}`;
  const testVal = `rw_verify_${Math.random().toString(36).substring(2, 9)}`;

  const writeStart = Date.now();
  try {
    const initRes = await initDatabase();
    if (!initRes.success) {
      return {
        success: false,
        connected: false,
        error: initRes.message,
        message: initRes.message,
      };
    }

    await p.query(
      `INSERT INTO system_settings (key, value, updated_at) VALUES ($1, $2, NOW()) 
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [testKey, testVal]
    );
    const writeLatency = Date.now() - writeStart;

    const readStart = Date.now();
    const readRes = await p.query(`SELECT value, updated_at FROM system_settings WHERE key = $1`, [testKey]);
    const readLatency = Date.now() - readStart;

    await p.query(`DELETE FROM system_settings WHERE key = $1`, [testKey]);

    const readBackVal = readRes.rows.length > 0 ? readRes.rows[0].value : null;
    const matched = readBackVal === testVal;

    return {
      success: matched,
      connected: true,
      writeLatencyMs: writeLatency,
      readLatencyMs: readLatency,
      totalRoundTripMs: writeLatency + readLatency,
      testKey,
      matched,
      message: matched
        ? `✅ نجح اختبار الكتابة والقراءة الحقيقي! زمن الكتابة: ${writeLatency}ms، زمن القراءة: ${readLatency}ms`
        : `⚠️ تمت الكتابة لكن القيمة المقروءة لم تطابق القيمة المكتوبة.`,
    };
  } catch (err: any) {
    return {
      success: false,
      connected: false,
      error: err?.message || String(err),
      message: `❌ فشل اختبار الكتابة والقراءة: ${err?.message || String(err)}`,
    };
  }
}

export default async function handler(_req: any, res: any) {
  const result = await testDatabaseConnection();
  return res.status(200).json(result);
}
