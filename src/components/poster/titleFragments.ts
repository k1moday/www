import type { DissolvePattern } from '../../types/zine';

type Region = [x: number, y: number, radiusX: number, radiusY: number, count: number];
type Field = {
  x0: number; y0: number; width: number; height: number; em: number; overlay: boolean;
  pattern: DissolvePattern; strength: number; seed: number;
};

const glass = ['#9c9ce6', '#b4c5ff', '#7777c6', '#aaaaff', '#cdd9ff', '#665fcc'];
const light = ['#ff6699', '#4bd5ef', '#ffda29', '#8275ff'];

// Art-directed areas on the complete ink bounds. Entries are independent of
// character boundaries, reading order, number of letters and export scale.
const regions: Record<DissolvePattern, Region[]> = {
  notch: [[.055,.35,.068,.17,6], [.359,.81,.14,.22,22], [.564,.14,.095,.16,9],
    [.79,.55,.11,.29,32], [.994,.26,.05,.14,5]],
  dust: [[.06,.85,.13,.22,175], [.31,.35,.17,.4,540], [.536,.7,.115,.2,80],
    [.805,.87,.22,.26,420], [.89,.08,.1,.18,105]],
  offset: [[.04,.29,.045,.15,1], [.405,.71,.152,.2,5], [.828,.245,.16,.21,3]],
  space: [[.17,.78,.11,.115,1], [.565,.32,.142,.23,3], [.84,.65,.1,.15,1]],
};

