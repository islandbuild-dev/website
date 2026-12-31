import type { ReactNode } from 'react';
import { createRootRoute, HeadContent, Scripts, useRouterState } from '@tanstack/react-router';
import { NotFoundPage } from '../ui/NotFoundPage';
import favicon from '../favicon.svg?url&no-inline';
import stylesheet from '../features/landing/pages/landing.css?url';

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width,initial-scale=1' },
      { name: 'color-scheme', content: 'dark light' },
    ],
    links: [
      { rel: 'icon', type: 'image/svg+xml', href: favicon },
      { rel: 'stylesheet', href: stylesheet },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFoundPage,
});

function RootDocument({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: ({ location }) => location.pathname });
  const lang = /^\/es\/?$/.test(pathname) ? 'es' : 'en';

  return (
    <html lang={lang}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
