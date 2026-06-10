-- Users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  name TEXT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  is_host BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT now()
);

-- Hosts (additional host account details)
CREATE TABLE IF NOT EXISTS hosts (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  organization_name TEXT,
  phone TEXT,
  created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tests (
  id UUID PRIMARY KEY,
  host_id UUID REFERENCES users(id),
  title TEXT NOT NULL,
  password TEXT, -- nullable: if set, required to join
  is_paid BOOLEAN DEFAULT FALSE,
  is_live BOOLEAN DEFAULT FALSE,
  share_slug TEXT UNIQUE,
  share_expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT now()
);

ALTER TABLE tests ADD COLUMN IF NOT EXISTS is_live BOOLEAN DEFAULT FALSE;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS share_slug TEXT;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS share_expires_at TIMESTAMP;
CREATE UNIQUE INDEX IF NOT EXISTS tests_share_slug_idx ON tests(share_slug) WHERE share_slug IS NOT NULL;

CREATE TABLE IF NOT EXISTS questions (
  id UUID PRIMARY KEY,
  test_id UUID REFERENCES tests(id),
  prompt TEXT,
  choices JSONB,
  answer TEXT
);

-- Submissions (participants' answers and scores)
CREATE TABLE IF NOT EXISTS submissions (
  id UUID PRIMARY KEY,
  test_id UUID REFERENCES tests(id) ON DELETE CASCADE,
  participant_name TEXT,
  participant_contact TEXT,
  answers JSONB,
  score INTEGER,
  created_at TIMESTAMP DEFAULT now()
);
