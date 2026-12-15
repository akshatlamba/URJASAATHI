import type { Session } from "./types";

export const SESSION_COOKIE_NAME = "urjasathi_session";
export const MOCK_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeSessionCookie(session: Session): string {
  return toBase64Url(JSON.stringify(session));
}

export type ParsedCookieResult =
  | { status: "missing" }
  | { status: "expired"; session: Session }
  | { status: "valid"; session: Session };

export function parseSessionCookie(rawValue: string | undefined): ParsedCookieResult {
  if (!rawValue) return { status: "missing" };
  try {
    const json = fromBase64Url(rawValue);
    const parsed = JSON.parse(json) as Partial<Session>;
    if (
      !parsed ||
      !parsed.user ||
      !parsed.user.id ||
      !parsed.user.role ||
      !parsed.token ||
      !parsed.expires_at
    ) {
      return { status: "missing" };
    }
    const expiresMs = Date.parse(parsed.expires_at);
    if (Number.isNaN(expiresMs) || expiresMs <= Date.now()) {
      return { status: "expired", session: parsed as Session };
    }
    return { status: "valid", session: parsed as Session };
  } catch {
    return { status: "missing" };
  }
}
