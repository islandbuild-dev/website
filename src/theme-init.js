/* Apply the system color scheme before first paint, including on the 404 page. */
(() => {
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const apply = () => {
    document.documentElement.dataset.theme = systemTheme.matches ? 'dark' : 'light';
  };
  apply();
  systemTheme.addEventListener('change', apply);
  window.addEventListener('pageshow', apply);
})();
