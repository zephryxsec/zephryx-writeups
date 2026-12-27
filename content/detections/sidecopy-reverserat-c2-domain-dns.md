---
title: 'DNS Query or Resolution of the SideCopy ReverseRAT C2 Domain'
seoTitle: 'SideCopy ReverseRAT C2 Domain in DNS'
ruleId: 'ZPX-D018'
date: '2026-12-10'
techniques: ['T1573.001', 'T1041']
platform: 'Any DNS query log'
logsource: 'DNS query log · Sigma category dns'
severity: 'high'
status: 'test'
tags: ['sidecopy', 'reverserat', 'dns', 'ioc', 'command-and-control', 'soc']
writeup: 'sidecopy-reverserat-network-hunt'
section: 'finding-2-the-dns-client-that-asked-149-times'
excerpt: 'A lookup for a published C2 domain is a lead, not a verdict. One rule fires on the query, a second only when the name actually resolves, and a triage query tells a forwarder on a schedule apart from a machine that wants to connect.'
---

## Why this fires

Two different events hide inside "someone looked up the C2 domain", and a rule
that treats them as one will either drown you or miss the real thing.

The first is the **query**. It proves somebody is interested in the name.
The [hunt this came from](/writeups/sidecopy-reverserat-network-hunt/) found
149 queries for `dns.educationportals[.]biz` from a single client and every
one of them came back `NXDOMAIN`. That client turned out to look like a
forwarder running a scheduled check, not an infected host. A rule that pages on
the query alone would have paged on it 149 times.

The second is the **answer**. If the name resolves, the client now holds an
address it can connect to, and that is the point where a lookup stops being
curiosity. So the rules are split on purpose: the query rule is `medium` and
exists so interest is never invisible, the resolution rule is `high` and is the
one worth waking someone for.

The resolution rule has a second branch that does not care about the name at
all. If *any* name resolves to the C2 server address, that is the actor
re-pointing a fresh domain at the same box, and a rule keyed only on the
domain would sit silent through it.

## The rules

Two Sigma rules, no correlation needed. The signal is in a single event, the
hard part is deciding what to do with it.

```yaml
title: DNS Query for SideCopy ReverseRAT C2 Domain
id: 2f5bc8b9-e090-4af6-86bd-3faa36cecff7
status: test
description: >
  A DNS query for educationportals.biz or any subdomain, the registered domain
  of the C2 and exfiltration host (dns.educationportals.biz) named in public
  reporting on SideCopy / TAG-140 ReverseRAT. A query alone shows interest in
  the name, not that anything connected. Resolvers, sandboxes and threat-feed
  tooling query published IOCs within days, so treat this as a lead and read
  the client before the count.
references:
  - https://thehackernews.com/2026/09/sidecopy-broadens-india-targeting-to.html
  - https://www.trellix.com/blogs/research/sidecopy-threat-intel-mshta-execution-rat-deployment/
  - https://writeups.zephryx.in/writeups/sidecopy-reverserat-network-hunt/
author: Zephryx
date: 2026/12/10
tags:
  - attack.command_and_control
  - attack.t1573.001
  - attack.exfiltration
  - attack.t1041
logsource:
  category: dns
detection:
  selection_apex:
    query: 'educationportals.biz'
  selection_subdomain:
    query|endswith: '.educationportals.biz'
  condition: 1 of selection_*
fields:
  - src_ip
  - src_port
  - query
  - record_type
  - answer
falsepositives:
  - A recursive resolver or DNS forwarder re-querying a published IOC on a
    schedule, which is exactly what the source investigation found
  - Sandbox, scanner or threat-intelligence tooling detonating or enriching
    the indicator
  - An analyst typing the domain into a lookup tool
level: medium
---
title: DNS Resolution of SideCopy ReverseRAT C2 Domain or IP
id: 0fed68f8-0f92-47c7-9660-3191873f8492
status: test
description: >
  Either the SideCopy ReverseRAT C2 domain returned a real answer, or any
  name at all resolved to the C2 server address. NXDOMAIN lookups are excluded
  on purpose, they stay in the companion rule. A real answer is the point
  where a client gets something it could connect to. The IP branch catches
  the actor re-pointing a different name at the same server.
references:
  - https://thehackernews.com/2026/09/sidecopy-broadens-india-targeting-to.html
  - https://www.trellix.com/blogs/research/sidecopy-threat-intel-mshta-execution-rat-deployment/
  - https://writeups.zephryx.in/writeups/sidecopy-reverserat-network-hunt/
author: Zephryx
date: 2026/12/10
tags:
  - attack.command_and_control
  - attack.t1573.001
  - attack.exfiltration
  - attack.t1041
logsource:
  category: dns
detection:
  domain_apex:
    query: 'educationportals.biz'
  domain_subdomain:
    query|endswith: '.educationportals.biz'
  no_answer:
    answer:
      - null
      - ''
      - '-'
      - 'N/A'
  c2_ip:
    answer|re: '(^|[^0-9.])45\.61\.157\.22($|[^0-9.])'
  condition: (1 of domain_* and not no_answer) or c2_ip
fields:
  - src_ip
  - src_port
  - query
  - record_type
  - answer
falsepositives:
  - Another tenant of the rented server at 45.61.157.22 whose own hostname
    resolves to it (the host serves at least one website). Check the queried
    name before escalating the IP branch
  - A sinkhole or response-policy resolver that deliberately answers for the
    domain. Exclude its answer address, never the client
level: high
```

