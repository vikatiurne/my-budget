import { NextRequest, NextResponse } from "next/server";

const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:5001";

async function proxy(
  req: NextRequest,
  pathParams: { path: string[] }
): Promise<NextResponse> {
  const path = pathParams.path ? pathParams.path.join("/") : "";
  const url = `${API_ORIGIN}/api/trip-budget/${path}${req.nextUrl.search ?? ""}`;

  const body = req.body ? await req.arrayBuffer() : undefined;

  const headers: Record<string, string> = {};
  req.headers.forEach((value, key) => {
    if (
      key.toLowerCase() === "host" ||
      key.toLowerCase() === "content-length"
    ) {
      return;
    }
    headers[key] = value;
  });

  const res = await fetch(url, {
    method: req.method,
    headers,
    body,
    credentials: "include",
  });

  const responseHeaders: Record<string, string> = {};
  res.headers.forEach((value, key) => {
    responseHeaders[key] = value;
  });

  const data = await res.arrayBuffer();

  return new NextResponse(data, {
    status: res.status,
    statusText: res.statusText,
    headers: responseHeaders,
  });
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(req, await context.params);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(req, await context.params);
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(req, await context.params);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(req, await context.params);
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(req, await context.params);
}
