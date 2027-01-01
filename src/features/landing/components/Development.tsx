import { useEffect, useRef, useState } from 'react';
import type { LandingCopy } from '../../../lib/content/types';
import { FlowArt } from './FlowArt';

type Flow = LandingCopy['development']['flow'];

const practices = [
  { key: 'access', icon: 'M12 2 4 5v6c0 5 3 8 8 11 5-3 8-6 8-11V5L12 2Z M9 12l2 2 4-5' },
  { key: 'checks', icon: 'M3 6l2 2 4-5 M13 6h8 M3 16l2 2 4-5 M13 16h8' },
  { key: 'maintenance', icon: 'M3 3h7v7H3z M3 14h7v7H3z M14 14h7v7h-7z M17.5 2 22 6.5 17.5 11 13 6.5Z' },
] as const;

const checkIcons = {
  unit: 'M9 3h6m-5 0v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M8 14h8m-6 3h.1m3 1h.1',
  integration: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5m2 6a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19',
  ux: 'M15 21H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v5M9 5h3m-3 13h2m1-9 10 5-4 1-2 4Z',
  security: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM8.5 12l2.5 2.5 5-6',
  visibility: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-2 6 6 6M5 11h2l2-5 2 8 2-5h2',
  design: 'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM2 9h20M9 9v11m4-7h5m-5 3h3',
};

type Check = readonly [keyof typeof checkIcons, Flow['idea']];

function Checks({ items }: { items: readonly Check[] }) {
  return (
    <ul role="list">
      {items.map(([icon, item]) => (
        <li key={icon}>
          <svg className="check-icon" aria-hidden="true" width="42" height="42" viewBox="0 0 24 24">
            <path d={checkIcons[icon]} />
          </svg>
          <div><strong>{item.title}</strong><span>{item.text}</span></div>
        </li>
      ))}
    </ul>
  );
}

function SolutionFlow({ flow }: { flow: Flow }) {
  const [iteration, replay] = useState(0);
  const figure = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = figure.current;
    if (!root || !('IntersectionObserver' in window)) return;
    root.classList.add('ready');
    // Only stagger the steps that enter together. Offscreen rows wait for the reader.
    const observer = new IntersectionObserver((entries) => {
      let delay = 0;
      for (const { target, intersectionRatio } of entries) {
        if (!(target instanceof HTMLElement) || intersectionRatio < 0.55) continue;
        observer.unobserve(target);
        target.style.setProperty('--at', `${delay}ms`);
        target.classList.add('lit');
        delay += 360;
      }
    }, { threshold: 0.55 });
    root.querySelectorAll('.workflow-steps li:not(.workflow-checks)').forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [iteration]);

  const { testing, review } = flow;
  const stages = [
    { id: 'idea', ...flow.idea },
    { id: 'plan', ...flow.plan },
    { id: 'build', ...flow.build },
    { id: 'testing', title: testing.title, items: [['unit', testing.unit], ['integration', testing.integration], ['ux', testing.ux]] },
    { id: 'review', title: review.title, items: [['security', review.security], ['visibility', review.visibility], ['design', review.design]] },
    { id: 'solution', ...flow.solution },
  ] as const;

  return (
    <figure ref={figure} className="workflow" id="idea-to-solution">
      <figcaption>
        <div>
          <strong>{flow.caption}</strong>
          <span>{flow.example}</span>
        </div>
        <button type="button" onClick={() => replay((value) => value + 1)}>
          <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M3 8a7 7 0 1 1 1 6M3 2v6h6" />
          </svg>
          <span>{flow.replay}</span>
        </button>
      </figcaption>
      <ol className="workflow-steps" role="list" key={iteration}>
        {stages.map((stage, index) => (
          <li key={stage.id} className={'items' in stage ? 'workflow-checks' : 'workflow-' + stage.id}>
            {'text' in stage && <FlowArt scene={stage.id} />}
            <div className="workflow-label">
              <strong><small aria-hidden="true">{String(index + 1).padStart(2, '0')}</small>{stage.title}</strong>
              {'text' in stage && <span>{stage.text}</span>}
            </div>
            {'items' in stage && <Checks items={stage.items} />}
          </li>
        ))}
      </ol>
    </figure>
  );
}

export function Development({ development }: { development: LandingCopy['development'] }) {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!section.current || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
      for (const { target, intersectionRatio } of entries) {
        target.classList.toggle('in-view', intersectionRatio >= 0.25);
      }
    }, { threshold: 0.25 });
    section.current.querySelectorAll('.practices > div').forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={section} className="section development" id="development">
      <div className="wrap">
        <div className="section-head">
          <div>
            <div className="label">{development.label}</div>
            <h2>{development.title}</h2>
          </div>
          <p className="intro-p">{development.intro}</p>
        </div>
        <SolutionFlow flow={development.flow} />
        <div className="practices">
          {practices.map(({ key, icon }) => (
            <div key={key}>
              <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24">
                <path pathLength="1" d={icon} />
              </svg>
              <h3>{development[key].title}</h3>
              <p>{development[key].description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
