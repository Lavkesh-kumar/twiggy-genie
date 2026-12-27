require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { isConnectionError, isPoolTimeoutError, pool } = require('./db/client');

const { authenticate } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const evalRoutes = require('./routes/eval');
const restaurantRoutes = require('./routes/restaurants');
const { router: cartRouter } = require('./routes/cart');
const orderRoutes = require('./routes/orders');
const agentRoutes = require('./routes/agent');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'twiggy-backend', timestamp: new Date().toISOString() }));

app.use('/api/auth', authRoutes);
app.use('/api/eval', evalRoutes);
app.use('/api/restaurants', authenticate, restaurantRoutes);
app.use('/api/cart', authenticate, cartRouter);
app.use('/api/orders', authenticate, orderRoutes);
app.use('/agent', agentRoutes);

app.get('/api/auth/me', authenticate, (req, res) => res.json({ success: true, data: req.user }));

app.use((err, _req, res, _next) => {
  if (isPoolTimeoutError(err)) {
    console.error('Database connection pool is saturated:', {
      total: pool.totalCount,
      idle: pool.idleCount,
      waiting: pool.waitingCount,
    });
    return res.status(503).json({ success: false, error: 'Database is busy. Please retry shortly.' });
  }

  console.error('Unhandled error:', err);
  if (isConnectionError(err)) {
    return res.status(503).json({ success: false, error: 'Database unavailable. Check your Neon DATABASE_URL and confirm the Neon project is active.' });
  }
  res.status(500).json({ success: false, error: 'Internal server error' });
});

app.listen(PORT, '0.0.0.0', () => console.log(`🚀 Twiggy Backend running on http://0.0.0.0:${PORT}`));
