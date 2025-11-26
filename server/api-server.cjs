/**
 * API Server
 * Handles authentication and API key management
 * Runs on port 3001 (separate from main app server)
 */

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { initDatabase } = require('./database.cjs');

const app = express();
const PORT = process.env.API_PORT || 3001;

// Initialize database
initDatabase();

// Middleware
app.use(cors({
  origin: ['http://localhost:5176', 'http://localhost:5175', 'http://localhost:5174', 'http://localhost:5173'],
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// Routes
app.use('/api/auth', require('./routes/auth.cjs'));
app.use('/api/keys', require('./routes/apiKeys.cjs'));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'API server is running' });
});

// Error handling
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`🔐 API Server running on port ${PORT}`);
  console.log(`   Auth endpoints: http://localhost:${PORT}/api/auth/*`);
  console.log(`   Keys endpoints: http://localhost:${PORT}/api/keys/*`);
});
