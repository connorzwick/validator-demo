import { useCallback } from 'react';
import type { LutronDevice, DeviceCommand } from '@home-automation/shared';

interface Props {
  device: LutronDevice;
  sendCommand: (cmd: DeviceCommand) => void;
}

export function LutronCard({ device, sendCommand }: Props) {
  const { state } = device;

  const send = useCallback(
    (action: string, extra?: Record<string, any>) => {
      sendCommand({
        targetType: 'lutron',
        deviceId: device.id,
        command: { action, ...extra } as any,
      });
    },
    [device.id, sendCommand],
  );

  return (
    <div className="bg-slate-800 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-medium">{device.name}</h3>
          <p className="text-xs text-slate-400">{device.zone}</p>
        </div>
        <span className="text-xs px-2 py-0.5 rounded bg-amber-900/50 text-amber-300">
          {device.deviceType === 'shade' ? 'Shade' : 'Light'}
        </span>
      </div>

      {/* On/Off toggle */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-300">
          {state.on ? 'On' : 'Off'}
          {state.on && device.deviceType === 'dimmer' && ` — ${state.level}%`}
        </span>
        <button
          onClick={() => send(state.on ? 'turnOff' : 'turnOn')}
          className={`relative w-12 h-7 rounded-full transition-colors ${
            state.on ? 'bg-amber-500' : 'bg-slate-600'
          }`}
          aria-label={state.on ? 'Turn off' : 'Turn on'}
        >
          <span
            className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform ${
              state.on ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {/* Brightness slider (dimmers only) */}
      {device.deviceType === 'dimmer' && (
        <div className="flex items-center gap-3">
          <svg className="w-4 h-4 text-slate-400 shrink-0" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1z" />
          </svg>
          <input
            type="range"
            min="0"
            max="100"
            value={state.level}
            onChange={(e) => send('setLevel', { level: Number(e.target.value) })}
            className="flex-1 accent-amber-500 h-1"
          />
          <span className="text-xs text-slate-400 w-8 text-right">{state.level}%</span>
        </div>
      )}
    </div>
  );
}
