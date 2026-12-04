export const ACCESS_COOKIE_NAME = "presentasi_access";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 hari

const encoder = new TextEncoder();

export function getConfiguredTokens(): string[] {
  const raw = [process.env.ACCESS_TOKEN ?? "", process.env.ACCESS_TOKENS ?? ""]
    .join(",")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  return Array.from(new Set(raw));
}

export function isTokenProtectionEnabled(): boolean {
  return getConfiguredTokens().length > 0;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function isValidToken(candidate: string | null | undefined): boolean {
  if (!candidate) return false;
  const trimmed = candidate.trim();
  if (!trimmed) return false;

  const tokens = getConfiguredTokens();
  let matched = false;
  for (const token of tokens) {
    if (constantTimeEqual(trimmed, token)) {
      matched = true;
    }
  }
  return matched;
}

function getSigningSecret(): string {
  const tokens = getConfiguredTokens().join("|");
  const customSecret = process.env.ACCESS_SESSION_SECRET?.trim() ?? "";
  return `presentasi-hub-v1::${customSecret}::${tokens}`;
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

export async function createSessionCookieValue(): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS;
  const payload = `v1.${exp}`;
  const sig = await signPayload(payload);
  return `${payload}.${sig}`;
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
