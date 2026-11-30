// PostgreSQL connection pool shared by the whole process.
import pg from 'pg';

// Return DATE columns as plain 'YYYY-MM-DD' strings (no time zone shifts).
pg.types.setTypeParser(1082, (value) => value);

const globalForPg = globalThis;

export function getPool() {
  if (!globalForPg.__taskflowPool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL is not defined');
    }
    globalForPg.__taskflowPool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
    });
  }
  return globalForPg.__taskflowPool;
}

// Every query goes through this helper and uses $1, $2... placeholders,
// so user input is always sent as a parameter and never concatenated into SQL.
export async function query(text, params = []) {
  return getPool().query(text, params);
}
