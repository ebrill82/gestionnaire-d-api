// ─── IBM Cloud Private Configuration Helper ───────────────────────────────────

import type { IbmConfig, IbmMode, IbmError } from "./types";

/**
 * Read IBM configuration from environment variables.
 *
 * Required vars: IBM_HOST, IBM_PORT, IBM_CLIENT_ID, IBM_CLIENT_SECRET
 * Optional var:  IBM_MODE  (default: detected from available vars)
 */
export function getIbmConfig(): IbmConfig {
  const host = process.env.IBM_HOST;
  const port = process.env.IBM_PORT;
  const clientId = process.env.IBM_CLIENT_ID;
  const clientSecret = process.env.IBM_CLIENT_SECRET;
  const modeOverride = process.env.IBM_MODE;

  const mode: IbmMode = detectIbmMode(modeOverride);

  if (mode === "standalone") {
    return {
      host: "localhost",
      port: 0,
      clientId: "",
      clientSecret: "",
      baseUrl: "",
      mode: "standalone",
    };
  }

  if (!host || !port || !clientId || !clientSecret) {
    return {
      host: host || "",
      port: port ? parseInt(port, 10) : 0,
      clientId: clientId || "",
      clientSecret: clientSecret || "",
      baseUrl: "",
      mode,
    };
  }

  const parsedPort = parseInt(port, 10);
  const baseUrl = `https://${host}:${parsedPort}/idmgmt/identity/api/v1`;

  return {
    host,
    port: parsedPort,
    clientId,
    clientSecret,
    baseUrl,
    mode,
  };
}

/**
 * Detect the application deployment mode.
 *
 * - "ibm":         All IBM env vars are set → full IBM Cloud Private mode
 * - "standalone":  IBM_MODE=standalone or zero vars set
 * - "hybrid":      Some IBM vars set but not all (partial config)
 */
export function detectIbmMode(override?: string): IbmMode {
  if (override) {
    const valid = ["ibm", "standalone", "hybrid"] as const;
    if (valid.includes(override as IbmMode)) {
      return override as IbmMode;
    }
  }

  const host = process.env.IBM_HOST;
  const port = process.env.IBM_PORT;
  const clientId = process.env.IBM_CLIENT_ID;
  const clientSecret = process.env.IBM_CLIENT_SECRET;

  const set = [host, port, clientId, clientSecret].filter(Boolean).length;

  if (set === 0) return "standalone";
  if (set === 4) return "ibm";
  return "hybrid";
}

/**
 * Validate IBM configuration completeness.
 * Returns null if valid, or an array of missing field names.
 */
export function validateIbmConfig(): string[] | null {
  const config = getIbmConfig();

  if (config.mode === "standalone") {
    return null; // standalone mode doesn't need IBM config
  }

  const missing: string[] = [];

  if (!config.host) missing.push("IBM_HOST");
  if (!config.port) missing.push("IBM_PORT");
  if (!config.clientId) missing.push("IBM_CLIENT_ID");
  if (!config.clientSecret) missing.push("IBM_CLIENT_SECRET");

  return missing.length === 0 ? null : missing;
}

/**
 * Check whether IBM is configured and ready to connect.
 */
export function isIbmReady(): boolean {
  return validateIbmConfig() === null && getIbmConfig().mode !== "standalone";
}

/**
 * Build a summary object useful for health-check endpoints.
 */
export function getIbmStatus(): {
  configured: boolean;
  mode: IbmMode;
  host: string;
  missingVars: string[] | null;
} {
  const config = getIbmConfig();
  const missingVars = validateIbmConfig();

  return {
    configured: missingVars === null && config.mode !== "standalone",
    mode: config.mode,
    host: config.host || "N/A",
    missingVars,
  };
}
