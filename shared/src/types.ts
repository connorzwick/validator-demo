// ── Device Types ──

export type DeviceType = 'sonos' | 'lutron';

export interface SonosDevice {
  type: 'sonos';
  id: string;
  name: string;
  ip: string;
  model: string;
  state: SonosState;
}

export interface SonosState {
  playbackState: 'playing' | 'paused' | 'stopped' | 'transitioning';
  volume: number; // 0-100
  muted: boolean;
  currentTrack?: {
    title: string;
    artist: string;
    album: string;
    albumArtUri?: string;
    duration: number; // seconds
    position: number; // seconds
  };
}

export interface LutronDevice {
  type: 'lutron';
  id: string;
  name: string;
  integrationId: number;
  zone: string;
  deviceType: 'dimmer' | 'switch' | 'shade';
  state: LutronState;
}

export interface LutronState {
  level: number; // 0-100 (brightness or shade position)
  on: boolean;
}

export type Device = SonosDevice | LutronDevice;

// ── Command Types ──

export type SonosCommand =
  | { action: 'play' }
  | { action: 'pause' }
  | { action: 'stop' }
  | { action: 'next' }
  | { action: 'previous' }
  | { action: 'setVolume'; volume: number }
  | { action: 'setMute'; muted: boolean };

export type LutronCommand =
  | { action: 'turnOn' }
  | { action: 'turnOff' }
  | { action: 'setLevel'; level: number };

export type DeviceCommand =
  | { targetType: 'sonos'; deviceId: string; command: SonosCommand }
  | { targetType: 'lutron'; deviceId: string; command: LutronCommand };

// ── Event Types ──

export interface DeviceDiscoveredEvent {
  event: 'deviceDiscovered';
  device: Device;
}

export interface DeviceLostEvent {
  event: 'deviceLost';
  deviceType: DeviceType;
  deviceId: string;
}

export interface DeviceStateChangedEvent {
  event: 'stateChanged';
  deviceType: DeviceType;
  deviceId: string;
  state: SonosState | LutronState;
}

export interface BridgeStatusEvent {
  event: 'bridgeStatus';
  online: boolean;
}

export type DeviceEvent =
  | DeviceDiscoveredEvent
  | DeviceLostEvent
  | DeviceStateChangedEvent
  | BridgeStatusEvent;
