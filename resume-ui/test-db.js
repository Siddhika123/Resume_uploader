// Test Supabase connection
const { Pool } = require('pg');
require('dotenv').config({ path: '.env.local' });

console.log('Connection string:', process.env.DATABASE_URL);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Supabase pooler might not need SSL
  ssl: false
});

async function testConnection() {
  try {
    console.log('Testing Supabase connection...');
    const result = await pool.query('SELECT NOW()');
    console.log('✅ Connection successful!');
    console.log('Current time:', result.rows[0].now);
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Connection failed:');
    console.error('Error:', error.message);
    console.error('Code:', error.code);
    await pool.end();
    process.exit(1);
  }
}

testConnection();
