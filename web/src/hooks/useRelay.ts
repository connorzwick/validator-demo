import { useEffect, useRef, useCallback } from 'react';
import { v4 as uuid } from 'uuid';
import type { RelayMessage, DeviceCommand } from '@home-automation/shared';
import { useDeviceStore } from '../store/devices.js';

const RELAY_URL = import.meta.env.VITE_RELAY_URL || 'ws://localhost:3001';

export function useRelay() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout>>();

  const {
    setConnectionStatus,
    setBridgeOnline,
    upsertDevice,
    removeDevice,
    updateDeviceState,
    syncDevices,
  } = useDeviceStore();

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    setConnectionStatus('connecting');
    const ws = new WebSocket(RELAY_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnectionStatus('connected');
      // Authenticate as web client
      ws.send(JSON.stringify({
        id: uuid(),
        type: 'auth',
        source: 'web',
        payload: { role: 'web' },
      }));
    };

    ws.onmessage = (event) => {
      try {
        const msg: RelayMessage = JSON.parse(event.data);
        handleMessage(msg);
      } catch {
        // Ignore malformed messages
      }
    };

    ws.onclose = () => {
      setConnectionStatus('disconnected');
      wsRef.current = null;
      // Reconnect after 3 seconds
      reconnectTimer.current = setTimeout(connect, 3000);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [setConnectionStatus, setBridgeOnline, upsertDevice, removeDevice, updateDeviceState, syncDevices]);

  const handleMessage = useCallback((msg: RelayMessage) => {
    switch (msg.type) {
      case 'event':
        switch (msg.payload.event) {
          case 'deviceDiscovered':
            upsertDevice(msg.payload.device);
            break;
          case 'deviceLost':
            removeDevice(msg.payload.deviceId);
            break;
          case 'stateChanged':
            updateDeviceState(msg.payload.deviceId, msg.payload.state);
            break;
          case 'bridgeStatus':
            setBridgeOnline(msg.payload.online);
            break;
        }
        break;

      case 'stateSync':
        syncDevices(msg.payload.devices);
        break;
    }
  }, [upsertDevice, removeDevice, updateDeviceState, setBridgeOnline, syncDevices]);

  const sendCommand = useCallback((command: DeviceCommand) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        id: uuid(),
        type: 'command',
        source: 'web',
        payload: command,
      }));
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  return { sendCommand };
}
