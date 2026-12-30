// Home page aur "View All" page dono mein kaam aane wala code:
// website ka text, course / test / book ke card, reels aur video chalana.
(function () {
  var Q = window.QE, esc = Q.esc;
  var icon = Q.icon = function (n) { return '<svg class="i"><use href="#i-' + n + '"/></svg>'; };

  Q.SET = {};        // settings table ki saari values
  Q.onHome = false;  // home page par true (app.js set karta hai)
  Q.LIMIT = 8;       // home page par ek line mein kitne item, uske baad "View All"

  Q.loadSettings = function (rows) {
    (rows || []).forEach(function (row) { Q.SET[row.k] = row.v; });
    Q.setExams(Q.SET.exams);
    AD.pixel((Q.SET.meta_pixel || "").trim());
  };

  // ---------------- Ads: Meta Pixel and the own count of visitors who come from an ad link ----------------
  // Meta Pixel: the id is typed in Admin > Settings; while it is empty nothing of Meta is loaded.
  // Visit count: a link with utm_source (…/ras-mains?utm_source=meta&utm_campaign=ras-mains), or with the click id that
  // Meta or Google add to an ad link, is counted once per visitor, campaign and day (Admin > Ad Report). SQL: update48.sql
  var AD = Q.ad = { on: false, wait: [] };
  function adGet(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function adSet(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  AD.pixel = function (id) {
    if (AD.on || !/^[0-9]{8,20}$/.test(id)) return;
    AD.on = true;
    /* eslint-disable */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    /* eslint-enable */
    window.fbq("init", id);
    window.fbq("track", "PageView");
    AD.wait.forEach(function (w) { window.fbq("track", w[0], w[1]); });
    AD.wait = [];
  };
  // A standard Meta event (CompleteRegistration, InitiateCheckout, Purchase, Lead). Without a pixel it does nothing.
  AD.track = function (name, data) {
    if (AD.on && window.fbq) window.fbq("track", name, data || {});
    else if (AD.wait.length < 20) AD.wait.push([name, data || {}]);
  };
  // The random id of this browser, used only to count a visitor once. It holds no personal data.
  AD.vid = function () {
    var v = adGet("qe_vid");
    if (!/^[A-Za-z0-9]{12,40}$/.test(v)) {
      v = "";
      for (var i = 0; i < 20; i++) v += "abcdefghijklmnopqrstuvwxyz0123456789".charAt(Math.floor(Math.random() * 36));
      adSet("qe_vid", v);
    }
    return v;
  };
  // After a login or a new profile: the ad visits of this browser are tied to the student, so the report can count
  // profiles and purchases that came from an ad.
  AD.claim = function () {
    if (adGet("qe_ad") !== "1" || !Q.stu || !Q.stu.sb) return;
    Q.stu.sb.rpc("ad_claim", { p_vid: AD.vid() }).then(function (r) { if (!r.error) adSet("qe_ad", ""); }, function () {});
  };
  (function () {
    var qs;
    try { qs = new URLSearchParams(location.search); } catch (e) { return; }
    var src = (qs.get("utm_source") || "").trim().toLowerCase(), med = (qs.get("utm_medium") || "").trim(), camp = (qs.get("utm_campaign") || "").trim();
    // An ad link without utm words still carries the click id of the ad platform.
    if (!src && qs.get("fbclid")) { src = "meta"; med = med || "click-id"; }
    if (!src && qs.get("gclid")) { src = "google"; med = med || "click-id"; }
    if (!/^[a-z0-9_.-]{1,40}$/.test(src)) return;
    var page = (location.pathname.split("/").pop() || "home").replace(/\.html$/, "") || "home";
    // Runs after the other scripts of the page, so that a logged-in student is known.
    setTimeout(function () {
      var client = (Q.stu && Q.stu.sb) || Q.sb;
      if (!client) return;
      adSet("qe_ad", "1");
      var ua = navigator.userAgent || "";
      var device = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ? "tablet" : /Mobi|Android|iPhone|iPod/i.test(ua) ? "mobile" : "desktop";
      var row = { p_vid: AD.vid(), p_source: src, p_medium: med.slice(0, 40), p_campaign: camp.slice(0, 80), p_page: page.slice(0, 40) };
      // ad_hit (update49.sql) also keeps the device; before that file is run the older ad_visit is used.
      client.rpc("ad_hit", Object.assign({ p_device: device }, row)).then(function (r) {
        if (r && r.error) client.rpc("ad_visit", row).then(function () {}, function () {});
      }, function () {});
    }, 0);
  })();

  // Website ka text: admin mein badla ho to wo, warna default (shared.js ki list se).
  var T = Q.T = function (key) { return (Q.SET["t_" + key] || "").trim() || Q.TEXT[key] || ""; };
  Q.applyTexts = function () {
    document.querySelectorAll("[data-t]").forEach(function (el) { el.textContent = T(el.dataset.t); });
    applyLogo(Q.safeLink(Q.SET.logo_url), Q.SET.logo_only === "1");
    try { localStorage.setItem("qe_logo", JSON.stringify([Q.safeLink(Q.SET.logo_url), Q.SET.logo_only === "1"])); } catch (e) {}
  };

  // Logo (admin > Settings se). Header mein QE wale nishaan ki jagah lagta hai, aur browser tab ke icon mein bhi.
  var markHtml = null;
  function applyLogo(url, only) {
    document.querySelectorAll("header .brand").forEach(function (brand) {
      var mark = brand.querySelector(".brand-mark");
      if (!mark) return;
      if (markHtml === null) markHtml = mark.innerHTML;
      mark.classList.toggle("has-logo", !!url);
      brand.classList.toggle("logo-only", !!url && only);
      if (url) {
        var img = mark.querySelector("img");
        if (!img) { mark.innerHTML = '<img alt="">'; img = mark.firstChild; }
        if (img.getAttribute("src") !== url) img.src = url;
        img.alt = only ? T("brand_name") : "";
      } else if (mark.querySelector("img")) {
        mark.innerHTML = markHtml;
      }
    });
    var icon = document.querySelector('link[rel="icon"]');
    if (url) {
      if (!icon) { icon = document.createElement("link"); icon.rel = "icon"; document.head.appendChild(icon); }
      icon.href = url;
    } else if (icon) { icon.remove(); }
  }
  // Pichhli baar ka logo turant dikha dete hain, taaki page khulte hi purana nishaan na jhalke.
  try { var saved = JSON.parse(localStorage.getItem("qe_logo") || "null"); if (saved && saved[0]) applyLogo(Q.safeLink(saved[0]), !!saved[1]); } catch (e) {}

  // Har tarah ki list ki jaankari. "type" wahi hai jo all.html?type=... mein aata hai.
  Q.TYPES = {
    courses: { kind: "course", interest: "Video Course", eyebrow: "courses_eyebrow", title: "courses_title" },
    tests: { kind: "test", interest: "Test Series", eyebrow: "tests_eyebrow", title: "tests_title" },
    books: { kind: "book", interest: "Book", eyebrow: "books_eyebrow", title: "books_title" },
    reels: { eyebrow: "faculty_eyebrow", title: "faculty_title" }
  };

  // Enquiry ka link: home page par form bhar kar wahin le jata hai, doosre page se home ke form par.
  Q.enqAttrs = function (exam, interest, msg) {
    if (Q.onHome) return 'href="#contact" data-enq data-exam="' + esc(exam) + '" data-int="' + esc(interest) + '" data-msg="' + esc(msg) + '"';
    return 'href="/?exam=' + encodeURIComponent(exam) + "&amp;int=" + encodeURIComponent(interest) + "&amp;msg=" + encodeURIComponent(msg) + '#contact"';
  };

  function grad(s) {
    var n = 0; s = String(s);
    for (var i = 0; i < s.length; i++) n += s.charCodeAt(i);
    return "g" + (n % 4);
  }

  Q.cardHtml = function (x, interest) {
    var price;
    if (x.is_free) price = '<span class="price" style="color:var(--emerald)">Free</span>';
    else if (x.price > 0) price = '<span class="price">' + Q.inr(x.price) + (x.mrp > x.price ? "<s>" + Q.inr(x.mrp) + "</s>" : "") + "</span>";
    else price = '<span class="price"><small>' + esc(T("fee_note")) + "</small></span>";
    var tag = x.tag || (x.is_free ? "Free" : "");
    var meta = String(x.meta || "").split("·").map(function (m) { return m.trim(); }).filter(Boolean)
      .map(function (m) { return "<b>" + esc(m) + "</b>"; }).join("");
    var embed = Q.embedUrl(x.video_url), photo = Q.safeLink(x.image_url), buy = Q.safeLink(x.buy_url), isBook = interest === "Book";
    // Thumbnail ho to wahi dikhti hai (poori, 16:9). Na ho to exam ke naam wala rangeen design, usi size mein.
    var top = photo
      ? '<div class="c-img has-img"><img src="' + esc(photo) + '" alt="" loading="lazy"></div>'
      : '<div class="c-img ' + grad(x.exam) + '">' + esc(x.exam === "Other" ? "QE" : x.exam) + "</div>";
    // A book card shows its cover in the upright shape of a book, so the whole cover is seen.
    return '<article class="course' + (isBook ? " bookcard" : "") + '" data-exam="' + esc(x.exam) + '">' + top + '<div class="c-body">'
      + (tag ? '<span class="c-tag ' + (x.is_free ? "free" : "") + '">' + esc(tag) + "</span>" : "")
      + "<h3>" + esc(x.title) + "</h3><p>" + esc(x.descr) + "</p>"
      + (meta ? '<div class="c-meta">' + meta + "</div>" : "")
      + '<div class="c-foot">' + price + '<span class="btns">'
      + (embed ? '<button class="btn line sm" type="button" data-embed="' + esc(embed) + '">' + esc(T("btn_demo")) + "</button>" : "")
      // Buy Now ka link bhara ho to button seedha us page par le jata hai; warna enquiry form khulta hai.
      + (buy ? '<a class="btn sm" href="' + esc(buy) + '" target="_blank" rel="noopener">' + esc(T("btn_buy")) + "</a>"
        : '<a class="btn sm" ' + Q.enqAttrs(x.exam, interest, (isBook ? "I want to order " : "I would like more information about ") + x.title + ".") + ">"
          + esc(T(isBook ? "btn_order" : "btn_enquire")) + "</a>")
      + "</span></div></div></article>";
  };

  // RAS Mains Test Series package card. On the home page the whole card is a link to ras-mains.html;
  // on that page (full) it also shows the features list and the Buy Now button (handled in ras.js: login first).
  Q.rasCardHtml = function (x, full) {
    var validDay = x.valid_till ? new Date(x.valid_till + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
    var price = x.free ? '<span class="price free">' + esc(T("ras_free_price")) + "</span>" : x.price > 0 ? '<span class="price">' + Q.inr(x.price) + (x.mrp > x.price ? "<s>" + Q.inr(x.mrp) + "</s>" : "") + "</span>"
      : '<span class="price"><small>' + esc(T("fee_note")) + "</small></span>";
    var meta = String(x.meta || "").split("·").map(function (m) { return m.trim(); }).filter(Boolean)
      .map(function (m) { return "<b>" + esc(m) + "</b>"; }).join("");
    var photo = Q.safeLink(x.image_url);
    var feats = full ? String(x.features || "").split("\n").map(function (f) { return f.trim(); }).filter(Boolean) : [];
    var top = photo ? '<div class="c-img has-img"><img src="' + esc(photo) + '" alt="" loading="lazy"></div>' : '<div class="c-img g2 ras-img">RAS Mains</div>';
    var body = top + '<div class="c-body">' + (x.tag ? '<span class="c-tag">' + esc(x.tag) + "</span>" : "")
      + "<h3>" + esc(x.title) + "</h3>" + (x.descr ? "<p>" + esc(x.descr) + "</p>" : full ? "" : "<p></p>")
      + (meta ? '<div class="c-meta">' + meta + "</div>" : "")
      + (x.valid_days > 0 && !x.expired ? '<p class="ras-valid">' + esc(T("ras_valid_days")) + " " + esc(x.valid_days) + " " + esc(T("ras_days")) + "</p>" : "")
      + (validDay ? '<p class="ras-valid' + (x.expired ? " over" : "") + '">' + esc(T(x.expired ? "ras_expired" : "ras_valid")) + " " + esc(validDay) + "</p>" : "")
      // Offline packages with centres: the cities, and a click shows every centre with its address.
      + (full && x.centres && x.centres.length ? '<button type="button" class="ras-cen" data-ras-centres="' + esc(x.id) + '"><span>' + esc(T("ras_cen_line")) + " <b>"
          + esc(x.centres.map(function (c) { return c.city; }).filter(function (c, i, a) { return c && a.indexOf(c) === i; }).join(", ")) + "</b></span><small>" + esc(T("ras_cen_view")) + "</small></button>" : "")
      + (feats.length ? '<ul class="ras-feat">' + feats.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" : "")
      + '<div class="c-foot">' + price + '<span class="btns' + (full && T("ras_peek") ? " three" : "") + '">'
      // View Content: the tests of the package can be looked at before buying (everything stays locked).
      + (full && T("ras_peek") ? '<a class="btn sm line ras-peek" data-ras-peek="' + esc(x.id) + '" href="ras-content?p=' + encodeURIComponent(x.id) + '&view=1">' + esc(T("ras_peek")) + "</a>" : "")
      + (!full ? '<span class="btn sm">' + esc(T("ras_view")) + "</span>"
        : x.expired ? '<span class="ras-over">' + esc(T("ras_closed")) + "</span>"
        // A free package has one button; it uses the same login and "already mine" handling as Buy Now.
        : x.free ? '<button class="btn sm" type="button" data-ras-buy="' + esc(x.id) + '">' + esc(T("ras_free_btn")) + "</button>"
        : (T("ras_offer_btn") ? '<button class="btn sm line" type="button" data-ras-offer="' + esc(x.id) + '">' + esc(T("ras_offer_btn")) + "</button>" : "")
          + '<button class="btn sm" type="button" data-ras-buy="' + esc(x.id) + '">' + esc(T("ras_buy")) + "</button>")
      + "</span></div></div>";
    return full ? '<article class="course ras-card">' + body + "</article>" : '<a class="course ras-card" href="ras-mains">' + body + "</a>";
  };

  Q.reelHtml = function (r, i) {
    var info = Q.videoInfo(r.url), link = Q.safeLink(r.url);
    var thumb = Q.safeLink(r.image_url) || (info ? info.thumb : "");
    var inner = (thumb ? '<img class="r-img" src="' + esc(thumb) + '" alt="" loading="lazy">' : "")
      + '<span class="play">' + icon("play") + "</span><h3>" + esc(r.title) + "</h3><p>" + esc(r.subtitle) + "</p>";
    var cls = "reel g" + (i % 4) + (thumb ? " has-img" : "");
    if (info) return '<div class="' + cls + '" role="button" tabindex="0" data-kind="' + info.type + '" data-embed="' + esc(info.embed) + '">' + inner + "</div>";
    if (link) return '<a class="' + cls + '" href="' + esc(link) + '" target="_blank" rel="noopener">' + inner + "</a>";
    return "";
  };

  Q.fmtDate = function (iso) {
    var d = new Date(iso);
    return isNaN(d) ? "" : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };

  // Blog post ka card (home page ki line aur blog page dono mein).
  Q.postCard = function (p) {
    var photo = Q.safeLink(p.image_url);
    return '<a class="course post" href="blog?id=' + encodeURIComponent(p.id) + '">'
      + (photo ? '<div class="c-img has-img"><img src="' + esc(photo) + '" alt="" loading="lazy"></div>' : '<div class="c-img g2">' + esc(T("blog_title")) + "</div>")
      + '<div class="c-body"><span class="c-date">' + esc(Q.fmtDate(p.created_at)) + "</span><h3>" + esc(p.title) + "</h3><p>" + esc(p.summary) + "</p>"
      + '<div class="c-foot"><span class="read">' + esc(T("blog_read")) + " " + icon("arrow") + "</span></div></div></a>";
  };

  // Blog ka likha hua text ko surakshit HTML mein badalta hai. Chalne wali cheezein:
  // khaali line = naya paragraph, "## " = heading, "- " = bullet, **mota**, aur link apne aap.
  Q.richText = function (text) {
    var inline = function (s) {
      return esc(s)
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
    };
    return String(text || "").replace(/\r/g, "").split(/\n\s*\n/).map(function (block) {
      var lines = block.split("\n").filter(function (l) { return l.trim() !== ""; });
      if (!lines.length) return "";
      if (/^#{1,3}\s+/.test(lines[0]) && lines.length === 1) return "<h2>" + inline(lines[0].replace(/^#{1,3}\s+/, "")) + "</h2>";
      if (lines.every(function (l) { return /^\s*[-•]\s+/.test(l); })) return "<ul>" + lines.map(function (l) { return "<li>" + inline(l.replace(/^\s*[-•]\s+/, "")) + "</li>"; }).join("") + "</ul>";
      return "<p>" + lines.map(inline).join("<br>") + "</p>";
    }).join("");
  };

  // Line ke aakhir mein "View All" wala card.
  Q.moreHtml = function (type, cls) {
    return '<a class="more-card ' + (cls || "") + '" href="all?type=' + type + '"><span>' + icon("arrow") + "</span>" + esc(T("view_all")) + "</a>";
  };

  /* ---------- reel usi box mein chalti hai; ek samay mein ek hi ---------- */
  var playing = null, playingHtml = "";
  var stopReel = Q.stopReel = function () {
    if (!playing) return;
    playing.classList.remove("playing");
    playing.innerHTML = playingHtml;
    playing = null;
  };
  function playReel(card) {
    stopReel();
    playing = card; playingHtml = card.innerHTML;
    var ig = card.dataset.kind === "ig", f = document.createElement("iframe");
    f.title = "Video";
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    f.src = card.dataset.embed + (ig ? "" : "?autoplay=1&playsinline=1&rel=0");
    if (ig) {
      // Instagram ka player 326px se chhota nahi banta, isliye use box ke hisaab se chhota karke dikhate hain.
      var w = card.clientWidth, h = card.clientHeight, k = Math.min(1, w / 326);
      f.style.cssText = "width:" + (w / k) + "px;height:" + (h / k) + "px;transform:scale(" + k + ");transform-origin:0 0";
    }
    card.classList.add("playing");
    card.innerHTML = '<button class="r-close" type="button" aria-label="Close video">✕</button>';
    card.appendChild(f);
  }

  /* ---------- video popup (course ka Watch Demo) ---------- */
  var dlg = document.getElementById("vid"), frame = dlg && dlg.querySelector("iframe");
  if (dlg) {
    dlg.querySelector("button").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", function () { frame.src = "about:blank"; });
  }

  document.addEventListener("click", function (e) {
    var rl = e.target.closest(".reel[data-embed]");
    if (rl) {
      if (e.target.closest(".r-close")) stopReel();
      else if (!rl.classList.contains("playing")) playReel(rl);
      return;
    }
    var v = e.target.closest("[data-embed]");
    if (v && dlg) {
      dlg.classList.toggle("tall", v.dataset.embed.indexOf("instagram.com") > -1);
      frame.src = v.dataset.embed;
      dlg.showModal();
    }
  });
  document.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(".reel[data-embed]:not(.playing)")) {
      e.preventDefault(); playReel(e.target);
    }
  });
  // Thumbnail load na ho paye to tooti hui photo ki jagah rangeen design dikhta hai.
  document.addEventListener("error", function (e) {
    var t = e.target;
    if (!t.classList || !t.classList.contains("r-img")) return;
    var c = t.closest(".reel");
    if (c) c.classList.remove("has-img");
    t.remove();
  }, true);
})();
