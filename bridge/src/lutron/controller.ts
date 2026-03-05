import type { LutronDevice, LutronCommand, LutronState } from '@home-automation/shared';
import { LipClient } from './lip-client.js';
import { LeapClient } from './leap-client.js';
import { EventEmitter } from 'events';

export class LutronController extends EventEmitter {
  private devices = new Map<string, LutronDevice>();
  private lipClient: LipClient | null = null;
  private leapClient: LeapClient | null = null;
  private protocol: 'lip' | 'leap';

  constructor(
    private host: string,
    protocol: string = 'lip',
  ) {
    super();
    this.protocol = protocol === 'leap' ? 'leap' : 'lip';
  }

  async connect(): Promise<void> {
    if (this.protocol === 'lip') {
      this.lipClient = new LipClient(this.host);

      this.lipClient.on('outputChanged', ({ integrationId, level }: { integrationId: number; level: number }) => {
        this.handleOutputChanged(integrationId, level);
      });

      await this.lipClient.connect();
      console.log('Lutron: Connected via LIP');
    } else {
      this.leapClient = new LeapClient(this.host);

      this.leapClient.on('outputChanged', ({ integrationId, level }: { integrationId: number; level: number }) => {
        this.handleOutputChanged(integrationId, level);
      });

      await this.leapClient.connect();
      console.log('Lutron: Connected via LEAP');
    }
  }

  /**
   * Register known devices. In a real deployment, these would come from
   * the Lutron bridge's device list or integration report.
   * For PoC, devices are configured manually.
   */
  registerDevice(integrationId: number, name: string, zone: string, deviceType: LutronDevice['deviceType'] = 'dimmer'): void {
    const id = `lutron-${integrationId}`;
    const device: LutronDevice = {
      type: 'lutron',
      id,
      name,
      integrationId,
      zone,
      deviceType,
      state: { level: 0, on: false },
    };
    this.devices.set(id, device);

    // Query current state
    if (this.lipClient) {
      this.lipClient.queryOutput(integrationId);
    }

    this.emit('deviceDiscovered', device);
  }

  async executeCommand(deviceId: string, command: LutronCommand): Promise<LutronState | null> {
    const device = this.devices.get(deviceId);
    if (!device) {
      console.error(`Lutron device not found: ${deviceId}`);
      return null;
    }

    try {
      switch (command.action) {
        case 'turnOn':
          this.setLevel(device.integrationId, 100);
          device.state = { level: 100, on: true };
          break;
        case 'turnOff':
          this.setLevel(device.integrationId, 0);
          device.state = { level: 0, on: false };
          break;
        case 'setLevel': {
          const level = Math.max(0, Math.min(100, command.level));
          this.setLevel(device.integrationId, level);
          device.state = { level, on: level > 0 };
          break;
        }
      }

      return device.state;
    } catch (err) {
      console.error(`Lutron command failed (${command.action}):`, err);
      return null;
    }
  }

  private setLevel(integrationId: number, level: number): void {
    if (this.lipClient) {
      this.lipClient.setOutput(integrationId, level);
    } else if (this.leapClient) {
      this.leapClient.setOutput(integrationId, level);
    }
  }

  private handleOutputChanged(integrationId: number, level: number): void {
    const id = `lutron-${integrationId}`;
    const device = this.devices.get(id);
    if (device) {
      device.state = { level, on: level > 0 };
      this.emit('stateChanged', { deviceId: id, state: device.state });
    }
  }

  getAllDevices(): LutronDevice[] {
    return Array.from(this.devices.values());
  }

  disconnect(): void {
    this.lipClient?.disconnect();
    this.leapClient?.disconnect();
  }
}
