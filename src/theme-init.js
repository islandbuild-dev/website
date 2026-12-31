/* Read the theme before first paint, without inline scripts or network calls. */
(() => {
  const root = document.documentElement;
  root.dataset.js = 'true';
  let choice = 'dark';
  try {
    const saved = localStorage.getItem('island-build-theme');
    if (['dark', 'light', 'system'].includes(saved)) choice = saved;
  } catch {}
  root.dataset.theme = choice === 'system'
    ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : choice;
})();
