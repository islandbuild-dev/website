import { useEffect, useRef } from 'react';

type Widget = {
  render(container: HTMLElement, options: {
    sitekey: string;
    action: string;
    language: string;
    size: 'compact';
    callback: (token: string) => void;
    'error-callback': () => void;
    'expired-callback': () => void;
  }): string;
  remove(id: string): void;
};

let widgetPromise: Promise<Widget> | undefined;

function loadWidget() {
  widgetPromise ??= new Promise<Widget>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = () => {
      const widget = (window as Window & { turnstile?: Widget }).turnstile;
      if (widget) resolve(widget);
      else reject(new Error('Turnstile did not initialize'));
    };
    script.onerror = () => reject(new Error('Turnstile did not load'));
    document.head.append(script);
  }).catch((error) => {
    widgetPromise = undefined;
    throw error;
  });
  return widgetPromise;
}

export function Turnstile({ siteKey, lang, onToken, onError }: {
  siteKey: string;
  lang: string;
  onToken: (value: string) => void;
  onError: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const target = container.current;
    if (!target) return;
    let active = true;
    let dispose: (() => void) | undefined;
    loadWidget().then((widget) => {
      if (!active) return;
      const id = widget.render(target, {
        sitekey: siteKey,
        language: lang,
        size: 'compact',
        action: 'book_call',
        callback: onToken,
        'expired-callback': () => onToken(''),
        'error-callback': onError,
      });
      dispose = () => widget.remove(id);
    }).catch(() => {
      if (active) onError();
    });

    return () => {
      active = false;
      dispose?.();
    };
  }, [siteKey, lang, onToken, onError]);

  return <div ref={container} className="booking-verification" />;
}
