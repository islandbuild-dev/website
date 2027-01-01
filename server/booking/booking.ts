import type { GoogleCredentials } from './google';

type Statement = {
  bind(...values: (string | number)[]): Statement;
  all<Row>(): Promise<{ results: Row[] }>;
  run(): Promise<{ meta: { changes: number } }>;
};

export type BookingEnv = GoogleCredentials & {
  BOOKINGS: { prepare(query: string): Statement };
  TURNSTILE_SECRET_KEY: string;
};

export type BookingContext = { env: BookingEnv; request: Request };

export function bookingResponse(status: number, body: object) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

export function bookingConfigured(env: BookingEnv) {
  return Boolean(env.BOOKINGS && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET &&
    env.GOOGLE_REFRESH_TOKEN && env.TURNSTILE_SECRET_KEY);
}

export async function verifyVisitor(secret: string, token: string, hostname: string) {
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Turnstile could not be reached');
  const result = await response.json() as { success?: boolean; hostname?: string; action?: string };
  return result.success && result.hostname === hostname && result.action === 'book_call';
}

export async function heldSlots(db: BookingEnv['BOOKINGS'], now: number) {
  const { results } = await db.prepare(
    'SELECT slot_start FROM booking_holds WHERE slot_start >= ? AND release_at > ?',
  ).bind(now, now).all<{ slot_start: number }>();
  return new Set(results.map(({ slot_start }) => slot_start));
}
