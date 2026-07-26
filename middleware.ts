import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export async function middleware(request: NextRequest) {
  try {
    // Get client IP
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0] ??
      "127.0.0.1";

    // CORS Protection
    const origin = request.headers.get("origin");

    const allowedOrigins = [
      "http://localhost:3000",
    ];

    if (origin && !allowedOrigins.includes(origin)) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    // Rate Limiting
    const key = `rate-limit:${ip}`;

    const requests = (await redis.incr(key)) as number;

    if (requests === 1) {
      await redis.expire(key, 10);
    }

    if (requests > 50) {
      return NextResponse.json(
        { error: "Too Many Requests" },
        { status: 429 }
      );
    }

    // Security Headers
    const response = NextResponse.next();

    response.headers.set(
      "X-Content-Type-Options",
      "nosniff"
    );

    response.headers.set(
      "X-Frame-Options",
      "DENY"
    );

    return response;
  } catch (error: unknown) {
    return NextResponse.json(
      {
        error: "Internal Middleware Error",
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

export const config = {
  matcher: "/api/:path*",
};