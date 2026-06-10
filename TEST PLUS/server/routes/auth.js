const express = require('express');
const router = express.Router();
const db = require('../db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const JWT_SECRET = process.env.JWT_SECRET || 'secret';

const { registerValidators, loginValidators } = require('../middleware/validators');

router.post('/register', registerValidators, async (req, res) => {
  const { name, email, password, is_host } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email+password required' });
  const hash = await bcrypt.hash(password, 10);
  const id = uuidv4();
  try {
      await db.query('INSERT INTO users(id,name,email,password_hash,is_host) VALUES($1,$2,$3,$4,$5)', [id, name, email, hash, !!is_host]);
      // if registering as host, create a hosts record placeholder
      if (is_host) {
        try {
          const hid = uuidv4();
          await db.query('INSERT INTO hosts(id,user_id,organization_name,phone,plan,payment_number) VALUES($1,$2,$3,$4,$5,$6)', [hid, id, null, null, 'free', null]);
        } catch (hostErr) {
          console.warn('failed to create host row', hostErr && hostErr.message);
        }
      }
      const token = jwt.sign({ id, email }, JWT_SECRET);
      res.json({ token });
  } catch (err) {
      console.error(err);
      if (process.env.NODE_ENV === 'production') return res.status(500).json({ error: 'registration failed' });
      return res.status(500).json({ error: 'registration failed', detail: err.message });
  }
});

router.post('/login', loginValidators, async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email+password required' });
  try {
    const result = await db.query('SELECT id, password_hash FROM users WHERE email=$1', [email]);
    if (result.rows.length === 0) return res.status(401).json({ error: 'invalid credentials' });
    const user = result.rows[0];
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'invalid credentials' });
    const token = jwt.sign({ id: user.id, email }, JWT_SECRET);
    res.json({ token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'login failed' });
  }
});

module.exports = router;
