import { EventEmitter } from 'events';
import tls from 'tls';
import fs from 'fs';

/**
 * Lutron LEAP protocol client for RadioRA 3.
 * Uses TLS with certificate-based authentication.
 *
 * LEAP uses JSON messages over a TLS connection.
 * This is a simplified implementation for the PoC.
 */
export class LeapClient extends EventEmitter {
  private socket: tls.TLSSocket | null = null;
  private buffer = '';
  private connected = false;

  constructor(
    private host: string,
    private certPath?: string,
    private keyPath?: string,
    private caPath?: string,
  ) {
    super();
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('LEAP connection timeout')), 10_000);

      const options: tls.ConnectionOptions = {
        host: this.host,
        port: 8081,
        rejectUnauthorized: false, // Lutron uses self-signed certs
      };

      // Use certificates if provided (from pairing process)
      if (this.certPath && this.keyPath) {
        options.cert = fs.readFileSync(this.certPath);
        options.key = fs.readFileSync(this.keyPath);
      }
      if (this.caPath) {
        options.ca = fs.readFileSync(this.caPath);
      }

      this.socket = tls.connect(options, () => {
        console.log('LEAP: TLS connected');
        this.connected = true;
        clearTimeout(timeout);
        resolve();
        this.emit('ready');
      });

      this.socket.setEncoding('utf-8');

      this.socket.on('data', (data: string) => {
        this.buffer += data;
        // LEAP messages are newline-delimited JSON
        const lines = this.buffer.split('\n');
        this.buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.trim()) {
            try {
              const msg = JSON.parse(line.trim());
              this.handleMessage(msg);
            } catch {
              // Ignore malformed lines
            }
          }
        }
      });

      this.socket.on('error', (err) => {
        console.error('LEAP connection error:', err.message);
        this.connected = false;
        clearTimeout(timeout);
        this.emit('error', err);
        reject(err);
      });

      this.socket.on('close', () => {
        this.connected = false;
        this.emit('disconnected');
      });
    });
  }

  private handleMessage(msg: any): void {
    // Handle zone status updates
    if (msg.Body?.ZoneStatus) {
      const status = msg.Body.ZoneStatus;
      const zone = status.Zone?.href?.match(/\/zone\/(\d+)/)?.[1];
      if (zone) {
        this.emit('outputChanged', {
          integrationId: parseInt(zone, 10),
          level: status.Level ?? 0,
        });
      }
    }

    this.emit('message', msg);
  }

  sendRequest(url: string, body?: any): void {
    if (!this.socket || !this.connected) {
      console.error('LEAP: Not connected');
      return;
    }

    const msg: any = {
      CommuniqueType: 'ReadRequest',
      Header: { Url: url },
    };

    if (body) {
      msg.CommuniqueType = 'UpdateRequest';
      msg.Body = body;
    }

    this.socket.write(JSON.stringify(msg) + '\n');
  }

  setOutput(zoneId: number, level: number): void {
    const clamped = Math.max(0, Math.min(100, level));
    this.sendRequest(`/zone/${zoneId}/commandprocessor`, {
      Command: {
        CommandType: 'GoToLevel',
        Parameter: [{ Type: 'Level', Value: clamped }],
      },
    });
  }

  queryDevices(): void {
    this.sendRequest('/device');
  }

  queryZones(): void {
    this.sendRequest('/zone');
  }

  disconnect(): void {
    this.socket?.destroy();
    this.socket = null;
    this.connected = false;
  }

  get isConnected(): boolean {
    return this.connected;
  }
}
