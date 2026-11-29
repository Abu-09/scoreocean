import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import rateLimit from 'express-rate-limit';
import path from 'path';

import { prisma } from './lib/prisma';
import { registerSocketHandlers } from './socket';
import { errorHandler } from './middleware/error-handler';
import { authRouter } from './routes/auth';
import { tournamentRouter } from './routes/tournaments';
import { auctionRouter } from './routes/auctions';
import { playerRouter } from './routes/players';
import { teamRouter } from './routes/teams';
import { categoryRouter } from './routes/categories';
import { analyticsRouter } from './routes/analytics';
import { publicRouter } from './routes/public';
import { profileRouter } from './routes/profiles';
import { queueRouter } from './routes/queue';

const app = express();
const httpServer = createServer(app);

// ─── Socket.IO ───────────────────────────────────────────────────────────────
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

// Static uploads
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/tournaments', tournamentRouter);
app.use('/api/auctions', auctionRouter);
app.use('/api/players', playerRouter);
app.use('/api/teams', teamRouter);
app.use('/api/categories', categoryRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/public', publicRouter);
app.use('/api/profiles', profileRouter);
app.use('/api/queue', queueRouter);

// Root — API info
app.get('/', (_req, res) => {
  res.json({
    name: 'Score Ocean API',
    version: '1.0.0',
    status: 'running',
    docs: '/health',
    api: '/api',
    endpoints: [
      'POST /api/auth/register',
      'POST /api/auth/login',
      'GET  /api/auth/me',
      'GET  /api/tournaments',
      'GET  /api/auctions',
      'GET  /api/public/auction/:code',
    ],
  });
});

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler (must be last)
app.use(errorHandler);

// ─── Socket Handlers ─────────────────────────────────────────────────────────
registerSocketHandlers(io);

// ─── Start ───────────────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT || '4000', 10);

async function main() {
  await prisma.$connect();
  console.log('✅ Database connected');

  httpServer.listen(PORT, () => {
    console.log(`🚀 Score Ocean Server running on http://localhost:${PORT}`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

export { io };
