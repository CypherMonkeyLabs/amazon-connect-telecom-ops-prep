(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ===================== 1. 5-TAB NAVIGATION ===================== */
  const tabs = $$(".tab-btn");
  const panels = {
    clips: $("#panel-clips"),
    arch: $("#panel-arch"),
    mock: $("#panel-mock"),
    sheets: $("#panel-sheets"),
    practice: $("#panel-practice"),
  };

  function switchTab(id) {
    tabs.forEach((btn) => {
      const active = btn.dataset.tab === id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.tabIndex = active ? 0 : -1;
    });
    Object.entries(panels).forEach(([k, el]) => {
      if (el) el.hidden = k !== id;
    });
    if (id !== "clips") {
      const v = $("#clip-video");
      if (v && !v.paused) v.pause();
    }
  }

  tabs.forEach((btn, idx) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    btn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const next = tabs[(idx + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
        next.focus();
        switchTab(next.dataset.tab);
      }
    });
  });

  function toggleFullscreen(el) {
    if (!el) return;
    const isNative = document.fullscreenElement === el;
    const isFallback = el.classList.contains("is-fullscreen");
    if (isNative) {
      document.exitFullscreen().catch(() => {});
    } else if (isFallback) {
      el.classList.remove("is-fullscreen");
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => el.classList.add("is-fullscreen"));
    } else {
      el.classList.add("is-fullscreen");
    }
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") $$(".is-fullscreen").forEach((el) => el.classList.remove("is-fullscreen"));
  });

  /* ===================== 2. VIDEO CLIPS (4 MODULES × 2 CLIPS) ===================== */
  const CLIPS = window.STUDIO_CLIPS_V2 || [];
  let currentClipIdx = 0;
  const videoEl = $("#clip-video");
  const vidStatus = $("#video-status");
  const vidStatusTxt = $("#video-status-text");
  const vidRetryBtn = $("#video-retry-btn");

  function renderPlaylist() {
    const wrap = $("#module-playlist");
    if (!wrap) return;
    const byMod = {};
    CLIPS.forEach((c, idx) => {
      (byMod[c.module] = byMod[c.module] || { title: c.moduleTitle, items: [] }).items.push({ c, idx });
    });
    wrap.innerHTML = Object.keys(byMod).sort().map((m) => {
      const grp = byMod[m];
      return `<div class="mod-group">
        <div class="mod-heading">${esc(grp.title)}</div>
        ${grp.items.map(({ c, idx }) => `
          <button class="clip-item ${idx === currentClipIdx ? "is-active" : ""}" data-clip-idx="${idx}" type="button">
            <div>
              <span class="clip-item-title">${c.num}. ${esc(c.title)}</span>
              <span class="clip-item-meta">${c.scenes.length} animated scenes</span>
            </div>
            <span class="clip-dur">${esc(c.duration)}</span>
          </button>`).join("")}
      </div>`;
    }).join("");
    $$(".clip-item", wrap).forEach((b) => b.addEventListener("click", () => loadClip(Number(b.dataset.clipIdx), true)));
  }

  function updateCaption(t) {
    const c = CLIPS[currentClipIdx];
    if (!c) return;
    let activeIdx = 0;
    for (let i = 0; i < c.scenes.length; i++) {
      if (t >= c.scenes[i].start) activeIdx = i;
    }
    const sc = c.scenes[activeIdx];
    if (sc) {
      $("#cap-scene-tag").textContent = sc.tag;
      $("#cap-scene-text").textContent = sc.text;
    }
    $$(".scene-chip").forEach((el, i) => el.classList.toggle("is-active", i === activeIdx));
  }

  function loadClip(idx, autoPlay = true) {
    if (!CLIPS.length) return;
    currentClipIdx = (idx + CLIPS.length) % CLIPS.length;
    const c = CLIPS[currentClipIdx];
    $("#clip-badge").textContent = c.badge;
    $("#clip-title").textContent = c.title;
    $("#clip-subtitle").textContent = c.subtitle;
    $("#btn-clip-mp3").href = c.audio;
    vidStatus.hidden = false;
    vidStatusTxt.textContent = `Loading ${c.title}…`;
    vidRetryBtn.hidden = true;
    videoEl.src = c.video;
    videoEl.load();
    if (autoPlay) {
      videoEl.play().catch(() => { /* autoplay may be muted/blocked on first load */ });
    }
    // Render scene jump strip
    const strip = $("#scene-strip");
    strip.innerHTML = c.scenes.map((s, i) =>
      `<button class="scene-chip ${i === 0 ? "is-active" : ""}" data-seek="${s.start}" type="button">${esc(s.tag)}</button>`
    ).join("");
    $$(".scene-chip", strip).forEach((b) => b.addEventListener("click", () => {
      videoEl.currentTime = Number(b.dataset.seek);
      videoEl.play().catch(() => {});
    }));
    updateCaption(0);
    renderPlaylist();
  }

  videoEl.addEventListener("canplay", () => { vidStatus.hidden = true; });
  videoEl.addEventListener("playing", () => { vidStatus.hidden = true; });
  videoEl.addEventListener("waiting", () => { vidStatus.hidden = false; vidStatusTxt.textContent = "Buffering…"; vidRetryBtn.hidden = true; });
  videoEl.addEventListener("error", () => {
    vidStatus.hidden = false;
    vidStatusTxt.textContent = "Video failed to load. Check connection or click Retry.";
    vidRetryBtn.hidden = false;
  });
  videoEl.addEventListener("timeupdate", () => updateCaption(videoEl.currentTime));
  videoEl.addEventListener("ended", () => {
    if ($("#chk-autoplay-next").checked && currentClipIdx < CLIPS.length - 1) {
      loadClip(currentClipIdx + 1, true);
    }
  });
  vidRetryBtn.addEventListener("click", () => loadClip(currentClipIdx, true));
  $("#btn-prev-clip").addEventListener("click", () => loadClip(currentClipIdx - 1, true));
  $("#btn-next-clip").addEventListener("click", () => loadClip(currentClipIdx + 1, true));
  $("#btn-video-fs").addEventListener("click", () => toggleFullscreen($("#video-studio-wrap")));

  /* ===================== 3. 3D INTERACTIVE ARCHITECTURE ===================== */
  const ARCH_LAYERS = (window.STUDIO_ARCHITECTURE && window.STUDIO_ARCHITECTURE.layers) || [];
  let archLayerIdx = 0;
  let arch3d = true;
  let archBroken = false;
  let archRx = 26, archRz = -12, archZoom = 100;

  function applyArchTransform() {
    const plane = $("#arch-3d-plane");
    if (!plane) return;
    if (arch3d) {
      plane.style.transform = `scale(${archZoom / 100}) rotateX(${archRx}deg) rotateZ(${archRz}deg)`;
    } else {
      plane.style.transform = `scale(${archZoom / 100})`;
    }
    $("#arch-rx").value = archRx;
    $("#arch-rz").value = archRz;
    $("#arch-zoom").value = archZoom;
  }

  function showNodeInspector(node) {
    if (!node) return;
    $("#insp-title").textContent = `${node.icon || "🔹"} ${node.title}`;
    $("#insp-tag").textContent = node.tag || "";
    $("#insp-ports").textContent = node.ports || "Standard HTTPS/SIP/RTP";
    $("#insp-role").textContent = node.role || "";
    const extra = [];
    if (node.failureMode) extra.push(`<strong>Common Failure:</strong> ${esc(node.failureMode)}`);
    if (node.triageCmd) extra.push(`<strong>Quick Check:</strong> <code>${esc(node.triageCmd)}</code>`);
    if (node.awsService) extra.push(`<strong>AWS Service:</strong> ${esc(node.awsService)}`);
    $("#insp-extra").innerHTML = extra.length ? extra.join("<br><br>") : "Click <strong>Break Audio</strong> above to watch the 02:00 AZ one-way audio drop at the ingress VIP.";
  }

  function renderArch() {
    const pills = $("#arch-layer-pills");
    pills.innerHTML = ARCH_LAYERS.map((L, i) =>
      `<button class="layer-pill ${i === archLayerIdx ? "is-active" : ""}" data-lidx="${i}" type="button">${esc(L.icon || "")} ${esc(L.badge || L.title)}</button>`
    ).join("");
    $$(".layer-pill", pills).forEach((b) => b.addEventListener("click", () => {
      archLayerIdx = Number(b.dataset.lidx);
      renderArch();
    }));

    const L = ARCH_LAYERS[archLayerIdx];
    const svg = $("#arch-svg");
    if (!L || !svg) return;
    const nodes = L.nodes || [];
    const edges = L.edges || [];
    const nodeMap = {};
    nodes.forEach((n) => (nodeMap[n.id] = n));

    let minX = 9999, minY = 9999, maxX = 0, maxY = 0;
    nodes.forEach((n) => {
      minX = Math.min(minX, n.x); minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + n.w); maxY = Math.max(maxY, n.y + n.h);
    });
    const vbX = Math.max(0, minX - 30), vbY = Math.max(0, minY - 30);
    const vbW = Math.max(700, maxX - minX + 60), vbH = Math.max(360, maxY - minY + 60);
    svg.setAttribute("viewBox", `${vbX} ${vbY} ${vbW} ${vbH}`);

    let html = `<defs>
      <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b"/>
      </marker>
    </defs>`;

    edges.forEach((e, ei) => {
      const a = nodeMap[e.from], b = nodeMap[e.to];
      if (!a || !b) return;
      const x1 = a.x + a.w / 2, y1 = a.y + a.h / 2;
      const x2 = b.x + b.w / 2, y2 = b.y + b.h / 2;
      const isDropEdge = archBroken && (ei === 1 || /RTP|Media|Relay/i.test(e.label || ""));
      const col = isDropEdge ? "#e11d48" : (e.color || "#4f46e5");
      html += `<path id="edge-${ei}" d="M ${x1} ${y1} L ${x2} ${y2}" stroke="${col}" stroke-width="3" fill="none" stroke-dasharray="${isDropEdge ? "8 6" : (e.dashed ? "6 4" : "none")}" marker-end="url(#arr)"/>`;
      // Animated live packet dot along path
      if (!isDropEdge) {
        html += `<circle r="5.5" fill="${col}"><animateMotion dur="${2.2 + (ei % 3) * 0.4}s" repeatCount="indefinite" path="M ${x1} ${y1} L ${x2} ${y2}"/></circle>`;
      } else {
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        html += `<circle cx="${mx}" cy="${my}" r="11" fill="#e11d48"/><text x="${mx}" y="${my + 4}" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">✕</text>`;
      }
      if (e.label) {
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - 8;
        html += `<text x="${mx}" y="${my}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${col}">${esc(e.label.slice(0, 34))}</text>`;
      }
    });

    nodes.forEach((n, ni) => {
      const faultHit = archBroken && ni === 1;
      const fill = faultHit ? "#ffe4e6" : (n.fill || "#eef2ff");
      const stroke = faultHit ? "#e11d48" : (n.stroke || "#4f46e5");
      html += `<g class="arch-node ${ni === 0 ? "is-selected" : ""}" data-nid="${esc(n.id)}" tabindex="0" role="button" aria-label="${esc(n.title)}">
        <rect x="${n.x + 5}" y="${n.y + 7}" width="${n.w}" height="${n.h}" rx="14" fill="rgba(15,23,42,0.08)"/>
        <rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="14" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
        <text x="${n.x + 14}" y="${n.y + 30}" font-size="15" font-weight="800" fill="#0f172a">${esc((n.icon || "") + " " + n.title).slice(0, 26)}</text>
        <text x="${n.x + 14}" y="${n.y + 52}" font-size="12" font-weight="700" fill="${stroke}">${esc((n.tag || "").slice(0, 30))}</text>
        <text x="${n.x + 14}" y="${n.y + 76}" font-size="11.5" fill="#475569">${esc((n.ports || "").slice(0, 34))}</text>
        ${faultHit ? `<rect x="${n.x + 12}" y="${n.y + n.h - 30}" width="${n.w - 24}" height="22" rx="6" fill="#e11d48"/><text x="${n.x + n.w / 2}" y="${n.y + n.h - 15}" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">DROP +1,480 (UDP/40000)</text>` : ""}
      </g>`;
    });

    svg.innerHTML = html;
    $$(".arch-node", svg).forEach((g) => {
      const sel = () => {
        $$(".arch-node", svg).forEach((x) => x.classList.remove("is-selected"));
        g.classList.add("is-selected");
        showNodeInspector(nodeMap[g.dataset.nid]);
      };
      g.addEventListener("click", sel);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sel(); } });
    });
    if (nodes[0]) showNodeInspector(nodes[0]);
    applyArchTransform();
  }

  $("#btn-arch-mode").addEventListener("click", (e) => {
    arch3d = !arch3d;
    e.currentTarget.textContent = arch3d ? "🧊 3D Isometric: ON" : "📐 2D Flat: ON";
    e.currentTarget.setAttribute("aria-pressed", String(arch3d));
    applyArchTransform();
  });
  $("#btn-arch-fault").addEventListener("click", (e) => {
    archBroken = !archBroken;
    e.currentTarget.textContent = archBroken ? "✅ Fix Audio (Restore UDP/40000)" : "⚡ Break Audio (02:00 AZ)";
    e.currentTarget.setAttribute("aria-pressed", String(archBroken));
    const banner = $("#arch-status-banner");
    banner.className = "arch-status-banner " + (archBroken ? "is-broken" : "is-healthy");
    $("#arch-status-title").textContent = archBroken
      ? "FAULT ACTIVE · One-Way Audio: nft_ingress_drop +1,480 on UDP/40000"
      : "HEALTHY · Bidirectional SIP/TLS + SRTP/RTP Flowing";
    renderArch();
  });
  $("#btn-arch-reset").addEventListener("click", () => { archRx = 26; archRz = -12; archZoom = 100; arch3d = true; applyArchTransform(); });
  $("#btn-arch-fs").addEventListener("click", () => toggleFullscreen($("#arch-fs-wrap")));
  $("#arch-rx").addEventListener("input", (e) => { archRx = Number(e.target.value); arch3d = true; applyArchTransform(); });
  $("#arch-rz").addEventListener("input", (e) => { archRz = Number(e.target.value); arch3d = true; applyArchTransform(); });
  $("#arch-zoom").addEventListener("input", (e) => { archZoom = Number(e.target.value); applyArchTransform(); });

  // Drag-to-rotate on 3D viewport
  let dragging = false, startX = 0, startY = 0;
  const vp = $("#arch-viewport");
  vp.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".arch-node")) return;
    dragging = true; startX = e.clientX; startY = e.clientY;
  });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    arch3d = true;
    archRz = Math.max(-35, Math.min(35, archRz + (e.clientX - startX) * 0.18));
    archRx = Math.max(0, Math.min(58, archRx - (e.clientY - startY) * 0.18));
    startX = e.clientX; startY = e.clientY;
    applyArchTransform();
  });
  window.addEventListener("pointerup", () => { dragging = false; });

  /* ===================== 4. MOCK Q&A & STAR ===================== */
  const MOCKS = window.STUDIO_MOCKQA || [];
  const STARS = window.STUDIO_STAR || [];
  const STAR_F = window.STUDIO_STAR_FORMULA || [];
  let mockIdx = 0, starIdx = 0;

  $$("[data-mock-sub]").forEach((btn) => btn.addEventListener("click", () => {
    $$("[data-mock-sub]").forEach((b) => { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-selected", String(b === btn)); });
    $("#mock-sub-qa").hidden = btn.dataset.mockSub !== "qa";
    $("#mock-sub-star").hidden = btn.dataset.mockSub !== "star";
  }));

  function renderMockQA() {
    const list = $("#mock-list");
    list.innerHTML = MOCKS.map((m, i) => `
      <button class="mock-btn ${i === mockIdx ? "is-active" : ""}" data-midx="${i}" type="button">
        <strong>${esc(m.icon || "🎙️")} Clip ${m.num}: ${esc(m.title)}</strong>
      </button>`).join("");
    $$(".mock-btn", list).forEach((b) => b.addEventListener("click", () => { mockIdx = Number(b.dataset.midx); renderMockQA(); }));

    const m = MOCKS[mockIdx];
    if (!m) return;
    $("#mock-detail").innerHTML = `
      <span class="pill-badge">Two-Voice Mock Drill · Clip ${m.num}</span>
      <h2 style="margin:8px 0 10px">${esc(m.icon || "")} ${esc(m.title)}</h2>
      <audio controls preload="metadata" src="${esc(m.audio)}" style="width:100%"></audio>
      <div class="mock-turns">
        ${(m.turns || []).map(([role, text]) => `
          <div class="turn-bubble turn-${role === "I" ? "I" : "C"}">
            <span class="turn-role">${role === "I" ? "🎤 Interviewer" : "💡 Candidate"}</span>
            ${esc(text)}
          </div>`).join("")}
      </div>
      ${m.wins ? `<p style="margin-top:12px;font-size:13px"><strong>✅ Why This Wins:</strong> ${esc(Array.isArray(m.wins) ? m.wins.join(" · ") : m.wins)}</p>` : ""}
    `;
  }

  function renderSTAR() {
    $("#star-formula-bar").innerHTML = STAR_F.map((f) => `
      <div class="star-f-pill">
        <strong style="color:${esc(f.color || "#4f46e5")}">${esc(f.part)} · ${esc(f.name)} (${esc(f.pct)})</strong>
        <div style="font-size:12.5px;color:#475569;margin-top:3px">${esc(f.tip)}</div>
      </div>`).join("");

    const sel = $("#star-selector");
    sel.innerHTML = STARS.map((s, i) => `
      <button class="filter-pill ${i === starIdx ? "is-active" : ""}" data-sidx="${i}" type="button">${esc(s.icon || "⭐")} ${esc(s.lp)}</button>`
    ).join("");
    $$(".filter-pill", sel).forEach((b) => b.addEventListener("click", () => { starIdx = Number(b.dataset.sidx); renderSTAR(); }));

    const s = STARS[starIdx];
    if (!s) return;
    $("#star-card-view").innerHTML = `
      <span class="pill-badge">${esc(s.lp)} · ${esc(s.kind || "STAR Story")}</span>
      <h2 style="margin:8px 0 4px">${esc(s.icon || "")} ${esc(s.title)}</h2>
      <div class="star-grid">
        <div class="star-box"><h4 style="color:#0284c7">S · Situation (15%)</h4><div>${esc(s.S)}</div></div>
        <div class="star-box"><h4 style="color:#7c3aed">T · Task (15%)</h4><div>${esc(s.T)}</div></div>
        <div class="star-box"><h4 style="color:#db2777">A · Action (50%)</h4><div>${esc(s.A)}</div></div>
        <div class="star-box"><h4 style="color:#059669">R · Result (20%)</h4><div>${esc(s.R)}</div></div>
      </div>
      ${s.followups ? `<div class="insp-box" style="margin-top:12px"><strong>Bar-Raiser Follow-Ups:</strong> ${esc(Array.isArray(s.followups) ? s.followups.join(" · ") : s.followups)}</div>` : ""}
    `;
  }
  $("#btn-star-fs").addEventListener("click", () => toggleFullscreen($("#star-fs-wrap")));

  /* ===================== 5. CHEAT SHEETS & DOWNLOADS ===================== */
  const SHEETS = window.STUDIO_CHEATSHEETS || [];
  const SHEET_CATS = window.STUDIO_CHEATSHEET_CATEGORIES || ["All"];
  let sheetCat = "All";

  function renderSheets() {
    const fb = $("#sheet-filters");
    fb.innerHTML = SHEET_CATS.map((c) => `<button class="filter-pill ${c === sheetCat ? "is-active" : ""}" data-cat="${esc(c)}" type="button">${esc(c)}</button>`).join("");
    $$(".filter-pill", fb).forEach((b) => b.addEventListener("click", () => { sheetCat = b.dataset.cat; renderSheets(); }));

    const items = sheetCat === "All" ? SHEETS : SHEETS.filter((s) => s.cat === sheetCat);
    $("#sheets-grid").innerHTML = items.map((s) => `
      <article class="sheet-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <span class="pill-badge">${esc(s.icon || "📄")} ${esc(s.cat)}</span>
          <span style="font-size:12px;font-weight:700;color:#64748b">#${esc(s.id)}</span>
        </div>
        <h3>${esc(s.title)}</h3>
        <ul>${(s.points || []).map((pt) => `<li>${esc(pt)}</li>`).join("")}</ul>
        ${s.say ? `<div class="sheet-say">💬 Say it: “${esc(s.say)}”</div>` : ""}
      </article>`).join("");
  }

  function renderDownloads() {
    const files = [
      { icon: "🖨️", name: "18 Printable Cheat Sheets (PDF)", desc: "Letter-size pastel print deck", href: "docs/printable-cheat-sheets-18.pdf" },
      { icon: "📘", name: "8-Page Field Guide (PDF)", desc: "Complete telecom ops quick reference", href: "docs/telecom-ops-field-guide.pdf" },
      { icon: "📝", name: "Master Study Notes (Markdown)", desc: "Plain-text searchable notes", href: "docs/telecom-ops-master-notes.md" },
      { icon: "📊", name: "Flashcards & SIP Codes (CSV)", desc: "Import into Anki or spreadsheets", href: "docs/flashcards-and-codes.csv" },
      { icon: "🎧", name: "Cheat Sheet Audio Guide (MP3)", desc: "2:37 study & print walkthrough", href: "audio/cheat-sheet-prep-guide.mp3" },
      ...CLIPS.map((c) => ({ icon: "🎵", name: `Clip ${c.num} Audio: ${c.title}`, desc: `${c.duration} MP3`, href: c.audio })),
    ];
    $("#dl-grid").innerHTML = files.map((f) => `
      <a class="dl-card" href="${esc(f.href)}" download>
        <strong>${f.icon} ${esc(f.name)}</strong>
        <span style="font-size:12px;color:#64748b">${esc(f.desc)}</span>
      </a>`).join("");
  }
  $("#btn-print-sheets").addEventListener("click", () => window.print());
  $("#btn-toggle-dl").addEventListener("click", (e) => {
    const d = $("#downloads-drawer");
    d.hidden = !d.hidden;
    e.currentTarget.setAttribute("aria-expanded", String(!d.hidden));
  });

  /* ===================== 6. QUICK PRACTICE (5 LABS + 32 CARDS + CLI) ===================== */
  const LABS = window.STUDIO_LABS || {};
  const CARDS = window.STUDIO_CARDS || [];
  const RUNBOOKS = window.STUDIO_RUNBOOKS || [];
  const RB_CATS = window.STUDIO_RUNBOOK_CATEGORIES || [];
  let activeLab = "lab1";

  $$("[data-prac-sub]").forEach((btn) => btn.addEventListener("click", () => {
    $$("[data-prac-sub]").forEach((b) => { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-selected", String(b === btn)); });
    $("#prac-sub-labs").hidden = btn.dataset.pracSub !== "labs";
    $("#prac-sub-cards").hidden = btn.dataset.pracSub !== "cards";
    $("#prac-sub-cli").hidden = btn.dataset.pracSub !== "cli";
  }));

  function renderLab() {
    const keys = ["lab1", "lab2", "lab3", "lab4", "lab5"].filter((k) => LABS[k]);
    $("#lab-selector").innerHTML = keys.map((k, i) => `
      <button class="filter-pill ${k === activeLab ? "is-active" : ""}" data-lkey="${k}" type="button">${esc(LABS[k].icon || "🧪")} Lab ${i + 1}</button>`
    ).join("");
    $$("[data-lkey]").forEach((b) => b.addEventListener("click", () => { activeLab = b.dataset.lkey; renderLab(); }));

    const L = LABS[activeLab];
    const stage = $("#lab-stage");
    if (!L) return;

    if (activeLab === "lab1") {
      // FIXED TX/RX DATA BINDING: handles both txToCloud/rxFromCloud (A, D) and txToCarrier/rxFromCarrier (B, C)
      const rows = (L.observations || []).map((o) => {
        const tx = o.txToCloud ?? o.txToCarrier ?? "—";
        const rx = o.rxFromCloud ?? o.rxFromCarrier ?? "—";
        return `<tr><td><strong>${esc(o.point)}</strong></td><td>${esc(tx)}</td><td>${esc(rx)}</td></tr>`;
      }).join("");
      stage.innerHTML = `
        <h2>${esc(L.icon)} ${esc(L.title)}</h2>
        <p class="sub">${esc(L.goal)}</p>
        ${L.sdpBlock ? `<pre class="code-pre">${esc(L.sdpBlock)}</pre>` : ""}
        <table class="obs-table">
          <thead><tr><th>Observation Point</th><th>TX Counter</th><th>RX Counter</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        ${(L.questions || []).map((q, qi) => `
          <div class="q-block" data-qi="${qi}">
            <strong>${esc(q.prompt)}</strong>
            ${q.options.map((opt) => `<button class="q-opt" data-oid="${esc(opt.id)}" type="button">${esc(opt.id.toUpperCase())}. ${esc(opt.text)}</button>`).join("")}
            <div class="q-fb" hidden></div>
          </div>`).join("")}
      `;
      $$(".q-block", stage).forEach((blk) => {
        const q = L.questions[Number(blk.dataset.qi)];
        $$(".q-opt", blk).forEach((btn) => btn.addEventListener("click", () => {
          const ok = btn.dataset.oid === q.correct;
          $$(".q-opt", blk).forEach((x) => x.classList.remove("is-correct", "is-wrong"));
          btn.classList.add(ok ? "is-correct" : "is-wrong");
          const fb = $(".q-fb", blk);
          fb.hidden = false;
          fb.style.background = ok ? "#d1fae5" : "#ffe4e6";
          fb.style.color = ok ? "#065f46" : "#9f1239";
          fb.textContent = (q.feedback && q.feedback[btn.dataset.oid]) || (ok ? "Correct!" : "Try again.");
        }));
      });
    } else if (activeLab === "lab2") {
      const d = L.defaults || { localRx: 300, remoteTx: 300, multiplier: 3, bgpHold: 90, regionALoadPct: 60, regionBLoadPct: 45 };
      stage.innerHTML = `
        <h2>${esc(L.icon)} ${esc(L.title)}</h2>
        <p class="sub">${esc(L.goal)}</p>
        <div class="star-grid" style="margin-top:14px">
          <div class="star-box">
            <label><strong>BFD Interval (ms):</strong> <input id="l2-rx" type="number" value="${d.localRx}" min="50" max="1000" style="width:90px"/></label><br><br>
            <label><strong>BFD Multiplier:</strong> <input id="l2-mul" type="number" value="${d.multiplier}" min="2" max="10" style="width:90px"/></label><br><br>
            <label><strong>Region A Load (%):</strong> <input id="l2-a" type="number" value="${d.regionALoadPct}" min="0" max="100" style="width:90px"/></label><br><br>
            <label><strong>Region B Load (%):</strong> <input id="l2-b" type="number" value="${d.regionBLoadPct}" min="0" max="100" style="width:90px"/></label>
          </div>
          <div class="star-box" id="l2-out"></div>
        </div>
      `;
      const calc = () => {
        const bfdMs = Number($("#l2-rx").value) * Number($("#l2-mul").value);
        const tot = Number($("#l2-a").value) + Number($("#l2-b").value);
        const safe = tot <= 90;
        $("#l2-out").innerHTML = `
          <h4>Live Failover Result</h4>
          <p><strong>BFD Detection Time:</strong> ${bfdMs} ms (${(bfdMs / 1000).toFixed(2)}s vs ${d.bgpHold}s BGP hold)</p>
          <p><strong>Combined Load on Region B:</strong> ${tot}%</p>
          <div class="q-fb" style="background:${safe ? "#d1fae5" : "#ffe4e6"};color:${safe ? "#065f46" : "#9f1239"}">
            ${safe ? "✅ PASS: Sub-second failover with safe headroom on Region B." : "⚠️ OVERLOAD: Region B exceeds 90% capacity — shed non-priority load or add concurrency quota."}
          </div>`;
      };
      ["#l2-rx", "#l2-mul", "#l2-a", "#l2-b"].forEach((id) => $(id).addEventListener("input", calc));
      calc();
    } else if (activeLab === "lab3") {
      stage.innerHTML = `
        <h2>${esc(L.icon)} ${esc(L.title)}</h2>
        <p class="sub">${esc(L.goal)}</p>
        ${(L.steps || []).map((st, si) => `
          <div class="q-block" data-si="${si}">
            <strong>${esc(st.prompt)}</strong>
            ${st.options.map((o) => `<button class="q-opt" data-oid="${esc(o.id)}" type="button"><code>${esc(o.cmd)}</code></button>`).join("")}
            <pre class="code-pre q-fb" hidden></pre>
          </div>`).join("")}
      `;
      $$(".q-block", stage).forEach((blk) => {
        const st = L.steps[Number(blk.dataset.si)];
        $$(".q-opt", blk).forEach((btn) => btn.addEventListener("click", () => {
          const opt = st.options.find((o) => o.id === btn.dataset.oid);
          $$(".q-opt", blk).forEach((x) => x.classList.remove("is-correct", "is-wrong"));
          btn.classList.add(opt.safe ? "is-correct" : "is-wrong");
          const pre = $(".q-fb", blk);
          pre.hidden = false;
          pre.textContent = opt.output;
        }));
      });
    } else if (activeLab === "lab4") {
      stage.innerHTML = `
        <h2>${esc(L.icon)} ${esc(L.title)}</h2>
        <p class="sub">${esc(L.goal)}</p>
        <div class="code-pre">${(L.codeLines || []).map((cl) =>
          `<div style="padding:3px 6px;border-radius:6px;${cl.bug ? "background:rgba(225,29,72,0.25);cursor:pointer" : ""}" data-bug="${esc(cl.bug || "")}">${String(cl.num).padStart(2, " ")} | ${esc(cl.code)}</div>`
        ).join("")}</div>
        <div style="margin-top:14px">
          ${(L.hazards || []).map((h) => `<div class="q-block"><strong>⚠️ ${esc(h.label)}</strong><p style="margin:6px 0 0;font-size:13.5px">${esc(h.explanation)}</p></div>`).join("")}
        </div>
      `;
    } else if (activeLab === "lab5") {
      stage.innerHTML = `
        <h2>${esc(L.icon)} ${esc(L.title)}</h2>
        <p class="sub">${esc(L.goal)}</p>
        ${(L.traps || []).map((t) => `
          <div class="q-block">
            <strong>${esc(t.name)}</strong>
            <p style="margin:6px 0;color:#475569"><em>${esc(t.interviewer)}</em></p>
            <p style="margin:6px 0;color:#be123c"><strong>❌ Losing:</strong> ${esc(t.losingAnswer)}</p>
            <p style="margin:6px 0;color:#065f46"><strong>✅ Winning:</strong> ${esc(t.winningAnswer)}</p>
            <p style="margin:6px 0;color:#4338ca"><strong>🌉 Honest Bridge:</strong> ${esc(t.honestBridge)}</p>
          </div>`).join("")}
      `;
    }
  }

  // FLASHCARDS
  let cardDomain = "All", cardIdx = 0, quizMode = false;
  const mastered = new Set();

  function getFilteredCards() {
    const onlyUn = $("#chk-unmastered").checked;
    return CARDS.filter((c) => (cardDomain === "All" || c.domain === cardDomain) && (!onlyUn || !mastered.has(c.id)));
  }

  function renderCards() {
    const domains = ["All", ...Array.from(new Set(CARDS.map((c) => c.domain)))];
    const df = $("#card-domain-filters");
    df.innerHTML = domains.map((d) => `<button class="filter-pill ${d === cardDomain ? "is-active" : ""}" data-dom="${esc(d)}" type="button">${esc(d)}</button>`).join("");
    $$("[data-dom]", df).forEach((b) => b.addEventListener("click", () => { cardDomain = b.dataset.dom; cardIdx = 0; renderCards(); }));

    const list = getFilteredCards();
    if (!list.length) {
      $("#card-progress").textContent = `All cards mastered! (${mastered.size}/${CARDS.length})`;
      $("#flashcard-front").innerHTML = "<strong>🎉 Every card in this filter is mastered!</strong>";
      $("#flashcard-back").innerHTML = "<strong>Click Reset or uncheck Unmastered Only to review again.</strong>";
      return;
    }
    cardIdx = (cardIdx + list.length) % list.length;
    const c = list[cardIdx];
    $("#flashcard-inner").classList.remove("is-flipped");
    $("#card-progress").textContent = `Card ${cardIdx + 1} of ${list.length} · Mastered: ${mastered.size}/${CARDS.length}`;
    $("#flashcard-front").innerHTML = `
      <span class="pill-badge">${esc(c.icon || "🃏")} ${esc(c.domain)} · ${esc(c.difficulty || "Core")}</span>
      <h3 style="margin:6px 0;font-size:20px">${esc(c.front)}</h3>
      <span style="font-size:12px;color:#64748b">Click card or press Flip to reveal answer</span>`;
    $("#flashcard-back").innerHTML = `
      <span class="pill-badge">Answer</span>
      <p style="margin:6px 0;font-size:15.5px;font-weight:600;color:#1e1b4b">${esc(c.back)}</p>`;
    $("#btn-card-master").textContent = mastered.has(c.id) ? "✓ Mastered (Undo)" : "✓ Mark Mastered";

    const qc = $("#quiz-choices");
    qc.hidden = !quizMode;
    if (quizMode) {
      const others = CARDS.filter((x) => x.id !== c.id).sort(() => 0.5 - Math.random()).slice(0, 3);
      const opts = [c, ...others].sort(() => 0.5 - Math.random());
      qc.innerHTML = opts.map((o) => `<button class="q-opt" data-cid="${esc(o.id)}" type="button">${esc(o.back.slice(0, 120))}</button>`).join("");
      $$(".q-opt", qc).forEach((b) => b.addEventListener("click", () => {
        b.classList.add(b.dataset.cid === c.id ? "is-correct" : "is-wrong");
      }));
    }
  }

  $("#flashcard-scene").addEventListener("click", () => $("#flashcard-inner").classList.toggle("is-flipped"));
  $("#btn-card-flip").addEventListener("click", () => $("#flashcard-inner").classList.toggle("is-flipped"));
  $("#btn-card-prev").addEventListener("click", () => { cardIdx--; renderCards(); });
  $("#btn-card-next").addEventListener("click", () => { cardIdx++; renderCards(); });
  $("#btn-card-master").addEventListener("click", () => {
    const list = getFilteredCards();
    const c = list[cardIdx];
    if (!c) return;
    if (mastered.has(c.id)) mastered.delete(c.id); else mastered.add(c.id);
    renderCards();
  });
  $("#chk-unmastered").addEventListener("change", () => { cardIdx = 0; renderCards(); });
  $("#btn-quiz-mode").addEventListener("click", (e) => {
    quizMode = !quizMode;
    e.currentTarget.textContent = quizMode ? "⚡ Quiz Mode: ON" : "⚡ Quiz Mode: OFF";
    renderCards();
  });
  $("#btn-cards-reset").addEventListener("click", () => { mastered.clear(); cardDomain = "All"; cardIdx = 0; $("#chk-unmastered").checked = false; renderCards(); });

  // CLI & WIRESHARK RUNBOOKS
  let cliCat = "all";
  function renderCLI() {
    const cats = [{ id: "all", label: "All Commands" }, ...RB_CATS];
    const cf = $("#cli-filters");
    cf.innerHTML = cats.map((c) => `<button class="filter-pill ${c.id === cliCat ? "is-active" : ""}" data-cc="${esc(c.id)}" type="button">${esc(c.label)}</button>`).join("");
    $$("[data-cc]", cf).forEach((b) => b.addEventListener("click", () => { cliCat = b.dataset.cc; renderCLI(); }));

    const list = cliCat === "all" ? RUNBOOKS : RUNBOOKS.filter((r) => r.category === cliCat || r.group === cliCat);
    $("#cli-grid").innerHTML = list.map((r) => `
      <article class="cli-card">
        <div class="cli-cmd-row">
          <span class="pill-badge">${esc(r.badge || r.category)}</span>
          <button class="btn btn-soft btn-sm copy-cmd" data-cmd="${esc(r.command)}" type="button">📋 Copy</button>
        </div>
        <h3 style="margin:6px 0 4px;font-size:15.5px">${esc(r.title)}</h3>
        <p style="margin:0 0 8px;font-size:13px;color:#475569">${esc(r.why)}</p>
        <pre class="code-pre" style="margin:0 0 8px">${esc(r.command)}</pre>
        ${r.healthy ? `<div style="font-size:12px;color:#065f46;margin-bottom:4px"><strong>✅ Healthy:</strong> ${esc(r.healthy)}</div>` : ""}
        ${r.fault ? `<div style="font-size:12px;color:#be123c"><strong>⚠️ Fault:</strong> ${esc(r.fault)}</div>` : ""}
      </article>`).join("");
    $$(".copy-cmd").forEach((b) => b.addEventListener("click", () => {
      navigator.clipboard?.writeText(b.dataset.cmd).catch(() => {});
      b.textContent = "✓ Copied";
      setTimeout(() => { b.textContent = "📋 Copy"; }, 1200);
    }));
  }

  /* ===================== INIT ===================== */
  loadClip(0, false);
  renderArch();
  renderMockQA();
  renderSTAR();
  renderSheets();
  renderDownloads();
  renderLab();
  renderCards();
  renderCLI();
})();
