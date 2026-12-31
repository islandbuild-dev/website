import assert from 'node:assert/strict';
import { test } from 'bun:test';
import { mountSignalFlow } from '../src/features/landing/signal-flow/useSignalFlow';
import { recordCanvas } from './helpers/canvas';
import { emit } from './helpers/events';

function mount({
  reduced = false,
  canvas = true,
  contextThrows = false,
  resizeObserver = true,
} = {}) {
  const drawing = recordCanvas();
  const document = Object.assign(new EventTarget(), { hidden: false });
  const classes = new Set<string>();
  let width = 1280;
  const section = Object.assign(new EventTarget(), {
    getBoundingClientRect: () => ({ width, height: 675, left: 0, top: 0 }),
    classList: {
      add: (name: string) => classes.add(name),
      remove: (name: string) => classes.delete(name),
    },
  });
  const scene = {
    width: 0,
    height: 0,
    getContext() {
      if (contextThrows) throw Error('Canvas context unavailable');
      return canvas ? drawing.context : null;
    },
  };
  const motion = Object.assign(new EventTarget(), { matches: reduced });
  const theme = Object.assign(new EventTarget(), { matches: true });
  const frames = new Map<number, FrameRequestCallback>();
  let nextFrame = 0;
  let intersect: ((entries: { isIntersecting: boolean }[]) => void) | undefined;
  let resized: (() => void) | undefined;
  const browser = Object.assign(new EventTarget(), {
    document,
    devicePixelRatio: 2,
    matchMedia(query: string) {
      if (query === '(prefers-reduced-motion: reduce)') return motion;
      assert.equal(query, '(prefers-color-scheme: dark)');
      return theme;
    },
    requestAnimationFrame(callback: FrameRequestCallback) {
      const id = nextFrame++;
      frames.set(id, callback);
      return id;
    },
    cancelAnimationFrame: (id: number) => frames.delete(id),
    IntersectionObserver: class {
      constructor(callback: typeof intersect) {
        intersect = callback;
      }
      observe() {}
      disconnect() {
        intersect = undefined;
      }
    },
    ResizeObserver: resizeObserver
      ? class {
          constructor(callback: typeof resized) {
            resized = callback;
          }
          observe() {}
          disconnect() {
            resized = undefined;
          }
        }
      : undefined,
  });

  const cleanup = mountSignalFlow(
    section as unknown as HTMLElement,
    scene as unknown as HTMLCanvasElement,
    browser as unknown as Window & typeof globalThis,
  );
  return {
    browser,
    document,
    frames,
    motion,
    theme,
    classes,
    scene,
    drawing,
    cleanup,
    setVisible(visible: boolean) {
      assert.ok(intersect);
      intersect([{ isIntersecting: visible }]);
    },
    resize(nextWidth: number) {
      width = nextWidth;
      if (resizeObserver) {
        assert.ok(resized);
        resized();
      } else {
        emit(browser, 'resize');
      }
    },
    observersConnected: () => Boolean(intersect || resized),
    step(now: number) {
      const frame = frames.entries().next().value;
      assert.ok(frame);
      frames.delete(frame[0]);
      frame[1](now);
    },
  };
}

test('Signal Flow advances while visible and pauses for motion, viewport, and page lifecycle', () => {
  const hero = mount();
  const first = hero.drawing.frame().fingerprint;
  hero.step(0);
  hero.step(16);
  assert.notEqual(hero.drawing.frame().fingerprint, first);

  hero.setVisible(false);
  assert.equal(hero.frames.size, 0);
  hero.setVisible(true);
  assert.equal(hero.frames.size, 1);

  hero.document.hidden = true;
  emit(hero.document, 'visibilitychange');
  assert.equal(hero.frames.size, 0);
  hero.document.hidden = false;
  emit(hero.document, 'visibilitychange');
  assert.equal(hero.frames.size, 1);

  hero.motion.matches = true;
  emit(hero.motion, 'change');
  assert.equal(hero.frames.size, 0);
  hero.motion.matches = false;
  emit(hero.motion, 'change');
  assert.equal(hero.frames.size, 1);

  emit(hero.browser, 'pagehide');
  hero.setVisible(true);
  assert.equal(hero.frames.size, 0);
  emit(hero.browser, 'pageshow');
  assert.equal(hero.frames.size, 1);
  hero.cleanup?.();
});

test('Signal Flow repaints a still frame on theme and size changes with reduced motion', () => {
  const hero = mount({ reduced: true, resizeObserver: false });
  assert.equal(hero.frames.size, 0);
  assert.ok(hero.drawing.frame().particles > 0);
  assert.equal(hero.drawing.frame().background, '#080807');
  hero.theme.matches = false;
  emit(hero.theme, 'change');
  assert.equal(hero.drawing.frame().background, '#faf7f2');

  hero.resize(390);
  assert.equal(hero.scene.width, 624);
  assert.ok(hero.drawing.frame().particles > 0);
  assert.equal(hero.frames.size, 0);
  hero.cleanup?.();
  hero.resize(500);
  assert.equal(
    hero.scene.width,
    624,
    'removes the window resize fallback listener',
  );
});

test('Signal Flow preserves the CSS fallback if the canvas is unavailable', () => {
  for (const options of [{ canvas: false }, { contextThrows: true }]) {
    const hero = mount(options);
    assert.equal(hero.frames.size, 0);
    assert.equal(hero.classes.has('has-canvas'), false);
  }
});

test('Signal Flow cleanup removes subscriptions and stops animation', () => {
  const hero = mount();
  assert.equal(hero.frames.size, 1);
  assert.ok(hero.observersConnected());
  assert.ok(hero.cleanup);
  hero.cleanup();

  assert.equal(hero.frames.size, 0);
  assert.equal(hero.classes.has('has-canvas'), false);
  assert.equal(hero.observersConnected(), false);

  emit(hero.browser, 'pageshow');
  emit(hero.document, 'visibilitychange');
  hero.theme.matches = false;
  emit(hero.theme, 'change');
  assert.equal(hero.frames.size, 0);
  assert.equal(hero.classes.has('has-canvas'), false);
  assert.equal(hero.drawing.frame().background, '#080807');
});
