import { NextResponse } from "next/server";
import { validateMockCredentials } from "@/lib/mocks/users";
import {
  encodeSessionCookie,
  MOCK_SESSION_TTL_MS,
  SESSION_COOKIE_NAME,
} from "@/lib/session-cookie";
import type { Role, Session } from "@/lib/types";

const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS !== "false";
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "http://localhost:8000";

function authDelay(): Promise<void> {
  const ms = 420 + Math.floor(Math.random() * 260); // 420-680ms
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      role?: Role;
    };

    const email = body.email ?? "";
    const password = body.password ?? "";
    const role: Role = body.role ?? "OPERATOR";

    let session: Session;

    if (USE_MOCKS) {
      await authDelay();
      const validation = validateMockCredentials(email, password, role);
      if (!validation.ok || !validation.user) {
        return NextResponse.json(
          { error: validation.error ?? "Authentication failed", code: validation.code },
          { status: validation.code === "ROLE_MISMATCH" ? 403 : 401 }
        );
      }
      session = {
        user: validation.user,
        token: `mock-token-${validation.user.role.toLowerCase()}-${Date.now()}`,
        expires_at: new Date(Date.now() + MOCK_SESSION_TTL_MS).toISOString(),
      };
    } else {
      const upstream = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role }),
        cache: "no-store",
      });

      if (!upstream.ok) {
        const errPayload = (await upstream.json().catch(() => ({}))) as {
          error?: string;
          detail?: string;
        };
        return NextResponse.json(
          {
            error:
              errPayload.error ??
              errPayload.detail ??
              "Incorrect email or password",
          },
          { status: upstream.status }
        );
      }

      session = (await upstream.json()) as Session;
      if (session.user.role !== role) {
        const label =
          role === "CONSUMER"
            ? "a Consumer"
            : role === "OPERATOR"
              ? "an Operator"
              : role === "TECHNICIAN"
                ? "a Technician"
                : "an Admin";
        return NextResponse.json(
          {
            error: `This account is not ${label} account`,
            code: "ROLE_MISMATCH",
          },
          { status: 403 }
        );
      }
    }

    const ttlSeconds = Math.max(
      60,
      Math.floor((Date.parse(session.expires_at) - Date.now()) / 1000)
    );

    const response = NextResponse.json(
      {
        user: session.user,
        token: session.token,
        expires_at: session.expires_at,
      },
      { status: 200 }
    );

    response.cookies.set(SESSION_COOKIE_NAME, encodeSessionCookie(session), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ttlSeconds,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to process sign-in request" },
      { status: 400 }
    );
  }
}
