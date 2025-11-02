const bcrypt = require('bcrypt');
const { Pool } = require('pg');

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:Siddhi@8027@db.wxfbnfcexduhdqucozmn.supabase.co:5432/postgres';

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

async function setupDatabase() {
  try {
    console.log('\n🔄 Setting up Supabase database...\n');

    // Create users table
    console.log('Creating users table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    console.log('✅ Users table created');

    // Create resumes table
    console.log('Creating resumes table...');
    await pool.query(`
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
    `);
    console.log('✅ Resumes table created');

    // Create indexes
    console.log('Creating indexes...');
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_resumes_first_name ON resumes (first_name);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_resumes_last_name ON resumes (last_name);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_resumes_user_id ON resumes (user_id);
    `);
    console.log('✅ Indexes created');

    // Create admin user
    console.log('\nCreating admin user...');
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    await pool.query(`
      INSERT INTO users (email, password, first_name, last_name, role)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (email) DO NOTHING
    `, ['admin@resume.com', hashedPassword, 'Admin', 'User', 'admin']);
    
    console.log('✅ Admin user created');
    
    console.log('\n🎉 Database setup complete!\n');
    console.log('📧 Admin Email: admin@resume.com');
    console.log('🔒 Admin Password: admin123');
    console.log('\n✅ You can now deploy to Vercel!\n');
    
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error setting up database:', error.message);
    console.error('\nFull error:', error);
    await pool.end();
    process.exit(1);
  }
}

setupDatabase();
