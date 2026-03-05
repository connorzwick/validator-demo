# Home Automation — Sonos + Lutron Control

A mobile-friendly web app to control Sonos speakers and Lutron RadioRA lights from anywhere.

## Architecture

```
Web App (React PWA)  ←→  Cloud Relay (Node.js)  ←→  Home Bridge (Node.js)  ←→  Sonos / Lutron
```

Three components in a TypeScript monorepo:

- **`shared/`** — Shared types and WebSocket protocol definitions
- **`server/`** — Cloud relay that routes messages between web clients and the home bridge
- **`bridge/`** — Runs on your home network, talks directly to Sonos (UPnP) and Lutron (LIP/LEAP)
- **`web/`** — React + Vite mobile-first PWA with real-time device controls

## Quick Start

```bash
npm install
npm run build

# Terminal 1: Start the relay server
npm run dev:server

# Terminal 2: Start the home bridge (on the same network as your devices)
npm run dev:bridge

# Terminal 3: Start the web app
npm run dev:web
```

## Configuration

Copy `.env.example` to create `.env` files in each package:

**bridge/.env**
```env
RELAY_URL=ws://localhost:3001
BRIDGE_SECRET=dev-secret
LUTRON_HOST=192.168.1.100
LUTRON_PROTOCOL=lip
```

**server/.env**
```env
BRIDGE_SECRET=dev-secret
PORT=3001
```

**web/.env**
```env
VITE_RELAY_URL=ws://localhost:3001
```

## Lutron Device Configuration

Register Lutron devices via the `LUTRON_DEVICES` env var in `bridge/.env`:

```env
LUTRON_DEVICES=[{"integrationId":2,"name":"Living Room","zone":"Main Floor","deviceType":"dimmer"},{"integrationId":3,"name":"Kitchen","zone":"Main Floor","deviceType":"switch"}]
```

Integration IDs come from your Lutron integration report.
