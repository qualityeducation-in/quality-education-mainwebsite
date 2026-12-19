// File viewer of the website: private PDFs and images open on this page, so the address bar always shows the website.
// The page that opens it stores the file in sessionStorage under "qe-view":
//   {p: path of a private file, who: "s" student or "a" admin}  or  {u: address of a public file of the website storage}.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var stage = $("stage"), pages = $("pages"), msg = $("msg");
  var job = null;
  try { job = JSON.parse(sessionStorage.getItem("qe-view") || "null"); } catch (err) { job = null; }

  function say(text, retry) {
    msg.hidden = false;
    msg.innerHTML = "<div>" + (retry === undefined ? '<div class="sp"></div>' : "") + "<span></span>" + (retry ? '<br><button type="button" id="v-retry">Try again</button>' : "") + "</div>";
    msg.querySelector("span").textContent = text;
    if (retry) $("v-retry").addEventListener("click", function () { location.reload(); });
  }
  function goBack() { if (history.length > 1) history.back(); else window.close(); }
  $("v-back").addEventListener("click", goBack);
  // Text and pictures of the file cannot be selected, dragged or opened through the right-click menu.
  ["contextmenu", "selectstart", "dragstart", "copy"].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });

  var KINDS = [[/^tests\/\d+\/paper-/, "Test Paper"], [/^tests\/\d+\/key-/, "Answer Key"], [/^tests\/\d+\/schedule-/, "Schedule"], [/^tests\/\d+\/model-/, "Model Answer"],
    [/^checked\//, "Checked Copy"], [/^copies\//, "Answer Copy"], [/^grid\//, "Answer Copy"]];
  function kindOf(path) { for (var i = 0; i < KINDS.length; i++) if (KINDS[i][0].test(path)) return KINDS[i][1]; return "File"; }

  // A public file is accepted only from the storage of this website.
  var pubBase = window.QE && window.QE.url ? String(window.QE.url).replace(/\/+$/, "") + "/storage/v1/object/public/" : "";
  var isPub = !!(job && typeof job.u === "string" && pubBase && job.u.indexOf(pubBase) === 0);
  if (isPub) job.p = job.u.slice(pubBase.length).split("?")[0];
  if (!job || typeof job.p !== "string" || !job.p || !window.QE || !window.supabase) {
    return say("This file link is no longer open. Please go back and open the file again.", false);
  }
  var title = kindOf(job.p);
  if (isPub) {
    // Public files carry their name: "docs/papers/1766000000000-RAS-Pre-2023.pdf" is shown as "RAS Pre 2023".
    var nm = "";
    try { nm = decodeURIComponent(job.p.split("/").pop()).replace(/\.[A-Za-z0-9]{2,5}$/, "").replace(/^\d{6,}-/, "").replace(/[-_]+/g, " ").trim(); } catch (err) { nm = ""; }
    title = nm || "Document";
  }
  $("v-title").textContent = title;
  document.title = title + " · Quality Education";

  // The same login as the page that opened the viewer: student pages and the admin panel keep separate logins.
  var sb = job.who === "a"
    ? window.supabase.createClient(window.QE.url, window.QE.key)
    : window.supabase.createClient(window.QE.url, window.QE.key, { auth: { storageKey: "qe-student-auth" } });

  var blob = null, zoom = 1, doc = null, sizes = [], seen = null, drawn = {};
  var ext = (job.p.split(".").pop() || "").toLowerCase();

  function download() {
    if (!blob) return;
    var a = document.createElement("a"), url = URL.createObjectURL(blob);
    a.href = url; a.download = title.replace(/\s+/g, "-") + "." + (ext || "pdf");
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  $("v-dl").addEventListener("click", download);

  function boxWidth() { return Math.min(pages.clientWidth - 16, 964) * zoom; }
  function layout() {
    var w = boxWidth();
    pages.style.width = zoom > 1 ? (w + 16) + "px" : "";
    pages.style.maxWidth = zoom > 1 ? "none" : "";
    Array.prototype.forEach.call(pages.children, function (b, i) { b.style.width = w + "px"; b.style.height = (w * sizes[i]) + "px"; });
  }
  function clearPage(i) {
    var b = pages.children[i]; if (!b || !drawn[i]) return;
    drawn[i] = 0; var c = b.querySelector("canvas"); if (c) { c.width = 0; c.height = 0; c.remove(); }
    b.querySelector(".n").hidden = false;
  }
  function drawPage(i) {
    var b = pages.children[i], stamp = (drawn[i] = (drawn[i] || 0) + 1);
    doc.getPage(i + 1).then(function (page) {
      if (drawn[i] !== stamp) return;
      var base = page.getViewport({ scale: 1 }), cssW = boxWidth();
      // Sharp on phone screens, but never more than about 6 million pixels per page.
      var scale = cssW / base.width * Math.min(window.devicePixelRatio || 1, 2.5);
      scale = Math.min(scale, Math.sqrt(6e6 / (base.width * base.height)));
      var vp = page.getViewport({ scale: scale }), c = document.createElement("canvas");
      c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
      return page.render({ canvasContext: c.getContext("2d"), canvas: c, viewport: vp }).promise.then(function () {
        if (drawn[i] !== stamp) { c.width = 0; return; }
        var old = b.querySelector("canvas"); if (old) { old.width = 0; old.remove(); }
        b.appendChild(c); b.querySelector(".n").hidden = true;
      });
    }).catch(function () {});
  }
  function watch() {
    if (seen) seen.disconnect();
    seen = new IntersectionObserver(function (list) {
      list.forEach(function (en) {
        var i = Number(en.target.dataset.i);
        if (en.isIntersecting) { if (!drawn[i]) drawPage(i); } else clearPage(i);
      });
    }, { root: stage, rootMargin: "150% 0px 150% 0px" });
    Array.prototype.forEach.call(pages.children, function (b) { seen.observe(b); });
  }
  function setZoom(z) {
    var mid = (stage.scrollTop + stage.clientHeight / 2) / Math.max(1, stage.scrollHeight);
    zoom = Math.max(1, Math.min(3, z));
    $("v-out").disabled = zoom <= 1; $("v-in").disabled = zoom >= 3;
    layout();
    stage.scrollTop = mid * stage.scrollHeight - stage.clientHeight / 2;
    Object.keys(drawn).forEach(function (k) { if (drawn[k]) drawPage(Number(k)); });
  }
  $("v-in").addEventListener("click", function () { setZoom(zoom + 0.5); });
  $("v-out").addEventListener("click", function () { setZoom(zoom - 0.5); });
  var rs = null;
  window.addEventListener("resize", function () { clearTimeout(rs); rs = setTimeout(function () { if (sizes.length) setZoom(zoom); }, 200); });
  stage.addEventListener("scroll", function () {
    if (!sizes.length) return;
    var y = stage.scrollTop + stage.clientHeight / 3, n = 1;
    for (var i = 0; i < pages.children.length; i++) { if (pages.children[i].offsetTop <= y) n = i + 1; else break; }
    $("v-pg").textContent = n + " / " + sizes.length;
  }, { passive: true });

  function showImage() {
    var img = new Image(), url = URL.createObjectURL(blob);
    img.onload = function () {
      sizes = [img.naturalHeight / img.naturalWidth];
      pages.innerHTML = '<div class="pg-box" data-i="0"></div>'; pages.firstChild.appendChild(img);
      layout(); msg.hidden = true; $("v-in").disabled = false;
    };
    img.onerror = function () { say("This file cannot be shown here. Use the Download button to open it.", false); };
    img.src = url;
    setZoom = function (z) { zoom = Math.max(1, Math.min(3, z)); $("v-out").disabled = zoom <= 1; $("v-in").disabled = zoom >= 3; layout(); };
  }
  function showPdf(buf) {
    return import("./pdfjs.min.js").then(function (lib) {
      lib.GlobalWorkerOptions.workerSrc = "pdfjs.worker.min.js";
      return lib.getDocument({ data: buf }).promise;
    }).then(function (d) {
      doc = d;
      // Page shapes are read first, so that the page boxes have the right size before they are drawn.
      var jobs = [];
      for (var i = 1; i <= d.numPages; i++) jobs.push(d.getPage(i).then(function (p) { var v = p.getViewport({ scale: 1 }); return v.height / v.width; }));
      return Promise.all(jobs);
    }).then(function (list) {
      sizes = list;
      pages.innerHTML = list.map(function (x, i) { return '<div class="pg-box" data-i="' + i + '"><span class="n">' + (i + 1) + "</span></div>"; }).join("");
      layout(); watch(); msg.hidden = true;
      $("v-pg").textContent = "1 / " + list.length; $("v-in").disabled = false;
    });
  }

  say("Opening the file…");
  (isPub ? fetch(job.u) : sb.storage.from("ras").createSignedUrl(job.p, 600).then(function (r) {
    if (r.error || !r.data || !r.data.signedUrl) throw new Error("denied");
    return fetch(r.data.signedUrl);
  })).then(function (res) {
    if (!res.ok) throw new Error("missing");
    return res.blob();
  }).then(function (b) {
    var pdf = ext === "pdf" || /pdf/i.test(b.type);
    blob = pdf ? new Blob([b], { type: "application/pdf" }) : b;
    $("v-dl").disabled = false;
    if (!pdf) return showImage();
    return blob.arrayBuffer().then(showPdf).catch(function () {
      say("This phone or browser cannot show the file on the page. Use the Download button at the top to open it.", false);
    });
  }).catch(function (err) {
    say(err && err.message === "denied" ? "This file could not be opened. Please log in again and open it from the test." : "This file could not be loaded. Please check the internet connection and try again.", true);
  });
})();
