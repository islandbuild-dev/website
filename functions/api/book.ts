import { availableSlots, slotEnd } from '../../server/booking/availability';
import { bookingConfigured, bookingResponse, verifyVisitor, type BookingContext } from '../../server/booking/booking';
import { calendarClient } from '../../server/booking/google';

function parseBooking(value: unknown) {
  if (typeof value !== 'object' || value === null) return;
  const { start, name, email, proof } = value as Record<string, unknown>;
  if (typeof start !== 'string' || typeof name !== 'string' ||
      typeof email !== 'string' || typeof proof !== 'string') return;
  const timestamp = Date.parse(start);
  const guest = name.trim();
  const address = email.trim();
  if (!Number.isFinite(timestamp) || !guest || guest.length > 100 || /[\u0000-\u001f\u007f]/.test(guest) ||
      address.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address) || !proof || proof.length > 2048) return;
  return { timestamp, guest, address, proof };
}

async function readBooking(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return parseBooking(JSON.parse(body + decoder.decode()));
      bytes += value.byteLength;
      if (bytes > 4096) return;
      body += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}

export async function onRequestPost({ env, request }: BookingContext) {
  const url = new URL(request.url);
  if (request.headers.get('Origin') !== url.origin ||
      request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') {
    return bookingResponse(403, { error: 'invalid' });
  }
  if (!bookingConfigured(env)) return bookingResponse(503, { error: 'unavailable' });

  let booking;
  try {
    booking = await readBooking(request);
  } catch {
    return bookingResponse(400, { error: 'invalid' });
  }
  if (!booking) return bookingResponse(400, { error: 'invalid' });

  const { timestamp, guest, address, proof } = booking;
  const now = Date.now();
  if (!availableSlots(now, [], new Set()).includes(new Date(timestamp).toISOString())) {
    return bookingResponse(409, { error: 'slot_taken' });
  }

  const id = crypto.randomUUID().replaceAll('-', '');
  const db = env.BOOKINGS;
  let reserved = false;
  let eventMayExist = false;
  try {
    if (!await verifyVisitor(env.TURNSTILE_SECRET_KEY, proof, url.hostname)) {
      return bookingResponse(403, { error: 'verification' });
    }

    const google = await calendarClient(env);
    await db.prepare('DELETE FROM booking_holds WHERE release_at <= ?').bind(now).run();
    const claim = await db.prepare(
      'INSERT OR IGNORE INTO booking_holds (slot_start, event_id, release_at) VALUES (?, ?, ?)',
    ).bind(timestamp, id, timestamp).run();
    if (!claim.meta.changes) return bookingResponse(409, { error: 'slot_taken' });
    reserved = true;

    const end = slotEnd(timestamp);
    if ((await google.busy(timestamp, end)).length) {
      return bookingResponse(409, { error: 'slot_taken' });
    }

    eventMayExist = true;
    const created = await google.createEvent(id, timestamp, end, guest, address);
    if (!created) {
      eventMayExist = false;
      return bookingResponse(503, { error: 'unavailable' });
    }

    // Calendar owns confirmed bookings. Keep the hold briefly while FreeBusy catches up.
    await db.prepare('UPDATE booking_holds SET release_at = ? WHERE event_id = ?')
      .bind(Date.now() + 10 * 60_000, id).run().catch(() => {});
    return bookingResponse(201, { start: new Date(timestamp).toISOString() });
  } catch {
    return bookingResponse(503, { error: eventMayExist ? 'unconfirmed' : 'unavailable' });
  } finally {
    if (reserved && !eventMayExist) {
      await db.prepare('DELETE FROM booking_holds WHERE event_id = ?').bind(id).run().catch(() => {});
    }
  }
}
