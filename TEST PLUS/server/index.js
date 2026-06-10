const express = require('express');
const cors = require('cors');
require('dotenv').config();
const path = require('path');

const authRoutes = require('./routes/auth');
const testsRoutes = require('./routes/tests');
const accountsRoutes = require('./routes/accounts');
const questionsRoutes = require('./routes/questions');

const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();
app.use(cors());
app.use(express.json());
app.use(helmet());
// basic rate limiter: 60 requests per minute per IP
app.use(rateLimit({ windowMs: 60 * 1000, max: 60 }));

// serve static frontend from project root
app.use(express.static(path.join(__dirname, '..')));

app.use('/auth', authRoutes);
app.use('/tests', testsRoutes);
app.use('/accounts', accountsRoutes);
app.use('/questions', questionsRoutes);

app.get('/', (req, res) => res.json({ ok: true }));

// optional: run SQL migrations at startup when RUN_MIGRATIONS=true
if (process.env.RUN_MIGRATIONS === 'true') {
	const fs = require('fs');
	const db = require('./db');
	const sql = fs.readFileSync(path.join(__dirname, 'migrations', 'init.sql'), 'utf8');
	// split on semicolons, naive but works for our simple migration file
	const parts = sql.split(/;\s*\n/).map(s => s.trim()).filter(Boolean);
	(async () => {
		try {
			for (const p of parts) {
				if (p.startsWith('--')) continue;
				await db.query(p);
			}
			console.log('Migrations applied');
		} catch (err) {
			console.error('Migration error', err);
		}
	})();
}

const port = process.env.PORT || 4000;
if (require.main === module) {
	app.listen(port, () => console.log(`Server listening on ${port}`));
}

module.exports = app;
