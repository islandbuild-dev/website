export function bindMenuDismissal(
  document: Document,
  menus: readonly HTMLDetailsElement[],
) {
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const Element = document.defaultView?.Element;

  document.addEventListener(
    'click',
    (event) => {
      const target = event.target;
      for (const menu of menus) {
        if (!menu.open) continue;
        if (
          !Element ||
          !(target instanceof Element) ||
          !menu.contains(target) ||
          target.closest('a')
        ) {
          menu.open = false;
        }
      }
    },
    options,
  );

  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape') return;
      const menu = menus.find((item) => item.open);
      if (!menu) return;

      menu.open = false;
      menu.querySelector('summary')?.focus();
      event.preventDefault();
    },
    options,
  );

  return () => listeners.abort();
}
