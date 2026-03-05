import { useCallback } from 'react';
import type { SonosDevice, DeviceCommand } from '@home-automation/shared';

interface Props {
  device: SonosDevice;
  sendCommand: (cmd: DeviceCommand) => void;
}

export function SonosCard({ device, sendCommand }: Props) {
  const { state } = device;
  const isPlaying = state.playbackState === 'playing';

  const send = useCallback(
    (action: string, extra?: Record<string, any>) => {
      sendCommand({
        targetType: 'sonos',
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
          <p className="text-xs text-slate-400">{device.model}</p>
        </div>
        <span className="text-xs px-2 py-0.5 rounded bg-blue-900/50 text-blue-300">Sonos</span>
      </div>

      {state.currentTrack?.title && (
        <div className="text-sm text-slate-300 truncate">
          {state.currentTrack.title}
          {state.currentTrack.artist && (
            <span className="text-slate-500"> — {state.currentTrack.artist}</span>
          )}
        </div>
      )}

      {/* Playback controls */}
      <div className="flex items-center justify-center gap-4">
        <button
          onClick={() => send('previous')}
          className="p-2 rounded-lg hover:bg-slate-700 active:bg-slate-600 transition-colors"
          aria-label="Previous"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
          </svg>
        </button>

        <button
          onClick={() => send(isPlaying ? 'pause' : 'play')}
          className="p-3 rounded-full bg-white text-slate-900 hover:bg-slate-200 active:bg-slate-300 transition-colors"
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
            </svg>
          ) : (
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>

        <button
          onClick={() => send('next')}
          className="p-2 rounded-lg hover:bg-slate-700 active:bg-slate-600 transition-colors"
          aria-label="Next"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
          </svg>
        </button>
      </div>

      {/* Volume slider */}
      <div className="flex items-center gap-3">
        <svg className="w-4 h-4 text-slate-400 shrink-0" fill="currentColor" viewBox="0 0 24 24">
          <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z" />
        </svg>
        <input
          type="range"
          min="0"
          max="100"
          value={state.volume}
          onChange={(e) => send('setVolume', { volume: Number(e.target.value) })}
          className="flex-1 accent-blue-500 h-1"
        />
        <span className="text-xs text-slate-400 w-8 text-right">{state.volume}</span>
      </div>
    </div>
  );
}
