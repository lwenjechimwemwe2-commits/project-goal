const db = require('../db');

module.exports = async function requireHost(req, res, next) {
  const userId = req.user && req.user.id;
  if (!userId) return res.status(401).json({ error: 'not authenticated' });
  try {
    const r = await db.query('SELECT id FROM hosts WHERE user_id=$1', [userId]);
    if (r.rows.length === 0) return res.status(403).json({ error: 'host account required' });
    req.host = r.rows[0];
    return next();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'server error' });
  }
};
