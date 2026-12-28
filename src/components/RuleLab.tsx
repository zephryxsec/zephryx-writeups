'use client';

import Link from 'next/link';
import { useState } from 'react';

/** Read from the published rule, so what this shows cannot drift from it. */
export type LabRule = { href: string; event: string; encryption: string; status: string; field: string; gte: number; minutes: number; one: string; many: string };

/** More than the rule needs, so there is room past its limit. */
const EXTRA = 4;

/** Play the attacker against the Kerberoasting rule and see when it stays quiet. */
export default function RuleLab({ rule }: { rule: LabRule }) {
  const { gte } = rule;
  const [n, setN] = useState(gte + 1);
  const [rc4, setRc4] = useState(true);
  const sweep = n >= gte;
  const level = sweep ? rule.many : rule.one;
  const most = gte + EXTRA;
  const lines: [string, string, boolean][] = [
    ['EventID', rule.event, true],
    ['TicketEncryptionType', `'${rule.encryption}'`, rc4],
    ['Status', `'${rule.status}'`, true],
    [`distinct ${rule.field} gte`, String(gte), rc4 && sweep],
  ];

  return (
    <section id="rule" className="hm-lab js-only">
      <div>
        <div>
          <h2>Can you get past this rule?</h2>
          <p>
            Kerberoasting means asking the domain for service tickets, then cracking them offline for passwords. This rule watches for
            it. Play the attacker and see what it says.
          </p>
        </div>
        <div
          className="hm-slots"
          role="img"
          aria-label={`${n} of ${most} service tickets asked for. ${rc4 ? `A ${level} alert.` : 'No alert.'}`}
          data-state={!rc4 ? 'missed' : sweep ? 'fires' : 'quiet'}
          style={{ gridTemplateColumns: `repeat(${most}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: most }, (_, i) => (
            <i key={i} data-on={i < n || undefined} />
          ))}
          <span style={{ left: `calc(${((gte - 1) / most) * 100}% - 2px)` }}>{gte} or more: {rule.many}</span>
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
          <p data-fires={rc4 || undefined}>{rc4 ? `A ${level} alert` : 'The rule stays quiet'}</p>
          <p>
            {rc4
              ? sweep
                ? `${gte} or more services from one account in ${rule.minutes} minutes is a tool sweeping the domain, not a workday.`
                : `One ticket can be all an attacker needs, so each one gives a ${rule.one} alert. At ${gte} services it turns ${rule.many}.`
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
