import type { SonosCommand, SonosState } from '@home-automation/shared';
import type { SonosDiscovery } from './discovery.js';

export class SonosController {
  constructor(private discovery: SonosDiscovery) {}

  async executeCommand(deviceId: string, command: SonosCommand): Promise<SonosState | null> {
    const entry = this.discovery.getDevice(deviceId);
    if (!entry) {
      console.error(`Sonos device not found: ${deviceId}`);
      return null;
    }

    const device = entry.device;

    try {
      switch (command.action) {
        case 'play':
          await device.play();
          break;
        case 'pause':
          await device.pause();
          break;
        case 'stop':
          await device.stop();
          break;
        case 'next':
          await device.next();
          break;
        case 'previous':
          await device.previous();
          break;
        case 'setVolume':
          await device.setVolume(Math.max(0, Math.min(100, command.volume)));
          break;
        case 'setMute':
          await device.setMuted(command.muted);
          break;
      }

      // Return updated state after command
      return await this.discovery.fetchState(device);
    } catch (err) {
      console.error(`Sonos command failed (${command.action}):`, err);
      return null;
    }
  }
}
