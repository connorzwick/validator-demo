import { StatusBar } from './components/StatusBar.js';
import { DeviceList } from './components/DeviceList.js';
import { useRelay } from './hooks/useRelay.js';

export function App() {
  const { sendCommand } = useRelay();

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <StatusBar />
      <main className="max-w-lg mx-auto px-4 py-4">
        <DeviceList sendCommand={sendCommand} />
      </main>
    </div>
  );
}
