const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const requireHost = require('../middleware/requireHost');
const { requireFields } = require('../middleware/validate');
const crypto = require('crypto');
const { generateSlug } = require('../utils/slugger');

// helper to count free tests for a host
async function countHostTests(hostId) {
  const r = await db.query('SELECT COUNT(*) FROM tests WHERE host_id=$1', [hostId]);
  return parseInt(r.rows[0].count, 10);
}

// create test (host must be authenticated)
const { createTestValidators, submitValidators } = require('../middleware/validators');
router.post('/create', auth, requireHost, createTestValidators, async (req, res) => {
  const host_id = req.user.id;
  const { title, password } = req.body;
  if (!title) return res.status(400).json({ error: 'title required' });
  try {
    const count = await countHostTests(host_id);
    let is_paid = false;
    // enforce two free tests logic
    if (count >= 2) {
      is_paid = true; // requires payment to create (enforce on client/account flow)
    }
    const id = uuidv4();
    await db.query('INSERT INTO tests(id,host_id,title,password,is_paid) VALUES($1,$2,$3,$4,$5)', [id, host_id, title, password || null, is_paid]);
    res.json({ id, is_paid });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'create failed' });
  }
});

// join test
router.post('/join', async (req, res) => {
  const { test_id, password } = req.body;
  if (!test_id) return res.status(400).json({ error: 'test_id required' });
  try {
    const r = await db.query('SELECT password FROM tests WHERE id=$1', [test_id]);
    if (r.rows.length === 0) return res.status(404).json({ error: 'test not found' });
    const t = r.rows[0];
    if (t.password && t.password !== password) return res.status(401).json({ error: 'invalid password' });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'join failed' });
  }
});

// list tests by host
router.get('/by-host/:host_id', async (req, res) => {
  const { host_id } = req.params;
  try {
    const r = await db.query('SELECT id, title, is_paid, is_live, share_slug, created_at FROM tests WHERE host_id=$1 ORDER BY created_at DESC', [host_id]);
    res.json(r.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'failed' });
  }
});

// publish a test (host-only)
router.post('/:test_id/publish', auth, requireHost, async (req, res) => {
  const { test_id } = req.params;
  try {
    // ensure host owns test
    const r = await db.query('SELECT id, share_slug FROM tests WHERE id=$1 AND host_id=$2', [test_id, req.user.id]);
    if (r.rows.length === 0) return res.status(403).json({ error: 'not allowed' });
    let slug = r.rows[0].share_slug;
    if (!slug) {
      // generate friendly slug and ensure uniqueness
      let attempts = 0;
      do {
        slug = generateSlug();
        const exists = await db.query('SELECT id FROM tests WHERE share_slug=$1', [slug]);
        if (exists.rows.length === 0) break;
        attempts++;
      } while (attempts < 5);
      await db.query('UPDATE tests SET share_slug=$1 WHERE id=$2', [slug, test_id]);
    }
    // optional expiry in minutes
    const { expires_minutes } = req.body || {};
    if (expires_minutes && Number(expires_minutes) > 0) {
      const mins = Math.floor(Number(expires_minutes));
      // use make_interval for safe interval arithmetic
      await db.query('UPDATE tests SET is_live=TRUE, share_expires_at = now() + make_interval(mins => $1) WHERE id=$2', [mins, test_id]);
    } else {
      await db.query('UPDATE tests SET is_live=TRUE, share_expires_at = NULL WHERE id=$1', [test_id]);
    }
    res.json({ ok: true, share_slug: slug });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'publish failed' });
  }
});

// unpublish a test (host-only)
router.post('/:test_id/unpublish', auth, requireHost, async (req, res) => {
  const { test_id } = req.params;
  try {
    const r = await db.query('SELECT id FROM tests WHERE id=$1 AND host_id=$2', [test_id, req.user.id]);
    if (r.rows.length === 0) return res.status(403).json({ error: 'not allowed' });
    await db.query('UPDATE tests SET is_live=FALSE WHERE id=$1', [test_id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'unpublish failed' });
  }
});

// public fetch by slug
router.get('/public/test/:slug', async (req, res) => {
  const { slug } = req.params;
  try {
    const r = await db.query('SELECT id,title,is_live,share_expires_at FROM tests WHERE share_slug=$1', [slug]);
    if (r.rows.length === 0) return res.status(404).json({ error: 'not found' });
    const t = r.rows[0];
    if (!t.is_live) return res.status(403).json({ error: 'not live' });
    if (t.share_expires_at && new Date() > new Date(t.share_expires_at)) return res.status(403).json({ error: 'link expired' });
    const q = await db.query('SELECT id,prompt,choices FROM questions WHERE test_id=$1', [t.id]);
    return res.json({ id: t.id, title: t.title, questions: q.rows.map(rw => ({ id: rw.id, prompt: rw.prompt, choices: rw.choices ? JSON.parse(rw.choices) : [] })) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'failed' });
  }
});

// get questions for a test (public, but checks password if set)
router.get('/:test_id/questions', async (req, res) => {
  const { test_id } = req.params;
  const password = req.query.password || null;
  try {
    const r = await db.query('SELECT password FROM tests WHERE id=$1', [test_id]);
    if (r.rows.length === 0) return res.status(404).json({ error: 'test not found' });
    const t = r.rows[0];
    if (t.password && t.password !== password) return res.status(401).json({ error: 'invalid password' });
    const q = await db.query('SELECT id,prompt,choices FROM questions WHERE test_id=$1', [test_id]);
    res.json(q.rows.map(rw => ({ id: rw.id, prompt: rw.prompt, choices: rw.choices ? JSON.parse(rw.choices) : [] })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'failed' });
  }
});

// submit answers for a test (public)
router.post('/:test_id/submit', submitValidators, async (req, res) => {
  const { test_id } = req.params;
  const { participant_name, participant_contact, answers } = req.body; // answers: [{question_id, answer}, ...]
  try {
    // load correct answers
    const q = await db.query('SELECT id, answer FROM questions WHERE test_id=$1', [test_id]);
    const correctMap = new Map(q.rows.map(rw => [rw.id, rw.answer]));
    let score = 0;
    for (const a of answers) {
      const correct = correctMap.get(a.question_id);
      if (correct != null && String(a.answer).trim() === String(correct).trim()) score++;
    }
    const id = uuidv4();
    await db.query('INSERT INTO submissions(id,test_id,participant_name,participant_contact,answers,score) VALUES($1,$2,$3,$4,$5,$6)', [id, test_id, participant_name, participant_contact || null, JSON.stringify(answers), score]);
    res.json({ ok: true, submission_id: id, score });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'submit failed' });
  }
});

// host-only: list submissions for a test
router.get('/:test_id/submissions', auth, requireHost, async (req, res) => {
  const { test_id } = req.params;
  try {
    // ensure host owns test
    const r = await db.query('SELECT id FROM tests WHERE id=$1 AND host_id=$2', [test_id, req.user.id]);
    if (r.rows.length === 0) return res.status(403).json({ error: 'not allowed' });
    const s = await db.query('SELECT id,participant_name,participant_contact,answers,score,created_at FROM submissions WHERE test_id=$1 ORDER BY created_at DESC', [test_id]);
    res.json(s.rows.map(rw => ({ ...rw, answers: rw.answers ? JSON.parse(rw.answers) : [] })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'failed' });
  }
});

module.exports = router;
