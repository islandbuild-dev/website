import { useRef } from 'react';
import type { LandingCopy } from '../../../lib/content/types';
import { useSignalFlow } from '../signal-flow/useSignalFlow';
import { ContactLink, type BookingLink } from './ContactLink';

export function Hero({ text, booking }: { text: LandingCopy; booking?: BookingLink }) {
  const { hero } = text;
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useSignalFlow(section, canvas);

  return (
    <section className="hero" id="hero" ref={section}>
      <div className="fallback" aria-hidden="true" />
      <canvas className="scene" id="scene" aria-hidden="true" ref={canvas} />
      <div className="veil" aria-hidden="true" />
      <div className="wrap" id="hero-copy">
        <div className="hero-content">
          <div className="eyebrow">{hero.eyebrow}</div>
          <h1>
            {hero.title}
            <span>{hero.accent}</span>
          </h1>
          <p>{hero.intro}</p>
          <div className="hero-buttons">
            <ContactLink text={text} booking={booking} />
            <a className="secondary" href="#services">
              {hero.explore} <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="meta">{hero.meta}</div>
        </div>
      </div>
    </section>
  );
}
