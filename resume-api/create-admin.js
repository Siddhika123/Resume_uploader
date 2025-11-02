const bcrypt = require('bcrypt');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: 'postgresql://postgres:postgres@localhost:5432/resumesdb'
});

async function createAdmin() {
  try {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    await pool.query(
      'INSERT INTO users (email, password, first_name, last_name, role) VALUES ($1, $2, $3, $4, $5)',
      ['admin@resume.com', hashedPassword, 'Admin', 'User', 'admin']
    );
    
    console.log('\n✅ Admin user created successfully!');
    console.log('\n📧 Email: admin@resume.com');
    console.log('🔒 Password: admin123');
    console.log('\nYou can now log in with these credentials.\n');
    
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('Error creating admin user:', error.message);
    await pool.end();
    process.exit(1);
  }
}

createAdmin();
