/**
 * Cloudflare Workers — the production runtime — rejects PBKDF2 requests above
 * 100,000 iterations with `NotSupportedError: Pbkdf2 failed: iteration counts
 * above 100000 are not supported`. Local `next dev` and `wrangler dev` do not
 * enforce that ceiling, so anything higher only fails once deployed. Never
 * raise this value: registration and login would throw a 500 in production.
 */
export const PBKDF2_MAX_ITERATIONS = 100_000;
const ITERATIONS = PBKDF2_MAX_ITERATIONS;
const KEY_LENGTH = 256;

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function toBase64Url(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function derive(password: string, salt: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt as unknown as BufferSource, iterations: ITERATIONS, hash: "SHA-256" },
    key,
    KEY_LENGTH,
  );
  return new Uint8Array(bits);
}

/** Returns `pbkdf2$iterations$salt$hash`, all base64. */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const derived = await derive(password, salt);
  return `pbkdf2$${ITERATIONS}$${toBase64(salt)}$${toBase64(derived)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iterations, saltValue, hashValue] = stored.split("$");
  if (scheme !== "pbkdf2" || !saltValue || !hashValue) return false;

  const salt = fromBase64(saltValue);
  const expected = fromBase64(hashValue);
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );

  let bits: ArrayBuffer;
  try {
    bits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: salt as unknown as BufferSource,
        iterations: Number(iterations) || ITERATIONS,
        hash: "SHA-256",
      },
      key,
      expected.length * 8,
    );
  } catch (error) {
    // A hash written with an iteration count this runtime refuses (for example
    // 120,000 on Cloudflare Workers) cannot be verified. Report bad credentials
    // rather than letting login fail with a generic server error.
    console.error(`[auth] password verification could not run: ${error instanceof Error ? error.message : error}`);
    return false;
  }

  const actual = new Uint8Array(bits);
  if (actual.length !== expected.length) return false;

  let mismatch = 0;
  for (let index = 0; index < actual.length; index += 1) {
    mismatch |= actual[index] ^ expected[index];
  }
  return mismatch === 0;
}

export function randomToken(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
