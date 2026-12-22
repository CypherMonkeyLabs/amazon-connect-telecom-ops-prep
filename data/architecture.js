/* Illustrative Lab — Archify-Style 4-Layer Interactive SVG Architecture Data */
window.STUDIO_ARCHITECTURE = {
  layers: [
    {
      id: "layerA",
      badge: "Layer A",
      icon: "🛂",
      title: "Enterprise SBC → Service-Oriented B2BUA",
      subtitle: "Translating Cisco CUBE, Ribbon, AudioCodes & Oracle ACME into decomposed cloud signaling + media relay microservices (Illustrative Lab)",
      accent: "#7044B5",
      bg: "#F7F4FF",
      nodes: [
        {
          id: "legacy-sbc", x: 55, y: 120, w: 220, h: 118, fill: "#FFE4D5", stroke: "#B84A14",
          icon: "🧱", title: "Enterprise SBC Pair", tag: "CUBE · Ribbon · ACME",
          ports: "SIP 5060/5061 · RTP 16384-32767",
          role: "Monolithic active/standby appliance terminating carrier SIP trunks, topology hiding, codec transcoding, and local dial-peer routing.",
          protocols: "SIP/TLS (TCP 5061), SIP/UDP (5060), RTP/SRTP (UDP 16384-32767)",
          rfc: "RFC 3261 (SIP), RFC 7092 (B2BUA Taxonomy), RFC 3264 (SDP Offer/Answer)",
          failureMode: "HA failover drops active dialogs if state replication lags; static dial-peers drift across clusters; single box couples signaling and media blast radius.",
          safeCheck: "Inspect SIP dialog legs separately: verify inbound INVITE/200 OK/ACK on Leg 1 and outbound INVITE/200 OK/ACK on Leg 2 without altering production dial-peers.",
          redLine: "PROHIBITED: Restarting the SBC daemon or clearing all active SIP calls/registrations during a localized one-way audio incident."
        },
        {
          id: "sip-b2bua", x: 355, y: 65, w: 230, h: 110, fill: "#EDE5FF", stroke: "#7044B5",
          icon: "🛂", title: "Cloud SIP Signaling B2BUA", tag: "192.0.2.20:5061",
          ports: "TCP/5061 (SIP/TLS)",
          role: "Horizontally scaled signaling control plane. Terminates Carrier Dialog A and originates Agent/Cloud Dialog B independently (early offer or delayed offer).",
          protocols: "SIP over TLS 1.3 (TCP/5061), mTLS certificate validation, RFC 3264 SDP negotiation",
          rfc: "RFC 7092 (B2BUA), RFC 3264 (Offer/Answer), RFC 5626 (Outbound)",
          failureMode: "Signaling succeeds (200 OK + ACK) while SDP advertises an unreachable media VIP or blocked port — creating silent calls with 100% green SIP metrics.",
          safeCheck: "Correlate Call-ID Leg A with Call-ID Leg B in read-only signaling logs; verify SDP c= and m= lines and sendrecv direction.",
          redLine: "PROHIBITED: Rewriting global SDP templates or disabling TLS peer verification to 'test' signaling."
        },
        {
          id: "media-relay", x: 355, y: 215, w: 230, h: 110, fill: "#D8F8E8", stroke: "#08765F",
          icon: "🎚️", title: "Media Relay Anchor Fleet", tag: "192.0.2.10:30000",
          ports: "UDP/30000-39999 (RTP/SRTP)",
          role: "Dedicated Linux media plane anchoring RTP/SRTP streams, translating NAT/VIP ports (198.51.100.10:40000 → 192.0.2.10:30000), and isolating carrier and WebRTC legs.",
          protocols: "RTP/RTCP (RFC 3550), SRTP/SDES (RFC 3711), DTLS-SRTP (RFC 5764)",
          rfc: "RFC 3550 (RTP), RFC 3711 (SRTP), RFC 5764 (DTLS-SRTP)",
          failureMode: "Process is active and UDP socket is bound, yet returning carrier RTP is dropped at ingress before DNAT, producing asymmetric zero-byte RX counters.",
          safeCheck: "Compare per-direction RTP packet/byte counters on Leg A (carrier) vs Leg B (browser) and verify UDP socket receive queue with ss -ulnp.",
          redLine: "PROHIBITED: Killing the media relay systemd unit or flushing iptables/nftables globally on a live node."
        },
        {
          id: "webrtc-edge", x: 670, y: 120, w: 220, h: 118, fill: "#DDF2FF", stroke: "#1766AB",
          icon: "🌐", title: "WebRTC / TURN Edge", tag: "198.51.100.12:3478",
          ports: "UDP/TCP 3478 · 443 (STUN/TURN/DTLS)",
          role: "Bridges browser softphones across corporate firewalls/NAT using STUN reflexive discovery, TURN relay allocation, ICE candidate nomination, and DTLS-SRTP.",
          protocols: "ICE (RFC 8445), STUN (RFC 8489), TURN (RFC 8656), DTLS-SRTP (RFC 5764)",
          rfc: "RFC 8445 (ICE), RFC 8656 (TURN), RFC 5764 (DTLS-SRTP)",
          failureMode: "Symmetric NAT blocks direct UDP; browser falls back to TURN/TCP-443 or fails ICE nomination; or local audio output device is muted despite healthy SRTP.",
          safeCheck: "Inspect browser WebRTC stats (nominated candidate pair, DTLS state=connected, inbound-rtp packetsReceived, audioLevel).",
          redLine: "PROHIBITED: Assuming a carrier outage before verifying whether the browser leg's inbound-rtp counter is zero or non-zero."
        }
      ],
      edges: [
        { from: "legacy-sbc", to: "sip-b2bua", label: "SIP/TLS 5061 (Dialog A)", color: "#7044B5", dashed: false },
        { from: "legacy-sbc", to: "media-relay", label: "RTP/SRTP (Carrier Leg)", color: "#08765F", dashed: false },
        { from: "sip-b2bua", to: "media-relay", label: "Control API (Alloc/SDP)", color: "#1766AB", dashed: true },
        { from: "sip-b2bua", to: "webrtc-edge", label: "WSS Signaling (Dialog B)", color: "#7044B5", dashed: false },
        { from: "media-relay", to: "webrtc-edge", label: "DTLS-SRTP (Browser Leg)", color: "#08765F", dashed: false }
      ]
    },
    {
      id: "layerB",
      badge: "Layer B",
      icon: "🔀",
      title: "Global Carrier + BGP/BFD Multi-Region Fabric",
      subtitle: "Active-Active Regional Peering, BGP TCP/179, Asynchronous BFD (300ms×3 = 900ms), and Capacity Headroom Guards (Illustrative Lab)",
      accent: "#0D7A8A",
      bg: "#F2FBFD",
      nodes: [
        {
          id: "carrier-a", x: 50, y: 70, w: 215, h: 112, fill: "#D5F5F8", stroke: "#0D7A8A",
          icon: "📡", title: "Carrier A Peering (AS 64512)", tag: "203.0.113.20:20000",
          ports: "BGP TCP/179 · BFD UDP/3784",
          role: "Primary PSTN carrier peering into Region A over Direct Connect / dedicated interconnect with BFD fast-failure detection.",
          protocols: "eBGP (TCP/179), Asynchronous BFD (UDP/3784), SIP/TLS, RTP",
          rfc: "RFC 4271 (BGP-4), RFC 5880 (BFD), RFC 5882 (Generic Application of BFD)",
          failureMode: "Link flap or peer reset triggers BFD detection (900 ms) → BGP route withdrawal → FIB convergence → new call reroute (existing calls may still drop).",
          safeCheck: "Check BGP session uptime, negotiated hold timer, received prefix count, and BFD local detection time (mult × max(local_rx, remote_tx)).",
          redLine: "PROHIBITED: Manually shutting down a healthy BGP neighbor to 'fix' a single-VIP media ingress drop."
        },
        {
          id: "carrier-b", x: 50, y: 225, w: 215, h: 112, fill: "#DDF2FF", stroke: "#1766AB",
          icon: "🛰️", title: "Carrier B Peering (AS 64513)", tag: "203.0.113.80:20000",
          ports: "BGP TCP/179 · BFD UDP/3784",
          role: "Secondary carrier peering into Region B for active-active diversity, LOCAL_PREF / AS_PATH / MED traffic engineering.",
          protocols: "eBGP (TCP/179), BFD (UDP/3784), ECMP",
          rfc: "RFC 4271 (BGP-4), RFC 5880 (BFD)",
          failureMode: "Overflow traffic exceeds Region B trunk/SBC capacity ceiling (headroom trap), turning a single-carrier issue into dual-region congestion.",
          safeCheck: "Verify current channel utilization and spare headroom (>=40% buffer) in Region B before shifting traffic.",
          redLine: "PROHIBITED: Shifting 100% of Region A traffic to Region B without checking concurrent call headroom and CPS limits."
        },
        {
          id: "region-a", x: 365, y: 70, w: 235, h: 112, fill: "#FFF3BD", stroke: "#885000",
          icon: "🌎", title: "Region A Voice Cell (us-west-lab)", tag: "VIP 198.51.100.10",
          ports: "BGP/BFD + Media Ingress",
          role: "Active-Active primary voice region serving 60% steady-state call load. Hosts public media VIP 198.51.100.10 and internal relay 192.0.2.10.",
          protocols: "BGP LOCAL_PREF 200, BFD 300ms×3, DNAT/Stateful Ingress",
          rfc: "RFC 4271, RFC 5880",
          failureMode: "BGP & BFD remain 100% UP while an ingress packet filter drops return RTP — routing health checks stay green because TCP/179 and BFD are unaffected.",
          safeCheck: "Segment telemetry by Region + Carrier + Direction before considering any routing policy change.",
          redLine: "PROHIBITED: Evacuating an entire region when only one media ingress ACL is broken."
        },
        {
          id: "region-b", x: 365, y: 225, w: 235, h: 112, fill: "#D8F8E8", stroke: "#08765F",
          icon: "🌍", title: "Region B Voice Cell (us-east-lab)", tag: "VIP 198.51.100.90",
          ports: "BGP/BFD + Active-Active",
          role: "Active-Active peer voice region serving 40% steady-state load. Ready for new call setups if Region A is genuinely degraded and capacity allows.",
          protocols: "BGP LOCAL_PREF 150, BFD 300ms×3, Synthetic Canaries",
          rfc: "RFC 4271, RFC 5880",
          failureMode: "Active-active shifts NEW calls only; existing mid-dialog RTP calls have no guaranteed hitless migration across regions.",
          safeCheck: "Confirm Region B synthetic calls, CPS headroom, and unaffected error rates stay green.",
          redLine: "PROHIBITED: Promising interviewers that BFD 900 ms means zero dropped words or hitless mid-call regional failover."
        },
        {
          id: "global-router", x: 685, y: 145, w: 205, h: 118, fill: "#EDE5FF", stroke: "#7044B5",
          icon: "🧭", title: "Global Call Routing Plane", tag: "Policy + Headroom Guard",
          ports: "Health Probes · Canary Checks",
          role: "Weighted active-active call distribution enforcing capacity ceilings, hysteresis, and circuit-breaker caps (max 1 target drained fleet-wide).",
          protocols: "Multi-signal health scoring (Signaling + Media + Synthetic Calls)",
          rfc: "Operational Resiliency Pattern (Illustrative Lab)",
          failureMode: "Acting on a single SIP OPTIONS probe causes false drains or cascading failovers.",
          safeCheck: "Cross-check independent regional synthetic calls + carrier-specific RTP drop rates before changing weights.",
          redLine: "PROHIBITED: Auto-draining both regions simultaneously on a monitoring timeout."
        }
      ],
      edges: [
        { from: "carrier-a", to: "region-a", label: "eBGP TCP/179 + BFD 300ms×3", color: "#0D7A8A", dashed: false },
        { from: "carrier-b", to: "region-b", label: "eBGP TCP/179 + BFD 300ms×3", color: "#1766AB", dashed: false },
        { from: "carrier-a", to: "region-b", label: "Backup AS_PATH Prepend", color: "#455C77", dashed: true },
        { from: "region-a", to: "global-router", label: "Telemetry + Synthetic Probes", color: "#7044B5", dashed: false },
        { from: "region-b", to: "global-router", label: "Telemetry + Headroom %", color: "#08765F", dashed: false }
      ]
    },
    {
      id: "layerC",
      badge: "Layer C",
      icon: "🐧",
      title: "Linux + Python/Bash Operations Plane",
      subtitle: "From systemd & ss sockets to bounded tcpdump ring buffers, conntrack, and circuit-breaker drain automation (Illustrative Lab)",
      accent: "#08765F",
      bg: "#F4FCF7",
      nodes: [
        {
          id: "systemd-proc", x: 50, y: 75, w: 215, h: 112, fill: "#D8F8E8", stroke: "#08765F",
          icon: "⚙️", title: "systemd + Media Daemon", tag: "media-relay.service",
          ports: "PID 1842 · active (running)",
          role: "Manages the Linux media relay process lifecycle, file descriptor limits (LimitNOFILE), CPU affinity, and structured journald logging.",
          protocols: "systemd unit, journalctl -u media-relay --since '10m ago'",
          rfc: "Linux systemd.service(5) & journalctl(1)",
          failureMode: "Unit shows 'active (running)' and zero crashes even while zero RTP packets reach the socket — process health ≠ packet delivery.",
          safeCheck: "systemctl status media-relay --no-pager && journalctl -u media-relay -n 40 --no-pager",
          redLine: "PROHIBITED: Blindly running systemctl restart on a healthy media daemon, which drops all active calls on that host."
        },
        {
          id: "socket-net", x: 50, y: 225, w: 215, h: 112, fill: "#DDF2FF", stroke: "#1766AB",
          icon: "🔌", title: "Kernel Socket & Netfilter", tag: "192.0.2.10:30000",
          ports: "UDP/30000 · conntrack · nftables",
          role: "Linux kernel networking stack: socket binding (ss -ulnp), routing table (ip route get), conntrack NAT translations, and ingress packet filters.",
          protocols: "UDP sockets, Netfilter/nftables counters, iproute2",
          rfc: "Linux ss(8), ip-route(8), nft(8)",
          failureMode: "Stale ingress drop rule increments drop counter before DNAT ever translates 198.51.100.10:40000 → 192.0.2.10:30000.",
          safeCheck: "ss -ulnp 'sport = :30000' && ip route get 203.0.113.20 && nft list ruleset (read-only counter check)",
          redLine: "PROHIBITED: Running nft flush ruleset or disabling host firewall rules in production."
        },
        {
          id: "tcpdump-cap", x: 365, y: 145, w: 235, h: 120, fill: "#FFF3BD", stroke: "#885000",
          icon: "📦", title: "Bounded tcpdump Ring Buffer", tag: "-C 10 -W 4 (~40 MB)",
          ports: "eth0 (public) vs eth1 (internal)",
          role: "Disk-safe packet capture comparing pre-ingress/public VIP against internal relay interface to prove the exact hop where RTP disappears.",
          protocols: "BPF filter: udp and host 203.0.113.20 and port 20000",
          rfc: "tcpdump(8) Manual & Wireshark RTP Analysis",
          failureMode: "Unbounded tcpdump -w fills /var disk and crashes logging/voice services; omitting -n triggers slow DNS lookups; ignoring kernel drop counts invalidates results.",
          safeCheck: "timeout 60 tcpdump -ni eth0 -s 160 -C 10 -W 4 -w /var/tmp/cap/rtp.pcap 'udp and host 203.0.113.20'",
          redLine: "PROHIBITED: Running unbounded tcpdump -w /tmp/all.pcap with no -C/-W size cap or timeout on a busy voice server."
        },
        {
          id: "py-auto", x: 680, y: 145, w: 215, h: 120, fill: "#FFE4D5", stroke: "#B84A14",
          icon: "🐍", title: "Safe Python/Bash Ops Gate", tag: "Circuit Breaker · Max 1",
          ports: "shell=False · timeout=5s",
          role: "Automated health collector & guarded drain controller enforcing strict input validation, shared locking, dry-run default, spare capacity check, and 1-target blast-radius cap.",
          protocols: "Python subprocess.run(..., shell=False, timeout=5, check=True)",
          rfc: "Python subprocess Docs & Idempotent Remediation",
          failureMode: "Script with shell=True, no timeout, no lock, and no blast-radius cap drains the entire fleet on a transient monitor timeout.",
          safeCheck: "Run with --dry-run first, verify lock acquisition, inspect independent health signals, and confirm rollback command before execution.",
          redLine: "PROHIBITED: Auto-executing a fleet drain based solely on a single failed SIP OPTIONS probe without capacity or cooldown guards."
        }
      ],
      edges: [
        { from: "systemd-proc", to: "socket-net", label: "Binds UDP/30000 (fd)", color: "#08765F", dashed: false },
        { from: "socket-net", to: "tcpdump-cap", label: "Dual-Interface Evidence", color: "#885000", dashed: false },
        { from: "systemd-proc", to: "py-auto", label: "Health Metrics + Logs", color: "#1766AB", dashed: true },
        { from: "tcpdump-cap", to: "py-auto", label: "Sanitized Drop Counters", color: "#B84A14", dashed: true }
      ]
    },
    {
      id: "layerD",
      badge: "Layer D",
      icon: "🚨",
      title: "02:00 AZ One-Way Audio Incident Overlay",
      subtitle: "Live Animated SIP/RTP Packet Flow — Break NAT/Return Path vs Apply Fix (Single Locked Synthetic Incident)",
      accent: "#B8335A",
      bg: "#FFF5F8",
      interactiveFlow: true,
      nodes: [
        {
          id: "inc-browser", x: 35, y: 145, w: 180, h: 118, fill: "#DDF2FF", stroke: "#1766AB",
          icon: "🎧", title: "Agent Browser", tag: "198.51.100.44:54210",
          ports: "WebRTC DTLS-SRTP",
          role: "Contact-center agent softphone. Mic audio flows out cleanly; headset hears complete silence while fault is active.",
          protocols: "ICE + DTLS-SRTP over UDP/3478",
          rfc: "RFC 8445, RFC 5764",
          failureMode: "Browser outbound-rtp climbs normally (1,480 pkts); inbound-rtp stays at 0 because no carrier RTP reaches the relay to forward.",
          safeCheck: "Confirm ICE state=connected, DTLS state=connected, and audio output device is unmuted before blaming carrier.",
          redLine: "PROHIBITED: Telling the agent to reboot their laptop without checking inbound-rtp packet counters."
        },
        {
          id: "inc-relay", x: 265, y: 145, w: 195, h: 118, fill: "#D8F8E8", stroke: "#08765F",
          icon: "🎚️", title: "Internal Media Relay", tag: "192.0.2.10:30000",
          ports: "UDP/30000 (Bound)",
          role: "Linux media anchor translating between browser DTLS-SRTP and carrier RTP. Process is healthy and listening.",
          protocols: "RTP/RTCP UDP/30000, systemd active",
          rfc: "RFC 3550",
          failureMode: "TX to carrier increments (1,480 pkts); RX from carrier is 0 pkts because return traffic never passes the public ingress filter.",
          safeCheck: "ss -ulnp 'sport = :30000' + bounded tcpdump on internal eth1 showing TX only, zero RX.",
          redLine: "PROHIBITED: Restarting media-relay.service (drops all healthy calls and fixes nothing)."
        },
        {
          id: "inc-vip", x: 510, y: 145, w: 195, h: 118, fill: "#FFE0E9", stroke: "#B8335A",
          icon: "🛡️", title: "Public Ingress / DNAT", tag: "198.51.100.10:40000",
          ports: "Stale ACL Drop Point",
          role: "Public media VIP performing DNAT (198.51.100.10:40000 → 192.0.2.10:30000). THIS IS THE EXACT FAULT POINT.",
          protocols: "DNAT + Stateful/Stateless Ingress Filter",
          rfc: "RFC 5737 (Lab IPs), Netfilter Packet Path",
          failureMode: "Stale ingress rule drops returning UDP from 203.0.113.20:20000 → 198.51.100.10:40000 before DNAT; drop counter increments with every 20 ms RTP packet.",
          safeCheck: "Compare pre-DNAT ingress capture/drop counter vs post-DNAT internal capture to prove the drop occurs right here.",
          redLine: "PROHIBITED: Flushing all firewall rules or failing over the entire region via BGP."
        },
        {
          id: "inc-carrier", x: 755, y: 145, w: 175, h: 118, fill: "#EDE5FF", stroke: "#7044B5",
          icon: "📡", title: "Carrier A SBC", tag: "203.0.113.20:20000",
          ports: "SIP 5061 ✓ · RTP 20000",
          role: "External PSTN carrier edge. SIP/TLS 200 OK succeeded; carrier hears agent clearly and transmits caller RTP to 198.51.100.10:40000.",
          protocols: "SIP/TLS, RTP G.711u (20 ms / 50 pps)",
          rfc: "RFC 3261, RFC 3550",
          failureMode: "Carrier is transmitting valid RTP to the negotiated SDP c=/m= endpoint — blaming the carrier without proof wastes 45 minutes.",
          safeCheck: "Verify SDP c=198.51.100.10 m=audio 40000 sendrecv and confirm carrier RTP arrives at the public ingress edge.",
          redLine: "PROHIBITED: Opening a blind 'Carrier A is broken' P1 ticket before checking your own ingress drop counters."
        }
      ],
      edges: [
        { from: "inc-browser", to: "inc-relay", label: "Outbound RTP ✓", color: "#08765F", dir: "fwd" },
        { from: "inc-relay", to: "inc-vip", label: "Outbound RTP ✓", color: "#08765F", dir: "fwd" },
        { from: "inc-vip", to: "inc-carrier", label: "Outbound RTP ✓", color: "#08765F", dir: "fwd" },
        { from: "inc-carrier", to: "inc-vip", label: "Return RTP (203.0.113.20:20000)", color: "#B8335A", dir: "rev-arrives" },
        { from: "inc-vip", to: "inc-relay", label: "DROPPED before DNAT ✕", color: "#B8335A", dir: "rev-drop" },
        { from: "inc-relay", to: "inc-browser", label: "Silence (0 pkts) ✕", color: "#B8335A", dir: "rev-drop" }
      ]
    }
  ]
};

/* v1.1 — 3D Perspective Stage view presets (angles clamped: rotateX -35..35, rotateY -40..40; zoom 80..140%) */
window.STUDIO_ARCH_3D = {
  limits: { rxMin: -35, rxMax: 35, ryMin: -40, ryMax: 40, zoomMin: 80, zoomMax: 140 },
  defaultPreset: "flat" /* v2: flat by default for label readability at 1024x664; 3D presets remain one click away */,
  presets: [
    { id: "flat", label: "▭ 2D Flat", rx: 0, ry: 0, zoom: 100 },
    { id: "iso", label: "🧊 3D Isometric", rx: 32, ry: -34, zoom: 90 },
    { id: "hero", label: "🎬 3D Hero Tilt", rx: 16, ry: -14, zoom: 100 },
    { id: "reset", label: "↺ Reset", rx: 16, ry: -14, zoom: 100 }
  ],
  layerDepth: { layerA: 26, layerB: 30, layerC: 28, layerD: 34 }
};
