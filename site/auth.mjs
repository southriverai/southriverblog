// Jaap's login. The password is chosen on the blog, through a setup link that works once. To set a new
// password, make a new code, put its SHA-256 hash here and send Jaap /login#setup=<code>.
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

export const SETUP = "423f850d2bfaf3fef3626dd8b1980d9065e7a3613ba12a9aff647882754e02d6";
// A link that logs Jaap in once without the password, /login?next=<page>#link=<code>. Also only the hash of its
// code. For another link, make a new code and replace both values.
export const LINK = { hash: "034017c0cbbaaa50eb99eeb3c8ee0acd3ccec9aa1647318f2f639a0e692b09b8", expires: "2027-01-02T09:38:00.000Z" };
export const MIN_PASSWORD = 12;

const COOKIE = "__Host-blog";
const MARK = "editor"; // only tells the page to load the editing tools; it gives no access
const YEAR = 365 * 24 * 60 * 60;
const WINDOW = 15 * 60 * 1000;
const MAX_FAILED = 10; // for one address, in one window
const MAX_FAILED_ALL = 200;

const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const slowHash = async (password, salt) => (await promisify(scrypt)(password.normalize("NFKC"), salt, 32)).toString("hex");

export function createAuth({ store, setup = SETUP, link = LINK }) {
  let login; // {hash, salt, secret, setup}, kept in memory once it is there
  const failed = new Map(); // address -> times

  // A login made with an older setup code still counts until the new code is used, so that one is read again each time.
  async function load() {
    if (login?.setup !== setup) login = JSON.parse((await store.read("login.json"))?.text ?? "null");
    return login;
  }

  const sign = (expires) => createHmac("sha256", login.secret).update(expires).digest("hex");
  function cookies() {
    const expires = String(Date.now() + YEAR * 1000);
    return [
      `${COOKIE}=${expires}.${sign(expires)}; Path=/; Max-Age=${YEAR}; HttpOnly; Secure; SameSite=Lax`,
      `${MARK}=1; Path=/; Max-Age=${YEAR}; Secure; SameSite=Lax`,
    ];
  }

  // Counted before the password is looked at, so that guesses sent at the same moment count too.
  function tooMany(address) {
    const since = Date.now() - WINDOW;
    let all = 0;
    for (const [who, times] of failed) {
      const recent = times.filter((t) => t > since);
      if (recent.length) failed.set(who, recent);
      else failed.delete(who);
      all += recent.length;
    }
    const mine = failed.get(address) ?? [];
    if (mine.length >= MAX_FAILED || all >= MAX_FAILED_ALL) return true;
    failed.set(address, [...mine, Date.now()]);
    return false;
  }

  return {
    async signedIn(request) {
      const [, expires, signature] = request.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d{13})\\.([0-9a-f]{64})(?:;|$)`)) ?? [];
      return Boolean(expires && Number(expires) > Date.now() && (await load()) && same(signature, sign(expires)));
    },

    /** Whether the password can still be chosen with the setup link. */
    needsSetup: async () => (await load())?.setup !== setup,

    /** Returns {cookies} or {error}. With a setup `code` that was not used yet it sets the password first. */
    async signIn(address, password, code) {
      if (tooMany(address)) return { error: "Too many tries. Wait 15 minutes and try again." };
      const old = code ? await store.read("login.json") : null;
      if (code && !(old && JSON.parse(old.text).setup === setup)) {
        if (!same(sha256(code), setup)) return { error: "This setup link is not right. Ask Claude for a new one." };
        if (password.length < MIN_PASSWORD) return { error: `Use at least ${MIN_PASSWORD} characters.` };
        const salt = randomBytes(16).toString("hex");
        const made = { hash: await slowHash(password, salt), salt, secret: randomBytes(32).toString("hex"), setup };
        if (!(await store.write("login.json", JSON.stringify(made), old?.etag))) return { error: "That did not work. Try again." };
        login = made;
      } else {
        if (!(await load())) return { error: "There is no password yet. Open the setup link first." };
        if (!same(await slowHash(password, login.salt), login.hash)) return { error: "That password is not right." };
      }
      failed.delete(address);
      return { cookies: cookies() };
    },

    /** Returns {cookies} or {error}. Each link works once, until it expires. */
    async useLink(address, code) {
      if (tooMany(address)) return { error: "Too many tries. Wait 15 minutes and try again." };
      const used = `links/${link.hash}`;
      const right = same(sha256(code), link.hash) && Date.now() < Date.parse(link.expires) && (await load());
      if (!right || (await store.read(used)) || !(await store.write(used, new Date().toISOString()))) {
        return { error: "This link was already used or is too old. Log in with your password, or ask Claude for a new link." };
      }
      failed.delete(address);
      return { cookies: cookies() };
    },

    signOut: () => [`${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`, `${MARK}=; Path=/; Max-Age=0; Secure; SameSite=Lax`],
  };
}
