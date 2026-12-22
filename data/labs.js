/* Illustrative Lab — 5 Complete Interactive Engineering Labs (with Wrong-Answer Feedback & Reset) */
window.STUDIO_LABS = {
  lab1: {
    id: "lab1",
    icon: "🔍",
    title: "Lab 1 — Packet Detective (02:00 AZ One-Way Audio)",
    goal: "Examine the negotiated SDP and four synchronized synthetic packet observations. Identify the FIRST missing hop and the exact root cause without guessing.",
    sdpBlock: [
      "v=0",
      "o=cloud-b2bua 88210 88210 IN IP4 198.51.100.10",
      "s=Illustrative-Lab-Call",
      "c=IN IP4 198.51.100.10",
      "t=0 0",
      "m=audio 40000 RTP/AVP 0 101",
      "a=rtpmap:0 PCMU/8000",
      "a=rtpmap:101 telephone-event/8000",
      "a=sendrecv"
    ].join("\n"),
    observations: [
      { point: "A · Carrier Edge Egress (203.0.113.20:20000)", txToCloud: "1,480 pkts (SSRC 0x9A12B301, seq 1001..2480, 0% loss)", rxFromCloud: "1,480 pkts (SSRC 0x4C220199, 4.1 ms jitter)" },
      { point: "B · Public Ingress VIP (198.51.100.10:40000 pre-DNAT)", txToCarrier: "1,480 pkts delivered", rxFromCarrier: "1,480 pkts seen on wire · nft_ingress_drop counter = +1,480" },
      { point: "C · Internal Relay Socket (192.0.2.10:30000 post-DNAT)", txToCarrier: "1,480 pkts sent", rxFromCarrier: "0 pkts received (0 bytes)" },
      { point: "D · Agent Softphone / WebRTC Leg (198.51.100.44:54210, via TURN edge 198.51.100.12)", txToCloud: "1,480 pkts sent (agent audio reaches carrier — carrier hears agent)", rxFromCloud: "0 carrier RTP pkts relayed to agent (agent hears silence)" }
    ],
    questions: [
      {
        id: "q1",
        prompt: "1. Where is the FIRST hop where returning carrier RTP disappears?",
        options: [
          { id: "a", text: "Carrier A SBC (203.0.113.20) is not transmitting RTP." },
          { id: "b", text: "Public Ingress VIP (198.51.100.10:40000) drops returning RTP before DNAT to 192.0.2.10:30000." },
          { id: "c", text: "SDP direction attribute is set to sendonly instead of sendrecv." },
          { id: "d", text: "SSRC mismatch between 0x9A12B301 and 0x4C220199 proves packet corruption." }
        ],
        correct: "b",
        feedback: {
          a: "Incorrect. Observation A proves Carrier A sent 1,480 continuous RTP packets (seq 1001..2480) and Observation B confirms they reached the public ingress wire.",
          b: "Correct! Packets arrive at 198.51.100.10:40000, the ingress drop counter increments by +1,480, and 0 packets reach 192.0.2.10:30000 post-DNAT.",
          c: "Incorrect. Look at the SDP block: a=sendrecv is explicitly negotiated, and c=IN IP4 198.51.100.10 m=audio 40000 matches the carrier's destination.",
          d: "Incorrect. Each direction of an RTP session has its own independent SSRC (and B2BUA media relays routinely rewrite SSRCs between legs)."
        }
      },
      {
        id: "q2",
        prompt: "2. What is the safest first remediation action?",
        options: [
          { id: "a", text: "Fail over the entire Region A via BGP to Region B immediately." },
          { id: "b", text: "Restart media-relay.service on 192.0.2.10 to rebind UDP/30000." },
          { id: "c", text: "Restore the scoped ingress permit rule for 203.0.113.0/24 → 198.51.100.10 udp/40000-49999 and verify RX counters + two-way synthetic audio." },
          { id: "d", text: "Flush all nftables rules on the ingress edge to unblock UDP." }
        ],
        correct: "c",
        feedback: {
          a: "Incorrect. BGP and BFD are healthy; evacuating an entire region for one stale ACL risks capacity exhaustion and drops existing calls unnecessarily.",
          b: "Incorrect. Observation C shows UDP/30000 is already sending 1,480 packets — the daemon is healthy, and restarting it drops active calls.",
          c: "Correct! Scoped ingress remediation fixes the exact drop point, preserves active dialogs, and is immediately verifiable via RX counters and synthetic audio.",
          d: "Incorrect. Flushing all firewall rules is a Red-Line security and stability violation."
        }
      }
    ]
  },
  lab2: {
    id: "lab2",
    icon: "🔀",
    title: "Lab 2 — BGP/BFD Failover & Capacity Simulator (Separate Comparison)",
    goal: "Calculate asynchronous BFD detection time, simulate a genuine carrier link failure (distinct from the 02:00 AZ ACL fault), and verify whether Region B has enough headroom.",
    defaults: { localRx: 300, remoteTx: 300, multiplier: 3, bgpHold: 90, regionALoadPct: 60, regionBLoadPct: 45, carrierFlap: false }
  },
  lab3: {
    id: "lab3",
    icon: "🐧",
    title: "Lab 3 — Linux Voice Server Command Lab",
    goal: "Choose the safest, highest-signal Linux diagnostic commands for each triage step and interpret the simulated output without endangering disk or active calls.",
    steps: [
      {
        id: "l3s1",
        prompt: "Step 1: Verify the media relay daemon is running and bound to UDP/30000 without disrupting active calls.",
        options: [
          { id: "a", cmd: "systemctl restart media-relay.service && ss -ulnp", safe: false, output: "[BLOCKED — RED LINE] Restarting media-relay kills all active RTP dialogs on 192.0.2.10." },
          { id: "b", cmd: "systemctl status media-relay --no-pager && ss -ulnp 'sport = :30000'", safe: true, output: "● media-relay.service - active (running) since 01:12 AZ\nUNCONN 0 0 192.0.2.10:30000 0.0.0.0:* users:((\"media-relay\",pid=1842,fd=19))\n→ Process is healthy & bound, proving socket binding is NOT the fault." },
          { id: "c", cmd: "kill -9 $(pidof media-relay)", safe: false, output: "[BLOCKED — RED LINE] Destructive process termination." }
        ],
        correct: "b"
      },
      {
        id: "l3s2",
        prompt: "Step 2: Capture returning Carrier A RTP on eth0 safely with a ~40 MB bounded ring buffer and a 60-second time limit.",
        options: [
          { id: "a", cmd: "tcpdump -i any -w /var/log/all_traffic.pcap", safe: false, output: "[UNSAFE] Unbounded capture on 'any' with no size cap (-C/-W), no timeout, and writes into /var/log (risk of disk exhaustion)." },
          { id: "b", cmd: "timeout 60 tcpdump -ni eth0 -s 160 -C 10 -W 4 -w /var/tmp/cap/rtp.pcap 'udp and host 203.0.113.20 and port 20000'", safe: true, output: "tcpdump: listening on eth0, link-type EN10MB, snapshot length 160 bytes\n1480 packets captured | 1480 packets received by filter | 0 packets dropped by kernel\n→ Ring buffer bounded to ~40 MB (4 × 10 MB files, note slight overshoot before rotation; do not combine -G carelessly with -W)." },
          { id: "c", cmd: "tcpdump -i eth0 -G 10 -W 4 -w /tmp/rtp.pcap", safe: false, output: "[CAVEAT] Missing -n (DNS lag), missing -C size bound, and -G without strftime filename overwrites or rotates unexpectedly under heavy load." }
        ],
        correct: "b"
      },
      {
        id: "l3s3",
        prompt: "Step 3: Check recent relay logs and verify kernel route + conntrack/drop counters before blaming the carrier.",
        options: [
          { id: "a", cmd: "journalctl -u media-relay --since '10m ago' --no-pager && ip route get 203.0.113.20 && nft list chain inet filter ingress", safe: true, output: "02:00:04 media-relay[1842]: call=lab-88210 legA_tx=1480 legA_rx=0\n203.0.113.20 via 198.51.100.1 dev eth0 src 198.51.100.10\nip saddr 203.0.113.0/24 udp dport 40000-49999 counter packets 1480 bytes 316720 drop  # STALE RULE!" },
          { id: "b", cmd: "nft flush ruleset", safe: false, output: "[BLOCKED — RED LINE] Flushing the entire nftables ruleset exposes the host and breaks NAT/forwarding." },
          { id: "c", cmd: "cat /var/log/messages | grep error", safe: false, output: "[WEAK] Unbounded log scan, misses systemd journald structured unit logs and never checks routing or packet drop counters." }
        ],
        correct: "a"
      }
    ]
  },
  lab4: {
    id: "lab4",
    icon: "🐍",
    title: "Lab 4 — Python/Bash Automation Code Review Lab",
    goal: "Audit this proposed 'auto-drain' script before it ever runs. Identify ALL 4 critical production hazards so an automated script cannot drain the entire voice fleet on a transient probe timeout.",
    codeLines: [
      { num: 1, code: "#!/usr/bin/env python3  # PROPOSED AUTO-DRAIN SCRIPT (CONTAINS 4 HAZARDS)", bug: null },
      { num: 2, code: "import subprocess, sys", bug: null },
      { num: 3, code: "target = sys.argv[1]  # No allowlist validation!", bug: "shell_inj" },
      { num: 4, code: "out = subprocess.check_output(f'sipsak -s sip:{target}', shell=True)", bug: "shell_inj" },
      { num: 5, code: "if b'200 OK' not in out:", bug: "single_signal" },
      { num: 6, code: "    for region in ['us-west-lab', 'us-east-lab']:", bug: "blast_radius" },
      { num: 7, code: "        subprocess.run(f'drain-region --force {region}', shell=True)", bug: "no_idemp" }
    ],
    hazards: [
      { id: "shell_inj", label: "shell=True + unvalidated input + missing timeout", explanation: "Must validate target against strict allowlist, use shell=False with argv list, and set explicit timeout=5 so a hung probe never wedges workers." },
      { id: "single_signal", label: "Single SIP OPTIONS probe triggers a drain", explanation: "SIP OPTIONS can time out due to monitoring jitter or succeed while RTP is broken. Require fresh independent multi-signal health checks (signaling + media + synthetic calls)." },
      { id: "blast_radius", label: "Loops over ALL regions with no blast-radius cap or spare capacity check", explanation: "Draining every region causes a self-inflicted total outage. Enforce a fleet-wide circuit breaker: max 1 target drained, verify spare capacity headroom, and enforce cooldown." },
      { id: "no_idemp", label: "Missing shared lock, dry-run default, idempotency & rollback verification", explanation: "Concurrent cron/alert triggers can race. Require distributed lock, --dry-run default, idempotent state reconciliation, and verified rollback." }
    ]
  },
  lab5: {
    id: "lab5",
    icon: "⭐",
    title: "Lab 5 — STAR & 5 Brutal Interview Traps Rehearsal",
    goal: "Practice surviving all 5 adversarial Telecom Operations interview traps with honest, evidence-based technical answers and zero resume inflation.",
    traps: [
      {
        id: "trap1",
        name: "Trap 1 — The Appliance Engineer",
        interviewer: "“You've run Cisco CUBE and CUCM. How does that translate when there is no physical SBC appliance to SSH into?”",
        losingAnswer: "“I'd log into the active SBC CLI, run debug ccsip messages, and fail over to the standby box.”",
        winningAnswer: "“The protocol fundamentals—B2BUA dual dialogs, SDP offer/answer, and RTP media anchoring—remain identical. What changes is the operational model: signaling and media scale horizontally as separate stateless/stateful services behind APIs, so I correlate structured telemetry, per-direction counters, and scoped packet captures rather than SSHing into one appliance.”",
        honestBridge: "“My production depth is on enterprise SBCs and UC platforms; for cloud-native service fleets, I translate those exact SIP/RTP invariants into decoupled signaling/media telemetry and practice Linux-level verification in isolated labs.”"
      },
      {
        id: "trap2",
        name: "Trap 2 — The Wireshark Magician",
        interviewer: "“At 2 AM a customer reports one-way audio. You run tcpdump on the media host and see zero incoming RTP. What is your root cause?”",
        losingAnswer: "“Zero incoming RTP proves the carrier stopped sending audio — I'd immediately page the carrier.”",
        winningAnswer: "“An empty capture on one interface only proves packets didn't reach that observation point. Before blaming the carrier, I verify the capture interface and BPF filter, check kernel pcap drop counters, confirm negotiated SDP c=/m=/sendrecv, and compare pre-DNAT ingress drop counters against the internal socket.”",
        honestBridge: "“I treat an empty trace as a starting clue, never proof—I always pair capture evidence with interface/firewall drop counters and synchronized timestamps across two hops.”"
      },
      {
        id: "trap3",
        name: "Trap 3 — The 900-Millisecond Promise",
        interviewer: "“We configured BFD at 300 ms with multiplier 3. Does that mean voice calls fail over seamlessly in 900 ms?”",
        losingAnswer: "“Yes, BFD 300×3 guarantees 900 ms failover with zero dropped calls.”",
        winningAnswer: "“No. 900 ms is only the local BFD failure-detection time (remote multiplier × max(local required RX, remote desired TX)). After detection, BGP must withdraw and reconverge routes, the router must reprogram its FIB, and even then active-active routing shifts new call setups subject to capacity headroom—existing calls have no guaranteed hitless migration.”",
        honestBridge: "“I always separate BFD detection, BGP/FIB convergence, and voice media recovery into distinct timelines, and check destination headroom before shifting load.”"
      },
      {
        id: "trap4",
        name: "Trap 4 — The Dangerous Automation Engineer",
        interviewer: "“Write a quick Python script that pings a carrier with SIP OPTIONS every 10 seconds and auto-drains the region if it fails.”",
        losingAnswer: "“Easy—subprocess with shell=True calling sipsak, and if it fails, call drain-region automatically.”",
        winningAnswer: "“I wouldn't auto-drain a region on a single OPTIONS failure. First, validate inputs, use shell=False with explicit timeouts, and separate monitoring failure from carrier failure. Second, require fresh independent health signals plus verified spare capacity. Third, enforce dry-run defaults, shared locking, cooldown, and a circuit-breaker cap of at most one target fleet-wide with verified rollback.”",
        honestBridge: "“My strongest production experience is in telecom troubleshooting. I don't want to overstate my Linux or Python background—I design bounded, idempotent health-check workflows with strict code review and test them in isolated labs.”"
      },
      {
        id: "trap5",
        name: "Trap 5 — The Inflated STAR Story",
        interviewer: "“Your background mentions a large enterprise migration. What did YOU personally own, what went wrong, and what measurable result did you deliver?”",
        losingAnswer: "“I led the entire 100,000-endpoint migration end-to-end with zero downtime.”",
        winningAnswer: "“Separate overall program scale from personal ownership. State the Situation (program context), Task (your exact assigned scope), Action (specific technical design/troubleshooting decisions YOU made), Verified Result (metrics you can defend), and Reflection (what runbook or guardrail you improved afterward).”",
        honestBridge: "“That headline number describes the overall enterprise program. Let me separate my individual technical responsibilities, the exact failure I diagnosed, and the verified outcome I personally delivered.”"
      }
    ]
  }
};

