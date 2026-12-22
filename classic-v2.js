/* v2.0 — Cheat Sheets, Mock Q&A, STAR Playbook, Fullscreen everywhere, media Loading/Error/Retry, a11y. Offline file:// safe. */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  var CHEATS = window.STUDIO_CHEATSHEETS || [];
  var CATS = window.STUDIO_CHEATSHEET_CATEGORIES || ["All"];
  var MOCKS = window.STUDIO_MOCKQA || [];
  var STARS = window.STUDIO_STAR || [];
  var FORMULA = window.STUDIO_STAR_FORMULA || [];
  var GUIDE_TEXT = "Welcome to your cheat sheet audio prep guide. Step one: print — use “Print All 18 Cheat Sheets” (letter, portrait, background graphics on) or download the PDF; each sheet starts on its own page. Step two: organize with color tabs — Lavender = signaling & operations, Rose = media / one-way audio / SBC / recording, Sky = cloud (Amazon Connect, Voice Connector, CloudWatch), Mint = networking & interview skills, Butter = security & carrier compliance, Peach = Linux tools & Wireshark. Stack sheets 1–18 in order with sticky tabs per category. Step three: drill right after the videos — read the title, cover the points, say the ideas aloud, uncover and check; memorize the “say-it” line on each card. Step four: brain map — put sheet 3 (one-way audio triage) in the center and arrange signaling/SDP, SBC/gateways, cloud/network, security/compliance, Linux tools, and ops/STAR around it. Step five: play the six mock Q&A clips, pause after each interviewer question, answer aloud, then compare. Rhythm: ~40 min cheat sheets, break, ~40 min mocks + STAR, break, ~20 min checklist + flashcards. Finish with sheet 18, the 60-second checklist.";

  /* ---------- Fullscreen helper (native + .is-fullscreen fallback + Esc) ---------- */
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function isFs(el) { return !!el && (fsEl() === el || el.classList.contains("is-fullscreen")); }
  function syncFsButtons() {
    document.querySelectorAll("[data-fs-target]").forEach(function (b) {
      var t = $(b.getAttribute("data-fs-target"));
      var on = isFs(t);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var st = $("star-study");
    if (st && !isFs(st) && st.getAttribute("data-open") === "1" && st.getAttribute("data-native") !== "pending") closeStarStudy(true);
  }
  function enterFs(el, after) {
    function fallback() { el.classList.add("is-fullscreen"); document.body.classList.add("fs-lock"); if (after) after(); }
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) { fallback(); return; }
    try {
      var p = req.call(el);
      if (p && p.then) p.then(function () { el.classList.add("is-fullscreen"); if (after) after(); }).catch(fallback);
      else setTimeout(function () { if (fsEl() !== el) fallback(); else { el.classList.add("is-fullscreen"); if (after) after(); } }, 250);
    } catch (e) { fallback(); }
  }
  function leaveFs(el) {
    if (!el) return;
    el.classList.remove("is-fullscreen");
    if (!document.querySelector(".is-fullscreen")) document.body.classList.remove("fs-lock");
    if (fsEl() === el) { var ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) { try { var p = ex.call(document); if (p && p.catch) p.catch(function () {}); } catch (e) {} } }
  }
  document.addEventListener("fullscreenchange", function () {
    document.querySelectorAll(".is-fullscreen").forEach(function (el) { if (fsEl() !== el && el.getAttribute("data-native") !== "fallback") el.classList.remove("is-fullscreen"); });
    syncFsButtons();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var fe = fsEl();
    if (fe && (fe.id === "cheat-stage" || fe.id === "mock-stage" || fe.id === "star-study")) leaveFs(fe);
    document.querySelectorAll(".is-fullscreen").forEach(function (el) { if (fsEl() !== el) leaveFs(el); });
    var st = $("star-study"); if (st && !st.hidden) closeStarStudy();
  });

  /* ---------- Flow / incident fullscreen button (architecture stage hosts live flows) ---------- */
  (function addFlowFs() {
    var tb = document.querySelector("#sec-arch .toolbar-group");
    if (!tb || $("btn-flow-fullscreen")) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "btn btn-3d"; b.id = "btn-flow-fullscreen";
    b.setAttribute("data-fs-target", "arch-stage-wrapper"); b.setAttribute("aria-pressed", "false");
    b.textContent = "⛶ Fullscreen Live Flows";
    b.title = "Opens the architecture stage (including the Layer D break/fix incident animator) in fullscreen";
    b.addEventListener("click", function () {
      var stage = $("arch-stage-wrapper");
      if (isFs(stage)) { leaveFs(stage); var ab = $("btn-arch-exit-fs"); if (ab && $("arch-stage-wrapper").classList.contains("is-fullscreen") === false) {} }
      else { var main = $("btn-arch-fullscreen"); if (main) main.click(); else enterFs(stage); }
    });
    tb.appendChild(b);
  })();

  /* ---------- Printable Cheat Sheets ---------- */
  var cheatCat = "All", cheatFsIdx = 0;
  function tabClass(t) { return "tab-" + String(t || "").toLowerCase(); }
  function cheatCardHtml(c) {
    var h = '<article class="cheat-card ' + tabClass(c.tab) + '" id="cheat-' + c.id + '" aria-labelledby="cheat-title-' + c.id + '">';
    h += '<div class="cheat-top"><span class="cheat-num" aria-hidden="true">' + (c.id < 10 ? "0" : "") + c.id + '</span><span class="cheat-cat">' + esc(c.icon) + ' ' + esc(c.cat) + '</span><span class="cheat-tabname" title="Suggested color tab">🏷️ ' + esc(c.tab) + ' tab</span></div>';
    h += '<h3 id="cheat-title-' + c.id + '">' + esc(c.title) + '</h3><ul class="cheat-points">';
    c.points.forEach(function (p) { h += '<li>' + esc(p) + '</li>'; });
    h += '</ul>';
    if (c.table) {
      h += '<table class="cheat-table"><thead><tr><th scope="col">Code</th><th scope="col">Meaning</th><th class="sep" aria-hidden="true"></th><th scope="col">Code</th><th scope="col">Meaning</th></tr></thead><tbody>';
      var half = Math.ceil(c.table.length / 2);
      for (var ti = 0; ti < half; ti++) {
        var r1 = c.table[ti], r2 = c.table[ti + half];
        h += '<tr><td><code>' + esc(r1[0]) + '</code></td><td>' + esc(r1[1]) + '</td><td class="sep"></td>' + (r2 ? '<td><code>' + esc(r2[0]) + '</code></td><td>' + esc(r2[1]) + '</td>' : '<td></td><td></td>') + '</tr>';
      }
      h += '</tbody></table>';
    }
    h += '<div class="cheat-say"><strong>💬 Say it:</strong> ' + esc(c.say) + '</div>';
    h += '<div class="cheat-actions"><button type="button" class="btn" data-cheat-fs="' + c.id + '">⛶ Fullscreen</button><button type="button" class="btn" data-cheat-print="' + c.id + '">🖨️ Print This</button></div>';
    h += '<div class="cheat-foot">Illustrative Lab · Telecom Ops Prep · Sheet ' + c.id + ' of 18</div></article>';
    return h;
  }
  function visibleCheats() { return CHEATS.filter(function (c) { return cheatCat === "All" || c.cat === cheatCat; }); }
  function renderCheats() {
    var f = $("cheat-filters");
    if (f) {
      f.innerHTML = CATS.map(function (cat) {
        var n = cat === "All" ? CHEATS.length : CHEATS.filter(function (c) { return c.cat === cat; }).length;
        return '<button type="button" class="cheat-filter' + (cat === cheatCat ? " active" : "") + '" data-cat="' + esc(cat) + '" aria-pressed="' + (cat === cheatCat) + '">' + (cat === cheatCat ? "✓ " : "") + esc(cat) + ' (' + n + ')</button>';
      }).join("");
      f.querySelectorAll("button").forEach(function (b) { b.addEventListener("click", function () { cheatCat = b.getAttribute("data-cat"); cheatFsIdx = 0; renderCheats(); }); });
    }
    var g = $("cheat-grid"); if (!g) return;
    var stage = $("cheat-stage");
    var fs = isFs(stage);
    var list = visibleCheats();
    if (fs) {
      if (cheatFsIdx >= list.length) cheatFsIdx = 0;
      g.innerHTML = list.length ? cheatCardHtml(list[cheatFsIdx]) : '<p>No sheets in this category.</p>';
      var pos = $("cheat-fs-pos"); if (pos) pos.textContent = (list.length ? cheatFsIdx + 1 : 0) + " / " + list.length;
    } else {
      g.innerHTML = list.map(cheatCardHtml).join("");
    }
    g.querySelectorAll("[data-cheat-fs]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = parseInt(b.getAttribute("data-cheat-fs"), 10);
        var l = visibleCheats(); for (var i = 0; i < l.length; i++) if (l[i].id === id) cheatFsIdx = i;
        openCheatFs();
      });
    });
    g.querySelectorAll("[data-cheat-print]").forEach(function (b) {
      b.addEventListener("click", function () { printCheats(parseInt(b.getAttribute("data-cheat-print"), 10)); });
    });
  }
  function openCheatFs() { var s = $("cheat-stage"); enterFs(s, renderCheats); renderCheats(); }
  function closeCheatFs() { leaveFs($("cheat-stage")); setTimeout(renderCheats, 50); }
  function stepCheat(d) { var l = visibleCheats(); if (!l.length) return; cheatFsIdx = (cheatFsIdx + d + l.length) % l.length; renderCheats(); }
  function printCheats(onlyId) {
    var prev = cheatCat; cheatCat = "All"; var wasFs = isFs($("cheat-stage")); if (wasFs) leaveFs($("cheat-stage"));
    renderCheats();
    if (onlyId) {
      document.body.classList.add("print-one");
      document.querySelectorAll(".cheat-card").forEach(function (c) { c.classList.toggle("print-skip", c.id !== "cheat-" + onlyId); });
    }
    var cleanup = function () { document.body.classList.remove("print-one"); document.querySelectorAll(".print-skip").forEach(function (c) { c.classList.remove("print-skip"); }); cheatCat = prev; renderCheats(); window.removeEventListener("afterprint", cleanup); };
    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  }
  if ($("btn-print-cheats")) $("btn-print-cheats").addEventListener("click", function () { printCheats(null); });
  if ($("btn-cheats-fullscreen")) { $("btn-cheats-fullscreen").setAttribute("data-fs-target", "cheat-stage"); $("btn-cheats-fullscreen").addEventListener("click", function () { if (isFs($("cheat-stage"))) closeCheatFs(); else openCheatFs(); }); }
  if ($("btn-cheats-exit-fs")) $("btn-cheats-exit-fs").addEventListener("click", closeCheatFs);
  if ($("btn-cheat-prev")) $("btn-cheat-prev").addEventListener("click", function () { stepCheat(-1); });
  if ($("btn-cheat-next")) $("btn-cheat-next").addEventListener("click", function () { stepCheat(1); });
  if ($("guide-transcript-text")) $("guide-transcript-text").textContent = GUIDE_TEXT;
  document.addEventListener("fullscreenchange", function () { if ($("cheat-stage")) renderCheats(); });

  /* ---------- Mock Q&A ---------- */
  var mockIdx = 0, mockAuto = true;
  var mockAudio = $("mock-audio");
  function fmt(t) { if (!isFinite(t)) return ""; t = Math.floor(t); return Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2); }
  function renderMockList() {
    var l = $("mock-list"); if (!l) return;
    l.innerHTML = MOCKS.map(function (m, i) {
      return '<button type="button" role="option" aria-selected="' + (i === mockIdx) + '" class="mock-item' + (i === mockIdx ? " active" : "") + '" data-mock="' + i + '"><span class="mock-ico" aria-hidden="true">' + m.icon + '</span><span><strong>Clip ' + m.num + '</strong><small>' + esc(m.title) + '</small></span></button>';
    }).join("");
    l.querySelectorAll("[data-mock]").forEach(function (b) { b.addEventListener("click", function () { loadMock(parseInt(b.getAttribute("data-mock"), 10), false); }); });
  }
  function loadMock(i, play) {
    if (i < 0) i = MOCKS.length - 1; if (i >= MOCKS.length) i = 0;
    mockIdx = i; var m = MOCKS[i];
    if (!m) return;
    mockAudio.src = m.audio;
    mockAudio.playbackRate = parseFloat($("mock-speed").value || "1");
    $("mock-title").textContent = m.icon + " Clip " + m.num + " — " + m.title;
    $("mock-fs-title").textContent = "🎙️ Clip " + m.num + " — " + m.title;
    $("mock-download").setAttribute("href", m.audio);
    $("mock-download").textContent = "⬇ " + m.id + ".mp3";
    var t = "";
    m.turns.forEach(function (tn, k) {
      var who = tn[0] === "I" ? "interviewer" : "candidate";
      t += '<div class="turn ' + who + '" data-turn="' + k + '"><div class="turn-role">' + (who === "interviewer" ? "🎩 Interviewer" : "🧑‍💻 Candidate") + '</div><div class="turn-text">' + esc(tn[1]) + '</div></div>';
    });
    $("mock-transcript").innerHTML = t;
    $("mock-notes").innerHTML = '<div class="note-win"><h4>✅ Key phrases that win the round</h4><ul>' + m.wins.map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + '</ul></div>' +
      '<div class="note-flag"><h4>🚩 Red flags to avoid</h4><ul>' + m.flags.map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + '</ul></div>';
    renderMockList();
    if (play) { var p = mockAudio.play(); if (p && p.catch) p.catch(function () {}); }
  }
  if (mockAudio) {
    mockAudio.addEventListener("ended", function () { if (mockAuto && mockIdx < MOCKS.length - 1) loadMock(mockIdx + 1, true); });
    $("mock-speed").addEventListener("change", function () { mockAudio.playbackRate = parseFloat(this.value); });
    $("btn-mock-prev").addEventListener("click", function () { loadMock(mockIdx - 1, false); });
    $("btn-mock-next").addEventListener("click", function () { loadMock(mockIdx + 1, false); });
    $("btn-mock-autonext").addEventListener("click", function () { mockAuto = !mockAuto; this.textContent = "Autoplay Next: " + (mockAuto ? "ON" : "OFF"); this.setAttribute("aria-pressed", mockAuto); });
    $("btn-mock-fullscreen").setAttribute("data-fs-target", "mock-stage");
    $("btn-mock-fullscreen").addEventListener("click", function () { var s = $("mock-stage"); if (isFs(s)) leaveFs(s); else enterFs(s); });
    $("btn-mock-exit-fs").addEventListener("click", function () { leaveFs($("mock-stage")); });
    loadMock(0, false);
  }

  /* ---------- STAR ---------- */
  function starCardHtml(s, study) {
    var h = '<article class="star-card" data-star="' + s.id + '">';
    h += '<div class="star-head"><span class="lp-badge">' + s.icon + ' ' + esc(s.lp) + '</span><span class="kind-badge">' + esc(s.kind) + '</span></div>';
    h += '<h3>' + esc(s.title) + '</h3>';
    h += '<div class="star-s"><span class="sp sp-s">S · Situation</span><p>' + esc(s.S) + '</p></div>';
    h += '<div class="star-s"><span class="sp sp-t">T · Task</span><p>' + esc(s.T) + '</p></div>';
    h += '<div class="star-s"><span class="sp sp-a">A · Action (I…)</span><ol>' + s.A.map(function (a) { return "<li>" + esc(a) + "</li>"; }).join("") + '</ol></div>';
    h += '<div class="star-s"><span class="sp sp-r">R · Result + Prevention</span><p>' + esc(s.R) + '</p></div>';
    h += '<div class="star-follow"><strong>🔁 Likely follow-ups:</strong> ' + s.followups.map(esc).join(" · ") + '</div>';
    h += '<div class="star-win"><strong>🏆 Why it wins:</strong> ' + esc(s.win) + '</div>';
    if (!study) h += '<div class="cheat-actions"><button type="button" class="btn btn-3d" data-star-study="' + s.id + '">⛶ Fullscreen Study Mode</button><button type="button" class="btn" data-star-copy="' + s.id + '">📋 Copy Talking Points</button><span class="copy-msg" id="star-copy-msg-' + s.id + '" aria-live="polite"></span></div>';
    else h += '<div class="cheat-actions"><button type="button" class="btn" data-star-copy="' + s.id + '">📋 Copy Talking Points</button><span class="copy-msg" id="star-copy-msg2-' + s.id + '" aria-live="polite"></span></div>';
    return h + '</article>';
  }
  function talkingPoints(s) {
    return s.lp + " — " + s.title + "\nS: " + s.S + "\nT: " + s.T + "\nA:\n- " + s.A.join("\n- ") + "\nR: " + s.R;
  }
  function copyText(txt, msg) {
    function done(ok) { if (msg) { msg.textContent = ok ? "✅ Copied" : "⚠️ Copy failed — select and copy manually"; setTimeout(function () { msg.textContent = ""; }, 2500); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { fallback(); });
    else fallback();
    function fallback() { try { var ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select(); var ok = document.execCommand("copy"); document.body.removeChild(ta); done(ok); } catch (e) { done(false); } }
  }
  var starStudyIdx = 0;
  function bindStarButtons(root) {
    root.querySelectorAll("[data-star-study]").forEach(function (b) { b.addEventListener("click", function () { openStarStudy(b.getAttribute("data-star-study")); }); });
    root.querySelectorAll("[data-star-copy]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-star-copy"); var s = STARS.filter(function (x) { return x.id === id; })[0];
        var msg = b.parentNode.querySelector(".copy-msg"); copyText(talkingPoints(s), msg);
      });
    });
  }
  function renderStar() {
    var f = $("star-formula");
    if (f) f.innerHTML = FORMULA.map(function (x) { return '<div class="formula-card fc-' + x.color + '"><div class="fc-letter">' + x.part + '</div><div><strong>' + esc(x.name) + ' · ' + x.pct + '%</strong><p>' + esc(x.tip) + '</p></div></div>'; }).join("");
    var g = $("star-grid"); if (g) { g.innerHTML = STARS.map(function (s) { return starCardHtml(s, false); }).join(""); bindStarButtons(g); }
  }
  function renderStarStudy() {
    var s = STARS[starStudyIdx]; if (!s) return;
    $("star-study-title").textContent = "⭐ " + s.icon + " " + s.lp + " · Story " + (starStudyIdx + 1) + " of " + STARS.length;
    $("star-study-body").innerHTML = starCardHtml(s, true);
    bindStarButtons($("star-study-body"));
  }
  function openStarStudy(id) {
    for (var i = 0; i < STARS.length; i++) if (STARS[i].id === id) starStudyIdx = i;
    var st = $("star-study"); st.hidden = false; st.setAttribute("data-open", "1");
    renderStarStudy();
    enterFs(st, function () { var c = $("btn-star-exit-fs"); if (c) c.focus(); });
  }
  function closeStarStudy(skipLeave) {
    var st = $("star-study"); if (!st) return;
    st.hidden = true; st.removeAttribute("data-open");
    if (!skipLeave) leaveFs(st);
    st.classList.remove("is-fullscreen");
  }
  if ($("btn-star-exit-fs")) $("btn-star-exit-fs").addEventListener("click", function () { closeStarStudy(); });
  if ($("btn-star-prev")) $("btn-star-prev").addEventListener("click", function () { starStudyIdx = (starStudyIdx + STARS.length - 1) % STARS.length; renderStarStudy(); });
  if ($("btn-star-next")) $("btn-star-next").addEventListener("click", function () { starStudyIdx = (starStudyIdx + 1) % STARS.length; renderStarStudy(); });

  /* ---------- Media Loading / Error / Retry states (video + all audio) ---------- */
  function mediaErrText(m) {
    var e = m.error; if (!e) return "Unknown media error";
    var map = { 1: "Loading aborted", 2: "Network error while loading", 3: "Decode error (file damaged or unsupported codec)", 4: "File not found or format not supported" };
    return (map[e.code] || "Media error") + (e.message ? " — " + e.message : "") + " (code " + e.code + ")";
  }
  function attachMediaState(m) {
    if (!m || m.getAttribute("data-state-ui")) return;
    m.setAttribute("data-state-ui", "1");
    var box = document.createElement("div");
    box.className = "media-state"; box.setAttribute("role", "status"); box.setAttribute("aria-live", "polite"); box.hidden = true;
    var host = m.parentNode;
    if (m.tagName === "VIDEO" && m.parentNode.classList.contains("video-wrap")) host = m.parentNode;
    host.insertBefore(box, m.nextSibling);
    var stallTimer = null;
    function show(kind, text, retry) {
      box.hidden = false; box.className = "media-state ms-" + kind;
      box.innerHTML = (kind === "loading" ? '<span class="spinner" aria-hidden="true"></span>' : (kind === "error" ? '<span aria-hidden="true">⛔</span>' : '<span aria-hidden="true">✅</span>')) +
        ' <span class="ms-text">' + esc(text) + '</span>' + (retry ? ' <button type="button" class="btn btn-butter ms-retry">↻ Retry</button>' : "");
      var rb = box.querySelector(".ms-retry");
      if (rb) rb.addEventListener("click", function () {
        var src = m.currentSrc || m.getAttribute("src") || (m.querySelector("source") || {}).src;
        var t = m.currentTime || 0; var wasPlaying = !m.paused;
        show("loading", "Retrying…", false);
        m.removeAttribute("src"); m.load();
        if (src) m.src = src;
        m.load();
        m.addEventListener("loadedmetadata", function once() { m.removeEventListener("loadedmetadata", once); try { if (t && t < m.duration) m.currentTime = t; } catch (e) {} if (wasPlaying) { var p = m.play(); if (p && p.catch) p.catch(function () {}); } });
      });
    }
    function hideSoon() { clearTimeout(stallTimer); if (!box.classList.contains("ms-error")) box.hidden = true; }
    m.addEventListener("loadstart", function () { show("loading", "Loading media…", false); });
    m.addEventListener("waiting", function () { show("loading", "Buffering…", false); stallTimer = setTimeout(function () { if (m.readyState < 3 && !m.error) show("loading", "Still loading… if this takes too long, retry.", true); }, 8000); });
    m.addEventListener("stalled", function () { show("loading", "Loading stalled — you can retry.", true); });
    m.addEventListener("canplay", hideSoon);
    m.addEventListener("playing", hideSoon);
    m.addEventListener("loadeddata", hideSoon);
    m.addEventListener("error", function () { clearTimeout(stallTimer); show("error", "Could not load " + ((m.currentSrc || m.src || "").split("/").pop() || "media") + ": " + mediaErrText(m), true); });
    // <source> errors don't always bubble as media error before load; check networkState
    if (m.tagName === "VIDEO") {
      var so = m.querySelector("source");
      if (so) so.addEventListener("error", function () { show("error", "Could not load video source.", true); });
    }
  }
  function scanMedia() { document.querySelectorAll("video, audio").forEach(attachMediaState); }

  /* ---------- Download link status (HEAD not possible on file://; use fetch? avoid. Use XHR which works on some file://; fallback: mark on click) ---------- */
  function enhanceDownloads() {
    document.querySelectorAll('a[download], a[href$=".pdf"]').forEach(function (a) {
      if (a.getAttribute("data-dl")) return;
      a.setAttribute("data-dl", "1");
      var st = document.createElement("span"); st.className = "dl-status"; st.setAttribute("aria-live", "polite");
      a.parentNode.insertBefore(st, a.nextSibling);
      a.addEventListener("click", function () {
        var href = a.getAttribute("href");
        st.textContent = " ⏳ Checking…";
        var x = new XMLHttpRequest();
        try {
          x.open("GET", href, true); x.responseType = "blob";
          x.onload = function () {
            if ((x.status === 0 || (x.status >= 200 && x.status < 300)) && x.response && x.response.size > 0) { st.textContent = " ✅ Ready (" + Math.max(1, Math.round(x.response.size / 1024)) + " KB)"; }
            else fail();
          };
          x.onerror = fail; x.send();
        } catch (e) { fail(); }
        function fail() {
          st.innerHTML = ' ⛔ File missing or unreadable <button type="button" class="btn btn-butter dl-retry">↻ Retry</button>';
          var r = st.querySelector(".dl-retry"); if (r) r.addEventListener("click", function () { a.click(); });
        }
      });
    });
  }

  /* ---------- Nav active state + keyboard helpers ---------- */
  function navSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll(".nav-strip a"));
    var secs = links.map(function (a) { return document.querySelector(a.getAttribute("href")); });
    function upd() {
      var best = 0;
      secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < window.innerHeight * 0.35) best = i; });
      links.forEach(function (a, i) { a.classList.toggle("active", i === best); if (i === best) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    }
    window.addEventListener("scroll", upd, { passive: true }); upd();
  }

  /* Arrow-key navigation for architecture nodes */
  document.addEventListener("keydown", function (e) {
    var t = e.target;
    if (t && t.classList && t.classList.contains("arch-node") && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); t.dispatchEvent(new MouseEvent("click", { bubbles: true })); }
  });

  function setStickyVars() {
    var tb = document.querySelector(".topbar"), nv = document.querySelector(".nav-strip");
    if (tb) document.documentElement.style.setProperty("--topbar-h", Math.round(tb.getBoundingClientRect().height) + "px");
    if (nv) document.documentElement.style.setProperty("--nav-h", Math.round(nv.getBoundingClientRect().height) + "px");
  }
  setStickyVars(); window.addEventListener("resize", setStickyVars); window.addEventListener("load", setStickyVars);
  renderCheats();
  renderStar();
  scanMedia();
  enhanceDownloads();
  navSpy();
  window.StudioV2 = { isFs: isFs, enterFs: enterFs, leaveFs: leaveFs, scanMedia: scanMedia, printCheats: printCheats };
})();
