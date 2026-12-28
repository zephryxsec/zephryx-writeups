---
title: 'Hunting SideCopy ReverseRAT in Network Telemetry: Flows, DNS, and What Was Not There'
seoTitle: 'Hunting SideCopy ReverseRAT in Flows & DNS'
date: '2026-12-10'
category: 'Research'
difficulty: 'Medium'
techniques: []
tags: ['soc-analyst', 'threat-hunting', 'sidecopy', 'reverserat', 'netflow', 'dns', 'ioc', 'india']
excerpt: 'A new SideCopy campaign hit the news and I checked its IPs and domain against real flow and DNS telemetry, with no endpoint access. No C2 traffic. One noisy DNS client, some SSH sessions, and a botnet pattern that had nothing to do with it. Here is how I separated signal from noise.'
id: 'sidecopy'
topics: ['SOC']
question: 'One client asked for a malware domain 149 times. Infected, or noise?'
short:
  What I looked for: 'The address and the domain from a public SideCopy report, in a week of flow records and DNS logs.'
  What I found: 'Nothing on the port the malware uses. The client that asked for the domain 149 times looks like an automatic tool, not an infected computer.'
  What stays open: 'SSH sessions with the same server. Network data alone cannot say who they were, or rule out an infection.'
---

A threat report drops in the morning. By lunch somebody asks the question every
SOC gets: *are we seeing this?*

In late September 2026, The Hacker News covered new Trellix research on
**SideCopy** (also tracked as TAG-140) going after Indian academic
institutions with a ReverseRAT implant. Two [indicators](word:ioc) came with it: an IP
address and a domain. I took both and searched them in the network telemetry I
can see at work, which is [flow records](word:flow-records) and DNS query logs. I have no endpoint
access, so this is a network-only hunt.

I did not find the [C2](word:c2) channel. But the way I got to that answer is the useful
part, because three different things in the data looked suspicious at first
and only one of them deserved more time. This post walks through all of them.

## What I found, in short {What I found}

- **No traffic on port 5863.** That is the exfiltration port named in the
  public reports. Zero flows, in either direction.
- **One DNS client asked for the campaign domain 149 times**, and every answer
  was [`NXDOMAIN`](word:nxdomain). It looks like a forwarder or a scheduled tool, not an
  infected computer.
- **Real SSH sessions with the C2 IP** from Indian addresses. Flow data cannot
  say whether that is an operator, a victim, or just other tenants of a rented
  server.
- **A 40-byte [SYN](word:syn) pattern on port 52869** from four hosts of one ISP. It looks
  like botnet behaviour and has nothing to do with SideCopy.
- **Everything else is background noise:** scanners, hosting-provider probes
  and Cloudflare traffic to a website on the same server.

My conclusion: from network data alone I can neither confirm nor rule out a
compromise. I found no sign that a monitored host is talking to the channel
described in public reports. Three groups of hosts are worth a look from
whoever owns the endpoints.

## What the public reports say {The public reports}

Per The Hacker News (22 September 2026), based on Trellix research, the chain
looks like this:

1. A spear phishing mail carries a ZIP file.
2. Inside is an LNK file disguised as a document.
3. The LNK uses `mshta.exe` to run an HTA file.
4. The HTA installs **[ReverseRAT](word:rat)**.
5. ReverseRAT sends encrypted data on **port 5863** to
   `dns.educationportals[.]biz`, which points to `45.61.157[.]22`.

![The public report text I took the indicators from: C2 traffic encrypted with a hard-coded key, exfiltration on port 5863 to dns.educationportals[.]biz, which resolves to 45.61.157[.]22.](/writeups/sidecopy-reverserat-network-hunt/01-public-ioc-source.png)

I took the IP and the domain from the Trellix and Hacker News pieces. A second
IP, `185.174.102[.]54`, came from a secondary summary. I could not find it in
either primary source, so I treated it as **unconfirmed** for the whole hunt.
That matters later, because it changes what a hit on that IP is worth.

Here is every indicator I checked and what I got back.

