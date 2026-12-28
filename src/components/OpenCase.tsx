'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { curve } from '@/lib/curve';

/**
 * The open case at the top of the home page: the FortiGate password spray, drawn
 * from its real numbers. One line is one address, grouped by network block, and one
 * dot is one failed login. The table in the writeup's third screenshot has the same
 * counts, 23 attempts from 19 addresses. The 13 real logins are from its step 6.
 */
const BLOCKS = [[3, 1, 1, 1, 1, 1, 1, 1, 1, 1], [2, 1, 1, 1, 1], [2, 1, 1], [1]];
const BLOCK_NAMES = ['10 in one block', '5 in another', '3 more', '1 on its own'];
const TRIES = BLOCKS.flat().reduce((a, b) => a + b, 0);
const REAL_LOGINS = 13;

const INK = 'var(--color-ink)';
const DIM = 'var(--color-ink-dim)';
const HOT = 'var(--color-red-blood)';

/** When each dot leaves, so that they do not land all at once. */
const wait = (dot: number) => ((dot * 0.37) % 1) * 0.55;
const ease = (k: number) => 1 - (1 - k) ** 3;

type Dot = { x: number; y: number; c: string };
type Word = { x: number; y: number; end?: boolean; c: string; s: string };

/** `sent` is how far the attack has played and `shown` how far the answer has, both 0 to 1. */
function draw(w: number, h: number, sent: number, shown: number) {
  const t = ease(shown);
  const small = w < 620;
  const answered = shown > 0.5;
  const left = small ? 34 : 176;
  const right = w - 3;
  const top = small ? 30 : 64;
  const bottom = small ? h - 40 - t * 72 : h - 74 - t * h * 0.36;
  const step = (bottom - top) / 22.8;
  const tight = small ? 3.6 - t * 1.2 : Math.min(7.5, step * 0.55);
  const middle = (top + bottom) / 2;
  const size = 1.35 * (right - left);
  const lines: { d: string; o: number }[] = [];
  const dots: Dot[] = [];
  const words: Word[] = [];

  let y = top;
  let address = 0;
  BLOCKS.forEach((block, b) => {
    const from = y;
    for (const tries of block) {
      const line = curve(left, y, right, middle + (address - 9) * tight);
      lines.push({ d: line.d, o: 1 - t * 0.55 });
      for (let k = 0; k < tries; k++) {
        const gone = Math.max(0, Math.min(1, (sent - wait(dots.length)) / 0.45));
        dots.push({ ...line.at((1 - (10 / size) * (k + 0.9)) * ease(gone)), c: answered ? 'var(--color-edge)' : HOT });
      }
      y += step;
      address++;
    }
    if (!small || t < 0.02) words.push({ x: left - 14, y: (from + y - step) / 2 + 5, end: true, c: DIM, s: small ? String(block.length) : BLOCK_NAMES[b] });
    y += step * 1.6;
  });
  const landed = dots.filter((_, i) => sent >= wait(i) + 0.43).length;

  const tall = 19 * tight + 14;
  const gates = [{ y: middle - tall / 2, h: tall, c: answered ? 'var(--color-red-core)' : INK }];
  words.push({ x: right - 9, y: middle - tall / 2 - (small ? 8 : 14), end: true, c: answered ? HOT : INK, s: answered ? 'Open to everyone, used by nobody' : 'Firewall admin page' });
  const log = (id: string, status: string, n: number) => `${small ? '' : `logid=${id} action=login `}status=${status} count=${n}`;
  if (!small) words.push({ x: 0, y: 32, c: DIM, s: 'Attacking addresses' });
  if (!small || !answered) words.push({ x: 0, y: small ? h - 12 : bottom + 46, c: answered ? DIM : INK, s: log('0100032002', 'failed', landed) });

  if (t > 0.02) {
    const from = bottom + (small ? 28 : 84);
    const to = h - (small ? 26 : 52);
    const mid = (from + to) / 2;
    const gap = small ? 3 : 5;
    for (let k = 0; k < REAL_LOGINS; k++) {
      const line = curve(left, from + ((to - from) * k) / (REAL_LOGINS - 1), right, mid + (k - 6) * gap);
      lines.push({ d: line.d, o: t });
      dots.push({ ...line.at((1 - 9 / size) * t), c: INK });
    }
    gates.push({ y: mid - gap * 7.8, h: gap * 15.6, c: INK });
    if (answered) {
      words.push({ x: left - 14, y: mid + 5, end: true, c: INK, s: small ? String(REAL_LOGINS) : `${REAL_LOGINS} real logins` });
      words.push({ x: right - 9, y: mid - gap * 7.8 - (small ? 6 : 11), end: true, c: INK, s: 'Internal address' });
      words.push({ x: 0, y: h - (small ? 12 : 20), c: INK, s: log('0100032001', 'success', REAL_LOGINS) });
    }
  }
  return { lines, dots, gates, words, right, r: small ? 2.4 : 3.1 };
}

