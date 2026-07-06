export const runtime = "edge";

import { sql } from "@/lib/db";

export async function GET() {
  const data = await sql`
    SELECT *
    FROM logs
    ORDER BY created_at DESC
    LIMIT 10
  `;

  return Response.json({
    count: data.length,
    data,
  });
}

export async function POST(req: Request) {
  // Payload size validation
  const contentLength = Number(
    req.headers.get("content-length") || "0"
  );

  if (contentLength > 1024) {
    return Response.json(
      { error: "Payload Too Large" },
      { status: 413 }
    );
  }

  const body = await req.json();

  // Message validation
  if (!body.message) {
    return Response.json(
      { error: "Message is required" },
      { status: 400 }
    );
  }

  // Store in database
  await sql`
    INSERT INTO logs (message)
    VALUES (${body.message})
  `;

  return Response.json(
    { success: true },
    { status: 201 }
  );
}