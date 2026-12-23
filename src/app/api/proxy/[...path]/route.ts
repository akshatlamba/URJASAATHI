import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  parseSessionCookie,
  SESSION_COOKIE_NAME,
} from "@/lib/session-cookie";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "http://localhost:8000";

const ALLOWED_PREFIXES = new Set([
  "complaints",
  "dashboard",
  "model",
  "audit-log",
  "users",
  "uploads",
  "otp",
  "interruptions",
  "outages",
  "notifications",
  "technician",
  "intelligence",
  "sla",
  "feedback",
  "languages",
  "integrations",
]);

function isSafeSegment(segment: string): boolean {
  return (
    segment.length > 0 &&
    segment !== "." &&
    segment !== ".." &&
    !segment.includes("\\")
  );
}

async function forwardRequest(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  if (
    !Array.isArray(path) ||
    path.length === 0 ||
    !ALLOWED_PREFIXES.has(path[0]) ||
    !path.every(isSafeSegment)
  ) {
    return NextResponse.json(
      { error: "Disallowed or invalid API path" },
      { status: 400 }
    );
  }

  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const parsed = parseSessionCookie(rawCookie);

  const incomingUrl = new URL(request.url);
  const encodedPath = path.map((seg) => encodeURIComponent(seg)).join("/");
  const targetUrl = `${API_BASE_URL}/api/${encodedPath}${incomingUrl.search}`;

  const headers: Record<string, string> = {
    Accept: request.headers.get("accept") ?? "*/*",
  };
  const contentType = request.headers.get("content-type");
  if (contentType) {
    headers["Content-Type"] = contentType;
  }
  if (parsed.status === "valid" && parsed.session.token) {
    headers.Authorization = `Bearer ${parsed.session.token}`;
  }

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const body = hasBody ? await request.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: body && body.byteLength > 0 ? body : undefined,
      cache: "no-store",
    });

    const responseBuffer = await upstream.arrayBuffer();
    return new NextResponse(responseBuffer, {
      status: upstream.status,
      headers: {
        "Content-Type":
          upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control":
          path[0] === "uploads" && request.method === "GET"
            ? "public, max-age=86400"
            : "no-store, no-cache, must-revalidate, private",
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Backend API unavailable";
    return NextResponse.json(
      { error: `Upstream API unreachable: ${message}` },
      { status: 502 }
    );
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  return forwardRequest(request, context);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  return forwardRequest(request, context);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  return forwardRequest(request, context);
}
