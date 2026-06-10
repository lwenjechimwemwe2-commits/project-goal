const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const requireHost = require('../middleware/requireHost');
const { createQuestionValidators } = require('../middleware/validators');

async function assertTestOwnedByUser(test_id, user_id) {
  const r = await db.query('SELECT id FROM tests WHERE id=$1 AND host_id=$2', [test_id, user_id]);
  return r.rows.length > 0;
}

router.post('/create', auth, requireHost, createQuestionValidators, async (req, res) => {
  const { test_id, prompt, choices, answer } = req.body;
  if (!test_id || !prompt) return res.status(400).json({ error: 'test_id and prompt required' });
  try {
    const owned = await assertTestOwnedByUser(test_id, req.user.id);
    if (!owned) return res.status(403).json({ error: 'not allowed' });
    const id = uuidv4();
    await db.query('INSERT INTO questions(id,test_id,prompt,choices,answer) VALUES($1,$2,$3,$4,$5)', [id, test_id, prompt, JSON.stringify(choices || []), answer || null]);
    res.json({ id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'create failed' });
  }
});

router.get('/by-test/:test_id', async (req, res) => {
  const { test_id } = req.params;
  try {
    const r = await db.query('SELECT id,prompt,choices,answer FROM questions WHERE test_id=$1', [test_id]);
    res.json(r.rows.map(rw => ({ ...rw, choices: rw.choices ? JSON.parse(rw.choices) : [] })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'failed' });
  }
});

router.put('/:id', auth, requireHost, async (req, res) => {
  const { id } = req.params;
  const { prompt, choices, answer } = req.body;
  try {
    // ensure question belongs to a test owned by user
    const q = await db.query('SELECT test_id FROM questions WHERE id=$1', [id]);
    if (q.rows.length === 0) return res.status(404).json({ error: 'not found' });
    const owned = await assertTestOwnedByUser(q.rows[0].test_id, req.user.id);
    if (!owned) return res.status(403).json({ error: 'not allowed' });
    await db.query('UPDATE questions SET prompt=$1, choices=$2, answer=$3 WHERE id=$4', [prompt, JSON.stringify(choices || []), answer || null, id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'update failed' });
  }
});

router.delete('/:id', auth, requireHost, async (req, res) => {
  const { id } = req.params;
  try {
    const q = await db.query('SELECT test_id FROM questions WHERE id=$1', [id]);
    if (q.rows.length === 0) return res.status(404).json({ error: 'not found' });
    const owned = await assertTestOwnedByUser(q.rows[0].test_id, req.user.id);
    if (!owned) return res.status(403).json({ error: 'not allowed' });
    await db.query('DELETE FROM questions WHERE id=$1', [id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'delete failed' });
  }
});

module.exports = router;