/** The size it has on a wide screen, until the browser has measured the real one. */
const START = { w: 896, h: 550 };

export default function OpenCase({ href, minutes }: { href: string; minutes: number }) {
  const box = useRef<HTMLDivElement>(null);
  const reply = useRef<HTMLHeadingElement>(null);
  const frame = useRef(0);
  const [size, setSize] = useState(START);
  const [on, setOn] = useState(false);
  const [sent, setSent] = useState(1);
  const [shown, setShown] = useState(0);
  const [call, setCall] = useState<'close' | 'dig' | null>(null);

  const play = useCallback((set: (k: number) => void, ms: number) => {
    cancelAnimationFrame(frame.current);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return set(1);
    const from = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - from) / ms));
      set(k);
      if (k < 1) frame.current = requestAnimationFrame(tick);
    };
    set(0);
    frame.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => el.clientWidth && setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    setOn(true);
    play(setSent, 3200);
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [play]);

  const answer = (to: 'close' | 'dig') => {
    setCall(to);
    setSent(1);
    play(setShown, 900);
  };
  const again = () => {
    setCall(null);
    setShown(0);
    play(setSent, 3200);
  };
  // The buttons that had the focus are gone, so the reply takes it.
  useEffect(() => {
    if (call) reply.current?.focus({ preventScroll: true });
  }, [call]);

  const { lines, dots, gates, words, right, r } = draw(size.w, size.h, sent, shown);

  return (
    <section className="hm-case" aria-label="An open case">
      <div className="hm-scene">
        <div ref={box}>
          <svg
            viewBox={`0 0 ${size.w} ${size.h}`}
            role="img"
            aria-label={
              call
                ? `The ${TRIES} failed logins stop at a firewall admin page that nobody uses. ${REAL_LOGINS} real logins go to an internal address.`
                : `${TRIES} failed logins from 19 addresses, in blocks of 10, 5, 3 and 1, all stopped at one firewall admin page.`
            }
          >
            <defs>
              <linearGradient id="hm-fade" gradientUnits="userSpaceOnUse" x1="0" x2={size.w}>
                <stop offset="0" stopColor="var(--color-edge)" stopOpacity="0.12" />
                <stop offset="1" stopColor="var(--color-edge)" stopOpacity="0.95" />
              </linearGradient>
            </defs>
            {lines.map(({ d, o }, i) => (
              <path key={i} d={d} fill="none" stroke="url(#hm-fade)" strokeWidth="1.2" opacity={o} />
            ))}
            <g className={on ? undefined : 'hm-late'}>
              {dots.map(({ x, y, c }, i) => (
                <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={r} fill={c} />
              ))}
            </g>
            {gates.map(({ y, h, c }, i) => (
              <rect key={i} x={right - 2} y={y} width="6" height={h} rx="1" fill={c} />
            ))}
            {words.map(({ x, y, end, c, s }, i) => (
              <text key={i} x={x} y={y} textAnchor={end ? 'end' : 'start'} fill={c}>
                {s}
              </text>
            ))}
          </svg>
        </div>
      </div>

      <div className="hm-ask">
        {call ? (
          <div className="hm-in">
            <h2 ref={reply} tabIndex={-1}>
              {call === 'close' ? 'Too early.' : 'Good call.'}
            </h2>
            <p>
              {call === 'close'
                ? 'You checked only the 19 addresses that were caught. Someone who guessed the password would log in from a clean one.'
                : 'Checking only those 19 proves nothing. Someone who guessed the password would log in from a clean address.'}
            </p>
            <p className="is-ink">
              The attack was noise. All {REAL_LOGINS} real logins that week went to an internal address. Nobody logged in on the page
              under attack, and it was open to the whole internet.
            </p>
            <div className="hm-buttons">
              <Link href={href} className="pg-btn">
                Read the case, {minutes} min
              </Link>
              <button type="button" className="pg-btn pg-btn--line" onClick={again}>
                Ask me again
              </button>
            </div>
          </div>
        ) : (
          <div>
            <h2>Would you close this ticket?</h2>
            <p className="hm-wide">
              A firewall admin page took {TRIES} failed logins from 19 addresses in one night. None of the 19 ever got in. Every red dot
              is one attempt.
            </p>
            <p className="hm-thin">{TRIES} failed logins, 19 addresses, none got in.</p>
            <div className="hm-buttons js-only">
              <button type="button" className="pg-btn pg-btn--line" onClick={() => answer('close')}>
                Close it
              </button>
              <button type="button" className="pg-btn pg-btn--line" onClick={() => answer('dig')}>
                Keep digging
              </button>
            </div>
            <div className="hm-buttons no-js">
              <Link href={href} className="pg-btn">
                Read the case, {minutes} min
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
