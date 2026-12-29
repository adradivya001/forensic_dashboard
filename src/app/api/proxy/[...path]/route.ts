import { NextRequest, NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";

async function handleProxy(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const authed = await isAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_API_URL?.replace(/\/+$/, "");
  const adminKey = process.env.ADMIN_API_KEY;

  if (!baseUrl || !adminKey) {
    return NextResponse.json(
      { error: "NEXT_PUBLIC_SITE_API_URL or ADMIN_API_KEY is not configured." },
      { status: 500 }
    );
  }

  const { path } = await context.params;
  const targetPath = path.join("/");
  const search = req.nextUrl.search;
  const targetUrl = `${baseUrl}/api/${targetPath}${search}`;

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    "x-admin-api-key": adminKey,
  };

  let body: string | undefined;
  if (req.method !== "GET" && req.method !== "HEAD") {
    try {
      body = await req.text();
    } catch {
      body = undefined;
    }
  }

  try {
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: body && body.length > 0 ? body : undefined,
      cache: "no-store",
    });

    const contentType = upstream.headers.get("content-type") || "";
    const text = await upstream.text();

    if (contentType.includes("application/json")) {
      try {
        const json = JSON.parse(text);
        return NextResponse.json(json, { status: upstream.status });
      } catch {
        return new NextResponse(text, { status: upstream.status });
      }
    }

    return new NextResponse(text, { status: upstream.status });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to reach main website API";
    return NextResponse.json(
      { error: `Upstream API error: ${message}` },
      { status: 502 }
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
