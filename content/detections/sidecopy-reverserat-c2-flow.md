---
title: 'Network Flows To the SideCopy ReverseRAT C2 Address or Its Exfiltration Port'
seoTitle: 'SideCopy ReverseRAT C2 Flows'
ruleId: 'ZPX-D019'
date: '2026-12-10'
techniques: ['T1573.001', 'T1041', 'T1571']
platform: 'Any network flow or firewall log'
logsource: 'Flow or firewall log · Sigma category firewall'
severity: 'high'
status: 'test'
tags: ['sidecopy', 'reverserat', 'netflow', 'ioc', 'command-and-control', 'soc']
writeup: 'sidecopy-reverserat-network-hunt'
section: 'finding-1-port-5863-never-shows-up'
excerpt: 'A flow to a fresh public IOC is mostly somebody scanning it. Four rules sort that out: any flow, a flow that carried data, the exfiltration port on any address, and an unconfirmed address kept on a leash.'
---

## Why this fires

This is the flow-side companion to the
[DNS rule](/detections/sidecopy-reverserat-c2-domain-dns/), and it exists
because the DNS rule is blind in two cases: a client resolving through its own
encrypted resolver, and an implant with the address baked in. Neither ever asks
your resolver anything. Both still have to open a connection, and a connection
leaves a flow.

The [hunt this came from](/writeups/sidecopy-reverserat-network-hunt/) taught
three things that shaped how the rules are cut.

**Match both directions.** Flow sensors often capture one side of a
conversation. Several of the SSH sessions with the C2 server in the hunt showed
the server's replies and no client side at all. A rule that only looks for
`dst_ip` would have missed them, so every address rule matches the address as
source *or* destination.

**A flow is not a connection.** Most of the 78 flows to the C2 address were
single packets or SYN-only. Somebody knocked, nothing answered. Public
indicators draw scanners and other defenders within days, and on the day after
the reports the first flows in the export were already other people checking the
same IOC. So the rules are tiered: any flow is `medium`, a flow with a PSH flag
set (data actually moved) is `high`.

**The address is the part the actor can change.** Port 5863 never appeared in
the hunt's 95 flows, but a rule on the port ignores the address, so it still
fires if the server moves. It costs a little precision and buys the one
property an address-based rule cannot have.

## The rules

Four Sigma rules. The unconfirmed second address gets its own rule on purpose,
so a hit on it never shares a level with a confirmed indicator.

