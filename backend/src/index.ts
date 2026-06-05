import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { rateLimit } from 'express-rate-limit';

import { db } from './config/database.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authMiddleware } from './middleware/auth.js';
import { logger } from './utils/logger.js';
import { startRealtimeJobs } from './services/realtimeService.js';

// Routes
import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import alertRoutes from './routes/alerts.js';
import outbreakRoutes from './routes/outbreaks.js';
import casesRoutes from './routes/cases.js';
import nlpRoutes from './routes/nlp.js';
import predictionRoutes from './routes/predictions.js';
import weatherRoutes from './routes/weather.js';
import stateRoutes from './routes/states.js';
import reportRoutes from './routes/reports.js';
import userRoutes from './routes/users.js';

const app = express();
const httpServer = createServer(app);

// ─── WebSocket Server ─────────────────────────────────────────
export const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

wss.on('connection', (ws, req) => {
  logger.info(`WS client connected from ${req.socket.remoteAddress}`);
  ws.send(JSON.stringify({ type: 'connected', message: 'EpiWatch Real-Time Feed Active' }));

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());
      if (msg.type === 'ping') ws.send(JSON.stringify({ type: 'pong' }));
      if (msg.type === 'subscribe') {
        (ws as any).subscriptions = msg.channels || [];
      }
    } catch {}
  });

  ws.on('close', () => logger.info('WS client disconnected'));
});

// ─── Middleware ────────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined', { stream: { write: (msg) => logger.info(msg.trim()) } }));

app.use(rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
}));

// ─── Routes ───────────────────────────────────────────────────
app.get('/health', (_, res) => res.json({
  status: 'ok',
  version: '1.0.0',
  timestamp: new Date().toISOString(),
  uptime: process.uptime(),
}));

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', authMiddleware, dashboardRoutes);
app.use('/api/alerts', authMiddleware, alertRoutes);
app.use('/api/outbreaks', authMiddleware, outbreakRoutes);
app.use('/api/cases', authMiddleware, casesRoutes);
app.use('/api/nlp', authMiddleware, nlpRoutes);
app.use('/api/predictions', authMiddleware, predictionRoutes);
app.use('/api/weather', authMiddleware, weatherRoutes);
app.use('/api/states', authMiddleware, stateRoutes);
app.use('/api/reports', authMiddleware, reportRoutes);
app.use('/api/users', authMiddleware, userRoutes);

app.use('*', (_, res) => res.status(404).json({ error: 'Route not found' }));
app.use(errorHandler);

// ─── Start ────────────────────────────────────────────────────
const PORT = Number(process.env.PORT) || 3001;

async function start() {
  try {
    // Skip DB test for startup, handle per-request
    logger.info('✅ Server startup - DB test skipped for faster boot (lazy connection)');

    httpServer.listen(PORT, () => {
      logger.info(`🚀 EpiWatch API running on port ${PORT}`);
      logger.info(`🔌 WebSocket server ready at ws://localhost:${PORT}/ws`);
    });

    startRealtimeJobs();
    logger.info('⏰ Realtime jobs started');
  } catch (err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();

export { app };
