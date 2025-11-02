// Serverless-friendly Postgres connection
// Uses connection pooling with pg.Pool but singleton pattern to reuse across invocations
import pg from 'pg';
const { Pool } = pg;

let pool;

function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      // Serverless-friendly settings  
      max: 1, // Limit concurrent connections per lambda instance
      idleTimeoutMillis: 10000, // Reduce idle timeout
      connectionTimeoutMillis: 10000,
      // SSL is handled by the connection string for Supabase pooler
      ssl: process.env.DATABASE_URL?.includes('supabase') ? {
        rejectUnauthorized: false
      } : false
    });
    
    // Handle pool errors to prevent crashing
    pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
      // Reset pool on error
      pool = null;
    });
  }
  return pool;
}

const db = {
  query: async (text, params) => {
    try {
      const client = getPool();
      return await client.query(text, params);
    } catch (error) {
      // If query fails, reset pool and retry once
      console.error('Database query error:', error.message);
      pool = null;
      const client = getPool();
      return await client.query(text, params);
    }
  },
};

export default db;
