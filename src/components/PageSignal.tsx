'use client';

import { useEffect, useRef, useState } from 'react';
import { isLight, noiseMap, onThemeChange } from '@/lib/waterfall';

const W = 180;
const H = 180;
/** Where the signal sits: right of the middle, clear of the title. */
const AT = 0.62;
const MOVES_FOR = 4500;
const ROWS_PER_BIT = 5;

const bitsOf = (text: string) =>
  [...new TextEncoder().encode(text)].flatMap((b) => [...b.toString(2).padStart(8, '0')]).map(Number);

/**
 * The Writeups signal from the zephryx.in home page: text as bits, sent on two
 * tones, right for 1 and left for 0. Each page sends its own `text`. With no
 * text there is only noise. It scrolls for a few seconds, then holds still.
 */
export default function PageSignal({ text, caption }: { text?: string; caption?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const cx = canvas.current?.getContext('2d');
    if (!cx) return;
    const level = new Uint8Array(W * H);
    const pixels = new Uint32Array(W * H);
    const image = new ImageData(new Uint8ClampedArray(pixels.buffer), W, H);
    const bits = text ? bitsOf(text) : null;
    let map = noiseMap(isLight());
    let t = 0;
    const row = () => {
      t++;
      level.copyWithin(W, 0, W * (H - 1));
      const bit = bits?.[Math.floor(t / ROWS_PER_BIT) % bits.length];
      for (let x = 0; x < W; x++) {
        const noise = 0.1 + Math.random() ** 2 * 0.27;
        const d = x - AT * W - (bit ? 9 : -9);
        const a = bits ? 0.9 * Math.exp((-d * d) / 5.12) : 0;
        level[x] = 255 * Math.min(1, a > 0.02 ? Math.max(noise, a * (0.82 + Math.random() * 0.2) + noise * 0.12) : noise);
      }
    };
    const paint = () => {
      for (let i = 0; i < level.length; i++) pixels[i] = map[level[i]];
      cx.putImageData(image, 0, 0);
    };
    for (let i = 0; i < H; i++) row();
    paint();
    setReady(true);
    const offTheme = onThemeChange((light) => {
      map = noiseMap(light);
      paint();
    });

    let timer = 0;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const from = performance.now();
      timer = window.setInterval(() => {
        row();
        paint();
        if (performance.now() - from > MOVES_FOR) clearInterval(timer);
      }, 60);
    }
    return () => {
      clearInterval(timer);
      offTheme();
    };
  }, [text]);

  return (
    <div className="pg-sig">
      <canvas ref={canvas} width={W} height={H} aria-hidden="true" />
      {ready && caption ? <p>{caption}</p> : null}
    </div>
  );
}