```yaml
title: Network Flow To or From SideCopy ReverseRAT C2 Address
id: 30b5e8b5-b132-4557-be5b-973971f5717e
status: test
description: >
  Any flow with the SideCopy / TAG-140 ReverseRAT C2 server (45.61.157.22) as
  source or destination, named in public reporting. Both directions on
  purpose: flow sensors often capture one side only, and in the source hunt
  several SSH sessions with this server showed the server's replies and no
  client side at all. A flow is not a connection. Most flows to a fresh public
  IOC are single SYN probes from scanners and from other defenders, so this is
  a lead, and the payload rule below is the one that separates the two.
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
  category: firewall
detection:
  selection_dst:
    dst_ip: '45.61.157.22'
  selection_src:
    src_ip: '45.61.157.22'
  condition: 1 of selection_*
fields:
  - src_ip
  - src_port
  - dst_ip
  - dst_port
  - protocol
  - tcp_flags
  - packets
  - bytes
falsepositives:
  - Scanners and other defenders probing a freshly published indicator, which
    is most of what the source hunt saw
  - Threat-intelligence or sandbox tooling checking the address
  - Another tenant of the rented server at 45.61.157.22, which also serves SSH
    and at least one website
level: medium
---
title: Payload-Bearing Flow With SideCopy ReverseRAT C2 Address
id: 644c8ab2-ac33-4224-9a8c-8dc6ace5aba3
status: test
description: >
  A flow with the SideCopy ReverseRAT C2 server that carried data, meaning the
  TCP PSH flag is set. A lone SYN shows somebody knocked. PSH shows a session
  was established and bytes moved, which is the line the source hunt used to
  separate real sessions from scan noise. Matches either direction for the
  same one-sided-capture reason as the base rule.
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
  category: firewall
detection:
  c2_dst:
    dst_ip: '45.61.157.22'
  c2_src:
    src_ip: '45.61.157.22'
  payload:
    tcp_flags|contains: 'PSH'
  condition: 1 of c2_* and payload
fields:
  - src_ip
  - src_port
  - dst_ip
  - dst_port
  - tcp_flags
  - packets
  - bytes
falsepositives:
  - Another tenant of the rented server using its SSH or web services. Read
    the port on the server side. 5863 is the implant channel, while 22 and 80
    are far more likely to be someone else's service on the same host
  - A security product or analyst deliberately connecting to the address
level: high
---
title: Network Traffic on TCP Port 5863 (SideCopy ReverseRAT Exfiltration Port)
id: a2548c31-acdc-4d48-952f-fe6926e86333
status: test
description: >
  Any flow with port 5863 as source or destination. Public reporting names
  5863 as the exfiltration port of SideCopy ReverseRAT. This rule ignores the
  address on purpose, so it still fires if the actor moves the server, which
  an address-based rule cannot do. In the source hunt this port never appeared
  in 95 flows. A hit is worth reading, and worth checking against whatever
  legitimately uses the port in your estate.
references:
  - https://thehackernews.com/2026/09/sidecopy-broadens-india-targeting-to.html
  - https://www.trellix.com/blogs/research/sidecopy-threat-intel-mshta-execution-rat-deployment/
  - https://writeups.zephryx.in/writeups/sidecopy-reverserat-network-hunt/
author: Zephryx
date: 2026/12/10
tags:
  - attack.command_and_control
  - attack.t1571
  - attack.exfiltration
  - attack.t1041
logsource:
  category: firewall
detection:
  selection_dst:
    dst_port: 5863
  selection_src:
    src_port: 5863
  condition: 1 of selection_*
fields:
  - src_ip
  - src_port
  - dst_ip
  - dst_port
  - protocol
  - packets
  - bytes
falsepositives:
  - Any application in your own estate that legitimately listens on or
    connects to 5863. Inventory it first, then exclude by destination, never
    by source
  - A client ephemeral port that happens to equal 5863, which is rare because
    operating systems allocate ephemeral ports from much higher ranges
level: medium
---
title: Network Flow To or From Unconfirmed SideCopy Watch-List Address
id: ff1b2a03-b9f5-48bc-aba4-5161472f21d1
status: experimental
description: >
  Flow with 185.174.102.54, an address that appeared in a secondary summary of
  the SideCopy campaign but not in the Trellix or Hacker News reporting. It is
  a watch-list entry, not a confirmed indicator, so it sits in its own rule at
  a low level. Do not block on it. If it turns up in a primary source, move it
  into the confirmed rules above.
references:
  - https://writeups.zephryx.in/writeups/sidecopy-reverserat-network-hunt/
author: Zephryx
date: 2026/12/10
tags:
  - attack.command_and_control
logsource:
  category: firewall
detection:
  selection_dst:
    dst_ip: '185.174.102.54'
  selection_src:
    src_ip: '185.174.102.54'
  condition: 1 of selection_*
fields:
  - src_ip
  - src_port
  - dst_ip
  - dst_port
  - tcp_flags
falsepositives:
  - Everything, until the indicator is confirmed. In the source hunt all 17
    flows were one-way SYNs from Indian addresses, most of them a botnet
    pattern unrelated to SideCopy
level: low
```

All four parse and compile cleanly with pySigma. Splunk, for the first two:

```text
dst_ip="45.61.157.22" OR src_ip="45.61.157.22"
(dst_ip="45.61.157.22" OR src_ip="45.61.157.22") tcp_flags="*PSH*"
```

## Triage query: probe or session?

The same flow data separates a scanner from a host that actually talked to the
server. Replace the table and column names with your own. `TcpFlags` is assumed
to be a string such as `PSH ACK`.

