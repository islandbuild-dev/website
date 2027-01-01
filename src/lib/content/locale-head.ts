import metadata from './metadata.json';

export function localeHead(lang: keyof typeof metadata) {
  const { title, description, route, imageAlt } = metadata[lang];
  const url = (path: string) => new URL(path, import.meta.env.SITE_ORIGIN).href;
  const image = url(`/share-${lang}.png`);

  return {
    meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:type', content: 'website' },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: url(route) },
      { property: 'og:image', content: image },
      { property: 'og:image:type', content: 'image/png' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: imageAlt },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:image', content: image },
      { name: 'twitter:image:alt', content: imageAlt },
      { property: 'og:site_name', content: 'Island Build' },
      { property: 'og:locale', content: lang === 'es' ? 'es_DO' : 'en_US' },
    ],
    links: [
      { rel: 'canonical', href: url(route) },
      ...Object.entries(metadata).map(([code, page]) => ({
        rel: 'alternate', hrefLang: code, href: url(page.route),
      })),
      { rel: 'alternate', hrefLang: 'x-default', href: url('/') },
    ],
  };
}
