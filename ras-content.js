// Content page of one purchased RAS Mains package (ras-content.html?p=<package id>).
// Views (kept in the address after #): the home view with the banner and tiles, #tests with the list of tests,
// and #result/<test id> with the rank list. Only a logged-in student who owns the package gets any data;
// every file lives in the private storage folder "ras" and is opened through a short-lived link.
(function () {
  var Q = window.QE, T = Q.T, e = Q.esc, stu = Q.stu, sb = stu.sb;
  var $ = function (id) { return document.getElementById(id); };
  var pid = Number(new URLSearchParams(location.search).get("p")) || 0;
  var me = null, pack = null, tests = [], mats = [], busyId = null;
  var MAX_MB = 25;
  $("year").textContent = new Date().getFullYear();

  function fmtDate(d) {
    if (!d) return "";
    var x = new Date(String(d).length === 10 ? d + "T00:00:00" : d);
    return isNaN(x) ? "" : x.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }
  function marks(n) { n = Number(n); return n === Math.round(n) ? String(n) : n.toFixed(2).replace(/0$/, ""); }
  function show(html) { $("rc-load").hidden = true; $("rc-view").innerHTML = html; $("rc-view").hidden = false; window.scrollTo({ top: 0 }); }
  function note(text, ok) { var n = $("rc-note"); n.textContent = text || ""; n.className = "rc-note" + (ok ? " ok" : ""); n.hidden = !text; }
  function problem(text) {
    show('<div class="ras-closed"><h2>' + e(text) + '</h2><a class="btn" href="ras-mains#my">' + e(T("ras_my")) + "</a></div>");
  }
  var ICON = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-file"/></svg>';

  // ---------- views ----------
  // Tests come in two lists: the main tests and the mini tests. Both work the same way.
  function isMini(t) { return !!t && t.kind === "mini"; }
  function mainTests() { return tests.filter(function (t) { return !isMini(t); }); }
  function miniTests() { return tests.filter(isMini); }
  function backLink(t) { return '<a class="rc-back" href="#' + (isMini(t) ? "mini" : "tests") + '">&#8592; ' + e(T(isMini(t) ? "rc_mini" : "rc_tests")) + "</a>"; }
  // Preview (ras-content.html?p=<id>&view=1): anyone can see which tests a package has and when; everything else is locked.
  var preview = false, lockPop = null;
  var LOCK = '<svg class="rc-lock" viewBox="0 0 24 24" aria-label="Locked" role="img"><path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/></svg>';
  function buyLink() { return "ras-mains?buy=" + encodeURIComponent(pid); }
  function peekBar() {
    return preview ? '<div class="rc-peek"><span>' + LOCK + e(T("rc_peek_note")) + '</span><a class="btn sm" href="' + buyLink() + '">' + e(T("rc_lock_buy")) + "</a></div>" : "";
  }
  function showLock() {
    if (!lockPop) {
      lockPop = document.createElement("dialog");
      lockPop.className = "ras-pop"; lockPop.setAttribute("aria-labelledby", "rc-lock-title");
      lockPop.innerHTML = '<button type="button" class="x" aria-label="Close" data-lock-close>✕</button><div class="rc-lock-big">' + LOCK + '</div><h3 id="rc-lock-title">' + e(T("rc_lock_title")) + "</h3>"
        + '<p class="pk">' + e(pack.title) + "</p><p>" + e(T("rc_lock_text")) + '</p><div class="offer-btns"><a class="btn" href="' + buyLink() + '">' + e(T("rc_lock_buy")) + "</a>"
        + '<button type="button" class="btn line" data-lock-close>' + e(T("rc_lock_close")) + "</button></div>";
      document.body.appendChild(lockPop);
      lockPop.addEventListener("click", function (ev) { if (ev.target === lockPop || ev.target.closest("[data-lock-close]")) lockPop.close(); });
    }
    if (lockPop.showModal) lockPop.showModal(); else lockPop.setAttribute("open", "");
  }
  function homeView() {
    var img = Q.safeLink(pack.banner) || Q.safeLink(pack.image_url);
    show((img ? '<div class="rc-banner"><img src="' + e(img) + '" alt="' + e(pack.title) + '"></div>' : '<div class="rc-banner none"><span>' + e(pack.title) + "</span></div>")
      + '<h1 class="rc-title">' + e(pack.title) + "</h1>" + peekBar()
      + '<div class="rc-tiles">' + (dashOn ? '<a class="rc-tile dash" href="#dashboard">' + DASH_ICON + "<b>" + e(T("rc_dash")) + "</b></a>" : "")
      // Schedule comes before the tests. A single PDF opens straight from the tile; otherwise the tile opens the list.
      + schedTile()
      // A package that has study material but no test yet does not show an empty Tests tile.
      + (mainTests().length || !mats.length ? '<a class="rc-tile" href="#tests">' + ICON + "<b>" + e(T("rc_tests")) + "</b><small>" + mainTests().length + "</small></a>" : "")
      // Mini tests have their own tile, shown when the package has at least one.
      + (miniTests().length ? '<a class="rc-tile mini" href="#mini">' + ICON + "<b>" + e(T("rc_mini")) + "</b><small>" + miniTests().length + "</small></a>" : "")
      // Study material: one tile per box, shown only when the box has at least one item.
      + SECS.map(function (k) { var n = matsOf(k).length; return n ? '<a class="rc-tile mat ' + k + '" href="#' + k + '">' + SEC_ICON[k] + "<b>" + e(T("rc_" + k)) + "</b><small>" + n + "</small></a>" : ""; }).join("") + "</div>");
  }
  // ---------------- Study material: Notes PDF, Guidance Videos, Previous Year Papers, Other ----------------
  var SECS = ["notes", "videos", "pyq", "other"];
  var SEC_ICON = {
    notes: ICON,
    videos: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v12H4zM10 9.500v5l4.500-2.500z"/></svg>',
    pyq: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v18H7zM10 8h4M10 12h4M10 16h2"/></svg>',
    other: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h7l2 2h7v10H4z"/></svg>'
  };
  var CAL_ICON = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6h14v14H5zM5 10h14M9 3v5M15 3v5"/></svg>';
  function schedTile() {
    var list = matsOf("schedule");
    if (!list.length) return "";
    var inner = CAL_ICON + "<b>" + e(T("rc_schedule")) + "</b>";
    return list.length === 1 && list[0].kind === "pdf" && list[0].file
      ? '<button type="button" class="rc-tile mat schedule" data-mat="' + list[0].id + '">' + inner + "</button>"
      : '<a class="rc-tile mat schedule" href="#schedule">' + inner + "<small>" + list.length + "</small></a>";
  }
  function matsOf(k) { return mats.filter(function (m) { return m.section === k; }); }
  // The id of a YouTube video from any usual form of its link (watch, youtu.be, shorts, live, embed).
  function ytId(u) {
    var m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/.exec(String(u || ""));
    return m ? m[1] : "";
  }
  function matCard(m) {
    var btn = m.kind === "pdf" ? (m.file ? '<button type="button" class="rc-btn main" data-mat="' + m.id + '">' + e(T("rc_mat_pdf")) + "</button>" : "")
      : m.kind === "youtube" ? (ytId(m.url) ? '<button type="button" class="rc-btn main" data-mat="' + m.id + '">' + e(T("rc_mat_video")) + "</button>" : "")
      : (Q.safeLink(m.url) ? '<a class="rc-btn main" href="' + e(Q.safeLink(m.url)) + '" target="_blank" rel="noopener">' + e(T("rc_mat_link")) + "</a>" : "");
    return '<article class="rc-test rc-mat"><span class="rc-ico">' + (m.section === "schedule" && m.kind !== "youtube" ? CAL_ICON : SEC_ICON[m.kind === "youtube" ? "videos" : m.section] || ICON) + '</span><div class="rc-body"><h3>' + e(m.title) + "</h3>"
      + (m.note ? '<p class="rc-last">' + e(m.note) + "</p>" : "")
      + '<div class="rc-btns">' + (btn || '<span class="rc-soon">' + e(T("rc_soon")) + "</span>") + '</div><div class="rc-video" id="rc-video-' + m.id + '" hidden></div></div></article>';
  }
  function matsView(k) {
    var list = matsOf(k);
    show('<a class="rc-back" href="#">&#8592; ' + e(pack.title) + "</a><h1 class=\"rc-title\">" + e(T("rc_" + k)) + "</h1>"
      + '<p class="rc-note" id="rc-note" hidden></p>'
      + (list.length ? '<div class="rc-list">' + list.map(matCard).join("") + "</div>" : '<p class="load-note">' + e(T("rc_mat_none")) + "</p>"));
  }
  // A PDF opens in the viewer of the website; a video plays on the page, under its title.
  function matOpen(id, btn) {
    var m = mats.filter(function (x) { return String(x.id) === String(id); })[0];
    if (!m) return;
    if (m.kind === "pdf") return openFile(m.file, btn);
    var box = $("rc-video-" + m.id), v = ytId(m.url);
    if (!box || !v) return;
    if (!box.hidden) { box.hidden = true; box.innerHTML = ""; btn.textContent = T("rc_mat_video"); return; }
    // Only one video plays at a time.
    document.querySelectorAll(".rc-video").forEach(function (o) { if (o !== box && !o.hidden) { o.hidden = true; o.innerHTML = ""; } });
    document.querySelectorAll("[data-mat]").forEach(function (o) { var x = mats.filter(function (y) { return String(y.id) === o.dataset.mat; })[0]; if (x && x.kind === "youtube") o.textContent = T("rc_mat_video"); });
    box.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + v + '?autoplay=1&rel=0" title="' + e(m.title) + '" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
    box.hidden = false; btn.textContent = T("rc_mat_close");
  }
  // ---------------- Dashboard: My Performance, Improvement Plan, Score Trend ----------------
  var DASH_ICON = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>';
  var dash = null, dashTest = null;
  function num2(v) { return Math.round(Number(v) * 100) / 100; }
  function dashView() {
    show('<a class="rc-back" href="#">&#8592; ' + e(pack.title) + '</a><h1 class="rc-title">' + e(T("rc_dash_title")) + '</h1><p class="load-note">…</p>');
    sb.rpc("ras_dashboard", { p_package: pack.id }).then(function (r) {
      if (r.error || !r.data || !r.data.ok) {
        return show('<a class="rc-back" href="#">&#8592; ' + e(pack.title) + '</a><h1 class="rc-title">' + e(T("rc_dash_title")) + '</h1><p class="load-note">' + e(T("rc_dash_soon")) + "</p>");
      }
      dash = r.data;
      var list = dash.tests || [];
      // Start on the latest test that has a declared result for this student, else the latest test.
      var withMarks = list.filter(function (t) { return t.marks != null; });
      if (!list.some(function (t) { return t.id === dashTest; })) dashTest = (withMarks[withMarks.length - 1] || list[list.length - 1] || {}).id;
      drawDash();
    });
  }
  function drawDash() {
    ringNow = 0;
    var list = dash.tests || [];
    if (!list.length) return show('<a class="rc-back" href="#">&#8592; ' + e(pack.title) + '</a><h1 class="rc-title">' + e(T("rc_dash_title")) + '</h1><p class="load-note">' + e(T("rc_dash_none")) + "</p>");
    show('<a class="rc-back" href="#">&#8592; ' + e(pack.title) + "</a>"
      + '<div class="dh-head"><div class="dh-ht"><h1>' + e(T("rc_dash_title")) + "</h1><p>" + e(pack.title) + "</p></div>"
      + '<div class="dh-ring" id="dh-ring" role="img"><div class="dh-dial"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="tr" cx="50" cy="50" r="42"/>'
      + '<circle class="pr" id="dh-arc" cx="50" cy="50" r="42" transform="rotate(-90 50 50)"/></svg><b id="dh-pct">–</b></div><span class="dh-grade" id="dh-grade" hidden></span></div></div>'
      + (dash.student ? '<p class="dh-hello">' + e(T("rc_dash_hello")) + " <b>" + e(dash.student) + "</b></p>" : "")
      + '<div class="dh-pick"><span id="dh-lab">' + e(T("rc_dash_pick")) + "</span>"
      + '<button type="button" class="dh-sel" id="dh-btn" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="dh-lab dh-cur"><span id="dh-cur"></span><i class="dh-arrow" aria-hidden="true"></i></button>'
      + '<ul class="dh-menu" id="dh-menu" role="listbox" aria-labelledby="dh-lab" tabindex="-1" hidden>' + list.map(function (t, i) {
          return '<li role="option" id="dh-o' + t.id + '" data-dh="' + t.id + '"><span class="dh-nm">' + e(T("rc_dash_test")) + " " + (i + 1) + "</span>" + pickState(t) + "</li>";
        }).join("") + "</ul></div>"
      + '<div id="dh-one"></div>'
      + '<section class="dh-box"><h2>' + e(T("rc_dash_trend")) + "</h2>" + trendHtml(list) + "</section>");
    pickShow();
    drawOne();
    bindTrend();
  }
  // Short status shown at the right of each test in the test list.
  function pickState(t) {
    if (!t.attempted) return '<span class="dh-st none">' + e(T("rc_dash_not")) + "</span>";
    if (!t.result_on || t.marks == null) return '<span class="dh-st wait">' + e(T("rc_dash_s_wait")) + "</span>";
    return '<span class="dh-st done">' + e(num2(t.marks)) + (t.max_marks ? " / " + e(t.max_marks) : "") + "</span>";
  }
  // Own test list instead of the phone's system list, so it looks the same on every device.
  function pickShow() {
    var list = dash.tests || [], cur = $("dh-cur"), menu = $("dh-menu");
    if (!cur || !menu) return;
    list.forEach(function (t, i) { if (t.id === dashTest) cur.innerHTML = '<span class="dh-nm">' + e(T("rc_dash_test")) + " " + (i + 1) + "</span>"; });
    [].forEach.call(menu.children, function (li) { li.setAttribute("aria-selected", Number(li.dataset.dh) === dashTest ? "true" : "false"); li.classList.remove("on"); });
  }
  function pickOpen(open) {
    var btn = $("dh-btn"), menu = $("dh-menu");
    if (!btn || !menu) return;
    menu.hidden = !open; btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) { var sel = menu.querySelector('[aria-selected="true"]'); pickMark(sel || menu.firstElementChild); }
  }
  function pickMark(li) {
    var menu = $("dh-menu");
    if (!li || !menu) return;
    [].forEach.call(menu.children, function (x) { x.classList.toggle("on", x === li); });
    $("dh-btn").setAttribute("aria-activedescendant", li.id);
    if (li.offsetTop < menu.scrollTop) menu.scrollTop = li.offsetTop;
    else if (li.offsetTop + li.offsetHeight > menu.scrollTop + menu.clientHeight) menu.scrollTop = li.offsetTop + li.offsetHeight - menu.clientHeight;
  }
  function pickChoose(li) { dashTest = Number(li.dataset.dh); pickOpen(false); pickShow(); drawOne(); $("dh-btn").focus(); }
  document.addEventListener("click", function (ev) {
    var menu = $("dh-menu");
    if (!menu) return;
    var li = ev.target.closest && ev.target.closest("[data-dh]");
    if (li) return pickChoose(li);
    if (ev.target.closest && ev.target.closest("#dh-btn")) return pickOpen(menu.hidden);
    if (!menu.hidden) pickOpen(false);
  });
  document.addEventListener("keydown", function (ev) {
    var menu = $("dh-menu"), btn = $("dh-btn");
    if (!menu || document.activeElement !== btn) return;
    var k = ev.key, on = menu.querySelector(".on");
    if (menu.hidden) { if (k === "ArrowDown" || k === "ArrowUp") { ev.preventDefault(); pickOpen(true); } return; }
    if (k === "Escape" || k === "Tab") return pickOpen(false);
    if (k === "ArrowDown") { ev.preventDefault(); pickMark((on && on.nextElementSibling) || on || menu.firstElementChild); }
    else if (k === "ArrowUp") { ev.preventDefault(); pickMark((on && on.previousElementSibling) || on || menu.firstElementChild); }
    else if (k === "Home") { ev.preventDefault(); pickMark(menu.firstElementChild); }
    else if (k === "End") { ev.preventDefault(); pickMark(menu.lastElementChild); }
    else if ((k === "Enter" || k === " ") && on) { ev.preventDefault(); pickChoose(on); }
  });
  // Marks, rank and improvement points of the chosen test. The score graph below does not change with it.
  function drawOne() {
    var t = (dash.tests || []).filter(function (x) { return x.id === dashTest; })[0], box = $("dh-one");
    if (!t || !box) return;
    var card = function (cls, label, value, sub) { return '<div class="dh-card ' + cls + '"><span>' + e(label) + "</span><b>" + value + "</b>" + (sub ? "<small>" + e(sub) + "</small>" : "") + "</div>"; };
    var state = !t.attempted ? "none" : !t.result_on ? "wait" : t.marks == null ? "unchecked" : "done", cards, plan = "";
    if (state === "done") {
      cards = card("a", T("rc_dash_marks"), e(num2(t.marks)) + (t.max_marks ? "<i> / " + e(t.max_marks) + "</i>" : ""), t.max_marks ? Math.round(t.marks / t.max_marks * 100) + "%" : "")
        + card("b", T("rc_dash_rank"), e(t.rank) + "<i> / " + e(t.students) + "</i>", "")
        + (t.top5 != null ? card("c", T("rc_dash_top5"), e(num2(t.top5)) + (t.max_marks ? "<i> / " + e(t.max_marks) + "</i>" : ""), "") : "");
      var neg = t.negative || [], pos = t.positive || [];
      plan = '<section class="dh-box"><h2>' + e(T("rc_dash_plan")) + "</h2>"
        + (t.focus ? '<div class="dh-focus"><span>' + e(T("rc_dash_focus")) + "</span><p>" + e(t.focus) + "</p></div>" : "")
        + (neg.length ? '<h3 class="dh-sub">' + e(T("rc_dash_neg")) + '</h3><ul class="dh-list neg">' + neg.map(function (v) { return "<li>" + e(v) + "</li>"; }).join("") + "</ul>" : "")
        + (pos.length ? '<h3 class="dh-sub">' + e(T("rc_dash_pos")) + '</h3><ul class="dh-list pos">' + pos.map(function (v) { return "<li>" + e(v) + "</li>"; }).join("") + "</ul>" : "")
        + (!neg.length && !pos.length && !t.focus ? '<p class="load-note">' + e(T("rc_dash_noplan")) + "</p>" : "")
        + "</section>";
    } else {
      cards = '<div class="dh-card wide ' + state + '"><b>' + e(T(state === "none" ? "rc_dash_not" : state === "wait" ? "rc_dash_wait" : "rc_dash_unchecked")) + "</b>"
        + "<small>" + e(T(state === "none" ? (t.upload_on ? "rc_dash_not_open" : "rc_dash_not_closed") : "rc_dash_wait_sub")) + "</small></div>";
    }
    box.innerHTML = '<div class="dh-cards">' + cards + "</div>" + plan;
    ringSet(state === "done" && t.max_marks > 0 ? Math.max(0, Math.min(100, t.marks / t.max_marks * 100)) : null);
  }
  // Score ring in the heading: percentage of the selected test with a grade word.
  // Bands: below 35 Bad, 35 to below 46 Average, 46 to below 56 Good, 56 and above Excellent.
  var ringNow = 0, ringRun = 0;
  function ringGrade(p) {
    return p < 35 ? ["bad", "rc_dash_g_bad", "#F87171"] : p < 46 ? ["avg", "rc_dash_g_avg", "#FBBF24"] : p < 56 ? ["good", "rc_dash_g_good", "#38BDF8"] : ["exc", "rc_dash_g_exc", "#34D399"];
  }
  function ringSet(pct) {
    var arc = $("dh-arc"), num = $("dh-pct"), tag = $("dh-grade"), box = $("dh-ring");
    if (!arc || !num || !tag) return;
    var LEN = 2 * Math.PI * 42, run = ++ringRun;
    var paint = function (v) { arc.style.strokeDasharray = (LEN * v / 100).toFixed(2) + " " + LEN.toFixed(2); arc.style.opacity = v > 0.3 ? 1 : 0; };
    if (pct == null) {
      ringNow = 0; paint(0); num.textContent = "–"; tag.hidden = true; box.className = "dh-ring empty"; box.setAttribute("aria-label", T("rc_dash_title"));
      return;
    }
    var g = ringGrade(pct), from = ringNow, to = pct, shown = Math.round(pct);
    box.className = "dh-ring " + g[0]; arc.style.stroke = g[2];
    tag.textContent = T(g[1]); tag.hidden = false;
    box.setAttribute("aria-label", shown + "% · " + T(g[1]));
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !window.requestAnimationFrame) { ringNow = to; paint(to); num.textContent = shown + "%"; return; }
    tag.classList.remove("in"); void tag.offsetWidth; tag.classList.add("in");
    var t0 = null, dur = 700 + Math.min(700, Math.abs(to - from) * 9);
    var step = function (ts) {
      if (run !== ringRun) return;
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), ease = 1 - Math.pow(1 - k, 4), v = from + (to - from) * ease;
      ringNow = v; paint(v); num.textContent = Math.round(v) + "%";
      if (k < 1) requestAnimationFrame(step); else { ringNow = to; num.textContent = shown + "%"; }
    };
    requestAnimationFrame(step);
  }
  // Score graph of every declared test: this student's marks and the average of the top 5, both as a percentage
  // of the maximum marks so that 50-mark and 200-mark tests share one scale.
  function trendHtml(list) {
    var pts = list.map(function (t, i) { return { i: i, t: t, me: t.result_on && t.marks != null && t.max_marks ? t.marks / t.max_marks * 100 : null, top: t.result_on && t.top5 != null && t.max_marks ? t.top5 / t.max_marks * 100 : null }; })
      .filter(function (p) { return p.t.result_on && p.top != null; });
    if (!pts.length) return '<p class="load-note">' + e(T("rc_dash_notrend")) + "</p>";
    var W = 400, H = 250, L = 40, R = 12, TOP = 12, B = 30, pw = W - L - R, ph = H - TOP - B;
    var x = function (k) { return pts.length === 1 ? L + pw / 2 : L + pw * k / (pts.length - 1); }, y = function (v) { return TOP + ph * (1 - Math.max(0, Math.min(100, v)) / 100); };
    var grid = [0, 25, 50, 75, 100].map(function (g) { return '<line class="g" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g) + '" y2="' + y(g) + '"/><text class="ax" x="' + (L - 8) + '" y="' + (y(g) + 4) + '" text-anchor="end">' + g + "%</text>"; }).join("");
    var step = Math.ceil(pts.length / 10), labels = pts.map(function (p, k) { return k % step ? "" : '<text class="ax" x="' + x(k) + '" y="' + (H - 9) + '" text-anchor="middle">T' + (p.i + 1) + "</text>"; }).join("");
    // A line is broken where this student has no marks, so a missed test shows as a gap.
    var path = function (key) { var d = "", pen = false; pts.forEach(function (p, k) { if (p[key] == null) { pen = false; return; } d += (pen ? "L" : "M") + x(k).toFixed(1) + " " + y(p[key]).toFixed(1); pen = true; }); return d; };
    var dots = function (key, cls, sq) { return pts.map(function (p, k) { if (p[key] == null) return ""; return sq ? '<rect class="' + cls + '" x="' + (x(k) - 4) + '" y="' + (y(p[key]) - 4) + '" width="8" height="8" rx="1.5"/>' : '<circle class="' + cls + '" cx="' + x(k) + '" cy="' + y(p[key]) + '" r="4.5"/>'; }).join(""); };
    var hits = pts.map(function (p, k) { var w = pts.length === 1 ? pw : pw / (pts.length - 1); return '<rect class="hit" data-k="' + k + '" x="' + (x(k) - w / 2) + '" y="' + TOP + '" width="' + w + '" height="' + ph + '"/>'; }).join("");
    var rows = pts.map(function (p) { return "<tr><td>T" + (p.i + 1) + " · " + e(p.t.title) + "</td><td>" + (p.me == null ? e(T("rc_dash_not")) : e(num2(p.t.marks)) + " / " + e(p.t.max_marks)) + "</td><td>" + e(num2(p.t.top5)) + " / " + e(p.t.max_marks) + "</td></tr>"; }).join("");
    trendPts = pts.map(function (p, k) { return { x: x(k) / W * 100, title: "T" + (p.i + 1) + " · " + p.t.title, me: p.me == null ? T("rc_dash_not") : num2(p.t.marks) + " / " + p.t.max_marks + " (" + Math.round(p.me) + "%)", top: num2(p.t.top5) + " / " + p.t.max_marks + " (" + Math.round(p.top) + "%)" }; });
    return '<div class="dh-legend"><span><i class="me"></i>' + e(T("rc_dash_you")) + '</span><span><i class="top"></i>' + e(T("rc_dash_top5")) + "</span></div>"
      + '<div class="dh-chart" id="dh-chart"><svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + e(T("rc_dash_trend")) + '">' + grid + labels
      + '<path class="ln top" d="' + path("top") + '"/><path class="ln me" d="' + path("me") + '"/>' + dots("top", "pt top", true) + dots("me", "pt me")
      + '<line class="cross" id="dh-cross" y1="' + TOP + '" y2="' + (TOP + ph) + '" x1="0" x2="0" hidden/>' + hits + '</svg><div class="dh-tip" id="dh-tip" hidden></div></div>'
      + '<details class="dh-table"><summary>' + e(T("rc_dash_table")) + '</summary><div class="rc-scroll"><table><thead><tr><th>' + e(T("rc_tests")) + "</th><th>" + e(T("rc_dash_you")) + "</th><th>" + e(T("rc_dash_top5")) + "</th></tr></thead><tbody>" + rows + "</tbody></table></div></details>";
  }
  var trendPts = [];
  function bindTrend() {
    var box = $("dh-chart"), tip = $("dh-tip"), cross = $("dh-cross");
    if (!box) return;
    var showTip = function (k) {
      var p = trendPts[k]; if (!p) return;
      tip.innerHTML = "<b>" + e(p.title) + '</b><span><i class="me"></i>' + e(T("rc_dash_you")) + ": " + e(p.me) + '</span><span><i class="top"></i>' + e(T("rc_dash_top5")) + ": " + e(p.top) + "</span>";
      tip.hidden = false; tip.style.left = Math.max(22, Math.min(78, p.x)) + "%";
      cross.setAttribute("x1", p.x * 4); cross.setAttribute("x2", p.x * 4); cross.removeAttribute("hidden");
    }, hide = function () { tip.hidden = true; cross.setAttribute("hidden", ""); };
    box.addEventListener("pointermove", function (ev) { var h = ev.target.closest(".hit"); if (h) showTip(Number(h.dataset.k)); });
    box.addEventListener("pointerdown", function (ev) { var h = ev.target.closest(".hit"); if (h) showTip(Number(h.dataset.k)); });
    box.addEventListener("pointerleave", hide);
  }
  // Preview of a package that is not bought: every test is locked, except a free test (update50.sql), which a
  // logged-in student can attempt in full. "open" comes from the server together with the real data of that test.
  function locked(t) { return preview && !(t && t.open); }
  function testCard(t) {
    var up = t.copy_at ? '<p class="rc-done">✓ ' + e(T("rc_uploaded")) + " " + e(fmtDate(t.copy_at)) + "</p>" : "";
    // upload_state: "soon" (the test has not started), "open" or "closed". Older databases send only upload_on.
    var st = t.upload_state || (t.upload_on ? "open" : "closed");
    var line = st === "open"
      ? (t.upload_last ? '<p class="rc-last">' + e(T("rc_last")) + " <b>" + e(fmtDate(t.upload_last)) + "</b></p>" : "")
      : st === "soon"
        ? (t.paper_at ? '<p class="rc-last">' + e(T("rc_starts")) + " <b>" + e(whenText(t.paper_at)) + "</b></p>" : "")
        : '<p class="rc-last">' + e(T("rc_closed")) + "</p>";
    var btn = function (act, label, cls) { return '<button type="button" class="rc-btn' + (cls ? " " + cls : "") + '" data-act="' + act + '" data-id="' + t.id + '">' + e(label) + "</button>"; };
    var btns = (t.schedule ? btn("schedule", T("rc_schedule")) : "")
      + (t.q_text ? btn("qtext", T("rc_questions"), "main") : "")
      // A scheduled test paper or answer key keeps its button: before the time a click tells when it opens.
      + (t.paper || t.paper_at ? btn("paper", T("rc_paper")) : "")
      // One upload per test: after it, the student can only open the uploaded copy (an admin can remove it to allow a new upload).
      // Once the result is declared the uploaded-copy button goes away: the result page offers the checked copy.
      + (t.copy ? (t.result_on ? "" : btn("copy", T("rc_view_copy"), "main")) : st === "open" && !locked(t) ? btn("upload", T("rc_upload"), "main") : "")
      + (t.key_text || t.key_text_at ? btn("ktext", T("rc_key")) : t.key || t.key_en || t.key_at ? btn("key", T("rc_key")) : "")
      + (t.result_on ? btn("result", T("rc_result"), "main") : "");
    return '<article class="rc-test"><span class="rc-ico">' + ICON + '</span><div class="rc-body"><h3>' + e(t.title) + (preview ? (t.free ? '<span class="rc-free">' + e(T("rc_free_tag")) + "</span>" : LOCK) : "") + "</h3>" + line + up
      + '<div class="rc-btns">' + (btns || '<span class="rc-soon">' + e(T("rc_soon")) + "</span>") + "</div></div></article>";
  }
  function testsView(mini) {
    var list = mini ? miniTests() : mainTests();
    show('<a class="rc-back" href="#">&#8592; ' + e(pack.title) + "</a><h1 class=\"rc-title\">" + e(T(mini ? "rc_mini" : "rc_tests")) + "</h1>"
      + '<p class="rc-note" id="rc-note" hidden></p>' + peekBar()
      + (list.length ? '<div class="rc-list">' + list.map(testCard).join("") + "</div>" : '<p class="load-note">' + e(T("rc_no_tests")) + "</p>"));
  }
  // Typed questions or typed answer key of a test, shown on the page. Line breaks are kept as typed, and a
  // leading "Question 1 -" / "Answer 1 -" (also Q, Ans, प्रश्न, उत्तर) is shown in bold.
  function richText(text) {
    return String(text || "").split("\n").map(function (line) {
      var m = line.match(/^(\s*(?:Question|Ques|Que|Q|Answer|Ans|A|प्रश्न|उत्तर)\.?\s*\d+\s*[-–.:)]*)(.*)$/i);
      return m ? "<b>" + e(m[1]) + "</b>" + e(m[2]) : e(line);
    }).join("\n");
  }
  function textView(id, isKey) {
    var t = tests.filter(function (x) { return x.id === id; })[0], text = t && (isKey ? t.key_text : t.q_text);
    if (!text) return go(isMini(t) ? "mini" : "tests");
    show(backLink(t) + '<h1 class="rc-title">' + e(t.title) + "</h1>"
      + '<p class="rc-sub">' + e(T(isKey ? "rc_key" : "rc_questions_head")) + "</p>"
      + '<div class="rc-text">' + richText(text) + "</div>"
      + '<p class="rc-textbtns">' + (isKey ? (t.q_text ? '<a class="btn sm line" href="#q/' + id + '">' + e(T("rc_questions")) + "</a>" : "")
        : (t.key_text ? '<a class="btn sm" href="#a/' + id + '">' + e(T("rc_key")) + "</a>" : t.key_text_at ? '<button type="button" class="btn sm" data-act="ktext" data-id="' + id + '">' + e(T("rc_key")) + "</button>" : "")) + "</p>");
    window.scrollTo(0, 0);
  }
  // Scheduled answer key: before its time a click shows when it opens, with a Share button.
  var waitPop = $("rc-wait"), waitTest = null;
  function whenText(v) { return new Date(v).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }); }
  function keyWait(t) {
    // The time has passed while this page was open: read the content again and open the answers.
    if (new Date(t.key_text_at) <= new Date()) {
      return load().then(function (ok) { var n = ok && tests.filter(function (x) { return x.id === t.id; })[0]; if (n && n.key_text) go("a/" + t.id); else route(); });
    }
    waitTest = t;
    $("rc-wait-title").textContent = T("rc_wait_title");
    $("rc-wait-text").textContent = T("rc_wait_text");
    $("rc-wait-test").textContent = t.title;
    $("rc-wait-when").textContent = whenText(t.key_text_at);
    if (waitPop.showModal) waitPop.showModal(); else waitPop.setAttribute("open", "");
  }
  // Scheduled PDF (test paper or answer key): the same popup, with the words of that file.
  function fileWait(t, kind, btn) {
    var at = kind === "paper" ? t.paper_at : t.key_at;
    if (new Date(at) <= new Date()) {
      // The time has passed while this page was open: read the content again and open the file.
      return load().then(function (ok) {
        route();
        var n = ok && tests.filter(function (x) { return x.id === t.id; })[0];
        if (n && kind === "paper" && n.paper) openFile(n.paper, null);
        else if (n && kind === "key" && (n.key || n.key_en)) openKey(n, null);
      });
    }
    waitTest = t;
    $("rc-wait-title").textContent = T(kind === "paper" ? "rc_wait_paper_title" : "rc_wait_title");
    $("rc-wait-text").textContent = T(kind === "paper" ? "rc_wait_paper_text" : "rc_wait_text");
    $("rc-wait-test").textContent = t.title;
    $("rc-wait-when").textContent = whenText(at);
    if (waitPop.showModal) waitPop.showModal(); else waitPop.setAttribute("open", "");
  }
  function shareTest() {
    var url = location.origin + "/ras-mains", text = T("rc_share_text").replace("{test}", waitTest ? waitTest.title : "").replace("{package}", pack ? pack.title : "");
    if (navigator.share) return navigator.share({ title: T("brand_name"), text: text, url: url }).catch(function () {});
    window.open("https://wa.me/?text=" + encodeURIComponent(text + " " + url), "_blank", "noopener");
  }
  var DL_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>';
  function resultView(id) {
    var t = tests.filter(function (x) { return x.id === id; })[0];
    if (!t || !t.result_on) return go(isMini(t) ? "mini" : "tests");
    show(backLink(t) + '<h1 class="rc-title">' + e(t.title) + '</h1><p class="load-note">Loading…</p>');
    sb.rpc("ras_test_result", { p_test: id }).then(function (r) {
      var d = r.data;
      if (r.error || !d || !d.ok) return show(backLink(t) + '<p class="load-note">' + e(stu.errText(r.error, "The result could not be loaded.")) + "</p>");
      var mine = d.me, max = Number(d.max_marks) || 0, topCopies = d.rows.some(function (x) { return !!x.copy; });
      var box = mine
        ? '<div class="rc-mine"><div><small>' + e(T("rc_my_marks")) + "</small><b>" + marks(mine.marks) + (max ? "<i> / " + max + "</i>" : "") + "</b></div>"
          + "<div><small>" + e(T("rc_my_rank")) + "</small><b>" + mine.rank + "<i> / " + d.rows.length + "</i></b></div></div>"
          + (mine.remark ? '<p class="rc-remark">' + e(mine.remark) + "</p>" : "")
          + (dashOn && !isMini(t) ? '<a class="btn rc-godash" href="#dashboard/' + id + '">' + DASH_ICON + "<span>" + e(T("rc_dash_open")) + "</span></a>" : "")
          + (mine.checked ? '<button type="button" class="btn rc-copy" data-file="' + e(mine.checked) + '">' + e(T("rc_checked")) + "</button>" : "")
        : '<p class="rc-pending">' + e(T(d.uploaded ? "rc_pending" : "rc_not_uploaded")) + "</p>";
      show(backLink(t) + '<h1 class="rc-title">' + e(d.title) + "</h1>" + box
        + '<p class="rc-note" id="rc-note" hidden></p>'
        + "<h2 class=\"rc-sub\">" + e(T("rc_rank_title")) + "</h2>"
        + (d.rows.length
          // The copy column appears only when the package lets students download the copies of the top 5.
          ? '<div class="rc-rank' + (topCopies ? " has-dl" : "") + '"><table><thead><tr><th>' + e(T("rc_col_rank")) + "</th><th>" + e(T("rc_col_name")) + "</th>" + (topCopies ? '<th class="dl"></th>' : "") + "<th>" + e(T("rc_col_marks")) + "</th></tr></thead><tbody>"
            + d.rows.map(function (x) {
                return "<tr" + (x.me ? ' class="me"' : "") + "><td>" + x.rank + "</td><td>" + e(x.name) + "</td>"
                  + (topCopies ? '<td class="dl">' + (x.copy ? '<button type="button" class="rc-dl" data-file="' + e(x.copy) + '" aria-label="' + e(T("rc_dl_copy")) + ": " + e(x.name) + '">' + DL_ICON + "<span>" + e(T("rc_dl_copy")) + "</span></button>" : "") + "</td>" : "")
                  + "<td>" + marks(x.marks) + "</td></tr>";
              }).join("")
            + "</tbody></table></div>"
          : '<p class="load-note">' + e(T("rc_no_rank")) + "</p>"));
    });
  }

  // ---------- files ----------
  // Opens a private file in the viewer page of the website (view.html), so the address bar never shows the storage server.
  function openFile(path, btn) {
    if (!path) return;
    try { sessionStorage.setItem("qe-view", JSON.stringify({ p: path, who: "s" })); }
    catch (err) { return note("This file could not be opened. Please turn off private browsing and try again."); }
    location.href = "view";
  }
  // Answer key: when both the Hindi and the English file exist, the student first chooses the language.
  var keyPop = $("rc-key"), keyTest = null;
  function openKey(t, btn) {
    if (!(t.key && t.key_en)) return openFile(t.key || t.key_en, btn);
    keyTest = t; $("rc-key-test").textContent = t.title;
    if (keyPop.showModal) keyPop.showModal(); else keyPop.setAttribute("open", "");
  }
  // Upload: the student first says in which language the answers are written, then chooses the PDF.
  var langPop = $("rc-lang"), copyLang = "";
  function pickCopy(id) {
    busyId = id;
    if (langPop && langPop.showModal) return langPop.showModal();
    copyLang = ""; chooseFile();
  }
  function chooseFile() { var f = $("rc-file"); f.value = ""; f.click(); }
  function uploadCopy(file) {
    var id = busyId, btn = document.querySelector('[data-act="upload"][data-id="' + id + '"]');
    if (!file || !id) return;
    if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) return note(T("rc_only_pdf"));
    if (file.size > MAX_MB * 1024 * 1024) return note("The PDF must be smaller than " + MAX_MB + " MB. Please scan at a lower quality and try again.");
    var old = btn ? btn.textContent : "";
    if (btn) { btn.disabled = true; btn.textContent = T("rc_uploading"); }
    note("");
    var path = "copies/" + id + "/" + me.id + "/" + Date.now() + ".pdf";
    var fail = function (err) { if (btn) { btn.disabled = false; btn.textContent = old; } note(stu.errText(err, "Your copy could not be uploaded. Please try again.")); };
    sb.storage.from("ras").upload(path, file, { contentType: "application/pdf", upsert: false }).then(function (r) {
      if (r.error) return fail(r.error);
      return sb.rpc("ras_copy_submit", { p_test: id, p_path: path, p_lang: copyLang }).then(function (r2) {
        // Before update28.sql is run the function takes two values only: send the copy without the language.
        if (r2.error && /function|schema cache|p_lang/i.test(r2.error.message || "")) return sb.rpc("ras_copy_submit", { p_test: id, p_path: path });
        return r2;
      }).then(function (r2) {
        if (r2.error) return fail(r2.error);
        return load().then(function () { testsView(); note(T("rc_upload_ok"), true); });
      });
    }).catch(fail);
  }

  document.addEventListener("click", function (ev) {
    var mb = ev.target.closest("[data-mat]");
    if (mb) return matOpen(mb.dataset.mat, mb);
    var b = ev.target.closest("[data-act]");
    if (b) {
      var id = Number(b.dataset.id), t = tests.filter(function (x) { return x.id === id; })[0];
      if (!t) return;
      // Preview: every button of a locked test asks the visitor to buy the package.
      if (locked(t)) return showLock();
      if (b.dataset.act === "upload") return pickCopy(id);
      if (b.dataset.act === "result") return go("result/" + id);
      if (b.dataset.act === "key") return t.key || t.key_en ? openKey(t, b) : fileWait(t, "key", b);
      if (b.dataset.act === "paper" && !t.paper) return fileWait(t, "paper", b);
      if (b.dataset.act === "qtext") return go("q/" + id);
      if (b.dataset.act === "ktext") return t.key_text ? go("a/" + id) : keyWait(t);
      return openFile(t[b.dataset.act], b);
    }
    if (ev.target.closest("#rc-share")) return shareTest();
    if (ev.target.closest("[data-wait-close]") || ev.target === waitPop) return waitPop.close();
    var lb = ev.target.closest("[data-copy-lang]");
    if (lb) { copyLang = lb.dataset.copyLang; langPop.close(); return chooseFile(); }
    if (ev.target.closest("[data-lang-close]") || ev.target === langPop) return langPop.close();
    var kb = ev.target.closest("[data-key-lang]");
    if (kb) { var kp = kb.dataset.keyLang === "en" ? keyTest.key_en : keyTest.key; keyPop.close(); return openFile(kp, null); }
    if (ev.target.closest("[data-key-close]") || ev.target === keyPop) return keyPop.close();
    var f = ev.target.closest("[data-file]");
    if (f) openFile(f.dataset.file, f);
  });
  $("rc-file").addEventListener("change", function () { uploadCopy(this.files[0]); });
  // Dashboard: another test chosen in the list. Only the marks, rank and improvement plan change.

  // ---------- routing ----------
  function go(hash) { location.hash = hash; }
  function route() {
    if (!pack) return;
    var h = location.hash.replace(/^#/, "");
    document.title = pack.title + " | " + T("brand_name");
    if (h === "tests") return testsView(false);
    if (h === "mini") return testsView(true);
    // Preview: only the pages of a free test open (its result and its typed questions or answers).
    if (preview) {
      var fm = /^(result|q|a)\/(\d+)$/.exec(h), ft = fm && tests.filter(function (x) { return x.id === Number(fm[2]); })[0];
      if (!ft || !ft.open) return homeView();
      return fm[1] === "result" ? resultView(ft.id) : textView(ft.id, fm[1] === "a");
    }
    if (h === "schedule" || SECS.indexOf(h) > -1) return matsOf(h).length ? matsView(h) : homeView();
    // "#dashboard/<test id>" (from a result page) opens the dashboard on that test.
    if (/^dashboard(\/\d+)?$/.test(h)) {
      if (!dashOn) { location.hash = ""; return homeView(); }
      if (h.indexOf("/") > 0) dashTest = Number(h.split("/")[1]);
      return dashView();
    }
    if (/^result\/\d+$/.test(h)) return resultView(Number(h.split("/")[1]));
    if (/^[qa]\/\d+$/.test(h)) return textView(Number(h.split("/")[1]), h.charAt(0) === "a");
    homeView();
  }
  window.addEventListener("hashchange", route);

  // dashOn: the admin has switched the dashboard on for this package (off when the answer is missing).
  var expired = false, dashOn = false, isFree = false;
  // The free package is opened from the Free Content list, so its Back link goes back to that list.
  function freeBack() {
    var back = document.querySelector("header .back");
    if (!isFree || !back) return;
    back.href = "ras-mains#free"; var sp = back.querySelector("span"); if (sp) sp.textContent = T("rc_free_back");
  }
  function load() {
    // Study material is optional: before update46.sql is run this answer is an error and the page works as before.
    var none = { free: false, items: [] };
    var matLoad = sb.rpc("ras_my_materials", { p_package: pid }).then(function (m) { return m && !m.error && m.data && Array.isArray(m.data.items) ? m.data : none; }, function () { return none; });
    return Promise.all([sb.rpc("ras_my_content", { p_package: pid }), sb.rpc("ras_dash_on", { p_package: pid }), matLoad]).then(function (both) {
      var r = both[0];
      mats = both[2].items; isFree = both[2].free === true;
      dashOn = !both[1].error && both[1].data === true;
      if (r.error) throw r.error;
      if (!r.data || !r.data.ok) { pack = null; expired = !!(r.data && r.data.expired); return false; }
      pack = r.data.package; tests = r.data.tests || [];
      return true;
    });
  }
  function start() {
    Q.applyTexts();
    if (!sb || !pid) return problem(T("rc_not_yours"));
    stu.current().then(function (student) {
      me = student;
      var wantPreview = /[?&]view=1(&|$)/.test(location.search);
      var peek = function () {
        // The preview sends only titles, dates and which buttons exist, never a file or a text.
        return sb.rpc("ras_preview", { p_package: pid }).then(function (r) {
          if (r.error || !r.data || !r.data.ok) return problem(T("rc_not_yours"));
          preview = true; dashOn = false; pack = r.data.package; tests = r.data.tests || [];
          var back = document.querySelector("header .back");
          if (back) { back.href = "ras-mains"; var sp = back.querySelector("span"); if (sp) sp.textContent = T("rc_peek_back"); }
          route();
        });
      };
      // Not logged in: both the preview and the real content send the visitor to the login on the RAS Mains page.
      if (!me) { location.replace(wantPreview ? "ras-mains?peek=" + encodeURIComponent(pid) : "ras-mains#my"); return; }
      // A student who already has the package gets the real content even from a preview link.
      return load().then(function (ok) {
        if (ok) { freeBack(); return route(); }
        if (wantPreview && !expired) return peek();
        problem(T(expired ? "rc_expired" : "rc_not_yours"));
      });
    }).catch(function (err) { problem(stu.errText(err, "This page could not be loaded. Please try again.")); });
  }
  // Text of the package pages cannot be selected or copied (form boxes still work as usual).
  ["copy", "cut", "contextmenu", "selectstart", "dragstart"].forEach(function (name) {
    document.addEventListener(name, function (ev) {
      var el = ev.target && ev.target.nodeType === 1 ? ev.target : ev.target && ev.target.parentElement;
      if (el && el.closest && el.closest("input, textarea, select")) return;
      ev.preventDefault();
    });
  });
  if (!Q.sb) return start();
  Q.sb.from("settings").select("*").then(function (r) { if (!r.error) Q.loadSettings(r.data); start(); }, start);
})();
