/**
 * Fixed, non-interactive atmosphere layer: grid, radial bloom, scanline sweep,
 * vignette and film grain. Pure CSS — no JS, no canvas, no paint cost per frame
 * beyond compositor transforms.
 */
export default function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* base wash */}
      <div className="absolute inset-0 bg-void" />

      {/* primary red grid */}
      <div
        className="grid-bg absolute inset-0"
        style={{ opacity: 'var(--backdrop-grid-opacity)' }}
      />

      {/* fine secondary grid, masked to the centre */}
      <div
        className="grid-bg-fine absolute inset-0 opacity-40"
        style={{
          maskImage: 'radial-gradient(ellipse 80% 60% at 50% 30%, black, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 60% at 50% 30%, black, transparent 75%)',
        }}
      />

      {/* drifting crimson blooms */}
      <div
        className="animate-drift absolute -top-1/4 left-1/2 h-[70vh] w-[70vw] -translate-x-1/2 rounded-full blur-[110px]"
        style={{
          opacity: 'var(--backdrop-bloom-opacity)',
          background:
            'radial-gradient(circle, rgba(255,45,75,0.30) 0%, rgba(143,13,36,0.12) 45%, transparent 70%)',
        }}
      />
      <div
        className="animate-drift absolute -bottom-1/3 -left-1/4 h-[60vh] w-[60vw] rounded-full blur-[130px]"
        style={{
          animationDelay: '-11s',
          opacity: 'var(--backdrop-bloom-2-opacity)',
          background:
            'radial-gradient(circle, rgba(143,13,36,0.28) 0%, transparent 68%)',
        }}
      />

      {/* CRT sweep */}
      <div className="animate-scan absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-transparent via-red-blood/[0.045] to-transparent" />

      {/* vignette — colors swap with the theme via CSS custom properties */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 100% 85% at 50% 45%, transparent 30%, var(--backdrop-vignette-mid) 72%, var(--backdrop-vignette-edge) 100%)',
        }}
      />

      {/* grain */}
      <div
        className="noise absolute inset-0"
        style={{
          opacity: 'var(--backdrop-grain-opacity)',
          mixBlendMode: 'var(--backdrop-grain-blend)' as React.CSSProperties['mixBlendMode'],
        }}
      />
    </div>
  );
}
