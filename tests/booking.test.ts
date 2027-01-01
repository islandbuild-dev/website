import { afterEach, expect, test } from 'bun:test';
import { Database } from 'bun:sqlite';
import { onRequestGet } from '../functions/api/availability';
import { onRequestPost } from '../functions/api/book';
import { availableSlots } from '../server/booking/availability';
import type { BookingEnv } from '../server/booking/booking';

const realFetch = globalThis.fetch;
const realNow = Date.now;
const now = Date.parse('2027-01-08T12:00:00Z');
const start = '2027-01-09T13:00:00.000Z';
const origin = 'https://islandbuild.dev';
const schema = await Bun.file(new URL('../migrations/0001_booking_holds.sql', import.meta.url)).text();

afterEach(() => {
  globalThis.fetch = realFetch;
  Date.now = realNow;
});

test('Santo Domingo hours cover Saturday mornings and weekday evenings across UTC midnight', () => {
  const slots = availableSlots(now, [], new Set());
  expect(slots[0]).toBe(start);
  expect(slots[15]).toBe('2027-01-09T16:45:00.000Z');
  expect(slots[16]).toBe('2027-01-11T22:00:00.000Z');
  expect(slots[27]).toBe('2027-01-12T00:45:00.000Z');
  expect(slots[28]).toBe('2027-01-12T22:00:00.000Z');
  expect(slots.at(-1)).toBe('2027-01-22T00:45:00.000Z');
  expect(slots).toHaveLength(2 * 16 + 9 * 12);
});

test('availability honors 24-hour notice, 14-day cutoff, busy times and holds', () => {
  const slots = availableSlots(Date.parse('2027-01-08T13:01:00Z'),
    [{ start: '2027-01-09T13:30:00Z', end: '2027-01-09T13:45:00Z' }],
    new Set([Date.parse('2027-01-09T13:45:00Z')]));
  expect(slots.slice(0, 2)).toEqual(['2027-01-09T13:15:00.000Z', '2027-01-09T14:00:00.000Z']);
  const evening = availableSlots(Date.parse('2027-01-08T22:29:00Z'), [], new Set());
  expect(evening.at(-1)).toBe('2027-01-22T22:00:00.000Z');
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

test('the booking API rejects weekday office hours, Sundays and times after closing', async () => {
  const { env, input, sql } = fixture();
  try {
    for (const start of ['2027-01-11T13:00Z', '2027-01-10T14:00Z', '2027-01-09T17:00Z', '2027-01-12T01:00Z']) {
      const response = await onRequestPost({ env, request: input({ start }) });
      expect(response.status).toBe(409);
    }
  } finally {
    sql.close();
  }
});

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
      const event = JSON.parse(String(options?.body));
      expect(event.attendees[0].email).toBe('visitor@example.com');
      expect(event.start.dateTime).toBe(start);
      expect(event.end.dateTime).toBe('2027-01-09T13:15:00.000Z');
      expect(event.conferenceData.createRequest.conferenceSolutionKey.type).toBe('hangoutsMeet');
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
    expect(data.slots).toContain('2027-01-09T13:15:00.000Z');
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
