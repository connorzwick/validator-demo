import WebSocket from 'ws';
import { v4 as uuid } from 'uuid';
import type { RelayMessage, CommandMessage, Device } from '@home-automation/shared';

export class RelayConnection {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private onCommand: ((msg: CommandMessage) => void) | null = null;

  constructor(
    private relayUrl: string,
    private secret: string,
  ) {}

  onCommandReceived(cb: (msg: CommandMessage) => void): void {
    this.onCommand = cb;
  }

  connect(): void {
    console.log(`Connecting to relay: ${this.relayUrl}`);

    this.ws = new WebSocket(this.relayUrl);

    this.ws.on('open', () => {
      console.log('Connected to relay server');
      this.authenticate();
    });

    this.ws.on('message', (data) => {
      try {
        const msg: RelayMessage = JSON.parse(data.toString());
        if (msg.type === 'command' && this.onCommand) {
          this.onCommand(msg as CommandMessage);
        }
      } catch (err) {
        console.error('Error parsing relay message:', err);
      }
    });

    this.ws.on('close', () => {
      console.log('Disconnected from relay, reconnecting in 5s...');
      this.scheduleReconnect();
    });

    this.ws.on('error', (err) => {
      console.error('Relay connection error:', err.message);
    });
  }

  private authenticate(): void {
    this.send({
      id: uuid(),
      type: 'auth',
      source: 'bridge',
      payload: { role: 'bridge', secret: this.secret },
    });
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 5000);
  }

  sendEvent(payload: any): void {
    this.send({
      id: uuid(),
      type: 'event',
      source: 'bridge',
      payload,
    });
  }

  sendStateSync(devices: Device[]): void {
    this.send({
      id: uuid(),
      type: 'stateSync',
      source: 'bridge',
      payload: { devices },
    });
  }

  private send(msg: RelayMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }
    this.ws?.close();
  }
}
