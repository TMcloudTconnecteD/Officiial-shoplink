// server.js
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import cors from 'cors';
import mongoose from 'mongoose';
import connectDB from './config/db.js';

import userRoutes from './routes/userRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import shopRoutes from './routes/shopRoutes.js';
import mallRoutes from './routes/mallRoutes.js';
import productRoutes from './routes/productRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import mpesaRoutes from './routes/mpesaRoutes.js';
import paynectaRoutes from './routes/paynectaRoutes.js';
import cropRoutes from './routes/cropRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import riderRoutes from './routes/riderRoutes.js';
import sellerRoutes from './routes/sellerRoutes.js';
import marketingRoutes from './routes/marketingRoutes.js';
import { startCartNudgeWorker } from './controllers/marketingController.js';
import { startRiderSuspensionCleanupWorker } from './controllers/riderController.js';
import { apiRateLimiter } from './middlewares/rateLimiters.js';
import { startNotificationCleanupWorker } from './services/notificationBadgeService.js';

dotenv.config();
const port = process.env.PORT || 8000;

// Configure Cloudinary centrally so routes do not need to re-configure
import { v2 as cloudinary } from 'cloudinary';
if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  console.log('Cloudinary configured.');
} else {
  console.warn('Cloudinary not fully configured - missing env vars.');
}

const app = express();
if (process.env.NODE_ENV === 'production') {
  const configuredProxyHops = Number(process.env.TRUST_PROXY_HOPS || 1);
  app.set(
    'trust proxy',
    Number.isInteger(configuredProxyHops) && configuredProxyHops > 0 ? configuredProxyHops : 1
  );
}

// Ensure uploads directory exists at startup (safety for multer)
import fs from 'fs';
const uploadsDir = path.join(process.cwd(), 'uploads');
try {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
    console.log('Created uploads directory at', uploadsDir);
  }
} catch (e) {
  console.warn('Could not create uploads directory at startup', e.message);
}

// Add CORS middleware
const localDevelopmentOrigins = [
  'http://localhost:8000',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
];
const envOrigins = process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',').map(s => s.trim()) : [];
const defaultOrigins = process.env.NODE_ENV === 'production' ? [] : localDevelopmentOrigins;
const allowedOrigins = [...new Set([...defaultOrigins, ...envOrigins])];
if (process.env.NODE_ENV === 'production' && !envOrigins.length && process.env.ALLOW_ALL_ORIGINS !== 'true') {
  console.error('ALLOWED_ORIGINS must contain the production frontend origin(s).');
}

const corsOptions = {
  origin: function (origin, cb) {
    if (!origin) return cb(null, true);
    if (process.env.ALLOW_ALL_ORIGINS === 'true') {
      console.warn('CORS: ALLOW_ALL_ORIGINS is enabled — allowing any origin for this run');
      return cb(null, true);
    }
    if (allowedOrigins.indexOf(origin) !== -1) return cb(null, true);
    console.warn(`CORS blocked request from origin: ${origin}`);
    return cb(null, false);
  },
  credentials: true,
};

app.use(cors(corsOptions));

// Prevent CDN/Edge caching of API endpoints. Some CDNs (e.g. Cloudflare, Render)
// may cache responses for paths that look static — explicitly disable caching
// for all /api/* responses so clients always get fresh data.
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0, s-maxage=0');
  next();
});
app.use('/api', apiRateLimiter);

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} -> ${req.method} ${req.path}`);
  next();
});

app.use(express.json({
  limit: '1mb',
  verify: (req, res, buffer) => {
    if (req.originalUrl === '/api/payments/paynecta/webhook') {
      req.rawBody = Buffer.from(buffer);
    }
  },
}));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

app.use('/api/users', userRoutes);
app.use('/api/category', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/shops', shopRoutes);
app.use('/api/malls', mallRoutes);
app.use("/api/orders", orderRoutes);
app.use('/api/payments/paynecta', paynectaRoutes);
app.use('/api/payments', mpesaRoutes);
app.use('/api/crops', cropRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/riders', riderRoutes);
app.use('/api/sellers', sellerRoutes);
app.use('/api/marketing', marketingRoutes);

// Health check endpoint for smoke tests
app.get('/api/health', (req, res) => {
  const cloudinaryConfigured = Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
  const mongoConfigured = Boolean(process.env.MONGO_URI);
  res.json({
    status: 'ok',
    cloudinaryConfigured,
    mongoConfigured,
    mongoConnected: mongoose.connection.readyState === 1,
    env: process.env.NODE_ENV || 'development',
  });
});

// Debug PDF endpoint: quick way to confirm backend origin is serving PDFs
app.get('/api/debug/receipt-test', (req, res) => {
  try {
    // import PDFDocument locally to avoid increasing startup cost for all processes
    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument();
    // identify origin for caching/debugging tools
    res.setHeader('X-Receipt-Source', 'debug-origin');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename=debug-receipt.pdf');

    doc.pipe(res);
    doc.fontSize(14).text('Debug Receipt - Backend is reachable', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Timestamp: ${new Date().toISOString()}`);
    doc.end();
  } catch (err) {
    console.error('Debug receipt error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/config/paypal", (req, res) => {
  const kesToUsdRate = Number(process.env.PAYPAL_KES_TO_USD_RATE || 0.0077);
  if (!Number.isFinite(kesToUsdRate) || kesToUsdRate <= 0) {
    return res.status(500).json({ message: "PayPal KES-to-USD conversion rate is misconfigured." });
  }
  res.send({
    clientId: process.env.PAYPAL_CLIENT_ID,
    kesToUsdRate,
    serverVerificationReady: Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET),
  });
});

const __dirname = path.resolve();
app.use('/uploads', express.static(path.join(__dirname + '/uploads')));

const startServer = async () => {
  const requiredEnvs = ['MONGO_URI', 'JWT_SECRET'];
  const missing = requiredEnvs.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  await connectDB();
  app.listen(port, '0.0.0.0', () => {
    console.log(`server is running on port: ${port}`);
    startCartNudgeWorker();
    startRiderSuspensionCleanupWorker();
    startNotificationCleanupWorker();
  });
};

startServer().catch((error) => {
  console.error('Server startup failed:', error.message);
  process.exitCode = 1;
});
