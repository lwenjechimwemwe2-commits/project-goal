const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');


// Create or update host account
const { createAccountValidators } = require('../middleware/validators');

router.post('/create', auth, createAccountValidators, async (req, res) => {
  // use authenticated user as owner
  const user_id = req.user.id;
  const { organization_name, phone } = req.body;
  try {
    // ensure user exists
    const u = await db.query('SELECT id FROM users WHERE id=$1', [user_id]);
    if (u.rows.length === 0) return res.status(404).json({ error: 'user not found' });

    // upsert host record
    const existing = await db.query('SELECT id FROM hosts WHERE user_id=$1', [user_id]);
    if (existing.rows.length > 0) {
      const id = existing.rows[0].id;
      await db.query('UPDATE hosts SET organization_name=$1, phone=$2 WHERE id=$3', [organization_name, phone, id]);
      // mark user as host
      await db.query('UPDATE users SET is_host=TRUE WHERE id=$1', [user_id]);
      return res.json({ id, updated: true });
    }

    const id = uuidv4();
    await db.query('INSERT INTO hosts(id,user_id,organization_name,phone) VALUES($1,$2,$3,$4)', [id, user_id, organization_name, phone]);
    await db.query('UPDATE users SET is_host=TRUE WHERE id=$1', [user_id]);
    res.json({ id, created: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'account create failed' });
  }
});

// Get account details by user
router.get('/by-user/:user_id', async (req, res) => {
  const { user_id } = req.params;
  try {
    const r = await db.query('SELECT h.id,h.organization_name,h.phone,h.plan,u.email,u.name FROM hosts h JOIN users u ON u.id=h.user_id WHERE h.user_id=$1', [user_id]);
    if (r.rows.length === 0) return res.status(404).json({ error: 'account not found' });
    res.json(r.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'failed' });
  }
});

module.exports = router;