function generator(seed: number) {
  let state = (seed + 1) * 37273;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function paintFragments(ctx: CanvasRenderingContext2D, field: Field) {
  const { x0, y0, width, height, em, overlay, pattern, strength, seed } = field;
  const source = document.createElement('canvas');
  source.width = width;
  source.height = height;
  const ink = source.getContext('2d', { willReadFrequently: true });
  if (!ink) return;
  ink.drawImage(ctx.canvas, x0, y0, width, height, 0, 0, width, height);
  const pixels = ink.getImageData(0, 0, width, height).data;
  if (overlay) ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  const rand = generator(seed);
  const pick = (colors: string[]) => colors[Math.floor(rand() * colors.length)];
  const a = strength / 100;
  const size = Math.min(height, em);
  const areas = regions[pattern] ?? regions.notch;
  ctx.save();
  ctx.translate(x0, y0);
  const block = (x: number, y: number, w: number, h: number, fill: string, alpha: number) => {
    ctx.globalAlpha = Math.min(1, a * alpha);
    ctx.fillStyle = fill;
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  };
  const erase = (x: number, y: number, w: number, h: number, alpha: number) => {
    ctx.globalCompositeOperation = 'destination-out';
    block(x, y, w, h, '#000', alpha);
    ctx.globalCompositeOperation = 'source-over';
  };

  // Always sample the original strokes, never pixels from a previous pass.
  function sample(cx: number, cy: number, rx: number, ry: number) {
    for (let i = 0; i < 60; i++) {
      const x = Math.floor(width * (cx + (rand() + rand() - 1) * rx));
      const y = Math.floor(height * (cy + (rand() + rand() - 1) * ry));
      if (x >= 0 && y >= 0 && x < width && y < height && pixels[4 * (y * width + x) + 3] > 70) return { x, y };
    }
  }

  // Offset printing uses two separately coloured copies of the same word.
  function plate(color: string) {
    const layer = document.createElement('canvas');
    layer.width = width;
    layer.height = height;
    const brush = layer.getContext('2d')!;
    brush.drawImage(source, 0, 0);
    brush.globalCompositeOperation = 'source-in';
    brush.fillStyle = color;
    brush.fillRect(0, 0, width, height);
    return layer;
  }
  const plates = pattern === 'offset' ? [plate('#4ad4f2'), plate('#ff7395'), plate('#615ce1')] : [];

  for (const [index, area] of areas.entries()) {
    const [u, v, rx, ry, count] = area;
    const cx = seed ? Math.max(.02, Math.min(.98, u + (rand() - .5) * .24)) : u;
    const cy = seed ? .05 + rand() * .9 : v;
    const side = index === 0 || index === 2 ? -1 : 1;
    for (let j = 0; j < count; j++) {
      const hit = sample(cx, cy, rx, ry);
      if (!hit) continue;
      const { x, y } = hit;

      if (pattern === 'dust') {
        // A few dense clumps, individual grains and far-flung outliers.
        const grain = size * (.005 + .045 * rand() ** 4);
        const radius = a * size * (.018 + .39 * rand() ** 2);
        const dx = radius * (rand() * 1.8 - .9 + side * .56);
        const dy = radius * (rand() - .48);
        erase(x - grain / 2, y - grain / 2, grain, grain, .86);
        const color = rand() < .065 ? pick(light) : rand() < .25 ? '#282755' : pick(glass);
        block(x + dx, y + dy, grain * (rand() < .08 ? 3.6 : 1), grain, color, .35 + .7 * rand());
      } else if (pattern === 'offset') {
        const main = j === 0 && index > 0;
        const w = Math.round(size * (main ? 1.62 + rand() * .6 : .15 + rand() * .77));
        const h = Math.round(size * (main ? .28 + rand() * .19 : .04 + rand() * .09));
        const sx = x - Math.round(w * .54), sy = y - Math.round(h * .45);
        const dx = side * a * size * (.034 + rand() * .084);
        const dy = a * size * (rand() - .55) * .11;
        // Trim the plate to a broken silhouette across multiple strokes.
        ctx.save();
        ctx.beginPath();
        ctx.rect(sx, sy, w, h * .35);
        ctx.rect(sx + w * .13, sy + h * .31, w * .58, h * .69);
        ctx.rect(sx + w * .63, sy + h * .17, w * .22, h * .44);
        ctx.clip();
        erase(sx, sy, w, h, .72);
        ctx.globalAlpha = .77 * a;
        ctx.drawImage(plates[index % 2], sx, sy, w, h, sx - dx * .55, sy - dy, w, h);
        ctx.drawImage(plates[2], sx, sy, w, h, sx + dx, sy + dy, w, h);
        ctx.globalAlpha = .75 * a;
        ctx.drawImage(source, sx, sy, w, h, sx + dx * .32, sy, w, h);
        ctx.restore();
      } else if (pattern === 'space') {
        const w = size * (.12 + rand() * .205), h = size * (.08 + rand() * .135);
        erase(x - .5 * w, y - .5 * h, w, h, 1.18);
        const dx = a * size * side * (.09 + rand() * .13);
        const dy = a * size * (rand() - .55) * .29;
        ctx.globalAlpha = .87 * a;
        ctx.drawImage(source, x - w / 2, y - h / 2, w, h, x - w / 2 + dx, y - h / 2 + dy, w, h);
        if (j === 0) {
          block(x - .3 * w, y, w * .9, size * .03, pick(light), 1.12);
          block(x + dx, y + dy, size * .044, size * .044, pick(glass), .96);
        }
      } else {
        const w = size * (.022 + rand() ** 2 * .31);
        const h = size * (.018 + rand() ** 2 * .117);
        const dx = side * size * a * (.016 + rand() ** 2 * .26);
        const dy = size * a * (rand() - .5) * .15;
        erase(x - w / 2, y - h / 2, w, h, .76);
        const tx = x - w / 2 + dx, ty = y - h / 2 + dy;
        block(tx, ty, w, h, pick(glass), .49 + rand() * .48);
        ctx.globalAlpha = .36 * a;
        ctx.drawImage(source, x - w / 2, y - h / 2, w, h, tx, ty, w, h);
        if (w > size * .14) {
          for (let k = 0; k < w; k += 3) block(tx + k, ty, 1, h, '#fff', .52);
        }
        if (rand() < .26) {
          const length = size * a * (.08 + rand() * .52);
          const start = side < 0 ? tx - length : tx + w;
          block(start, ty, length, size * .008, pick(glass), .9);
          block(start + length * rand(), ty, size * .044, size * .012, pick(light), 1.06);
        }
      }
    }
  }
  ctx.restore();
}
