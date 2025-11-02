-- Users table for authentication
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user', -- 'user' or 'admin'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Resumes table with user association and profile information
CREATE TABLE IF NOT EXISTS resumes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  current_title TEXT,
  current_description TEXT,
  current_company TEXT,
  education TEXT,
  file_url TEXT, -- S3 URL for the resume file
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_resumes_first_name ON resumes (first_name);
CREATE INDEX IF NOT EXISTS idx_resumes_last_name ON resumes (last_name);
CREATE INDEX IF NOT EXISTS idx_resumes_user_id ON resumes (user_id);