| Indicator | Type | Source | Result |
|---|---|---|---|
| `45.61.157[.]22` | IP, C2 | Trellix, Hacker News | Seen in flows: 78 flows, 50 peers |
| `dns.educationportals[.]biz` | Domain, C2 | Trellix, Hacker News | Seen in DNS logs: 149 queries, one client, all NXDOMAIN |
| Port `5863` | Exfiltration port | Trellix, Hacker News | Not seen in any flow |
| `docsportal[.]in/public/reps/com/161.php` | Payload URL | Trellix | Not seen. The URL field is empty except one host name, `hostproger.com` |
| `ioluegnt.dll`, SHA-256 starting `cceee5c9` | File hash | Trellix | Cannot be checked, it is an endpoint indicator |
| `185.174.102[.]54` | IP | Secondary summary | Seen in flows: 17 flows, 9 peers. Link to SideCopy not confirmed |

Notice that two of the six rows cannot be answered with network data at all.
Knowing what your data source *cannot* tell you is part of the hunt.

## Scope and method

I searched both IPs across all flow sources, exported the result to CSV, and
looked at direction, port, TCP flags, packet and byte counts, who owns the
peer IP, and timing. Then I searched the C2 domain in the DNS log portal for
the last 7 days, exported that too, and looked at client, resolver, record
type, answer status, source port and timing. Public reports were used only to
pick the indicators, not to decide what the data means.

![Search parameters used for the indicator search: both IPs, all flow sources, all monitored customer networks (list withheld).](/writeups/sidecopy-reverserat-network-hunt/02-search-parameters.png)

![Flow search results overview: 95 flows for the two IPs between 23 and 30 September 2026, top 12 by bytes. Non-C2 addresses are replaced with labels.](/writeups/sidecopy-reverserat-network-hunt/03-flow-results-overview.png)

The flow search returned **95 flows** from multiple customer networks between
23 and 30 September 2026. Of those, 78 involve `45.61.157[.]22` and 17 involve
`185.174.102[.]54`. The DNS search returned **149 queries**.

### Limitations, stated up front

These shape every conclusion below, so I would rather say them first.

- **Network data only.** No endpoint, proxy or firewall logs. Flow records plus
  one DNS export. DNS data for `docsportal[.]in` was not available to me.
- **Most flows are single packets or SYN-only.** I cannot assume a connection
  was ever completed.
- **Sensor clocks are not in sync.** One sensor stamps records about 5 minutes
  before the flow start, another about 10 minutes after. Event order across
  sensors is only reliable to within a few minutes.
- **Location and owner details are the platform's enrichment.** I did not
  verify them. The timezone of the export is also unconfirmed.
- **DNS data comes from one customer's resolvers only.** The client in the log
  is whoever talked to the resolver, so the machines that actually started the
  lookups are invisible to me.
- **NXDOMAIN is ambiguous.** It does not tell you whether the domain is dead or
  whether a block policy on the resolver produced that answer. I had not
  checked which.

## Finding 1: Port 5863 never shows up {1. Port 5863}

No record has 5863 as source or destination port. The JA3, JA3S, SSL version,
cipher and SNI fields are empty for every flow, and only one flow carries any
application detail at all (a host name in an HTTP request). So the flow
platform gives me no TLS fingerprint to work with and no view into the
encrypted channel the reports describe.

This is a limit of my vantage point, not a clean bill of health. Sensors only
cover some points of the network, and an actor can move to another server or
use a path I do not monitor.

## Finding 2: The DNS client that asked 149 times {2. The DNS client}

The DNS portal gave me 149 queries for `dns.educationportals[.]biz` across
three resolvers of one customer, all from **a single client**, between 24 Sep
15:50 and 30 Sep 10:40. Every single one returned `NXDOMAIN`: no answer
records, no name server, no response location.

| Point | Details |
|---|---|
| Resolvers | Three, serving one customer: 51, 47 and 51 queries |
| Clients | Only one (referred to as `client-A` from here on) |
| Queries and lookups | 149 queries. Counting queries within 3 seconds as one lookup gives about 80 lookups |
| Answer | `NXDOMAIN` for all 149. No answer data |
| Query types | A 100, AAAA 34, OTHERS 10, PTR 2, NS 2, MX 1 |
| Timing | 54 of 80 lookups start on a minute ending in zero. Lookups happen in 23 of 24 hours of the day |

![DNS query results for the C2 domain: one client, one source port, every response NXDOMAIN, all through the same resolver.](/writeups/sidecopy-reverserat-network-hunt/04-dns-portal-nxdomain.png)

