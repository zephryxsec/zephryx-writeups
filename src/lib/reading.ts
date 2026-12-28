/**
 * Where the reader stopped in each writeup, so they can go on from there. Kept in
 * localStorage only, and taken out once they reach the end.
 */
const KEY = 'zephryx-reading';

export type Place = {
  /** Heading id. */
  id: string;
  name: string;
  /** Minutes left, and how much is read, in percent. */
  left: number;
  done: number;
  /** When, so the home page can offer the last one. */
  when: number;
};

/** Anything on this origin can write there, so every value is checked. */
export function readPlaces(): Record<string, Place> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (!stored || typeof stored !== 'object') return {};
    return Object.fromEntries(
      Object.entries(stored as Record<string, Partial<Place> | null>).filter((entry): entry is [string, Place] => {
        const p = entry[1];
        return (
          typeof p?.id === 'string' &&
          typeof p.name === 'string' &&
          [p.left, p.done, p.when].every(Number.isFinite) &&
          Number(p.done) >= 0 &&
          Number(p.done) <= 100
        );
      }),
    );
  } catch {
    // Storage is blocked or holds something else. Nothing is remembered.
    return {};
  }
}

export function savePlace(slug: string, place: Omit<Place, 'when'> | null) {
  const { [slug]: _, ...others } = readPlaces();
  try {
    localStorage.setItem(KEY, JSON.stringify(place ? { ...others, [slug]: { ...place, when: Date.now() } } : others));
  } catch {
    // Storage is blocked.
  }
}
