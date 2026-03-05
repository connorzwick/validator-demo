import type { DeviceCommand, DeviceEvent, Device } from './types.js';

// ── Message Envelope ──

export type RelayMessage =
  | CommandMessage
  | EventMessage
  | StateSyncMessage
  | AuthMessage
  | ErrorMessage;

export interface CommandMessage {
  id: string;
  type: 'command';
  source: 'web' | 'server';
  payload: DeviceCommand;
}

export interface EventMessage {
  id: string;
  type: 'event';
  source: 'bridge';
  payload: DeviceEvent;
}

export interface StateSyncMessage {
  id: string;
  type: 'stateSync';
  source: 'bridge' | 'server';
  payload: {
    devices: Device[];
  };
}

export interface AuthMessage {
  id: string;
  type: 'auth';
  source: 'bridge' | 'web';
  payload: {
    role: 'bridge' | 'web';
    secret?: string; // bridge auth
  };
}

export interface ErrorMessage {
  id: string;
  type: 'error';
  source: 'server' | 'bridge';
  payload: {
    code: string;
    message: string;
    replyTo?: string; // original message id
  };
}