:::call One client, 149 queries, no answer. Where is the clue about who is asking?
- In the number. 149 is a lot.
  Not on its own.
  Malware that keeps trying looks busy, and so does a tool that works through a list.
- In the answer. It was always NXDOMAIN.
  That says nothing about the client.
  An infected computer and a security tool would get the same answer.
- In the kind of records it asked for.
  A strong clue, not proof.
  This malware connects to an IP address. It has no use for mail or name server records.
:::

Is `client-A` an infected machine? I do not think so, and here is why.

- **It behaves like a forwarder, not a workstation.** It uses six fixed source
  ports and each port talks to one resolver only. The ports changed once: old
  ones last seen on 28 Sep at 00:30, new ones from 28 Sep at 08:00. That fits a
  DNS service that restarted once. Whatever sits behind it, I cannot see.
- **The same lookup hits all three resolvers at once.** 60 of 148 gaps between
  consecutive queries are zero seconds, and A and AAAA are often asked
  together.
- **The record-type mix is wrong for malware.** 15 queries are NS, MX, PTR or
  other. A RAT needs the IP of its server, not the mail exchanger or the
  nameservers. This looks more like a security tool, a sandbox, a scanner or an
  admin poking at the domain. That is my opinion, not proof.
- **The timing is machine-made.** 54 of 80 lookups start on a minute ending in
  zero. By chance you would expect about 1 in 10. Add round-the-clock activity
  and it points to automation, like a threat feed or a monitoring job.
- **It started after the news.** The first query is on 24 Sep, two days after
  the public reports on 22 Sep. There is nothing earlier in the export.

:::count
What I saw: 54
By chance: 8
Of about 80 lookups, the ones that start on a minute ending in zero.
:::

| Resolver | Client port | Queries | First to last seen |
|---|---|---|---|
| resolver-2 | 37227 | 24 | 24 Sep 15:50 to 28 Sep 00:30 |
| resolver-1 | 51219 | 28 | 24 Sep 15:50 to 28 Sep 00:30 |
| resolver-3 | 51463 | 28 | 25 Sep 01:40 to 28 Sep 00:30 |
| resolver-3 | 40102 | 23 | 28 Sep 08:00 to 30 Sep 10:40 |
| resolver-1 | 35325 | 23 | 28 Sep 13:50 to 30 Sep 10:21 |
| resolver-2 | 54214 | 23 | 28 Sep 13:50 to 30 Sep 10:40 |

Two things to keep in mind. First, `NXDOMAIN` can come from a block or
[sinkhole](word:sinkhole) policy on the resolver, so it does **not** prove the domain is
inactive. Second, a failed lookup only shows interest in a name. It does not
show that any host tried to connect.

I also cross-checked: `client-A` does not appear in any of the 95 flows, and
none of the SSH peers below match it. Some flows and the DNS data come from
the same customer, but they share no IP and no time window, so I did not treat
them as linked.

## Finding 3: SSH sessions with the C2 server {3. SSH sessions}

Flows on port 22 of `45.61.157[.]22` include exchanges with many packets and
real data, which means actual SSH sessions and not just connection attempts.
The volume is small, a few kilobytes per peer, which looks like typed commands
and not file transfer. The platform's enrichment puts the server at
RouterHosting LLC (cloudzy.com), AS14956, Las Vegas, US.

Peer addresses are labelled here instead of shown. They are customer-side
hosts and not indicators.

| Peer | Flows | Packets and bytes | First to last seen | Observation |
|---|---|---|---|---|
| peer-01 | 5 | 49 packets, 4,826 bytes | 29 Sep 11:39 to 12:03 | Long session, 5 flows over about 24 minutes |
| peer-02 | 6 | 36 packets, 6,738 bytes | 27 Sep 05:12 to 05:25 | Long session, 6 flows over about 14 minutes |
| peer-03 | 3 | 15 packets, 2,612 bytes | 26 Sep 03:24 to 03:45 | Session with data from the server, about 21 minutes |
| peer-04 | 3 | 6 packets, 2,694 bytes | 26 Sep 03:17 to 03:30 | Only server replies seen, client side not captured |
| peer-05 | 1 | 12 packets, 5,868 bytes | 26 Sep 00:38 | Only server replies seen, client side not captured |
| peer-06 | 1 | 7 packets, 1,520 bytes | 28 Sep 07:06 | Single flow with data |
| peer-07 | 1 | 9 packets, 728 bytes | 26 Sep 00:09 | Single flow with data |
| peer-08 | 2 | 2 packets, 192 bytes | 29 Sep 11:40 to 11:43 | Short flows with very little data |
| peer-09 | 6 | 6 packets, 276 bytes | 29 Sep 06:04 | Short burst of resets, looks like a probe |
| peer-10 | 1 | 1 packet, 122 bytes | 25 Sep 01:05 | Single packet from a hosting provider IP |
| linode-01 | 1 | 14 packets, 2,359 bytes | 24 Sep 08:38 | **Outbound.** The C2 server started SSH to this host |

