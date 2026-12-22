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
    autoplayStart: true,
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
    svgParts.push('<defs><filter id="laneGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter><linearGradient id="floorShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.0" /><stop offset="1" stop-color="#7044B5" stop-opacity="0.10" /></linearGradient></defs>');
    svgParts.push('<rect x="0" y="0" width="960" height="400" rx="14" fill="' + layer.bg + '" />');
    svgParts.push('<rect x="0" y="0" width="960" height="400" rx="14" fill="url(#floorShade)" />');
    svgParts.push('<text x="20" y="28" font-size="16" font-weight="800" fill="' + layer.accent + '">' + esc(layer.badge.toUpperCase() + " · " + layer.title + " · ILLUSTRATIVE LAB") + '</text>');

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

      svgParts.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + strokeColor + '" stroke-width="' + (isBrokenRev ? '3' : '4') + '" class="arch-edge-glow ' + animCls + '" filter="url(#laneGlow)"' + dashAttr + ' />');

      var mx = (x1 + x2) / 2;
      var my = (y1 + y2) / 2 - (layer.interactiveFlow && ed.dir !== "fwd" ? -18 : 10);
      svgParts.push('<rect x="' + (mx - 86) + '" y="' + (my - 12) + '" width="172" height="20" rx="6" fill="#FFFFFF" stroke="' + strokeColor + '" stroke-width="1.2" opacity="0.95" />');
      svgParts.push('<text x="' + mx + '" y="' + (my + 2) + '" text-anchor="middle" font-size="12.5" font-weight="700" fill="' + strokeColor + '">' + esc(edgeLabel) + '</text>');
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
      svgParts.push('<rect class="node-shadow" x="' + (nd.x + 8) + '" y="' + (nd.y + 12) + '" width="' + nd.w + '" height="' + nd.h + '" rx="14" fill="#203653" />');
      svgParts.push('<rect class="node-box" x="' + nd.x + '" y="' + nd.y + '" width="' + nd.w + '" height="' + nd.h + '" rx="14" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (isSel ? '4' : '2.2') + '" />');
      svgParts.push('<text x="' + (nd.x + 14) + '" y="' + (nd.y + 30) + '" font-size="20">' + nd.icon + '</text>');
      svgParts.push('<text x="' + (nd.x + 42) + '" y="' + (nd.y + 29) + '" font-size="15.5" font-weight="800" fill="#203653">' + esc(nd.title) + '</text>');
      svgParts.push('<rect x="' + (nd.x + 12) + '" y="' + (nd.y + 44) + '" width="' + (nd.w - 24) + '" height="24" rx="7" fill="#FFFFFF" opacity="0.9" />');
      svgParts.push('<text x="' + (nd.x + 20) + '" y="' + (nd.y + 60) + '" font-size="12.5" font-weight="700" font-family="monospace" fill="' + stroke + '">' + esc(nd.tag) + '</text>');
      svgParts.push('<text x="' + (nd.x + 14) + '" y="' + (nd.y + 88) + '" font-size="12.5" font-weight="700" fill="#455C77">' + esc(nd.ports) + '</text>');
      svgParts.push('<text x="' + (nd.x + 14) + '" y="' + (nd.y + 106) + '" font-size="11.5" font-weight="700" fill="' + stroke + '">Click to inspect →</text>');
      svgParts.push('</g>');
    }

    svgParts.push('<text x="944" y="388" text-anchor="end" font-size="13" font-weight="700" fill="#455C77">RFC 5737 Synthetic Lab · Click any node to open Inspector</text>');
    svgParts.push('</svg>');

    $("arch-svg-host").innerHTML = svgParts.join("");

    /* v2 readability: enlarge-safe fitting — wrap long node titles to 2 lines, shrink only as last resort */
    (function fitArchLabels() {
      var svg = $("arch-svg-host").querySelector("svg");
      if (!svg) return;
      svg.querySelectorAll(".arch-node").forEach(function (g) {
        var box = g.querySelector("rect.node-box"); if (!box) return;
        var bx = +box.getAttribute("x"), bw = +box.getAttribute("width");
        var texts = Array.prototype.slice.call(g.querySelectorAll("text"));
        var title = texts[1]; if (!title) return;
        var tx = +title.getAttribute("x"), ty = +title.getAttribute("y");
        var avail = bx + bw - 8 - tx;
        if (title.getComputedTextLength() <= avail) return;
        var words = title.textContent.split(" ");
        var best = null;
        for (var k = 1; k < words.length; k++) {
          var a = words.slice(0, k).join(" "), b = words.slice(k).join(" ");
          var score = Math.max(a.length, b.length);
          if (!best || score < best.score) best = { a: a, b: b, score: score };
        }
        if (!best) return;
        title.textContent = "";
        var t1 = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
        var t2 = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
        t1.setAttribute("x", tx); t1.setAttribute("dy", "-9"); t1.textContent = best.a;
        t2.setAttribute("x", tx); t2.setAttribute("dy", "18"); t2.textContent = best.b;
        title.appendChild(t1); title.appendChild(t2);
        [t1, t2].forEach(function (t) {
          var len = t.getComputedTextLength();
          if (len > avail) { t.setAttribute("textLength", avail); t.setAttribute("lengthAdjust", "spacingAndGlyphs"); }
        });
      });
      /* shrink non-title labels (tags / ports) that overflow their node */
      svg.querySelectorAll(".arch-node").forEach(function (g) {
        var box = g.querySelector("rect.node-box"); if (!box) return;
        var bx = +box.getAttribute("x"), bw = +box.getAttribute("width");
        g.querySelectorAll("text").forEach(function (t, i) {
          if (i <= 1) return;
          var x = +t.getAttribute("x"); var avail = bx + bw - 8 - x;
          var len = t.getComputedTextLength();
          if (len > avail && avail > 20) { t.setAttribute("textLength", avail); t.setAttribute("lengthAdjust", "spacingAndGlyphs"); }
        });
      });
      /* draw edge labels above nodes so they are never hidden behind node boxes */
      var labels = [];
      svg.querySelectorAll(":scope > rect").forEach(function (r) { if (r.getAttribute("height") === "20" && r.getAttribute("rx") === "6") { labels.push(r); if (r.nextElementSibling && r.nextElementSibling.tagName === "text") labels.push(r.nextElementSibling); } });
      labels.forEach(function (l) { svg.appendChild(l); });
      /* nudge edge labels vertically until they no longer cover a node box */
      (function () {
        var nodes = Array.prototype.slice.call(svg.querySelectorAll(".arch-node rect.node-box")).map(function (r) { return r.getBBox(); });
        function hits(bb) { return nodes.some(function (n) { return bb.x < n.x + n.width && bb.x + bb.width > n.x && bb.y < n.y + n.height && bb.y + bb.height > n.y; }); }
        for (var i = 0; i < labels.length; i++) {
          var r = labels[i]; if (r.tagName !== "rect") continue;
          var t = labels[i + 1] && labels[i + 1].tagName === "text" ? labels[i + 1] : null;
          if (!hits(r.getBBox())) continue;
          var moved = false;
          var steps = [ -22, 22, -40, 40, -58, 58, -76, 76 ];
          for (var k = 0; k < steps.length && !moved; k++) {
            var dy = steps[k];
            r.setAttribute("transform", "translate(0," + dy + ")"); if (t) t.setAttribute("transform", "translate(0," + dy + ")");
            var bb0 = r.getBBox(); var bb = { x: bb0.x, y: bb0.y + dy, width: bb0.width, height: bb0.height };
            if (!hits(bb) && bb.y > 30 && bb.y + bb.height < 380) moved = true;
          }
          if (!moved) { r.removeAttribute("transform"); if (t) t.removeAttribute("transform"); }
        }
      })();
    })();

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

  function loadEpisode(idx, autoPlay, userGesture) {
    if (idx < 0) idx = 0;
    if (idx >= EPS.length) idx = EPS.length - 1;
    state.epIndex = idx;
    var ep = EPS[idx];
    videoEl.src = ep.video;
    videoEl.playbackRate = parseFloat($("sel-speed").value || "1");
    captionOverlay.textContent = "";
    renderEpisodeList();
    renderEpisodeDetails();
    updateFsTitle();
    if (autoPlay) attemptPlay(!!userGesture);
  }

  /* v1.1 autoplay helpers (defined below; hoisted) */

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
        cancelNextCountdown();
        loadEpisode(parseInt(this.getAttribute("data-ep-idx"), 10), true, true);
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
      startNextCountdown();
    }
  });

  $("btn-play-pause").addEventListener("click", function () {
    if (videoEl.paused) videoEl.play().catch(function () {});
    else videoEl.pause();
  });
  $("btn-prev-ep").addEventListener("click", function () { cancelNextCountdown(); loadEpisode(state.epIndex - 1, state.autoplayStart, true); });
  $("btn-next-ep").addEventListener("click", function () { cancelNextCountdown(); loadEpisode(state.epIndex + 1, state.autoplayStart, true); });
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
  $("btn-fullscreen").addEventListener("click", function () { toggleVideoFullscreen(); });

  /* Keyboard shortcuts (v1.1): architecture Esc, flashcard keys, video studio keys */
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    var k = e.key.toLowerCase();
    if (e.key === "Escape") {
      if (archFsActive()) { exitArchFullscreen(); return; }
      if (videoFsActive()) { exitVideoFullscreen(); return; }
    }
    if (window.StudioV11 && window.StudioV11.handleCardKeys && window.StudioV11.handleCardKeys(e)) return;
    var onButton = (tag === "button" || tag === "a");
    if (e.code === "Space" || e.key === " ") {
      if (onButton) return;
      e.preventDefault();
      togglePlay();
    } else if (k === "k") {
      togglePlay();
    } else if (k === "j" || e.key === "ArrowLeft") {
      if (e.key === "ArrowLeft") e.preventDefault();
      videoEl.currentTime = Math.max(0, videoEl.currentTime - 10);
    } else if (k === "l" || e.key === "ArrowRight") {
      if (e.key === "ArrowRight") e.preventDefault();
      videoEl.currentTime = Math.min(videoEl.duration || 0, videoEl.currentTime + 10);
    } else if (k === "n") {
      cancelNextCountdown();
      loadEpisode(state.epIndex + 1, state.autoplayStart, true);
    } else if (k === "p") {
      cancelNextCountdown();
      loadEpisode(state.epIndex - 1, state.autoplayStart, true);
    } else if (k === "c") {
      $("btn-cc").click();
    } else if (k === "f") {
      toggleVideoFullscreen();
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
      /* v2 fix: rows B/C store txToCarrier/rxFromCarrier; normalize keys so no cell renders "undefined" */
      var txV = (o.txToCloud != null) ? o.txToCloud : o.txToCarrier;
      var rxV = (o.rxFromCloud != null) ? o.rxFromCloud : o.rxFromCarrier;
      html += '<tr><td><strong>' + esc(o.point) + '</strong></td><td>' + esc(txV) + '</td><td>' + esc(rxV) + '</td></tr>';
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

    $("sl-rx").addEventListener("input", function () { s.localRx = parseInt(this.value, 10); renderLabs(); });
    $("sl-tx").addEventListener("input", function () { s.remoteTx = parseInt(this.value, 10); renderLabs(); });
    $("sl-mult").addEventListener("input", function () { s.multiplier = parseInt(this.value, 10); renderLabs(); });
    $("sl-hold").addEventListener("input", function () { s.bgpHold = parseInt(this.value, 10); renderLabs(); });
    $("sl-ra").addEventListener("input", function () { s.regionALoadPct = parseInt(this.value, 10); renderLabs(); });
    $("sl-rb").addEventListener("input", function () { s.regionBLoadPct = parseInt(this.value, 10); renderLabs(); });
    $("btn-carrier-flap").addEventListener("click", function () { s.carrierFlap = !s.carrierFlap; renderLabs(); });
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


  /* =========================================================
     v1.1 — FULLSCREEN HELPERS (native Fullscreen API + .is-fullscreen overlay fallback)
     ========================================================= */
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function requestFs(el, fallbackClassTarget) {
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    function fallback() { fallbackClassTarget.classList.add("is-fullscreen"); document.body.classList.add("fs-lock"); syncFsClasses(); }
    if (!req) { fallback(); return; }
    try {
      var p = req.call(el);
      if (p && p.then) p.then(function () { syncFsClasses(); }).catch(fallback);
      else setTimeout(function () { if (fsElement() !== el) fallback(); else syncFsClasses(); }, 250);
    } catch (e) { fallback(); }
  }
  function exitFs(el) {
    el.classList.remove("is-fullscreen");
    document.body.classList.remove("fs-lock");
    if (fsElement() === el) {
      var ex = document.exitFullscreen || document.webkitExitFullscreen;
      if (ex) { try { var p = ex.call(document); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    }
    syncFsClasses();
  }
  function archFsActive() { var el = $("arch-stage-wrapper"); return !!el && (fsElement() === el || el.classList.contains("is-fullscreen")); }
  function videoFsActive() { var el = $("video-shell"); return !!el && (fsElement() === el || el.classList.contains("is-fullscreen")); }
  function syncFsClasses() {
    var a = $("arch-stage-wrapper"), v = $("video-shell");
    if (a && fsElement() === a) a.classList.add("is-fullscreen");
    if (v && fsElement() === v) v.classList.add("is-fullscreen");
    if (a && fsElement() !== a && a.getAttribute("data-native-fs") === "1") { a.classList.remove("is-fullscreen"); a.removeAttribute("data-native-fs"); }
    if (v && fsElement() !== v && v.getAttribute("data-native-fs") === "1") { v.classList.remove("is-fullscreen"); v.removeAttribute("data-native-fs"); }
    if (a && fsElement() === a) a.setAttribute("data-native-fs", "1");
    if (v && fsElement() === v) v.setAttribute("data-native-fs", "1");
    var ab = $("btn-arch-fullscreen");
    if (ab) ab.textContent = archFsActive() ? "🗗 Exit 3D Fullscreen" : "🖥️ Fullscreen 3D Canvas";
    var vb = $("btn-fullscreen");
    if (vb) vb.textContent = videoFsActive() ? "🗗 Exit Fullscreen" : "⛶ Fullscreen";
  }
  document.addEventListener("fullscreenchange", syncFsClasses);
  document.addEventListener("webkitfullscreenchange", syncFsClasses);

  function enterArchFullscreen() { requestFs($("arch-stage-wrapper"), $("arch-stage-wrapper")); }
  function exitArchFullscreen() { exitFs($("arch-stage-wrapper")); }
  $("btn-arch-fullscreen").addEventListener("click", function () { if (archFsActive()) exitArchFullscreen(); else enterArchFullscreen(); });
  $("btn-arch-exit-fs").addEventListener("click", function () { exitArchFullscreen(); });

  function toggleVideoFullscreen() { if (videoFsActive()) exitVideoFullscreen(); else requestFs($("video-shell"), $("video-shell")); }
  function exitVideoFullscreen() { exitFs($("video-shell")); }
  $("btn-exit-fullscreen").addEventListener("click", function () { exitVideoFullscreen(); });

  /* =========================================================
     v1.1 — ARCHITECTURE 3D PERSPECTIVE STAGE
     ========================================================= */
  var A3 = window.STUDIO_ARCH_3D || { limits: { rxMin: -35, rxMax: 35, ryMin: -40, ryMax: 40, zoomMin: 80, zoomMax: 140 }, presets: [] };
  var view3d = { rx: 16, ry: -14, zoom: 100, preset: "hero" };
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function apply3d() {
    var w = $("arch-3d-world"), vp = $("arch-viewport");
    if (!w) return;
    w.style.transform = "rotateX(" + view3d.rx.toFixed(1) + "deg) rotateY(" + view3d.ry.toFixed(1) + "deg) scale(" + (view3d.zoom / 100).toFixed(2) + ")";
    vp.classList.toggle("mode-flat", view3d.preset === "flat" || (view3d.rx === 0 && view3d.ry === 0));
    var btns = $("arch-3d-controls").querySelectorAll("button[data-preset]");
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle("active", btns[i].getAttribute("data-preset") === view3d.preset && view3d.preset !== "reset");
    var z = $("arch-zoom"); if (z) z.value = String(view3d.zoom);
    var zv = $("arch-zoom-val"); if (zv) zv.textContent = Math.round(view3d.zoom) + "%";
    var av = $("arch-angle-val"); if (av) av.textContent = "X " + Math.round(view3d.rx) + "° · Y " + Math.round(view3d.ry) + "°";
  }
  function setPreset(id) {
    for (var i = 0; i < A3.presets.length; i++) {
      if (A3.presets[i].id === id) {
        view3d.rx = A3.presets[i].rx; view3d.ry = A3.presets[i].ry; view3d.zoom = A3.presets[i].zoom;
        view3d.preset = (id === "reset") ? (A3.defaultPreset || "hero") : id;
      }
    }
    apply3d();
  }
  function render3dControls() {
    var host = $("arch-3d-controls");
    host.innerHTML =
      '<span class="ctl-label">🧊 3D View</span>' +
      A3.presets.map(function (p) { return '<button type="button" class="btn" data-preset="' + p.id + '">' + p.label + '</button>'; }).join("") +
      '<span class="angle-val" id="arch-angle-val"></span>' +
      '<span class="zoom-group"><span class="ctl-label">🔍 Zoom</span>' +
        '<button type="button" class="btn" id="arch-zoom-out" aria-label="Zoom out">−</button>' +
        '<input type="range" id="arch-zoom" min="80" max="140" step="5" value="100" aria-label="Zoom" />' +
        '<button type="button" class="btn" id="arch-zoom-in" aria-label="Zoom in">+</button>' +
        '<span class="zoom-val" id="arch-zoom-val">100%</span></span>';
    var btns = host.querySelectorAll("button[data-preset]");
    for (var i = 0; i < btns.length; i++) btns[i].addEventListener("click", function () { setPreset(this.getAttribute("data-preset")); });
    $("arch-zoom").addEventListener("input", function () { view3d.zoom = clamp(parseInt(this.value, 10), A3.limits.zoomMin, A3.limits.zoomMax); apply3d(); });
    $("arch-zoom-out").addEventListener("click", function () { view3d.zoom = clamp(view3d.zoom - 10, A3.limits.zoomMin, A3.limits.zoomMax); apply3d(); });
    $("arch-zoom-in").addEventListener("click", function () { view3d.zoom = clamp(view3d.zoom + 10, A3.limits.zoomMin, A3.limits.zoomMax); apply3d(); });
    apply3d();
  }
  (function bindDrag() {
    var vp = $("arch-viewport");
    var dragging = false, sx = 0, sy = 0, srx = 0, sry = 0, moved = false, pid = null;
    vp.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true; moved = false; sx = e.clientX; sy = e.clientY; srx = view3d.rx; sry = view3d.ry; pid = e.pointerId;
    });
    vp.addEventListener("pointermove", function (e) {
      if (!dragging || (pid !== null && e.pointerId !== pid)) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 6) return;
      if (!moved) { moved = true; vp.classList.add("dragging"); try { vp.setPointerCapture(pid); } catch (err) {} }
      view3d.ry = clamp(sry + dx * 0.25, A3.limits.ryMin, A3.limits.ryMax);
      view3d.rx = clamp(srx - dy * 0.25, A3.limits.rxMin, A3.limits.rxMax);
      view3d.preset = "custom";
      apply3d();
      e.preventDefault();
    });
    function end() { dragging = false; pid = null; vp.classList.remove("dragging"); setTimeout(function () { moved = false; }, 0); }
    vp.addEventListener("pointerup", end);
    vp.addEventListener("pointercancel", end);
    vp.addEventListener("click", function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); } }, true);
  })();

  /* =========================================================
     v1.1 — VIDEO STUDIO AUTOPLAY + COUNTDOWN
     ========================================================= */
  function showUnmute(show) { var b = $("btn-unmute"); if (b) b.hidden = !show; }
  function attemptPlay(userGesture) {
    if (userGesture) videoEl.muted = false;
    var p;
    try { p = videoEl.play(); } catch (e) { p = null; }
    if (p && p.catch) {
      p.then(function () { showUnmute(videoEl.muted); }).catch(function () {
        if (!videoEl.muted) {
          videoEl.muted = true;
          var p2 = videoEl.play();
          if (p2 && p2.then) p2.then(function () { showUnmute(true); }).catch(function () { videoEl.muted = false; showUnmute(false); });
          else showUnmute(true);
        }
      });
    }
  }
  function togglePlay() {
    if (videoEl.paused) { videoEl.muted = false; showUnmute(false); videoEl.play().catch(function () {}); }
    else videoEl.pause();
  }
  function updateFsTitle() {
    var ep = EPS[state.epIndex];
    var t = $("fs-ep-title");
    if (t && ep) t.textContent = "EP" + ep.num + " · " + ep.title;
  }
  $("btn-unmute").addEventListener("click", function () { videoEl.muted = false; showUnmute(false); if (videoEl.paused) videoEl.play().catch(function () {}); });
  videoEl.addEventListener("volumechange", function () { if (!videoEl.muted) showUnmute(false); });

  var nextTimer = null, nextLeft = 0;
  function startNextCountdown() {
    cancelNextCountdown();
    var nx = EPS[state.epIndex + 1];
    if (!nx) return;
    nextLeft = 3;
    $("next-toast-ep").textContent = "EP" + nx.num + " · " + nx.title;
    $("next-toast-count").textContent = String(nextLeft);
    $("next-toast").hidden = false;
    nextTimer = setInterval(function () {
      nextLeft--;
      if (nextLeft <= 0) {
        cancelNextCountdown();
        loadEpisode(state.epIndex + 1, true, true);
      } else {
        $("next-toast-count").textContent = String(nextLeft);
      }
    }, 1000);
  }
  function cancelNextCountdown() {
    if (nextTimer) { clearInterval(nextTimer); nextTimer = null; }
    var t = $("next-toast"); if (t) t.hidden = true;
  }
  $("btn-cancel-next").addEventListener("click", function () { cancelNextCountdown(); });
  $("btn-next-now").addEventListener("click", function () { cancelNextCountdown(); loadEpisode(state.epIndex + 1, true, true); });
  $("btn-autoplay-start").addEventListener("click", function () {
    state.autoplayStart = !state.autoplayStart;
    this.textContent = state.autoplayStart ? "Autoplay: ON" : "Autoplay: OFF";
    this.className = "btn " + (state.autoplayStart ? "btn-mint" : "");
    if (!state.autoplayStart) videoEl.pause();
  });
  videoEl.addEventListener("play", function () { if (nextTimer) cancelNextCountdown(); });


  /* =========================================================
     v1.1 — LABS: Live Triage Console, Progressive Hints, Bar-Raiser Debrief, Mastery Bar
     ========================================================= */
  var L11 = window.STUDIO_LABS_V11 || {};
  var LAB_IDS = ["lab1", "lab2", "lab3", "lab4", "lab5"];
  var labX = {};
  function resetLabX(id) { labX[id] = { probe: null, hints: 0, l2choice: null }; }
  LAB_IDS.forEach(resetLabX);

  function labScore(id) {
    var got = 0, total = 1, attempted = false;
    if (id === "lab1") {
      total = LABS.lab1.questions.length;
      LABS.lab1.questions.forEach(function (q) { if (state.lab1Answers[q.id]) attempted = true; if (state.lab1Answers[q.id] === q.correct) got++; });
    } else if (id === "lab2") {
      var ch = L11.lab2 && L11.lab2.challenge;
      attempted = !!labX.lab2.l2choice;
      got = (ch && labX.lab2.l2choice === ch.correct) ? 1 : 0;
    } else if (id === "lab3") {
      total = LABS.lab3.steps.length;
      LABS.lab3.steps.forEach(function (st) { if (state.lab3Answers[st.id]) attempted = true; if (state.lab3Answers[st.id] === st.correct) got++; });
    } else if (id === "lab4") {
      total = LABS.lab4.hazards.length;
      attempted = state.lab4Submitted;
      if (state.lab4Submitted) LABS.lab4.hazards.forEach(function (h) { if (state.lab4Checked[h.id]) got++; });
    } else if (id === "lab5") {
      total = LABS.lab5.traps.length;
      LABS.lab5.traps.forEach(function (t) { if (state.lab5Practiced[t.id]) { got++; attempted = true; } });
    }
    return { got: got, total: total, attempted: attempted, solved: got === total };
  }

  function renderLabMastery() {
    var solved = 0, got = 0, total = 0;
    var chips = LAB_IDS.map(function (id, i) {
      var sc = labScore(id);
      if (sc.solved) solved++;
      got += sc.got; total += sc.total;
      var cls = sc.solved ? " solved" : (sc.attempted ? " partial" : "");
      return '<span class="lab-chip' + cls + '">' + (sc.solved ? "✅" : (sc.attempted ? "🟡" : "⚪")) + " Lab " + (i + 1) + " · " + sc.got + "/" + sc.total + "</span>";
    }).join("");
    var pct = total ? Math.round((got / total) * 100) : 0;
    $("lab-mastery").innerHTML =
      '<div class="lab-mastery-head"><span>🏆 Lab Mastery: <span id="lab-solved-count">' + solved + ' / 5 Solved</span></span>' +
      '<span class="pill ' + (pct === 100 ? "pill-mint" : "pill-lavender") + '" id="lab-score-pct">Score: ' + pct + '%</span></div>' +
      '<div class="progress-bar"><div class="progress-fill" id="lab-mastery-fill" style="width:' + pct + '%"></div></div>' +
      '<div class="lab-mastery-chips">' + chips + '</div>';
  }

  function colorizeTerminal(lines) {
    return lines.map(function (ln) { return '<span class="t-' + ln[0] + '">' + esc(ln[1]) + '</span>'; }).join("\n");
  }
  function renderTriageConsole(id) {
    var d = L11[id];
    if (!d) return "";
    var x = labX[id];
    var active = null;
    d.probes.forEach(function (p) { if (p.id === x.probe) active = p; });
    var screen = active
      ? '<span class="t-prompt">$ ' + esc(active.cmd) + '</span>\n' + colorizeTerminal(active.lines)
      : '<span class="t-dim"># Simulated Live Triage Console — click a diagnostic probe to reveal synthetic output before you answer.</span>';
    return '<div class="triage-console" id="triage-' + id + '">' +
      '<div class="triage-head"><span><span class="dots"><span style="background:#FF6B8B"></span><span style="background:#FFD166"></span><span style="background:#3DDC97"></span></span> 🖥️ Simulated Live Triage Console · LAB (synthetic output)</span>' +
      '<span style="font-weight:700;font-size:.78rem;opacity:.85">' + d.probes.length + ' probes</span></div>' +
      '<div class="triage-probes">' + d.probes.map(function (p) {
        return '<button type="button" class="probe-btn st-' + p.status + (x.probe === p.id ? ' active' : '') + '" data-probe="' + p.id + '">▸ ' + esc(p.label) + '</button>';
      }).join("") + '</div>' +
      '<pre class="triage-screen" id="triage-screen-' + id + '">' + screen + '</pre></div>';
  }
  function renderHintTools(id) {
    var d = L11[id];
    if (!d) return "";
    var x = labX[id];
    var html = '<div class="lab-tools"><button type="button" class="btn btn-butter" id="btn-lab-hint"' + (x.hints >= d.hints.length ? ' disabled' : '') + '>💡 Show Hint' + (x.hints ? ' (' + x.hints + '/' + d.hints.length + ')' : '') + '</button>' +
      (x.hints ? '<button type="button" class="btn" id="btn-lab-hint-reset">Hide Hints</button>' : '') + '</div>';
    if (x.hints) html += '<div class="hint-box" id="lab-hint-box"><strong>💡 Progressive Hints</strong><ol>' + d.hints.slice(0, x.hints).map(function (h) { return '<li>' + esc(h) + '</li>'; }).join("") + '</ol></div>';
    return html;
  }
  function debriefHtml(items) {
    return items.map(function (it) {
      return '<div class="debrief"><h4>🏅 Bar-Raiser Debrief — ' + esc(it.q) + '</h4>' +
        '<div class="db-right">✅ Why the right answer wins: ' + esc(it.right) + '</div>' +
        '<ul>' + it.wrong.map(function (w) { return '<li>❌ ' + esc(w) + '</li>'; }).join("") + '</ul>' +
        (it.signal ? '<div class="db-signal">⭐ ' + esc(it.signal) + '</div>' : '') + '</div>';
    }).join("");
  }
  function renderLab2Challenge() {
    var ch = L11.lab2 && L11.lab2.challenge;
    if (!ch) return "";
    var chosen = labX.lab2.l2choice;
    return '<div style="margin-top:16px;" id="lab2-challenge"><strong>' + esc(ch.prompt) + '</strong><div class="option-list">' +
      ch.options.map(function (o) {
        var cls = "option-btn";
        if (chosen === o.id) cls += (o.id === ch.correct ? " correct" : " wrong");
        return '<button type="button" class="' + cls + '" data-l2o="' + o.id + '">' + esc(o.id.toUpperCase() + ". " + o.text) + '</button>';
      }).join("") + '</div>' +
      (chosen ? '<div class="feedback-box ' + (chosen === ch.correct ? 'ok' : 'bad') + '">' + (chosen === ch.correct ? '✅ Correct decision! ' : '❌ Not the bar-raising decision. ') + esc(chosen === ch.correct ? ch.debrief.right : 'Review the Region B headroom KPI and try again.') + '</div>' : '') +
      '</div>';
  }
  function renderDebriefFor(id) {
    var d = L11[id];
    if (!d) return "";
    var sc = labScore(id);
    if (!sc.attempted) return "";
    if (id === "lab2") return debriefHtml([d.challenge.debrief]);
    return debriefHtml(d.debrief);
  }

  var _renderLabsBase = renderLabs;
  renderLabs = function () {
    _renderLabsBase();
    var id = state.activeLab;
    var host = $("lab-host");
    var head = host.querySelector("h3");
    var extra = renderTriageConsole(id) + renderHintTools(id);
    if (head) head.insertAdjacentHTML("afterend", '<div id="lab-v11-top"></div>');
    var top = $("lab-v11-top");
    if (top) {
      var goal = head.nextElementSibling === top ? top.nextElementSibling : null;
      top.innerHTML = extra;
    }
    if (id === "lab2") host.insertAdjacentHTML("beforeend", renderLab2Challenge());
    host.insertAdjacentHTML("beforeend", renderDebriefFor(id));
    host.insertAdjacentHTML("beforeend", '<div class="lab-tools" style="margin-top:14px;"><button type="button" class="btn btn-butter" id="btn-reset-this-lab">↺ Reset This Lab</button></div>');

    var probes = host.querySelectorAll("button[data-probe]");
    for (var i = 0; i < probes.length; i++) probes[i].addEventListener("click", function () {
      labX[id].probe = (labX[id].probe === this.getAttribute("data-probe")) ? null : this.getAttribute("data-probe");
      renderLabs();
    });
    var hb = $("btn-lab-hint");
    if (hb) hb.addEventListener("click", function () { labX[id].hints = Math.min(L11[id].hints.length, labX[id].hints + 1); renderLabs(); });
    var hr = $("btn-lab-hint-reset");
    if (hr) hr.addEventListener("click", function () { labX[id].hints = 0; renderLabs(); });
    var l2 = host.querySelectorAll("button[data-l2o]");
    for (var j = 0; j < l2.length; j++) l2[j].addEventListener("click", function () { labX.lab2.l2choice = this.getAttribute("data-l2o"); renderLabs(); });
    $("btn-reset-this-lab").addEventListener("click", function () { $("btn-reset-lab").click(); });
    renderLabMastery();
  };

  $("btn-reset-lab").addEventListener("click", function () { resetLabX(state.activeLab); renderLabs(); });
  $("btn-reset-all-labs").addEventListener("click", function () {
    state.lab1Answers = {};
    state.lab2 = Object.assign({}, LABS.lab2.defaults);
    state.lab3Answers = {};
    state.lab4Checked = {}; state.lab4Submitted = false;
    state.lab5TrapIdx = 0; state.lab5Mode = "challenge"; state.lab5Practiced = {};
    LAB_IDS.forEach(resetLabX);
    renderLabs();
  });


  /* =========================================================
     v1.1 — RUNBOOKS: colorful category pills, syntax highlighting, Sev-1 callouts, copy feedback
     ========================================================= */
  var RB_CATS = window.STUDIO_RUNBOOK_CATEGORIES || [{ id: "All", label: "All" }];
  var HL_CMDS = "systemctl|ss|journalctl|tcpdump|sngrep|tshark|openssl|s_client|x509|vtysh|ip|sysctl|grep|nft|conntrack|timeout|mkdir|strace|tail|head|sort|uniq|wc|cat|aws|python3|echo|lint|import|subprocess";
  function highlightCmd(src) {
    var re = /(#[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b\d{1,3}(?:\.\d{1,3}){3}(?:\/\d{1,2})?\b)|(\bports?\s+\d{2,5}\b|\b(?:sport|dport|srcport|dstport)\s*(?:=|==)\s*:?\d{2,5}\b|:\d{2,5}\b)|((?:^|\s)--?[A-Za-z][\w-]*)|(\|\||&&|\||>=|<=|==)|(\/[\w.\/-]+)|\b(__CMDS__)\b|([\w.-]+)/g;
    re = new RegExp(re.source.replace("__CMDS__", HL_CMDS), "g");
    var out = "", last = 0, m;
    while ((m = re.exec(src)) !== null) {
      out += esc(src.slice(last, m.index));
      var cls = m[1] ? "tk-comment" : m[2] ? (/(port|sip\.|rtp|udp|tcp|host|Error)/.test(m[2]) ? "tk-filter" : "tk-str") : m[3] ? "tk-ip" : m[4] ? "tk-port" : m[5] ? "tk-flag" : m[6] ? "tk-op" : m[7] ? "tk-path" : m[8] ? "tk-cmd" : "";
      var txt = m[0];
      if (m[5]) {
        var lead = txt.match(/^\s*/)[0];
        out += lead + '<span class="tk-flag">' + esc(txt.slice(lead.length)) + '</span>';
      } else if (cls) {
        out += '<span class="' + cls + '">' + esc(txt) + '</span>';
      } else {
        out += esc(txt);
      }
      last = m.index + txt.length;
      if (txt.length === 0) re.lastIndex++;
    }
    out += esc(src.slice(last));
    return out;
  }

  renderRunbooks = function () {
    var counts = { All: RUNBOOKS.length };
    RUNBOOKS.forEach(function (r) { counts[r.group] = (counts[r.group] || 0) + 1; });
    $("runbook-filters").innerHTML = RB_CATS.map(function (c) {
      return '<button type="button" class="rb-pill' + (c.id === state.runbookCat ? ' active' : '') + '" data-rbcat="' + esc(c.id) + '" style="--pill-bg:' + c.bg + ';--pill-bd:' + c.bd + ';--pill-fg:' + c.fg + ';">' + esc(c.label) + '<span class="cnt">(' + (counts[c.id] || 0) + ')</span></button>';
    }).join("");
    var fbtns = $("runbook-filters").querySelectorAll("button[data-rbcat]");
    for (var f = 0; f < fbtns.length; f++) {
      fbtns[f].addEventListener("click", function () { state.runbookCat = this.getAttribute("data-rbcat"); renderRunbooks(); });
    }
    var filtered = RUNBOOKS.filter(function (r) { return state.runbookCat === "All" || r.group === state.runbookCat; });
    $("runbook-grid").innerHTML = filtered.map(function (r) {
      var cat = RB_CATS.filter(function (c) { return c.id === r.group; })[0] || {};
      return '<article class="runbook-card" data-rb-id="' + r.id + '" style="--rb-accent:' + (cat.accent || "#1766AB") + ';">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<span class="pill pill-mint">✅ ' + esc(r.badge) + '</span>' +
          '<span class="rb-pill" style="cursor:default;--pill-bg:' + (cat.bg || "#fff") + ';--pill-bd:' + (cat.bd || "#ccc") + ';--pill-fg:' + (cat.fg || "#203653") + ';">' + esc(cat.label || r.group || r.category) + '</span>' +
        '</div>' +
        '<h3 style="margin:0;font-size:1.05rem;">' + esc(r.title) + '</h3>' +
        '<p style="margin:0;font-size:0.86rem;color:#455C77;">' + esc(r.why) + '</p>' +
        '<pre class="term-code rb-command">' + highlightCmd(r.command) + '</pre>' +
        '<div style="display:flex;gap:8px;align-items:center;">' +
          '<button type="button" class="btn btn-primary copy-btn" data-copy-id="' + r.id + '">📋 Copy Command</button>' +
          '<span id="copy-msg-' + r.id + '" class="copy-msg" style="font-size:0.82rem;font-weight:800;color:#08765F;"></span>' +
        '</div>' +
        ((r.healthy || r.fault) ? '<div class="out-badges">' + (r.healthy ? '<span class="out-badge healthy">🟢 Healthy: ' + esc(r.healthy) + '</span>' : '') + (r.fault ? '<span class="out-badge fault">🔴 Fault: ' + esc(r.fault) + '</span>' : '') + '</div>' : '') +
        '<details><summary style="cursor:pointer;font-weight:700;font-size:0.85rem;color:#1766AB;">Simulated Lab Output (click to expand)</summary>' +
          '<pre class="term-code" style="margin-top:6px;">' + highlightCmd(r.simulatedOutput) + '</pre>' +
        '</details>' +
        (r.sev1 ? '<div class="sev1-callout">🚨 When to run in Sev-1: ' + esc(r.sev1) + '</div>' : '') +
        '<div class="redline-strip">⛔ ' + esc(r.redLineNote) + '</div>' +
      '</article>';
    }).join("");

    var cbtns = $("runbook-grid").querySelectorAll("button[data-copy-id]");
    for (var c = 0; c < cbtns.length; c++) {
      cbtns[c].addEventListener("click", function () {
        var btn = this;
        var id = btn.getAttribute("data-copy-id");
        var rb = RUNBOOKS.filter(function (x) { return x.id === id; })[0];
        if (!rb) return;
        var doneMsg = $("copy-msg-" + id);
        function ok() {
          doneMsg.textContent = "Copied!";
          btn.classList.add("copied");
          var old = btn.textContent;
          btn.textContent = "✅ Copied!";
          setTimeout(function () { doneMsg.textContent = ""; btn.classList.remove("copied"); btn.textContent = old; }, 1800);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(rb.command).then(ok).catch(function () { fallbackCopy(rb.command, doneMsg); ok(); });
        } else {
          fallbackCopy(rb.command, doneMsg);
          ok();
        }
      });
    }
  };


  /* =========================================================
     v1.1 — FLASHCARDS: 3D flip, domain/difficulty pills, shuffle, unmastered-only, quiz mode, keys
     ========================================================= */
  var deck11 = { order: CARDS.map(function (c) { return c.id; }), unmasteredOnly: false, mode: "study", quiz: { answered: null, correct: 0, total: 0, streak: 0, best: 0, options: null, forId: null }, active: false };
  function cardById(id) { for (var i = 0; i < CARDS.length; i++) if (CARDS[i].id === id) return CARDS[i]; return null; }
  function diffClass(d) { return d === "Core" ? "diff-core" : (d === "Bar-Raiser" ? "diff-barraiser" : "diff-intermediate"); }
  function deckList() {
    var list = deck11.order.map(cardById).filter(Boolean);
    if (state.cardFilter !== "All" && state.cardFilter !== "Review") list = list.filter(function (c) { return c.ep === state.cardFilter; });
    if (state.cardFilter === "Review" || deck11.unmasteredOnly) list = list.filter(function (c) { return state.mastery[c.id] !== "got"; });
    return list;
  }
  function shuffleDeck() {
    var a = deck11.order.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    deck11.order = a;
    state.cardIdx = 0; state.cardFlipped = false; deck11.quiz.answered = null;
  }
  function quizOptions(card) {
    if (deck11.quiz.forId === card.id && deck11.quiz.options) return deck11.quiz.options;
    var same = CARDS.filter(function (c) { return c.id !== card.id && c.domain === card.domain; });
    var others = CARDS.filter(function (c) { return c.id !== card.id && c.domain !== card.domain; });
    function sh(arr) { arr = arr.slice(); for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
    var pool = sh(same).concat(sh(others)).slice(0, 3).map(function (c) { return { text: c.back, correct: false }; });
    var opts = sh(pool.concat([{ text: card.back, correct: true }]));
    deck11.quiz.options = opts; deck11.quiz.forId = card.id;
    return opts;
  }
  function markCard(card, status, deck) {
    state.mastery[card.id] = status;
    saveState({ mastery: state.mastery });
    var n = deckList().length;
    if (deck11.unmasteredOnly || state.cardFilter === "Review") { if (state.cardIdx >= n) state.cardIdx = 0; }
    else state.cardIdx = n ? (state.cardIdx + 1) % n : 0;
    state.cardFlipped = false; deck11.quiz.answered = null;
    renderFlashcards();
  }
  function pillsHtml(card) {
    return '<span class="dom-pill ' + esc(card.domainClass || "dom-sip") + '">' + card.icon + ' ' + esc(card.domain || card.ep) + '</span>' +
      '<span class="diff-pill ' + diffClass(card.difficulty) + '">' + (card.difficulty === "Bar-Raiser" ? "🏅 " : (card.difficulty === "Core" ? "🟢 " : "🟡 ")) + esc(card.difficulty || "Intermediate") + '</span>';
  }

  renderFlashcards = function () {
    var masteredCount = CARDS.filter(function (c) { return state.mastery[c.id] === "got"; }).length;
    var pct = Math.round((masteredCount / CARDS.length) * 100);
    $("flash-progress-fill").style.width = pct + "%";
    var pl = $("flash-progress-label");
    if (!pl) {
      $("flash-progress-fill").parentNode.insertAdjacentHTML("beforebegin", '<div class="deck-progress-label" id="flash-progress-label"></div>');
      pl = $("flash-progress-label");
    }
    pl.innerHTML = '<span>📈 Mastery Progress</span><span id="flash-mastery-text">' + masteredCount + ' / ' + CARDS.length + ' mastered (' + pct + '%)</span>';

    var filters = ["All", "Review", "EP01", "EP02", "EP03", "EP04", "EP05", "EP06", "EP07", "EP08"];
    $("flash-controls").innerHTML =
      '<div class="toolbar-group">' +
        '<span class="mode-toggle" role="group" aria-label="Deck mode">' +
          '<button type="button" class="btn' + (deck11.mode === "study" ? ' active' : '') + '" id="btn-mode-study">📖 Study Mode</button>' +
          '<button type="button" class="btn' + (deck11.mode === "quiz" ? ' active' : '') + '" id="btn-mode-quiz">⚡ Rapid 4-Choice Quiz</button>' +
        '</span>' +
        filters.map(function (f) { return '<button type="button" class="btn' + (f === state.cardFilter ? ' active' : '') + '" data-cfilter="' + f + '">' + (f === "Review" ? "🔁 Needs Review" : f) + '</button>'; }).join("") +
        '<button type="button" class="btn btn-butter" id="btn-shuffle">🔀 Shuffle</button>' +
        '<button type="button" class="btn' + (deck11.unmasteredOnly ? ' active' : '') + '" id="btn-unmastered">🎯 Unmastered Only</button>' +
      '</div>' +
      '<span class="pill pill-mint">Mastery: ' + masteredCount + ' / ' + CARDS.length + ' (' + pct + '%)</span>';

    var fbtns = $("flash-controls").querySelectorAll("button[data-cfilter]");
    for (var f = 0; f < fbtns.length; f++) fbtns[f].addEventListener("click", function () {
      state.cardFilter = this.getAttribute("data-cfilter"); state.cardIdx = 0; state.cardFlipped = false; deck11.quiz.answered = null; renderFlashcards();
    });
    $("btn-shuffle").addEventListener("click", function () { shuffleDeck(); renderFlashcards(); });
    $("btn-unmastered").addEventListener("click", function () { deck11.unmasteredOnly = !deck11.unmasteredOnly; state.cardIdx = 0; state.cardFlipped = false; deck11.quiz.answered = null; renderFlashcards(); });
    $("btn-mode-study").addEventListener("click", function () { deck11.mode = "study"; state.cardFlipped = false; renderFlashcards(); });
    $("btn-mode-quiz").addEventListener("click", function () { deck11.mode = "quiz"; deck11.quiz.answered = null; renderFlashcards(); });

    var deck = deckList();
    var stage = $("flashcard-stage");
    if (!deck.length) {
      stage.innerHTML = '<div class="feedback-box ok" id="deck-empty">🎉 All cards in this view are mastered! Turn off "Unmastered Only" to review the full deck.</div>';
      return;
    }
    if (state.cardIdx >= deck.length) state.cardIdx = 0;
    var card = deck[state.cardIdx];
    var status = state.mastery[card.id] || "unseen";
    var statusPill = '<span class="pill ' + (status === "got" ? "pill-mint" : (status === "review" ? "pill-butter" : "pill-sky")) + '">' + (status === "got" ? "✅ Mastered" : (status === "review" ? "🔁 In Review Queue" : "✨ Not Yet Mastered")) + '</span>';
    var posPill = '<span class="pill pill-lavender">' + esc(card.ep) + ' · Card ' + (state.cardIdx + 1) + ' of ' + deck.length + '</span>';

    if (deck11.mode === "study") {
      stage.innerHTML =
        '<div class="flip-scene"><div class="flip-card' + (state.cardFlipped ? ' flipped' : '') + '" id="active-flashcard" tabindex="0" role="button" aria-label="Flip flashcard">' +
          '<div class="flip-face front">' +
            '<div class="flip-top"><div class="flip-pills">' + posPill + pillsHtml(card) + '</div>' + statusPill + '</div>' +
            '<div class="flashcard-text">' + esc(card.front) + '</div>' +
            '<div style="font-size:0.82rem;color:#455C77;font-weight:700;">QUESTION SIDE — Click card or press Space to flip</div>' +
          '</div>' +
          '<div class="flip-face back">' +
            '<div class="flip-top"><div class="flip-pills">' + posPill + pillsHtml(card) + '</div>' + statusPill + '</div>' +
            '<div class="flashcard-text">' + esc(card.back) + '</div>' +
            '<div style="font-size:0.82rem;color:#455C77;font-weight:700;">ANSWER SIDE — Mark mastery below (M = mastered)</div>' +
          '</div>' +
        '</div></div>' +
        '<div class="flash-actions">' +
          '<button type="button" class="btn" id="btn-card-prev">⬅ Prev Card</button>' +
          '<button type="button" class="btn btn-butter" id="btn-card-review">🔁 Review Again</button>' +
          '<button type="button" class="btn btn-mint" id="btn-card-got">✅ Got It</button>' +
          '<button type="button" class="btn" id="btn-card-next">Next Card ➡</button>' +
        '</div>' +
        '<div style="text-align:center;margin-top:8px;font-size:.78rem;color:#455C77;font-weight:700;">⌨️ Space flip · ←/→ navigate · M mark mastered</div>';
      $("active-flashcard").addEventListener("click", function () { state.cardFlipped = !state.cardFlipped; this.classList.toggle("flipped", state.cardFlipped); });
      $("btn-card-got").addEventListener("click", function () { markCard(card, "got"); });
      $("btn-card-review").addEventListener("click", function () { markCard(card, "review"); });
    } else {
      var opts = quizOptions(card);
      var ans = deck11.quiz.answered;
      stage.innerHTML =
        '<div class="quiz-q" id="quiz-question">' +
          '<div class="flip-top"><div class="flip-pills">' + posPill + pillsHtml(card) + '</div>' + statusPill + '</div>' +
          '<div class="flashcard-text">' + esc(card.front) + '</div>' +
          '<div style="font-size:0.82rem;color:#455C77;font-weight:700;">⚡ Pick the correct answer (keys 1–4)</div>' +
        '</div>' +
        '<div class="quiz-options" id="quiz-options">' + opts.map(function (o, i) {
          var cls = "quiz-opt";
          if (ans !== null) { if (o.correct) cls += " correct"; else if (i === ans) cls += " wrong"; }
          return '<button type="button" class="' + cls + '" data-qi="' + i + '"' + (ans !== null ? ' disabled' : '') + '><strong>' + (i + 1) + '.</strong> ' + esc(o.text) + '</button>';
        }).join("") + '</div>' +
        (ans !== null ? '<div class="feedback-box ' + (opts[ans].correct ? 'ok' : 'bad') + '" id="quiz-feedback">' + (opts[ans].correct ? '✅ Correct! Streak ' + deck11.quiz.streak + ' 🔥' : '❌ Not quite — the correct answer is highlighted in green.') + '</div>' : '') +
        '<div class="quiz-stats">' +
          '<span class="pill pill-lavender" id="quiz-score">Score: ' + deck11.quiz.correct + ' / ' + deck11.quiz.total + (deck11.quiz.total ? ' (' + Math.round(deck11.quiz.correct / deck11.quiz.total * 100) + '%)' : '') + '</span>' +
          '<span class="pill pill-butter" id="quiz-streak">🔥 Streak: ' + deck11.quiz.streak + '</span>' +
          '<span class="pill pill-sky">🏆 Best Streak: ' + deck11.quiz.best + '</span>' +
        '</div>' +
        '<div class="flash-actions">' +
          '<button type="button" class="btn" id="btn-card-prev">⬅ Prev Card</button>' +
          (ans !== null && !opts[ans].correct ? '<button type="button" class="btn btn-butter" id="btn-card-review">🔁 Review Again</button>' : '') +
          '<button type="button" class="btn" id="btn-card-next">Next Card ➡</button>' +
        '</div>';
      var qbs = stage.querySelectorAll("button[data-qi]");
      for (var q = 0; q < qbs.length; q++) qbs[q].addEventListener("click", function () { answerQuiz(card, parseInt(this.getAttribute("data-qi"), 10)); });
      var rv = $("btn-card-review");
      if (rv) rv.addEventListener("click", function () { state.mastery[card.id] = "review"; saveState({ mastery: state.mastery }); goCard(1); });
    }
    var pv = $("btn-card-prev"), nx = $("btn-card-next");
    if (pv) pv.addEventListener("click", function () { goCard(-1); });
    if (nx) nx.addEventListener("click", function () { goCard(1); });
  };
  function goCard(dir) {
    var n = deckList().length;
    if (!n) return;
    state.cardIdx = (state.cardIdx + dir + n) % n;
    state.cardFlipped = false; deck11.quiz.answered = null;
    renderFlashcards();
  }
  function answerQuiz(card, i) {
    if (deck11.quiz.answered !== null) return;
    var opts = quizOptions(card);
    deck11.quiz.answered = i;
    deck11.quiz.total++;
    if (opts[i].correct) {
      deck11.quiz.correct++; deck11.quiz.streak++;
      if (deck11.quiz.streak > deck11.quiz.best) deck11.quiz.best = deck11.quiz.streak;
      state.mastery[card.id] = "got";
    } else {
      deck11.quiz.streak = 0;
      state.mastery[card.id] = "review";
    }
    saveState({ mastery: state.mastery });
    renderFlashcards();
  }

  /* Track whether the learner is working in the flashcard deck (for keyboard routing) */
  $("sec-cards").addEventListener("pointerdown", function () { deck11.active = true; });
  $("sec-cards").addEventListener("focusin", function () { deck11.active = true; });
  ["sec-video", "sec-arch", "sec-labs", "sec-runbooks", "sec-downloads"].forEach(function (sid) {
    var el = $(sid); if (el) el.addEventListener("pointerdown", function () { deck11.active = false; });
  });
  window.addEventListener("scroll", function () {
    var r = $("sec-cards").getBoundingClientRect();
    if (r.top < window.innerHeight * 0.6 && r.bottom > window.innerHeight * 0.4) deck11.active = true;
    else if (r.bottom < 0 || r.top > window.innerHeight) deck11.active = false;
  }, { passive: true });

  window.StudioV11 = {
    handleCardKeys: function (e) {
      if (!deck11.active || videoFsActive() || archFsActive()) return false;
      var deck = deckList();
      if (!deck.length) return false;
      var card = deck[Math.min(state.cardIdx, deck.length - 1)];
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (e.code === "Space" || e.key === " ") {
        if (tag === "button") return false;
        e.preventDefault();
        if (deck11.mode === "study") { state.cardFlipped = !state.cardFlipped; var fc = $("active-flashcard"); if (fc) fc.classList.toggle("flipped", state.cardFlipped); }
        return true;
      }
      if (e.key === "ArrowRight") { e.preventDefault(); goCard(1); return true; }
      if (e.key === "ArrowLeft") { e.preventDefault(); goCard(-1); return true; }
      if (e.key.toLowerCase() === "m") { markCard(card, "got"); return true; }
      if (deck11.mode === "quiz" && /^[1-4]$/.test(e.key)) { answerQuiz(card, parseInt(e.key, 10) - 1); return true; }
      return false;
    }
  };
  $("btn-reset-cards").addEventListener("click", function () { deck11.quiz = { answered: null, correct: 0, total: 0, streak: 0, best: 0, options: null, forId: null }; renderFlashcards(); });

  /* Boot Studio */
  render3dControls();
  setPreset(A3.defaultPreset || "hero");
  renderArchitecture();
  loadEpisode(0, false);
  if (state.autoplayStart) attemptPlay(false);
  renderLabs();
  renderRunbooks();
  renderFlashcards();
})();
