const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const config = require('./config');

// Initialize Express App
const app = express();

// Middleware
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check API
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Maa Varahi Darshan Travels API'
  });
});

// Mount API Routes
app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/public', require('./routes/public'));
app.use('/api/v1/admin', require('./routes/admin'));

// Serve Static Frontend
app.use(express.static(config.STATIC_DIR));

// Fallback to index.html for Single-Page Navigation
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Endpoint not found' });
  }
  res.sendFile(path.join(config.STATIC_DIR, 'index.html'));
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error. Please try again later.'
  });
});

// Start Server
if (require.main === module) {
  app.listen(config.PORT, () => {
    console.log(`====================================================`);
    console.log(`🚀 MVD Travels Full-Stack Engine Running!`);
    console.log(`📡 URL: http://localhost:${config.PORT}`);
    console.log(`⚙️  Admin Credentials:`);
    console.log(`   - Super Admin: kundan@mvdtravels.com (Kundan@MVD2026!)`);
    console.log(`   - Ops Lead:    manish@mvdtravels.com (Manish@MVD2026!)`);
    console.log(`   - Dispatcher:  dispatch@mvdtravels.com (Dispatch@MVD2026!)`);
    console.log(`====================================================`);
  });
}

module.exports = app;
