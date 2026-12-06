const { connectDatabase } = require('../backend/config/db');
const app = require('../backend/app');

let connectionPromise;

module.exports = async function handler(req, res) {
  const route = (req.url || '/').split('?')[0];
  if (route.startsWith('/api/')) {
    if (!connectionPromise) {
      connectionPromise = connectDatabase().catch((error) => {
        connectionPromise = undefined;
        console.error(`Database connection failed: ${error.message}`);
        throw error;
      });
    }
    try {
      await connectionPromise;
    } catch {
      return res.status(503).json({ success: false, message: 'Database is unavailable. Check the Vercel DATABASE_URL environment variable.' });
    }
  }
  return app(req, res);
};