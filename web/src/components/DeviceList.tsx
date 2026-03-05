import type { DeviceCommand } from '@home-automation/shared';
import { useDeviceStore } from '../store/devices.js';
import { SonosCard } from './SonosCard.js';
import { LutronCard } from './LutronCard.js';

interface Props {
  sendCommand: (cmd: DeviceCommand) => void;
}

export function DeviceList({ sendCommand }: Props) {
  const sonosDevices = useDeviceStore((s) => s.getSonosDevices());
  const lutronDevices = useDeviceStore((s) => s.getLutronDevices());
  const bridgeOnline = useDeviceStore((s) => s.bridgeOnline);

  if (!bridgeOnline) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <svg className="w-12 h-12 mb-3 opacity-50" fill="currentColor" viewBox="0 0 24 24">
          <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
        </svg>
        <p className="text-lg font-medium">Bridge Offline</p>
        <p className="text-sm mt-1">Waiting for home bridge to connect...</p>
      </div>
    );
  }

  const hasDevices = sonosDevices.length > 0 || lutronDevices.length > 0;

  if (!hasDevices) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <svg className="w-12 h-12 mb-3 opacity-50" fill="currentColor" viewBox="0 0 24 24">
          <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5z" />
        </svg>
        <p className="text-lg font-medium">Discovering Devices</p>
        <p className="text-sm mt-1">Scanning your network...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {sonosDevices.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Speakers
          </h2>
          <div className="space-y-3">
            {sonosDevices.map((device) => (
              <SonosCard key={device.id} device={device} sendCommand={sendCommand} />
            ))}
          </div>
        </section>
      )}

      {lutronDevices.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Lights
          </h2>
          <div className="space-y-3">
            {lutronDevices.map((device) => (
              <LutronCard key={device.id} device={device} sendCommand={sendCommand} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
