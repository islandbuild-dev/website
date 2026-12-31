type SignalPoint = { u: number; v: number; r: number; q: number };
type PointerOffset = { x: number; y: number };
export type Theme = 'light' | 'dark';

const TAU = Math.PI * 2;
export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

function smooth(start: number, end: number, value: number) {
  const progress = clamp((value - start) / (end - start), 0, 1);
  return progress * progress * (3 - 2 * progress);
}

const palettes = {
  dark: {
    background: '#080807',
    colors: [
      '#262421',
      '#3b3530',
      '#544b43',
      '#777069',
      '#a19a91',
      '#c7beb0',
      '#512511',
      '#88401c',
      '#b85523',
      '#db692c',
      '#ff8a43',
      '#ffc18b',
    ],
  },
  light: {
    background: '#faf7f2',
    colors: [
      '#d8d0c6',
      '#bfb4a7',
      '#a09588',
      '#80766b',
      '#625950',
      '#413a34',
      '#dcc0a9',
      '#c58c6a',
      '#c16a3b',
      '#b44b1d',
      '#d95219',
      '#ae350d',
    ],
  },
};

function rng(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}
function makePoints(width: number) {
  const rand = rng(137 + 6 * 89),
    mobile = width < 700;
  const points: SignalPoint[] = [];
  const lanes = mobile ? 37 : 62,
    n = mobile ? 105 : 160;
  for (let l = 0; l < lanes; l++)
    for (let i = 0; i < n; i++)
      points.push({
        u: i / (n - 1) + (rand() - 0.5) * 0.004,
        v: l / (lanes - 1),
        r: rand(),
        q: rand(),
      });
  return points;
}

export function createSignalFlowDrawing(ctx: CanvasRenderingContext2D) {
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let points: SignalPoint[] = [];

  function resize(
    nextWidth: number,
    nextHeight: number,
    nextPixelRatio: number,
  ) {
    width = nextWidth;
    height = nextHeight;
    pixelRatio = nextPixelRatio;
    points = makePoints(width);
  }

  const bins = Array.from(
    { length: palettes.dark.colors.length * 5 },
    (): number[] => [],
  );
  function dot(x: number, y: number, size: number, col: number, alpha: number) {
    if (
      x < -5 ||
      x > width + 5 ||
      y < -5 ||
      y > height + 5 ||
      !Number.isFinite(x + y + size)
    )
      return;
    const a = clamp(alpha, 0, 1);
    if (a < 0.09) return;
    const band = clamp(Math.round(a * 5), 1, 5) - 1;
    bins[col * 5 + band].push(x, y, Math.max(0.45, size));
  }
  function signal(time: number, pointer: PointerOffset) {
    const mobile = width < 700,
      cx = mobile ? width * 0.49 : width * 0.68,
      cy = mobile ? height * 0.75 : height * 0.58;
    const sx = mobile ? width * 0.72 : width * 0.53,
      sy = mobile ? height * 0.2 : height * 0.4;
    for (const p of points) {
      const u = p.u,
        v = p.v,
        b = (v - 0.5) * 2,
        flow = u * TAU * 1.1 - time * 0.35;
      const curve =
        Math.sin(u * 3.8 - 1.5) * 0.63 + Math.sin(u * 7.3 + 1) * 0.16;
      const squeeze =
        0.2 + 0.63 * (1 - Math.exp(-Math.pow((u - 0.56) * 3.8, 2)));
      const x =
        cx +
        (u - 0.52) * sx * 1.85 +
        b * squeeze * sx * 0.14 +
        Math.sin(flow + b * 4) * sx * 0.028 +
        pointer.x * 7;
      const y =
        cy -
        (u - 0.5) * sy * 0.75 +
        curve * sy +
        b * squeeze * sy * 0.7 +
        Math.sin(flow + b * 6) * sy * 0.065 +
        pointer.y * 8;
      const core = Math.exp(-Math.pow((v - 0.56) * 8, 2)),
        pulse = Math.pow(
          Math.max(0, Math.sin(u * 18 - time * 1.35 + v * 3)),
          4,
        );
      const col =
        core > 0.54 || (core > 0.2 && pulse > 0.7)
          ? clamp(7 + Math.floor(core * 2.5 + pulse * 2), 7, 11)
          : clamp(Math.floor(1.4 + core * 2 + p.r * 2 + Math.abs(b)), 0, 5);
      const fade = smooth(0, 0.14, u) * smooth(1, 0.87, u);
      dot(
        x,
        y,
        (mobile ? 0.8 : 1.05) + p.r * 0.95 + core * 0.45,
        col,
        fade * (0.35 + p.q * 0.58),
      );
    }
  }
  function paint(theme: Theme, time: number, pointer: PointerOffset) {
    if (!width || !height) return;
    const palette = palettes[theme];
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, width, height);
    for (const bin of bins) bin.length = 0;
    // Selected original Signal Flow geometry.
    signal(time, pointer);
    for (let j = 0; j < bins.length; j++) {
      const arr = bins[j];
      if (!arr.length) continue;
      // Bucket by hue and opacity in one pass. CPU cost stays bounded at high density.
      ctx.fillStyle = palette.colors[Math.floor(j / 5)];
      ctx.globalAlpha = ((j % 5) + 1) / 5;
      ctx.beginPath();
      for (let i = 0; i < arr.length; i += 3) {
        const x = arr[i],
          y = arr[i + 1],
          s = arr[i + 2];
        ctx.moveTo(x + s * 0.5, y);
        ctx.arc(x, y, s * 0.5, 0, TAU);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  return { resize, paint };
}
