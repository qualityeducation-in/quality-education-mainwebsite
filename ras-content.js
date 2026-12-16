// Content page of one purchased RAS Mains package (ras-content.html?p=<package id>).
// Views (kept in the address after #): the home view with the banner and tiles, #tests with the list of tests,
// and #result/<test id> with the rank list. Only a logged-in student who owns the package gets any data;
// every file lives in the private storage folder "ras" and is opened through a short-lived link.
(function () {
  var Q = window.QE, T = Q.T, e = Q.esc, stu = Q.stu, sb = stu.sb;
  var $ = function (id) { return document.getElementById(id); };
  var pid = Number(new URLSearchParams(location.search).get("p")) || 0;
  var me = null, pack = null, tests = [], busyId = null;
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
    show('<div class="ras-closed"><h2>' + e(text) + '</h2><a class="btn" href="ras-mains.html#my">' + e(T("ras_my")) + "</a></div>");
  }
  var ICON = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-file"/></svg>';

  // ---------- views ----------
  function homeView() {
    var img = Q.safeLink(pack.banner) || Q.safeLink(pack.image_url);
    show((img ? '<div class="rc-banner"><img src="' + e(img) + '" alt="' + e(pack.title) + '"></div>' : '<div class="rc-banner none"><span>' + e(pack.title) + "</span></div>")
      + '<h1 class="rc-title">' + e(pack.title) + "</h1>"
      + '<div class="rc-tiles"><a class="rc-tile" href="#tests">' + ICON + "<b>" + e(T("rc_tests")) + "</b><small>" + tests.length + "</small></a></div>");
  }
  function testCard(t) {
    var up = t.copy_at ? '<p class="rc-done">✓ ' + e(T("rc_uploaded")) + " " + e(fmtDate(t.copy_at)) + "</p>" : "";
    var line = t.upload_on
      ? (t.upload_last ? '<p class="rc-last">' + e(T("rc_last")) + " <b>" + e(fmtDate(t.upload_last)) + "</b></p>" : "")
      : '<p class="rc-last">' + e(T("rc_closed")) + "</p>";
    var btn = function (act, label, cls) { return '<button type="button" class="rc-btn' + (cls ? " " + cls : "") + '" data-act="' + act + '" data-id="' + t.id + '">' + e(label) + "</button>"; };
    var btns = (t.schedule ? btn("schedule", T("rc_schedule")) : "")
      + (t.q_text ? btn("qtext", T("rc_questions"), "main") : "")
      + (t.paper ? btn("paper", T("rc_paper")) : "")
      // One upload per test: after it, the student can only open the uploaded copy (an admin can remove it to allow a new upload).
      + (t.copy ? btn("copy", T("rc_view_copy"), "main") : t.upload_on ? btn("upload", T("rc_upload"), "main") : "")
      + (t.key_text || t.key_text_at ? btn("ktext", T("rc_key")) : !t.upload_on && (t.key || t.key_en) ? btn("key", T("rc_key")) : "")
      + (t.result_on ? btn("result", T("rc_result"), "main") : "");
    return '<article class="rc-test"><span class="rc-ico">' + ICON + '</span><div class="rc-body"><h3>' + e(t.title) + "</h3>" + line + up
      + '<div class="rc-btns">' + (btns || '<span class="rc-soon">' + e(T("rc_soon")) + "</span>") + "</div></div></article>";
  }
  function testsView() {
    show('<a class="rc-back" href="#">&#8592; ' + e(pack.title) + "</a><h1 class=\"rc-title\">" + e(T("rc_tests")) + "</h1>"
      + '<p class="rc-note" id="rc-note" hidden></p>'
      + (tests.length ? '<div class="rc-list">' + tests.map(testCard).join("") + "</div>" : '<p class="load-note">' + e(T("rc_no_tests")) + "</p>"));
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
    if (!text) return go("tests");
    show('<a class="rc-back" href="#tests">&#8592; ' + e(T("rc_tests")) + '</a><h1 class="rc-title">' + e(t.title) + "</h1>"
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
    $("rc-wait-test").textContent = t.title;
    $("rc-wait-when").textContent = whenText(t.key_text_at);
    if (waitPop.showModal) waitPop.showModal(); else waitPop.setAttribute("open", "");
  }
  function shareTest() {
    var url = location.origin + "/ras-mains.html", text = T("rc_share_text").replace("{test}", waitTest ? waitTest.title : "").replace("{package}", pack ? pack.title : "");
    if (navigator.share) return navigator.share({ title: T("brand_name"), text: text, url: url }).catch(function () {});
    window.open("https://wa.me/?text=" + encodeURIComponent(text + " " + url), "_blank", "noopener");
  }
  function resultView(id) {
    var t = tests.filter(function (x) { return x.id === id; })[0];
    if (!t || !t.result_on) return go("tests");
    show('<a class="rc-back" href="#tests">&#8592; ' + e(T("rc_tests")) + '</a><h1 class="rc-title">' + e(t.title) + '</h1><p class="load-note">Loading…</p>');
    sb.rpc("ras_test_result", { p_test: id }).then(function (r) {
      var d = r.data;
      if (r.error || !d || !d.ok) return show('<a class="rc-back" href="#tests">&#8592; ' + e(T("rc_tests")) + '</a><p class="load-note">' + e(stu.errText(r.error, "The result could not be loaded.")) + "</p>");
      var mine = d.me, max = Number(d.max_marks) || 0;
      var box = mine
        ? '<div class="rc-mine"><div><small>' + e(T("rc_my_marks")) + "</small><b>" + marks(mine.marks) + (max ? "<i> / " + max + "</i>" : "") + "</b></div>"
          + "<div><small>" + e(T("rc_my_rank")) + "</small><b>" + mine.rank + "<i> / " + d.rows.length + "</i></b></div></div>"
          + (mine.remark ? '<p class="rc-remark">' + e(mine.remark) + "</p>" : "")
          + (mine.checked ? '<button type="button" class="btn rc-copy" data-file="' + e(mine.checked) + '">' + e(T("rc_checked")) + "</button>" : "")
        : '<p class="rc-pending">' + e(T(d.uploaded ? "rc_pending" : "rc_not_uploaded")) + "</p>";
      show('<a class="rc-back" href="#tests">&#8592; ' + e(T("rc_tests")) + '</a><h1 class="rc-title">' + e(d.title) + "</h1>" + box
        + '<p class="rc-note" id="rc-note" hidden></p>'
        + "<h2 class=\"rc-sub\">" + e(T("rc_rank_title")) + "</h2>"
        + (d.rows.length
          ? '<div class="rc-rank"><table><thead><tr><th>' + e(T("rc_col_rank")) + "</th><th>" + e(T("rc_col_name")) + "</th><th>" + e(T("rc_col_marks")) + "</th></tr></thead><tbody>"
            + d.rows.map(function (x) { return "<tr" + (x.me ? ' class="me"' : "") + "><td>" + x.rank + "</td><td>" + e(x.name) + "</td><td>" + marks(x.marks) + "</td></tr>"; }).join("")
            + "</tbody></table></div>"
          : '<p class="load-note">' + e(T("rc_no_rank")) + "</p>"));
    });
  }

  // ---------- files ----------
  // Opens a private file through a link that works for a few minutes.
  function openFile(path, btn) {
    if (!path) return;
    if (btn) btn.disabled = true;
    sb.storage.from("ras").createSignedUrl(path, 900).then(function (r) {
      if (btn) btn.disabled = false;
      if (r.error || !r.data || !r.data.signedUrl) return note(stu.errText(r.error, "This file could not be opened. Please try again."));
      location.href = r.data.signedUrl;
    }, function (err) { if (btn) btn.disabled = false; note(stu.errText(err, "This file could not be opened. Please try again.")); });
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
    var b = ev.target.closest("[data-act]");
    if (b) {
      var id = Number(b.dataset.id), t = tests.filter(function (x) { return x.id === id; })[0];
      if (!t) return;
      if (b.dataset.act === "upload") return pickCopy(id);
      if (b.dataset.act === "result") return go("result/" + id);
      if (b.dataset.act === "key") return openKey(t, b);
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

  // ---------- routing ----------
  function go(hash) { location.hash = hash; }
  function route() {
    if (!pack) return;
    var h = location.hash.replace(/^#/, "");
    document.title = pack.title + " | " + T("brand_name");
    if (h === "tests") return testsView();
    if (/^result\/\d+$/.test(h)) return resultView(Number(h.split("/")[1]));
    if (/^[qa]\/\d+$/.test(h)) return textView(Number(h.split("/")[1]), h.charAt(0) === "a");
    homeView();
  }
  window.addEventListener("hashchange", route);

  var expired = false;
  function load() {
    return sb.rpc("ras_my_content", { p_package: pid }).then(function (r) {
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
      // Not logged in: the RAS Mains page opens the login popup and then My Packages.
      if (!me) { location.replace("ras-mains.html#my"); return; }
      return load().then(function (ok) { if (!ok) return problem(T(expired ? "rc_expired" : "rc_not_yours")); route(); });
    }).catch(function (err) { problem(stu.errText(err, "This page could not be loaded. Please try again.")); });
  }
  if (!Q.sb) return start();
  Q.sb.from("settings").select("*").then(function (r) { if (!r.error) Q.loadSettings(r.data); start(); }, start);
})();
