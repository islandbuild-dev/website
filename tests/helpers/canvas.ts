import assert from 'node:assert/strict';

export function recordCanvas() {
  let frame = { particles: 0, background: '', fingerprint: 0 };
  let scale = 1;
  const context = {
    fillStyle: '',
    globalAlpha: 1,
    setTransform(x: number) {
      scale = x;
    },
    fillRect() {
      frame = { particles: 0, background: this.fillStyle, fingerprint: 0 };
    },
    beginPath() {},
    moveTo() {},
    arc(x: number, y: number, radius: number) {
      assert.ok(
        Number.isFinite(x) &&
          Number.isFinite(y) &&
          Number.isFinite(radius) &&
          radius > 0,
      );
      frame.particles++;
      frame.fingerprint += x * 0.713 + y * 0.219 + radius * 0.031;
    },
    fill() {},
  };

  return {
    context: context as unknown as CanvasRenderingContext2D,
    frame: () => frame,
    scale: () => scale,
  };
}
