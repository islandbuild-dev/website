import type { LandingCopy } from '../../../lib/content/types';

export function ContactLink({ text }: { text: LandingCopy }) {
  return (
    <a className="primary" href={text.emailDraft}>
      {text.call}{' '}<span aria-hidden="true">↗</span>
    </a>
  );
}
