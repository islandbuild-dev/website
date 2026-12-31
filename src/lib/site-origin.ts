export function siteOrigin(value = 'https://islandbuild.dev') {
  const origin = new URL(value || 'https://islandbuild.dev');
  if (origin.protocol !== 'https:' || origin.pathname !== '/' || origin.search || origin.hash || origin.username || origin.password) {
    throw new Error('SITE_ORIGIN must be a bare HTTPS origin.');
  }
  return origin.origin;
}
