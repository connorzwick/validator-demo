import { DeviceDiscovery, Sonos } from 'sonos';
import type { SonosDevice, SonosState } from '@home-automation/shared';

export interface SonosDeviceEntry {
  device: Sonos;
  info: SonosDevice;
}

export class SonosDiscovery {
  private devices = new Map<string, SonosDeviceEntry>();
  private onDeviceFound: ((device: SonosDevice) => void) | null = null;
  private onDeviceLost: ((deviceId: string) => void) | null = null;
  private discoveryInstance: any = null;
  private pollInterval: ReturnType<typeof setInterval> | null = null;

  onFound(cb: (device: SonosDevice) => void): void {
    this.onDeviceFound = cb;
  }

  onLost(cb: (deviceId: string) => void): void {
    this.onDeviceLost = cb;
  }

  start(): void {
    console.log('Starting Sonos discovery...');

    this.discoveryInstance = DeviceDiscovery((device: any) => {
      this.handleDiscoveredDevice(device);
    });

    // Re-scan periodically to catch new devices
    this.pollInterval = setInterval(() => {
      this.refreshDevices();
    }, 30_000);
  }

  stop(): void {
    if (this.discoveryInstance?.destroy) {
      this.discoveryInstance.destroy();
    }
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
    }
  }

  getDevice(id: string): SonosDeviceEntry | undefined {
    return this.devices.get(id);
  }

  getAllDevices(): SonosDevice[] {
    return Array.from(this.devices.values()).map((e) => e.info);
  }

  private async handleDiscoveredDevice(sonosDevice: any): Promise<void> {
    try {
      const host = sonosDevice.host;
      const id = `sonos-${host.replace(/\./g, '-')}`;

      if (this.devices.has(id)) return;

      const desc = await sonosDevice.deviceDescription();
      const state = await this.fetchState(sonosDevice);

      const device: SonosDevice = {
        type: 'sonos',
        id,
        name: desc.roomName || desc.friendlyName || host,
        ip: host,
        model: desc.modelName || 'Unknown',
        state,
      };

      const entry: SonosDeviceEntry = { device: sonosDevice, info: device };
      this.devices.set(id, entry);

      console.log(`Sonos found: ${device.name} (${device.ip})`);
      this.onDeviceFound?.(device);
    } catch (err) {
      console.error('Error processing Sonos device:', err);
    }
  }

  async fetchState(sonosDevice: Sonos): Promise<SonosState> {
    try {
      const [transportState, volume, muted, track] = await Promise.all([
        sonosDevice.getCurrentState().catch(() => 'stopped'),
        sonosDevice.getVolume().catch(() => 0),
        sonosDevice.getMuted().catch(() => false),
        sonosDevice.currentTrack().catch(() => null),
      ]);

      const stateMap: Record<string, SonosState['playbackState']> = {
        playing: 'playing',
        paused: 'paused',
        stopped: 'stopped',
        transitioning: 'transitioning',
      };

      return {
        playbackState: stateMap[transportState as string] || 'stopped',
        volume: typeof volume === 'number' ? volume : 0,
        muted: Boolean(muted),
        currentTrack: track
          ? {
              title: track.title || '',
              artist: track.artist || '',
              album: track.album || '',
              albumArtUri: track.albumArtURI || undefined,
              duration: track.duration || 0,
              position: track.position || 0,
            }
          : undefined,
      };
    } catch {
      return { playbackState: 'stopped', volume: 0, muted: false };
    }
  }

  private async refreshDevices(): Promise<void> {
    // Verify existing devices are still reachable
    for (const [id, entry] of this.devices) {
      try {
        await entry.device.getVolume();
      } catch {
        console.log(`Sonos lost: ${entry.info.name}`);
        this.devices.delete(id);
        this.onDeviceLost?.(id);
      }
    }
  }
}
