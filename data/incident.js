/* Illustrative Lab — Locked 02:00 AZ Synthetic Incident Model (Zero PII, RFC 5737 IPs) */
window.STUDIO_INCIDENT = {
  id: "INC-0200-AZ-ONEWAY",
  title: "02:00 AZ — One-Way Audio (Carrier Return RTP Dropped at Ingress)",
  timestamp: "02:00 AZ (Simulated Lab)",
  disclaimer: "Independent educational simulation. All calls, addresses, metrics and actions are synthetic. This is neither an Amazon architecture disclosure nor a production runbook. No affiliation or endorsement is implied. Use only in an isolated lab. The exercise makes no claim of personal employment or production experience.",
  endpoints: {
    browserAgent: { label: "Agent Softphone (WebRTC)", ip: "198.51.100.44", port: 54210, role: "Browser ICE/DTLS-SRTP endpoint" },
    turnRelay: { label: "Cloud WebRTC / TURN Edge", ip: "198.51.100.12", port: 3478, role: "STUN/TURN + DTLS-SRTP termination" },
    publicMediaRelay: { label: "Public Media Relay VIP", ip: "198.51.100.10", port: 40000, role: "Public ingress/egress RTP VIP (DNAT to internal relay)" },
    internalMediaRelay: { label: "Internal Media Relay (Linux)", ip: "192.0.2.10", port: 30000, role: "B2BUA media anchor process (udp/30000)" },
    sipControlPlane: { label: "SIP Signaling B2BUA", ip: "192.0.2.20", port: 5061, role: "SIP/TLS dialog control (two independent dialogs)" },
    carrierEdge: { label: "Carrier A SBC Edge", ip: "203.0.113.20", port: 20000, role: "PSTN Carrier A SIP/RTP peering edge" },
    carrierBackup: { label: "Carrier B SBC Edge (Region B)", ip: "203.0.113.80", port: 20000, role: "Secondary carrier active-active edge" }
  },
  statusBroken: {
    sipSignaling: { state: "ok", label: "SIP/TLS 200 OK + ACK", detail: "Two dialogs established cleanly on tcp/5061" },
    iceDtls: { state: "ok", label: "ICE Nominated + DTLS-SRTP", detail: "Browser ↔ Cloud WebRTC leg healthy in both directions" },
    bgpBfd: { state: "ok", label: "BGP/BFD Sessions Up", detail: "TCP/179 established; BFD 300ms×3 = 900ms green on both regions" },
    outboundRtp: { state: "ok", label: "Browser → Relay → Carrier", detail: "1,480 packets sent; carrier hears agent clearly" },
    returnRtp: { state: "fail", label: "Carrier → Relay → Browser", detail: "0 packets delivered to 192.0.2.10:30000 — stale ingress ACL drops 203.0.113.20:20000 → 198.51.100.10:40000 before DNAT" }
  },
  statusFixed: {
    sipSignaling: { state: "ok", label: "SIP/TLS 200 OK + ACK", detail: "Two dialogs established cleanly on tcp/5061" },
    iceDtls: { state: "ok", label: "ICE Nominated + DTLS-SRTP", detail: "Browser ↔ Cloud WebRTC leg healthy in both directions" },
    bgpBfd: { state: "ok", label: "BGP/BFD Sessions Up", detail: "No unnecessary regional failover executed" },
    outboundRtp: { state: "ok", label: "Browser → Relay → Carrier", detail: "1,500 packets sent; 0.0% loss, 4.2 ms jitter" },
    returnRtp: { state: "ok", label: "Carrier → Relay → Browser", detail: "1,500 packets received on 192.0.2.10:30000 — ingress permit restored, DNAT active, two-way synthetic audio verified" }
  },
  rootCause: "A stale ingress packet-filter rule on the public media edge drops returning carrier RTP (203.0.113.20:20000 → 198.51.100.10:40000) before destination NAT to internal relay 192.0.2.10:30000. SIP, ICE, DTLS, BGP, and BFD all report healthy.",
  fixAction: "Restore the scoped ingress permit rule for Carrier A media subnet 203.0.113.0/24 → 198.51.100.10 udp/40000-49999, verify receive counters increment on 192.0.2.10:30000, and run synthetic two-way audio confirmation without triggering a regional BGP drain."
};
