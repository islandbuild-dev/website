import { useEffect, type RefObject } from 'react';
import { clamp, createSignalFlowDrawing } from './drawing';

function getCanvasContext(canvas: HTMLCanvasElement) {
  try {
    return canvas.getContext('2d', { alpha: false });
  } catch {
    return null;
  }
}

export function mountSignalFlow(
  section: HTMLElement,
  canvas: HTMLCanvasElement,
  browser: Window & typeof globalThis,
) {
  const ctx = getCanvasContext(canvas);
  if (!ctx) return;

  const document = browser.document;
  const reducedMotion = browser.matchMedia('(prefers-reduced-motion: reduce)');
  const systemTheme = browser.matchMedia('(prefers-color-scheme: dark)');
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const drawing = createSignalFlowDrawing(ctx);
  const pointer = { x: 0, y: 0 };
  const pointerTarget = { x: 0, y: 0 };
  let frame: number | undefined;
  let previousFrame: number | undefined;
  let time = 0;
  let visible = true;
  let pageActive = true;

  function paint() {
    drawing.paint(systemTheme.matches ? 'dark' : 'light', time, pointer);
  }

  function resize() {
    const rect = section.getBoundingClientRect();
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    const pixelRatio = Math.min(browser.devicePixelRatio || 1, 1.6);
    canvas.width = Math.max(1, Math.round(width * pixelRatio));
    canvas.height = Math.max(1, Math.round(height * pixelRatio));
    drawing.resize(width, height, pixelRatio);
    paint();
    section.classList.add('has-canvas');
  }

  function canAnimate() {
    return pageActive && visible && !document.hidden && !reducedMotion.matches;
  }

  function stop() {
    if (frame !== undefined) browser.cancelAnimationFrame(frame);
    frame = undefined;
    previousFrame = undefined;
  }

  function tick(now: number) {
    frame = undefined;
    if (!canAnimate()) return;

    const elapsed = Math.min((now - (previousFrame ?? now)) / 1000, 0.05);
    previousFrame = now;
    time += elapsed * 1.61;
    pointer.x += (pointerTarget.x - pointer.x) * 0.035;
    pointer.y += (pointerTarget.y - pointer.y) * 0.035;
    paint();
    frame = browser.requestAnimationFrame(tick);
  }

  function updateMotion() {
    if (!canAnimate()) {
      stop();
    } else if (frame === undefined) {
      frame = browser.requestAnimationFrame(tick);
    }
  }

  section.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
      const rect = section.getBoundingClientRect();
      pointerTarget.x = clamp(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -1,
        1,
      );
      pointerTarget.y = clamp(
        ((event.clientY - rect.top) / rect.height) * 2 - 1,
        -1,
        1,
      );
    },
    { ...options, passive: true },
  );
  section.addEventListener(
    'pointerleave',
    () => {
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    },
    options,
  );
  document.addEventListener('visibilitychange', updateMotion, options);
  reducedMotion.addEventListener('change', updateMotion, options);
  systemTheme.addEventListener('change', paint, options);

  const intersectionObserver =
    typeof browser.IntersectionObserver === 'function'
      ? new browser.IntersectionObserver(
          ([entry]) => {
            visible = entry.isIntersecting;
            updateMotion();
          },
          { threshold: 0.03 },
        )
      : undefined;
  intersectionObserver?.observe(section);

  const resizeObserver =
    typeof browser.ResizeObserver === 'function'
      ? new browser.ResizeObserver(resize)
      : undefined;
  resizeObserver?.observe(section);
  if (!resizeObserver) browser.addEventListener('resize', resize, options);

  browser.addEventListener(
    'pagehide',
    () => {
      pageActive = false;
      stop();
    },
    options,
  );
  browser.addEventListener(
    'pageshow',
    () => {
      pageActive = true;
      resize();
      updateMotion();
    },
    options,
  );

  resize();
  updateMotion();

  return () => {
    pageActive = false;
    listeners.abort();
    intersectionObserver?.disconnect();
    resizeObserver?.disconnect();
    stop();
    section.classList.remove('has-canvas');
  };
}

export function useSignalFlow(
  section: RefObject<HTMLElement | null>,
  canvas: RefObject<HTMLCanvasElement | null>,
) {
  useEffect(() => {
    const hero = section.current;
    const scene = canvas.current;
    const browser = hero?.ownerDocument.defaultView;
    if (hero && scene && browser) return mountSignalFlow(hero, scene, browser);
  }, [section, canvas]);
}
