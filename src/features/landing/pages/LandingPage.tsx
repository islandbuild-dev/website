import { useEffect, useRef } from 'react';
import { Comparison, Workbench } from '../components/Automation';
import { FlowArt } from '../components/FlowArt';
import { Questions } from '../components/Questions';
import copy from '../../../lib/content/copy.json';
import type { Locale } from '../../../lib/content/types';
import { Brand } from '../../../ui/Brand';
import { useBookingDialog } from '../components/BookingDialog';
import { CallHours } from '../components/CallHours';
import { DraftEmail } from '../components/ContactLink';
import { Development } from '../components/Development';
import { Header } from '../components/Header';
import { Hero } from '../components/Hero';

const scenes = ['idea', 'testing', 'build'] as const;

type SectionCopy = { label: string; title: string; intro?: string };

function Intro({ section }: { section: SectionCopy }) {
  return (
    <div>
      <div className="label">{section.label}</div>
      <h2>{section.title}</h2>
      {section.intro && <p className="intro-p">{section.intro}</p>}
    </div>
  );
}

export function LandingPage({ lang }: { lang: Locale }) {
  const text = copy[lang];
  const { services, example, process, development, about, faq, contact } = text;
  const { booking, bookingDialog } = useBookingDialog(text, lang);

  const page = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!page.current || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('entered');
        observer.unobserve(target);
      }
    }, { threshold: 0.15 });
    page.current
      .querySelectorAll('.workbench, .comparison, .storyboard, .founder-portrait, .foot')
      .forEach(item => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={page}>
      <a className="skip" id="skip" href="#services">{text.skip}</a>
      <Header lang={lang} text={text} />
      <main id="top">
        <Hero text={text} booking={booking} />

        <div id="sections">
          <section className="section services" id="services">
            <div className="wrap">
              <Intro section={services} />
              <p className="service-offer">{services.offer}</p>
              <Workbench services={services} />
              <div className="service-list">
                <h3>{services.other}</h3>
                {services.items.map((item) => (
                  <article className="service" key={item.name}>
                    <h4>{item.name}</h4>
                    <p>{item.description}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="section example" id="examples">
            <div className="wrap example-layout">
              <Intro section={example} />
              <Comparison example={example} />
            </div>
          </section>

          <section className="section process" id="process">
            <div className="wrap">
              <div className="process-intro">
                <div>
                  <div className="label">{process.label}</div>
                  <h2>{process.title}</h2>
                </div>
                <p className="intro-p">{process.intro}</p>
              </div>
              <div className="storyboard" role="radiogroup" aria-label={process.label}>
                {process.steps.map((step, index) => (
                  <label key={step.title}>
                    <input className="visually-hidden" type="radio" name="step" value={index} defaultChecked={index === 0} />
                    <FlowArt scene={scenes[index]} />
                    <span className="track" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                    <strong>{step.title}</strong>
                    <span>{step.description}</span>
                  </label>
                ))}
              </div>
            </div>
          </section>

          <Development development={development} />

          <section className="section founder" id="about">
            <div className="wrap founder-layout">
              <a className="founder-portrait" href="https://www.linkedin.com/in/brya0x" target="_blank" rel="noreferrer">
                <span className="portrait-frame">
                  <img
                    src="/bryan-astacio.webp"
                    alt={about.portraitAlt}
                    width={800}
                    height={800}
                    loading="lazy"
                  />
                </span>
                <span>
                  <strong>Bryan Astacio</strong>
                  <small>{about.role}</small>
                  <span className="profile-link">LinkedIn <span aria-hidden="true">↗</span></span>
                </span>
              </a>
              <div>
                <div className="label">{about.label}</div>
                <h2>{about.title}</h2>
                <p className="intro-p">{about.intro}</p>
                <div className="footnote">{about.note}</div>
              </div>
            </div>
          </section>

          <section className="section faq" id="faq">
            <div className="wrap faq-layout">
              <Intro section={faq} />
              <Questions faq={faq} />
            </div>
          </section>

          <section className="section closing" id="contact">
            <div className="wrap closing-layout">
              <div>
                <Intro section={contact} />
                <CallHours schedule={contact.schedule} />
              </div>
              <DraftEmail text={text} booking={booking} />
            </div>
          </section>
        </div>
      </main>

      <footer className="foot" id="footer">
        <div className="wrap foot-inner">
          <a href="mailto:bryan@islandbuild.dev">bryan@islandbuild.dev</a>
          <small>© 2027 Island Build</small>
          <a className="back-top" href="#header">{text.backToTop} <span aria-hidden="true">↑</span></a>
          <Brand label={text.brandLabel} />
        </div>
      </footer>
      {bookingDialog}
    </div>
  );
}
