// ─── IBM Cloud Private 3.2.x Client Library ──────────────────────────────────
//
// Provides typed functions for the IBM Cloud Private identity management API.
// Base URL pattern: https://<IBM_HOST>:<IBM_PORT>/idmgmt/identity/api/v1
//

import {
  IbmError,
  type IbmAccount,
  type IbmAccountDetail,
  type IbmAccountsResponse,
  type IbmAuthResponse,
  type IbmHealthResponse,
  type IbmRefreshResponse,
} from "./types";

export { IbmError };
import { getIbmConfig } from "./config";

const DEFAULT_TIMEOUT = 10_000; // 10 seconds

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Perform an authenticated request to the IBM API.
 * Automatically handles 401/403 errors with descriptive messages.
 */
async function ibmFetch<T>(
  path: string,
  token: string,
  options: RequestInit = {},
  timeout: number = DEFAULT_TIMEOUT,
): Promise<T> {
  const config = getIbmConfig();
  const url = `${config.baseUrl}${path}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    clearTimeout(timer);

    if (!response.ok) {
      await handleHttpError(response);
    }

    return (await response.json()) as T;
  } catch (error: unknown) {
    clearTimeout(timer);

    if (error instanceof IbmError) throw error;

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new IbmError(
        `Request to ${path} timed out after ${timeout}ms`,
        "TIMEOUT",
        504,
      );
    }

    throw new IbmError(
      `Connection error for ${path}: ${error instanceof Error ? error.message : String(error)}`,
      "CONNECTION_ERROR",
      502,
    );
  }
}

/**
 * Perform an unauthenticated request (used for health checks and token exchange).
 */
async function ibmFetchPublic<T>(
  path: string,
  options: RequestInit = {},
  timeout: number = DEFAULT_TIMEOUT,
): Promise<T> {
  const config = getIbmConfig();
  const url = `${config.baseUrl}${path}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    clearTimeout(timer);

    if (!response.ok) {
      await handleHttpError(response);
    }

    return (await response.json()) as T;
  } catch (error: unknown) {
    clearTimeout(timer);

    if (error instanceof IbmError) throw error;

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new IbmError(
        `Request to ${path} timed out after ${timeout}ms`,
        "TIMEOUT",
        504,
      );
    }

    throw new IbmError(
      `Connection error for ${path}: ${error instanceof Error ? error.message : String(error)}`,
      "CONNECTION_ERROR",
      502,
    );
  }
}

/**
 * Map HTTP error status codes to typed IbmErrors.
 */
async function handleHttpError(response: Response): Promise<never> {
  let body: string | undefined;
  try {
    body = await response.text();
  } catch {
    // response body may be unreadable
  }

  switch (response.status) {
    case 401:
      throw new IbmError(
        "Authentication failed: token is invalid or has expired. Please re-authenticate.",
        "AUTH_FAILED",
        401,
        body ? { raw: body } : undefined,
      );
    case 403:
      throw new IbmError(
        "Access forbidden: you do not have permission to perform this action.",
        "FORBIDDEN",
        403,
        body ? { raw: body } : undefined,
      );
    case 404:
      throw new IbmError(
        "Resource not found on IBM Cloud Private.",
        "NOT_FOUND",
        404,
        body ? { raw: body } : undefined,
      );
    default: {
      const msg = body
        ? `IBM API error (${response.status}): ${body.slice(0, 200)}`
        : `IBM API returned status ${response.status}`;
      throw new IbmError(msg, "UNKNOWN", response.status);
    }
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * List all accounts from IBM Cloud Private identity management.
 *
 * GET /account
 */
export async function getAccounts(
  token: string,
  timeout: number = DEFAULT_TIMEOUT,
): Promise<IbmAccountsResponse> {
  return ibmFetch<IbmAccountsResponse>("/account", token, {}, timeout);
}

/**
 * Get details for a single account by ID.
 *
 * GET /account/{id}
 */
export async function getAccount(
  token: string,
  id: string,
  timeout: number = DEFAULT_TIMEOUT,
): Promise<IbmAccountDetail> {
  if (!id || typeof id !== "string") {
    throw new IbmError("Account ID is required", "INVALID_CREDENTIALS", 400);
  }

  return ibmFetch<IbmAccountDetail>(`/account/${encodeURIComponent(id)}`, token, {}, timeout);
}

/**
 * Authenticate with IBM Cloud Private using OAuth2 client credentials flow.
 *
 * POST /token  (or the identity management token endpoint)
 *
 * Uses form-urlencoded body as per OAuth2 spec.
 */
export async function authenticate(
  clientId: string,
  clientSecret: string,
  timeout: number = DEFAULT_TIMEOUT,
): Promise<IbmAuthResponse> {
  if (!clientId || !clientSecret) {
    throw new IbmError(
      "IBM_CLIENT_ID and IBM_CLIENT_SECRET are required for authentication",
      "INVALID_CREDENTIALS",
      400,
    );
  }

  const config = getIbmConfig();
  const tokenUrl = `${config.baseUrl}/token`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(tokenUrl, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
        response_type: "token",
      }).toString(),
    });

    clearTimeout(timer);

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new IbmError(
          "IBM authentication failed: invalid client ID or client secret",
          "INVALID_CREDENTIALS",
          response.status,
        );
      }
      await handleHttpError(response);
    }

    return (await response.json()) as IbmAuthResponse;
  } catch (error: unknown) {
    clearTimeout(timer);

    if (error instanceof IbmError) throw error;

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new IbmError(
        `Authentication request timed out after ${timeout}ms`,
        "TIMEOUT",
        504,
      );
    }

    throw new IbmError(
      `Authentication connection error: ${error instanceof Error ? error.message : String(error)}`,
      "CONNECTION_ERROR",
      502,
    );
  }
}

