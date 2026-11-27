import http from 'http';
import { Server } from 'socket.io';
import app from './app.js';
import { connectDB } from './config/db.js';
import { ENV } from './config/env.js';
import { logger } from './utils/logger.js';
import { initSocket } from './utils/socket.js';
import { trainDelayMonitor } from './services/trainDelayMonitor.js';
import { ensureSuperAdmin } from './services/adminService.js';

const server = http.createServer(app);

// Socket.IO Server Configuration
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

initSocket(io);

io.on('connection', (socket) => {
  logger.info(`Socket client connected: ${socket.id}`);

  // Role / Room subscription
  socket.on('join_room', (room) => {
    socket.join(room);
    logger.info(`Socket ${socket.id} joined room: ${room}`);
  });

  socket.on('disconnect', () => {
    logger.info(`Socket client disconnected: ${socket.id}`);
  });
});

export { io };

// Start Server
async function start() {
  await connectDB();
  await ensureSuperAdmin();

  server.listen(ENV.PORT, '0.0.0.0', () => {
    logger.info(`=======================================================`);
    logger.info(`🚀 PAVITRA JAIN MEALS BACKEND RUNNING ON PORT ${ENV.PORT}`);
    logger.info(`🌿 Tagline: "${ENV.TAGLINE}"`);
    logger.info(`🚂 Roundpay Railway Adapter: ${ENV.ROUNDPAY_MOCK_MODE ? 'ACTIVE (MOCK DEV MODE)' : 'LIVE'}`);
    logger.info(`🌐 Health: http://localhost:${ENV.PORT}/health`);
    logger.info(`=======================================================`);
  });

  // Background monitor: Poll active train statuses every 10 minutes (guarded by quota circuit breaker)
  setInterval(async () => {
    try {
      await trainDelayMonitor.checkActiveOrderTrains();
    } catch (e) {
      logger.error(`Background train delay monitor error: ${e.message}`);
    }
  }, 10 * 60 * 1000);
}

start();


