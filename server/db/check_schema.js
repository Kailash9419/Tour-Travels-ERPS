const { Client } = require('pg');
const config = require('../config');

if (!config.DATABASE_URL) {
  console.error('❌ ERROR: DATABASE_URL not found in server/.env');
  process.exit(1);
}

const c = new Client({ connectionString: config.DATABASE_URL, ssl: { rejectUnauthorized: false } });

async function check() {
  await c.connect();
  const tables = await c.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';");
  console.log('Existing tables in Neon:', tables.rows.map(r => r.table_name));

  for (const t of tables.rows.map(r => r.table_name)) {
    const cols = await c.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = '${t}';`);
    console.log(`Table ${t} columns:`, cols.rows.map(r => r.column_name).join(', '));
  }
  await c.end();
}

check().catch(console.error);
