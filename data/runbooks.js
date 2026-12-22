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

/* v1.1 — Colorful category pills + 8 extra production triage snippets (all outputs synthetic, Illustrative Lab) */
window.STUDIO_RUNBOOK_CATEGORIES = [
  { id: "All", label: "🌈 All", bg: "#F1E8FF", bd: "#BFA3F5", fg: "#4B2C91", accent: "#7044B5" },
  { id: "SIP & sngrep", label: "☎️ SIP & sngrep", bg: "#EDE5FF", bd: "#C7B3F2", fg: "#5B3FA8", accent: "#7B4FD6" },
  { id: "RTP & tcpdump", label: "🎙️ RTP & tcpdump", bg: "#D8F8E8", bd: "#8FDAB6", fg: "#05614D", accent: "#0E9C8A" },
  { id: "Wireshark Filters", label: "🦈 Wireshark Filters", bg: "#DDF2FF", bd: "#9FD4F7", fg: "#0F4F8A", accent: "#1766AB" },
  { id: "Linux Net & Sockets", label: "🐧 Linux Net & Sockets", bg: "#FFF3BD", bd: "#E8C95A", fg: "#6B4A00", accent: "#D9A400" },
  { id: "AWS Connect & Chime", label: "☁️ AWS Connect & Chime", bg: "#FFE4D5", bd: "#F2B48A", fg: "#8A3B00", accent: "#F07B3F" },
  { id: "BGP & Direct Connect", label: "🔀 BGP & Direct Connect", bg: "#FFE0E9", bd: "#F2A8BD", fg: "#8E2247", accent: "#D6447A" }
];

(function () {
  var groupOf = {
    "rb-systemd": "Linux Net & Sockets",
    "rb-tcpdump": "RTP & tcpdump",
    "rb-wireshark": "Wireshark Filters",
    "rb-netfilter": "Linux Net & Sockets",
    "rb-tls-rotate": "SIP & sngrep",
    "rb-bgp-bfd": "BGP & Direct Connect",
    "rb-python-safe": "Linux Net & Sockets",
    "rb-coe-5whys": "AWS Connect & Chime"
  };
  var sev1Of = {
    "rb-systemd": "Minute 0-2: prove the relay process and socket are alive before touching anything.",
    "rb-tcpdump": "Minute 2-5: capture directional RTP with a bounded ring buffer while the fault is live.",
    "rb-wireshark": "Minute 5-8: open the bounded capture offline and isolate SIP errors vs directional RTP streams.",
    "rb-netfilter": "Minute 3-6: check route symmetry and nft/conntrack drop counters to find the first missing hop.",
    "rb-tls-rotate": "When new SIP/TLS calls fail with handshake errors or a cert is near expiry.",
    "rb-bgp-bfd": "Before ANY regional shift: confirm BGP/BFD are actually down, not healthy.",
    "rb-python-safe": "Before running automation during an incident: verify guardrails in dry-run.",
    "rb-coe-5whys": "Within 1-3 business days after mitigation: write the blameless COE with automated guardrails."
  };
  var healthyOf = {
    "rb-systemd": "active (running) · Recv-Q 0 · bound :30000",
    "rb-tcpdump": "0 packets dropped by kernel · ring buffer ≤ ~40 MB",
    "rb-wireshark": "Both RTP streams present · 0.0% lost",
    "rb-netfilter": "conntrack 4,120 / 262,144 · symmetric route",
    "rb-tls-rotate": "notAfter well in future · full chain",
    "rb-bgp-bfd": "Established · BFD up · detect 900 ms",
    "rb-python-safe": "dry_run=True · lock acquired · max drains 1",
    "rb-coe-5whys": "Automated guardrails assigned"
  };
  var faultOf = {
    "rb-systemd": "legA_rx=0 · exit 137 (SIGKILL/OOM)",
    "rb-tcpdump": "kernel drops > 0 · disk filling",
    "rb-wireshark": "Return stream missing on internal leg",
    "rb-netfilter": "ingress drop counter climbing",
    "rb-tls-rotate": "certificate expired / unknown CA",
    "rb-bgp-bfd": "Idle/Active · BFD down",
    "rb-python-safe": "shell=True · no timeout",
    "rb-coe-5whys": "'Be more careful' action items"
  };
  for (var i = 0; i < window.STUDIO_RUNBOOKS.length; i++) {
    var rb = window.STUDIO_RUNBOOKS[i];
    rb.group = groupOf[rb.id] || "Linux Net & Sockets";
    rb.sev1 = sev1Of[rb.id] || "";
    rb.healthy = healthyOf[rb.id] || "";
    rb.fault = faultOf[rb.id] || "";
  }
})();

