require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { ensureSeedData } = require('../prisma/seed');

const authRoutes = require('./routes/auth');
const cabRoutes = require('./routes/cabs');
const driverRoutes = require('./routes/drivers');
const bookingRoutes = require('./routes/bookings');
const paymentRoutes = require('./routes/payments');
const feedbackRoutes = require('./routes/feedback');
const notificationRoutes = require('./routes/notifications');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      // Also allow *.vercel.app previews if FRONTEND_URL is set
      if (origin.endsWith('.vercel.app')) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'uber-cab-backend', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/cabs', cabRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

async function start() {
  try {
    await ensureSeedData();
  } catch (err) {
    console.warn('Seed skipped or failed (check DATABASE_URL):', err.message);
  }

  app.listen(PORT, () => {
    console.log(`CAB Booking System Backend listening on port ${PORT}`);
  });
}

start();
