import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { Relay } from './relay.js';

const PORT = parseInt(process.env.PORT || '3001', 10);

const app = express();
const httpServer = createServer(app);
const relay = new Relay();

// Health check
app.get('/health', (_req, res) => {
  const status = relay.getStatus();
  res.json({ ok: true, ...status });
});

// WebSocket server
const wss = new WebSocketServer({ server: httpServer });

wss.on('connection', (ws) => {
  const id = relay.addConnection(ws);
  console.log(`New connection: ${id}`);
});

httpServer.listen(PORT, () => {
  console.log(`Relay server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`WebSocket: ws://localhost:${PORT}`);
});
