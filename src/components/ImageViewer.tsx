'use client';

import { useEffect, useRef, useState } from 'react';

export type ViewerImage = { src: string; alt: string; width: number; height: number };

/** Below this scale, terminal text in a fitted screenshot is too small to read. */
const READABLE_SCALE = 0.5;

/** Enough to read terminal text on a phone while keeping most of a line in view. */
const PHONE_ZOOM = 0.55;

/**
 * Full-screen screenshot viewer. A native <dialog>, so Escape, focus trapping
 * and returning focus to the screenshot all come from the browser.
 *
 * Fitting a 1920px screenshot to a phone makes it no bigger than it was in the
 * article, so in that case it opens zoomed in and pans by scrolling.
 */
export default function ImageViewer({
  image,
  onClose,
}: {
  image: ViewerImage;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const [zoomed, setZoomed] = useState(false);
  const [zoomWidth, setZoomWidth] = useState(image.width);
  const [canZoom, setCanZoom] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    const pane = paneRef.current;
    if (!dialog || !pane) return;

    dialog.showModal();
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = 'hidden';

    const scale = Math.min(pane.clientWidth / image.width, pane.clientHeight / image.height);
    setCanZoom(scale < 1);
    setZoomed(scale < READABLE_SCALE);
    setZoomWidth(Math.round(image.width * (scale < READABLE_SCALE ? PHONE_ZOOM : 1)));

    return () => {
      root.style.overflow = overflow;
      if (dialog.open) dialog.close();
    };
  }, [image]);

  const button =
    'min-h-11 border border-line px-4 font-mono text-[12px] text-ink-dim transition-colors hover:border-red-deep hover:text-ink';

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label={image.alt || 'Screenshot'}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-void text-ink open:flex open:flex-col"
    >
      <div className="flex shrink-0 items-center justify-end gap-2 border-b border-line p-2">
        {canZoom ? (
          <button type="button" className={button} onClick={() => setZoomed((v) => !v)}>
            {zoomed ? 'fit to screen' : 'zoom in'}
          </button>
        ) : null}
        <button type="button" className={button} onClick={() => dialogRef.current?.close()}>
          close
        </button>
      </div>
      <div
        ref={paneRef}
        tabIndex={0}
        role="group"
        aria-label="Screenshot, scroll to move around"
        className="flex min-h-0 flex-1 overflow-auto overscroll-contain"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          style={zoomed ? { width: zoomWidth } : undefined}
          className={`m-auto h-auto ${zoomed ? 'max-w-none shrink-0' : 'max-h-full w-auto max-w-full object-contain'}`}
        />
      </div>
      {image.alt ? (
        <p className="shrink-0 border-t border-line px-4 py-3 text-center font-mono text-[12px] text-ink-dim">
          {image.alt}
        </p>
      ) : null}
    </dialog>
  );
}
