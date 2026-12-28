'use client';

import Link from 'next/link';
import { useState } from 'react';

/** Read from the published rule, so what this shows cannot drift from it. */
export type LabRule = { href: string; event: string; encryption: string; status: string; field: string; gte: number; minutes: number };

/** More than the rule needs, so there is room past its limit. */
const EXTRA = 4;

/** Play the attacker against the Kerberoasting rule and see when it stays quiet. */
export default function RuleLab({ rule }: { rule: LabRule }) {
  const { gte } = rule;
  const [n, setN] = useState(gte + 1);
  const [rc4, setRc4] = useState(true);
  const fires = rc4 && n >= gte;
  const most = gte + EXTRA;
  const lines: [string, string, boolean][] = [
    ['EventID', rule.event, true],
    ['TicketEncryptionType', `'${rule.encryption}'`, rc4],
    ['Status', `'${rule.status}'`, true],
    [`distinct ${rule.field} gte`, String(gte), fires],
  ];

  return (
    <section id="rule" className="hm-lab js-only">
      <div>
        <div>
          <h2>Can you get past this rule?</h2>
          <p>
            Kerberoasting means asking the domain for service tickets, then cracking them offline for passwords. This rule watches for
            it. Play the attacker and see when it stays quiet.
          </p>
        </div>
        <div
          className="hm-slots"
          role="img"
          aria-label={`${n} of ${most} service tickets asked for. The rule fires at ${gte}.`}
          data-state={fires ? 'fires' : rc4 ? 'quiet' : 'missed'}
          style={{ gridTemplateColumns: `repeat(${most}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: most }, (_, i) => (
            <i key={i} data-on={i < n || undefined} />
          ))}
          <span style={{ left: `calc(${((gte - 1) / most) * 100}% - 2px)` }}>{gte} fires the rule</span>
        </div>
        <label className="hm-range">
          <span>Services asked for in {rule.minutes} minutes</span>
          <b>{n}</b>
          <input type="range" min={1} max={most} value={n} onChange={(e) => setN(Number(e.target.value))} />
        </label>
        <div role="group" aria-labelledby="hm-enc">
          <p id="hm-enc">Ticket encryption</p>
          <div className="hm-pair">
            <button type="button" className="pg-btn pg-btn--line" aria-pressed={rc4} onClick={() => setRc4(true)}>
              RC4, {rule.encryption}
            </button>
            <button type="button" className="pg-btn pg-btn--line" aria-pressed={!rc4} onClick={() => setRc4(false)}>
              AES, 0x12
            </button>
          </div>
        </div>
      </div>

      <div>
        <div className="hm-verdict" role="status">
          <p data-fires={fires || undefined}>{fires ? 'The alert fires' : 'The rule stays quiet'}</p>
          <p>
            {fires
              ? `${gte} or more services from one account in ${rule.minutes} minutes is a tool sweeping the domain, not a workday.`
              : rc4
                ? `Stay under ${gte} and it never speaks. One ticket can be all an attacker needs.`
                : 'It only looks for RC4 tickets, so AES walks past at any count. The price: an AES ticket is much slower to crack.'}
          </p>
        </div>
        <dl>
          {lines.map(([name, value, hit]) => (
            <div key={name} data-hit={hit || undefined}>
              <dt>
                {name}: {value}
              </dt>
              <dd>{hit ? 'match' : 'no match'}</dd>
            </div>
          ))}
        </dl>
        <Link href={rule.href}>Open the full rule</Link>
      </div>
    </section>
  );
}
