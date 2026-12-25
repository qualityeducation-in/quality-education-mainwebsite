/* AI copy checking for the RAS Mains admin (Copies view of a test).
   The Claude API is called by the Supabase Edge Function "ras-check"; the API key never reaches this page.
   The function writes a DRAFT on the copy row (ai_status, ai_marks, ai_data). The admin reviews the draft here,
   can change every mark and feedback, and approves it. Approving builds the evaluation report (PDF), puts the
   student's own copy behind it, uploads it as the checked copy and saves the marks. */
(function () {
  "use strict";
  var A = window.QEAdmin;
  if (!A) return;
  var sb = A.sb, esc = A.esc, TS = A.TS;
  var openId = null, queue = [], poll = null, busy = false;
  // Price of Claude Opus 5.5 in US dollars per million tokens, used only for the cost shown to the admin.
  var PRICE = { "claude-opus-5-5": [4, 20], "claude-sonnet-5-5": [2, 10] };
  var STALE_MS = 8 * 60 * 1000;
  // Name of the Supabase Edge Function that holds the checking code (the last part of its URL).
  var FN = "hyper-handler";

  function $(id) { return document.getElementById(id); }
  function copyOf(id) { return (TS.copies || []).filter(function (c) { return c.id === Number(id); })[0]; }
  function test() { return A.tsTest(TS.copiesOf); }
  function ready() { var c = (TS.copies || [])[0]; return !c || c.ai_status !== undefined; }
  function stateOf(x) {
    var s = x.ai_status || "";
    if (s === "working" && x.ai_at && Date.now() - new Date(x.ai_at).getTime() > STALE_MS) return "stale";
    return s;
  }
  function sentAt(t) { return t ? new Date(t).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : ""; }
  function inBatch() { return (TS.copies || []).filter(function (x) { return x.ai_status === "batch"; }); }
  function ago(t) {
    var sec = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / 1000));
    if (sec < 3600) return Math.floor(sec / 60) + ":" + ("0" + (sec % 60)).slice(-2);
    return Math.floor(sec / 3600) + "h " + ("0" + Math.floor((sec % 3600) / 60)).slice(-2) + "m";
  }
  // Updates the clocks and time bars once a second without redrawing the table.
  function tick() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-ai-since]"), function (el) { if (el.dataset.aiSince) el.textContent = ago(el.dataset.aiSince); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-ai-fill]"), function (el) {
      var sec = (Date.now() - new Date(el.dataset.aiFill).getTime()) / 1000;
      el.style.width = Math.max(4, Math.min(95, sec / 180 * 100)) + "%";
    });
  }
  // A message that stays on the page (the flash at the top disappears after a few seconds).
  var lastMsg = null;
  function say(msg, bad) { lastMsg = msg ? { t: msg, bad: !!bad, at: new Date() } : null; drawMsg(); if (msg) A.flash(msg, !!bad); }
  function drawMsg() {
    var el = $("ai-msg");
    if (!el) return;
    el.hidden = !lastMsg;
    if (lastMsg) { el.className = "hint ai-msg" + (lastMsg.bad ? " bad" : ""); el.textContent = sentAt(lastMsg.at) + " · " + lastMsg.t; }
  }
  // Progress of the whole test: every copy is one part of the bar.
  function drawProgress() {
    var el = $("ai-prog"), all = TS.copies || [];
    if (!el) return;
    var c = { ready: 0, batch: 0, working: 0, failed: 0 };
    all.forEach(function (x) {
      var s = stateOf(x);
      if (s === "done" || s === "approved") c.ready++; else if (s === "batch") c.batch++; else if (s === "working") c.working++; else if (s === "error" || s === "stale") c.failed++;
    });
    var started = c.ready + c.batch + c.working + c.failed;
    if (!ready() || !started) { el.hidden = true; return; }
    var pct = function (n) { return all.length ? (n / all.length * 100) : 0; }, done = Math.round(pct(c.ready));
    var oldest = all.filter(function (x) { return x.ai_status === "batch" && x.ai_at; }).map(function (x) { return x.ai_at; }).sort()[0];
    el.hidden = false;
    el.innerHTML = '<div class="ai-pg-top"><b>AI checking: ' + done + "% done</b> <span>" + c.ready + " of " + all.length + " drafts ready"
      + (c.batch ? " · " + c.batch + ' in batch (waiting <span data-ai-since="' + esc(oldest || "") + '"></span>)' : "")
      + (c.working ? " · " + c.working + " being checked now" : "") + (c.failed ? " · " + c.failed + " failed" : "") + "</span></div>"
      + '<div class="ai-pg"><i class="ok" style="width:' + pct(c.ready) + '%"></i><i class="run" style="width:' + pct(c.batch + c.working) + '%"></i><i class="bad" style="width:' + pct(c.failed) + '%"></i></div>'
      + (c.batch ? '<p class="ai-sub" style="margin:6px 0 0">Claude gives the result of a batch only when the whole batch is finished, so the bar moves when the drafts arrive. This page asks for the results every 2 minutes while it is open; you can also close it and come back later.</p>' : "");
    tick();
  }
  function num(v) { return Math.round(Number(v) * 100) / 100; }
  // AI checking needs an answer key: the Hindi one, the English one, or the separate model answer file.
  function hasKey(t) { return !!(t && (t.key_path || t.key_en_path || t.model_path)); }
  var LANGS = [["", "Language: auto"], ["hi", "Hindi copy"], ["en", "English copy"]];
  function langName(v) { return v === "en" ? "English copy" : v === "hi" ? "Hindi copy" : ""; }
  // Language of the copy, chosen by the student while uploading. The admin can correct it before the check.
  function langPick(x) {
    if (x.lang === undefined) return "";
    return '<select class="ai-lang" data-ai-lang="' + x.id + '" aria-label="Language of this copy">' + LANGS.map(function (l) { return '<option value="' + l[0] + '"' + ((x.lang || "") === l[0] ? " selected" : "") + ">" + l[1] + "</option>"; }).join("") + "</select>";
  }

  function cellHtml(x) {
    var s = stateOf(x), id = x.id;
    // The API reports no percentage for a copy. A copy checked now shows the time passed on a bar that fills over
    // about 3 minutes (the usual time); a copy in a batch shows how long it has been waiting.
    if (s === "working") return '<span class="ai-st work">Checking… <span data-ai-since="' + esc(x.ai_at || "") + '"></span></span><div class="ai-bar"><i data-ai-fill="' + esc(x.ai_at || "") + '"></i></div><span class="ai-sub">usually 1 to 3 minutes</span>';
    if (s === "batch") return '<span class="ai-st work">In batch</span><div class="ai-bar wait"><i></i></div><span class="ai-sub">waiting <span data-ai-since="' + esc(x.ai_at || "") + '"></span> · sent ' + esc(sentAt(x.ai_at)) + "</span>";
    if (s === "done") return '<span class="ai-st done">Draft: ' + num(x.ai_marks) + "</span>" + (langName((x.ai_data || {}).language) ? '<br><span class="ai-sub">' + langName((x.ai_data || {}).language) + "</span>" : "") + '<br><button class="btn sm" type="button" data-ai-review="' + id + '">Review</button>';
    if (s === "approved") return '<span class="ai-st ok">Approved</span><br><button class="link" type="button" data-ai-review="' + id + '">View</button>';
    if (s === "error" || s === "stale") {
      return '<span class="ai-st bad" title="' + esc(x.ai_error || "") + '">' + esc(s === "stale" ? "It took too long." : (x.ai_error || "Failed")) + "</span><br>" + langPick(x) + '<button class="link" type="button" data-ai-run="' + id + '">Try again</button>';
    }
    if (queue.indexOf(id) >= 0) return '<span class="ai-st">In queue</span>';
    return langPick(x) + '<button class="btn sm line" type="button" data-ai-run="' + id + '">AI Check</button>';
  }
  function drawCells() {
    Array.prototype.forEach.call(document.querySelectorAll("td.c-ai"), function (td) {
      var x = copyOf(td.dataset.ai);
      if (x) td.innerHTML = cellHtml(x);
    });
    drawProgress(); drawMsg(); tick();
    var tools = $("ai-tools"), t = test();
    if (!tools || !t) return;
    var left = pending().length, working = (TS.copies || []).filter(function (x) { return stateOf(x) === "working"; }).length;
    tools.innerHTML = !ready() ? ""
      : '<button class="btn sm line" type="button" id="ai-batch"' + (left && !busy ? "" : " disabled") + ">" + (busy === "send" ? (prep ? "Preparing copies " + prep.done + " of " + prep.all + "…" : "Sending to the batch…") : "Send all unchecked to AI batch (" + left + ")") + "</button>"
        + (inBatch().length ? ' <button class="btn sm line" type="button" id="ai-sync"' + (busy ? " disabled" : "") + ">" + (busy === "sync" ? "Asking Claude…" : "Get batch results (" + inBatch().length + " waiting)") + "</button>" : "")
        + (working ? ' <span class="ai-st work">' + working + " being checked…</span>" : "");
    var note = $("ai-note");
    if (note) {
      note.innerHTML = !ready() ? "<b>AI checking: one step is pending.</b> Run update27.sql once in Supabase (SQL Editor), then refresh this page."
        : !hasKey(t) ? "<b>AI checking needs the answer key.</b> Open Edit on this test and upload the Hindi answer key, the English answer key, or both. A Hindi copy is checked with the Hindi key and an English copy with the English key."
        : !t.paper_path ? "<b>AI checking needs the test paper.</b> Open Edit on this test and upload the test paper PDF."
        : "<b>AI checking</b> reads each copy with the test paper and the answer key of the same language, and prepares a draft (marks and feedback for every question, in Hindi for a Hindi copy and in English for an English copy). The language is the one the student chose while uploading; you can change it on each line before the check. " + ((t.key_path && t.key_en_path) || t.model_path ? "" : "<b>Only the " + (t.key_path ? "Hindi" : "English") + " answer key is uploaded for this test</b>, so copies of the other language are checked against it too. ") + " Nothing reaches the student until you open <b>Review</b> and press Approve. "
          + "<b>Send all unchecked to AI batch</b> costs about half and needs no open page: the drafts usually arrive within a few hours, at most 24 hours. Come back later and press <b>Get batch results</b>. "
          + "<b>AI Check</b> on one line checks that copy now (1 to 3 minutes) at the normal price.";
      note.className = "hint" + (!ready() || !hasKey(t) || !t.paper_path ? " bad" : "");
    }
  }
  function pending() {
    return (TS.copies || []).filter(function (x) {
      var s = stateOf(x);
      return (x.marks === null || x.marks === undefined) && s !== "done" && s !== "approved" && s !== "working" && s !== "batch" && queue.indexOf(x.id) < 0;
    });
  }

  // ---- starting a check ----
  function errText(code, detail) {
    return ({
      NO_API_KEY: "The Claude API key is not set. Add ANTHROPIC_API_KEY in Supabase > Edge Functions > Secrets.",
      NO_MODEL_ANSWER: "Upload the answer key (Hindi, English or both) for this test first (Edit on the test).",
      NO_PAPER: "Upload the test paper PDF for this test first (Edit on the test).",
      NOT_ADMIN: "Only an admin can start a check. Log in to the admin again.",
      DB_NOT_READY: "Run update27.sql once in Supabase (SQL Editor), then try again.",
      SERVER_NOT_READY: "The checking function cannot reach the database. Deploy the function again.",
      NO_COPY: "This copy was not found. Refresh the page.",
      NO_TEST: "The test of this copy was not found. Refresh the page.",
      TOO_MANY: "At most 300 copies can be sent in one batch. Send them in two parts.",
      API: detail || "The Claude API refused the request."
    })[code] || ("The check could not be started" + (detail || code ? " (" + (detail || code) + ")" : "") + ".");
  }
  // The function did not answer in its own format: say what Supabase reported, with the raw details.
  function fnProblem(err, ctx, body) {
    var raw = ((body && (body.message || body.msg || body.code)) || (err && err.message) || "") + "";
    var tail = " [details: " + (ctx && ctx.status ? "HTTP " + ctx.status + " " : "") + raw + "]";
    if (ctx && ctx.status === 404) return "Supabase has no Edge Function named \"" + FN + "\". Open Supabase > Edge Functions and check the name of the function." + tail;
    if (ctx && ctx.status === 401) return "Supabase refused the request before the function ran. Open the " + FN + " function in Supabase and switch \"Verify JWT\" OFF, then try again." + tail;
    if (ctx && ctx.status >= 500) return "The " + FN + " function started but crashed. Open Supabase > Edge Functions > " + FN + " > Logs to see the reason." + tail;
    if (!ctx) return "The " + FN + " function could not be reached. Either its name is different, or it failed to start (code not pasted completely), or the internet connection dropped." + tail;
    return "The check could not be started." + tail;
  }
  function run(id) {
    var x = copyOf(id), t = test();
    if (!x || !t) return Promise.resolve(false);
    if (!ready()) { say(errText("DB_NOT_READY"), true); return Promise.resolve(false); }
    if (!hasKey(t)) { say(errText("NO_MODEL_ANSWER"), true); return Promise.resolve(false); }
    if (!t.paper_path) { say(errText("NO_PAPER"), true); return Promise.resolve(false); }
    x.ai_status = "working"; x.ai_at = new Date().toISOString(); x.ai_error = "";
    if (openId === id) closePanel();
    drawCells();
    return makeGrid(x).then(function (grid) { return sb.functions.invoke(FN, { body: { copy_id: id, grid_path: grid } }); }).then(function (r) {
      if (!r.error && r.data && r.data.ok) { say("Checking started for " + (((TS.stu || {})[x.student_id] || {}).name || "the copy") + ". The draft appears here in 1 to 3 minutes."); watch(); return true; }
      var ctx = r.error && r.error.context, parse = ctx && typeof ctx.json === "function" ? ctx.json().catch(function () { return {}; }) : Promise.resolve(r.data || {});
      return parse.then(function (b) {
        var msg = b.error ? errText(b.error, b.detail) : fnProblem(r.error, ctx, b);
        x.ai_status = "error"; x.ai_error = msg; drawCells(); say(msg, true);
        return false;
      });
    }, function (e) {
      x.ai_status = "error"; x.ai_error = "Network problem. Try again."; drawCells(); say(x.ai_error + " (" + ((e && e.message) || "") + ")", true);
      return false;
    });
  }
  function next() {
    if (!queue.length) return drawCells();
    if ((TS.copies || []).some(function (x) { return stateOf(x) === "working"; })) return;
    var id = queue.shift();
    run(id).then(function (ok) { if (!ok) { queue = []; drawCells(); } });
  }
  // Reads the answer of the Edge Function: { ok, data } on success, { ok: false, msg } with a readable message otherwise.
  function callFn(body) {
    return sb.functions.invoke(FN, { body: body }).then(function (r) {
      if (!r.error && r.data && r.data.ok) return { ok: true, data: r.data };
      var ctx = r.error && r.error.context, parse = ctx && typeof ctx.json === "function" ? ctx.json().catch(function () { return {}; }) : Promise.resolve(r.data || {});
      return parse.then(function (b) {
        return { ok: false, msg: b.error ? errText(b.error, b.detail) : fnProblem(r.error, ctx, b) };
      });
    }, function (e) { return { ok: false, msg: "Network problem. Try again. (" + ((e && e.message) || "") + ")" }; });
  }
  // Reads the AI columns of this test again and redraws only the AI cells, so nothing typed in the table is lost.
  function refreshAi() {
    return sb.from("ras_copies").select("*").eq("test_id", TS.copiesOf).then(function (r) {
      if (r.error) return;
      (r.data || []).forEach(function (n) {
        var x = copyOf(n.id);
        if (!x) return;
        ["ai_status", "ai_error", "ai_marks", "ai_data", "ai_at", "ai_batch", "ai_tokens_in", "ai_tokens_out", "lang"].forEach(function (k) { x[k] = n[k]; });
      });
      drawCells();
    });
  }
  function setLang(sel) {
    var x = copyOf(sel.dataset.aiLang), v = sel.value;
    if (!x) return;
    sb.from("ras_copies").update({ lang: v }).eq("id", x.id).then(function (r) {
      if (r.error) { sel.value = x.lang || ""; return say(/lang/.test(r.error.message || "") ? "Run update28.sql once in Supabase (SQL Editor), then choose the language again." : "The language could not be saved (" + r.error.message + ").", true); }
      x.lang = v;
    });
  }
  // ---- measuring grid ----
  // The AI must say where marks, ticks and notes go. It reads positions far better from a labelled grid, so before
  // a copy is sent, every page is drawn with a light blue grid (y lines every 50, x lines every 100, on a 0 to 1000
  // scale) and that version is uploaded as grid/<test>/<student>/<time>.pdf. The student's own file is not changed.
  var prep = null, pdfjsLoading = null;
  function pdfJs() {
    pdfjsLoading = pdfjsLoading || import("./pdfjs.min.js").then(function (m) { m.GlobalWorkerOptions.workerSrc = "pdfjs.worker.min.js"; return m; });
    pdfjsLoading.catch(function () { pdfjsLoading = null; });
    return pdfjsLoading;
  }
  function drawGrid(c) {
    var g = c.getContext("2d"), W = c.width, H = c.height, f = Math.round(W / 62), i, v, t;
    g.lineWidth = 1; g.font = "600 " + f + "px Arial, sans-serif"; g.textBaseline = "middle";
    function tag(text, x, y, align) {
      var w = g.measureText(text).width + 6, left = align === "r" ? x - w : align === "c" ? x - w / 2 : x;
      g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(left, y - f * 0.62, w, f * 1.24);
      g.fillStyle = "#0b57d0"; g.fillText(text, left + 3, y + 1);
    }
    for (i = 1; i < 20; i++) {
      v = i * 50; t = Math.round(v / 1000 * H) + 0.5;
      g.strokeStyle = i % 2 ? "rgba(11,87,208,.28)" : "rgba(11,87,208,.5)";
      g.beginPath(); g.moveTo(0, t); g.lineTo(W, t); g.stroke();
      tag(String(v), 1, t, "l"); tag(String(v), W - 1, t, "r");
    }
    for (i = 1; i < 10; i++) {
      v = i * 100; t = Math.round(v / 1000 * W) + 0.5;
      g.strokeStyle = "rgba(11,87,208,.4)";
      g.beginPath(); g.moveTo(t, 0); g.lineTo(t, H); g.stroke();
      tag(String(v), t, f * 0.7, "c"); tag(String(v), t, H - f * 0.7, "c");
    }
  }
  // Resolves with the storage path of the gridded copy, or "" when it could not be made (the check then runs
  // on the original file and positions are less exact).
  function makeGrid(x) {
    if (x._grid) return Promise.resolve(x._grid);
    return Promise.all([pdfJs(), pdfLib(), sb.storage.from("ras").createSignedUrl(x.file_path, 600)]).then(function (r) {
      var J = r[0], L = r[1];
      if (r[2].error || !r[2].data) throw new Error("no url");
      return fetch(r[2].data.signedUrl).then(function (f) { if (!f.ok) throw new Error("no file"); return f.arrayBuffer(); }).then(function (buf) {
        return Promise.all([J.getDocument({ data: buf }).promise, L.PDFDocument.create()]);
      }).then(function (d) {
        var src = d[0], out = d[1], chain = Promise.resolve();
        for (var n = 1; n <= src.numPages; n++) (function (n) {
          chain = chain.then(function () { return src.getPage(n); }).then(function (pg) {
            var base = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 1100 / base.width }), c = document.createElement("canvas");
            c.width = Math.round(vp.width); c.height = Math.round(vp.height);
            var ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
            return pg.render({ canvasContext: ctx, viewport: vp, canvas: c }).promise.then(function () {
              drawGrid(c);
              return new Promise(function (ok) { c.toBlob(function (b) { b.arrayBuffer().then(ok); }, "image/jpeg", 0.72); });
            }).then(function (jpg) { return out.embedJpg(jpg); }).then(function (img) {
              out.addPage([base.width, base.height]).drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });
            });
          });
        })(n);
        return chain.then(function () { return out.save(); });
      }).then(function (bytes) {
        var path = "grid/" + x.test_id + "/" + x.student_id + "/" + Date.now() + ".pdf";
        return sb.storage.from("ras").upload(path, new Blob([bytes], { type: "application/pdf" }), { contentType: "application/pdf", upsert: false }).then(function (u) {
          if (u.error) throw new Error(u.error.message);
          x._grid = path; return path;
        });
      });
    }).catch(function () { return ""; });
  }
  // Batch: all unchecked copies of the test go to Claude as one Message Batch.
  function sendBatch() {
    var t = test(), list = pending();
    if (!t || !list.length || busy) return;
    if (!hasKey(t)) return say(errText("NO_MODEL_ANSWER"), true);
    if (!t.paper_path) return say(errText("NO_PAPER"), true);
    if (!window.confirm("Send " + list.length + " copies to the AI batch?\n\nThe drafts usually arrive within a few hours, at most 24 hours. Each copy uses Claude API credit (about half of the normal price). You can close this page after sending.")) return;
    busy = "send"; prep = { done: 0, all: Math.min(300, list.length) }; drawCells();
    var part = list.slice(0, 300), grids = {}, chain = Promise.resolve();
    part.forEach(function (x) {
      chain = chain.then(function () { return makeGrid(x); }).then(function (g) { if (g) grids[x.id] = g; prep.done++; drawCells(); });
    });
    chain.then(function () { prep = null; drawCells(); return callFn({ action: "batch_start", copy_ids: part.map(function (x) { return x.id; }), grids: grids }); }).then(function (r) {
      busy = false;
      if (!r.ok) { drawCells(); return say("The batch was NOT sent: " + r.msg, true); }
      if (!r.data.count) { drawCells(); return say("Nothing was sent: these copies are already checked or already in a batch.", true); }
      say(r.data.count + " copies sent to the AI batch. The drafts usually arrive within a few hours, at most 24 hours." + (list.length > 300 ? " Press the button again for the remaining copies." : ""));
      refreshAi().then(autoSync);
    });
  }
  var lastSync = 0;
  function syncBatch(quiet) {
    if (!inBatch().length || busy) return;
    lastSync = Date.now(); busy = "sync"; drawCells();
    callFn({ action: "batch_sync", test_id: TS.copiesOf }).then(function (r) {
      busy = false;
      if (!r.ok) { drawCells(); if (!quiet) say(r.msg, true); return; }
      var d = r.data;
      if (d.finished || d.failed) say(d.finished + " drafts are ready for review" + (d.failed ? ", " + d.failed + " failed (see the AI check column)" : "") + (d.waiting ? ", " + d.waiting + " still in the batch." : "."));
      else if (!quiet) say("Claude is still processing the batch (" + d.waiting + " copies). Nothing to collect yet.");
      refreshAi();
    });
  }
  // While copies wait in a batch and this view is open, ask for the results every 2 minutes.
  var syncTimer = null;
  function autoSync() {
    if (syncTimer || !inBatch().length) return;
    syncTimer = setInterval(function () {
      if (!TS.copiesOf || !document.querySelector("td.c-ai") || !inBatch().length) { clearInterval(syncTimer); syncTimer = null; return; }
      syncBatch(true);
    }, 120000);
  }
  // While a copy is being checked, read the AI columns of this test every 8 seconds.
  function watch() {
    if (poll) return;
    poll = setInterval(function () {
      if (!TS.copiesOf || !document.querySelector("td.c-ai")) { clearInterval(poll); poll = null; queue = []; return; }
      sb.from("ras_copies").select("*").eq("test_id", TS.copiesOf).then(function (r) {
        if (r.error) return;
        (r.data || []).forEach(function (n) {
          var x = copyOf(n.id);
          if (!x) return;
          ["ai_status", "ai_error", "ai_marks", "ai_data", "ai_at", "ai_tokens_in", "ai_tokens_out"].forEach(function (k) { x[k] = n[k]; });
        });
        drawCells();
        var working = (TS.copies || []).some(function (x) { return stateOf(x) === "working"; });
        if (!working && queue.length) next();
        else if (!working) { clearInterval(poll); poll = null; }
      });
    }, 8000);
  }

  // ---- review panel ----
  function costText(x) {
    var d = x.ai_data || {}, p = PRICE[d.model], tin = x.ai_tokens_in || 0, tout = x.ai_tokens_out || 0;
    if (!tin && !tout) return "";
    var u = d.usage, usd = !p ? 0 : u ? ((u.fresh + u.cache_write * (d.batch ? 2 : 1.25) + u.cache_read * 0.05) * p[0] + u.out * p[1]) / 1e6 * (d.batch ? 0.5 : 1)
      : (tin * p[0] + tout * p[1]) / 1e6 * (d.batch ? 0.5 : 1);
    return "Tokens read " + tin.toLocaleString("en-IN") + ", written " + tout.toLocaleString("en-IN") + (u && u.cache_read ? " (" + u.cache_read.toLocaleString("en-IN") + " read from cache)" : "") + (p ? " · API cost of this copy about $" + usd.toFixed(2) : "") + " · " + esc(d.model || "") + (d.batch ? " · batch" : "");
  }
  function closePanel() { openId = null; var p = $("ai-panel"); if (p) p.innerHTML = ""; }
  var RATE = [["context", "Context"], ["introduction", "Introduction"], ["presentation", "Presentation"], ["language", "Language & flow"], ["conclusion", "Conclusion"]];
  function review(id) {
    var x = copyOf(id), t = test(), p = $("ai-panel");
    if (!x || !t || !p || !x.ai_data) return;
    openId = x.id;
    var d = x.ai_data, st = (TS.stu || {})[x.student_id] || {}, approved = x.ai_status === "approved";
    var list = function (a) { return (a || []).join("\n"); }, rt = d.ratings || {};
    var rows = (d.questions || []).map(function (q, i) {
      return '<tr data-q="' + i + '"><td><b>' + esc(q.no) + '</b></td><td class="ai-m"><input class="ai-marks" type="number" min="0" step="0.25" max="' + q.max_marks + '" value="' + q.marks + '" aria-label="Marks of question ' + esc(q.no) + '"> / ' + q.max_marks
        + '</td><td><input class="ai-note" maxlength="200" value="' + esc(q.note || "") + '" aria-label="Note on the copy for question ' + esc(q.no) + '">'
        + (q.feedback ? '<textarea class="ai-fb" rows="2" aria-label="Feedback of question ' + esc(q.no) + '">' + esc(q.feedback) + "</textarea>" : "") + "</td></tr>";
    }).join("");
    p.innerHTML = '<div class="panel ai-review"><h2>AI evaluation: ' + esc(st.name || "Student") + (approved ? ' <span class="live">Approved</span>' : ' <span class="hid">Draft, not visible to the student</span>') + "</h2>"
      + '<p class="hint" style="margin:0 0 10px">Read the draft with the copy open (Download copy on the student\'s line). Change any mark or text, then press Approve. Approving writes the marks, ticks and notes on the student\'s copy in red, fills the cover table and the Examiner\'s Comments page, and uploads it as the checked copy. The student sees it when the Result of this test is switched to Shown.</p>'
      + (d.unreadable ? '<p class="hint bad"><b>Could not be read:</b> ' + esc(d.unreadable) + "</p>" : "")
      + '<div class="scroll"><table class="ai-q"><thead><tr><th>Q.</th><th>Marks</th><th>Short note written on the copy below the answer</th></tr></thead><tbody>' + rows + "</tbody></table></div>"
      + '<p class="ai-total">Total: <b id="ai-sum"></b> / ' + (t.max_marks || "—") + "</p>"
      + '<div class="fields"><label>Negative points (one per line)<textarea id="ai-neg" rows="5">' + esc(list(d.negative || d.improvements)) + "</textarea></label>"
      + '<label>Positive points (one per line)<textarea id="ai-pos" rows="5">' + esc(list(d.positive || d.strengths)) + "</textarea></label>"
      + '<label class="full">Most important improvement (one line)<input id="ai-key" maxlength="250" value="' + esc(d.key_improvement || "") + '"></label>'
      + '<label class="full">Remark box on the cover (one short line)<input id="ai-remark" maxlength="200" value="' + esc(d.remark || "") + '"></label>'
      + '<div class="full ai-rate"><span>Rating out of 5:</span>' + RATE.map(function (r) { return "<label>" + r[1] + '<input type="number" min="0" max="5" step="0.5" id="ai-r-' + r[0] + '" value="' + (rt[r[0]] === undefined ? "" : rt[r[0]]) + '"></label>'; }).join("") + "</div>"
      + '<label class="full">Overall feedback<textarea id="ai-overall" rows="3">' + esc(d.overall_feedback || "") + "</textarea></label></div>"
      + '<p class="hint" style="margin:10px 0">' + costText(x) + "</p>"
      + '<div class="savebar plain"><button class="btn" type="button" id="ai-approve">' + (approved ? "Save changes and rebuild the checked copy" : "Approve and save") + '</button> <button class="btn line" type="button" id="ai-redo">Check again with AI</button> <button class="btn line" type="button" id="ai-close">Close</button></div></div>';
    sum();
    p.scrollIntoView({ block: "start", behavior: "smooth" });
  }
  function sum() {
    var s = 0;
    Array.prototype.forEach.call(document.querySelectorAll(".ai-marks"), function (i) { s += Number(i.value) || 0; });
    if ($("ai-sum")) $("ai-sum").textContent = num(s);
    return num(s);
  }
  // Reads the edited draft. Positions given by the AI are kept as they are; only marks and texts can be edited here.
  function collect(x) {
    var d = x.ai_data, bad = "";
    var qs = (d.questions || []).map(function (q, i) {
      var tr = document.querySelector('.ai-q tr[data-q="' + i + '"]'), m = Number(tr.querySelector(".ai-marks").value), o = {};
      if (tr.querySelector(".ai-marks").value.trim() === "" || isNaN(m) || m < 0 || m > q.max_marks) bad = bad || "Marks of question " + q.no + " must be between 0 and " + q.max_marks + ".";
      Object.keys(q).forEach(function (k) { o[k] = q[k]; });
      o.marks = num(m); o.note = tr.querySelector(".ai-note").value.trim(); o.feedback = tr.querySelector(".ai-fb") ? tr.querySelector(".ai-fb").value.trim() : "";
      return o;
    });
    var lines = function (id) { return $(id).value.split("\n").map(function (v) { return v.trim(); }).filter(Boolean); }, out = {}, rt = {};
    Object.keys(d).forEach(function (k) { out[k] = d[k]; });
    RATE.forEach(function (r) {
      var v = $("ai-r-" + r[0]).value.trim(), n = Number(v);
      if (v !== "" && (isNaN(n) || n < 0 || n > 5)) bad = bad || "Each rating must be between 0 and 5.";
      if (v !== "") rt[r[0]] = n;
    });
    delete out.strengths; delete out.improvements;
    out.questions = qs; out.negative = lines("ai-neg"); out.positive = lines("ai-pos"); out.key_improvement = $("ai-key").value.trim();
    out.remark = $("ai-remark").value.trim(); out.ratings = rt; out.overall_feedback = $("ai-overall").value.trim();
    return { bad: bad, data: out };
  }

  // ---- evaluation report (PDF) ----
  // The report is drawn on a canvas so that the browser shapes the Hindi text correctly, then each page
  // is placed in a PDF as an image. The student's own copy follows the report pages.
  var PW = 1240, PH = 1754, MX = 84, FONT = '"Inter","Noto Sans Devanagari","Nirmala UI","Mangal",sans-serif';
  function wrap(ctx, text, width) {
    var out = [];
    String(text || "").split("\n").forEach(function (para) {
      var line = "";
      para.split(/\s+/).filter(Boolean).forEach(function (w) {
        var tryLine = line ? line + " " + w : w;
        if (ctx.measureText(tryLine).width <= width) { line = tryLine; return; }
        if (line) out.push(line);
        while (ctx.measureText(w).width > width && w.length > 1) {
          var k = w.length - 1;
          while (k > 1 && ctx.measureText(w.slice(0, k)).width > width) k--;
          out.push(w.slice(0, k)); w = w.slice(k);
        }
        line = w;
      });
      out.push(line);
    });
    return out;
  }
  function buildPages(info, data) {
    var pages = [], ctx, y;
    function page() {
      var c = document.createElement("canvas"); c.width = PW; c.height = PH; ctx = c.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, PW, PH);
      ctx.fillStyle = "#0b1f4b"; ctx.fillRect(0, 0, PW, 120);
      ctx.fillStyle = "#fff"; ctx.textBaseline = "alphabetic"; ctx.font = "700 40px " + FONT; ctx.fillText("Quality Education", MX, 62);
      ctx.font = "500 24px " + FONT; ctx.fillText("Evaluation Report · RAS Mains Test Series", MX, 98);
      ctx.fillStyle = "#f97316"; ctx.fillRect(0, 120, PW, 6);
      pages.push(c); y = 176;
    }
    function need(h) { if (y + h > PH - 90) page(); }
    function heading(t) { need(90); y += 18; ctx.fillStyle = "#0b1f4b"; ctx.font = "700 30px " + FONT; ctx.fillText(t, MX, y); ctx.fillStyle = "#f97316"; ctx.fillRect(MX, y + 12, 70, 4); y += 50; }
    function para(t, x, w, size, color, weight) {
      ctx.font = (weight || 400) + " " + size + "px " + FONT;
      var lh = Math.round(size * 1.6);
      wrap(ctx, t, w).forEach(function (l) { need(lh); ctx.font = (weight || 400) + " " + size + "px " + FONT; ctx.fillStyle = color || "#1f2937"; ctx.fillText(l, x, y); y += lh; });
    }
    page();
    ctx.fillStyle = "#1f2937"; ctx.font = "700 34px " + FONT; ctx.fillText(info.student, MX, y); y += 42;
    ctx.font = "400 24px " + FONT; ctx.fillStyle = "#4b5563";
    ctx.fillText(info.test, MX, y); y += 34;
    ctx.fillText((info.pack ? info.pack + " · " : "") + info.date, MX, y); y += 30;
    // Marks box
    ctx.fillStyle = "#fff7ed"; ctx.fillRect(MX, y, PW - 2 * MX, 110); ctx.strokeStyle = "#fdba74"; ctx.lineWidth = 2; ctx.strokeRect(MX, y, PW - 2 * MX, 110);
    ctx.fillStyle = "#9a3412"; ctx.font = "600 24px " + FONT; ctx.fillText("Marks obtained", MX + 30, y + 46);
    ctx.fillStyle = "#0b1f4b"; ctx.font = "800 52px " + FONT; ctx.fillText(info.total + (info.max ? " / " + info.max : ""), MX + 30, y + 96);
    y += 150;
    heading("Question-wise details");
    var cQ = MX, cM = MX + 110, cF = MX + 300, wF = PW - MX - cF;
    data.questions.forEach(function (q) {
      ctx.font = "400 24px " + FONT;
      var lines = wrap(ctx, q.feedback || "—", wF), h = Math.max(lines.length * 38, 44) + 26;
      if (y + Math.min(h, 200) > PH - 90) page();
      ctx.strokeStyle = "#e5e7eb"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(MX, y - 30); ctx.lineTo(PW - MX, y - 30); ctx.stroke();
      ctx.fillStyle = "#0b1f4b"; ctx.font = "700 26px " + FONT; ctx.fillText("Q. " + q.no, cQ, y);
      ctx.fillStyle = "#c2410c"; ctx.fillText(q.marks + " / " + q.max_marks, cM, y);
      lines.forEach(function (l) { need(38); ctx.font = "400 24px " + FONT; ctx.fillStyle = "#1f2937"; ctx.fillText(l, cF, y); y += 38; });
      y += 30;
    });
    if (data.overall_feedback) { heading("Overall feedback"); para(data.overall_feedback, MX, PW - 2 * MX, 25); }
    [["Positive points", data.positive || data.strengths], ["Negative points", data.negative || data.improvements], ["Most important improvement", data.key_improvement ? [data.key_improvement] : []]].forEach(function (s) {
      if (!s[1] || !s[1].length) return;
      heading(s[0]);
      s[1].forEach(function (li) { need(42); ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.arc(MX + 10, y - 9, 6, 0, 6.3); ctx.fill(); para(li, MX + 34, PW - 2 * MX - 34, 25); y += 6; });
    });
    pages.forEach(function (c, i) {
      var k = c.getContext("2d"); k.fillStyle = "#6b7280"; k.font = "400 20px " + FONT;
      k.fillText("Quality Education · qualityeducation.in", MX, PH - 44);
      var t = "Page " + (i + 1) + " of " + pages.length; k.fillText(t, PW - MX - k.measureText(t).width, PH - 44);
    });
    return pages;
  }
  var libLoading = null;
  function pdfLib() {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    libLoading = libLoading || new Promise(function (ok, no) {
      var s = document.createElement("script"); s.src = "pdf-lib.min.js"; s.onload = function () { ok(window.PDFLib); };
      s.onerror = function () { libLoading = null; no({ message: "pdf-lib.min.js could not be loaded. Upload that file to the website and refresh." }); };
      document.head.appendChild(s);
    });
    return libLoading;
  }
  function canvasJpeg(c) {
    return new Promise(function (ok) { c.toBlob(function (b) { b.arrayBuffer().then(ok); }, "image/jpeg", 0.9); });
  }
  // A piece of Hindi text as a transparent PNG, so that the browser shapes the letters. Sizes are in PDF points.
  function textPng(text, widthPt, sizePt, weight, color) {
    var K = 3, c = document.createElement("canvas"), ctx = c.getContext("2d"), font = (weight || 500) + " " + (sizePt * K) + "px " + FONT;
    ctx.font = font;
    var lines = wrap(ctx, text, widthPt * K), lh = Math.round(sizePt * K * 1.45), w = 0;
    lines.forEach(function (l) { w = Math.max(w, ctx.measureText(l).width); });
    c.width = Math.max(4, Math.ceil(w) + 4); c.height = Math.max(4, lines.length * lh + 6);
    ctx = c.getContext("2d"); ctx.font = font; ctx.fillStyle = color || "#d01414"; ctx.textBaseline = "top";
    lines.forEach(function (l, i) { ctx.fillText(l, 2, i * lh + 3); });
    return new Promise(function (ok) { c.toBlob(function (b) { b.arrayBuffer().then(function (buf) { ok({ buf: buf, w: c.width / K, h: c.height / K }); }); }, "image/png"); });
  }
  // Writes the evaluation on the pages of the student's copy: marks in a circle, ticks, a short note under each
  // answer, the cover table and the Examiner's Comments page. Positions come from the AI as x, y from 0 to 1000
  // (left to right, top to bottom). Anything without a usable position is simply not drawn; the detail pages
  // added at the end always carry the full evaluation. Returns how many items were drawn.
  function annotate(L, doc, data, total) {
    var pages = doc.getPages(), RED = L.rgb(0.82, 0.08, 0.08), drawn = 0, jobs = Promise.resolve();
    return doc.embedFont(L.StandardFonts.HelveticaBold).then(function (bold) {
      // A spot on a page in PDF points, or null when the page or the position is missing or the page is rotated.
      function spot(pageNo, x, y) {
        var pg = pages[Number(pageNo) - 1];
        if (!pg || (!x && !y) || (pg.getRotation().angle % 360) !== 0) return null;
        var sz = pg.getSize();
        return { pg: pg, x: Math.min(sz.width - 6, Math.max(6, x / 1000 * sz.width)), y: Math.min(sz.height - 6, Math.max(6, sz.height - y / 1000 * sz.height)), w: sz.width, h: sz.height };
      }
      function label(p, text, size, center) {
        var w = bold.widthOfTextAtSize(text, size);
        p.pg.drawText(text, { x: center ? p.x - w / 2 : p.x, y: p.y - size * 0.35, size: size, font: bold, color: RED });
        drawn++;
        return w;
      }
      // plate: a white plate is drawn behind the text so that it stays readable on ruled lines and near handwriting.
      function hindi(p, text, widthPt, size, weight, plate) {
        if (!text) return;
        jobs = jobs.then(function () { return textPng(text, Math.max(60, Math.min(widthPt, p.w - p.x - 12)), size, weight); }).then(function (img) {
          return doc.embedPng(img.buf).then(function (png) {
            var y = Math.max(4, p.y - img.h);
            if (plate) p.pg.drawRectangle({ x: p.x - 3, y: y - 2, width: img.w + 6, height: img.h + 4, color: L.rgb(1, 1, 1), opacity: 0.9, borderColor: RED, borderWidth: 0.5, borderOpacity: 0.6 });
            p.pg.drawImage(png, { x: p.x, y: y, width: img.w, height: img.h }); drawn++;
          });
        });
      }
      (data.questions || []).forEach(function (q) {
        // Marks of a question: always in the right margin, level with the printed question, on a white plate.
        // Questions that are not attempted get their 0 there too.
        var m = spot(q.page, 930, q.mark_y), text = q.marks + "/" + q.max_marks;
        if (m && q.mark_y) {
          var s = Math.max(10, m.w / 46), w = bold.widthOfTextAtSize(text, s);
          m.x = m.w - w / 2 - 16;
          m.pg.drawEllipse({ x: m.x, y: m.y, xScale: w / 2 + 8, yScale: s * 1.0, color: L.rgb(1, 1, 1), opacity: 0.92, borderColor: RED, borderWidth: 1.6 });
          label(m, text, s, true);
        }
        (q.ticks || []).forEach(function (k) {
          var p = spot(k.page, k.x, k.y);
          if (!p) return;
          var u = p.w / 60;
          p.pg.drawLine({ start: { x: p.x - u * 0.55, y: p.y }, end: { x: p.x - u * 0.1, y: p.y - u * 0.55 }, thickness: 1.8, color: RED });
          p.pg.drawLine({ start: { x: p.x - u * 0.1, y: p.y - u * 0.55 }, end: { x: p.x + u * 0.8, y: p.y + u * 0.75 }, thickness: 1.8, color: RED });
          drawn++;
        });
        var n = spot(q.note_page || q.page, q.note_x, q.note_y);
        if (n) hindi(n, q.note, n.w * 0.66, Math.max(8, n.w / 66), 600, true);
      });
      // Cover page: marks in the "Obt." column, the total, the ratings and the Remark box.
      var cv = data.cover || {};
      if (cv.page) {
        // New drafts give two anchor cells for each block of the table (first and last question of the block);
        // the rows between them are spaced evenly, which keeps every mark in its own row.
        var qs = data.questions || [], idx = function (no) { for (var i = 0; i < qs.length; i++) if (String(qs[i].no).trim() === String(no).trim()) return i; return -1; };
        (cv.columns || []).forEach(function (c) {
          var a = idx(c.first_no), z = idx(c.last_no);
          if (a < 0 || z < a || !c.first_y || !c.last_y) return;
          for (var i = a; i <= z; i++) {
            var f = z === a ? 0 : (i - a) / (z - a), p = spot(cv.page, c.first_x + (c.last_x - c.first_x) * f, c.first_y + (c.last_y - c.first_y) * f);
            if (p) label(p, String(qs[i].marks), Math.max(7.5, p.w / 66), true);
          }
        });
        (cv.cells || []).forEach(function (c) {
          var q = (data.questions || []).filter(function (v) { return String(v.no).trim() === String(c.no).trim(); })[0], p = q && spot(cv.page, c.x, c.y);
          if (p) label(p, String(q.marks), Math.max(7, p.w / 70), true);
        });
        var tp = spot(cv.page, cv.total_x, cv.total_y);
        if (tp) label(tp, String(total), Math.max(9, tp.w / 50), true);
        (cv.rating_cells || []).forEach(function (c) {
          var v = (data.ratings || {})[String(c.key).toLowerCase()], p = v === undefined ? null : spot(cv.page, c.x, c.y);
          if (p) label(p, v + "/5", Math.max(7, p.w / 70), true);
        });
        var rp = spot(cv.page, cv.remark_x, cv.remark_y);
        if (rp) {
          var units = {}, order = [];
          (data.questions || []).forEach(function (q) { if (!q.unit) return; if (!units[q.unit]) { units[q.unit] = [0, 0]; order.push(q.unit); } units[q.unit][0] += q.marks; units[q.unit][1] += q.max_marks; });
          var lines = order.map(function (u) { return u + ": " + num(units[u][0]) + "/" + num(units[u][1]); });
          if (data.remark) lines.push(data.remark);
          hindi(rp, lines.join("\n"), rp.w * 0.19, Math.max(6, rp.w / 92), 600);
        }
      }
      // Examiner's Comments page: numbered negative and positive points.
      var cm = data.comments || {};
      if (cm.page) {
        var numbered = function (a) { return (a || []).map(function (t, i) { return (i + 1) + ". " + t; }).join("\n\n"); };
        var np = spot(cm.page, cm.neg_x, cm.neg_y), pp = spot(cm.page, cm.pos_x, cm.pos_y);
        if (np) hindi(np, numbered(data.negative) + (data.key_improvement ? "\n\n" + (data.language === "en" ? "Most important improvement: " : "सबसे ज़रूरी सुधार: ") + data.key_improvement : ""), np.w * 0.36, Math.max(7, np.w / 78), 500);
        if (pp) hindi(pp, numbered(data.positive), pp.w * 0.34, Math.max(7, pp.w / 78), 500);
      }
      return jobs.then(function () { return drawn; });
    });
  }
  // Returns { blob, merged, drawn }. merged is false when the student's PDF could not be opened: then the file
  // has the evaluation pages only. Otherwise the copy comes first, written on, and the detail pages follow it.
  function buildPdf(info, data, copyPath) {
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('400 24px "Noto Sans Devanagari"', "क"), document.fonts.load('700 24px "Inter"')]).catch(function () {}) : Promise.resolve();
    return Promise.all([pdfLib(), fontsReady]).then(function (r) {
      var L = r[0], reportPages = buildPages(info, data), drawn = 0;
      function addReport(doc) {
        var chain = Promise.resolve();
        reportPages.forEach(function (c) {
          chain = chain.then(function () { return canvasJpeg(c); }).then(function (buf) { return doc.embedJpg(buf); }).then(function (img) {
            doc.addPage([595.28, 841.89]).drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 });
          });
        });
        return chain;
      }
      return sb.storage.from("ras").createSignedUrl(copyPath, 600).then(function (u) {
        if (u.error || !u.data) throw new Error("no url");
        return fetch(u.data.signedUrl).then(function (f) { if (!f.ok) throw new Error("no file"); return f.arrayBuffer(); });
      }).then(function (buf) { return L.PDFDocument.load(buf, { ignoreEncryption: true }); }).then(function (doc) {
        return annotate(L, doc, data, info.total).then(function (n) { drawn = n; return doc; }, function () { return doc; });
      }).then(function (doc) { return { doc: doc, merged: true }; }, function () {
        return L.PDFDocument.create().then(function (doc) { return { doc: doc, merged: false }; });
      }).then(function (o) {
        o.doc.setTitle("Checked copy - " + info.student + " - " + info.test);
        // The detail pages are added only when the student's PDF could not be opened (then they are the whole result).
        return (o.merged ? Promise.resolve() : addReport(o.doc)).then(function () { return o.doc.save(); }).then(function (bytes) {
          return { blob: new Blob([bytes], { type: "application/pdf" }), merged: o.merged, drawn: drawn };
        });
      });
    });
  }
  function approve() {
    var x = copyOf(openId), t = test();
    if (!x || !t || busy) return;
    var c = collect(x), total = sum(), st = (TS.stu || {})[x.student_id] || {}, btn = $("ai-approve");
    if (c.bad) return A.flash(c.bad, true);
    if (t.max_marks && total > t.max_marks) return A.flash("The total (" + total + ") is more than the maximum marks of the test (" + t.max_marks + ").", true);
    busy = true; btn.disabled = true; btn.textContent = "Building the checked copy…";
    var info = { student: st.name || "Student", test: t.title, pack: (A.tsPack() || {}).title || "", total: total, max: t.max_marks || 0,
      date: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) };
    var path = "checked/" + t.id + "/" + x.student_id + "/" + Date.now() + ".pdf", merged = true, drawn = 0;
    buildPdf(info, c.data, x.file_path).then(function (r) {
      merged = r.merged; drawn = r.drawn;
      return sb.storage.from("ras").upload(path, r.blob, { contentType: "application/pdf", upsert: false });
    }).then(function (u) {
      if (u.error) throw { message: "The checked copy could not be uploaded (" + u.error.message + ")" };
      return sb.from("ras_copies").update({ marks: total, remark: c.data.overall_feedback.slice(0, 300), checked_path: path, checked_at: new Date().toISOString(),
        ai_status: "approved", ai_marks: total, ai_data: c.data }).eq("id", x.id);
    }).then(function (r) {
      if (r.error) throw r.error;
      busy = false; openId = null;
      A.flash("Approved for " + info.student + ": " + total + " marks saved and the checked copy uploaded."
        + (!merged ? " The student's PDF could not be opened, so the checked copy has the evaluation pages only."
          : drawn ? " " + drawn + " marks, ticks and notes were written on the copy. Open the checked copy once to see that they sit in the right places."
          : " Nothing could be written on the pages of this copy because this draft has no positions. Press Check again with AI to get a draft with positions."));
      A.reload();
    }).catch(function (e) { busy = false; btn.disabled = false; btn.textContent = "Approve and save"; A.flash((e && e.message) || "Could not approve. Try again.", true); });
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("button");
    if (!t || !document.querySelector("td.c-ai")) return;
    if (t.dataset.aiRun) return void run(Number(t.dataset.aiRun));
    if (t.dataset.aiReview) return review(t.dataset.aiReview);
    if (t.id === "ai-all") {
      var list = pending();
      if (!list.length) return;
      if (!window.confirm("Start AI checking for " + list.length + " copies?\n\nThey are checked one after another (1 to 3 minutes each) and each one uses Claude API credit. Keep this page open until the queue is finished.")) return;
      queue = list.map(function (x) { return x.id; });
      return next();
    }
    if (t.id === "ai-stop") { queue = []; return drawCells(); }
    if (t.id === "ai-batch") return sendBatch();
    if (t.id === "ai-sync") return syncBatch(false);
    if (t.id === "ai-close") return closePanel();
    if (t.id === "ai-approve") return approve();
    if (t.id === "ai-redo") {
      var x = copyOf(openId);
      if (x && window.confirm("Check this copy again with AI? The present draft and your changes to it are replaced. This uses API credit again.")) run(x.id);
    }
  });
  document.addEventListener("input", function (e) { if (e.target.classList && e.target.classList.contains("ai-marks")) sum(); });
  document.addEventListener("change", function (e) { if (e.target.dataset && e.target.dataset.aiLang) setLang(e.target); });

  setInterval(tick, 1000);
  window.QEAi = {
    draw: function () {
      drawCells();
      if (openId && copyOf(openId) && $("ai-panel") && !$("ai-panel").innerHTML) review(openId);
      if ((TS.copies || []).some(function (x) { return stateOf(x) === "working"; })) watch();
      // Copies waiting in a batch: ask for the results when the view opens, at most once in two minutes.
      if (inBatch().length && Date.now() - lastSync > 120000) syncBatch(true);
      autoSync();
    },
    _buildPdf: buildPdf,
    _makeGrid: makeGrid
  };
  if (document.querySelector("td.c-ai")) window.QEAi.draw();
})();