/* v1.1 — Simulated Live Triage Console probes, progressive hints & Bar-Raiser Debriefs (all synthetic) */
window.STUDIO_LABS_V11 = {
  lab1: {
    probes: [
      { id: "p1", label: "Inspect SDP / Contact Flow", status: "ok", cmd: "sngrep -I /var/tmp/cap/sip-lab.pcap  (leg A SDP answer)", lines: [
        ["dim", "200 OK  Contact: <sip:198.51.100.10:5061;transport=tls>"],
        ["ok", "c=IN IP4 198.51.100.10   m=audio 40000 RTP/AVP 0 101"],
        ["ok", "a=sendrecv   -> SDP negotiation is healthy; codec PCMU agreed"]] },
      { id: "p2", label: "Run sngrep", status: "ok", cmd: "sngrep -d any port 5060 or port 5061", lines: [
        ["ok", "INVITE -> 100 Trying -> 183 Session Progress -> 200 OK -> ACK   (dialog CONFIRMED)"],
        ["ok", "Call duration 04:12 — no BYE, no 32s Timer-H drop"],
        ["dim", "Signaling is UP. One-way audio is therefore a MEDIA-plane problem."]] },
      { id: "p3", label: "Run tcpdump (return RTP)", status: "fault", cmd: "timeout 20 tcpdump -ni eth0 'udp and host 203.0.113.20'", lines: [
        ["ok", "203.0.113.20.20000 > 198.51.100.10.40000: UDP, length 214   (x1480)"],
        ["ok", "198.51.100.10.40000 > 203.0.113.20.20000: UDP, length 214   (x1480)"],
        ["fault", "eth1 (post-DNAT relay side): 0 packets from 203.0.113.20  <-- return RTP never reaches relay"]] },
      { id: "p4", label: "Check CloudWatch / BGP", status: "warn", cmd: "vtysh -c 'show bgp summary' ; cloudwatch directional RTP RX metric", lines: [
        ["ok", "BGP neighbors: all Established | BFD peers: up (detect 900 ms)"],
        ["warn", "CloudWatch dashboard 'SIP OPTIONS' = GREEN (signaling probe only)"],
        ["fault", "Directional metric ReturnRtpPacketsRx (Carrier A) = 0 for 20 min  <-- blind spot"]] },
      { id: "p5", label: "Check Ingress Drop Counters", status: "fault", cmd: "nft list chain inet filter ingress", lines: [
        ["fault", "ip saddr 203.0.113.0/24 udp dport 40000-49999 counter packets 1480 bytes 316720 drop"],
        ["fault", "Counter climbs in lock-step with carrier TX  -> FIRST missing hop = ingress VIP pre-DNAT"]] }
    ],
    hints: [
      "Start by separating planes: if the call stays up for minutes, signaling works. Look at media.",
      "Compare the observation points A -> B -> C -> D and find where RX first becomes 0 (D shows the downstream effect on the agent).",
      "Observation B shows packets ON the wire but the nft ingress drop counter = +1,480. That is the drop point."
    ],
    debrief: [
      { q: "Q1 — First missing hop", right: "B wins: it names the exact device + direction + pre/post-DNAT position, and it is proven by two independent signals (ingress drop counter +1,480 and 0 pkts post-DNAT).",
        wrong: ["A fails: Observation A shows Carrier A transmitting 1,480 continuous packets — blaming the carrier without evidence is the classic trap.", "C fails: the SDP shows a=sendrecv and the carrier is clearly sending; direction attributes are not the fault.", "D fails: each RTP direction has its own SSRC, and B2BUA relays rewrite SSRCs, so differing SSRCs are normal."],
        signal: "Bar-Raiser signal: Dive Deep — follow the packets hop by hop instead of trusting a green dashboard." },
      { q: "Q2 — Safest first remediation", right: "C wins: scoped, reversible, targets the proven drop point, preserves active dialogs, and is verifiable (RX counters + two-way synthetic audio).",
        wrong: ["A fails: BGP/BFD are healthy; a regional failover adds blast radius and drops established calls.", "B fails: the relay is sending 1,480 pkts, so restarting it is unnecessary and drops live calls.", "D fails: flushing nftables is a Red-Line security violation."],
        signal: "Bar-Raiser signal: Ownership + Bias for Action with the smallest safe change." }
    ]
  },
  lab2: {
    probes: [
      { id: "p1", label: "Check BGP Summary", status: "ok", cmd: "vtysh -c 'show bgp summary'", lines: [
        ["ok", "Neighbor 203.0.113.1 AS64512  State=Established  Up/Down 12d03h  PfxRcd 48"],
        ["ok", "Neighbor 192.0.2.201  AS64520  State=Established  PfxRcd 12"]] },
      { id: "p2", label: "Check BFD Peers", status: "ok", cmd: "vtysh -c 'show bfd peers brief'", lines: [
        ["ok", "Peer 203.0.113.1  Status=up  LocalRX=300ms RemoteTX=300ms Multiplier=3"],
        ["dim", "Detection = 3 x max(300,300) = 900 ms (RFC 5880 local detection only)"]] },
      { id: "p3", label: "Check Direct Connect / CloudWatch", status: "warn", cmd: "aws cloudwatch get-metric-statistics --namespace AWS/DX --metric-name ConnectionState ...", lines: [
        ["warn", "Synthetic DX ConnectionState: flap detected on Carrier A circuit (comparison scenario)"],
        ["dim", "Contrast: in the 02:00 AZ incident DX/BGP were healthy — do not fail over for an ACL fault."]] },
      { id: "p4", label: "Check Region B Headroom", status: "warn", cmd: "capacity report: trunks, SBC sessions, media relay CPU", lines: [
        ["warn", "Region B baseline 45% + Region A 60% = 105% if Carrier A fails  -> OVERLOAD (>90%)"],
        ["ok", "Safe plan: pre-shed / throttle new calls or split across carriers before shifting."]] }
    ],
    hints: [
      "BFD detection time = multiplier x max(local required RX, remote desired TX).",
      "Trigger the Carrier A failure and read the 'Region B Post-Shift Load' KPI.",
      "Anything above 90% after the shift is the capacity trap: check headroom BEFORE failover."
    ],
    challenge: {
      prompt: "Decision: Carrier A link fails, Region A is at 60% and Region B baseline is 45%. What is the bar-raising action?",
      options: [
        { id: "a", text: "Immediately shift 100% of Region A traffic to Region B." },
        { id: "b", text: "Let BFD/BGP reconverge, but first verify Region B headroom; shed or split load because 60% + 45% = 105% exceeds the 90% ceiling." },
        { id: "c", text: "Wait for the BGP hold timer (90 s) — BFD is optional." },
        { id: "d", text: "Restart the BGP session to force faster convergence." }
      ],
      correct: "b",
      debrief: { q: "Failover decision", right: "B wins: it respects fast detection but treats capacity as a first-class constraint and protects call quality.",
        wrong: ["A fails: blind failover overloads Region B (105%), causing congestion and new failures.", "C fails: waiting for the hold timer ignores sub-second BFD detection and prolongs impact.", "D fails: restarting BGP drops the session and adds churn; it is not a recovery tool."],
        signal: "Bar-Raiser signal: Think Big about blast radius and capacity, not just convergence speed." }
    }
  },
  lab3: {
    probes: [
      { id: "p1", label: "Run ss -ulnp", status: "ok", cmd: "ss -ulnp 'sport = :30000'", lines: [["ok", "UNCONN 0 0 192.0.2.10:30000 0.0.0.0:* users:((\"media-relay\",pid=1842,fd=19))"], ["dim", "Recv-Q 0 -> socket bound and draining normally"]] },
      { id: "p2", label: "Run systemctl status", status: "ok", cmd: "systemctl status media-relay --no-pager", lines: [["ok", "Active: active (running) since 01:12 AZ; Main PID 1842"]] },
      { id: "p3", label: "Check conntrack / nft drops", status: "fault", cmd: "conntrack -L -p udp --dport 40000 2>/dev/null | head; nft list chain inet filter ingress", lines: [["fault", "nft ingress: counter packets 1480 drop  (stale rule)"], ["dim", "conntrack shows outbound flows only; no return entries for 40000"]] },
      { id: "p4", label: "Run journalctl", status: "warn", cmd: "journalctl -u media-relay --since '10m ago' --no-pager | tail", lines: [["warn", "02:00:04 media-relay[1842]: call=lab-88210 legA_tx=1480 legA_rx=0"]] }
    ],
    hints: [
      "Prefer read-only commands: status, ss, journalctl, ip route get, nft list.",
      "Any option that restarts, kills, or flushes is a Red Line during an incident.",
      "Bounded captures need: -n, a size cap (-C/-W), a timeout, and a scoped BPF filter."
    ],
    debrief: [
      { q: "Step 1 — daemon & socket", right: "b wins: read-only status + scoped ss proves the process is healthy and bound to UDP/30000.", wrong: ["a fails: restarting media-relay drops every active RTP dialog.", "c fails: kill -9 is destructive and destroys evidence."], signal: "Bar-Raiser: do no harm while gathering evidence." },
      { q: "Step 2 — bounded capture", right: "b wins: timeout + -n + snaplen 160 + ring buffer -C 10 -W 4 + scoped filter + safe path.", wrong: ["a fails: unbounded capture on 'any' into /var/log risks disk exhaustion.", "c fails: no -n, no size bound, and -G/-W rotation caveats."], signal: "Bar-Raiser: operational safety under pressure." },
      { q: "Step 3 — logs, route, drops", right: "a wins: journal for the unit + kernel route + nft ingress counters reveal the stale drop rule.", wrong: ["b fails: nft flush ruleset is a Red-Line security violation.", "c fails: unbounded grep misses journald structure, routing and drop counters."], signal: "Bar-Raiser: Dive Deep to the kernel counter." }
    ]
  },
  lab4: {
    probes: [
      { id: "p1", label: "Static Lint (bandit-style)", status: "fault", cmd: "python3 -m py_compile auto_drain.py && lint auto_drain.py", lines: [["fault", "L4: subprocess call with shell=True and f-string interpolation"], ["fault", "L3: sys.argv[1] used without validation"], ["warn", "no timeout= on subprocess calls"]] },
      { id: "p2", label: "Dry-Run Trace", status: "fault", cmd: "./auto_drain.py --dry-run  (flag does not exist)", lines: [["fault", "Script has no --dry-run mode; executes drain-region --force immediately"]] },
      { id: "p3", label: "Blast Radius Review", status: "fault", cmd: "inspect loop: for region in ['us-west-lab','us-east-lab']", lines: [["fault", "Loops over ALL regions; no max-1 cap, no spare-capacity check"]] },
      { id: "p4", label: "Concurrency / Lock Check", status: "warn", cmd: "check for flock / distributed lock / idempotency key", lines: [["warn", "No lock: overlapping cron + alarm invocations can race"]] }
    ],
    hints: [
      "Look at how external input reaches the shell (line 3-4).",
      "Ask: what single signal triggers the drain (line 5)?",
      "Ask: how many regions can be drained at once, and what stops two runs racing (lines 6-7)?"
    ],
    debrief: [
      { q: "Code review — all 4 hazards", right: "Selecting all four wins: shell injection/timeouts, single-signal trigger, fleet-wide blast radius, and missing lock/dry-run/idempotency/rollback. A reviewer must catch every hazard, not just the obvious one.",
        wrong: ["Missing shell=True: remote input reaches a shell — command injection.", "Missing single-signal: one OPTIONS timeout can drain healthy capacity.", "Missing blast radius: draining every region is a self-inflicted total outage.", "Missing lock/dry-run: concurrent runs race and there is no safe preview or rollback."],
        signal: "Bar-Raiser signal: Insist on the Highest Standards for automation guardrails." }
    ]
  },
  lab5: {
    probes: [
      { id: "p1", label: "Interviewer Intent Decoder", status: "ok", cmd: "what is the interviewer really testing?", lines: [["ok", "Depth of fundamentals + honesty about scope + structured reasoning under pressure."]] },
      { id: "p2", label: "Evidence Checklist", status: "warn", cmd: "STAR: Situation / Task / Action / Result / Reflection", lines: [["warn", "Separate program scale from YOUR actions; quantify results; end with what you learned."]] },
      { id: "p3", label: "Red-Flag Detector", status: "fault", cmd: "scan answer for inflation or blame", lines: [["fault", "Claiming tools or production experience you cannot defend under 3 follow-ups = credibility loss."], ["fault", "Blaming the carrier before evidence = weak Ownership."]] }
    ],
    hints: [
      "Answer the technical invariant first (what stays the same), then what changes operationally.",
      "Use evidence: counters, captures, directionality — never a guess.",
      "Bridge honestly: state real depth, label lab practice as lab practice."
    ],
    debrief: [
      { q: "Trap handling", right: "The winning answer leads with protocol invariants and evidence, then bridges honestly to labeled lab practice.",
        wrong: ["The losing answer jumps to appliance commands or blames a third party without evidence.", "Inflating scope or claiming unverified production experience collapses under follow-up questions."],
        signal: "Bar-Raiser signal: Earn Trust — be precise and honest about scope." }
    ]
  }
};
