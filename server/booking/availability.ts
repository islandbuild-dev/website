const minute = 60_000;
const day = 24 * 60 * minute;
const duration = 15 * minute;
const santoDomingoOffset = -4 * 60 * minute;

export type BusyRange = { start: string; end: string };

export function bookingWindow(now: number) {
  return { earliest: now + day, latest: now + 14 * day };
}

export function availableSlots(now: number, busy: BusyRange[], held: Set<number>) {
  const { earliest, latest } = bookingWindow(now);
  const starts: string[] = [];
  const blocked = busy.map(({ start, end }) => [Date.parse(start), Date.parse(end)]);
  const firstMidnight = Math.floor((earliest + santoDomingoOffset) / day) * day - santoDomingoOffset;

  for (let midnight = firstMidnight; midnight < latest; midnight += day) {
    const weekday = new Date(midnight + santoDomingoOffset).getUTCDay();
    if (weekday === 0) continue;
    const saturday = weekday === 6;
    const open = midnight + (saturday ? 9 : 18) * 60 * minute;
    const close = midnight + (saturday ? 13 : 21) * 60 * minute;
    for (let start = open; start < close; start += duration) {
      const end = start + duration;
      if (start < earliest || end > latest || held.has(start)) continue;
      if (blocked.some(([from, to]) => start < to && end > from)) continue;
      starts.push(new Date(start).toISOString());
    }
  }

  return starts;
}

export function slotEnd(start: number) {
  return start + duration;
}
