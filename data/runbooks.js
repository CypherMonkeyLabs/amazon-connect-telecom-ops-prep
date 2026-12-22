/* Illustrative Lab — Copyable CLI, tcpdump, sngrep, strace, TLS Cert Rotation & BGP/Linux Runbooks */
window.STUDIO_RUNBOOKS = [
  {
    id: "rb-systemd",
    category: "Linux Triage",
    badge: "SAFE READ-ONLY",
    safe: true,
    title: "Verify Media Relay Process, Exit Codes, Open Sockets & Recv-Q",
    why: "Confirms the daemon is active, bound to UDP/30000, and draining its socket buffer without disrupting active calls.",
    command: "systemctl status media-relay --no-pager\nss -tulnp 'sport = :30000 or sport = :5061'\njournalctl -u media-relay --since '10m ago' --no-pager | tail -n 30",
    simulatedOutput: "● media-relay.service - active (running) PID 1842\nUNCONN 0 0 192.0.2.10:30000 0.0.0.0:* users:((\"media-relay\",pid=1842,fd=19))\n02:00:04 media-relay[1842]: call=lab-88210 legA_tx=1480 legA_rx=0",
    redLineNote: "RED LINE: Never run systemctl restart media-relay or kill -9 as a first triage step — restarting drops all active RTP dialogs. Exit code 137 = SIGKILL (check dmesg for OOM)."
  },
  {
    id: "rb-tcpdump",
    category: "Packet Capture",
    badge: "SAFE BOUNDED",
    safe: true,
    title: "Disk-Safe Bounded tcpdump Ring Buffer (~40 MB) + Scoped sngrep",
    why: "Captures carrier RTP with 4x10 MB rotation (-C 10 -W 4) and hard 60s timeout; sngrep inspects live SIP ladders safely.",
    command: "mkdir -p /var/tmp/cap\ntimeout 60 tcpdump -ni eth0 -s 160 -C 10 -W 4 -w /var/tmp/cap/rtp.pcap 'udp and host 203.0.113.20 and port 20000'\n# Live SIP ladder (strict BPF + dialog limit):\nsngrep -d eth0 -L 2000 'port 5060 or port 5061'",
    simulatedOutput: "tcpdump: listening on eth0, snaplen 160 bytes\n1480 packets captured | 1480 received by filter | 0 dropped by kernel",
    redLineNote: "CAVEAT & RED LINE: -C 10 -W 4 allows slight overshoot above 10 MB; avoid mixing -G and -W without strftime naming; NEVER run unbounded tcpdump -w /var/log/all.pcap."
  },
  {
    id: "rb-wireshark",
    category: "Wireshark Filters",
    badge: "SAFE ANALYSIS",
    safe: true,
    title: "Wireshark Display Filters for SIP Codes, STIR/SHAKEN, SDP & Directional RTP",
    why: "Isolates SIP 4xx/5xx errors, STIR/SHAKEN Identity headers, SDP negotiation, and directional RTP streams.",
    command: "# 1. SIP errors & STIR/SHAKEN Identity header\nsip.Status-Code >= 400 || sip.Identity\n\n# 2. Carrier return RTP (203.0.113.20:20000 -> 198.51.100.10:40000)\nip.src == 203.0.113.20 && udp.srcport == 20000 && udp.dstport == 40000\n\n# 3. Telephony -> RTP -> RTP Streams (check SSRC, Lost %, Max Jitter ms)",
    simulatedOutput: "Stream 1 (Outbound): 198.51.100.10:40000 -> 203.0.113.20:20000 | 1480 pkts | 0.0% lost | 4.1 ms jitter\nStream 2 (Return):   203.0.113.20:20000 -> 198.51.100.10:40000 | 1480 pkts on eth0 | 0 pkts on eth1",
    redLineNote: "TRAP WARNING: Never compare SSRC values across two different B2BUA legs — media relays rewrite SSRC and timestamps between legs."
  },
  {
    id: "rb-netfilter",
    category: "Linux Routing & NAT",
    badge: "SAFE READ-ONLY",
    safe: true,
    title: "Kernel Route, Conntrack Saturation, File Descriptors, Scoped strace & Drop Counters",
    why: "Checks routing symmetry, conntrack table headroom, NOFILE limits, and nftables ingress drop counters.",
    command: "ip route get 203.0.113.20\nsysctl net.netfilter.nf_conntrack_count net.netfilter.nf_conntrack_max\ngrep 'Max open files' /proc/$(pidof media-relay)/limits\nnft list chain inet filter ingress\n# Brief scoped syscall check on a non-hot worker only:\ntimeout 3 strace -f -e trace=openat,connect -p $(pidof media-relay)",
    simulatedOutput: "203.0.113.20 via 198.51.100.1 dev eth0 src 198.51.100.10\nnf_conntrack_count = 4120 / nf_conntrack_max = 262144\nip saddr 203.0.113.0/24 udp dport 40000-49999 counter packets 1480 bytes 316720 drop",
    redLineNote: "RED LINE: Never execute nft flush ruleset or leave strace attached to a hot RTP loop in production."
  },
  {
    id: "rb-tls-rotate",
    category: "TLS & Security",
    badge: "SAFE VERIFY",
    safe: true,
    title: "Zero-Drop SIP/TLS 1.2/1.3 Certificate Rotation Verification",
    why: "Verifies leaf certificate expiry, CA chain, and graceful reload on a canary edge without dropping active calls.",
    command: "# Inspect active SIP/TLS cert chain & expiry on canary edge\necho | openssl s_client -connect 198.51.100.10:5061 -servername sip-edge.lab.example 2>/dev/null | openssl x509 -noout -subject -issuer -dates",
    simulatedOutput: "subject=CN = sip-edge.lab.example\nissuer=CN = Lab Telecom Intermediate CA\nnotBefore=Dec 01 00:00:00 2026 GMT\nnotAfter=Dec 01 00:00:00 2027 GMT",
    redLineNote: "RED LINE: Never restart the SIP daemon to apply a new TLS cert — pre-stage CAs and reload gracefully so established TCP/TLS & SRTP dialogs complete naturally."
  },
  {
    id: "rb-bgp-bfd",
    category: "BGP & BFD",
    badge: "SAFE READ-ONLY",
    safe: true,
    title: "Verify BGP-4 FSM State, Hold Timer, BFD Math & Graceful Shutdown",
    why: "Confirms routing health before considering any regional traffic shift; shows RFC 8326 maintenance community.",
    command: "vtysh -c 'show bgp summary'\nvtysh -c 'show bgp neighbors 203.0.113.1'\nvtysh -c 'show bfd peers brief'",
    simulatedOutput: "Neighbor 203.0.113.1 (AS 64512): State=Established | HoldTime=90s | PfxRcd=48\nBFD Peer 203.0.113.1: Status=up | LocalRX=300ms RemoteTX=300ms Mult=3 (Detect=900ms)",
    redLineNote: "RED LINE: Never shut down a healthy BGP session to 'fix' a single-VIP ingress ACL drop; for planned maintenance advertise RFC 8326 GRACEFUL_SHUTDOWN (65535:0) first."
  },
  {
    id: "rb-python-safe",
    category: "Safe Automation",
    badge: "SAFE PATTERN",
    safe: true,
    title: "Guarded Python Health Probe (Allowlist, shell=False, Timeout, Max-1 Cap)",
    why: "Demonstrates safe subprocess invocation, strict input validation, and circuit-breaker guardrails.",
    command: "import re, subprocess\nALLOWED = re.compile(r'^[a-z0-9.-]+$')\ndef probe_host(host: str) -> bool:\n    if not ALLOWED.match(host):\n        raise ValueError('invalid host')\n    res = subprocess.run(['ss', '-ulnp'], shell=False, timeout=5, capture_output=True, text=True, check=False)\n    return res.returncode == 0 and ':30000' in res.stdout",
    simulatedOutput: "probe_host('192.0.2.10') -> True (dry_run=True, lock_acquired=True, max_fleet_drains=1)",
    redLineNote: "RED LINE: Never use shell=True with external strings, never omit timeout=, and never auto-drain on a single SIP OPTIONS probe."
  },
  {
    id: "rb-coe-5whys",
    category: "Sev-1 COE",
    badge: "POSTMORTEM",
    safe: true,
    title: "Amazon Sev-1 Correction of Error (COE) & Blameless 5-Whys Template",
    why: "Converts incident findings into durable automated guardrails with clear owners and due dates.",
    command: "1. Impact: Carrier A return RTP -> Region A VIP 198.51.100.10 dropped 100% (02:00-02:20 AZ)\n2. Why 1: Return RTP dropped before DNAT -> Stale ingress ACL rule\n3. Why 2: Manual maintenance lacked automated media-subnet policy linting\n4. Why 3: Pre-flight canary checked SIP OPTIONS/HTTP only, not 2-way RTP\n5. Guardrail: Automated ACL linter + synthetic 2-way RTP canary + directional zero-RX CloudWatch alarm (Owner + Date)",
    simulatedOutput: "COE Status: Blameless · Mechanical Guardrails Assigned · Zero 'Be More Careful' Action Items",
    redLineNote: "TRAP WARNING: 'Remind engineers to double-check ACLs' is NEVER an acceptable COE fix — always ship an automated guardrail."
  }
];
