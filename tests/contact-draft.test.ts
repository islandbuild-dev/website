import { expect, test } from 'bun:test';
import copy from '../src/lib/content/copy.json';
import { draftWithNote } from '../src/features/landing/components/ContactLink';

test('a contact note stays in the localized message body and keeps the time prompt', () => {
  const note = 'Quotations & café + 50%? #1\n$&bcc=other@example.com';
  for (const { emailDraft } of Object.values(copy)) {
    expect(draftWithNote(emailDraft, '  ')).toBe(emailDraft);
    const original = new URL(emailDraft);
    const draft = new URL(draftWithNote(emailDraft, note));
    expect(draft.pathname).toBe(original.pathname);
    expect(draft.searchParams.get('subject')).toBe(original.searchParams.get('subject'));
    expect(draft.searchParams.has('bcc')).toBe(false);
    const body = draft.searchParams.get('body')!;
    expect(body).toContain('\n' + note + '\n\n');
    expect(body.replace(note + '\n', '')).toBe(original.searchParams.get('body')!);
  }
});
