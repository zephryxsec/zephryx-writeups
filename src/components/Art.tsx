import type { ReactNode } from 'react';
import { curve } from '@/lib/curve';

const Key = ({ x, found }: { x: number; found?: boolean }) => (
  <g transform={`translate(${x} 36)`} fill="none" stroke="currentColor" strokeWidth="1.8">
    <circle r="9" fill={found ? 'currentColor' : undefined} />
    <path d="M9 0H40M32 0v9M40 0v9" />
  </g>
);

/** One drawing for each writeup, by its `id`. Each shows a real finding, so keep the counts true. */
const ART: Record<string, { says: string; art: ReactNode }> = {
  sidecopy: {
    says: '149 dots, one for each DNS query',
    art: Array.from({ length: 149 }, (_, i) => (
      <circle key={i} cx={(4 + (i % 25) * 8.8).toFixed(1)} cy={(12 + Math.floor(i / 25) * 9.6).toFixed(1)} r="2.6" fill="currentColor" />
    )),
  },
  'ad-kill-chain': {
    says: 'Seven rules in a chain. Four, drawn empty, missed their own attack at first',
    art: (
      <g stroke="currentColor" strokeWidth="1.6">
        <path d="M12 36H208" />
        {Array.from({ length: 7 }, (_, i) => (
          <circle key={i} cx={(12 + i * 32.7).toFixed(1)} cy="36" r="10" fill={[0, 3, 5, 6].includes(i) ? 'var(--color-void)' : 'currentColor'} />
        ))}
      </g>
    ),
  },
  'mr-robot': {
    says: 'Three keys, one of them found',
    art: (
      <>
        <Key x={16} found />
        <Key x={92} />
        <Key x={168} />
      </>
    ),
  },
  fortigate: {
    says: 'Nineteen lines running into one page',
    art: (
      <>
        {Array.from({ length: 19 }, (_, i) => (
          <path key={i} d={curve(2, 3 + i * 3.7, 206, 23 + i * 1.45).d} fill="none" stroke="currentColor" />
        ))}
        <rect x="206" y="20" width="4" height="32" fill="currentColor" />
      </>
    ),
  },
  'otp-bypass': {
    says: 'Response code 3332 replaced by 0',
    art: (
      <g fontFamily="var(--font-mono)" fontSize="40">
        <text y="50" fill="currentColor">
          3332
        </text>
        <path d="M-2 37H100" stroke="var(--color-red-blood)" strokeWidth="2.5" />
        <path d="M120 37h30m-8-7 8 7-8 7" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <text x="172" y="50" fill="var(--color-ink)">
          0
        </text>
      </g>
    ),
  },
};

export default function Art({ id }: { id: string }) {
  const drawing = ART[id];
  if (!drawing) throw new Error(`Add a drawing for "${id}" to src/components/Art.tsx.`);
  return (
    <svg className="hm-art" viewBox="0 0 220 72" role="img" aria-label={drawing.says}>
      {drawing.art}
    </svg>
  );
}