Both compile cleanly with pySigma. Splunk, for the first rule:

```text
query IN ("educationportals.biz", "*.educationportals.biz")
```

I scoped the match to the registered domain and its subdomains on purpose, not
the single host `dns.educationportals[.]biz`. The actor picked a lookalike name
and the report only names one host, so a new subdomain should still trip it. If
that proves noisy in your environment, narrow it to the exact host
deliberately and write down that you did.

## Triage query: automation or implant?

Firing is the easy part. The investigation's actual work was reading the
client, and these are the columns that separated them. Replace the table and
column names with whatever your DNS pipeline calls them.

```kql sidecopy-c2-dns-triage.kql
DnsQueryLog
| where TimeGenerated > ago(7d)
| where QueryName =~ "educationportals.biz" or QueryName endswith ".educationportals.biz"
| extend on_the_ten = toint(datetime_part("minute", TimeGenerated)) % 10 == 0
| summarize
    queries      = count(),
    resolvers    = dcount(Resolver),
    client_ports = dcount(ClientPort),
    record_types = make_set(QueryType),
    non_address  = countif(QueryType !in ("A", "AAAA")),
    answered     = countif(isnotempty(Answer) and Answer !in ("-", "N/A")),
    on_the_ten   = countif(on_the_ten),
    hours_of_day = dcount(datetime_part("hour", TimeGenerated)),
    first_seen   = min(TimeGenerated),
    last_seen    = max(TimeGenerated)
    by ClientIP
| extend on_the_ten_pct = round(100.0 * on_the_ten / queries, 1)
| order by answered desc, queries desc
```

What the source client looked like, which is the shape of automation:

- `answered` is **0**. Every response was `NXDOMAIN`.
- `non_address` is above zero. 15 of 149 queries were NS, MX, PTR or other,
  which a RAT has no reason to ask for.
- `on_the_ten_pct` is far above the 10% chance level. 54 of about 80 lookups
  started on a minute ending in zero.
- `hours_of_day` is close to 24, so it never sleeps.
- `resolvers` is more than one and `client_ports` is small and fixed. The same
  lookup went to all three resolvers at once from six reused source ports.

What I would expect from an actual implant, and I want to be clear this is
reasoning and not something I have observed: few queries, only A and AAAA,
irregular timing, `answered` above zero, and a flow from the same host to the
C2 address or port 5863 shortly after the answer. Any one of those alone is
weak. The answer followed by a connection is the case to escalate hard.

## Tuning notes

- **Dedupe per client, not per query.** One chatty forwarder otherwise buries
  the queue. Alert once per `src_ip` per 24 hours on the query rule and keep the
  raw events searchable.
- **Allow-list by what the client is, after its owner confirms it.** Suppress
  the client only once somebody has said "that is our forwarder" or "that is our
  sandbox". Never exclude on the domain, and never exclude the resolution rule
  from a client you have not identified. The hunt's client would otherwise be a
  permanent top alert, which is how it would also quietly become a blind spot.
- **Check how your pipeline writes "no answer".** My portal showed `N/A` for
  `NXDOMAIN` responses. Others write an empty string, `-` or nothing at all. The
  `no_answer` list in the second rule covers four forms. If yours uses a fifth,
  the rule will treat every `NXDOMAIN` as a resolution and fire constantly.
  Test against a known `NXDOMAIN` before deploying.
- **Normalise before you match.** Some sources keep the trailing dot
  (`educationportals.biz.`), some change case. Sigma string matching ignores
  case, but strip the trailing dot in your pipeline.
- **Log the client-facing resolver.** If you only log the upstream resolver, the
  client field is the forwarder and the machines behind it stay invisible. That
  was the hardest limit in the source investigation: I could see that something
  asked, not what.
- **This rule is blind to DNS over HTTPS or TLS.** A client that resolves
  through its own encrypted resolver never shows up in your DNS logs. The flow
  side is the complement, written up as
  [its own rule set](/detections/sidecopy-reverserat-c2-flow/): any traffic to
  the C2 address, and any traffic on port 5863.
- **An IOC rule has a shelf life.** It catches this domain and this address and
  nothing the actor does next. Keep it as a tripwire with a review date, and
  pair it with behaviour hunts such as `mshta.exe` making network connections,
  which survive an infrastructure change.
- **`docsportal[.]in` is not in here.** It is the payload host from the same
  report, but I have not confirmed it is attacker-owned rather than a
  compromised legitimate site, so it should not share a rule with the C2 domain.
  Add it as its own rule once its status is clear.

## What it would have caught

Against the data from the investigation, the query rule fires on the one client
and, at a `medium`, tells you to go and read it. The triage query then shows
zero answers, non-address record types and minute-aligned timing, which is the
honest conclusion the investigation reached: interest, not infection.

The resolution rule stays silent on the domain branch, because no answer was
ever returned. I could not test its IP branch against the same data: I had DNS
logs only for the one domain, not for other names that might point at the
server's address. So the IP branch is untested against real traffic, which is
one reason this is `status: test` and not `stable`.
