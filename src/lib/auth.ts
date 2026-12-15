import type { Role, Session, User } from "./types";

export class AuthError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = "AuthError";
    this.code = code;
  }
}

export async function login(
  email: string,
  password: string,
  role: Role
): Promise<Session> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, role }),
    cache: "no-store",
  });

  const data = (await res.json().catch(() => ({}))) as {
    user?: User;
    token?: string;
    expires_at?: string;
    error?: string;
    code?: string;
  };

  if (!res.ok || !data.user || !data.expires_at) {
    throw new AuthError(
      data.error ?? "Incorrect email or password",
      data.code
    );
  }

  return {
    user: data.user,
    token: data.token ?? "",
    expires_at: data.expires_at,
  };
}

export async function logout(): Promise<void> {
  await fetch("/api/auth/logout", {
    method: "POST",
    cache: "no-store",
  });
}

export async function getSession(): Promise<Session | null> {
  try {
    const res = await fetch("/api/auth/me", {
      method: "GET",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      authenticated?: boolean;
      user?: User;
      expires_at?: string;
    };
    if (!data.authenticated || !data.user || !data.expires_at) return null;
    return {
      user: data.user,
      token: "http-only",
      expires_at: data.expires_at,
    };
  } catch {
    return null;
  }
}
