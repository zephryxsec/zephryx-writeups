'use client';

import { memo, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { copyText, downloadText } from '@/lib/browser';
import type { BodyPart } from '@/lib/toc';
import ImageViewer, { type ViewerImage } from './ImageViewer';

/**
 * One part of the text. The markup object stays the same between renders: React
 * parses the whole part again when it changes, which would drop focus and reload
 * every picture.
 */
const Part = memo(function Part({ html }: { html: string }) {
  const markup = useMemo(() => ({ __html: html }), [html]);
  return <div className="prose" dangerouslySetInnerHTML={markup} />;
});

/** How long a button holds its "copied" / "saved" state before reverting. */
const RESET_MS = 2200;

/**
 * Renders a long-form body, writeup or rule, cut into parts by lib/toc.ts, and
 * wires the copy and download controls that lib/codeblock.ts bakes into every
 * fenced block. `beside` is what stands next to a part, by heading id.
 *
 * One delegated listener covers every block on the page. The controls carry
 * `js-only`, so a reader without JavaScript sees the plain text instead of dead
 * buttons.
 */
export default function ProseBody({ parts, beside = {} }: { parts: BodyPart[]; beside?: Record<string, ReactNode> }) {
  const ref = useRef<HTMLDivElement>(null);
  const [image, setImage] = useState<ViewerImage | null>(null);
  const closeImage = useCallback(() => setImage(null), []);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    // Button → pending revert. Keyed by element so a second click on the same
    // button restarts its timer instead of leaving a stale one to fire early.
    const timers = new Map<HTMLElement, number>();

    const flash = (button: HTMLElement, label: string, state: 'done' | 'error', spoken: string) => {
      const text = button.querySelector<HTMLElement>('[data-code-label]') ?? button;
      const status = button
        .closest('.code-block')
        ?.querySelector<HTMLElement>('[data-code-status]');

      const pending = timers.get(button);
      if (pending) window.clearTimeout(pending);

      // Captured on first use — the idle wording lives in the server-rendered
      // markup, not here.
      const idle = (button.dataset.codeIdle ??= text.textContent ?? '');

      text.textContent = label;
      button.dataset.state = state;
      if (status) status.textContent = spoken;

      timers.set(
        button,
        window.setTimeout(() => {
          text.textContent = idle;
          delete button.dataset.state;
          if (status) status.textContent = '';
          timers.delete(button);
        }, RESET_MS),
      );
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;

      // Ctrl/⌘/Shift-click keeps its normal "open the file" meaning.
      const zoom = target?.closest<HTMLAnchorElement>('a[data-zoom]');
      const img = zoom?.querySelector('img');
      if (zoom && img && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        // A tap doesn't focus a link everywhere; the dialog hands focus back here.
        zoom.focus({ preventScroll: true });
        setImage({
          src: zoom.href,
          alt: img.alt,
          width: Number(img.getAttribute('width')) || img.naturalWidth,
          height: Number(img.getAttribute('height')) || img.naturalHeight,
        });
        return;
      }

      const button = target?.closest<HTMLButtonElement>('[data-code-action]');
      if (!button) return;

      const block = button.closest<HTMLElement>('.code-block');
      const code = block?.querySelector('pre code')?.textContent;
      if (!block || code == null) return;

      // Only blocks offered as a file carry a name; the rest are copy-only.
      const filename = block.dataset.filename;

      if (button.dataset.codeAction === 'download') {
        if (!filename) return;
        downloadText(filename, code);
        flash(button, 'Saved', 'done', `Downloaded ${filename}`);
        return;
      }

      void copyText(code).then((ok) =>
        flash(
          button,
          ok ? 'Copied' : 'Failed',
          ok ? 'done' : 'error',
          ok
            ? `Copied ${filename ?? 'the code block'} to the clipboard`
            : 'Copy failed — select the text manually',
        ),
      );
    };

    root.addEventListener('click', onClick);
    return () => {
      root.removeEventListener('click', onClick);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  return (
    /*
      Body HTML is produced by the markdown pipelines in lib/writeups.ts and
      lib/detections.ts, both of which disable raw-HTML passthrough
      (html: () => ''). The content is first-party and cannot emit
      author-controlled markup, so injecting it here carries no stored-XSS
      surface.
    */
    <>
      <div ref={ref} data-body>
        {parts.map(({ id, html }) => (
          <section key={id ?? 'start'} className={html.startsWith('<h3') ? 'rd-part is-sub' : 'rd-part'}>
            <Part html={html} />
            {id ? beside[id] : null}
          </section>
        ))}
      </div>
      {image ? <ImageViewer image={image} onClose={closeImage} /> : null}
    </>
  );
}
