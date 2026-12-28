---
title: 'Kerberoasting - RC4 Service Ticket Requests'
seoTitle: 'Kerberoasting: RC4 Ticket Requests'
ruleId: 'ZPX-D011'
date: '2026-08-21'
techniques: ['T1558.003']
platform: 'Windows Server / Active Directory'
logsource: 'Windows Security Event Log · EventID 4769'
severity: 'high'
status: 'test'
tags: ['kerberoasting', 'active-directory', 'credential-access', 'kerberos']
writeup: 'ad-killchain-lab'
section: 'kerberoasting'
excerpt: 'One RC4 service ticket can be all a Kerberoasting attacker needs, so every one raises a medium alert. One account asking for five or more services in five minutes raises a high one.'
---

## Why this fires

Rubeus, PowerView, and pretty much every other Kerberoasting tool land on
the same primitive: enumerate every account with an SPN, then request a
service ticket for each one with RC4 encryption specifically. AES tickets
are useless offline unless the account's password is already weak — RC4 is
what actually gets cracked.

A careful attacker asks for one ticket, for the one account worth cracking. So
every RC4 ticket for a service that runs under a user account raises a medium
alert. When one account asks for five or more different services inside five
minutes, that is a tool working through every SPN in the domain, and the alert
is high.

**Before you turn it on**, list the services in your domain that still need RC4
and put them in `filter_known_rc4_services`. `svc-legacy-example` is only a
placeholder. If your list is long, fix those services first, or the rule will be
noisy.

This is the first rule from the [KillChainSigma](https://github.com/zephryxsec/KillChainSigma)
pack — the full chain and how each stage was tested is in
[the writeup this came from](/writeups/ad-killchain-lab/).

## The rule

This is two Sigma documents: the base detection, which alerts on one ticket, then a
correlation rule that raises a high alert when one account asks for five or more services
in five minutes. Both convert with pySigma 2.5.0 and its Splunk backend. I have not run
the Splunk version inside Splunk.

```yaml kerberoasting.yml
title: Kerberoasting - RC4 Service Ticket for a User-Run Service
id: 98dcacfc-722e-4a54-a53c-af3d39ed3b50
status: test
description: |
  Rubeus, PowerView and pretty much every other Kerberoasting tool work the same
  way under the hood: pull every account with an SPN from AD, then request a
  service ticket for each one with RC4 encryption specifically (AES tickets
  are useless offline unless the account's password is already weak, RC4 is
  what you actually want to crack).

  This rule alerts on every single RC4 ticket for a service that runs under a
  user account, because a careful attacker only asks for one. The second rule in
  this file raises the level when one account collects several. Before you turn it
  on, list the services in your domain that really still need RC4 and put them in
  filter_known_rc4_services. If that list is long, fix the services first, or this
  rule will be noisy. An attacker who asks for AES tickets gets past both rules.
author: Zephryx
date: 2026-08-21
modified: 2026-12-28
references:
  - https://attack.mitre.org/techniques/T1558/003/
  - https://github.com/GhostPack/Rubeus
logsource:
  product: windows
  service: security
  definition: 'Requires "Audit Kerberos Service Ticket Operations" success auditing enabled on every DC. Off by default on most builds - check this before you trust the "no hits" result.'
detection:
  selection:
    EventID: 4769
    TicketEncryptionType:
      - '0x17'
      - '0x18'
    Status: '0x0'
  filter_machine_accounts:
    ServiceName|endswith: '$'
  filter_krbtgt:
    ServiceName: krbtgt
  # Replace this placeholder with your own services that still need RC4.
  filter_known_rc4_services:
    ServiceName: 'svc-legacy-example'
  condition: selection and not 1 of filter_*
fields:
  - TargetUserName
  - ServiceName
  - IpAddress
falsepositives:
  - Old services that still only support RC4. List them in filter_known_rc4_services.
  - A scheduled key/keytab rotation script that touches every SPN in one pass
  - Vulnerability scanners or AD health-check tools that enumerate SPNs as part of their run
  - Legit but sloppy service accounts used to run several different services under one identity
level: medium
tags:
  - attack.credential_access
  - attack.t1558.003
---
title: Kerberoasting - Five or More RC4 Services From One Account in 5 Minutes
id: c9d9c417-dc1c-4e57-a9a1-71d8f5f75cc3
status: test
description: |
  Aggregation layer on top of the base Kerberoasting rule (98dcacfc-722e-4a54-a53c-af3d39ed3b50).
  One account collecting RC4 tickets for five or more different services inside
  five minutes is a tool working through every SPN in the domain, not a workday.
  Counts distinct ServiceName values, not raw events, so one ticket renewed
  repeatedly cannot trip it.

  The limit was eight. It is five because a recorded attack (PurpleSharp, in OTRF
  Security-Datasets) took tickets for exactly five services and got past it.

  "generate: true" matters. Without it, Sigma does not raise the single-ticket rule
  on its own once a counting rule uses it, so an attacker who asks for one ticket is
  never reported.
author: Zephryx
date: 2026-08-21
modified: 2026-12-28
references:
  - https://attack.mitre.org/techniques/T1558/003/
correlation:
  type: value_count
  rules:
    - 98dcacfc-722e-4a54-a53c-af3d39ed3b50
  generate: true
  group-by:
    - TargetUserName
  timespan: 5m
  condition:
    field: ServiceName
    gte: 5
level: high
falsepositives:
  - A scheduled key/keytab rotation script that touches every SPN in one pass
  - Vulnerability scanners or AD health-check tools that enumerate SPNs as part of their run
  - Legit but sloppy service accounts used to run several different services under one identity
tags:
  - attack.credential_access
  - attack.t1558.003
```

## Distinct services, successful requests only

The correlation uses `value_count` on `ServiceName`, not `event_count`. An account
renewing one service ticket five times in five minutes is not a Kerberoast, so five
different SPNs are required. The base rule also requires `Status: 0x0`, so failed
requests (unknown SPN, typos) do not count.

## What changed on 28 December 2026

The first version of this rule waited for eight services and said nothing before that.
Two recorded attacks got past it:

- One attacker asked for **a single ticket**. The rule saw it and stayed silent. In Sigma,
  a rule that a correlation counts does not alert by itself unless the correlation says
  `generate: true`. Now it does.
- Another ran PurpleSharp, a tool that plays Active Directory attacks, and took tickets
  for **exactly five services** in about a second. So the limit went from eight to five.

## Tested on, and what still gets past

- **Fires on** `ID4769-Kerberoast ticket with low encryption.evtx` from
  [EVTX-to-MITRE-Attack](https://github.com/mdecrevoisier/EVTX-to-MITRE-Attack) (one
  ticket, medium alert) and `purplesharp_ad_playbook_I.zip` from
  [OTRF Security-Datasets](https://github.com/OTRF/Security-Datasets) (five tickets, both
  alerts).
- **Misses** an attacker who asks for AES tickets. Those are much slower to crack, but a
  weak password still falls.
- **Not measured:** false alarms in a network that still uses RC4. The only RC4 tickets
  for user-run services in the recordings were the attacks.
