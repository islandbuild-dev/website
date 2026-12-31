import { createFileRoute } from '@tanstack/react-router';
import { LandingPage } from '../features/landing/pages/LandingPage';
import { localeHead } from '../lib/content/locale-head';

export const Route = createFileRoute('/es')({
  head: () => localeHead('es'),
  component: SpanishPage,
});

function SpanishPage() {
  return <LandingPage lang="es" />;
}
