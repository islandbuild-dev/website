import { expect, test } from 'bun:test';
import { easternZone } from '../src/features/landing/components/CallHours';

test('US Eastern hours switch at the spring and fall time changes', () => {
  expect(easternZone(new Date('2027-03-14T06:59:59Z'))).toBe('EST');
  expect(easternZone(new Date('2027-03-14T07:00:00Z'))).toBe('EDT');
  expect(easternZone(new Date('2027-11-07T05:59:59Z'))).toBe('EDT');
  expect(easternZone(new Date('2027-11-07T06:00:00Z'))).toBe('EST');
});
