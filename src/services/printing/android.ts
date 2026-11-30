// Printers on Android, through the Android app (android/app/.../PrinterBridge.java): USB printers (Android's USB host
// API) and Bluetooth printers, including the built-in printer of Sunmi-type POS machines (a paired Bluetooth device
// named "InnerPrinter"). The app listens on a loopback port with a token it passes in POS_ANDROID_BRIDGE ("port:token").
// The iPhone/iPad app (ios/TiffinPOS/PrinterBridge.swift) speaks the same protocol for Bluetooth LE printers (ble:<id>,
// the id iOS gives the printer; iOS has no MAC addresses and no classic Bluetooth or USB printers for apps).
// Protocol: one JSON line per request ({ token, op, ... }), then for "print" the raw ESC/POS bytes; one JSON line back.
import net from 'node:net';
import type { PrinterRow, Transport } from './transports.ts';

export interface AndroidPrinterInfo { address: string; name: string; detail: string; builtin: boolean }

/** usb:<vid>:<pid>[:serial] or bt:<MAC> (Android), ble:<UUID> (iOS). */
export const ANDROID_ADDRESS = /^(usb:[0-9a-f]{4}:[0-9a-f]{4}(:[A-Za-z0-9._-]{1,64})?|bt:([0-9A-F]{2}:){5}[0-9A-F]{2}|ble:[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12})$/;

export function bridgeConfig(env: NodeJS.ProcessEnv = process.env): { port: number; token: string } | null {
  const m = /^(\d{1,5}):([A-Za-z0-9_-]{20,})$/.exec(env.POS_ANDROID_BRIDGE ?? '');
  return m ? { port: Number(m[1]), token: m[2]! } : null;
}

function call(cfg: { port: number; token: string }, req: Record<string, unknown>, payload: Uint8Array | null, timeoutMs: number): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: '127.0.0.1', port: cfg.port });
    let buf = '', settled = false;
    const done = (e: Error | null, v?: Record<string, unknown>) => { if (settled) return; settled = true; socket.destroy(); if (e) reject(e); else resolve(v!); };
    socket.setTimeout(timeoutMs, () => done(new Error('The printer did not answer in time.')));
    socket.on('error', () => done(new Error('The printer service of the app is not available. Close the app and open it again.')));
    socket.on('connect', () => {
      socket.write(JSON.stringify({ ...req, token: cfg.token, length: payload?.length ?? 0 }) + '\n');
      if (payload) socket.write(payload);
    });
    socket.setEncoding('utf8');
    socket.on('data', (c: string) => {
      buf += c;
      const i = buf.indexOf('\n');
      if (i < 0) return;
      try { done(null, JSON.parse(buf.slice(0, i)) as Record<string, unknown>); } catch { done(new Error('The printer service of the app answered something unexpected.')); }
    });
    socket.on('end', () => done(new Error('The printer service of the app closed the connection.')));
  });
}

/** USB and Bluetooth printers Android can see now. Empty when not running inside the Android app. */
export async function listAndroidPrinters(env: NodeJS.ProcessEnv = process.env): Promise<AndroidPrinterInfo[]> {
  const cfg = bridgeConfig(env);
  if (!cfg) return [];
  const r = await call(cfg, { op: 'list' }, null, 8000);
  if (r.ok !== true) throw new Error(String(r.error ?? 'Printers could not be listed.'));
  return (Array.isArray(r.printers) ? r.printers : [])
    .map((p) => p as Record<string, unknown>)
    .filter((p) => typeof p.address === 'string' && ANDROID_ADDRESS.test(p.address))
    .map((p) => ({ address: p.address as string, name: String(p.name ?? 'Printer').slice(0, 60), detail: String(p.detail ?? '').slice(0, 120), builtin: p.builtin === true }));
}

/** This device's IPv4 addresses as the Android app sees them (for the network printer search). Empty outside the app. */
export async function androidNetworkAddresses(env: NodeJS.ProcessEnv = process.env): Promise<string[]> {
  const cfg = bridgeConfig(env);
  if (!cfg) return [];
  const r = await call(cfg, { op: 'network' }, null, 5000);
  if (r.ok !== true || !Array.isArray(r.addresses)) return []; // an older app without "network"
  return r.addresses.map((a) => String((a as Record<string, unknown>).address ?? '')).filter((a) => /^\d{1,3}(\.\d{1,3}){3}$/.test(a));
}

/** Draws receipt lines with Android's fonts (Hindi, rupee sign): one "<widthBytes> <height> <base64>" or "-" line per spec. */
export async function bridgeRender(cfg: { port: number; token: string }, specs: unknown[]): Promise<string> {
  const payload = Buffer.from(JSON.stringify(specs), 'utf8');
  const r = await call(cfg, { op: 'render' }, payload, 20_000);
  if (r.ok !== true || typeof r.lines !== 'string') throw new Error(String(r.error ?? 'Lines could not be drawn.'));
  return r.lines;
}

/** Sends the bytes to the printer through the Android app (it chunks and paces them). */
export class AndroidTransport implements Transport {
  private env: NodeJS.ProcessEnv;
  constructor(env: NodeJS.ProcessEnv = process.env) { this.env = env; }
  async send(p: PrinterRow, bytes: Uint8Array): Promise<void> {
    const cfg = bridgeConfig(this.env);
    if (!cfg) throw new Error('This printer works only in the quickPOS app on the phone or tablet it was set up on.');
    if (!ANDROID_ADDRESS.test(p.address ?? '')) throw new Error('Unknown printer address on this device.');
    const r = await call(cfg, { op: 'print', address: p.address, slow: p.profile === 'slow_buffer' }, bytes, 90_000); // a USB print can wait up to 45 s for the cashier to allow the printer
    if (r.ok !== true) throw new Error(String(r.error ?? 'The printer did not print.'));
  }
}
