/* ☁️ The Voice Behind the Cloud — Offline Telecom Operations Studio Engine (Zero fetch, Zero ES Modules) */
(function () {
  "use strict";

  var INC = window.STUDIO_INCIDENT;
  var EPS = window.STUDIO_EPISODES || [];
  var ARCH = window.STUDIO_ARCHITECTURE || { layers: [] };
  var LABS = window.STUDIO_LABS || {};
  var RUNBOOKS = window.STUDIO_RUNBOOKS || [];
  var CARDS = window.STUDIO_CARDS || [];

  function $(id) { return document.getElementById(id); }
  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* Safe storage wrapper for file:// origins */
  var STORAGE_KEY = "cyphercx_telecom_studio_v1";
  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }
  function saveState(obj) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
    } catch (e) {
      /* file:// Safari or strict mode fallback — Export/Import JSON handles persistence */
    }
  }

  var persisted = loadState();
  var state = {
    layerId: "layerD",
    selectedNodeId: "inc-vip",
    incidentFixed: false,
    flowPlaying: true,
    epIndex: 0,
    ccEnabled: true,
    autoplayNext: true,
    theater: false,
    activeLab: "lab1",
    lab1Answers: {},
    lab2: Object.assign({}, LABS.lab2 ? LABS.lab2.defaults : {}),
    lab3Answers: {},
    lab4Checked: {},
    lab4Submitted: false,
    lab5TrapIdx: 0,
    lab5Mode: "challenge",
    lab5Practiced: {},
    runbookCat: "All",
    cardFilter: "All",
    cardIdx: 0,
    cardFlipped: false,
    mastery: persisted.mastery || {}
  };

  /* Reduced motion toggle */
  var btnMotion = $("btn-reduced-motion");
  if (btnMotion) {
    btnMotion.addEventListener("click", function () {
      var off = document.body.classList.toggle("reduced-motion");
      btnMotion.textContent = off ? "✨ Motion: Reduced" : "✨ Motion: On";
    });
  }

  /* =========================================================
     1. INCIDENT KPI STRIP + 4-LAYER INTERACTIVE SVG ARCHITECTURE
     ========================================================= */
  function renderIncidentKpis() {
    var st = state.incidentFixed ? INC.statusFixed : INC.statusBroken;
    var items = [
      { cls: "ok", label: "SIP Signaling (TCP/5061)", val: "✓ " + st.sipSignaling.label, note: st.sipSignaling.detail },
      { cls: "ok", label: "Browser WebRTC (ICE/DTLS)", val: "✓ " + st.iceDtls.label, note: st.iceDtls.detail },
      { cls: "ok", label: "Carrier Routing (BGP/BFD)", val: "✓ " + st.bgpBfd.label, note: st.bgpBfd.detail },
      { cls: "ok", label: "Outbound RTP (Agent → Carrier)", val: "✓ 1,480+ pkts", note: st.outboundRtp.detail },
      { cls: state.incidentFixed ? "ok" : "fail", label: "Return RTP (Carrier → Agent)", val: state.incidentFixed ? "✓ 1,500 pkts RX" : "✕ 0 pkts RX (DROPPED)", note: st.returnRtp.detail }
    ];
    $("incident-kpis").innerHTML = items.map(function (k) {
      return '<div class="kpi-box ' + k.cls + '">' +
        '<div class="kpi-label">' + esc(k.label) + '</div>' +
        '<div class="kpi-val">' + esc(k.val) + '</div>' +
        '<div class="kpi-note">' + esc(k.note) + '</div>' +
      '</div>';
    }).join("");
  }

  function getLayer(id) {
    for (var i = 0; i < ARCH.layers.length; i++) {
      if (ARCH.layers[i].id === id) return ARCH.layers[i];
    }
    return ARCH.layers[0];
  }

  function renderLayerTabs() {
    $("layer-tabs").innerHTML = ARCH.layers.map(function (l) {
      var active = l.id === state.layerId ? " active" : "";
      return '<button type="button" class="btn' + active + '" data-layer="' + l.id + '">' +
        l.icon + ' ' + esc(l.badge) + ': ' + esc(l.title) +
      '</button>';
    }).join("");

    var btns = $("layer-tabs").querySelectorAll("button[data-layer]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        state.layerId = this.getAttribute("data-layer");
        var layer = getLayer(state.layerId);
        state.selectedNodeId = layer.nodes[0].id;
        renderArchitecture();
      });
    }
  }

  function renderArchSvg() {
    var layer = getLayer(state.layerId);
    $("layer-subtitle").textContent = layer.subtitle;

    /* Layer D interactive incident buttons */
    var fcWrap = $("flow-controls-wrap");
    if (layer.interactiveFlow) {
      fcWrap.innerHTML =
        '<div class="flow-controls">' +
          '<button type="button" class="btn ' + (!state.incidentFixed ? 'btn-rose' : '') + '" id="btn-break-nat">🔴 Break NAT / Return Path</button>' +
          '<button type="button" class="btn ' + (state.incidentFixed ? 'btn-mint' : '') + '" id="btn-apply-fix">🟢 Apply Fix (Restore Ingress Permit)</button>' +
          '<button type="button" class="btn" id="btn-toggle-flow">' + (state.flowPlaying ? '⏸ Pause Flow' : '▶ Play Flow') + '</button>' +
          '<span class="pill ' + (state.incidentFixed ? 'pill-mint' : 'pill-rose') + '" style="margin-left:auto;">' +
            (state.incidentFixed ? '✅ Two-Way Synthetic Audio Verified (1,500 RX)' : '🚨 02:00 AZ Fault Active: Return RTP Dropped @ 198.51.100.10:40000') +
          '</span>' +
        '</div>';
      $("btn-break-nat").addEventListener("click", function () {
        state.incidentFixed = false;
        renderIncidentKpis();
        renderArchSvg();
      });
      $("btn-apply-fix").addEventListener("click", function () {
        state.incidentFixed = true;
        renderIncidentKpis();
        renderArchSvg();
      });
      $("btn-toggle-flow").addEventListener("click", function () {
        state.flowPlaying = !state.flowPlaying;
        renderArchSvg();
      });
    } else {
      fcWrap.innerHTML = "";
    }

    var nodeMap = {};
    for (var n = 0; n < layer.nodes.length; n++) {
      nodeMap[layer.nodes[n].id] = layer.nodes[n];
    }

    var svgParts = [];
    svgParts.push('<svg class="arch-svg" viewBox="0 0 960 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(layer.title) + '">');
    svgParts.push('<rect x="0" y="0" width="960" height="400" rx="14" fill="' + layer.bg + '" />');
    svgParts.push('<text x="20" y="28" font-size="13" font-weight="800" fill="' + layer.accent + '">' + esc(layer.badge.toUpperCase() + " · " + layer.title + " · ILLUSTRATIVE LAB") + '</text>');

    /* Edges */
    for (var e = 0; e < layer.edges.length; e++) {
      var ed = layer.edges[e];
      var a = nodeMap[ed.from];
      var b = nodeMap[ed.to];
      if (!a || !b) continue;
      var x1 = a.x + a.w / 2;
      var y1 = a.y + a.h / 2;
      var x2 = b.x + b.w / 2;
      var y2 = b.y + b.h / 2;

      var strokeColor = ed.color;
      var edgeLabel = ed.label;
      var isBrokenRev = layer.interactiveFlow && ed.dir === "rev-drop" && !state.incidentFixed;
      if (layer.interactiveFlow && ed.dir === "fwd") {
        y1 -= 32; y2 -= 32;
      } else if (layer.interactiveFlow && (ed.dir === "rev-arrives" || ed.dir === "rev-drop")) {
        y1 += 32; y2 += 32;
        if (state.incidentFixed) {
          strokeColor = "#08765F";
          edgeLabel = ed.dir === "rev-arrives" ? "Return RTP ✓ (203.0.113.20)" : "Return RTP Restored ✓ (1,500 pkts)";
        }
      }

      var animCls = (!isBrokenRev && (layer.interactiveFlow || !ed.dashed)) ? "animated-edge" + (state.flowPlaying ? "" : " paused") : "";
      var dashAttr = isBrokenRev ? ' stroke-dasharray="4 6" opacity="0.55"' : (ed.dashed ? ' stroke-dasharray="6 5"' : '');

      svgParts.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + strokeColor + '" stroke-width="' + (isBrokenRev ? '3' : '4') + '" class="' + animCls + '"' + dashAttr + ' />');

      var mx = (x1 + x2) / 2;
      var my = (y1 + y2) / 2 - (layer.interactiveFlow && ed.dir !== "fwd" ? -18 : 10);
      svgParts.push('<rect x="' + (mx - 86) + '" y="' + (my - 12) + '" width="172" height="20" rx="6" fill="#FFFFFF" stroke="' + strokeColor + '" stroke-width="1.2" opacity="0.95" />');
      svgParts.push('<text x="' + mx + '" y="' + (my + 2) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + strokeColor + '">' + esc(edgeLabel) + '</text>');
    }

    /* Fault X badge on Layer D when broken */
    if (layer.interactiveFlow && !state.incidentFixed) {
      svgParts.push('<g transform="translate(505,235)">');
      svgParts.push('<circle cx="0" cy="0" r="18" fill="#FFE0E9" stroke="#B8335A" stroke-width="3" />');
      svgParts.push('<text x="0" y="6" text-anchor="middle" font-size="16" font-weight="900" fill="#B8335A">✕</text>');
      svgParts.push('</g>');
    }

    /* Nodes */
    for (var i = 0; i < layer.nodes.length; i++) {
      var nd = layer.nodes[i];
      var isSel = nd.id === state.selectedNodeId;
      var fill = nd.fill;
      var stroke = nd.stroke;
      if (layer.interactiveFlow && nd.id === "inc-vip" && state.incidentFixed) {
        fill = "#D8F8E8";
        stroke = "#08765F";
      }
      svgParts.push('<g class="arch-node' + (isSel ? ' selected' : '') + '" data-node-id="' + nd.id + '" tabindex="0" role="button" aria-label="Inspect ' + esc(nd.title) + '">');
      svgParts.push('<rect class="node-box" x="' + nd.x + '" y="' + nd.y + '" width="' + nd.w + '" height="' + nd.h + '" rx="14" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (isSel ? '4' : '2.2') + '" />');
      svgParts.push('<text x="' + (nd.x + 14) + '" y="' + (nd.y + 30) + '" font-size="20">' + nd.icon + '</text>');
      svgParts.push('<text x="' + (nd.x + 42) + '" y="' + (nd.y + 29) + '" font-size="13.5" font-weight="800" fill="#203653">' + esc(nd.title) + '</text>');
      svgParts.push('<rect x="' + (nd.x + 12) + '" y="' + (nd.y + 44) + '" width="' + (nd.w - 24) + '" height="24" rx="7" fill="#FFFFFF" opacity="0.9" />');
      svgParts.push('<text x="' + (nd.x + 20) + '" y="' + (nd.y + 60) + '" font-size="11" font-weight="700" font-family="monospace" fill="' + stroke + '">' + esc(nd.tag) + '</text>');
      svgParts.push('<text x="' + (nd.x + 14) + '" y="' + (nd.y + 88) + '" font-size="10.5" font-weight="700" fill="#455C77">' + esc(nd.ports) + '</text>');
      svgParts.push('<text x="' + (nd.x + 14) + '" y="' + (nd.y + 106) + '" font-size="10" font-weight="700" fill="' + stroke + '">Click to inspect →</text>');
      svgParts.push('</g>');
    }

    svgParts.push('<text x="944" y="388" text-anchor="end" font-size="11" font-weight="700" fill="#455C77">RFC 5737 Synthetic Lab · Click any node to open Inspector</text>');
    svgParts.push('</svg>');

    $("arch-svg-host").innerHTML = svgParts.join("");

    var nodeEls = $("arch-svg-host").querySelectorAll(".arch-node");
    for (var j = 0; j < nodeEls.length; j++) {
      nodeEls[j].addEventListener("click", function () {
        state.selectedNodeId = this.getAttribute("data-node-id");
        renderArchSvg();
        renderNodeInspector();
      });
    }
  }

  function renderNodeInspector() {
    var layer = getLayer(state.layerId);
    var node = layer.nodes[0];
    for (var i = 0; i < layer.nodes.length; i++) {
      if (layer.nodes[i].id === state.selectedNodeId) { node = layer.nodes[i]; break; }
    }
    $("node-inspector").innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">' +
        '<span style="font-size:1.5rem;">' + node.icon + '</span>' +
        '<div><h3>' + esc(node.title) + '</h3><span class="pill pill-sky">' + esc(node.tag) + '</span></div>' +
      '</div>' +
      '<div class="insp-block"><div class="insp-label">Role</div>' + esc(node.role) + '</div>' +
      '<div class="insp-block"><div class="insp-label">Ports &amp; Protocols</div><code>' + esc(node.protocols) + '</code></div>' +
      '<div class="insp-block"><div class="insp-label">RFC / Applicable Standard</div>' + esc(node.rfc) + '</div>' +
      '<div class="insp-block"><div class="insp-label">Primary Failure Mode</div>' + esc(node.failureMode) + '</div>' +
      '<div class="insp-block safe"><div class="insp-label">✅ Safe Diagnostic Check</div>' + esc(node.safeCheck) + '</div>' +
      '<div class="insp-block redline"><div class="insp-label">⛔ Red-Line Prohibited Action</div>' + esc(node.redLine) + '</div>';
  }

  function renderArchitecture() {
    renderIncidentKpis();
    renderLayerTabs();
    renderArchSvg();
    renderNodeInspector();
  }

  /* =========================================================
     2. FULL VIDEO STUDIO PLAYER (EP01-EP08 + CC + AUTOPLAY)
     ========================================================= */
  var videoEl = $("studio-video");
  var captionOverlay = $("caption-overlay");

  function getCues(epId) {
    return (window.STUDIO_CAPTIONS && window.STUDIO_CAPTIONS[epId]) ? window.STUDIO_CAPTIONS[epId] : [];
  }

  function loadEpisode(idx, autoPlay) {
    if (idx < 0) idx = 0;
    if (idx >= EPS.length) idx = EPS.length - 1;
    state.epIndex = idx;
    var ep = EPS[idx];
    videoEl.src = ep.video;
    videoEl.playbackRate = parseFloat($("sel-speed").value || "1");
    captionOverlay.textContent = "";
    renderEpisodeList();
    renderEpisodeDetails();
    if (autoPlay) {
      var p = videoEl.play();
      if (p && p.catch) p.catch(function () {});
    }
  }

  function renderEpisodeList() {
    $("episode-list").innerHTML = EPS.map(function (ep, idx) {
      var active = idx === state.epIndex ? " active" : "";
      return '<button type="button" class="ep-item' + active + '" data-ep-idx="' + idx + '">' +
        '<div class="ep-num" style="background:' + ep.color + ';color:' + ep.accent + ';">' + ep.icon + '</div>' +
        '<div class="ep-meta">' +
          '<h4>EP' + ep.num + ' · ' + esc(ep.title) + '</h4>' +
          '<p>' + esc(ep.domain) + (ep.durationLabel ? ' · ⏱ ' + esc(ep.durationLabel) : '') + ' · Anchor: ' + esc(ep.memoryAnchor) + '</p>' +
        '</div>' +
      '</button>';
    }).join("");

    var btns = $("episode-list").querySelectorAll("button[data-ep-idx]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        loadEpisode(parseInt(this.getAttribute("data-ep-idx"), 10), false);
      });
    }
  }

  function renderEpisodeDetails() {
    var ep = EPS[state.epIndex];
    $("ep-assertions").innerHTML =
      '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center;">' +
        '<strong>' + ep.icon + ' EP' + ep.num + ' — ' + esc(ep.title) + '</strong>' +
        '<span class="pill pill-lavender">Anchor: ' + esc(ep.memoryAnchor) + '</span>' +
      '</div>' +
      '<p style="margin:6px 0 4px;font-size:0.84rem;color:#455C77;">References: ' + esc(ep.rfcRefs.join(" · ")) + '</p>' +
      '<ul>' + ep.assertions.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join("") + '</ul>';

    var cues = getCues(ep.id);
    if (!cues.length) {
      $("ep-transcript").innerHTML = '<em>Synchronized transcript loads with episode captions.</em>';
    } else {
      $("ep-transcript").innerHTML = cues.map(function (c, ci) {
        var mm = Math.floor(c.start / 60);
        var ss = Math.floor(c.start % 60);
        var ts = (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss;
        return '<div class="cue-line" data-cue-idx="' + ci + '" data-start="' + c.start + '"><code>[' + ts + ']</code> ' + esc(c.text) + '</div>';
      }).join("");
      var cl = $("ep-transcript").querySelectorAll(".cue-line");
      for (var i = 0; i < cl.length; i++) {
        cl[i].addEventListener("click", function () {
          videoEl.currentTime = parseFloat(this.getAttribute("data-start"));
          videoEl.play().catch(function () {});
        });
      }
    }
  }

  videoEl.addEventListener("timeupdate", function () {
    var ep = EPS[state.epIndex];
    var cues = getCues(ep.id);
    var t = videoEl.currentTime;
    var activeIdx = -1;
    var text = "";
    for (var i = 0; i < cues.length; i++) {
      if (t >= cues[i].start && t <= cues[i].end) {
        activeIdx = i;
        text = cues[i].text;
        break;
      }
    }
    if (state.ccEnabled && text) {
      captionOverlay.textContent = text;
      captionOverlay.classList.remove("hidden");
    } else {
      captionOverlay.classList.add("hidden");
    }
    var lines = $("ep-transcript").querySelectorAll(".cue-line");
    for (var j = 0; j < lines.length; j++) {
      lines[j].classList.toggle("active", j === activeIdx);
    }
  });

  videoEl.addEventListener("play", function () { $("btn-play-pause").textContent = "⏸ Pause"; });
  videoEl.addEventListener("pause", function () { $("btn-play-pause").textContent = "▶ Play"; });
  videoEl.addEventListener("ended", function () {
    if (state.autoplayNext && state.epIndex < EPS.length - 1) {
      loadEpisode(state.epIndex + 1, true);
    }
  });

  $("btn-play-pause").addEventListener("click", function () {
    if (videoEl.paused) videoEl.play().catch(function () {});
    else videoEl.pause();
  });
  $("btn-prev-ep").addEventListener("click", function () { loadEpisode(state.epIndex - 1, false); });
  $("btn-next-ep").addEventListener("click", function () { loadEpisode(state.epIndex + 1, false); });
  $("sel-speed").addEventListener("change", function () { videoEl.playbackRate = parseFloat(this.value); });
  $("btn-cc").addEventListener("click", function () {
    state.ccEnabled = !state.ccEnabled;
    this.textContent = state.ccEnabled ? "CC: ON" : "CC: OFF";
    this.className = "btn " + (state.ccEnabled ? "btn-mint" : "");
    if (!state.ccEnabled) captionOverlay.classList.add("hidden");
  });
  $("btn-autoplay").addEventListener("click", function () {
    state.autoplayNext = !state.autoplayNext;
    this.textContent = state.autoplayNext ? "Autoplay Next: ON" : "Autoplay Next: OFF";
    this.className = "btn " + (state.autoplayNext ? "btn-mint" : "");
  });
  $("btn-theater").addEventListener("click", function () {
    state.theater = !state.theater;
    $("player-grid").classList.toggle("theater", state.theater);
  });
  $("btn-fullscreen").addEventListener("click", function () {
    if (videoEl.requestFullscreen) videoEl.requestFullscreen();
  });

  /* Keyboard shortcuts */
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    var k = e.key.toLowerCase();
    if (e.code === "Space" && document.activeElement === videoEl) {
      e.preventDefault();
      if (videoEl.paused) videoEl.play().catch(function () {}); else videoEl.pause();
    } else if (k === "k") {
      if (videoEl.paused) videoEl.play().catch(function () {}); else videoEl.pause();
    } else if (k === "j") {
      videoEl.currentTime = Math.max(0, videoEl.currentTime - 10);
    } else if (k === "l") {
      videoEl.currentTime = Math.min(videoEl.duration || 0, videoEl.currentTime + 10);
    } else if (k === "n") {
      loadEpisode(state.epIndex + 1, false);
    } else if (k === "p") {
      loadEpisode(state.epIndex - 1, false);
    } else if (k === "c") {
      $("btn-cc").click();
    } else if (k === "f") {
      $("btn-fullscreen").click();
    }
  });

  /* =========================================================
     3. FIVE INTERACTIVE ENGINEERING LABS
     ========================================================= */
  var LAB_META = [
    { id: "lab1", label: "🔍 1. Packet Detective" },
    { id: "lab2", label: "🔀 2. BGP/BFD Simulator" },
    { id: "lab3", label: "🐧 3. Linux Command Lab" },
    { id: "lab4", label: "🐍 4. Automation Review" },
    { id: "lab5", label: "⭐ 5. STAR & 5 Traps" }
  ];

  function renderLabTabs() {
    $("lab-tabs").innerHTML = LAB_META.map(function (m) {
      var active = m.id === state.activeLab ? " active" : "";
      return '<button type="button" class="btn' + active + '" data-lab="' + m.id + '">' + m.label + '</button>';
    }).join("");
    var btns = $("lab-tabs").querySelectorAll("button[data-lab]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        state.activeLab = this.getAttribute("data-lab");
        renderLabs();
      });
    }
  }

  $("btn-reset-lab").addEventListener("click", function () {
    if (state.activeLab === "lab1") state.lab1Answers = {};
    if (state.activeLab === "lab2") state.lab2 = Object.assign({}, LABS.lab2.defaults);
    if (state.activeLab === "lab3") state.lab3Answers = {};
    if (state.activeLab === "lab4") { state.lab4Checked = {}; state.lab4Submitted = false; }
    if (state.activeLab === "lab5") { state.lab5TrapIdx = 0; state.lab5Mode = "challenge"; state.lab5Practiced = {}; }
    renderLabs();
  });

  function renderLabs() {
    renderLabTabs();
    var host = $("lab-host");
    if (state.activeLab === "lab1") renderLab1(host);
    else if (state.activeLab === "lab2") renderLab2(host);
    else if (state.activeLab === "lab3") renderLab3(host);
    else if (state.activeLab === "lab4") renderLab4(host);
    else renderLab5(host);
  }

  function renderLab1(host) {
    var d = LABS.lab1;
    var html = '<h3>' + d.icon + ' ' + esc(d.title) + '</h3><p>' + esc(d.goal) + '</p>';
    html += '<div class="pastel-code"><strong>Negotiated SDP (Carrier Leg A):</strong>\n' + esc(d.sdpBlock) + '</div>';
    html += '<table class="obs-table"><thead><tr><th>Observation Point</th><th>TX (Cloud → Carrier)</th><th>RX (Carrier → Cloud)</th></tr></thead><tbody>';
    for (var i = 0; i < d.observations.length; i++) {
      var o = d.observations[i];
      html += '<tr><td><strong>' + esc(o.point) + '</strong></td><td>' + esc(o.txToCloud) + '</td><td>' + esc(o.rxFromCloud) + '</td></tr>';
    }
    html += '</tbody></table>';

    for (var q = 0; q < d.questions.length; q++) {
      var qq = d.questions[q];
      var chosen = state.lab1Answers[qq.id];
      html += '<div style="margin-top:16px;"><strong>' + esc(qq.prompt) + '</strong><div class="option-list">';
      for (var oi = 0; oi < qq.options.length; oi++) {
        var opt = qq.options[oi];
        var cls = "option-btn";
        if (chosen === opt.id) cls += (opt.id === qq.correct ? " correct" : " wrong");
        html += '<button type="button" class="' + cls + '" data-l1q="' + qq.id + '" data-l1o="' + opt.id + '">' + esc(opt.id.toUpperCase() + ". " + opt.text) + '</button>';
      }
      html += '</div>';
      if (chosen) {
        var isRight = chosen === qq.correct;
        html += '<div class="feedback-box ' + (isRight ? 'ok' : 'bad') + '">' + (isRight ? '✅ ' : '❌ ') + esc(qq.feedback[chosen]) + '</div>';
      }
      html += '</div>';
    }
    host.innerHTML = html;
    var btns = host.querySelectorAll("button[data-l1q]");
    for (var b = 0; b < btns.length; b++) {
      btns[b].addEventListener("click", function () {
        state.lab1Answers[this.getAttribute("data-l1q")] = this.getAttribute("data-l1o");
        renderLabs();
      });
    }
  }

  function renderLab2(host) {
    var s = state.lab2;
    var detectMs = s.multiplier * Math.max(s.localRx, s.remoteTx);
    var bgpConvMs = detectMs + 1400;
    var combinedLoad = s.carrierFlap ? (s.regionBLoadPct + s.regionALoadPct) : s.regionBLoadPct;
    var overload = combinedLoad > 90;

    host.innerHTML =
      '<h3>' + LABS.lab2.icon + ' ' + esc(LABS.lab2.title) + '</h3>' +
      '<p>' + esc(LABS.lab2.goal) + '</p>' +
      '<div class="sim-grid">' +
        '<div class="slider-card"><label><span>Local Required Min RX</span><span>' + s.localRx + ' ms</span></label><input id="sl-rx" type="range" min="100" max="1000" step="50" value="' + s.localRx + '" /></div>' +
        '<div class="slider-card"><label><span>Remote Desired Min TX</span><span>' + s.remoteTx + ' ms</span></label><input id="sl-tx" type="range" min="100" max="1000" step="50" value="' + s.remoteTx + '" /></div>' +
        '<div class="slider-card"><label><span>BFD Detect Multiplier</span><span>' + s.multiplier + '×</span></label><input id="sl-mult" type="range" min="2" max="5" step="1" value="' + s.multiplier + '" /></div>' +
        '<div class="slider-card"><label><span>BGP Hold Timer (TCP/179)</span><span>' + s.bgpHold + ' s</span></label><input id="sl-hold" type="range" min="0" max="180" step="15" value="' + s.bgpHold + '" /></div>' +
        '<div class="slider-card"><label><span>Region A Traffic Load</span><span>' + s.regionALoadPct + '%</span></label><input id="sl-ra" type="range" min="10" max="80" step="5" value="' + s.regionALoadPct + '" /></div>' +
        '<div class="slider-card"><label><span>Region B Baseline Load</span><span>' + s.regionBLoadPct + '%</span></label><input id="sl-rb" type="range" min="10" max="80" step="5" value="' + s.regionBLoadPct + '" /></div>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:10px;margin:12px 0;">' +
        '<button type="button" class="btn ' + (s.carrierFlap ? 'btn-rose' : 'btn-primary') + '" id="btn-carrier-flap">' + (s.carrierFlap ? '🔴 Carrier A Link DOWN (Flap Active)' : '⚡ Trigger Carrier A Link Failure') + '</button>' +
      '</div>' +
      '<div class="kpi-strip">' +
        '<div class="kpi-box info"><div class="kpi-label">BFD Detection Formula</div><div class="kpi-val">' + s.multiplier + ' × max(' + s.localRx + ', ' + s.remoteTx + ') = ' + detectMs + ' ms</div><div class="kpi-note">RFC 5880 local detection only — NOT call recovery!</div></div>' +
        '<div class="kpi-box info"><div class="kpi-label">Est. BGP + FIB Convergence</div><div class="kpi-val">~' + (bgpConvMs / 1000).toFixed(2) + ' s</div><div class="kpi-note">BGP TCP/179 Hold=' + (s.bgpHold === 0 ? '0 (disabled)' : s.bgpHold + 's') + '; existing calls may still drop</div></div>' +
        '<div class="kpi-box ' + (overload ? 'fail' : 'ok') + '"><div class="kpi-label">Region B Post-Shift Load</div><div class="kpi-val">' + combinedLoad + '% ' + (overload ? '⚠ OVERLOAD' : '✓ SAFE HEADROOM') + '</div><div class="kpi-note">' + (overload ? 'Capacity Trap! Exceeds 90% ceiling — shed/throttle or avoid blind failover.' : 'Sufficient headroom for NEW call setups.') + '</div></div>' +
      '</div>' +
      '<div class="feedback-box ' + (overload ? 'bad' : 'ok') + '">' +
        (s.carrierFlap
          ? (overload
              ? '❌ CAPACITY TRAP TRIGGERED: Failing over ' + s.regionALoadPct + '% onto Region B (' + s.regionBLoadPct + '%) hits ' + combinedLoad + '%, saturating trunks/SBCs! Check headroom before shifting traffic.'
              : '✅ CONTROLLED FAILOVER: BFD detects link loss in ' + detectMs + ' ms, BGP/FIB reconverges in ~' + (bgpConvMs/1000).toFixed(2) + 's, and Region B handles NEW calls at ' + combinedLoad + '% load (existing calls have no guaranteed live migration).')
          : 'ℹ️ Steady State: Remember — for our 02:00 AZ stale ingress ACL fault, BGP/BFD are healthy, so you should NOT trigger a regional failover.') +
      '</div>';

    $("sl-rx").addEventListener("input", function () { s.localRx = parseInt(this.value, 10); renderLab2(host); });
    $("sl-tx").addEventListener("input", function () { s.remoteTx = parseInt(this.value, 10); renderLab2(host); });
    $("sl-mult").addEventListener("input", function () { s.multiplier = parseInt(this.value, 10); renderLab2(host); });
    $("sl-hold").addEventListener("input", function () { s.bgpHold = parseInt(this.value, 10); renderLab2(host); });
    $("sl-ra").addEventListener("input", function () { s.regionALoadPct = parseInt(this.value, 10); renderLab2(host); });
    $("sl-rb").addEventListener("input", function () { s.regionBLoadPct = parseInt(this.value, 10); renderLab2(host); });
    $("btn-carrier-flap").addEventListener("click", function () { s.carrierFlap = !s.carrierFlap; renderLab2(host); });
  }

  function renderLab3(host) {
    var d = LABS.lab3;
    var html = '<h3>' + d.icon + ' ' + esc(d.title) + '</h3><p>' + esc(d.goal) + '</p>';
    for (var i = 0; i < d.steps.length; i++) {
      var st = d.steps[i];
      var chosen = state.lab3Answers[st.id];
      html += '<div style="margin-top:16px;"><strong>' + esc(st.prompt) + '</strong><div class="option-list">';
      var chosenObj = null;
      for (var oi = 0; oi < st.options.length; oi++) {
        var opt = st.options[oi];
        var cls = "option-btn";
        if (chosen === opt.id) {
          chosenObj = opt;
          cls += (opt.id === st.correct ? " correct" : " wrong");
        }
        html += '<button type="button" class="' + cls + '" data-l3s="' + st.id + '" data-l3o="' + opt.id + '"><code>' + esc(opt.cmd) + '</code></button>';
      }
      html += '</div>';
      if (chosenObj) {
        html += '<div class="pastel-code" style="margin-top:8px;border-color:' + (chosenObj.safe ? '#08765F' : '#B8335A') + ';">' + esc(chosenObj.output) + '</div>';
      }
      html += '</div>';
    }
    host.innerHTML = html;
    var btns = host.querySelectorAll("button[data-l3s]");
    for (var b = 0; b < btns.length; b++) {
      btns[b].addEventListener("click", function () {
        state.lab3Answers[this.getAttribute("data-l3s")] = this.getAttribute("data-l3o");
        renderLabs();
      });
    }
  }

  function renderLab4(host) {
    var d = LABS.lab4;
    var codeStr = d.codeLines.map(function (l) { return String(l.num).padStart(2, " ") + " | " + l.code; }).join("\n");
    var html = '<h3>' + d.icon + ' ' + esc(d.title) + '</h3><p>' + esc(d.goal) + '</p>';
    html += '<div class="pastel-code">' + esc(codeStr) + '</div>';
    html += '<div style="margin-top:14px;"><strong>Select ALL production hazards present in this script:</strong><div class="option-list">';
    for (var i = 0; i < d.hazards.length; i++) {
      var h = d.hazards[i];
      var checked = !!state.lab4Checked[h.id];
      html += '<label class="option-btn" style="display:flex;gap:10px;align-items:center;">' +
        '<input type="checkbox" data-l4h="' + h.id + '"' + (checked ? ' checked' : '') + ' /> ' +
        '<span>' + esc(h.label) + '</span>' +
      '</label>';
    }
    html += '</div><button type="button" class="btn btn-primary" id="btn-submit-l4">✅ Submit Code Review</button></div>';

    if (state.lab4Submitted) {
      var count = 0;
      for (var k = 0; k < d.hazards.length; k++) { if (state.lab4Checked[d.hazards[k].id]) count++; }
      var perfect = count === d.hazards.length;
      html += '<div class="feedback-box ' + (perfect ? 'ok' : 'bad') + '" style="margin-top:12px;">' +
        (perfect
          ? '✅ 4/4 Hazards Caught! You blocked an unsafe fleet-wide auto-drain before it reached production.'
          : '⚠ You caught ' + count + '/4 hazards. Every unchecked hazard below could cause a real outage:') +
        '<ul style="margin:8px 0 0;padding-left:20px;">' +
        d.hazards.map(function (h) {
          var mark = state.lab4Checked[h.id] ? "✅" : "❌ MISSED:";
          return '<li><strong>' + mark + ' ' + esc(h.label) + ':</strong> ' + esc(h.explanation) + '</li>';
        }).join("") + '</ul></div>';
    }
    host.innerHTML = html;
    var cbs = host.querySelectorAll("input[data-l4h]");
    for (var c = 0; c < cbs.length; c++) {
      cbs[c].addEventListener("change", function () {
        state.lab4Checked[this.getAttribute("data-l4h")] = this.checked;
      });
    }
    $("btn-submit-l4").addEventListener("click", function () {
      state.lab4Submitted = true;
      renderLabs();
    });
  }

  function renderLab5(host) {
    var d = LABS.lab5;
    var trap = d.traps[state.lab5TrapIdx];
    var html = '<h3>' + d.icon + ' ' + esc(d.title) + '</h3><p>' + esc(d.goal) + '</p>';
    html += '<div class="toolbar-group" style="margin-bottom:14px;">';
    for (var i = 0; i < d.traps.length; i++) {
      var t = d.traps[i];
      var done = state.lab5Practiced[t.id] ? " ✓" : "";
      html += '<button type="button" class="btn' + (i === state.lab5TrapIdx ? ' active' : '') + '" data-tidx="' + i + '">' + esc("Trap " + (i + 1) + done) + '</button>';
    }
    html += '</div>';

    html += '<div class="insp-block" style="background:#FFF3BD;border-color:#EBD06D;"><div class="insp-label">🎙️ Interviewer Challenge — ' + esc(trap.name) + '</div><strong>' + esc(trap.interviewer) + '</strong></div>';
    html += '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">' +
      '<button type="button" class="btn btn-rose" id="btn-show-lose">❌ Inspect Credibility-Losing Answer</button>' +
      '<button type="button" class="btn btn-mint" id="btn-show-win">✅ Reveal Technical Answer + Honest Bridge</button>' +
    '</div>';

    if (state.lab5Mode === "lose") {
      html += '<div class="feedback-box bad"><strong>❌ Answer That Loses Credibility:</strong><br/>' + esc(trap.losingAnswer) + '</div>';
    } else if (state.lab5Mode === "win") {
      html += '<div class="feedback-box ok"><strong>✅ Required Technical Answer:</strong><br/>' + esc(trap.winningAnswer) +
        '<hr style="border:none;border-top:1px solid #9AE0BD;margin:10px 0;"/><strong>🌉 Honest Bridge Wording:</strong><br/>' + esc(trap.honestBridge) + '</div>';
    }

    host.innerHTML = html;
    var tbtns = host.querySelectorAll("button[data-tidx]");
    for (var b = 0; b < tbtns.length; b++) {
      tbtns[b].addEventListener("click", function () {
        state.lab5TrapIdx = parseInt(this.getAttribute("data-tidx"), 10);
        state.lab5Mode = "challenge";
        renderLabs();
      });
    }
    $("btn-show-lose").addEventListener("click", function () { state.lab5Mode = "lose"; renderLabs(); });
    $("btn-show-win").addEventListener("click", function () {
      state.lab5Mode = "win";
      state.lab5Practiced[trap.id] = true;
      renderLabs();
    });
  }

  /* =========================================================
     4. COPYABLE CLI / TCPDUMP / WIRESHARK RUNBOOKS
     ========================================================= */
  function renderRunbooks() {
    var cats = ["All"];
    for (var i = 0; i < RUNBOOKS.length; i++) {
      if (cats.indexOf(RUNBOOKS[i].category) === -1) cats.push(RUNBOOKS[i].category);
    }
    $("runbook-filters").innerHTML = cats.map(function (c) {
      return '<button type="button" class="btn' + (c === state.runbookCat ? ' active' : '') + '" data-rbcat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join("");
    var fbtns = $("runbook-filters").querySelectorAll("button[data-rbcat]");
    for (var f = 0; f < fbtns.length; f++) {
      fbtns[f].addEventListener("click", function () {
        state.runbookCat = this.getAttribute("data-rbcat");
        renderRunbooks();
      });
    }

    var filtered = RUNBOOKS.filter(function (r) {
      return state.runbookCat === "All" || r.category === state.runbookCat;
    });

    $("runbook-grid").innerHTML = filtered.map(function (r) {
      return '<article class="runbook-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
          '<span class="pill pill-mint">✅ ' + esc(r.badge) + '</span>' +
          '<span class="pill pill-sky">' + esc(r.category) + '</span>' +
        '</div>' +
        '<h3 style="margin:0;font-size:1.05rem;">' + esc(r.title) + '</h3>' +
        '<p style="margin:0;font-size:0.86rem;color:#455C77;">' + esc(r.why) + '</p>' +
        '<div class="pastel-code">' + esc(r.command) + '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;">' +
          '<button type="button" class="btn btn-primary" data-copy-id="' + r.id + '">📋 Copy Command</button>' +
          '<span id="copy-msg-' + r.id + '" style="font-size:0.82rem;font-weight:700;color:#08765F;"></span>' +
        '</div>' +
        '<details><summary style="cursor:pointer;font-weight:700;font-size:0.85rem;color:#1766AB;">Simulated Lab Output (click to expand)</summary>' +
          '<div class="pastel-code" style="margin-top:6px;">' + esc(r.simulatedOutput) + '</div>' +
        '</details>' +
        '<div class="redline-strip">⛔ ' + esc(r.redLineNote) + '</div>' +
      '</article>';
    }).join("");

    var cbtns = $("runbook-grid").querySelectorAll("button[data-copy-id]");
    for (var c = 0; c < cbtns.length; c++) {
      cbtns[c].addEventListener("click", function () {
        var id = this.getAttribute("data-copy-id");
        var rb = RUNBOOKS.filter(function (x) { return x.id === id; })[0];
        if (!rb) return;
        var doneMsg = $("copy-msg-" + id);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(rb.command).then(function () {
            doneMsg.textContent = "Copied!";
            setTimeout(function () { doneMsg.textContent = ""; }, 1800);
          }).catch(function () { fallbackCopy(rb.command, doneMsg); });
        } else {
          fallbackCopy(rb.command, doneMsg);
        }
      });
    }
  }

  function fallbackCopy(text, msgEl) {
    var ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); msgEl.textContent = "Copied!"; } catch (e) { msgEl.textContent = "Select & Copy"; }
    document.body.removeChild(ta);
    setTimeout(function () { msgEl.textContent = ""; }, 1800);
  }

  /* =========================================================
     5. 24-CARD FLIP FLASHCARD DECK + MASTERY EXPORT/IMPORT
     ========================================================= */
  function getFilteredCards() {
    if (state.cardFilter === "All") return CARDS;
    if (state.cardFilter === "Review") {
      var rev = CARDS.filter(function (c) { return state.mastery[c.id] !== "got"; });
      return rev.length ? rev : CARDS;
    }
    return CARDS.filter(function (c) { return c.ep === state.cardFilter; });
  }

  function renderFlashcards() {
    var masteredCount = 0;
    for (var i = 0; i < CARDS.length; i++) {
      if (state.mastery[CARDS[i].id] === "got") masteredCount++;
    }
    var pct = Math.round((masteredCount / CARDS.length) * 100);
    $("flash-progress-fill").style.width = pct + "%";

    var filters = ["All", "Review", "EP01", "EP02", "EP03", "EP04", "EP05", "EP06", "EP07", "EP08"];
    $("flash-controls").innerHTML =
      '<div class="toolbar-group">' +
        filters.map(function (f) {
          return '<button type="button" class="btn' + (f === state.cardFilter ? ' active' : '') + '" data-cfilter="' + f + '">' + (f === "Review" ? "🔁 Needs Review" : f) + '</button>';
        }).join("") +
      '</div>' +
      '<span class="pill pill-mint">Mastery: ' + masteredCount + ' / ' + CARDS.length + ' (' + pct + '%)</span>';

    var fbtns = $("flash-controls").querySelectorAll("button[data-cfilter]");
    for (var f = 0; f < fbtns.length; f++) {
      fbtns[f].addEventListener("click", function () {
        state.cardFilter = this.getAttribute("data-cfilter");
        state.cardIdx = 0;
        state.cardFlipped = false;
        renderFlashcards();
      });
    }

    var deck = getFilteredCards();
    if (state.cardIdx >= deck.length) state.cardIdx = 0;
    var card = deck[state.cardIdx];
    var status = state.mastery[card.id] || "unseen";

    $("flashcard-stage").innerHTML =
      '<div class="flashcard' + (state.cardFlipped ? ' flipped' : '') + '" id="active-flashcard" tabindex="0" role="button" aria-label="Flip flashcard">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
          '<span class="pill pill-lavender">' + card.icon + ' ' + esc(card.ep) + ' · Card ' + (state.cardIdx + 1) + ' of ' + deck.length + '</span>' +
          '<span class="pill ' + (status === "got" ? "pill-mint" : (status === "review" ? "pill-butter" : "pill-sky")) + '">' +
            (status === "got" ? "✅ Mastered" : (status === "review" ? "🔁 In Review Queue" : "✨ Click to Flip")) +
          '</span>' +
        '</div>' +
        '<div class="flashcard-text">' + esc(state.cardFlipped ? card.back : card.front) + '</div>' +
        '<div style="font-size:0.82rem;color:#455C77;font-weight:700;">' + (state.cardFlipped ? 'ANSWER SIDE — Mark mastery below' : 'QUESTION SIDE — Click card to reveal answer') + '</div>' +
      '</div>' +
      '<div class="flash-actions">' +
        '<button type="button" class="btn" id="btn-card-prev">⬅ Prev Card</button>' +
        '<button type="button" class="btn btn-butter" id="btn-card-review">🔁 Review Again</button>' +
        '<button type="button" class="btn btn-mint" id="btn-card-got">✅ Got It</button>' +
        '<button type="button" class="btn" id="btn-card-next">Next Card ➡</button>' +
      '</div>';

    $("active-flashcard").addEventListener("click", function () {
      state.cardFlipped = !state.cardFlipped;
      renderFlashcards();
    });
    $("btn-card-prev").addEventListener("click", function () {
      state.cardIdx = (state.cardIdx - 1 + deck.length) % deck.length;
      state.cardFlipped = false;
      renderFlashcards();
    });
    $("btn-card-next").addEventListener("click", function () {
      state.cardIdx = (state.cardIdx + 1) % deck.length;
      state.cardFlipped = false;
      renderFlashcards();
    });
    $("btn-card-got").addEventListener("click", function () {
      state.mastery[card.id] = "got";
      saveState({ mastery: state.mastery });
      state.cardIdx = (state.cardIdx + 1) % deck.length;
      state.cardFlipped = false;
      renderFlashcards();
    });
    $("btn-card-review").addEventListener("click", function () {
      state.mastery[card.id] = "review";
      saveState({ mastery: state.mastery });
      state.cardIdx = (state.cardIdx + 1) % deck.length;
      state.cardFlipped = false;
      renderFlashcards();
    });
  }

  $("btn-export-mastery").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify({ mastery: state.mastery, exportedAt: new Date().toISOString() }, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "telecom-ops-mastery.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  $("btn-import-mastery").addEventListener("click", function () { $("file-import-mastery").click(); });
  $("file-import-mastery").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(reader.result);
        if (parsed && parsed.mastery) {
          state.mastery = parsed.mastery;
          saveState({ mastery: state.mastery });
          renderFlashcards();
        }
      } catch (err) {}
    };
    reader.readAsText(f);
  });

  $("btn-reset-cards").addEventListener("click", function () {
    state.mastery = {};
    saveState({ mastery: {} });
    state.cardIdx = 0;
    state.cardFlipped = false;
    renderFlashcards();
  });

  /* Boot Studio */
  renderArchitecture();
  loadEpisode(0, false);
  renderLabs();
  renderRunbooks();
  renderFlashcards();
})();
