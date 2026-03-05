const BRIDGE_SECRET = process.env.BRIDGE_SECRET || 'dev-secret';

export function validateBridgeSecret(secret: string): boolean {
  return secret === BRIDGE_SECRET;
}
