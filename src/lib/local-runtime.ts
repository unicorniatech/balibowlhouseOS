import packageJson from "../../package.json";
import { networkInterfaces } from "node:os";

export type LocalRuntimeConfig = {
  appBaseUrl: string;
  lanHost: string;
  backupPath: string;
  storeName: string;
  storeTimezone: string;
  appMode: string;
  version: string;
  commit: string;
};

export function getLocalRuntimeConfig(): LocalRuntimeConfig {
  const lanHost = process.env.LAN_HOST || "localhost";
  const appBaseUrl = process.env.APP_BASE_URL || "http://localhost:3000";
  return {
    appBaseUrl,
    lanHost,
    backupPath: process.env.BACKUP_PATH || "C:\\BaliBowlHouse\\backups",
    storeName: process.env.STORE_NAME || "BaliBowlHouse",
    storeTimezone: process.env.STORE_TIMEZONE || "America/Mexico_City",
    appMode: process.env.APP_MODE || process.env.NODE_ENV || "dev",
    version: packageJson.version,
    commit: process.env.GIT_COMMIT_SHA || process.env.VERCEL_GIT_COMMIT_SHA || "local",
  };
}

export function localLanUrl(path: string) {
  const config = getLocalRuntimeConfig();
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `http://${config.lanHost}:3000${normalized}`;
}

export function getDetectedLanAddresses() {
  return Object.entries(networkInterfaces())
    .flatMap(([name, addresses]) =>
      (addresses ?? []).map((address) => ({
        name,
        address: address.address,
        family: address.family,
        internal: address.internal,
      })),
    )
    .filter((address) => address.family === "IPv4" && !address.internal);
}
