import { createFileRoute } from '@tanstack/react-router';
import { NotFoundPage } from '../ui/NotFoundPage';

export const Route = createFileRoute('/404')({
  head: () => ({
    meta: [
      { title: 'Island Build — Page not found / Página no encontrada' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: NotFoundPage,
});