![Server-side SSH flows from the C2 IP with TCP flags, packet counts and byte counts. Peer addresses are replaced with labels.](/writeups/sidecopy-reverserat-network-hunt/05-ssh-sessions-c2.png)

Two things stand out. First, `peer-01`, `peer-02` and `peer-03` show repeated
flows over roughly 14 to 24 minutes. Second, on 24 Sep at 08:38 the C2 server
opened an SSH connection **to** a Linode-hosted address in India and sent 14
packets.

![Flow detail for the outbound SSH connection from the C2 server (source port 54964) to destination port 22: 14 packets, 2,359 bytes, flags FIN SYN RST PSH ACK.](/writeups/sidecopy-reverserat-network-hunt/06-c2-outbound-ssh.png)

When a server also acts as an SSH client, it can mean someone is working on it
by hand, or that it is used as a hop. That is a guess. It is also a normal
rented server, so these sessions can belong to other tenants who have nothing
to do with the campaign. I cannot link them to SideCopy. They are still the
best peers to check from the endpoint side.

## Finding 4: The rest of what that server does {4. What else it does}

- **A website behind Cloudflare.** 13 Cloudflare addresses connected to the
  server on port 80 in three short bursts (23 Sep 18:10 to 18:31, 24 Sep 23:33
  to 23:43, 25 Sep 20:08 to 20:16). So at least one site on Cloudflare uses
  this server as its origin. [Passive DNS](word:passive-dns) can name it.
- **A host name.** On 25 Sep at 15:15 a DigitalOcean address
  (`64.227.166[.]38`) sent an HTTP request for `hostproger.com` to the server
  (2 packets, 755 bytes). Either a scanner or a real site on this box. A good
  passive DNS pivot.
- **An HTTPS reply.** On 25 Sep at 15:56 the server sent 3,357 bytes from port
  443 to an Indian address (`peer-11`). The request side was not captured, so I
  do not know what was asked.
- **ICMP.** One ICMP flow from the server to an Indian address (`peer-12`) on
  23 Sep.

![Flows to the C2 IP on port 80: the Cloudflare bursts and the 25 Sep request from the DigitalOcean address.](/writeups/sidecopy-reverserat-network-hunt/07-cloudflare-port80.png)

## Finding 5: The 40-byte SYNs on port 52869 {5. The 40-byte SYNs}

12 flows to `185.174.102[.]54` and 3 flows to `45.61.157[.]22` are single
40-byte SYN packets on port 52869. They come from **four addresses of one
Indian ISP**. Three things looked wrong to me.

- **Fixed source ports.** Three hosts reuse the same source port on different
  days (31416, 7429, and 63417 or 63373). Two of them also use the same port
  for both destination IPs. A normal computer takes a fresh source port for
  every connection.
- **No TCP options.** A 40-byte SYN is only the IP and TCP headers. SYNs from
  normal operating systems carry options and are 52 bytes or more. The SYNs on
  ports 445 and 23 in this same data are 52 to 70 bytes. So these 40-byte
  packets look crafted by a tool or a program, not by an OS network stack.
- **Repeated tries.** The same host hits the same destination again and again,
  mostly one to nine hours apart, and once after about 27 hours.

| Host | Flows | Source ports | Destination | First to last seen |
|---|---|---|---|---|
| host-A | 1 | 36694 (1 time) | `185.174.102[.]54` | 28 Sep 22:29 |
| host-B | 5 | 7429 (4 times), 3986 (1 time) | both IPs | 28 Sep 23:47 to 30 Sep 02:43 |
| host-C | 3 | 31416 (3 times) | `185.174.102[.]54` | 29 Sep 04:18 to 30 Sep 09:14 |
| host-D | 6 | 63417 (3 times), 63373 (3 times) | both IPs | 29 Sep 12:08 to 30 Sep 01:30 |

