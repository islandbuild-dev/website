import { useRef, useState, type MouseEvent } from 'react';
import type { LandingCopy, Locale } from '../../../lib/content/types';
import { BookingForm } from './BookingForm';

const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim();

export function useBookingDialog(text: LandingCopy, lang: Locale) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  if (!siteKey) return {};

  function show(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const modal = dialog.current;
    if (!modal || typeof modal.showModal !== 'function') return;
    event.preventDefault();
    modal.showModal();
    setOpen(true);
  }

  return {
    booking: { open: show },
    bookingDialog: (
      <dialog
        className="booking-dialog"
        aria-labelledby="booking-title"
        ref={dialog}
        onClose={() => setOpen(false)}
      >
        <div className="booking-dialog-header">
          <h2 id="booking-title">{text.booking.title}</h2>
          <button type="button" aria-label={text.booking.close} onClick={() => dialog.current?.close()}>
            <span aria-hidden="true">×</span>
          </button>
        </div>
        {open && <BookingForm text={text.booking} lang={lang} siteKey={siteKey} emailDraft={text.emailDraft} />}
      </dialog>
    ),
  };
}
