import type { MouseEventHandler } from 'react';
import type { LandingCopy } from '../../../lib/content/types';

export type BookingLink = {
  open: MouseEventHandler<HTMLAnchorElement>;
};

export function ContactLink({ text, booking }: { text: LandingCopy; booking?: BookingLink }) {
  return (
    <div className="contact-actions">
      <a
        className="primary"
        href={text.emailDraft}
        aria-haspopup={booking ? 'dialog' : undefined}
        onClick={booking?.open}
      >
        {booking ? text.booking.call : text.call}
        {!booking && <span aria-hidden="true">↗</span>}
      </a>
      <a className="secondary" href="mailto:bryan@islandbuild.dev">bryan@islandbuild.dev</a>
    </div>
  );
}
