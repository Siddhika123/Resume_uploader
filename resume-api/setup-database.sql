-- Complete Database Setup for Supabase
-- Copy and paste this entire file into Supabase SQL Editor

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create resumes table
CREATE TABLE IF NOT EXISTS resumes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  current_title TEXT,
  current_description TEXT,
  current_company TEXT,
  education TEXT,
  file_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_resumes_first_name ON resumes (first_name);
CREATE INDEX IF NOT EXISTS idx_resumes_last_name ON resumes (last_name);
CREATE INDEX IF NOT EXISTS idx_resumes_user_id ON resumes (user_id);

-- Create admin user
-- Email: admin@resume.com
-- Password: admin123
INSERT INTO users (email, password, first_name, last_name, role)
VALUES (
  'admin@resume.com',
  '$2b$10$rYWZg0V0VGXJKGQq5vXxc.WvN3qKZ0mLHZ9JZqF7qS.3Xk2z8K3Oi',
  'Admin',
  'User',
  'admin'
)
ON CONFLICT (email) DO NOTHING;

-- Verify setup
SELECT 'Database setup complete!' AS status;
SELECT * FROM users WHERE role = 'admin';
