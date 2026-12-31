import type { MouseEventHandler } from 'react';
import type { LandingCopy } from '../../../lib/content/types';

export type BookingLink = {
  open: MouseEventHandler<HTMLAnchorElement>;
};

export function ContactLink({ text, booking }: { text: LandingCopy; booking?: BookingLink }) {
  return (
    <a
      className="primary"
      href={text.emailDraft}
      aria-haspopup={booking ? 'dialog' : undefined}
      onClick={booking?.open}
    >
      {booking ? text.booking.title : text.call}
      {booking ? null : <> <span aria-hidden="true">↗</span></>}
    </a>
  );
}
