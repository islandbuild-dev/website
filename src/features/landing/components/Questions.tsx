import { useRef, useState } from 'react';
import type { LandingCopy } from '../../../lib/content/types';

export function Questions({ faq }: Pick<LandingCopy, 'faq'>) {
  const list = useRef<HTMLDivElement>(null);
  const [allOpen, setAllOpen] = useState(true);

  function toggleAll() {
    list.current?.querySelectorAll('details').forEach(item => { item.open = !allOpen; });
  }

  return (
    <>
      <button type="button" className="toggle-all" aria-controls="answers" onClick={toggleAll}>
        {allOpen ? faq.hideAll : faq.showAll}
      </button>
      <div id="answers" ref={list}>
        {faq.items.map(({ question, answer }) => (
          <details open key={question} onToggle={() => setAllOpen(!list.current?.querySelector('details:not([open])'))}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </>
  );
}
