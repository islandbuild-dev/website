import { useState, type MouseEventHandler } from 'react';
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

export function draftWithNote(emailDraft: string, note: string) {
  if (!note.trim()) return emailDraft;
  const draft = new URL(emailDraft);
  const body = draft.searchParams.get('body') ?? '';
  // Both localized drafts leave a blank line after the question about the business.
  draft.searchParams.set('body', body.replace(':\n\n', () => ':\n' + note.trim() + '\n\n'));
  return draft.href.replaceAll('+', '%20');
}

export function DraftEmail({ text, booking }: { text: LandingCopy; booking?: BookingLink }) {
  const [note, setNote] = useState('');
  const { contact } = text;
  return (
    <div className="draft">
      <label>
        {contact.prompt}
        <textarea rows={3} maxLength={350} placeholder={contact.placeholder} value={note}
          onChange={event => setNote(event.target.value)} />
      </label>
      <a className="primary" href={draftWithNote(text.emailDraft, note)}>
        {text.call}
        <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 20 20 4M5 4h15v15" />
        </svg>
      </a>
      <p aria-live="polite">{note.trim() ? <span>{contact.included}</span> : contact.note}</p>
      <div className="contact-actions">
        <a className="secondary" href="mailto:bryan@islandbuild.dev">bryan@islandbuild.dev</a>
        {booking && <a className="secondary" href={text.emailDraft} aria-haspopup="dialog" onClick={booking.open}>{text.booking.call}</a>}
      </div>
    </div>
  );
}
