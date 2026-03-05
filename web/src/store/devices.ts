import { create } from 'zustand';
import type { Device, SonosDevice, LutronDevice, SonosState, LutronState } from '@home-automation/shared';

interface DeviceStore {
  devices: Map<string, Device>;
  bridgeOnline: boolean;
  connectionStatus: 'connecting' | 'connected' | 'disconnected';

  setConnectionStatus: (status: DeviceStore['connectionStatus']) => void;
  setBridgeOnline: (online: boolean) => void;
  upsertDevice: (device: Device) => void;
  removeDevice: (deviceId: string) => void;
  updateDeviceState: (deviceId: string, state: SonosState | LutronState) => void;
  syncDevices: (devices: Device[]) => void;
  getSonosDevices: () => SonosDevice[];
  getLutronDevices: () => LutronDevice[];
}

export const useDeviceStore = create<DeviceStore>((set, get) => ({
  devices: new Map(),
  bridgeOnline: false,
  connectionStatus: 'connecting',

  setConnectionStatus: (status) => set({ connectionStatus: status }),

  setBridgeOnline: (online) => set({ bridgeOnline: online }),

  upsertDevice: (device) =>
    set((state) => {
      const devices = new Map(state.devices);
      devices.set(device.id, device);
      return { devices };
    }),

  removeDevice: (deviceId) =>
    set((state) => {
      const devices = new Map(state.devices);
      devices.delete(deviceId);
      return { devices };
    }),

  updateDeviceState: (deviceId, newState) =>
    set((state) => {
      const devices = new Map(state.devices);
      const device = devices.get(deviceId);
      if (device) {
        devices.set(deviceId, { ...device, state: newState } as Device);
      }
      return { devices };
    }),

  syncDevices: (deviceList) =>
    set(() => {
      const devices = new Map<string, Device>();
      for (const d of deviceList) {
        devices.set(d.id, d);
      }
      return { devices };
    }),

  getSonosDevices: () => {
    const all = Array.from(get().devices.values());
    return all.filter((d): d is SonosDevice => d.type === 'sonos');
  },

  getLutronDevices: () => {
    const all = Array.from(get().devices.values());
    return all.filter((d): d is LutronDevice => d.type === 'lutron');
  },
}));
