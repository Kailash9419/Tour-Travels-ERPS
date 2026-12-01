const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

let databaseUrl = process.env.DATABASE_URL;

const envPath = path.join(__dirname, '..', '.env');
if (!databaseUrl && fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  const match = envContent.match(/DATABASE_URL=([^\r\n]+)/);
  if (match) databaseUrl = match[1].trim();
}

if (!databaseUrl) {
  console.error('\n❌ ERROR: DATABASE_URL not found in server/.env');
  process.exit(1);
}

const sqlPath = path.join(__dirname, 'neon_setup.sql');
const sqlQuery = fs.readFileSync(sqlPath, 'utf8');

const client = new Client({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false }
});

async function runMigration() {
  console.log('\n📡 Connecting to Neon Cloud PostgreSQL Database...');
  try {
    await client.connect();
    console.log('✅ Connected successfully to Neon cloud!');

    console.log('⏳ Creating tables and inserting seed data into Neon...');
    await client.query(sqlQuery);

    console.log('\n======================================================');
    console.log('🎉 SUCCESS! Neon Database fully migrated and seeded!');
    console.log('======================================================');
    console.log('Tables populated in Neon:');
    console.log('  ✓ users (Admin roles & bcrypt pre-hashed passwords)');
    console.log('  ✓ vehicles (Fleet & RTO compliance)');
    console.log('  ✓ drivers (Mountain pilots)');
    console.log('  ✓ routes (Outstation & pilgrimage corridors)');
    console.log('  ✓ bookings (Trips master)');
    console.log('  ✓ enquiries (Customer leads)');
    console.log('======================================================\n');
  } catch (err) {
    console.error('\n❌ Migration failed:', err.message);
  } finally {
    await client.end();
  }
}

runMigration();
