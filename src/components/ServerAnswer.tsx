'use client';

import { useEffect, useState } from 'react';

/** Headers worth showing. The browser can read every header of its own site. */
const SHOWN = ['date', 'server', 'content-type', 'cache-control', 'retry-after', 'strict-transport-security', 'x-frame-options'];

type Answer = { path: string; status: number; headers: Array<[string, string]> };

/**
 * What the server really said for this address. It asks again with a HEAD
 * request and prints the answer, so nothing here is staged. Shows nothing if
 * the request fails or JavaScript is off.
 */
export default function ServerAnswer({ code }: { code: number }) {
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    const path = window.location.pathname;
    fetch(path, { method: 'HEAD', cache: 'no-store', signal: abort.signal })
      .then((r) =>
        setAnswer({
          path,
          status: r.status,
          headers: SHOWN.flatMap((h): Array<[string, string]> => {
            const value = r.headers.get(h);
            return value ? [[h, value]] : [];
          }),
        }),
      )
      .catch(() => undefined);
    return () => abort.abort();
  }, []);

  if (!answer) return null;
  const { path, status, headers } = answer;

  return (
    <section className="pg-row" aria-labelledby="answer-title">
      <header>
        <h2 id="answer-title">What the server said</h2>
        <p>Your browser just asked for this address again. This is the answer, with a few of its headers.</p>
      </header>
      <div>
        <pre className="pg-out">
          HEAD {path}
          {'\n\n'}
          <b>{status}</b>
          {'\n'}
          {headers.map(([k, v]) => `${k}: ${v}\n`).join('')}
        </pre>
        {status === 410 ? (
          <p className="pg-note">The real answer is 410, not 404. It means gone: there was a page here, I deleted it, and it isn&apos;t coming back.</p>
        ) : status !== code ? (
          <p className="pg-note">
            It says {status}, not {code}, because you opened this error page by its own address.
          </p>
        ) : null}
      </div>
    </section>
  );
}
