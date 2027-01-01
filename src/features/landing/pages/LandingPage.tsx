import copy from '../../../lib/content/copy.json';
import type { Locale } from '../../../lib/content/types';
import { Brand } from '../../../ui/Brand';
import { useBookingDialog } from '../components/BookingDialog';
import { CallHours } from '../components/CallHours';
import { ContactLink } from '../components/ContactLink';
import { Development } from '../components/Development';
import { Header } from '../components/Header';
import { Hero } from '../components/Hero';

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

  return (
    <>
      <a className="skip" id="skip" href="#services">{text.skip}</a>
      <Header lang={lang} text={text} />
      <main id="top">
        <Hero text={text} booking={booking} />

        <div id="sections">
          <section className="section services" id="services">
            <div className="wrap">
              <div className="section-head">
                <div>
                  <div className="label">{services.label}</div>
                  <h2>{services.title}</h2>
                  <p className="intro-p">{services.intro}</p>
                  <p className="service-offer">{services.offer}</p>
                </div>
                <ul className="automation-examples">
                  {services.examples.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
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
              <figure className="diagram">
                <div className="diagram-label">{example.diagramLabel}</div>
                <div className="node-row">
                  {example.nodes.map((node) => (
                    <div className="node" key={node.label}>
                      <small>{node.label}</small>
                      <strong>{node.title}</strong>
                      <span>{node.description}</span>
                    </div>
                  ))}
                </div>
                <figcaption className="diagram-note">{example.note}</figcaption>
              </figure>
            </div>
          </section>

          <section className="section process" id="process">
            <div className="wrap process-layout">
              <Intro section={process} />
              <div className="steps">
                {process.steps.map((step, index) => (
                  <article className="step" key={step.title}>
                    <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.description}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <Development development={development} />

          <section className="section founder" id="about">
            <div className="wrap founder-layout">
              <figure className="founder-portrait">
                <img
                  src="/bryan-astacio.webp"
                  alt={about.portraitAlt}
                  width={800}
                  height={800}
                  loading="lazy"
                />
                <figcaption>
                  <strong>Bryan Astacio</strong>
                  <small>{about.role}</small>
                  <a className="secondary" href="https://www.linkedin.com/in/brya0x">LinkedIn ↗</a>
                </figcaption>
              </figure>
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
              <div>
                {faq.items.map(({ question, answer }) => (
                  <details key={question}>
                    <summary>{question}</summary>
                    <p>{answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          <section className="section closing" id="contact">
            <div className="wrap closing-layout">
              <Intro section={contact} />
              <div className="contact-note">
                <ContactLink text={text} booking={booking} />
                {!booking && <p>{contact.note}</p>}
                <CallHours schedule={contact.schedule} />
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="foot" id="footer">
        <div className="wrap foot-inner">
          <Brand label={text.brandLabel} />
          <a href="mailto:bryan@islandbuild.dev">bryan@islandbuild.dev</a>
          <a href="#top">{text.backToTop}</a>
          <small>© 2027 Island Build</small>
        </div>
      </footer>
      {bookingDialog}
    </>
  );
}
