import { useState } from 'react';
import type { LandingCopy } from '../../../lib/content/types';

const paths = {
  mail: 'M2 5h20v14H2z M2 5l10 8L22 5',
  book: 'M5 3h15v18H5z M3 7h4M3 12h4M3 17h4 M10 8h6m-6 4h4',
  bell: 'M4 18h16l-2-3V9a6 6 0 0 0-12 0v6z M10 21q2 2 4 0 M12 1v2',
  page: 'M5 2h9l5 5v15H5z M14 2v6h5M9 12h6m-6 4h4',
  contact: 'M4 20a8 6 0 0 1 16 0z M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  check: 'M4 12l5 5L20 6',
};
const tasks = ['book', 'bell', 'page'] as const;
const nodes = ['mail', 'contact', 'bell'] as const;

function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className="automation-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path pathLength="1" d={paths[name]} />
    </svg>
  );
}

export function Workbench({ services }: Pick<LandingCopy, 'services'>) {
  const [index, select] = useState(0);
  return (
    <div className="workbench">
      <ul className="automation-examples">
        {services.examples.map((task, i) => (
          <li key={task}>
            <button type="button" aria-pressed={i === index} onClick={() => select(i)}>
              <Icon name={tasks[i]} />
              <span>{task}</span>
            </button>
          </li>
        ))}
      </ul>
      <figure aria-live="polite" aria-atomic="true">
        <svg viewBox="0 0 360 166" aria-hidden="true" key={index}>
          <g fill="none" stroke="var(--line)" strokeWidth="1.5">
            <path d="M0 20H32Q50 20 50 36T67 52H127M0 146H32Q50 146 50 130T67 114H127M0 83H105" />
            <path d="M255 83H360M232 52H291Q310 52 310 36T329 20H360M232 114H291Q310 114 310 130T329 146H360" />
            <path className="wire" pathLength="1" d="M0 83H360" />
          </g>
          <g stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" fill="var(--bg)">
            <g className="envelope">
              <rect x="42" y="65" width="48" height="36" rx="5" />
              <path d="M44 68l22 16 22-16" fill="none" />
            </g>
            <g className="destination">
              <circle cx="180" cy="83" r="62" fill="var(--surface)" stroke="var(--line)" />
              <path transform="translate(144 47) scale(3)" strokeWidth=".85" d={paths[tasks[index]]} />
            </g>
            <g className="arrival">
              <circle cx="296" cy="83" r="21" fill="var(--cta)" stroke="var(--cta)" />
              <path d={paths.check} transform="translate(284 71)" stroke="var(--cta-text)" fill="none" strokeWidth="2.8" />
            </g>
          </g>
        </svg>
        <figcaption>{services.triggers[index]} <span aria-hidden="true">→</span> {services.results[index]}</figcaption>
      </figure>
    </div>
  );
}

export function Comparison({ example }: Pick<LandingCopy, 'example'>) {
  return (
    <figure className="comparison" aria-label={example.diagramLabel}>
      <div className="modes">
        {(['manual', 'automatic'] as const).map(mode => (
          <label key={mode}>
            <input className="visually-hidden" type="radio" name="mode" value={mode} defaultChecked={mode === 'automatic'} />
            {example[mode]}
          </label>
        ))}
      </div>
      <ol aria-live="polite">
        {example.nodes.map((node, index) => (
          <li key={node.label}>
            <Icon name={nodes[index]} />
            <small>{node.label}</small>
            <strong className="manual">{node.manual}</strong>
            <strong className="automatic">{node.automatic}</strong>
            <Icon name="check" />
          </li>
        ))}
      </ol>
      <figcaption>{example.note}</figcaption>
    </figure>
  );
}
