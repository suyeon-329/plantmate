import { createHmac, createHash, randomUUID } from "crypto";

export type NaverSessionUser = {
  id: string;
  provider: "naver";
  providerId: string;
  email: string | null;
  name: string;
  avatar: string | null;
};

const SESSION_COOKIE = "plantmate_naver_session";
const STATE_COOKIE = "plantmate_naver_state";

export const naverCookies = {
  session: SESSION_COOKIE,
  state: STATE_COOKIE,
};

const getSessionSecret = () => {
  const secret = process.env.NAVER_SESSION_SECRET || process.env.NAVER_CLIENT_SECRET;

  if (!secret) {
    throw new Error("NAVER_CLIENT_SECRET is required.");
  }

  return secret;
};

const base64url = (value: string | Buffer) =>
  Buffer.from(value)
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

const sign = (payload: string) =>
  base64url(createHmac("sha256", getSessionSecret()).update(payload).digest());

export const createNaverSessionToken = (user: NaverSessionUser) => {
  const payload = base64url(JSON.stringify(user));
  return `${payload}.${sign(payload)}`;
};

export const parseNaverSessionToken = (token?: string) => {
  if (!token) return null;

  const [payload, signature] = token.split(".");

  if (!payload || !signature || sign(payload) !== signature) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as NaverSessionUser;
  } catch {
    return null;
  }
};

export const createOAuthState = () => randomUUID();

export const createStableUserId = (providerId: string) => {
  const hash = createHash("sha256").update(`naver:${providerId}`).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
};
