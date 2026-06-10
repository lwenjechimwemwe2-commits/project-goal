const fs = require('fs');
const path = require('path');
const db = require('../db');

(async () => {
  try {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'migrations', 'init.sql'), 'utf8');
    const parts = sql.split(/;\s*\n/).map(s => s.trim()).filter(Boolean);
    for (const p of parts) {
      if (p.startsWith('--')) continue;
      await db.query(p);
    }
    console.log('Migrations applied');
    process.exit(0);
  } catch (err) {
    console.error('Migration error', err);
    process.exit(1);
  }
})();
