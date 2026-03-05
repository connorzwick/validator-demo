import { useDeviceStore } from '../store/devices.js';

export function StatusBar() {
  const connectionStatus = useDeviceStore((s) => s.connectionStatus);
  const bridgeOnline = useDeviceStore((s) => s.bridgeOnline);

  const statusColor =
    connectionStatus === 'connected' && bridgeOnline
      ? 'bg-emerald-500'
      : connectionStatus === 'connected'
        ? 'bg-amber-500'
        : 'bg-red-500';

  const statusText =
    connectionStatus === 'connected' && bridgeOnline
      ? 'Connected'
      : connectionStatus === 'connected'
        ? 'Bridge Offline'
        : connectionStatus === 'connecting'
          ? 'Connecting...'
          : 'Disconnected';

  return (
    <header className="sticky top-0 z-10 bg-slate-800/95 backdrop-blur border-b border-slate-700 px-4 py-3">
      <div className="flex items-center justify-between max-w-lg mx-auto">
        <h1 className="text-lg font-semibold">Home Control</h1>
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <span className={`w-2 h-2 rounded-full ${statusColor}`} />
          {statusText}
        </div>
      </div>
    </header>
  );
}
