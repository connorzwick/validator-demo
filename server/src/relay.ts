import { WebSocket } from 'ws';
import { v4 as uuid } from 'uuid';
import type { RelayMessage, StateSyncMessage } from '@home-automation/shared';
import { validateBridgeSecret } from './auth.js';

interface ClientConnection {
  ws: WebSocket;
  id: string;
  role: 'bridge' | 'web';
  authenticated: boolean;
}

export class Relay {
  private connections = new Map<string, ClientConnection>();
  private lastStateSync: StateSyncMessage | null = null;

  addConnection(ws: WebSocket): string {
    const id = uuid();
    const conn: ClientConnection = { ws, id, role: 'web', authenticated: false };
    this.connections.set(id, conn);

    ws.on('message', (data) => {
      try {
        const msg: RelayMessage = JSON.parse(data.toString());
        this.handleMessage(id, msg);
      } catch {
        this.sendError(ws, 'PARSE_ERROR', 'Invalid JSON message');
      }
    });

    ws.on('close', () => {
      const conn = this.connections.get(id);
      if (conn?.role === 'bridge') {
        this.broadcastToWeb({
          id: uuid(),
          type: 'event',
          source: 'bridge',
          payload: { event: 'bridgeStatus', online: false },
        });
      }
      this.connections.delete(id);
    });

    return id;
  }

  private handleMessage(connId: string, msg: RelayMessage): void {
    const conn = this.connections.get(connId);
    if (!conn) return;

    if (msg.type === 'auth') {
      this.handleAuth(conn, msg);
      return;
    }

    if (!conn.authenticated && conn.role === 'bridge') {
      this.sendError(conn.ws, 'AUTH_REQUIRED', 'Bridge must authenticate first');
      return;
    }

    switch (msg.type) {
      case 'command':
        // Forward commands from web clients to the bridge
        this.forwardToBridge(msg);
        break;

      case 'event':
        // Forward events from bridge to all web clients
        if (conn.role === 'bridge') {
          this.broadcastToWeb(msg);
        }
        break;

      case 'stateSync':
        // Cache and forward state sync from bridge to web clients
        if (conn.role === 'bridge') {
          this.lastStateSync = msg as StateSyncMessage;
          this.broadcastToWeb(msg);
        }
        break;
    }
  }

  private handleAuth(conn: ClientConnection, msg: RelayMessage): void {
    if (msg.type !== 'auth') return;

    if (msg.payload.role === 'bridge') {
      if (msg.payload.secret && validateBridgeSecret(msg.payload.secret)) {
        conn.role = 'bridge';
        conn.authenticated = true;
        console.log(`Bridge authenticated: ${conn.id}`);

        // Notify web clients that bridge is online
        this.broadcastToWeb({
          id: uuid(),
          type: 'event',
          source: 'bridge',
          payload: { event: 'bridgeStatus', online: true },
        });
      } else {
        this.sendError(conn.ws, 'AUTH_FAILED', 'Invalid bridge secret');
        conn.ws.close(4001, 'Authentication failed');
      }
    } else if (msg.payload.role === 'web') {
      conn.role = 'web';
      conn.authenticated = true;
      console.log(`Web client connected: ${conn.id}`);

      // Send cached state to new web client
      if (this.lastStateSync) {
        conn.ws.send(JSON.stringify(this.lastStateSync));
      }

      // Notify if bridge is online
      const bridgeOnline = this.hasBridge();
      conn.ws.send(JSON.stringify({
        id: uuid(),
        type: 'event',
        source: 'bridge',
        payload: { event: 'bridgeStatus', online: bridgeOnline },
      }));
    }
  }

  private forwardToBridge(msg: RelayMessage): void {
    for (const conn of this.connections.values()) {
      if (conn.role === 'bridge' && conn.authenticated && conn.ws.readyState === WebSocket.OPEN) {
        conn.ws.send(JSON.stringify(msg));
        return;
      }
    }
    // No bridge connected — could send error back to sender
  }

  private broadcastToWeb(msg: RelayMessage): void {
    for (const conn of this.connections.values()) {
      if (conn.role === 'web' && conn.ws.readyState === WebSocket.OPEN) {
        conn.ws.send(JSON.stringify(msg));
      }
    }
  }

  private hasBridge(): boolean {
    for (const conn of this.connections.values()) {
      if (conn.role === 'bridge' && conn.authenticated && conn.ws.readyState === WebSocket.OPEN) {
        return true;
      }
    }
    return false;
  }

  private sendError(ws: WebSocket, code: string, message: string): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        id: uuid(),
        type: 'error',
        source: 'server',
        payload: { code, message },
      }));
    }
  }

  getStatus() {
    let bridges = 0;
    let webClients = 0;
    for (const conn of this.connections.values()) {
      if (conn.role === 'bridge' && conn.authenticated) bridges++;
      if (conn.role === 'web') webClients++;
    }
    return { bridges, webClients, totalConnections: this.connections.size };
  }
}
