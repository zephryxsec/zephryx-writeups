---
title: 'Kerberoasting - Bulk RC4 Service Ticket Requests'
seoTitle: 'Kerberoasting: Bulk RC4 Ticket Requests'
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
excerpt: 'A single account requesting eight or more service tickets encrypted with RC4 in a five-minute window is not a normal workday — it is a Kerberoasting tool working through every SPN in the domain.'
---

## Why this fires

Rubeus, PowerView, and pretty much every other Kerberoasting tool land on
the same primitive: enumerate every account with an SPN, then request a
service ticket for each one with RC4 encryption specifically. AES tickets
are useless offline unless the account's password is already weak — RC4 is
what actually gets cracked. A real user touches maybe one or two SPNs a day
as a side effect of normal work. A single account requesting eight or more
distinct service tickets in RC4 inside a few minutes is a tool working through
every SPN in the domain, not a workday.

This is the first rule from the [KillChainSigma](https://github.com/zephryxsec/KillChainSigma)
pack — the full chain and how each stage was tested is in
[the writeup this came from](/writeups/ad-killchain-lab/).

## The rule

This is two Sigma documents: the base detection, then a correlation rule that turns eight
or more of its matches from one account in five minutes into the actual alert. The old
single-document version used `| count(ServiceName) by TargetUserName > 8` in the
`condition` line — the deprecated pipe-aggregation syntax pySigma refuses to compile.
Correlations are the current, supported replacement; verified against pySigma 2.4.0 and
its Splunk backend before publishing.

```yaml kerberoasting.yml
title: Kerberoasting - Bulk RC4 Service Ticket Requests
id: 98dcacfc-722e-4a54-a53c-af3d39ed3b50
status: test
description: |
  Rubeus, PowerView and pretty much every other Kerberoasting tool work the same
  way under the hood: pull every account with an SPN from AD, then request a
  service ticket for each one with RC4 encryption specifically (AES tickets
  are useless offline unless the account's password is already weak, RC4 is
  what you actually want to crack). A real user touches maybe one or two SPNs
  a day as a side effect of normal work. A single account requesting eight or
  more distinct service tickets in RC4 within a few minutes is not normal
  work, it's a tool working through every SPN in the domain.
author: Zephryx
date: 2026-08-21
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
    TicketEncryptionType: '0x17'
    Status: '0x0'
  filter_machine_accounts:
    ServiceName|endswith: '$'
  filter_krbtgt:
    ServiceName: krbtgt
  condition: selection and not 1 of filter_*
fields:
  - TargetUserName
  - ServiceName
  - IpAddress
falsepositives:
  - A scheduled key/keytab rotation script that touches every SPN in one pass
  - Vulnerability scanners or AD health-check tools that enumerate SPNs as part of their run
  - Legit but sloppy service accounts used to run several different services under one identity
level: medium
tags:
  - attack.credential_access
  - attack.t1558.003
---
title: Kerberoasting - Eight or More RC4 Tickets From One Account in 5 Minutes
id: c9d9c417-dc1c-4e57-a9a1-71d8f5f75cc3
status: test
description: |
  Aggregation layer on top of the base Kerberoasting rule (98dcacfc-722e-4a54-a53c-af3d39ed3b50).
  A single RC4 service-ticket request happens during normal work; eight or more distinct
  requests from the same account inside a five-minute window is a tool working through
  every SPN in the domain, not a workday. Counts distinct ServiceName values, not raw events, so one service ticket renewed repeatedly cannot trip it. Replaces this rule's old `| count() by field > 8`
  condition, which is deprecated pipe-aggregation syntax that pySigma refuses to compile —
  this correlation rule is the current, supported way to express the same threshold.
author: Zephryx
date: 2026-08-21
references:
  - https://attack.mitre.org/techniques/T1558/003/
correlation:
  type: value_count
  rules:
    - 98dcacfc-722e-4a54-a53c-af3d39ed3b50
  group-by:
    - TargetUserName
  timespan: 5m
  condition:
    field: ServiceName
    gte: 8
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

The correlation originally used `event_count`, which counts events. The rule's
own description says "eight or more *distinct* tickets", and an account renewing
one service ticket eight times in five minutes is not a Kerberoast. It now uses
`value_count` on `ServiceName`, so eight different SPNs are required. The base
rule also requires `Status: 0x0`, so failed requests (unknown SPN, typos) do not
count towards the threshold.
