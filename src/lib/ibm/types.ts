// ─── IBM Cloud Private 3.2.x Types ────────────────────────────────────────────

/** Supported deployment modes */
export type IbmMode = "ibm" | "standalone" | "hybrid";

/** IBM account from the identity management API */
export interface IbmAccount {
  id: string;
  name: string;
  description?: string;
  email?: string;
  orgId?: string;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
}

/** Paginated response from IBM account list */
export interface IbmAccountsResponse {
  accounts: IbmAccount[];
  total: number;
  offset: number;
  limit: number;
}

/** Single account detail response */
export interface IbmAccountDetail extends IbmAccount {
  members?: IbmAccountMember[];
  quotas?: IbmAccountQuota[];
}

export interface IbmAccountMember {
  id: string;
  name: string;
  email: string;
  roles: string[];
}

export interface IbmAccountQuota {
  resource: string;
  limit: number;
  used: number;
}

/** OAuth2 token response from IBM identity management */
export interface IbmAuthResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  scope: string;
}

/** Token refresh response (subset of auth response) */
export interface IbmRefreshResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  scope: string;
}

/** IBM configuration loaded from environment */
export interface IbmConfig {
  host: string;
  port: number;
  clientId: string;
  clientSecret: string;
  baseUrl: string;
  mode: IbmMode;
}

/** IBM-specific error with typed codes */
export type IbmErrorCode =
  | "AUTH_FAILED"
  | "INVALID_CREDENTIALS"
  | "TOKEN_EXPIRED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "TIMEOUT"
  | "CONNECTION_ERROR"
  | "INVALID_RESPONSE"
  | "CONFIG_INCOMPLETE"
  | "UNKNOWN";

export class IbmError extends Error {
  code: IbmErrorCode;
  status: number;
  details?: unknown;

  constructor(message: string, code: IbmErrorCode, status: number = 500, details?: unknown) {
    super(message);
    this.name = "IbmError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/** Health check response */
export interface IbmHealthResponse {
  connected: boolean;
  latencyMs: number;
  version?: string;
  error?: string;
}

/** Sync result for accounts */
export interface IbmSyncResult {
  synced: number;
  created: number;
  updated: number;
  failed: number;
  errors: string[];
}