```kql sidecopy-c2-flow-triage.kql
let c2 = dynamic(["45.61.157.22"]);
NetworkFlow
| where TimeGenerated > ago(7d)
| where DstIp in (c2) or SrcIp in (c2) or DstPort == 5863 or SrcPort == 5863
| extend peer = iff(DstIp in (c2), SrcIp, DstIp)
| extend direction = iff(DstIp in (c2), "to_c2", "from_c2")
| summarize
    flows          = count(),
    packets        = sum(Packets),
    bytes          = sum(Bytes),
    max_pkts       = max(Packets),
    data_flows     = countif(TcpFlags has "PSH"),
    server_ports   = make_set(iff(DstIp in (c2), DstPort, SrcPort), 10),
    src_port_reuse = count() - dcount(SrcPort),
    first_seen     = min(TimeGenerated),
    last_seen      = max(TimeGenerated)
    by peer, direction
| extend verdict = case(
    data_flows > 0,                 "data exchanged: escalate",
    flows > 1 and max_pkts == 1,    "repeated single packets: scan or bot",
                                    "single probe")
| order by data_flows desc, flows desc
```

How to read it, using what the hunt found:

- **Single packets, mostly SYN, nothing back.** Scan noise or another defender
  checking the IOC. This was the bulk of the 78 flows.
- **Repeated single packets with a reused source port.** A bot or scanner. The
  40-byte SYN pattern on port 52869 in the hunt looked exactly like this, hit
  both addresses, and had nothing to do with SideCopy. `src_port_reuse` above
  zero with `max_pkts` of 1 is that shape.
- **Data flows (`data_flows` above zero).** A session was established. Now read
  `server_ports`.

That last column is the one to be careful with. The C2 address is a rented
server that also runs SSH and at least one website, and the hunt found real SSH
sessions with it. Data on port 22 or 80 can be somebody else's service on the
same host, and a flow cannot tell you whose. **Port 5863 is the implant
channel.** Data on 5863 is the case to escalate hard. Data on 22 or 80 is a lead
for the endpoint owner, not a verdict.

## Tuning notes

- **Check the field names first.** `category: firewall` expects `src_ip`,
  `dst_ip`, `src_port` and `dst_port`, but flow platforms differ. `tcp_flags` in
  the payload rule is the least portable field: some exporters give a flags
  bitmask, some a string, some nothing. Test that rule against a flow you know
  carried data before trusting a silence.
- **Never exclude by source on the address rules.** The population you are
  excluding is the one you cannot enumerate. Excluding a chatty source blinds
  the rule exactly as it does for the DNS pair. If you must, exclude a known
  scanner address you control by its role, with a review date.
- **NAT hides the host.** An address-based rule fired on egress shows your NAT
  or proxy address, not the machine behind it. Pair the hit with proxy or NAT
  logs to find the real source.
- **Unidirectional exporters.** If your sensor only exports one direction, the
  PSH flag on that direction may be absent even when data moved. The base rule
  is the safety net there, which is why it stays at `medium` and stays on.
- **Do not block on the watch-list rule.** The second address is in no primary
  source. In the hunt it drew 17 flows, every one a one-way SYN from Indian
  addresses, mostly the port 52869 pattern. A low-level alert for visibility is
  the right size for it.
- **Port 5863 needs an inventory.** I do not know what else in your estate
  legitimately uses it. Find out first and exclude by destination, never by
  source, and write the exclusion down.
- **An IOC rule has a shelf life.** The address and port catch this
  infrastructure and nothing the actor does after moving. Keep a review date on
  all four, and keep the behaviour hunts, such as `mshta.exe` making network
  connections, alongside them.
- **Public indicators attract the people checking them.** If you run telemetry
  upstream of customers, as the hunt did, the source population for these rules
  includes other defenders. That is a reason to read the source before the
  count, not a reason to loosen the rule.

## What it would have caught

Against the data from the hunt: the base rule fires on the 78 flows with the
confirmed address and the watch-list rule on the 17 with the second, and that is
a lot of alerts for what turned out to be mostly noise, which is the argument
for the tiering. The port rule stays silent, which matches the investigation's
finding that nothing used 5863.

The payload rule fires on the SSH sessions with the C2 server, the same ones the
investigation named as the best peers to check from the endpoint side and could
not separate from other tenants of the server. The rule does not resolve that
ambiguity either. It tells you which peers actually exchanged data, and the
server-side port tells you how much to care.

I have not run these rules against live traffic in a production pipeline, only
compiled them and reasoned from the hunt data. That is why they are
`status: test`, and why the watch-list rule is `experimental`.
