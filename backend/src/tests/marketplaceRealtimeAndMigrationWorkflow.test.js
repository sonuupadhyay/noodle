import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import { io as clientIo } from 'socket.io-client';
import { fileURLToPath } from 'node:url';
import { connectDB } from '../config/db.js';
import { ENV } from '../config/env.js';
import { attachSocketHandlers, notifyOrderChange } from '../utils/socket.js';
import { User, Vendor, Order } from '../models/index.js';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, '../..');

function makeToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role, tokenVersion: user.tokenVersion || 0 },
    ENV.JWT_SECRET,
    { expiresIn: '1h' }
  );
}

function connectSocket(url, token = '') {
  return new Promise((resolve, reject) => {
    const sock = clientIo(url, {
      transports: ['websocket'],
      auth: token ? { token } : undefined,
      reconnection: false
    });
    sock.once('connect', () => resolve(sock));
    sock.once('connect_error', (err) => {
      sock.close();
      reject(err);
    });
  });
}

function joinRoomWithAck(sock, room) {
  return new Promise((resolve) => {
    sock.emit('join_room', room, (ack) => resolve(ack));
  });
}

test('Socket.IO Authentication, Room Isolation & Database Migration Workflow', async (t) => {
  await connectDB();

  const server = http.createServer();
  const io = new Server(server, { cors: { origin: '*' } });
  attachSocketHandlers(io);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const socketUrl = `http://127.0.0.1:${port}`;

  const testPhones = ['9898990001', '9898990002', '9898990003', '9898990004', '9898990005'];
  const cleanupTestOrderNumber = 'NDL-TEST-SOCKET-0001';
  const legacyOrderNumber = 'NDL-TEST-MIGRATION-0001';
  const createdSockets = [];
  let createdBackupFile = null;

  async function cleanup() {
    for (const s of createdSockets) {
      if (s && s.connected) s.disconnect();
    }
    const users = await User.find({ phone: { $in: testPhones } }).select('_id');
    const userIds = users.map((u) => u._id);
    await Order.deleteMany({ orderNumber: { $in: [cleanupTestOrderNumber, legacyOrderNumber] } });
    await Vendor.deleteMany({ user: { $in: userIds } });
    await User.deleteMany({ phone: { $in: testPhones } });
    if (createdBackupFile && fs.existsSync(createdBackupFile)) {
      fs.unlinkSync(createdBackupFile);
    }
  }

  await cleanup();

  let custA, custB, vendorUserA, vendorUserB, vendorA, vendorB, orderA;

  t.after(async () => {
    await cleanup();
    await new Promise((resolve) => io.close(resolve));
    server.close();
    await mongoose.disconnect();
  });

  await t.test('1. Setup isolated customers, vendors, and order in MongoDB', async () => {
    custA = await User.create({ phone: '9898990001', name: 'Customer Alpha', role: 'CUSTOMER', isActive: true, isVerified: true });
    custB = await User.create({ phone: '9898990002', name: 'Customer Beta', role: 'CUSTOMER', isActive: true, isVerified: true });
    vendorUserA = await User.create({ phone: '9898990003', name: 'Owner Alpha', role: 'VENDOR', isActive: true, isVerified: true });
    vendorUserB = await User.create({ phone: '9898990004', name: 'Owner Beta', role: 'VENDOR', isActive: true, isVerified: true });

    vendorA = await Vendor.create({
      user: vendorUserA._id,
      kitchenName: 'Socket Kitchen Alpha',
      ownerName: 'Owner Alpha',
      phone: '9898990003',
      status: 'APPROVED',
      address: { city: 'Indore', state: 'MP', pincode: '452001' }
    });
    vendorB = await Vendor.create({
      user: vendorUserB._id,
      kitchenName: 'Socket Kitchen Beta',
      ownerName: 'Owner Beta',
      phone: '9898990004',
      status: 'APPROVED',
      address: { city: 'Indore', state: 'MP', pincode: '452001' }
    });

    orderA = await Order.create({
      orderNumber: cleanupTestOrderNumber,
      customer: custA._id,
      vendor: vendorA._id,
      deliveryAddress: {
        recipientName: 'Customer Alpha',
        phone: '9898990001',
        street: '101 Ahimsa Road',
        locality: 'Vijay Nagar',
        city: 'Indore',
        pincode: '452010'
      },
      items: [{
        foodItem: new mongoose.Types.ObjectId(),
        name: 'Jain Thali',
        quantity: 1,
        unitPricePaise: 25000,
        totalPricePaise: 25000
      }],
      pricing: { foodSubtotalPaise: 25000, totalPayablePaise: 25000 },
      orderStatus: 'ORDER_PLACED'
    });
  });

  await t.test('2. Socket handshake rejects tampered JWT and guest cannot join private rooms', async () => {
    await assert.rejects(() => connectSocket(socketUrl, 'invalid.jwt.token'));

    const guestSock = await connectSocket(socketUrl);
    createdSockets.push(guestSock);

    const denyOrder = await joinRoomWithAck(guestSock, `order_${orderA._id}`);
    assert.equal(denyOrder.ok, false);

    const denyAdmin = await joinRoomWithAck(guestSock, 'super_admin_room');
    assert.equal(denyAdmin.ok, false);
  });

  await t.test('3. Role-based & ownership room isolation blocks cross-customer and cross-vendor snooping', async () => {
    const sockCustA = await connectSocket(socketUrl, makeToken(custA));
    const sockCustB = await connectSocket(socketUrl, makeToken(custB));
    const sockVendorA = await connectSocket(socketUrl, makeToken(vendorUserA));
    const sockVendorB = await connectSocket(socketUrl, makeToken(vendorUserB));
    createdSockets.push(sockCustA, sockCustB, sockVendorA, sockVendorB);

    // Owner Customer A can join their order room; Customer B cannot
    const allowOrderA = await joinRoomWithAck(sockCustA, `order_${orderA._id}`);
    assert.equal(allowOrderA.ok, true);

    const denyOrderB = await joinRoomWithAck(sockCustB, `order_${orderA._id}`);
    assert.equal(denyOrderB.ok, false);

    // Vendor A can join own order/vendor room; Vendor B cannot join Vendor A or Customer A's order room
    const allowVendorOwn = await joinRoomWithAck(sockVendorA, `vendor_${vendorA._id}`);
    assert.equal(allowVendorOwn.ok, true);

    const denyCrossVendor = await joinRoomWithAck(sockVendorB, `vendor_${vendorA._id}`);
    assert.equal(denyCrossVendor.ok, false);

    const denyVendorOrder = await joinRoomWithAck(sockVendorB, `order_${orderA._id}`);
    assert.equal(denyVendorOrder.ok, false);

    const denyAdminRoom = await joinRoomWithAck(sockCustA, 'super_admin_room');
    assert.equal(denyAdminRoom.ok, false);

    // Scoped notifyOrderChange delivers canonical event to Customer A & Vendor A, and zero leakage to B
    const receivedCustA = [];
    const receivedCustB = [];
    const receivedVendorA = [];
    const receivedVendorB = [];

    sockCustA.on('new-order', (p) => receivedCustA.push(p));
    sockCustB.on('new-order', (p) => receivedCustB.push(p));
    sockVendorA.on('new-order', (p) => receivedVendorA.push(p));
    sockVendorB.on('new-order', (p) => receivedVendorB.push(p));

    notifyOrderChange(orderA, 'order_created');
    await new Promise((r) => setTimeout(r, 150));

    assert.equal(receivedCustA.length, 1);
    assert.equal(receivedVendorA.length, 1);
    assert.equal(receivedCustB.length, 0);
    assert.equal(receivedVendorB.length, 0);
  });

  await t.test('4. Database migration script backs up, migrates legacy railway records, and rolls back cleanly', async () => {
    const db = mongoose.connection.db;
    const legacyAdminUser = await db.collection('users').insertOne({
      phone: '9898990005',
      name: 'Legacy Ops',
      role: 'RAILWAY_OPERATIONS_MANAGER',
      isActive: true,
      isVerified: true,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    const legacyOrderRes = await db.collection('orders').insertOne({
      orderNumber: legacyOrderNumber,
      customer: custA._id,
      vendor: vendorA._id,
      orderStatus: 'ARRIVED_AT_STATION',
      trainNumber: '12952',
      pnrNumber: '1234567890',
      stationCode: 'BPL',
      berthNumber: 'B2-14',
      journeyDate: new Date('2026-12-01T10:00:00Z'),
      deliveryAddress: {
        recipientName: 'Legacy User',
        phone: '9898990001',
        street: 'Street 1',
        locality: 'MP Nagar',
        city: 'Bhopal',
        pincode: '462011'
      },
      items: [],
      pricing: { foodSubtotalPaise: 10000, totalPayablePaise: 10000 },
      createdAt: new Date(),
      updatedAt: new Date()
    });

    const scriptPath = path.join(BACKEND_ROOT, 'src/scripts/migrateRailwayToFoodMarketplace.js');
    const execResult = await execFileAsync(process.execPath, [scriptPath, '--execute'], { cwd: BACKEND_ROOT });
    const match = execResult.stdout.match(/Backup written safely to:\s*(.+)/);
    assert.ok(match && match[1], 'Backup file path must be logged during migration');
    createdBackupFile = match[1].trim();
    assert.ok(fs.existsSync(createdBackupFile));

    const migratedUser = await db.collection('users').findOne({ _id: legacyAdminUser.insertedId });
    assert.equal(migratedUser.role, 'OPERATIONS_MANAGER');

    const migratedOrder = await db.collection('orders').findOne({ _id: legacyOrderRes.insertedId });
    assert.equal(migratedOrder.orderStatus, 'OUT_FOR_DELIVERY');
    assert.equal(migratedOrder.trainNumber, undefined);
    assert.equal(migratedOrder.pnrNumber, undefined);
    assert.equal(migratedOrder.berthNumber, undefined);
    assert.ok(migratedOrder.deliveryDate);

    // Execute rollback and verify original fields are restored accurately
    await execFileAsync(process.execPath, [scriptPath, '--rollback', createdBackupFile], { cwd: BACKEND_ROOT });

    const rolledBackUser = await db.collection('users').findOne({ _id: legacyAdminUser.insertedId });
    assert.equal(rolledBackUser.role, 'RAILWAY_OPERATIONS_MANAGER');

    const rolledBackOrder = await db.collection('orders').findOne({ _id: legacyOrderRes.insertedId });
    assert.equal(rolledBackOrder.orderStatus, 'ARRIVED_AT_STATION');
    assert.equal(rolledBackOrder.trainNumber, '12952');
  });
});