![Flows to port 52869 on both IPs. Subscriber addresses are replaced with stable labels so the repeated source ports per host stay visible; each flow is a 40-byte SYN.](/writeups/sidecopy-reverserat-network-hunt/08-port-52869-syn.png)

Port 52869 is widely used by botnets against Realtek SDK UPnP devices. This
fits infected customer devices, or hosts running scanner or bot software. It
does not match ReverseRAT, which is a Windows implant using port 5863, so I do
not link it to SideCopy. Confidence is **medium to low**, because I only saw
SYN packets.

## Finding 6: `185.174.102[.]54` and background scanning {6. Background scans}

All 17 flows of the second IP are one-way SYN flows from Indian addresses:
port 52869 (12 flows), port 445 (3), port 22 (1 flow, 3 packets) and port 23
(1). No replies, no data. The platform's enrichment names a Ukrainian hosting
provider in Los Angeles (not verified by me). All I can say is that people
tried to connect to it.

The rest of the traffic to `45.61.157[.]22` is ordinary background scanning:
single SYNs on ports 445, 23 and 1433 from Indian ISP addresses, and probes on
ports 22, 80 and 443 from DigitalOcean, Akamai and other hosting IPs. The
first flows in the export are on 23 Sep, the day after the public reports, so
some of them are probably other teams checking the same published indicators.

That last point is worth sitting with. **Once an indicator is public, hits on
it are partly the defenders themselves.** Counting flows to a fresh IOC as
evidence of anything, without looking at who sent them and what they did, is
how you end up with a scary number that means nothing.

## Assessment

| Question | What I saw | My view |
|---|---|---|
| Is a monitored host talking to the ReverseRAT C2? | No flows on port 5863, no TLS details. Only SSH, web and scan traffic | Not supported by the data I have. Low confidence, because visibility is limited |
| Did a monitored client look for the C2 through DNS? | One client, 149 queries, all NXDOMAIN. Looks like a forwarder with scheduled lookups and non-address record types | Interest in the domain is confirmed. Infection is not supported. The client needs to be identified |
| Are the SSH sessions operator access or victim-side tools? | Sessions with data, one outbound SSH. Rented server with possible other tenants | Possible. Cannot be separated from normal use without endpoint details. Good priority |
| Is the port 52869 activity infected devices unrelated to SideCopy? | 40-byte crafted SYNs, fixed source ports, repeated tries, both IPs targeted | Plausible, medium to low confidence. No link to the campaign |
| Is the rest internet noise? | Single-SYN scans, hosting probes, Cloudflare traffic to a site origin | Likely, high confidence |

## What I would do next

**Immediately, no endpoint access needed**

- Alert on any flow to `45.61.157[.]22` and on any traffic on port 5863 from
  monitored networks. This is written as a Sigma rule set:
  [network flows to the SideCopy ReverseRAT C2 address or its exfiltration port](/detections/sidecopy-reverserat-c2-flow/).
  Blocking the IP at the perimeter is worth considering under policy.
- Keep `185.174.102[.]54` on a **watch list only** until it shows up in a
  primary source. Do not block on a secondary summary.
- Alert on any query for `dns.educationportals[.]biz` or `docsportal[.]in`,
  and especially on any successful answer (`NOERROR`), across all customer
  resolvers. The C2 domain part is written as a Sigma rule pair:
  [DNS query or resolution of the SideCopy ReverseRAT C2 domain](/detections/sidecopy-reverserat-c2-domain-dns/).
  `docsportal[.]in` is left out of it until I know whether it is attacker-owned.

**Checks for whoever has endpoint access**

- Ask the owner of `client-A` whether it is a DNS forwarder, a security
  product or a sandbox, and ask for their own query logs to find the machines
  behind the lookups.
- Check whether the resolvers have a block or sinkhole policy for this domain.
  Compare against an outside resolver and passive DNS to separate "blocked"
  from "dead".
- Send the SSH peer list and the four port-52869 hosts to the customers who own
  them. Ask whether SSH to the C2 server is expected, and whether those hosts
  run bot-like software.
