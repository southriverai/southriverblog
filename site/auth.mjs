// Jaap's sign-in, and the OAuth sign-in through which Jaap lets Claude in.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const sha256 = (text) => createHash("sha256").update(text).digest();
const hash = (token) => sha256(token).toString("hex");

const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;
const COOKIE = "__Host-blog";
const SESSION = 90 * DAY;
const MIN_PASSWORD = 12;
const MAX_FAILED = 10; // for one address, in 15 minutes

export async function issue(db, kind, seconds, data = {}) {
  const token = randomBytes(32).toString("base64url");
  await db.query("delete from tokens where expires_at < now()");
  await db.query("insert into tokens (hash, kind, data, expires_at) values ($1, $2, $3, now() + make_interval(secs => $4))", [hash(token), kind, data, seconds]);
  return token;
}

const check = async (db, kind, token) =>
  token ? (await db.query("select data from tokens where hash = $1 and kind = $2 and expires_at > now()", [hash(token), kind])).rows[0]?.data : undefined;

/** Like check, but the token works only once. */
export const redeem = async (db, kind, token) =>
  token ? (await db.query("delete from tokens where hash = $1 and kind = $2 and expires_at > now() returning data", [hash(token), kind])).rows[0]?.data : undefined;

const cookie = (value, seconds) => `${COOKIE}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`;
const sessionToken = (request) => request.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+)`))?.[1];

export const signedIn = async (db, request) => Boolean(await check(db, "session", sessionToken(request)));

/** Returns {cookie} or {error}. */
export async function signIn(db, request, given, password) {
  if (!password || password.length < MIN_PASSWORD) {
    return { error: `Set ADMIN_PASSWORD in Vercel first, with at least ${MIN_PASSWORD} characters, and deploy again.` };
  }
  const address = request.headers.get("x-real-ip") ?? "unknown";
  // Counted before the password is looked at, so that guesses sent at the same moment count too.
  await db.query("delete from failed_logins where at < now() - interval '15 minutes'");
  await db.query("insert into failed_logins (address) values ($1)", [address]);
  const { rows } = await db.query("select count(*)::int as n from failed_logins where address = $1", [address]);
  if (rows[0].n > MAX_FAILED) return { error: "Too many wrong passwords. Try again in 15 minutes." };
  if (!timingSafeEqual(sha256(given), sha256(password))) return { error: "That password is not right." };
  await db.query("delete from failed_logins where address = $1", [address]);
  return { cookie: cookie(await issue(db, "session", SESSION), SESSION) };
}

/** Signs out every device and disconnects Claude. */
export async function signOutEverywhere(db) {
  await db.query("delete from tokens");
  return cookie("", 0);
}

// Claude's access. Claude is the only client, so the only addresses a code can be sent to are Claude's.
const CLIENT = "claude";
const CALLBACKS = ["https://claude.ai/api/mcp/auth_callback", "https://claude.com/api/mcp/auth_callback"];
const ACCESS = 60 * MINUTE;
const REFRESH = 90 * DAY;

export const resourceMetadata = (origin) => ({ resource: `${origin}/mcp`, authorization_servers: [origin], bearer_methods_supported: ["header"] });

export const serverMetadata = (origin) => ({
  issuer: origin,
  authorization_endpoint: `${origin}/oauth/authorize`,
  token_endpoint: `${origin}/oauth/token`,
  registration_endpoint: `${origin}/oauth/register`,
  response_types_supported: ["code"],
  grant_types_supported: ["authorization_code", "refresh_token"],
  token_endpoint_auth_methods_supported: ["none"],
  code_challenge_methods_supported: ["S256"],
});

export function register({ redirect_uris: uris } = {}) {
  if (!Array.isArray(uris) || !uris.length || !uris.every((u) => CALLBACKS.includes(u))) return { error: "invalid_redirect_uri" };
  return {
    client_id: CLIENT,
    client_name: "Claude",
    redirect_uris: uris,
    token_endpoint_auth_method: "none",
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
  };
}

/** Says what is wrong with an authorization request, or returns undefined. */
export function badAuthorization(query, origin) {
  if (query.get("client_id") !== CLIENT || !CALLBACKS.includes(query.get("redirect_uri"))) return "Only Claude can be connected here.";
  if (query.get("response_type") !== "code") return "Unknown response type.";
  if (query.get("code_challenge_method") !== "S256" || !/^[\w-]{43}$/.test(query.get("code_challenge") ?? "")) return "The request has no valid code challenge.";
  if (query.has("resource") && query.get("resource").replace(/\/$/, "") !== `${origin}/mcp`) return "The request is for another address.";
}

/** Where to send the browser after Jaap allowed the request. */
export async function authorize(db, query) {
  const redirect = query.get("redirect_uri");
  const code = await issue(db, "code", 5 * MINUTE, { redirect, challenge: query.get("code_challenge") });
  const to = new URL(redirect);
  to.searchParams.set("code", code);
  if (query.has("state")) to.searchParams.set("state", query.get("state"));
  return to.href;
}

export async function exchange(db, form) {
  if (form.get("grant_type") === "authorization_code") {
    const code = await redeem(db, "code", form.get("code"));
    const challenge = createHash("sha256").update(form.get("code_verifier") ?? "").digest("base64url");
    if (!code || code.redirect !== form.get("redirect_uri") || code.challenge !== challenge) return { error: "invalid_grant" };
  } else if (form.get("grant_type") === "refresh_token") {
    if (!(await redeem(db, "refresh", form.get("refresh_token")))) return { error: "invalid_grant" };
  } else return { error: "unsupported_grant_type" };
  return {
    access_token: await issue(db, "access", ACCESS),
    token_type: "Bearer",
    expires_in: ACCESS,
    refresh_token: await issue(db, "refresh", REFRESH),
  };
}

export const claudeAllowed = async (db, request) =>
  Boolean(await check(db, "access", request.headers.get("authorization")?.match(/^Bearer ([\w-]+)$/i)?.[1]));
