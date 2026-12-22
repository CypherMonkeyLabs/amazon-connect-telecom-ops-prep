# ☁️ The Voice Behind the Cloud — Amazon Connect Telecom Operations Master Study & Runbook Notes

> **Illustrative Lab Disclaimer:** Independent educational simulation. All calls, addresses, metrics and actions are synthetic (RFC 5737 IPs: `192.0.2.x`, `198.51.100.x`, `203.0.113.x`). This is neither an Amazon architecture disclosure nor a production runbook. No affiliation or endorsement is implied. Use only in an isolated lab. The exercise makes no claim of personal employment or production experience.

---

## 0. The Single Locked Synthetic Incident (02:00 AZ One-Way Audio)
- **Symptoms:** SIP/TLS 200 OK + ACK green, WebRTC ICE/DTLS green, BGP/BFD green, Outbound RTP (Browser → Relay → Carrier) = **1,480 pkts (0% loss)**, Return RTP (Carrier → Relay → Browser) = **0 pkts received**.
- **Endpoints:** Carrier A `203.0.113.20:20000` → Public Media VIP `198.51.100.10:40000` → Internal Linux Relay `192.0.2.10:30000` → WebRTC Edge `198.51.100.12:3478` → Agent Browser `198.51.100.44:54210`.
- **Root Cause:** Stale ingress packet filter rule on `198.51.100.10` drops returning UDP `203.0.113.20:20000 → 198.51.100.10:40000` before DNAT to `192.0.2.10:30000`.
- **Scoped Fix:** Restore ingress permit `203.0.113.0/24 → 198.51.100.10 udp/40000-49999`, verify RX counters climb to 1,500, verify existing + fresh synthetic two-way calls — **NO unnecessary regional BGP failover**.

---

## 1. SIP (RFC 3261), B2BUA (RFC 7092), SDP (RFC 4566 / 3264) & Zero-Drop TLS Rotation
- **B2BUA Decomposition:** Terminates Carrier Dialog A (Call-ID A) and originates Agent Dialog B (Call-ID B). Media anchoring is optional in RFC 7092 and explicitly enabled in this lab. Enterprise SBCs (Cisco CUBE, Ribbon, AudioCodes, Oracle ACME) map to horizontally scaled cloud signaling + media relay fleets.
- **Early Offer vs Delayed Offer (RFC 3264):**
  - *Early Offer:* SDP offer in `INVITE` → answer in `183 Session Progress` or `200 OK` → `ACK`.
  - *Delayed Offer:* Offerless `INVITE` → SDP offer in `200 OK` → SDP answer in `ACK`.
- **CANCEL vs BYE & 32-Second Drop Signature:** `CANCEL` aborts only pending (pre-200 OK) INVITEs (`487 Request Terminated`). Confirmed dialogs require `BYE`. Missing `ACK` triggers Timer G retransmits up to Timer H (~32s) → call drop at 32s!
- **Essential SIP Status Codes:**
  - `100 Trying` (hop-by-hop, stops Timer A) · `180 Ringing` (local ringback) · `183 Session Progress` (early media) · `200 OK` (confirmed)
  - `401 Unauthorized` (UAS auth) · `403 Forbidden` (rejected IP/creds) · `407 Proxy Auth Required` · `408 Request Timeout` (Timer B 32s expired, silent drop)
  - `480 Temp Unavailable` · `486 Busy Here` · `487 Request Terminated` (CANCEL OK) · `488 Not Acceptable Here` (SDP codec/SRTP mismatch)
  - `500 Server Internal Error` · `503 Service Unavailable` (overload/maintenance → route advance, honor Retry-After) · `504 Server Time-out`
- **Zero-Drop TLS 1.2/1.3 Certificate Rotation:** Pre-stage new root/intermediate CAs in trust store → load new leaf cert via graceful config reload (NO daemon restart, NO killing active TCP/TLS sockets) → validate canary edge with `openssl s_client` + synthetic calls → roll fleet-wide.

---

## 2. Media (RFC 3550), STIR/SHAKEN (RFC 8224/8225), SIPREC (RFC 7866) & LNP/RespOrg
- **SDP Validation:** Check `c=IN IP4 ...`, `m=audio ...`, `a=rtpmap:0 PCMU/8000`, `a=sendrecv` (not `sendonly`/`inactive`).
- **RTP Forensics:** G.711 PCMU = 64 kbps payload (~87.2 kbps Ethernet, 50 pps, 20 ms). Compare SSRC and sequence numbers **within the same leg** (B2BUA relays rewrite SSRC/timestamps between legs). Check RTCP SR/RR/XR to separate network loss from jitter-buffer late loss. Target MOS >= 4.0, one-way latency < 150 ms.
- **STIR/SHAKEN:** Signs JWT PASSporT into SIP `Identity` header + SHAKEN cert chain URL. **Attestation A** (Full: knows customer + verified TN ownership), **B** (Partial: knows customer, unverified TN), **C** (Gateway: unauthenticated/international). Check cert expiry, NTP skew (<60s), and stripped `Identity` headers.
- **SIPREC (RFC 7866):** Session Recording Client (SRC) forks duplicated encrypted SRTP + XML metadata to Session Recording Server (SRS). Recording failures must NEVER drop customer voice.
- **LNP/DID Porting vs Toll-Free RespOrg:** Geographic DIDs port via NPAC/LRN dips (LOA + CSR + FOC; watch for *split routing* when losing carrier leaves stale internal translations). Toll-Free numbers route via national SMS/800 RespOrg Customer Records.

