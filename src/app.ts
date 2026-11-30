import type { Server } from 'node:http';
import { createCtx } from './services/ctx.ts';
import type { Logger } from './services/ctx.ts';
import { consoleLogger } from './services/ctx.ts';
import { createServer, listen } from './http/server.ts';
import { defaultQueue, scheduleBackups, startupChecks } from './startup.ts';
import { runBackup } from './services/backup.ts';
import { scheduleCloudBackups } from './services/cloudBackup.ts';
import { scheduleSalesSync } from './services/salesSync.ts';
import { applyPendingRestore } from './services/restore.ts';
import { EMPTY_ADDONS, loadAddons } from './addons/host.ts';
import { DEFAULT_CLOUD_URL, renew, TRUSTED_KEYS, type LicenceConfig } from './licence/service.ts';
import { deviceHardwareId } from './licence/device.ts';
import { hardwareId } from './licence/hardware.ts';

export interface BackendOptions {
  dataDir: string;
  /** 0 picks a free port (the desktop app does this). */
  port: number;
  /** When set, every request must carry it in `X-POS-Secret` (the desktop app's window adds it; nothing else knows it). */
  secret?: string;
  logger?: Logger;
  scheduleBackups?: boolean;
  /** Folder with signed add-ons (one folder each). Desktop app: %LOCALAPPDATA%\TiffinPOS\addons. */
  addonsDir?: string | null;
  /** This POS version, for add-on compatibility. "-dev" versions accept any add-on version. */
  posVersion?: string;
  trustedAddonKeys?: readonly string[];
  /**
   * P8-10: check the licence (the installed desktop app; POS_LICENCE=on). Off: development runs and tests are never
   * locked. cloudUrl: DinePOS Cloud for activation and renewals (default the customer portal's address).
   */
  licence?: { enforced: boolean; cloudUrl?: string };
}

export interface Backend {
  port: number; readonly server: Server; shutdown: (reason: string) => Promise<void>;
  /** Stops and starts it again in place, on the same port (the iOS app after an add-on is installed or removed). */
  restart: (reason: string) => Promise<void>;
}

/**
 * Opens the database, runs the startup checks, starts the print queue, backups and the HTTP API. Used by `npm start`,
 * the desktop app and the Android app. Restoring a backup from the screen restarts all of it in place, on the same
 * port, so the apps around it (the desktop window, the Android gatekeeper) need not know: the staged restore is applied
 * before the database is opened again (services/restore.ts).
 */
export async function startBackend(o: BackendOptions): Promise<Backend> {
  const log = o.logger ?? consoleLogger;
  let restarting: Promise<void> | null = null;
  const restart = (reason = 'restoring a backup'): Promise<void> => {
    restarting ??= (async () => {
      try {
        await cur.shutdown(reason);
        cur = await boot(o, port, restart);
      } catch (e) {
        // Nothing listens any more: exit, so the desktop or Android app starts the POS again (it opens normally).
        log.error('restart after restore failed', String((e as Error).message ?? e));
        process.exit(1);
      }
    })().finally(() => { restarting = null; });
    return restarting;
  };
  let cur = await boot(o, o.port, () => { void restart(); });
  const port = cur.port;
  return {
    port,
    get server() { return cur.server; },
    shutdown: async (reason) => { await restarting; await cur.shutdown(reason); },
    restart: (reason) => restart(reason),
  };
}

async function boot(o: BackendOptions, wantPort: number, restart: () => void): Promise<Omit<Backend, 'restart'>> {
  applyPendingRestore(o.dataDir, o.logger ?? consoleLogger);
  const ctx = createCtx({ dataDir: o.dataDir, logger: o.logger });
  const queue = defaultQueue(ctx);
  try { startupChecks(ctx, queue); } catch (e) { ctx.db.close(); throw e; }
  let addons = EMPTY_ADDONS;
  try { addons = await loadAddons(ctx, { dir: o.addonsDir, posVersion: o.posVersion ?? '0.0.0-dev', trustedKeys: o.trustedAddonKeys }); }
  catch (e) { ctx.logger.error('add-ons could not be loaded; the POS runs without them', String(e)); }
  queue.start(1000);
  const stopBackups = o.scheduleBackups === false ? () => {} : scheduleBackups(ctx);
  const stopCloud = o.scheduleBackups === false ? () => {} : scheduleCloudBackups(ctx);
  // bills to the owner's portal (Analytics): quiet until this POS is linked with the cloud (src/services/salesSync.ts)
  const stopSales = o.scheduleBackups === false ? () => {} : scheduleSalesSync(ctx);
  const licence: LicenceConfig = { enforced: o.licence?.enforced === true, hardwareId: o.licence?.enforced === true ? deviceHardwareId() : hardwareId(), cloudUrl: o.licence?.cloudUrl ?? DEFAULT_CLOUD_URL, trusted: TRUSTED_KEYS };
  // renewals and paid keys from DinePOS Cloud: soon after start, then every hour (quiet when offline or not linked)
  const renewNow = () => void renew(ctx, licence).catch((e) => ctx.logger.warn('licence renewal failed', String(e)));
  const firstRenew = licence.enforced ? setTimeout(renewNow, 30_000) : null;
  const renewTimer = licence.enforced ? setInterval(renewNow, 3_600_000) : null;
  firstRenew?.unref(); renewTimer?.unref();
  const server = createServer(ctx, { queue, secret: o.secret, addons, restart, licence });
  const port = await listen(server, wantPort);
  ctx.logger.info(`POS backend listening on http://127.0.0.1:${port}`, { dataDir: o.dataDir, launchSecret: Boolean(o.secret) });

  let closing: Promise<void> | null = null;
  const shutdown = (reason: string) => closing ??= (async () => {
    ctx.logger.info(`${reason}: shutting down`);
    queue.stop(); stopBackups(); stopCloud(); stopSales();
    if (firstRenew) clearTimeout(firstRenew);
    if (renewTimer) clearInterval(renewTimer);
    await addons.stop();
    await new Promise<void>((r) => { server.close(() => r()); server.closeAllConnections(); });
    try { await runBackup(ctx, 'close'); } catch (e) { ctx.logger.error('close backup failed', String(e)); }
    ctx.db.close();
  })();
  return { port, server, shutdown };
}
