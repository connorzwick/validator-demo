import 'dotenv/config';
import { v4 as uuid } from 'uuid';
import type { CommandMessage, Device } from '@home-automation/shared';
import { SonosDiscovery } from './sonos/discovery.js';
import { SonosController } from './sonos/controller.js';
import { LutronController } from './lutron/controller.js';
import { RelayConnection } from './relay-connection.js';

const RELAY_URL = process.env.RELAY_URL || 'ws://localhost:3001';
const BRIDGE_SECRET = process.env.BRIDGE_SECRET || 'dev-secret';
const LUTRON_HOST = process.env.LUTRON_HOST || '';
const LUTRON_PROTOCOL = process.env.LUTRON_PROTOCOL || 'lip';

// State sync interval (send full state to relay every 10s)
const STATE_SYNC_INTERVAL = 10_000;

async function main() {
  console.log('Starting Home Bridge...');

  // ── Relay connection ──
  const relay = new RelayConnection(RELAY_URL, BRIDGE_SECRET);

  // ── Sonos ──
  const sonosDiscovery = new SonosDiscovery();
  const sonosController = new SonosController(sonosDiscovery);

  sonosDiscovery.onFound((device) => {
    relay.sendEvent({ event: 'deviceDiscovered', device });
  });

  sonosDiscovery.onLost((deviceId) => {
    relay.sendEvent({ event: 'deviceLost', deviceType: 'sonos', deviceId });
  });

  // ── Lutron ──
  let lutronController: LutronController | null = null;

  if (LUTRON_HOST) {
    lutronController = new LutronController(LUTRON_HOST, LUTRON_PROTOCOL);

    lutronController.on('deviceDiscovered', (device) => {
      relay.sendEvent({ event: 'deviceDiscovered', device });
    });

    lutronController.on('stateChanged', ({ deviceId, state }) => {
      relay.sendEvent({ event: 'stateChanged', deviceType: 'lutron', deviceId, state });
    });
  }

  // ── Command handler ──
  relay.onCommandReceived(async (msg: CommandMessage) => {
    const { payload } = msg;
    let newState = null;

    if (payload.targetType === 'sonos') {
      newState = await sonosController.executeCommand(payload.deviceId, payload.command);
    } else if (payload.targetType === 'lutron' && lutronController) {
      newState = await lutronController.executeCommand(payload.deviceId, payload.command);
    }

    if (newState) {
      relay.sendEvent({
        event: 'stateChanged',
        deviceType: payload.targetType,
        deviceId: payload.deviceId,
        state: newState,
      });
    }
  });

  // ── Start everything ──
  relay.connect();
  sonosDiscovery.start();

  if (lutronController) {
    try {
      await lutronController.connect();

      // Register devices from environment or config
      // In production, this would come from the Lutron integration report
      const deviceConfig = process.env.LUTRON_DEVICES;
      if (deviceConfig) {
        try {
          const devices = JSON.parse(deviceConfig);
          for (const d of devices) {
            lutronController.registerDevice(d.integrationId, d.name, d.zone, d.deviceType);
          }
        } catch {
          console.error('Failed to parse LUTRON_DEVICES config');
        }
      }
    } catch (err) {
      console.error('Failed to connect to Lutron:', err);
    }
  }

  // ── Periodic state sync ──
  setInterval(() => {
    const devices: Device[] = [
      ...sonosDiscovery.getAllDevices(),
      ...(lutronController?.getAllDevices() || []),
    ];
    relay.sendStateSync(devices);
  }, STATE_SYNC_INTERVAL);

  console.log('Home Bridge running');
  console.log(`  Relay: ${RELAY_URL}`);
  console.log(`  Lutron: ${LUTRON_HOST || 'not configured'} (${LUTRON_PROTOCOL})`);

  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log('Shutting down...');
    sonosDiscovery.stop();
    lutronController?.disconnect();
    relay.disconnect();
    process.exit(0);
  });
}

main().catch(console.error);