---

## 3. WebRTC (ICE RFC 8445, STUN RFC 8489, TURN RFC 8656, DTLS-SRTP RFC 5764) & AWS Cloud Edge
- **STUN vs TURN:** STUN discovers NAT-mapped server-reflexive IP:port; TURN allocates a cloud relay (UDP/3478 or TCP/443 fallback when symmetric NAT/firewalls block UDP; note TCP/443 head-of-line blocking under loss).
- **ICE & DTLS-SRTP:** Gathers host/srflx/relay candidates → connectivity checks → nominates winning pair → DTLS handshake derives SRTP keys and verifies certificate SHA-256 fingerprint against authenticated SDP. Always separate `inbound-rtp` packet counts from local browser headset/audio playback.
- **Public AWS Building Blocks (Illustrative Lab):** AWS Direct Connect (dual locations + redundant VIFs), Transit Gateway (multi-VPC + ECMP), Route 53 (health-checked DNS, respects TTL), Amazon Chime SDK Voice Connector (TLS/SRTP SIP trunking), CloudWatch (directional alarms), Lambda (bounded read-only enrichment).

---

## 4. BGP-4 (RFC 4271) & Asynchronous BFD (RFC 5880 / 5882)
- **BGP-4 FSM:** `Idle → Connect → Active → OpenSent → OpenConfirm → Established` over **TCP/179**. Stuck in `Active` = TCP/179 handshake failing (ACL, reachability, MD5, multihop TTL). Negotiated Hold Time = `min(local, remote)` (`0` disables expiry).
- **BGP Best Path:** Weight → `LOCAL_PREF` (higher) → Local originate → `AS_PATH` (shorter) → Origin → `MED` (lower) → eBGP over iBGP → IGP metric. Apply inbound prefix-lists, RPKI ROV, max-prefix limits, and RFC 8326 `GRACEFUL_SHUTDOWN` (`65535:0`) for maintenance.
- **BFD Exact Math (UDP/3784):** States: `AdminDown · Down · Init · Up`.
  `Local Detect Time = Remote Multiplier × max(Local Required Min RX, Remote Desired Min TX)`
  Example: `3 × max(300 ms, 300 ms) = 900 ms`.
- **4 Distinct Events:** BFD Detect (900 ms) → BGP Withdraw/Reconverge → FIB Hardware Update → Media Recovery (NEW calls only; existing calls have no guaranteed hitless migration). **Capacity Trap:** Region A 60% + Region B 45% = 105% overload!

---

## 5. Linux Voice Server Forensics & Safe Python/Bash Automation
- **4-Layer Triage Ladder:** `Process (systemd)` → `Socket (ss -tulnp, Recv-Q)` → `Route/State (ip route, conntrack, fd limits)` → `Packet (bounded tcpdump -C 10 -W 4 + nft drop counters)`.
- **Linux Exit Codes:** `0` OK · `137` SIGKILL (OOM killer, check `dmesg`) · `139` SIGSEGV · `143` SIGTERM.
- **Safe Bounded Capture:** `timeout 60 tcpdump -ni eth0 -s 160 -C 10 -W 4 -w /var/tmp/cap/rtp.pcap 'udp and host 203.0.113.20'` (~40 MB ring buffer, slight overshoot possible, beware `-G` + `-W` interaction). Use `sngrep` with strict BPF/RAM limits; keep `strace` brief and scoped.
- **Safe Python/Bash Automation:** Allowlist input regex, `shell=False`, explicit `timeout=5`, check `returncode`, Bash `set -euo pipefail` + double-quoted vars, shared distributed lock, `--dry-run` default, idempotent reconciliation, independent multi-signal health checks (never SIP OPTIONS alone!), verified spare capacity, **Max-1 target fleet-wide circuit breaker**, cooldown/hysteresis, and verified rollback.

---

## 6. Regional Ops, Sev-1 COE (5-Whys) & Amazon Bar-Raiser LPs
- **5 Essential Dashboards:** ASR (Answer-Seizure Ratio), PDD (Post-Dial Delay), Concurrent Call/CPS Headroom, Directional RTP Loss / Zero-Byte Ratio, Synthetic Canary Pass Rate.
- **4-Point Recovery Gate:** Existing + fresh synthetic calls pass · BOTH audio directions verified · Ingress drop counters flat · Unaffected regions green.
- **Sev-1 COE 5-Whys:** Blameless timeline, quantified impact, 5-Whys root cause, mechanical guardrails (automated ACL linting, canary two-way RTP tests, directional zero-RX paging) with owner & due date — never just "be more careful."
- **Amazon LPs & Honest Bridge:** Ownership · Dive Deep · Deliver Results · Learn & Be Curious. Separate enterprise program scale from YOUR exact Task/Action/Result; survive 3 technical follow-ups; never fabricate hyperscale production work you haven't done — bridge honestly with verified telecom depth + isolated lab practice.
