import { afterEach, expect, test } from 'bun:test';
import { Database } from 'bun:sqlite';
import { onRequestGet } from '../functions/api/availability';
import { onRequestPost } from '../functions/api/book';
import { availableSlots } from '../server/booking/availability';
import type { BookingEnv } from '../server/booking/booking';

const realFetch = globalThis.fetch;
const realNow = Date.now;
const now = Date.parse('2027-01-08T12:00:00Z');
const start = '2027-01-11T13:00:00.000Z';
const origin = 'https://islandbuild.dev';
const schema = await Bun.file(new URL('../migrations/0001_booking_holds.sql', import.meta.url)).text();

afterEach(() => {
  globalThis.fetch = realFetch;
  Date.now = realNow;
});

test('availability skips weekends, honors booking window and uses strict overlaps', () => {
  const slots = availableSlots(now, [{ start: '2027-01-11T13:15:00Z', end: '2027-01-11T13:30:00Z' }],
    new Set([Date.parse('2027-01-11T13:30:00Z')]));
  expect(slots.slice(0, 2)).toEqual([start, '2027-01-11T13:45:00.000Z']);
  expect(slots.at(-1)).toBe('2027-01-21T20:45:00.000Z');
});

function fixture() {
  const sql = new Database(':memory:');
  sql.exec(schema);
  const env: BookingEnv = {
    GOOGLE_CLIENT_ID: 'test',
    GOOGLE_CLIENT_SECRET: 'test',
    GOOGLE_REFRESH_TOKEN: 'test',
    TURNSTILE_SECRET_KEY: 'test',
    BOOKINGS: {
      prepare(query) {
        let values: (string | number)[] = [];
        return {
          bind(...params) { values = params; return this; },
          async all<Row>() { return { results: sql.prepare(query).all(...values) as Row[] }; },
          async run() { return { meta: { changes: sql.prepare(query).run(...values).changes } }; },
        };
      },
    },
  };
  const input = (changes: object = {}) => new Request(origin + '/api/book', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ start, name: 'Demo Visitor', email: 'visitor@example.com', proof: 'test', ...changes }),
  });
  Date.now = () => now;
  return { env, input, sql };
}

test('only one visitor can book the same time and the availability response omits it', async () => {
  const { env, input, sql } = fixture();
  let events = 0;
  globalThis.fetch = (async (input: string, options?: RequestInit) => {
    const url = new URL(input);
    if (url.hostname === 'oauth2.googleapis.com') return Response.json({ access_token: 'demo' });
    if (url.hostname === 'challenges.cloudflare.com') {
      return Response.json({ success: true, hostname: 'islandbuild.dev', action: 'book_call' });
    }
    if (url.pathname.endsWith('/freeBusy')) return Response.json({ calendars: { primary: { busy: [] } } });
    if (url.pathname.endsWith('/events')) {
      events++;
      expect(url.searchParams.get('sendUpdates')).toBe('all');
      expect(url.searchParams.get('conferenceDataVersion')).toBe('1');
      expect(JSON.parse(String(options?.body)).attendees[0].email).toBe('visitor@example.com');
      return Response.json({ id: 'event' });
    }
    throw new Error('Unexpected URL');
  }) as typeof fetch;

  try {
    const results = await Promise.all([onRequestPost({ env, request: input() }),
      onRequestPost({ env, request: input() })]);
    expect(results.map(({ status }) => status).sort()).toEqual([201, 409]);
    expect(events).toBe(1);
    const availability = await onRequestGet({ env, request: new Request(origin + '/api/availability') });
    const data = await availability.json() as { slots: string[] };
    expect(data.slots).not.toContain(start);
    expect(data.slots).toContain('2027-01-11T13:15:00.000Z');
  } finally {
    sql.close();
  }
});

test('an event with an ambiguous upstream result keeps the slot held', async () => {
  const { env, input, sql } = fixture();
  globalThis.fetch = (async (value: string) => {
    const url = new URL(value);
    if (url.hostname === 'oauth2.googleapis.com') return Response.json({ access_token: 'demo' });
    if (url.hostname === 'challenges.cloudflare.com') {
      return Response.json({ success: true, hostname: 'islandbuild.dev', action: 'book_call' });
    }
    if (url.pathname.endsWith('/freeBusy')) return Response.json({ calendars: { primary: { busy: [] } } });
    return new Response(null, { status: 503 });
  }) as typeof fetch;
  try {
    const first = await onRequestPost({ env, request: input() });
    expect(await first.json()).toEqual({ error: 'unconfirmed' });
    const retry = await onRequestPost({ env, request: input() });
    expect(retry.status).toBe(409);
  } finally {
    sql.close();
  }
});
