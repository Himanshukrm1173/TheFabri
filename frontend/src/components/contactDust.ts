import html2canvas from 'html2canvas';

interface Fragment {
  x: number;
  y: number;
  w: number;
  h: number;
  bright: boolean;
  ember: boolean;
  delay: number;
  dx: number;
  dy: number;
}

export async function captureContactPanel(panel: HTMLDivElement) {
  const dialog = panel.closest('dialog');
  return html2canvas(panel, {
    width: panel.offsetWidth,
    height: panel.offsetHeight,
    scale: .8,
    logging: false,
    ignoreElements: node => !node.closest('head') && !node.contains(dialog) && !panel.contains(node),
    onclone: (_document, clone) => {
      clone.style.opacity = '1';
      clone.classList.add('fc-snapshot');
    },
  });
}

export function createContactDust(canvas: HTMLCanvasElement, source: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  const image = source.getContext('2d', { willReadFrequently: true });
  if (!context || !image || !source.width || !source.height) throw new Error('Contact canvas is unavailable');

  const { width, height } = source;
  const pixels = image.getImageData(0, 0, width, height).data;
  const tile = Math.max(7, Math.round(Math.sqrt(width * height / 2250)));
  const fragments: Fragment[] = [];

  for (let y = 0; y < height; y += tile) {
    for (let x = 0; x < width; x += tile) {
      const w = Math.min(tile, width - x);
      const h = Math.min(tile, height - y);
      let bright = false;
      for (let cy = y + 1; cy < y + h && !bright; cy += 2) {
        for (let cx = x + 1; cx < x + w; cx += 2) {
          if (pixels[(cy * width + cx) * 4] > 146) {
            bright = true;
            break;
          }
        }
      }
      fragments.push({
        x, y, w, h, bright,
        ember: !bright && Math.random() < .095,
        delay: .22 * (1 - x / width) + .12 * y / height + Math.random() * .16,
        dx: width * (.08 + Math.random() * .43),
        dy: height * (.03 - Math.random() * .45),
      });
    }
  }

  let frame = 0;
  const draw = (progress: number) => {
    context.clearRect(0, 0, width, height);
    for (const fragment of fragments) {
      const { x, y, w, h, bright, ember, delay, dx, dy } = fragment;
      const part = Math.min(1, Math.max(0, (progress - delay) / (1 - delay)));
      if (part === 1) continue;
      const spread = part ** 1.4;
      const size = 1 - (bright ? .9 : .96) * part ** .65;
      const left = x + dx * spread + w * (1 - size) / 2;
      const top = y + dy * spread - Math.sin(part * Math.PI) * 14 + h * (1 - size) / 2;
      context.globalAlpha = 1 - Math.max(0, (part - .63) / .37);
      context.drawImage(source, x, y, w, h, left, top, w * size, h * size);
      if (ember && part > .06) {
        context.globalAlpha *= Math.min(1, (part - .06) * 4);
        context.fillStyle = '#d37792';
        context.fillRect(left, top, Math.max(1.2, w * size * .38), Math.max(1.2, h * size * .38));
      }
    }
    context.globalAlpha = 1;
  };

  return {
    play(onFinish: () => void) {
      canvas.width = width;
      canvas.height = height;
      context.drawImage(source, 0, 0);
      const duration = 980;
      const started = performance.now();
      const tick = (now: number) => {
        const elapsed = Math.min(1, (now - started) / duration);
        if (elapsed < 1) {
          draw(elapsed);
          frame = requestAnimationFrame(tick);
        } else onFinish();
      };
      frame = requestAnimationFrame(tick);
    },
    dispose() {
      cancelAnimationFrame(frame);
      context.clearRect(0, 0, width, height);
    },
  };
}
