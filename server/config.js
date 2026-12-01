const path = require('path');
const fs = require('fs');
const dns = require('dns');

// Ensure reliable DNS resolution for Neon Cloud endpoints on Windows
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  // Ignore fallback error if in restricted environment
}

// Load .env file automatically
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split(/\r?\n/).forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const idx = trimmed.indexOf('=');
      if (idx > -1) {
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim();
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  });
}

module.exports = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'production',
  JWT_SECRET: process.env.JWT_SECRET || 'mvd_super_secure_jwt_secret_2026',
  JWT_EXPIRES_IN: '7d',
  COOKIE_NAME: 'mvd_admin_token',
  STATIC_DIR: path.join(__dirname, '..'),
  DB_FILE: path.join(__dirname, 'db', 'mvd_store.json'),
  DATABASE_URL: process.env.DATABASE_URL || '',
  BCRYPT_ROUNDS: 10
};

