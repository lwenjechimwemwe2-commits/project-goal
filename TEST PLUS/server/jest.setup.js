// Run migrations before tests if DATABASE_URL is provided
const fs = require('fs');
const path = require('path');
const db = require('./db');

module.exports = async () => {
  if (!process.env.DATABASE_URL) {
    console.warn('DATABASE_URL not set; integration tests will fail if they require DB');
    return;
  }
  try {
    const sql = fs.readFileSync(path.join(__dirname, 'migrations', 'init.sql'), 'utf8');
    const parts = sql.split(/;\s*\n/).map(s => s.trim()).filter(Boolean);
    for (const p of parts) {
      if (p.startsWith('--')) continue;
      await db.query(p);
    }
    console.log('Migrations applied (jest.setup)');
  } catch (err) {
    console.error('Migration error (jest.setup)', err && err.message);
  }
};
