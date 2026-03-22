import { NextRequest } from 'next/server';

// Extend to 120 s (Vercel + self-hosted Next.js 14.1+)
export const maxDuration = 120;
export const dynamic = 'force-dynamic';

const BACKEND = process.env.BACKEND_URL ?? 'http://localhost:4000';

async function proxy(req: NextRequest): Promise<Response> {
  const backendUrl = `${BACKEND}${req.nextUrl.pathname}${req.nextUrl.search}`;

  const isGet = req.method === 'GET';
  const body = isGet ? undefined : await req.arrayBuffer();

  const upstream = await fetch(backendUrl, {
    method: req.method,
    headers: { 'Content-Type': 'application/json' },
    body: body ?? undefined,
    // Hard 110 s client timeout — stays under any 120 s server limit
    signal: AbortSignal.timeout(110_000),
  });

  const data = await upstream.arrayBuffer();

  return new Response(data, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') ?? 'application/json',
      ...(upstream.headers.get('Content-Disposition')
        ? { 'Content-Disposition': upstream.headers.get('Content-Disposition')! }
        : {}),
    },
  });
}

export async function GET(req: NextRequest) {
  return proxy(req);
}
export async function POST(req: NextRequest) {
  return proxy(req);
}
