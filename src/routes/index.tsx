import { createFileRoute } from '@tanstack/react-router';
import { LandingPage } from '../features/landing/pages/LandingPage';
import { localeHead } from '../lib/content/locale-head';

export const Route = createFileRoute('/')({
  head: () => localeHead('en'),
  component: EnglishPage,
});

function EnglishPage() {
  return <LandingPage lang="en" />;
}
