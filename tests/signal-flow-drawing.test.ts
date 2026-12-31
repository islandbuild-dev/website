import assert from 'node:assert/strict';
import { test } from 'bun:test';
import { createSignalFlowDrawing } from '../src/features/landing/signal-flow/drawing';
import { recordCanvas } from './helpers/canvas';

test('Signal Flow geometry is deterministic across mobile and desktop widths', () => {
  const canvas = recordCanvas();
  const drawing = createSignalFlowDrawing(canvas.context);
  const pointer = { x: 0, y: 0 };

  for (const width of [320, 390, 768, 1024, 1440]) {
    drawing.resize(width, 690, 1.5);
    drawing.paint('dark', 0, pointer);
    const firstFrame = canvas.frame();
    assert.ok(firstFrame.particles > 300, 'particles at ' + width);
    assert.equal(canvas.scale(), 1.5);
    assert.equal(firstFrame.background, '#080807');

    drawing.resize(width, 690, 1.5);
    drawing.paint('dark', 0, pointer);
    assert.deepEqual(canvas.frame(), firstFrame);
    drawing.paint('dark', 0.05, pointer);
    assert.notEqual(canvas.frame().fingerprint, firstFrame.fingerprint);
  }

  drawing.paint('light', 0, pointer);
  assert.equal(canvas.frame().background, '#faf7f2');
});