/**
 * Refresh an access token using a refresh token.
 *
 * POST /token with grant_type=refresh_token
 */
export async function refreshToken(
  refreshToken: string,
  clientId: string,
  clientSecret: string,
  timeout: number = DEFAULT_TIMEOUT,
): Promise<IbmRefreshResponse> {
  if (!refreshToken) {
    throw new IbmError("Refresh token is required", "TOKEN_EXPIRED", 400);
  }
  if (!clientId || !clientSecret) {
    throw new IbmError(
      "IBM_CLIENT_ID and IBM_CLIENT_SECRET are required for token refresh",
      "INVALID_CREDENTIALS",
      400,
    );
  }

  const config = getIbmConfig();
  const tokenUrl = `${config.baseUrl}/token`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(tokenUrl, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: clientId,
        client_secret: clientSecret,
      }).toString(),
    });

    clearTimeout(timer);

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new IbmError(
          "Token refresh failed: the refresh token is invalid or has been revoked",
          "TOKEN_EXPIRED",
          response.status,
        );
      }
      await handleHttpError(response);
    }

    return (await response.json()) as IbmRefreshResponse;
  } catch (error: unknown) {
    clearTimeout(timer);

    if (error instanceof IbmError) throw error;

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new IbmError(
        `Token refresh request timed out after ${timeout}ms`,
        "TIMEOUT",
        504,
      );
    }

    throw new IbmError(
      `Token refresh connection error: ${error instanceof Error ? error.message : String(error)}`,
      "CONNECTION_ERROR",
      502,
    );
  }
}

/**
 * Perform a health check against the IBM Cloud Private identity management API.
 *
 * Attempts to reach the base endpoint and measures latency.
 * Does NOT require authentication.
 */
export async function testConnection(
  timeout: number = DEFAULT_TIMEOUT,
): Promise<IbmHealthResponse> {
  const config = getIbmConfig();

  if (config.mode === "standalone" || !config.baseUrl) {
    return {
      connected: false,
      latencyMs: 0,
      error: "IBM is not configured (standalone mode)",
    };
  }

  const start = Date.now();

  try {
    // Hit a lightweight endpoint — the account list with no auth should return 401
    // which still proves connectivity. We catch the expected 401.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    const response = await fetch(`${config.baseUrl}/account`, {
      method: "GET",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
      },
    });

    clearTimeout(timer);
    const latencyMs = Date.now() - start;

    // Any HTTP response means the server is reachable
    if (response.ok || response.status === 401) {
      return {
        connected: true,
        latencyMs,
        version: "3.2.x",
      };
    }

    // 403 might mean auth required but server is up
    if (response.status === 403) {
      return {
        connected: true,
        latencyMs,
        error: "Server reachable but access denied",
      };
    }

    return {
      connected: false,
      latencyMs,
      error: `Unexpected status: ${response.status}`,
    };
  } catch (error: unknown) {
    const latencyMs = Date.now() - start;

    if (error instanceof DOMException && error.name === "AbortError") {
      return {
        connected: false,
        latencyMs,
        error: `Connection timed out after ${timeout}ms`,
      };
    }

    return {
      connected: false,
      latencyMs,
      error: `Connection failed: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/**
 * Convenience: authenticate using the globally configured IBM credentials.
 */
export async function authenticateWithConfig(
  timeout: number = DEFAULT_TIMEOUT,
): Promise<IbmAuthResponse> {
  const config = getIbmConfig();

  if (!config.clientId || !config.clientSecret) {
    throw new IbmError(
      "IBM credentials are not configured. Set IBM_CLIENT_ID and IBM_CLIENT_SECRET.",
      "CONFIG_INCOMPLETE",
      400,
    );
  }

  return authenticate(config.clientId, config.clientSecret, timeout);
}
