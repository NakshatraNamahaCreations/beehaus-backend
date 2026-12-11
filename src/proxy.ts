import { NextResponse, type NextRequest } from "next/server";

/**
 * CORS: the website (bhaus.in) and the admin panel (admin.bhaus.in) are other sites, so the browser
 * asks before it lets them call this API. Only the origins listed in CORS_ORIGINS (comma-separated)
 * get an answer; cookies are allowed so the admin login (the bh_admin cookie) works.
 */
const DEFAULT_ORIGINS = "https://bhaus.in,https://www.bhaus.in,https://admin.bhaus.in,http://localhost:3000,http://localhost:3001";

const allowed = () =>
  (process.env.CORS_ORIGINS || DEFAULT_ORIGINS)
    .split(",")
    .map((o) => o.trim().replace(/\/$/, ""))
    .filter(Boolean);

function corsHeaders(origin: string | null) {
  const headers = new Headers();
  if (origin && allowed().includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    headers.set("Access-Control-Max-Age", "86400");
  }
  headers.set("Vary", "Origin");
  return headers;
}

export function proxy(req: NextRequest) {
  const headers = corsHeaders(req.headers.get("origin"));
  // The browser's "may I?" question before a POST / PUT / DELETE from another site
  if (req.method === "OPTIONS") return new NextResponse(null, { status: 204, headers });
  const res = NextResponse.next();
  headers.forEach((value, key) => res.headers.set(key, value));
  return res;
}

export const config = { matcher: ["/api/:path*"] };