window.STUDIO_RUNBOOKS.push(
  {
    id: "rb-sngrep-any", group: "SIP & sngrep", category: "SIP & sngrep", badge: "SAFE LIVE LADDER", safe: true,
    title: "Live SIP Ladder Across All Interfaces with sngrep",
    why: "Shows INVITE/100/180/183/200/ACK ladders live on every interface, so you can confirm the dialog completed and see retransmissions or missing ACKs.",
    command: "sngrep -d any port 5060 or port 5061",
    simulatedOutput: "lab-88210 | INVITE 198.51.100.10 -> 203.0.113.20 | 100 Trying | 183 Session Progress | 200 OK | ACK\nDialog state: CONFIRMED | retransmissions: 0",
    healthy: "200 OK followed by ACK · dialog CONFIRMED", fault: "200 OK with no ACK -> 32 s Timer H drop",
    sev1: "Minute 0-2: rule signaling IN or OUT fast — if the ladder is complete, move to the media plane.",
    redLineNote: "CAVEAT: TLS (5061) ladders show encrypted payloads; use keys only in an isolated lab. Never run sngrep with capture writes to a full disk."
  },
  {
    id: "rb-sip-errors", group: "SIP & sngrep", category: "SIP & sngrep", badge: "SAFE OFFLINE", safe: true,
    title: "Extract SIP Final Responses & Call-IDs from a Capture",
    why: "Counts 4xx/5xx/6xx responses per carrier quickly with tshark, without opening the GUI.",
    command: "tshark -r /var/tmp/cap/sip-lab.pcap -Y 'sip.Status-Code >= 400' -T fields -e frame.time_relative -e sip.Status-Code -e sip.Call-ID | sort | uniq -c | sort -nr | head -n 20",
    simulatedOutput: "  12  503 Service Unavailable  (carrier overload -> route advance)\n   3  488 Not Acceptable Here  (SDP codec/SRTP mismatch)\n   1  487 Request Terminated   (CANCEL)",
    healthy: "Only 487 after caller CANCEL", fault: "Burst of 503 / 488 from one carrier",
    sev1: "When callers report fast-busy, failed setups or codec errors.",
    redLineNote: "TRAP WARNING: 487 after CANCEL is normal; do not count it as a carrier failure."
  },
  {
    id: "rb-rtp-jitter", group: "RTP & tcpdump", category: "RTP & tcpdump", badge: "SAFE BOUNDED", safe: true,
    title: "Directional RTP Loss / Jitter Capture (Per Direction)",
    why: "Captures each RTP direction separately so you can prove whether return audio arrives at the public edge and whether it survives DNAT.",
    command: "# Return RTP from carrier (public edge)\ntimeout 30 tcpdump -ni eth0 -s 96 -C 10 -W 3 -w /var/tmp/cap/rtp-return.pcap 'udp and src host 203.0.113.20 and dst port 40000'\n# Same flow on the internal relay side (post-DNAT)\ntimeout 30 tcpdump -ni eth1 -s 96 -C 10 -W 3 -w /var/tmp/cap/rtp-internal.pcap 'udp and src host 203.0.113.20'\n# Offline per-stream stats\ntshark -r /var/tmp/cap/rtp-return.pcap -q -z rtp,streams",
    simulatedOutput: "eth0 rtp-return.pcap : 1480 packets captured\neth1 rtp-internal.pcap: 0 packets captured   <-- dropped between edge and relay\nRTP streams: SSRC 0x9A12B301  Lost 0.0%  Mean Jitter 4.1 ms",
    healthy: "Return RTP seen on BOTH eth0 and eth1", fault: "Seen on eth0, 0 on eth1 = drop at ingress/NAT",
    sev1: "Minute 2-6 of one-way audio: prove WHERE the returning stream disappears.",
    redLineNote: "RED LINE: never capture unbounded; always use timeout + -C/-W and write to /var/tmp, not /var/log."
  },
  {
    id: "rb-ws-sip-rtp", group: "Wireshark Filters", category: "Wireshark Filters", badge: "SAFE ANALYSIS", safe: true,
    title: "Wireshark: SIP Errors OR Any RTP in One View",
    why: "Combines SIP failure responses with all RTP packets so signaling errors and media gaps line up on one timeline.",
    command: "sip.Status-Code >= 400 || rtp\n# Directional return RTP only:\nrtp && ip.src == 203.0.113.20 && udp.dstport == 40000\n# RTP sequence gaps / jitter (expert):\nrtp.marker == 1 || rtp.seq",
    simulatedOutput: "Filtered: 1,492 packets | SIP 503 x12 | RTP outbound 1,480 | RTP return 0 (internal leg)",
    healthy: "RTP packets in both directions interleaved", fault: "Only one RTP direction after 200 OK/ACK",
    sev1: "Offline analysis of the bounded capture during or right after mitigation.",
    redLineNote: "TRAP WARNING: rtp display filter needs RTP decoding — use 'Decode As' UDP -> RTP if ports are dynamic."
  },
  {
    id: "rb-ss-conntrack", group: "Linux Net & Sockets", category: "Linux Net & Sockets", badge: "SAFE READ-ONLY", safe: true,
    title: "UDP Sockets, Receive Queues & Conntrack Table",
    why: "Finds blocked UDP sockets (Recv-Q growing), missing listeners, and conntrack exhaustion that silently drops media.",
    command: "ss -uapn\nss -uapnm 'sport = :30000'\nconntrack -L -p udp 2>/dev/null | wc -l\nsysctl net.netfilter.nf_conntrack_count net.netfilter.nf_conntrack_max\ncat /proc/net/snmp | grep -E '^Udp:'",
    simulatedOutput: "UNCONN 0      0 192.0.2.10:30000 *:*  users:((\"media-relay\",pid=1842,fd=19))\n4120\nnf_conntrack_count = 4120  nf_conntrack_max = 262144\nUdp: InDatagrams NoPorts InErrors OutDatagrams ... InErrors 0",
    healthy: "Recv-Q 0 · listener present · conntrack < 70%", fault: "Recv-Q growing · NoPorts/InErrors climbing · conntrack near max",
    sev1: "When audio is choppy or missing and captures show packets arriving at the host.",
    redLineNote: "RED LINE: never run conntrack -F (flush) in production — it drops tracked NAT sessions and active calls."
  },
  {
    id: "rb-connect-describe", group: "AWS Connect & Chime", category: "AWS Connect & Chime", badge: "SAFE READ-ONLY (LAB)", safe: true,
    title: "Amazon Connect Instance Settings & Media/Service-Linked Role Check",
    why: "Confirms instance status, inbound/outbound call settings and contact-flow logging before blaming the telephony edge.",
    command: "aws connect list-instances --query 'InstanceSummaryList[].{Id:Id,Alias:InstanceAlias,Status:InstanceStatus}'\naws connect describe-instance --instance-id <LAB_INSTANCE_ID>\naws connect list-contact-flows --instance-id <LAB_INSTANCE_ID> --query 'ContactFlowSummaryList[].Name'",
    simulatedOutput: "Id: lab-0000-instance  Alias: telecom-ops-lab  Status: ACTIVE\nInboundCalls: true  OutboundCalls: true  ContactflowLogs: true",
    healthy: "InstanceStatus ACTIVE · logging enabled", fault: "CREATION_FAILED / DISABLED · contact flow logs off",
    sev1: "When agents report calls not arriving or flows not executing; confirm platform state first.",
    redLineNote: "LAB ONLY: replace placeholders; never paste account IDs or credentials into tickets or chats. Read-only APIs only during triage."
  },
  {
    id: "rb-connect-insights", group: "AWS Connect & Chime", category: "AWS Connect & Chime", badge: "SAFE QUERY (LAB)", safe: true,
    title: "CloudWatch Logs Insights: Contact Flow Errors & Disconnect Reasons",
    why: "Aggregates flow errors and disconnect reasons over the incident window to separate flow logic faults from media faults.",
    command: "aws logs start-query --log-group-name /aws/connect/telecom-ops-lab \\\n  --start-time <EPOCH_START> --end-time <EPOCH_END> \\\n  --query-string 'fields @timestamp, ContactId, ContactFlowModuleType, Parameters | filter ContactFlowModuleType like /Error/ or Results like /Error/ | sort @timestamp desc | limit 50'\naws logs get-query-results --query-id <QUERY_ID>",
    simulatedOutput: "02:00:11  lab-contact-88210  TransferToQueue  Error: NoMatchingError (queue at capacity)\n02:01:40  lab-contact-88214  GetCustomerInput  Timeout",
    healthy: "No flow errors in window", fault: "Repeated NoMatchingError / Lambda timeouts",
    sev1: "When calls connect but route wrongly, loop, or disconnect early.",
    redLineNote: "PRIVACY: contact flow logs can contain customer input — keep exports in restricted lab storage."
  },
  {
    id: "rb-openssl-expiry", group: "SIP & sngrep", category: "SIP & sngrep", badge: "SAFE VERIFY", safe: true,
    title: "SIP/TLS Trunk Certificate Expiry & Chain Check (openssl s_client)",
    why: "Checks the presented leaf certificate, chain and days-to-expiry on TCP/5061 without changing anything.",
    command: "echo | openssl s_client -connect 198.51.100.10:5061 -servername sip-edge.lab.example -showcerts 2>/dev/null | openssl x509 -noout -subject -issuer -dates\n# Fail if expiring within 30 days:\necho | openssl s_client -connect 198.51.100.10:5061 2>/dev/null | openssl x509 -noout -checkend 2592000 && echo 'cert OK >30d' || echo 'cert EXPIRING'",
    simulatedOutput: "subject=CN = sip-edge.lab.example\nissuer=CN = Lab Telecom Intermediate CA\nnotAfter=Dec 01 00:00:00 2027 GMT\ncert OK >30d",
    healthy: "Verify return code 0 · >30 days left", fault: "verify error / certificate has expired",
    sev1: "When new TLS calls fail but UDP/5060 calls work, or after a certificate rotation.",
    redLineNote: "RED LINE: never restart the SIP service to 'refresh' TLS — use graceful reload after staging trust anchors."
  },
  {
    id: "rb-dx-bgp", group: "BGP & Direct Connect", category: "BGP & Direct Connect", badge: "SAFE READ-ONLY (LAB)", safe: true,
    title: "Direct Connect BGP Peer State & Prefix Health",
    why: "Checks virtual interface BGP state and advertised/received prefixes when carrier reachability is genuinely in question.",
    command: "aws directconnect describe-virtual-interfaces --query 'virtualInterfaces[].{Id:virtualInterfaceId,State:virtualInterfaceState,BGP:bgpPeers[].bgpStatus}'\nvtysh -c 'show ip bgp neighbors 203.0.113.1 advertised-routes'\nip -s link show dev eth0",
    simulatedOutput: "dxvif-lab01  State: available  BGP: up\nAdvertised: 198.51.100.0/24\neth0: RX errors 0  dropped 0  TX errors 0  dropped 0",
    healthy: "VIF available · BGP up · 0 interface drops", fault: "BGP down · VIF down · RX drops climbing",
    sev1: "Only after confirming the fault is NOT a local ACL/NAT issue; compare both carriers.",
    redLineNote: "RED LINE: do not modify BGP communities or shut interfaces during triage without change approval."
  }
);