- Ask for endpoint checks of the published host indicators: `mshta.exe`
  running an HTA file, a Run key starting `appT.bat`, `startT.hta`,
  `commskl.docx`, `ioluegnt.dll` and the file hash.

**Hunts still open from this report**

- Search `docsportal[.]in` in DNS logs across other customers and ask for web
  proxy logs for the payload URL.
- Search port 5863 across all customers for the last 30 days **without** the
  IPs, in case the C2 address has changed.
- Look further at the Linode host the server connected to, the domains behind
  the Cloudflare site (including `hostproger.com`), and the 40-byte SYN
  pattern.
- Record the sensor clock offsets so timelines across sensors can be matched.

## Indicators

Defanged. Refang before use in a tool, and keep them defanged anywhere they
could be clicked.

```text sidecopy-reverserat-iocs.txt
# SideCopy / TAG-140 ReverseRAT. Sources: Trellix research, The Hacker News (2026-09-22)
# Confirmed in primary sources
domain   dns.educationportals[.]biz
ipv4     45.61.157[.]22          # RouterHosting LLC, AS14956
port     tcp/5863                # exfiltration channel
url      docsportal[.]in/public/reps/com/161.php   # payload URL
file     ioluegnt.dll            # SHA-256 begins cceee5c9 (full hash: see Trellix)
file     startT.hta
file     appT.bat                # Run key value
file     commskl.docx
behavior mshta.exe executing an HTA file, started from a Run key

# Watch list only, NOT confirmed in a primary source
ipv4     185.174.102[.]54
```

The hash is shown as a prefix only. I am not going to paste a partial hash
into a block people will copy into a blocklist. Take the full value from the
Trellix report.

## Who else touched the indicators {Who else showed up}

For completeness, here is every peer I saw, grouped by what it was. The
addresses are left out on purpose: the monitored-side ones are customer or
subscriber hosts, and the rest are scanners that change daily and make poor
indicators.

| Category | Peers | What it was |
|---|---|---|
| SSH (port 22) | 11 | Sessions to the C2 server, plus its one outbound connection (Finding 3) |
| Port 52869 | 4 | The 40-byte SYN pattern (Finding 5) |
| Single SYN | 12 | One SYN each on ports 445, 23, 1433 or 22 |
| Cloudflare | 13 | Port 80 traffic to the website origin |
| Hosting provider | 14 | Cloud and VPS addresses, mostly one-off probes |
| HTTPS or other | 2 | One HTTPS reply, one unexplained flow on 443 |
| ICMP | 1 | A single ICMP flow from the server |

57 unique peers in total. Two of them hit both IPs, which is why this is not
50 plus 9.

## Final word

I went into this expecting a binary answer, and the data would not give me
one. What it gave me was three things that looked like leads, and a method for
telling them apart: ask what the *behaviour* is, not just whether the
*indicator* matched.

- The DNS client matched the domain, but the record types, the timing and the
  fixed ports said "automation", not "infection".
- The SSH sessions matched the IP, but a rented server has other tenants.
- The 40-byte SYNs hit both IPs, but they were a botnet pattern that had
  nothing to do with the campaign.

A match is where the work starts, not where it ends. And a missing match is
only worth something if you are honest about what your telemetry could never
have shown you in the first place. I could not see TLS, endpoints or the
machines behind a resolver, and I said so in every section where it mattered.

> Customer names, sensor and resolver names, internal tooling, and all
> monitored-side IP addresses in this post have been removed or replaced with
> labels. The screenshots are not raw captures: I re-rendered them in a neutral
> layout from the original exports so they show the data and not the tool.
> Every value, count and timestamp is carried over unchanged, and the charts
> are rebuilt from the original bar positions. Only the layout, column names
> and identifying fields differ. The
> published indicators (the C2 IP, domain, port and file names) are public and
> come from the primary reports. The data window is 23 to 30 September 2026,
> so treat every count as a snapshot of that week.

## References

- The Hacker News, *SideCopy Broadens India Targeting to Academia With
  ReverseRAT Spear-Phishing*, 22 September 2026.
  `thehackernews.com/2026/09/sidecopy-broadens-india-targeting-to.html`
- Trellix Research, *SideCopy Threat Intel: MSHTA-driven Execution and RAT
  Deployment*.
  `trellix.com/blogs/research/sidecopy-threat-intel-mshta-execution-rat-deployment/`
