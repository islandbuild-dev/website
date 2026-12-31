import { availableSlots, bookingWindow } from '../../server/booking/availability';
import { bookingConfigured, bookingResponse, heldSlots, type BookingContext } from '../../server/booking/booking';
import { calendarClient } from '../../server/booking/google';

export async function onRequestGet({ env }: BookingContext) {
  if (!bookingConfigured(env)) return bookingResponse(503, { error: 'unavailable' });

  try {
    const now = Date.now();
    const { earliest, latest } = bookingWindow(now);
    const google = await calendarClient(env);
    const [busy, held] = await Promise.all([google.busy(earliest, latest), heldSlots(env.BOOKINGS, now)]);
    return bookingResponse(200, { slots: availableSlots(now, busy, held) });
  } catch {
    return bookingResponse(503, { error: 'unavailable' });
  }
}
