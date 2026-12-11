import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";

const SESSION_COOKIE_NAME = "budget_session";
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

const apiOrigin = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

interface BackendUser {
  _id: string;
  name: string;
  email: string;
  image?: string | null;
}

interface BackendSyncResponse {
  user: BackendUser;
  access_token: string;
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
  }

  const email = session.user.email;
  let accessToken = session.backendAccessToken;
  let user: BackendUser = {
    _id: session.backendUserId ?? session.user.id ?? "",
    name: session.user.name ?? "",
    email,
    image: session.user.image ?? null,
  };

  if (!accessToken) {
    if (!apiOrigin) {
      return NextResponse.json(
        { message: "API is not configured" },
        { status: 500 }
      );
    }

    const origin =
      request.headers.get("origin") ??
      process.env.AUTH_URL?.replace(/\/$/, "") ??
      "";
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (origin) headers.Origin = origin;

    try {
      const res = await fetch(`${apiOrigin}/api/user/google-sync`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          email,
          name: session.user.name,
          image: session.user.image,
        }),
        cache: "no-store",
      });
      if (!res.ok) {
        return NextResponse.json(
          { message: "Backend sync failed" },
          { status: 502 }
        );
      }
      const data = (await res.json()) as BackendSyncResponse;
      accessToken = data.access_token;
      user = data.user;
    } catch {
      return NextResponse.json(
        { message: "Backend sync failed" },
        { status: 502 }
      );
    }
  }

  const response = NextResponse.json(user);
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: accessToken,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api",
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
}
