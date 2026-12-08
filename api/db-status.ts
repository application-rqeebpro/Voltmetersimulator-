import {
  testDatabaseConnection,
  getDatabaseUrl,
  initDatabase,
  testReadWriteDatabase,
  parseRequestBody,
} from './_db.js';

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'POST') {
      const { action } = parseRequestBody(req);
      if (action === 'init') {
        const initResult = await initDatabase();
        return res.status(200).json(initResult);
      }
      if (action === 'test-rw') {
        const rwResult = await testReadWriteDatabase();
        return res.status(200).json(rwResult);
      }
    }

    const status = await testDatabaseConnection();
    const dbUrl = getDatabaseUrl();

    let maskedUrl = 'غير معرف';
    if (dbUrl) {
      try {
        const urlObj = new URL(dbUrl);
        maskedUrl = `${urlObj.protocol}//${urlObj.username ? '***:' : ''}***@${urlObj.host}${urlObj.pathname}`;
      } catch {
        maskedUrl = dbUrl.substring(0, 15) + '...';
      }
    }

    return res.status(200).json({
      ...status,
      maskedDatabaseUrl: maskedUrl,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Error in /api/db-status:', error);
    return res.status(200).json({
      connected: false,
      hasDatabaseUrl: Boolean(getDatabaseUrl()),
      error: error?.message || String(error),
      message: error?.message || String(error),
      timestamp: new Date().toISOString(),
    });
  }
}
