import { useEffect, useRef } from 'react';
import type { LandingCopy, Locale } from '../../../lib/content/types';
import metadata from '../../../lib/content/metadata.json';
import { Brand } from '../../../ui/Brand';
import { bindMenuDismissal } from './menu-dismissal';

const languages = { en: 'English', es: 'Español' };

export function Header({ lang, text }: { lang: Locale; text: LandingCopy }) {
  const language = useRef<HTMLDetailsElement>(null);
  const mobile = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (language.current && mobile.current) {
      return bindMenuDismissal(language.current.ownerDocument, [
        language.current,
        mobile.current,
      ]);
    }
  }, []);

  const links = Object.entries(text.nav).map(([id, label]) => (
    <a href={`#${id}`} key={id}>
      {label}
    </a>
  ));

  return (
    <header className="nav" id="header">
      <div className="wrap nav-inner">
        <Brand label={text.brandLabel} />
        <nav className="nav-links" aria-label={text.navLabel}>
          {links}
        </nav>
        <div className="nav-actions">
          <details className="lang-picker" ref={language}>
            <summary aria-label={text.languageSummary}>
              <span className="lang-full">{languages[lang]}</span>
              <span className="lang-compact" aria-hidden="true">
                {lang.toUpperCase()}
              </span>
              <span className="lang-caret" aria-hidden="true" />
            </summary>
            <div
              className="lang-options"
              role="group"
              aria-label={text.languageLabel}
            >
              {(Object.keys(languages) as Locale[]).map((code) => (
                <a
                  key={code}
                  href={metadata[code].route}
                  hrefLang={code}
                  lang={code}
                  data-lang={code}
                  aria-current={code === lang ? 'page' : undefined}
                >
                  {languages[code]}
                </a>
              ))}
            </div>
          </details>
          <a className="nav-cta" href="#contact">
            {text.talk}
          </a>
          <details className="mobile-menu" ref={mobile}>
            <summary>{text.menu}</summary>
            <nav aria-label={text.navLabel}>
              {links}
              <a href="#contact">{text.talk}</a>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
