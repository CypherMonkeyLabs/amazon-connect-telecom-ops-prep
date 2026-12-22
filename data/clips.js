window.STUDIO_CLIPS_V2 = [
  {
    "id": "clip01",
    "num": 1,
    "module": 1,
    "moduleTitle": "Module 1: How Calls Actually Flow",
    "title": "SIP & RTP in 2 Minutes",
    "subtitle": "Signaling vs. media, SDP offer/answer, B2BUA, and the SIP error codes interviewers love.",
    "badge": "Mod 1 · Clip 1",
    "accent": "#4f46e5",
    "pastel": "#eef2ff",
    "durationSec": 168.6,
    "duration": "2:48",
    "video": "videos/clip01.mp4",
    "audio": "audio/clip01.mp3",
    "scenes": [
      {
        "tag": "01 · TWO PLANES",
        "title": "Every VoIP Call Has Two Planes",
        "start": 0.45,
        "end": 19.539,
        "text": "Every single voice call in telecom splits into two completely separate paths: signaling and media. Signaling sets up and tears down the call using SIP. Media carries your actual voice using RTP. Never forget that split—it solves half of all telecom interview questions."
      },
      {
        "tag": "02 · SIP LADDER",
        "title": "The Classic SIP Call Setup Ladder",
        "start": 19.539,
        "end": 41.465,
        "text": "Watch how a call connects. The caller sends an INVITE with its media details inside SDP. The receiver replies 100 Trying, then 180 Ringing, and when answered, 200 OK with its own SDP. Finally, the caller sends ACK. Only then does two-way RTP voice start flowing."
      },
      {
        "tag": "03 · SDP OFFER/ANSWER",
        "title": "Reading SDP: The Two Lines That Matter Most",
        "start": 41.465,
        "end": 61.193,
        "text": "When an interviewer asks how you debug audio, immediately mention two SDP lines: the c-line gives the media IP address, and the m-line gives the UDP port and codec list. If either IP or port is private or blocked by a firewall, the call connects—but audio fails."
      },
      {
        "tag": "04 · RTP MEDIA",
        "title": "Inside the RTP Media Stream",
        "start": 61.193,
        "end": 82.437,
        "text": "RTP runs over UDP because voice cannot wait for TCP retransmissions. Each packet carries a sequence number, timestamp, and SSRC stream identifier every twenty milliseconds—fifty packets per second. That means a thirty-second call sends about fifteen hundred packets each way."
      },
      {
        "tag": "05 · 3D TOPOLOGY",
        "title": "Archify 3D: Layered Voice Plane View",
        "start": 82.437,
        "end": 102.101,
        "text": "Picture the stack in three dimensions. At the bottom sits the network and firewall layer. Above it is the RTP media relay plane. On top sits the SIP signaling and routing layer, feeding into Amazon Connect in the AWS cloud. Signaling can succeed on top while media breaks underneath."
      },
      {
        "tag": "06 · B2BUA",
        "title": "SIP Proxy vs. B2BUA (SBC)",
        "start": 102.101,
        "end": 122.107,
        "text": "A SIP proxy simply forwards messages along one dialog. A Back-to-Back User Agent, like an SBC, terminates the inbound call leg and originates a brand-new outbound leg. That lets it hide internal IPs, rewrite SDP headers, enforce security, and anchor media cleanly."
      },
      {
        "tag": "07 · SIP CODES",
        "title": "SIP Status Codes You Must Know Cold",
        "start": 122.107,
        "end": 148.279,
        "text": "Memorize five high-signal SIP error codes. 408 Request Timeout means no response—check firewalls or routing. 486 is Busy Here. 488 Not Acceptable Here means a codec or encryption mismatch. 503 Service Unavailable signals trunk overload or maintenance. And 403 Forbidden means authentication or IP allowlist failed."
      },
      {
        "tag": "08 · SAY IT LIKE A PRO",
        "title": "15-Second Interview Takeaway",
        "start": 148.279,
        "end": 168.199,
        "text": "Here is your interview soundbite: SIP builds the call, SDP exchanges the media IP and port, and RTP carries the voice over UDP. Always check signaling and media independently—because a 200 OK only proves signaling worked, never that voice reached both ears."
      }
    ]
  },
  {
    "id": "clip02",
    "num": 2,
    "module": 1,
    "moduleTitle": "Module 1: How Calls Actually Flow",
    "title": "SBCs, Gateways & Carrier Trunks",
    "subtitle": "How enterprise SBCs, PSTN carriers, TLS/SRTP trunks, and active-active failover connect to AWS.",
    "badge": "Mod 1 · Clip 2",
    "accent": "#0284c7",
    "pastel": "#e0f2fe",
    "durationSec": 168.9,
    "duration": "2:48",
    "video": "videos/clip02.mp4",
    "audio": "audio/clip02.mp3",
    "scenes": [
      {
        "tag": "01 · END-TO-END",
        "title": "From PSTN Caller to Cloud Agent",
        "start": 0.6,
        "end": 19.889,
        "text": "When a customer dials your toll-free number, their call leaves the PSTN carrier, crosses a SIP trunk into your Session Border Controller, traverses encrypted TLS and SRTP links into AWS, and lands inside Amazon Connect. Let us trace every boundary."
      },
      {
        "tag": "02 · SBC ROLES",
        "title": "Why Every Enterprise Needs an SBC",
        "start": 19.889,
        "end": 39.712,
        "text": "Think of a Session Border Controller as a voice-aware firewall and translator combined. It provides topology hiding so carriers never see internal private IPs, normalizes quirky SIP headers between vendors, enforces call admission control, and protects against toll fraud and SIP floods."
      },
      {
        "tag": "03 · TRUNK HEALTH",
        "title": "SIP Trunk Health: OPTIONS Keepalives",
        "start": 39.712,
        "end": 59.193,
        "text": "How does an SBC know a carrier trunk is alive before a real customer fails? It sends periodic SIP OPTIONS pings every few seconds. A 200 OK keeps the trunk in service. Three missed replies mark the trunk out-of-service and automatically reroute new calls to Carrier B."
      },
      {
        "tag": "04 · ENCRYPTION",
        "title": "TLS Signaling + SRTP Media Encryption",
        "start": 59.193,
        "end": 83.517,
        "text": "In modern cloud telecom, unencrypted UDP SIP is a red flag. Signaling runs over mutual TLS on port 5061 so certificates verify both ends. Media runs over SRTP—encrypted with keys negotiated inside SDP or DTLS—keeping customer voice private across every hop."
      },
      {
        "tag": "05 · CODECS",
        "title": "Codec Negotiation: G.711 vs. Opus",
        "start": 83.517,
        "end": 106.412,
        "text": "Codecs trade bandwidth against audio clarity. PSTN carriers almost always use G.711 mu-law at sixty-four kilobits per second—zero licensing cost and universal compatibility. WebRTC agents in Amazon Connect use Opus, which adapts smoothly to home Wi-Fi jitter and packet loss."
      },
      {
        "tag": "06 · GATEWAYS",
        "title": "PSTN Gateways vs. Pure SIP Trunks",
        "start": 106.412,
        "end": 127.749,
        "text": "Legacy sites still have TDM circuits like PRI or T1 lines. A voice gateway converts those legacy circuits into SIP and RTP for your SBC. During cloud migrations, you swing DIDs from PRI gateways onto dual-region SIP trunks without dropping active sites."
      },
      {
        "tag": "07 · TRUNK KPIS",
        "title": "Watching Trunk KPIs in Real Time",
        "start": 127.749,
        "end": 147.828,
        "text": "Operations teams watch four trunk metrics nonstop: Answer-Seizure Ratio, Post-Dial Delay, SIP 5xx error rate, and concurrent channels against capacity limits. If Post-Dial Delay climbs above three seconds or 503s spike, you fail over traffic immediately."
      },
      {
        "tag": "08 · SAY IT LIKE A PRO",
        "title": "15-Second Interview Takeaway",
        "start": 147.828,
        "end": 168.333,
        "text": "Sum it up crisply: Enterprise SBCs sit at the trust boundary for topology hiding, header normalization, and TLS/SRTP termination. Pair dual carriers with OPTIONS health checks and active-active routing so a single carrier outage never takes down customer voice."
      }
    ]
  },
  {
    "id": "clip03",
    "num": 3,
    "module": 2,
    "moduleTitle": "Module 2: Fixing Broken Audio Fast",
    "title": "One-Way Audio Triage Step-by-Step",
    "subtitle": "The exact 4-hop packet-drop method for solving the #1 telecom interview scenario.",
    "badge": "Mod 2 · Clip 3",
    "accent": "#e11d48",
    "pastel": "#ffe4e6",
    "durationSec": 167.9,
    "duration": "2:47",
    "video": "videos/clip03.mp4",
    "audio": "audio/clip03.mp3",
    "scenes": [
      {
        "tag": "01 · 02:00 AZ INCIDENT",
        "title": "The #1 Telecom Incident: One-Way Audio",
        "start": 0.45,
        "end": 18.301,
        "text": "It is 2 A.M. Arizona time. Calls connect normally—200 OK succeeds—and the customer hears the agent clearly. Yet the agent hears total silence. This is the single most common telecom interview scenario. Let us isolate it in under two minutes."
      },
      {
        "tag": "02 · 4-HOP MAP",
        "title": "Always Split Into Four Observation Hops",
        "start": 18.301,
        "end": 35.811,
        "text": "Never guess. Place four observation points along the media path: Hop A at the carrier egress, Hop B at your public ingress VIP before DNAT, Hop C at the internal media relay socket after DNAT, and Hop D at the agent workstation."
      },
      {
        "tag": "03 · PACKET DROP",
        "title": "Pinpointing the Exact Drop Boundary",
        "start": 35.811,
        "end": 55.476,
        "text": "Compare Hop B and Hop C. At Hop B, carrier RTP packets arrive on the wire—all fourteen hundred and eighty of them. At Hop C, behind the firewall and DNAT rule, zero packets arrive. That proves the carrier is innocent; the drop is inside our own ingress firewall!"
      },
      {
        "tag": "04 · SDP CHECK",
        "title": "Check Two: Verify SDP c= and m= Addresses",
        "start": 55.476,
        "end": 79.877,
        "text": "Next, inspect the 200 OK SDP we sent to the carrier. Is the c-line advertising our public VIP, 198.51.100.10, or did a misconfigured NAT leak a private 10-dot or 192.0.2 address? And does the m-line port—UDP 40000—match our open firewall range?"
      },
      {
        "tag": "05 · EVIDENCE",
        "title": "Confirming the Drop Counter in Linux",
        "start": 79.877,
        "end": 97.643,
        "text": "On the ingress host, one read-only command confirms everything: nft list ruleset shows the ingress drop counter incrementing in lockstep with incoming RTP packets on UDP port 40000. Hard proof beats intuition every single time."
      },
      {
        "tag": "06 · TOP CAUSES",
        "title": "Other Top Causes of One-Way Audio",
        "start": 97.643,
        "end": 113.958,
        "text": "In interviews, also mention the other three classic culprits: asymmetric routing where return packets hit the wrong firewall stateful table, SIP ALG mangling headers on a branch router, and NAT pinhole timeouts on long silent holds."
      },
      {
        "tag": "07 · LIVE FIX",
        "title": "Apply the Scoped Fix & Watch Media Recover",
        "start": 113.958,
        "end": 133.004,
        "text": "We add the scoped firewall rule allowing UDP 40000 to DNAT cleanly to internal relay port 30000—without restarting the daemon or dropping active calls. Instantly, Hop C lights up green, packets flow both ways, and the agent hears the caller."
      },
      {
        "tag": "08 · VERIFICATION",
        "title": "Verify Recovery on Live Metrics",
        "start": 133.004,
        "end": 149.319,
        "text": "Never declare victory after one test call. Watch CloudWatch packet-loss and media-drop alarms return to baseline for fifteen minutes, confirm zero new nft_ingress_drop increments, and lock in an automated pre-deploy port-range check."
      },
      {
        "tag": "09 · SAY IT LIKE A PRO",
        "title": "15-Second Interview Takeaway",
        "start": 149.319,
        "end": 167.491,
        "text": "Tell the interviewer: For one-way audio, I check SDP c-line and m-line first, then compare packet counts across four hops—carrier egress, public ingress, internal relay, and agent—to isolate the exact drop boundary in minutes without touching live traffic."
      }
    ]
  },
  {
    "id": "clip04",
    "num": 4,
    "module": 2,
    "moduleTitle": "Module 2: Fixing Broken Audio Fast",
    "title": "Linux sngrep & tcpdump Live Walkthrough",
    "subtitle": "Read-only CLI commands to trace SIP ladders, capture RTP, and prove firewall drops safely.",
    "badge": "Mod 2 · Clip 4",
    "accent": "#ea580c",
    "pastel": "#ffedd5",
    "durationSec": 147.3,
    "duration": "2:27",
    "video": "videos/clip04.mp4",
    "audio": "audio/clip04.mp3",
    "scenes": [
      {
        "tag": "01 · SAFETY FIRST",
        "title": "Golden Rule: Read-Only First!",
        "start": 0.6,
        "end": 18.46,
        "text": "Before you type a single command on a production telecom box, remember the golden rule: read-only diagnostics first. Never blindly restart a media relay or SIP daemon during an active incident—you will drop thousands of live calls and destroy the evidence."
      },
      {
        "tag": "02 · SNGREP",
        "title": "Live sngrep: Visual SIP Call Ladder",
        "start": 18.46,
        "end": 38.859,
        "text": "sngrep is a telecom engineer's best friend. Run sngrep with a port or host filter to see live SIP dialogs right in your terminal. Press Enter on any call to view the exact ladder—INVITE, 180, 200 OK, ACK—and inspect every SDP line side by side."
      },
      {
        "tag": "03 · TCPDUMP",
        "title": "Scoped tcpdump: Proving Packets on the Wire",
        "start": 38.859,
        "end": 56.612,
        "text": "When you need packet-level proof for RTP media, run tcpdump with strict safety flags: -nn disables DNS lookups, -i any captures across interfaces, -c 200 caps packet count, and a host-and-port filter prevents disk bloat."
      },
      {
        "tag": "04 · SOCKET CHECK",
        "title": "Checking Sockets with ss -ulnp",
        "start": 56.612,
        "end": 75.197,
        "text": "Packets reached the NIC, but is the media relay actually listening on the right IP and port? Run ss -ulnp. It instantly prints every listening UDP socket, its bound IP address, and the exact process ID—zero impact on live calls."
      },
      {
        "tag": "05 · CONNTRACK & NFT",
        "title": "Hunting NAT & Firewall Drops: conntrack & nft",
        "start": 75.197,
        "end": 91.628,
        "text": "Now check the Linux kernel tables. conntrack -L filtered by UDP port shows whether NAT translation exists in both directions. And nft list ruleset with counters reveals the exact firewall rule dropping packets."
      },
      {
        "tag": "06 · WIRESHARK",
        "title": "Wireshark RTP Stream Analysis",
        "start": 91.628,
        "end": 110.128,
        "text": "Open your capped pcap in Wireshark and click Telephony, RTP, RTP Streams. Look at four numbers: packet loss percentage, max delta in milliseconds, mean jitter under thirty milliseconds, and whether both forward and reverse SSRCs exist."
      },
      {
        "tag": "07 · HOST HEALTH",
        "title": "Spotting Kernel & NIC Bottlenecks",
        "start": 110.128,
        "end": 127.199,
        "text": "What if audio sounds robotic or choppy instead of silent? Check netstat -su for UDP receive buffer errors, ethtool -S for NIC ring drops, and mpstat for CPU steal on cloud VMs. Voice hates CPU scheduling pauses."
      },
      {
        "tag": "08 · SAY IT LIKE A PRO",
        "title": "15-Second Interview Takeaway",
        "start": 127.199,
        "end": 146.68,
        "text": "Remember your four-tool Linux triage kit: sngrep for SIP ladders, capped tcpdump for wire proof, ss -ulnp for socket bindings, and nft plus conntrack for firewall and NAT drops. Always read-only first, always bounded, never blind-restart."
      }
    ]
  },
  {
    "id": "clip05",
    "num": 5,
    "module": 3,
    "moduleTitle": "Module 3: Amazon Connect & AWS Cloud",
    "title": "Amazon Connect Contact Flows, Lambda & CTRs",
    "subtitle": "Visual walkthrough of Contact Flow Designer, Lambda guardrails, CloudWatch logs, and CTR JSON.",
    "badge": "Mod 3 · Clip 5",
    "accent": "#059669",
    "pastel": "#d1fae5",
    "durationSec": 172.8,
    "duration": "2:52",
    "video": "videos/clip05.mp4",
    "audio": "audio/clip05.mp3",
    "scenes": [
      {
        "tag": "01 · AWS CONNECT STACK",
        "title": "Archify 3D: Amazon Connect Cloud Stack",
        "start": 0.45,
        "end": 20.243,
        "text": "Amazon Connect is a cloud-native contact center built right on AWS. Calls enter through Amazon Connect telephony, execute visual Contact Flows, call AWS Lambda for dynamic data dips, stream Contact Trace Records to Kinesis, and connect agents via WebRTC in the browser."
      },
      {
        "tag": "02 · CONTACT FLOW",
        "title": "Live Contact Flow Designer Walkthrough",
        "start": 20.243,
        "end": 39.929,
        "text": "Watch a real Amazon Connect Contact Flow execute step by step. Every production flow begins with Entry, immediately enables Set Logging Behavior so CloudWatch captures every block, invokes AWS Lambda to look up the caller, checks Hours of Operation, and transfers to the right Queue."
      },
      {
        "tag": "03 · LAMBDA GUARDRAIL",
        "title": "Lambda Integration & the 8-Second Guardrail",
        "start": 39.929,
        "end": 57.46,
        "text": "Interviewers love this detail: Amazon Connect caps synchronous AWS Lambda invocations at eight seconds! Always keep Lambda fast—under two seconds—and ALWAYS wire the Error branch to a graceful fallback queue so a slow database never drops a live caller."
      },
      {
        "tag": "04 · FLOW LOGS",
        "title": "CloudWatch Contact Flow Logs",
        "start": 57.46,
        "end": 73.178,
        "text": "When a caller hits the wrong menu or hears an error prompt, open CloudWatch Logs for your Connect instance. Filter by ContactId to see every single block executed, the exact parameters passed to Lambda, and which error branch fired."
      },
      {
        "tag": "05 · CTR JSON",
        "title": "Inside a Contact Trace Record (CTR)",
        "start": 73.178,
        "end": 93.419,
        "text": "Every finished call emits a Contact Trace Record—a CTR—as structured JSON. Three fields are gold during incident triage: InitiationMethod shows inbound or transfer, Queue shows wait duration, and DisconnectReason reveals whether the customer, agent, or telecom system dropped the call."
      },
      {
        "tag": "06 · DATA PIPELINE",
        "title": "Streaming CTRs & Analytics Pipeline",
        "start": 93.419,
        "end": 111.163,
        "text": "At scale, you never query CTRs one by one. Stream CTRs and Agent Events through Amazon Kinesis Data Streams or Firehose into S3, then run Athena SQL or QuickSight dashboards to spot regional disconnect spikes in seconds."
      },
      {
        "tag": "07 · AGENT CCP",
        "title": "Agent CCP: Browser WebRTC Path",
        "start": 111.163,
        "end": 133.004,
        "text": "Agents answer calls inside the Contact Control Panel—CCP—using WebRTC over UDP port 3478. If an agent reports robotic voice or missed calls, check their VPN split-tunneling, UDP 3478 reachability, and browser mic permissions first."
      },
      {
        "tag": "08 · CLOUDWATCH",
        "title": "CloudWatch Alarms for Amazon Connect",
        "start": 133.004,
        "end": 150.237,
        "text": "Watch four Connect CloudWatch metrics: ContactFlowErrors, CallsBreachingConcurrencyQuota, MissedCalls, and ThrottledCalls. Set Sev-1 alarms on ContactFlowErrors and Concurrency Breaches so you catch broken flows before customers flood support."
      },
      {
        "tag": "09 · SAY IT LIKE A PRO",
        "title": "15-Second Interview Takeaway",
        "start": 150.237,
        "end": 172.397,
        "text": "Nail Amazon Connect in three lines: Always enable Set Logging Behavior and wire every Lambda error branch under the 8-second cap; trace broken calls by ContactId across CloudWatch Logs and CTR DisconnectReason; and keep agent WebRTC UDP 3478 off full-tunnel VPNs."
      }
    ]
  },
  {
    "id": "clip06",
    "num": 6,
    "module": 3,
    "moduleTitle": "Module 3: Amazon Connect & AWS Cloud",
    "title": "Chime Voice Connector, Direct Connect & CloudWatch",
    "subtitle": "Hybrid PSTN-to-AWS SIP trunks, BGP/BFD failover, dual-AZ resilience, and cloud observability.",
    "badge": "Mod 3 · Clip 6",
    "accent": "#0d9488",
    "pastel": "#ccfbf1",
    "durationSec": 163.4,
    "duration": "2:43",
    "video": "videos/clip06.mp4",
    "audio": "audio/clip06.mp3",
    "scenes": [
      {
        "tag": "01 · HYBRID ARCH",
        "title": "Hybrid Telecom: On-Premises to AWS",
        "start": 0.6,
        "end": 21.831,
        "text": "Large enterprises rarely rip and replace their entire telecom network overnight. Instead, they bridge on-premises SBCs into AWS using Amazon Chime SDK Voice Connector and AWS Direct Connect—running hybrid voice safely while migrating queues to Amazon Connect."
      },
      {
        "tag": "02 · VOICE CONNECTOR",
        "title": "Amazon Chime SDK Voice Connector",
        "start": 21.831,
        "end": 43.424,
        "text": "Chime Voice Connector gives you elastic, pay-as-you-go SIP trunking in AWS. Origination routes inbound PSTN calls to your SBCs with weighted priority failover. Termination sends outbound calls from your network to the PSTN—all encrypted with TLS and SRTP."
      },
      {
        "tag": "03 · DX + BFD",
        "title": "Direct Connect + BGP/BFD Fast Failover",
        "start": 43.424,
        "end": 63.865,
        "text": "Standard BGP timers can take ninety seconds to notice a dead fiber link—an eternity for live voice. Enable BFD, Bidirectional Forwarding Detection, over dual Direct Connect circuits. BFD detects link loss in sub-seconds and shifts traffic cleanly to the secondary path."
      },
      {
        "tag": "04 · MULTI-REGION",
        "title": "Dual-Region Active-Active Resilience",
        "start": 63.865,
        "end": 84.904,
        "text": "Never build a single-region voice bottleneck. Run Amazon Connect Global Resiliency across us-west-2 and us-east-1 with Traffic Distribution Groups. If a regional carrier or AWS region degrades, shift percentages smoothly from 50/50 to 100/0 in seconds."
      },
      {
        "tag": "05 · OBSERVABILITY",
        "title": "CloudWatch Metrics That Catch Outages Early",
        "start": 84.904,
        "end": 103.916,
        "text": "Build one clean CloudWatch dashboard for voice ops: SIP 5xx spikes, concurrent calls versus quota, RTP packet loss, and ContactFlowErrors. Pair alarms with PagerDuty or SNS so on-call engineers see degradation before call centers feel it."
      },
      {
        "tag": "06 · CANARY TESTING",
        "title": "Synthetic Canary Calls: Test Before Customers Do",
        "start": 103.916,
        "end": 122.416,
        "text": "Do not wait for angry customers to tell you a toll-free number is broken. Run automated synthetic test calls every five minutes across both carriers, verifying SIP 200 OK, IVR prompt audio, DTMF recognition, and clean disconnect."
      },
      {
        "tag": "07 · SECURITY",
        "title": "Security & Compliance Essentials",
        "start": 122.416,
        "end": 143.625,
        "text": "Highlight security without being asked: TLS 1.2+ for SIP signaling, SRTP for media, KMS encryption for S3 call recordings, IAM least-privilege roles for Lambda, and PCI DTMF redaction so credit card digits never land in logs or recordings."
      },
      {
        "tag": "08 · SAY IT LIKE A PRO",
        "title": "15-Second Interview Takeaway",
        "start": 143.625,
        "end": 162.787,
        "text": "Your cloud architecture summary: Pair Chime Voice Connector with dual Direct Connect circuits running BGP plus BFD for sub-second failover, span two AWS regions with Traffic Distribution Groups, and validate continuously with 5-minute synthetic canary calls."
      }
    ]
  },
  {
    "id": "clip07",
    "num": 7,
    "module": 4,
    "moduleTitle": "Module 4: Winning the Interview",
    "title": "Sev-1 Bridge & 5-Whys COE",
    "subtitle": "How to command a high-severity telecom outage bridge and write an Amazon-grade COE.",
    "badge": "Mod 4 · Clip 7",
    "accent": "#7c3aed",
    "pastel": "#ede9fe",
    "durationSec": 144.9,
    "duration": "2:24",
    "video": "videos/clip07.mp4",
    "audio": "audio/clip07.mp3",
    "scenes": [
      {
        "tag": "01 · SEV-1 BRIDGE",
        "title": "First 5 Minutes on a Sev-1 Voice Bridge",
        "start": 0.6,
        "end": 19.569,
        "text": "When a Sev-1 voice outage hits, chaos is the real enemy. In the first five minutes, establish three clear roles: an Incident Commander who runs the bridge, a Scribe who logs timestamps and decisions, and Technical Leads who investigate in parallel."
      },
      {
        "tag": "02 · BISECT FAST",
        "title": "Parallel Triage: Bisect the Blast Radius",
        "start": 19.569,
        "end": 38.197,
        "text": "Do not troubleshoot serially. Split the team in parallel: one engineer checks carrier SIP trunks and recent change tickets, a second checks CloudWatch and Contact Flows, and a third grabs read-only packet counters. Bisect the fault in ten minutes."
      },
      {
        "tag": "03 · MITIGATE FIRST",
        "title": "Mitigation First, Root Cause Second!",
        "start": 38.197,
        "end": 60.217,
        "text": "Amazon interviewers test this constantly: during a Sev-1, your top priority is restoring customer voice—not writing a PhD thesis on root cause. Shift traffic to Carrier B, roll back the bad rule, or fail over regions first. Investigate deeply after customers are safe."
      },
      {
        "tag": "04 · COMMS CADENCE",
        "title": "Executive & Stakeholder Comms Cadence",
        "start": 60.217,
        "end": 79.144,
        "text": "Update leadership every fifteen minutes on a strict clock—even if the update is still investigating. Use a crisp four-line format: Customer Impact, Current Action, Next Update Time, and Owner. Never speculate or blame a vendor without packet proof."
      },
      {
        "tag": "05 · 5-WHYS COE",
        "title": "The 5-Whys Root Cause Tree",
        "start": 79.144,
        "end": 103.468,
        "text": "After recovery, write a blameless Correction of Errors—a COE. Use 5-Whys to go past surface symptoms. Why was audio one-way? UDP 40000 dropped. Why? Firewall rule missed the expanded RTP range. Why? No automated pre-deploy parity check between SDP config and nftables."
      },
      {
        "tag": "06 · PREVENTION",
        "title": "Preventive Action Items That Actually Stick",
        "start": 103.468,
        "end": 123.76,
        "text": "Weak COEs say 'be more careful next time.' Amazon-grade COEs ship engineering guardrails with owners and due dates: unified infrastructure-as-code for SBC and firewall ports, automated canary calls, and a CloudWatch alarm on ingress drop counters."
      },
      {
        "tag": "07 · SAY IT LIKE A PRO",
        "title": "15-Second Interview Takeaway",
        "start": 123.76,
        "end": 144.265,
        "text": "In any Sev-1 question, hit four beats: assign Commander/Scribe/Tech roles, mitigate customer impact first via failover or rollback, send crisp 15-minute factual updates, and close with a blameless 5-Whys COE that adds automated guardrails."
      }
    ]
  },
  {
    "id": "clip08",
    "num": 8,
    "module": 4,
    "moduleTitle": "Module 4: Winning the Interview",
    "title": "Amazon STAR & Bar-Raiser Answers",
    "subtitle": "How to structure crisp 2-minute STAR stories with real telecom metrics and ace Bar-Raiser probes.",
    "badge": "Mod 4 · Clip 8",
    "accent": "#db2777",
    "pastel": "#fce7f3",
    "durationSec": 121,
    "duration": "2:00",
    "video": "videos/clip08.mp4",
    "audio": "audio/clip08.mp3",
    "scenes": [
      {
        "tag": "01 · STAR PACING",
        "title": "The Amazon STAR Pacing Formula",
        "start": 0.6,
        "end": 19.932,
        "text": "Amazon interviews are deeply behavioral, anchored in Leadership Principles. Keep every STAR answer to about two minutes with strict pacing: fifteen percent Situation, fifteen percent Task, fifty percent YOUR specific Actions using 'I' not 'we', and twenty percent measurable Results."
      },
      {
        "tag": "02 · DIVE DEEP",
        "title": "Leadership Principle: Dive Deep",
        "start": 19.932,
        "end": 37.899,
        "text": "For Dive Deep, walk straight through a packet-level outage. Show how you refused to guess, compared counters across carrier egress and internal relay, spotted the exact firewall drop, mitigated without restarting active calls, and built an automated port-parity test."
      },
      {
        "tag": "03 · OWNERSHIP",
        "title": "Leadership Principle: Ownership & Bias for Action",
        "start": 37.899,
        "end": 54.927,
        "text": "For Ownership, tell a story where you saw a silent risk—like a single-carrier bottleneck or missing failover test—and fixed it proactively before peak season, even though it sat outside your ticket queue. Show calculated risk and clear rollback plans."
      },
      {
        "tag": "04 · BAR-RAISER PROBES",
        "title": "Handling Tough Bar-Raiser Follow-Up Probes",
        "start": 54.927,
        "end": 70.867,
        "text": "Expect sharp follow-ups: What would you do differently today? What trade-off did you reject? How did you know your fix didn't break anything else? Answer calmly with one concrete lesson learned—owning a past gap shows senior maturity, never weakness."
      },
      {
        "tag": "05 · AVOID RED FLAGS",
        "title": "5 Red Flags That Cost Offers (Avoid These!)",
        "start": 70.867,
        "end": 86.273,
        "text": "Avoid five classic interview traps: saying 'we' instead of 'I', rambling for five minutes without a result, suggesting blind daemon restarts in production, skipping rollback plans, and claiming tools you have never actually touched."
      },
      {
        "tag": "06 · 60-SEC CHECKLIST",
        "title": "Your 60-Second Pre-Interview Checklist",
        "start": 86.273,
        "end": 103.429,
        "text": "Right before you join the call, run your sixty-second checklist: headset mic tested, quiet room, water nearby, your three best STAR metrics jotted on one sticky note, and the 4-hop triage order fresh in mind: SDP, carrier, firewall, relay."
      },
      {
        "tag": "07 · READY TO WIN",
        "title": "You've Got This — Walk In Calm & Sharp!",
        "start": 103.429,
        "end": 120.372,
        "text": "Take a slow breath. You know how SIP and RTP work, you know how to isolate one-way audio in minutes, you know Amazon Connect and Direct Connect, and you have crisp STAR stories ready. Speak clearly, pause before answering, and crush this interview!"
      }
    ]
  }
];
