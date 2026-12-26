---
title: 'Suspicious Remote Service Installation (PsExec-Style Lateral Movement)'
seoTitle: 'PsExec-Style Remote Service Install'
ruleId: 'ZPX-D014'
date: '2026-08-21'
techniques: ['T1021.002']
platform: 'Windows Server / Active Directory'
logsource: 'Windows System Event Log · EventID 7045'
severity: 'high'
status: 'test'
tags: ['psexec', 'lateral-movement', 'active-directory', 'service-creation']
writeup: 'ad-killchain-lab'
excerpt: 'PsExec and its lookalikes all land on the same primitive: drop a binary over ADMIN$, register it as a service, run it. That install gets logged whether the tool hides anything else or not.'
---

## Why this fires

PsExec and its lookalikes — CrackMapExec's SMB execution, Impacket's
`psexec.py`, plenty of lateral-movement modules — all land on the same
primitive in the end: drop a binary over `ADMIN$`, register it as a service
through the Service Control Manager, start it, let it run, clean up after.
The service install itself gets logged whether the tool bothers to hide
anything else or not. Random-looking service names and anything executing
straight out of `ADMIN$` are the two easiest tells — most legitimate remote
admin tooling in a given environment settles into a small, boring, known set
of service names, so anything outside it is worth a look.

Fourth rule in the [KillChainSigma](https://github.com/zephryxsec/KillChainSigma)
pack. [The writeup](/writeups/ad-killchain-lab/) covers where this sits
relative to the WMI-based alternative (rule 5) and why both are worth
having.

## The rule

```yaml remote-service-creation.yml
title: Suspicious Remote Service Installation (PsExec-Style Lateral Movement)
id: 9c8a11b9-4de1-41d5-80ce-7af113e804af
status: test
description: |
  PsExec and its lookalikes (CrackMapExec's smb execution, Impacket's
  psexec.py, plenty of C2 lateral-movement modules) all land on the same
  primitive in the end: drop a binary over ADMIN$, register it as a service
  through the Service Control Manager, start it, let it run, clean up after.
  The service install itself gets logged whether the tool bothers to hide
  anything else or not. Random-looking service names and anything executing
  straight out of ADMIN$ are the two easiest tells - most legitimate remote
  admin tooling in a given environment settles into a small, boring, known
  set of service names, so anything outside it is worth a look.
author: Zephryx
date: 2026-08-21
references:
  - https://attack.mitre.org/techniques/T1021/002/
logsource:
  product: windows
  service: system
detection:
  selection:
    EventID: 7045
  # Event 7045 calls this field ImagePath. ServiceFileName is the name in 4697.
  suspicious_path:
    ImagePath|contains: '\ADMIN$\'
  suspicious_name:
    ServiceName|contains:
      - 'PSEXESVC'
      - 'PAExec'
      - 'RemCom'
      - 'csexec'
  suspicious_smbexec:
    ImagePath|contains|all:
      - '%COMSPEC%'
      - '/c'
  condition: selection and (suspicious_path or suspicious_name or suspicious_smbexec)
falsepositives:
  - Your own IT team's actual PsExec usage, SCCM package delivery, and similar legitimate remote-admin tooling. Build the known-good service name list for your environment first, this rule is only as good as that exclusion list.
level: high
tags:
  - attack.lateral_movement
  - attack.execution
  - attack.t1021.002
```

## What this rule matches, and what it does not

An earlier version of this rule matched the service name `PSEXEC`. The stock
PsExec service is called `PSEXESVC`, which does not contain that string, so the
rule would not have fired on the tool it is named after. It now matches the
real names: `PSEXESVC`, `PAExec`, `RemCom` and `csexec`.

It also looked for the service path in `ServiceFileName`. That is the field name
in Security event 4697. Event 7045, the one this rule reads, calls it
`ImagePath`, so the path and command-line checks could never match. They use
`ImagePath` now.

Three limits you should know before trusting a quiet result:

- **The `ADMIN$` path branch is narrow.** Windows usually records the service
  binary as a local path such as `%SystemRoot%\name.exe`, not the UNC path, so
  `\ADMIN$\` only matches tools that register it that way.
- **The `%COMSPEC%` branch targets smbexec-style tools**, which run a command
  line through the service instead of dropping a binary. It matched one public
  recording with that shape (`System_7045_namedpipe_privesc.evtx` in
  [EVTX-ATTACK-SAMPLES](https://github.com/sbousseaden/EVTX-ATTACK-SAMPLES)),
  made by a different tool. It has not been checked against smbexec itself.
- **Renamed or random service names are not matched.** That includes Impacket's
  `psexec.py`: by default it makes up a four-letter service name and records the
  path as `%systemroot%\` plus a random eight-letter `.exe`, so no branch of
  this rule matches it. In the same public collection, three remotely created
  services with made-up names are missed too. Build the known-good service list
  for your environment and alert on what falls outside it if you need that
  coverage.
