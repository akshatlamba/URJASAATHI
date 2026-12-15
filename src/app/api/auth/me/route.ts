import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  parseSessionCookie,
  SESSION_COOKIE_NAME,
} from "@/lib/session-cookie";

export async function GET() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const parsed = parseSessionCookie(raw);

  if (parsed.status !== "valid") {
    const response = NextResponse.json(
      {
        authenticated: false,
        expired: parsed.status === "expired",
        user: null,
      },
      {
        status: 401,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, private",
        },
      }
    );
    if (parsed.status === "expired") {
      response.cookies.delete(SESSION_COOKIE_NAME);
    }
    return response;
  }

  return NextResponse.json(
    {
      authenticated: true,
      user: parsed.session.user,
      expires_at: parsed.session.expires_at,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
      },
    }
  );
}
