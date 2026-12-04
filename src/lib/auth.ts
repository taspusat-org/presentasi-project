export const ACCESS_COOKIE_NAME = "presentasi_access";
const DEFAULT_SESSION_HOURS = 24 * 7; // 7 hari

const encoder = new TextEncoder();

export interface TokenEntry {
  token: string;
  expiresAtMs: number | null; // null = tidak ada batas tanggal expired
}

export type TokenValidationResult =
  | { status: "valid"; entry: TokenEntry }
  | { status: "expired"; entry: TokenEntry }
  | { status: "invalid" };

/**
 * Parsing tanggal expired dari format:
 * - YYYY-MM-DD            -> akhir hari tersebut 23:59:59 WIB (+07:00)
 * - YYYY-MM-DDTHH:MM      -> jam tersebut WIB (+07:00)
 * - ISO lengkap dengan TZ -> sesuai TZ (mis. 2026-12-31T18:00:00+07:00 atau Z)
 */
function parseExpiryToMs(raw: string): number | null {
  const value = raw.trim();
  if (!value) return null;

  // YYYY-MM-DD -> akhir hari WIB
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const ms = Date.parse(`${value}T23:59:59+07:00`);
    return Number.isFinite(ms) ? ms : null;
  }

  // YYYY-MM-DDTHH:MM atau YYYY-MM-DD HH:MM tanpa timezone -> asumsikan WIB (+07:00)
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/.test(value)) {
    const normalized = value.replace(" ", "T");
    const withSeconds =
      normalized.length === 16 ? `${normalized}:00` : normalized;
    const ms = Date.parse(`${withSeconds}+07:00`);
    return Number.isFinite(ms) ? ms : null;
  }

  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function parseTokenEntry(rawItem: string): TokenEntry | null {
  const trimmed = rawItem.trim();
  if (!trimmed) return null;

  const atIndex = trimmed.lastIndexOf("@");
  if (atIndex > 0) {
    const possibleDate = trimmed.slice(atIndex + 1);
    const parsedMs = parseExpiryToMs(possibleDate);
    if (parsedMs !== null) {
      const tokenPart = trimmed.slice(0, atIndex).trim();
      if (!tokenPart) return null;
      return { token: tokenPart, expiresAtMs: parsedMs };
    }
  }

  return { token: trimmed, expiresAtMs: null };
}

export function getConfiguredTokenEntries(): TokenEntry[] {
  const raw = [process.env.ACCESS_TOKEN ?? "", process.env.ACCESS_TOKENS ?? ""]
    .join(",")
    .split(",");

  const map = new Map<string, TokenEntry>();
  for (const item of raw) {
    const entry = parseTokenEntry(item);
    if (entry) {
      map.set(entry.token, entry);
    }
  }
  return Array.from(map.values());
}

export function isTokenProtectionEnabled(): boolean {
  return getConfiguredTokenEntries().length > 0;
}

export function getSessionMaxAgeSeconds(): number {
  const hoursRaw = Number(process.env.ACCESS_SESSION_HOURS);
  if (Number.isFinite(hoursRaw) && hoursRaw > 0) {
    return Math.floor(hoursRaw * 3600);
  }
  const daysRaw = Number(process.env.ACCESS_SESSION_DAYS);
  if (Number.isFinite(daysRaw) && daysRaw > 0) {
    return Math.floor(daysRaw * 86400);
  }
  return DEFAULT_SESSION_HOURS * 3600;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function validateToken(
  candidate: string | null | undefined
): TokenValidationResult {
  if (!candidate) return { status: "invalid" };
  const trimmed = candidate.trim();
  if (!trimmed) return { status: "invalid" };

  const entries = getConfiguredTokenEntries();
  let matched: TokenEntry | null = null;

  for (const entry of entries) {
    if (constantTimeEqual(trimmed, entry.token)) {
      matched = entry;
    }
  }

  if (!matched) {
    return { status: "invalid" };
  }

  if (matched.expiresAtMs !== null && Date.now() > matched.expiresAtMs) {
    return { status: "expired", entry: matched };
  }

  return { status: "valid", entry: matched };
}

function getSigningSecret(): string {
  const rawEntries = getConfiguredTokenEntries()
    .map((e) => `${e.token}:${e.expiresAtMs ?? "never"}`)
    .join("|");
  const customSecret = process.env.ACCESS_SESSION_SECRET?.trim() ?? "";
  return `presentasi-hub-v1::${customSecret}::${rawEntries}`;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function signPayload(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(getSigningSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return toBase64Url(new Uint8Array(sig));
}

export async function createSessionCookie(entry?: TokenEntry): Promise<{
  value: string;
  maxAge: number;
}> {
  const nowSec = Math.floor(Date.now() / 1000);
  const defaultExpSec = nowSec + getSessionMaxAgeSeconds();

  let expSec = defaultExpSec;
  if (entry?.expiresAtMs !== null && entry?.expiresAtMs !== undefined) {
    const tokenExpSec = Math.floor(entry.expiresAtMs / 1000);
    expSec = Math.min(defaultExpSec, tokenExpSec);
  }

  const maxAge = Math.max(1, expSec - nowSec);
  const payload = `v1.${expSec}`;
  const sig = await signPayload(payload);

  return {
    value: `${payload}.${sig}`,
    maxAge,
  };
}

export async function verifySessionCookieValue(
  cookieValue: string | undefined | null
): Promise<boolean> {
  if (!cookieValue) return false;
  const parts = cookieValue.split(".");
  if (parts.length !== 3) return false;

  const [version, expRaw, sig] = parts;
  if (version !== "v1") return false;

  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }

  const expectedSig = await signPayload(`${version}.${expRaw}`);
  return constantTimeEqual(sig, expectedSig);
}

export function sanitizeNextPath(nextPath: string | null | undefined): string {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return "/";
  }
  if (nextPath.startsWith("/akses") || nextPath.startsWith("/api/auth")) {
    return "/";
  }
  return nextPath;
}
