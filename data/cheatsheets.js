/* Illustrative Lab — v2.0 Printable Cheat Sheets (18 cards, zero PII, RFC 5737 synthetic IPs) */
window.STUDIO_CHEATSHEETS = [
{ id: 1, cat: "Signaling", icon: "📞", tab: "Lavender", title: "SIP Dialogs & Response Codes",
  points: [
    "Dialog = Call-ID + local tag + remote tag. A B2BUA terminates TWO independent dialogs (carrier leg A, agent leg B).",
    "Early offer = SDP in INVITE; delayed offer = offerless INVITE, SDP in 200 OK, answer in ACK.",
    "CANCEL aborts a pending INVITE (final 487); BYE ends a confirmed dialog.",
    "Missing ACK → retransmits → dialog torn down after Timer H (64·T1 = 32 s)."
  ],
  table: [["100","Trying"],["180","Ringing"],["183","Session Progress (early media)"],["200","OK"],["401/407","Auth required (UAS / proxy)"],["403","Forbidden (policy / auth)"],["404","Not Found"],["408","Request Timeout (Timer B)"],["480","Temporarily Unavailable"],["486","Busy Here"],["487","Request Terminated (after CANCEL)"],["488","Not Acceptable Here (SDP/codec)"],["500","Server Internal Error"],["503","Service Unavailable → route advance"]],
  say: "“Signaling green does not prove media. I confirm the dialog, then trace RTP direction by direction.”" },
{ id: 2, cat: "Signaling", icon: "🎚️", tab: "Lavender", title: "SDP & Codec Negotiation",
  points: [
    "c= line = media IP; m=audio <port> RTP/AVP <payload types>; a=rtpmap maps PT → codec.",
    "PT 0 = PCMU/8000, PT 8 = PCMA/8000, PT 101 (dynamic) = telephone-event (RFC 4733 DTMF).",
    "Direction attributes: a=sendrecv (default), sendonly, recvonly, inactive.",
    "Offer/answer (RFC 3264): answerer picks from offered codecs; no common codec → 488.",
    "NAT symptom: c= carries a private RFC 1918 address → far end sends RTP to an unreachable IP."
  ],
  say: "“I read c=, m= and the direction attribute before touching anything else.”" },
{ id: 3, cat: "Media", icon: "🔇", tab: "Rose", title: "One-Way Audio Triage Tree",
  points: [
    "1. Is the SIP dialog confirmed (200 OK + ACK)? If no → signaling problem first.",
    "2. Read SDP: correct c=/m= port, sendrecv, codec agreed?",
    "3. Capture at the carrier edge (A): is return RTP leaving the carrier?",
    "4. Capture at the public ingress VIP pre-DNAT (B): does return RTP arrive on the wire? Check ingress drop counters.",
    "5. Capture at the internal relay post-DNAT (C): does it arrive? If B has it and C has 0 → drop before/at DNAT.",
    "6. Check the agent leg (D): WebRTC/DTLS-SRTP, TURN relay.",
    "Lab incident 02:00: A TX 1,480 · B sees 1,480 but nft ingress drop +1,480 · C RX 0 · D RX 0 → stale ingress ACL."
  ],
  say: "“Never restart the SBC first. Find the FIRST hop where return RTP disappears.”" },
{ id: 4, cat: "Media", icon: "🛡️", tab: "Rose", title: "SBC & SIP Gateway Playbook",
  points: [
    "SBC roles: topology hiding, SIP normalization, transcoding, TLS/SRTP termination, DoS protection, call admission.",
    "Gateway = TDM/PRI ↔ SIP conversion; SBC = SIP ↔ SIP border control.",
    "Hybrid trunk: Enterprise PBX → Enterprise SBC → SIP trunk (TLS) → Cloud Voice Connector → Amazon Connect.",
    "Check: OPTIONS keepalives, registration state, codec lists per trunk, media anchoring vs media bypass.",
    "Failover: primary/secondary trunk groups, DNS SRV priority/weight, response-based route advance on 5xx/timeouts."
  ],
  say: "“I separate the signaling border from the media anchor, then test each trunk leg independently.”" },
{ id: 5, cat: "Cloud", icon: "☁️", tab: "Sky", title: "Amazon Connect Architecture",
  points: [
    "Instance → phone numbers → flows (contact flows) → queues → routing profiles → agents.",
    "Flows orchestrate IVR: prompts, DTMF/Lex input, Lambda data dips, set queue, transfer, disconnect.",
    "Media: agents use the browser softphone (WebRTC) or an external desk phone.",
    "Integrations: Lambda (data dips), Kinesis (CTR/agent events), S3 (recordings, exported reports), Lex (bots).",
    "Ops: CloudWatch metrics/logs, contact trace records (CTRs), contact flow logs, quotas (concurrent calls, calls/sec)."
  ],
  say: "“I design flows as testable paths: every branch ends in a known Pass, Partial or Fail outcome.”" },
{ id: 6, cat: "Cloud", icon: "🔗", tab: "Sky", title: "Chime Voice Connector & PSTN Audio",
  points: [
    "Amazon Chime SDK Voice Connector = SIP trunking between on-prem/carrier SIP and AWS.",
    "Supports SIP over UDP/TCP and TLS, media over RTP or SRTP, origination (inbound) and termination (outbound) routes.",
    "Termination routes → on-prem SBCs by priority/weight for failover.",
    "Hybrid pattern: keep enterprise SBC, point trunk to Voice Connector, route to Amazon Connect via external voice transfer patterns.",
    "Troubleshoot: SIP responses in Voice Connector logs/metrics, TLS handshake, codec match, SRTP mode mismatch."
  ],
  say: "“I verify origination and termination separately, and I confirm TLS and SRTP settings match on both ends.”" },
{ id: 7, cat: "Network", icon: "🌐", tab: "Mint", title: "Direct Connect, TGW & BGP Failover",
  points: [
    "Direct Connect = private dedicated link to AWS; redundant connections in separate locations for resilience.",
    "Transit Gateway connects VPCs and on-prem over DX gateway / Site-to-Site VPN.",
    "BGP-4 FSM: Idle → Connect → Active → OpenSent → OpenConfirm → Established.",
    "Best path: highest LOCAL_PREF → shortest AS_PATH → lowest MED … (know the first three).",
    "BFD detects link loss fast: e.g. 300 ms × 3 = 900 ms detection, then BGP reconverges.",
    "Graceful maintenance: RFC 8326 graceful shutdown community lowers preference before draining."
  ],
  say: "“I fail over on purpose in a GameDay, measure reconvergence, and never drain a region for a media-only fault.”" },
{ id: 8, cat: "Security", icon: "🔐", tab: "Butter", title: "TLS/SRTP & Certificate Rotation",
  points: [
    "TLS protects SIP signaling (tcp/5061); SRTP protects media. TLS ≠ SRTP — one can be fine while the other fails.",
    "WebRTC uses DTLS-SRTP for media keys.",
    "Rotation without drops: pre-stage new cert + chain and trusted CAs on both ends → graceful reload (no daemon restart) → canary test → monitor handshake failures → retire old cert.",
    "Verify: openssl s_client -connect host:5061 -servername … ; openssl x509 -noout -dates -issuer.",
    "Watch expiry windows, intermediate chain completeness, hostname/SAN match, clock skew."
  ],
  say: "“I rotate with overlap: trust the new CA before presenting the new certificate.”" },
{ id: 9, cat: "Compliance", icon: "✅", tab: "Butter", title: "STIR/SHAKEN & Carrier Compliance",
  points: [
    "STIR/SHAKEN cryptographically signs caller ID to fight spoofing; Identity header carries a PASSporT.",
    "Attestation: A = full (carrier knows customer + right to use number); B = partial (knows customer, not number right); C = gateway (origin unknown).",
    "Verification failures show as verstat results; analytics may label calls.",
    "Ops angle: sudden drops in answer rates or 'Spam Likely' labels → check attestation level and signing certificates with the carrier."
  ],
  say: "“Caller ID trust is a carrier-chain property; I ask which hop signed and at what attestation.”" },
{ id: 10, cat: "Compliance", icon: "🔁", tab: "Butter", title: "LNP / DID Porting & Toll-Free RespOrg",
  points: [
    "LNP lets a customer keep a number when changing carriers. NPAC coordinates; LRN identifies the serving switch.",
    "Porting needs matching customer records (name, address, account number), LOA, and CSR validation.",
    "Toll-free numbers are managed by a RespOrg (Responsible Organization) in the SMS/800 database.",
    "Outage pattern: calls to ported DIDs fail or route to old carrier → check port activation time, LRN routing, and carrier translations.",
    "Rollback plan: know the old carrier routing and escalation contacts before the port window."
  ],
  say: "“For porting incidents I confirm where the number is supposed to route now, then test from multiple originating carriers.”" },
{ id: 11, cat: "Media", icon: "⏺️", tab: "Rose", title: "SIPREC & Call Recording",
  points: [
    "SIPREC (RFC 7866): Session Recording Client (SRC, e.g. SBC) sends a recording session to a Session Recording Server (SRS).",
    "Recording session carries metadata (XML) describing participants and streams.",
    "Amazon Connect stores recordings in S3 when recording is enabled in the flow (agent/customer audio options).",
    "Troubleshoot missing recordings: recording block in flow, S3 bucket/permissions, KMS key access, retention rules.",
    "Compliance: consent announcements, encryption at rest, access logging."
  ],
  say: "“Missing recording ≠ missing call. I trace the recording path separately from the media path.”" },
{ id: 12, cat: "Linux", icon: "🐧", tab: "Peach", title: "Linux tcpdump & sngrep Quick-Ref",
  points: [
    "tcpdump -ni any 'port 5060 or port 5061' -w /var/tmp/sip.pcap",
    "tcpdump -ni eth0 'udp and host 203.0.113.20' -c 200",
    "Bounded ring buffer: tcpdump -ni any -C 10 -W 4 -w /var/tmp/ring.pcap (4 × 10 MB files)",
    "Read back: tcpdump -nr file.pcap 'udp portrange 16384-32767'",
    "sngrep: sngrep -d any port 5060 or port 5061 ; offline: sngrep -I file.pcap ; filter with F, ladder view per dialog.",
    "Always capture on the RIGHT interface and confirm kernel drop counters (tcpdump prints 'packets dropped by kernel')."
  ],
  say: "“An empty capture proves nothing until I verify the interface, the BPF filter and the kernel drop counter.”" },
{ id: 13, cat: "Linux", icon: "🦈", tab: "Peach", title: "Wireshark VoIP Display Filters",
  points: [
    "sip · sip.Method == \"INVITE\" · sip.Status-Code >= 400 · sip.Call-ID == \"…\"",
    "sdp · rtp · rtcp · rtcp.ssrc",
    "udp.port == 40000 · udp.portrange >= 16384 && udp.portrange <= 32767",
    "tls.handshake.type == 1 (ClientHello) · tls.alert_message",
    "stun · dtls",
    "Telephony → VoIP Calls → Flow Sequence; Telephony → RTP → RTP Streams → analyze loss, jitter, delta.",
    "Decode As → RTP when dynamic ports are used."
  ],
  say: "“I use the ladder diagram to see signaling, then RTP stream analysis to prove media direction and loss.”" },
{ id: 14, cat: "Linux", icon: "🧰", tab: "Peach", title: "Linux ss, conntrack, strace & systemd",
  points: [
    "ss -lunp (UDP listeners + process) · ss -ltnp (TCP) · ss -tan state established '( dport = :5061 )'",
    "conntrack -L -p udp | grep 40000 ; conntrack -S (stats)",
    "nft list chain inet filter ingress (look for drop counters climbing)",
    "systemctl status media-relay · journalctl -u media-relay --since '10m ago' --no-pager",
    "strace -f -p <PID> -e trace=network,desc -tt (attach briefly; it slows the process)",
    "ip route get 203.0.113.20 · ip -s link (interface errors/drops)"
  ],
  say: "“Sockets, firewall counters and service logs together tell me whether packets were received, dropped or never sent.”" },
{ id: 15, cat: "Cloud", icon: "📊", tab: "Sky", title: "CloudWatch Metrics & Lambda Triage",
  points: [
    "Amazon Connect publishes metrics to CloudWatch (e.g. ConcurrentCalls, CallsBreachingConcurrencyQuota, MissedCalls, ThrottledCalls, ToInstancePacketLossRate).",
    "Contact flow logs → CloudWatch Logs; query with Logs Insights for error branches.",
    "Lambda: check Invocations, Errors, Throttles, Duration; timeouts in a flow cause error branches.",
    "Blind spot: signaling health probes (SIP OPTIONS) can be GREEN while directional RTP is failing — add directional media metrics.",
    "Alarms: set on error rates and concurrency, not only on availability."
  ],
  say: "“I ask what each green dashboard actually measures before I trust it.”" },
{ id: 16, cat: "Operations", icon: "🚨", tab: "Lavender", title: "Sev-1 Bridge & COE / 5-Whys Template",
  points: [
    "Bridge roles: Incident Commander, Tech leads per domain, Scribe, Communications lead.",
    "Cadence: state impact + scope → current hypothesis → next action + owner + time → update interval.",
    "Mitigate first (restore customers), then root-cause.",
    "COE: What happened · Customer impact · Timeline · 5 Whys · Root cause · Actions (owner + date) · Lessons.",
    "5 Whys example: Audio one-way → return RTP missing at relay → dropped at ingress → stale ACL from change → change lacked post-check of media counters → add automated media verification to change plan."
  ],
  say: "“On a bridge I communicate impact, hypothesis, next step and time — every update.”" },
{ id: 17, cat: "Interview", icon: "⭐", tab: "Mint", title: "Amazon STAR Behavioral Matrix",
  points: [
    "S — Situation (~15%): one or two sentences of context.",
    "T — Task (~10%): what YOU were responsible for.",
    "A — Action (~60%): what I did, step by step, with commands, data and decisions. Say “I”, not “we”.",
    "R — Result (~15%): measurable outcome + what I changed to prevent recurrence (COE).",
    "Map stories: Customer Obsession · Ownership · Dive Deep · Bias for Action · Insist on the Highest Standards · Deliver Results.",
    "Expect follow-ups: “Why?” “What data?” “What would you do differently?”"
  ],
  say: "“I spend most of my answer on Actions, with specifics, and close with a measurable Result and prevention.”" },
{ id: 18, cat: "Interview", icon: "⏱️", tab: "Mint", title: "60-Second Pre-Interview Checklist",
  points: [
    "☐ Water, charger, quiet room, stable connection, camera and mic tested.",
    "☐ Resume and job description open; 6 STAR stories ready (one per Leadership Principle).",
    "☐ Recall the one-way-audio triage order: dialog → SDP → A → B → C → D.",
    "☐ Recall SIP codes 183 / 408 / 487 / 488 / 503 and Timer H = 32 s.",
    "☐ Recall TLS ≠ SRTP; cert rotation with overlap; BFD 300 ms × 3 = 900 ms.",
    "☐ Structure answers: clarify → assume → reason → verify → prevent.",
    "☐ Prepare 2 questions to ask the interviewer."
  ],
  say: "“Breathe. Clarify the question. Think aloud. Verify before concluding.”" }
];
window.STUDIO_CHEATSHEET_CATEGORIES = ["All", "Signaling", "Media", "Cloud", "Network", "Security", "Compliance", "Linux", "Operations", "Interview"];
