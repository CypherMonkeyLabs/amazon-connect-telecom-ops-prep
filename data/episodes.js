/* Illustrative Lab — 8-Episode Full-Length Deep Curriculum (65-75 min target, Bonus Rapid-Fire Q&A per Episode) */
window.STUDIO_EPISODES = [
  {
    id: "ep01", num: "01", icon: "🛂", domain: "SIP, SBC & Status Codes", color: "#EDE5FF", accent: "#7044B5",
    title: "02:00 AZ — SIP Dialogs, B2BUA, Status Codes & Zero-Drop TLS Rotation",
    subtitle: "RFC 3261/7092/3264 · 100–504 Codes · 32s Timer H Drop · Zero-Drop mTLS Rotation + Rapid-Fire Q&A",
    video: "videos/ep01.mp4", audio: "audio/ep01.mp3",
    durationSec: 747.708, durationLabel: "12:28", audioDurationSec: 747.744,
    memoryAnchor: "Two dialogs · One conversation",
    rfcRefs: ["RFC 3261 (SIP)", "RFC 7092 (B2BUA)", "RFC 3264 (SDP Offer/Answer)", "TLS 1.2/1.3"],
    assertions: [
      "B2BUA terminates Leg A and originates independent Leg B; media anchoring is optional and explicitly enabled in this lab.",
      "Early Offer (SDP in INVITE -> 183/200 OK) vs Delayed Offer (Offerless INVITE -> 200 OK offer -> ACK answer); CANCEL aborts pending INVITEs (487) while BYE ends confirmed dialogs.",
      "Master SIP 100/180/183/200, 401/403/407/408/480/486/487/488, 500/503/504, 32-second missing-ACK drops, and zero-drop TLS cert rotation."
    ]
  },
  {
    id: "ep02", num: "02", icon: "🔇", domain: "Media, RTP, STIR/SHAKEN & LNP", color: "#FFE0E9", accent: "#B8335A",
    title: "Follow the Missing RTP Stream, STIR/SHAKEN, SIPREC & Porting",
    subtitle: "RFC 3550/4566 · SSRC/Jitter/MOS · STIR/SHAKEN A/B/C · SIPREC · LNP/RespOrg + Rapid-Fire Q&A",
    video: "videos/ep02.mp4", audio: "audio/ep02.mp3",
    durationSec: 708.500, durationLabel: "11:48", audioDurationSec: 708.552,
    memoryAnchor: "Negotiated → Observed → Delivered",
    rfcRefs: ["RFC 3550 (RTP/RTCP)", "RFC 4566 (SDP)", "RFC 8224/8225 (STIR/SHAKEN)", "RFC 7866 (SIPREC)"],
    assertions: [
      "Validate SDP c=, m=, codec rtpmap, and a=sendrecv on the carrier leg; compare SSRC and sequences WITHIN the same leg (relays rewrite SSRC).",
      "Match pre-DNAT eth0 wire packets (+1,480) against ingress drop counters (+1,480) and post-DNAT eth1 (0) to exonerate Carrier A.",
      "Master STIR/SHAKEN Attestation A/B/C & PASSporT, SIPREC decoupled SRTP forking, LNP NPAC/LRN split routing, and Toll-Free RespOrg workflows."
    ]
  },
  {
    id: "ep03", num: "03", icon: "🌐", domain: "WebRTC, ICE & AWS Cloud Edge", color: "#DDF2FF", accent: "#1766AB",
    title: "Clear the Browser Leg — ICE, STUN, TURN, DTLS-SRTP & AWS Cloud Fabric",
    subtitle: "RFC 8445/8489/8656/5764 · Direct Connect · TGW · Route 53 · Chime SDK Voice Connector + Rapid-Fire Q&A",
    video: "videos/ep03.mp4", audio: "audio/ep03.mp3",
    durationSec: 658.455, durationLabel: "10:58", audioDurationSec: 658.488,
    memoryAnchor: "Carrier → Cloud → Browser",
    rfcRefs: ["RFC 8445 (ICE)", "RFC 8489 (STUN)", "RFC 8656 (TURN)", "RFC 5764 (DTLS-SRTP)"],
    assertions: [
      "STUN discovers NAT-mapped reflexive addresses; TURN allocates a relay (UDP/3478 or TCP/443) across symmetric NAT/firewalls.",
      "ICE nominates the winning candidate pair; DTLS-SRTP verifies certificate SHA-256 fingerprints against authenticated SDP; check local audio playback separately.",
      "Understand public AWS voice building blocks (Direct Connect, Transit Gateway, Route 53, CloudWatch, Lambda, Chime SDK Voice Connector) in an Illustrative Lab."
    ]
  },
  {
    id: "ep04", num: "04", icon: "🔀", domain: "BGP-4, BFD & Multi-Region", color: "#D5F5F8", accent: "#0D7A8A",
    title: "Would a Route Change Help? BGP-4 FSM, BFD Math & Capacity Headroom",
    subtitle: "RFC 4271/5880/5882/8326 · 300ms×3=900ms · 10-Step Best Path · Capacity Trap + Rapid-Fire Q&A",
    video: "videos/ep04.mp4", audio: "audio/ep04.mp3",
    durationSec: 640.583, durationLabel: "10:41", audioDurationSec: 640.632,
    memoryAnchor: "Detect → Converge → Recover",
    rfcRefs: ["RFC 4271 (BGP-4)", "RFC 5880/5882 (BFD)", "RFC 8326 (Graceful Shutdown)"],
    assertions: [
      "BGP TCP/179 FSM (Idle->Established); Hold Time = min(local, remote), 0 disables; protect peers with prefix-lists, RPKI, max-prefix, and RFC 8326.",
      "Async BFD local detection = remote multiplier x max(local req RX, remote des TX) = 900 ms for 300 ms x 3.",
      "BFD detection, BGP withdrawal, FIB convergence, and media recovery are 4 distinct events — always verify Region B capacity headroom before shifting load."
    ]
  },
  {
    id: "ep05", num: "05", icon: "🐧", domain: "Linux Voice Server Forensics", color: "#D8F8E8", accent: "#08765F",
    title: "Prove the Drop on Linux — systemd, ss, sngrep, strace, tcpdump & conntrack",
    subtitle: "Exit Codes · Recv-Q · Bounded -C 10 -W 4 Ring Buffer · Kernel Tuning · nft Drops + Rapid-Fire Q&A",
    video: "videos/ep05.mp4", audio: "audio/ep05.mp3",
    durationSec: 653.583, durationLabel: "10:54", audioDurationSec: 653.616,
    memoryAnchor: "Process → Socket → Route → Packet",
    rfcRefs: ["tcpdump(8)", "ss(8)", "Wireshark RTP Analysis", "Linux Netfilter/conntrack"],
    assertions: [
      "Active systemd + bound UDP/30000 prove listening only; check Recv-Q, exit code 137 (OOM), conntrack saturation, and NOFILE limits.",
      "Bounded capture: timeout 60 tcpdump -ni eth0 -s 160 -C 10 -W 4 (~40 MB with slight overshoot; beware -G + -W caveat); keep sngrep/strace strictly scoped.",
      "Validate interface, 0 kernel drops, NTP timestamps, and matching nftables ingress drop counters (+1,480) before declaring root cause."
    ]
  },
  {
    id: "ep06", num: "06", icon: "🐍", domain: "Python & Bash Automation Safety", color: "#FFE4D5", accent: "#B84A14",
    title: "Review the Drain Before It Runs — Safe Scripting, Locking & Circuit Breakers",
    subtitle: "shell=False · Timeouts · Idempotency · Dry-Run · Max-1 Blast-Radius Cap · Unit Tests + Rapid-Fire Q&A",
    video: "videos/ep06.mp4", audio: "audio/ep06.mp3",
    durationSec: 432.792, durationLabel: "7:13", audioDurationSec: 432.840,
    memoryAnchor: "Measure → Validate → Act",
    rfcRefs: ["Python subprocess Docs", "ShellCheck / Bash pipefail", "Circuit-Breaker Remediation"],
    assertions: [
      "Strict allowlist input validation, shell=False, explicit timeout=5s, check returncode, Bash set -euo pipefail + double-quoted variables.",
      "Enforce shared locking, --dry-run defaults, idempotency, state reconciliation after timeouts, and mocked unit tests.",
      "Require fresh independent multi-signal health + verified spare capacity; cap fleet drains at MAX 1 target with cooldown and verified rollback."
    ]
  },
  {
    id: "ep07", num: "07", icon: "🌍", domain: "Regional Ops & Sev-1 COE", color: "#FFF3BD", accent: "#885000",
    title: "Restore Two-Way Audio Without Moving a Region & Sev-1 COE 5-Whys",
    subtitle: "Impact Segmentation · Active-Active Nuance · 4-Point Recovery · Launch GameDays · COE + Rapid-Fire Q&A",
    video: "videos/ep07.mp4", audio: "audio/ep07.mp3",
    durationSec: 546.958, durationLabel: "9:07", audioDurationSec: 547.008,
    memoryAnchor: "Baseline → Canary → Rollback",
    rfcRefs: ["Multi-Region Telecom Ops", "Amazon COE / 5-Whys Discipline"],
    assertions: [
      "Segment by Region, Carrier, and Direction; healthy HTTP/DNS/SIP coexist with broken RTP; track ASR, PDD, Headroom, Directional RTP Loss, Canary Pass Rate.",
      "Active-active redirects NEW calls subject to capacity; existing calls have no guaranteed live cross-region migration.",
      "Verify existing + fresh synthetic calls, BOTH directions, flat drop counters, unaffected regions; ship blameless Sev-1 COE 5-Whys with mechanical guardrails."
    ]
  },
  {
    id: "ep08", num: "08", icon: "⭐", domain: "Amazon Bar-Raiser LPs & STAR", color: "#FDF4FF", accent: "#86198F",
    title: "Tell the Story — Ownership, Dive Deep, Deliver Results, Learn & Be Curious",
    subtitle: "3-Follow-Up STAR Rule · Honest Skill Bridges · 30s Executive Summary · Mock Drill + Rapid-Fire Q&A",
    video: "videos/ep08.mp4", audio: "audio/ep08.mp3",
    durationSec: 525.042, durationLabel: "8:45", audioDurationSec: 525.096,
    memoryAnchor: "My responsibility → My action → Verified result",
    rfcRefs: ["Amazon Leadership Principles", "STAR Interview Method"],
    assertions: [
      "Separate overall enterprise program scale from YOUR personal Task, technical Actions, Verified Results, and Reflection.",
      "Map concrete telecom evidence to Ownership, Dive Deep, Deliver Results, and Learn & Be Curious with zero career fabrication.",
      "Survive three layers of technical follow-up questions and close every STAR story with the mechanical guardrail you shipped afterward."
    ]
  }
];
