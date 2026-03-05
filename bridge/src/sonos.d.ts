declare module 'sonos' {
  export class Sonos {
    host: string;
    port: number;
    constructor(host: string, port?: number);
    play(): Promise<boolean>;
    pause(): Promise<boolean>;
    stop(): Promise<boolean>;
    next(): Promise<boolean>;
    previous(): Promise<boolean>;
    getVolume(): Promise<number>;
    setVolume(volume: number): Promise<void>;
    getMuted(): Promise<boolean>;
    setMuted(muted: boolean): Promise<void>;
    getCurrentState(): Promise<string>;
    currentTrack(): Promise<{
      title?: string;
      artist?: string;
      album?: string;
      albumArtURI?: string;
      duration?: number;
      position?: number;
    }>;
    deviceDescription(): Promise<{
      roomName?: string;
      friendlyName?: string;
      modelName?: string;
    }>;
  }

  export function DeviceDiscovery(callback: (device: Sonos) => void): {
    destroy: () => void;
  };
}
