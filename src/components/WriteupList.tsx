'use client';

import Link from 'next/link';
import { type ReactNode, useEffect, useState } from 'react';
import { type Place, readPlaces } from '@/lib/reading';

export type Row = {
  slug: string;
  title: string;
  question: string;
  topics: string[];
  level: string;
  /** The date, then what is inside. */
  date: string;
  inside: string;
  art: ReactNode;
};

const ALL = 'All';

/** The list on the home page: the topic buttons, one row for each writeup, and where the reader stopped last. */
export default function WriteupList({ title, rows, topics }: { title: ReactNode; rows: Row[]; topics: string[] }) {
  const [topic, setTopic] = useState(ALL);
  const [last, setLast] = useState<{ row: Row; place: Place } | null>(null);

  useEffect(() => {
    const places = readPlaces();
    const [newest] = rows
      .flatMap((row) => (places[row.slug] ? [{ row, place: places[row.slug] }] : []))
      .sort((a, b) => b.place.when - a.place.when);
    setLast(newest ?? null);
  }, [rows]);

  const shown = rows.filter((row) => topic === ALL || row.topics.includes(topic));

  return (
    <section id="all" className="hm-list" aria-labelledby="hm-all">
      <div className="hm-listhead">
        <h2 id="hm-all">{title}</h2>
        {last ? (
          <Link href={`/writeups/${last.row.slug}/#${last.place.id}`} className="hm-cont">
            <span>
              <span>Continue:</span> {last.row.title}, {last.place.name}
            </span>
            <span>{last.place.left} min left</span>
            <i style={{ width: `${last.place.done}%` }} />
          </Link>
        ) : null}
      </div>

      <div className="hm-chips js-only" role="group" aria-label="Topic">
        {[ALL, ...topics].map((name) => (
          <button key={name} type="button" aria-pressed={name === topic} onClick={() => setTopic(name)}>
            {name}
            <span>{name === ALL ? rows.length : rows.filter((row) => row.topics.includes(name)).length}</span>
          </button>
        ))}
      </div>
      <p className="sr-only" role="status">
        {topic === ALL ? '' : `${shown.length} in ${topic}`}
      </p>

      <ul>
        {shown.map((row, i) => (
          <li key={row.slug}>
            {row.art}
            <div>
              <h3>
                {/* The keys 1 to 5 in Nav open these. */}
                <Link href={`/writeups/${row.slug}/`} data-n={i + 1}>
                  {row.title}
                </Link>
              </h3>
              <p>{row.question}</p>
            </div>
            <p className="hm-meta">
              <b>{row.topics.join(', ')}</b>
              <span>{row.level}</span>
              <span>{row.date}</span>
              {row.inside ? <span className="hm-wide">{row.inside}</span> : null}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
