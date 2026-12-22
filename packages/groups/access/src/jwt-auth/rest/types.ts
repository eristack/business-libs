import type { JwtAuth, JwtClaims, TokenPair, VerifiedAccessToken } from "../core/types.js";

export interface RestHeaders {
  get(name: string): string | null | undefined;
}

export interface RestCookies {
  get(name: string): string | undefined;
}

export interface RestRequest {
  method?: string;
  headers: RestHeaders;
  cookies?: RestCookies;
  body?: unknown;
  /** Path params from framework routers (e.g. sessionId). */
  params?: Record<string, string | undefined>;
  /** Query string for data-grid listSessions and similar. */
  query?: Record<string, string | string[] | undefined>;
}

export interface SetCookieOptions {
  name: string;
  value: string;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: "strict" | "lax" | "none";
  path?: string;
  maxAgeSeconds?: number;
  expires?: Date;
}

export interface RestResponse<T = unknown> {
  status: number;
  body: T;
  headers?: Record<string, string>;
  cookies?: SetCookieOptions[];
  clearCookies?: string[];
}

export type RefreshTokenTransport = "body" | "cookie" | "body-or-cookie";

export type AuthorizeIssue = (
  req: RestRequest,
) => boolean | Promise<boolean>;

export interface RestAuthConfig {
  jwtAuth: JwtAuth;
  refreshTokenTransport?: RefreshTokenTransport;
  refreshCookieName?: string;
  refreshCookie?: Omit<SetCookieOptions, "name" | "value" | "expires" | "maxAgeSeconds">;
  /**
   * Mount `POST /issue`. Default false. `issue` signs tokens for ANY subject.
   * When true, `authorizeIssue` is required.
   */
  enableIssue?: boolean;
  /** Required when `enableIssue` is true. Return false to reject with 403. */
  authorizeIssue?: AuthorizeIssue;
  /**
   * Caller-supplied claim keys copied onto issued tokens. Default `[]` drops every
   * caller claim. Unlisted keys are ignored.
   */
  allowedIssueClaims?: string[];
}

export interface IssueActionBody {
  subject: string;
  claims?: JwtClaims;
}

export interface LoginActionBody {
  username: string;
  password: string;
  claims?: JwtClaims;
}

export interface ChangePasswordActionBody {
  currentPassword: string;
  newPassword: string;
}

export interface TokenPairBody {
  accessToken: string;
  refreshToken?: string;
  accessTokenExpiresAt: string;
  refreshTokenExpiresAt: string;
  tokenType: "Bearer";
  sessionId: string;
}

export interface AuthSessionBody {
  id: string;
  familyId: string;
  createdAt: string;
  expiresAt: string;
}

export interface AuthContext {
  subject: string;
  claims: VerifiedAccessToken["claims"];
  token: string;
}

export interface RestErrorBody {
  error: {
    code: string;
    message: string;
  };
}

export type TokenPairResult = TokenPair;
