import { createConnection, Socket } from 'net';
import { EventEmitter } from 'events';

/**
 * Lutron Integration Protocol (LIP) client for RadioRA 2.
 * Connects via telnet to the main repeater.
 *
 * Protocol reference:
 *   #OUTPUT,<id>,1,<level>       — set output level (0.00-100.00)
 *   ?OUTPUT,<id>,1               — query output level
 *   ~OUTPUT,<id>,1,<level>       — response: output level
 *   #MONITORING,255,1            — enable monitoring
 */
export class LipClient extends EventEmitter {
  private socket: Socket | null = null;
  private buffer = '';
  private connected = false;
  private loginStep: 'username' | 'password' | 'ready' = 'username';

  constructor(
    private host: string,
    private username = 'lutron',
    private password = 'integration',
  ) {
    super();
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Connection timeout')), 10_000);

      this.socket = createConnection({ host: this.host, port: 23 }, () => {
        console.log(`LIP: Connected to ${this.host}:23`);
      });

      this.socket.setEncoding('utf-8');
      this.loginStep = 'username';

      this.socket.on('data', (data: string) => {
        this.buffer += data;
        const lines = this.buffer.split('\r\n');
        this.buffer = lines.pop() || '';

        for (const line of lines) {
          this.processLine(line.trim(), resolve, clearTimeout.bind(null, timeout));
        }
      });

      this.socket.on('error', (err) => {
        console.error('LIP connection error:', err.message);
        this.connected = false;
        this.emit('error', err);
        reject(err);
      });

      this.socket.on('close', () => {
        this.connected = false;
        this.emit('disconnected');
      });
    });
  }

  private processLine(
    line: string,
    onReady: () => void,
    clearConnTimeout: () => void,
  ): void {
    if (line.includes('login:')) {
      this.socket?.write(this.username + '\r\n');
      this.loginStep = 'password';
      return;
    }

    if (line.includes('password:')) {
      this.socket?.write(this.password + '\r\n');
      this.loginStep = 'ready';
      return;
    }

    if (line.startsWith('GNET>') && !this.connected) {
      this.connected = true;
      clearConnTimeout();
      console.log('LIP: Authenticated, enabling monitoring');
      // Enable output monitoring
      this.send('#MONITORING,255,1');
      onReady();
      this.emit('ready');
      return;
    }

    // Parse output status responses: ~OUTPUT,<id>,1,<level>
    if (line.startsWith('~OUTPUT')) {
      const parts = line.split(',');
      if (parts.length >= 4) {
        const integrationId = parseInt(parts[1], 10);
        const level = parseFloat(parts[3]);
        this.emit('outputChanged', { integrationId, level });
      }
    }
  }

  send(command: string): void {
    if (!this.socket || !this.connected) {
      console.error('LIP: Not connected');
      return;
    }
    this.socket.write(command + '\r\n');
  }

  setOutput(integrationId: number, level: number): void {
    const clamped = Math.max(0, Math.min(100, level)).toFixed(2);
    this.send(`#OUTPUT,${integrationId},1,${clamped}`);
  }

  queryOutput(integrationId: number): void {
    this.send(`?OUTPUT,${integrationId},1`);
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
