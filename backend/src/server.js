import http from 'http';
import { Server } from 'socket.io';
import app from './app.js';
import { connectDB } from './config/db.js';
import { ENV } from './config/env.js';
import { logger } from './utils/logger.js';
import { initSocket } from './utils/socket.js';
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

  server.listen(ENV.PORT, () => {
    logger.info(`=======================================================`);
    logger.info(`🚀 NOODLE BACKEND RUNNING ON PORT ${ENV.PORT}`);
    logger.info(`🌿 Tagline: "${ENV.TAGLINE}"`);
    logger.info(`🍽️  Mode: Jain & Satvik Food Delivery Marketplace`);
    logger.info(`🌐 Health: http://localhost:${ENV.PORT}/health`);
    logger.info(`=======================================================`);
  });
}

start();


