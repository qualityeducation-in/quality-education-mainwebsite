// Home page (index.html) ka code. Card, reels aur text ka common code cards.js mein hai.
(function () {
  var Q = window.QE, sb = Q.sb, esc = Q.esc, T = Q.T, icon = Q.icon;
  var $ = function (id) { return document.getElementById(id); };
  Q.onHome = true;

  var ITEMS = [], REELS = [], courseFilter = "";

  function buildExams() {
    $("strip").innerHTML = [0, 1, 2, 3].map(function () {
      return Q.EXAMS.filter(function (e) { return e !== "Other"; }).map(function (e) { return "<span>" + esc(e) + "</span>"; }).join("");
    }).join("");
    var sel = $("f-exam"), cur = sel.value;
    sel.innerHTML = Q.EXAMS.map(function (e) { return "<option>" + esc(e) + "</option>"; }).join("");
    if (cur) sel.value = cur;
  }

  $("year").textContent = new Date().getFullYear();
  buildExams();

  /* ---------- menu, enquiry buttons, filter ---------- */
  var nav = $("nav"), menuBtn = $("menu-btn");
  menuBtn.addEventListener("click", function () { menuBtn.setAttribute("aria-expanded", nav.classList.toggle("open")); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) nav.classList.remove("open"); });

  function fillForm(exam, interest, msg) {
    $("f-exam").value = exam;
    if (!$("f-exam").value) $("f-exam").value = "Other";
    if (Q.INTERESTS.indexOf(interest) > -1) $("f-interest").value = interest;
    $("f-msg").value = String(msg || "").slice(0, 500);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-enq]");
    if (b) fillForm(b.dataset.exam, b.dataset.int, b.dataset.msg);
    var c = e.target.closest("#course-chips [data-f]");
    if (c) { courseFilter = c.dataset.f; renderCourses(); }
  });

  /* ---------- side mein khiskne wali line (slider) ke teer ---------- */
  var sliders = [].map.call(document.querySelectorAll(".slider"), function (s) {
    var track = s.querySelector(".grid3, .reels"), prev = s.querySelector(".s-prev"), next = s.querySelector(".s-next");
    var update = function () {
      prev.hidden = track.scrollLeft <= 4;
      next.hidden = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    };
    var move = function (dir) {
      track.scrollBy({ left: dir * Math.max(280, track.clientWidth * 0.8), behavior: "smooth" });
      setTimeout(update, 250); setTimeout(update, 700); // scroll khatam hone ke baad teer sahi dikhein
    };
    prev.addEventListener("click", function () { move(-1); });
    next.addEventListener("click", function () { move(1); });
    track.addEventListener("scroll", update, { passive: true });
    return { track: track, update: update };
  });
  function updateSliders() { sliders.forEach(function (s) { s.update(); }); }
  window.addEventListener("resize", updateSliders);
  window.addEventListener("load", updateSliders);

  /* ---------- hero: app ke screenshots ka ghoomta hua curve ---------- */
  // Beech wala phone bada aur aage, dono taraf ke phone peeche aur tirchhe. 1 se 9 ke kram mein apne aap ghoomta hai.
  var shots = (function () {
    var cf = $("cf"), phones = [].slice.call(cf.querySelectorAll(".ph")), n = phones.length;
    var dots = $("cf-dots"), cap = $("cf-cap"), cur = 0, timer = null, held = false;
    var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    dots.innerHTML = phones.map(function (p, i) { return '<button type="button" data-go="' + i + '" aria-label="Screen ' + (i + 1) + '"></button>'; }).join("");

    function layout() {
      var small = window.innerWidth < 700; // phone par 3 phone, bade screen par 5
      var step = small ? 78 : 98, show = small ? 1 : 2; // beech se kitni door, aur dono taraf kitne phone dikhein
      phones.forEach(function (p, i) {
        var d = i - cur;
        if (d > n / 2) d -= n;
        if (d < -n / 2) d += n;
        var a = Math.abs(d), on = a <= show;
        p.style.transform = "translateX(" + (d * step) + "px) translateZ(" + (-a * 95) + "px) rotateY(" + (-d * 15) + "deg)";
        p.style.zIndex = 20 - a;
        p.style.opacity = on ? 1 : 0;
        p.style.pointerEvents = on ? "auto" : "none";
        p.classList.toggle("on", d === 0);
      });
      dots.querySelectorAll("button").forEach(function (b, i) { b.setAttribute("aria-current", i === cur); });
      cap.textContent = T(phones[cur].dataset.cap) || phones[cur].dataset.default;
    }
    function next() {
      clearTimeout(timer);
      if (still || held || document.hidden) return;
      // Video wala phone beech mein ho to use poora chalne ka samay milta hai.
      timer = setTimeout(function () { go(cur + 1); }, phones[cur].querySelector("video") ? 9000 : 2600);
    }
    function go(i) { cur = (i % n + n) % n; layout(); next(); }

    cf.addEventListener("click", function (e) { var p = e.target.closest(".ph"); if (p) go(phones.indexOf(p)); });
    dots.addEventListener("click", function (e) { var b = e.target.closest("[data-go]"); if (b) go(Number(b.dataset.go)); });
    var stage = cf.parentNode;
    stage.addEventListener("mouseenter", function () { held = true; clearTimeout(timer); });
    stage.addEventListener("mouseleave", function () { held = false; next(); });
    document.addEventListener("visibilitychange", next);
    window.addEventListener("resize", layout);

    // Ungli se side mein khiskane par agla / pichhla phone.
    var x0 = null;
    cf.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    cf.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 30) go(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });

    // Kuch phone video ko apne aap nahi chalate; ek baar koshish kar lete hain.
    var v = cf.querySelector("video");
    if (v) { v.muted = true; var pl = v.play(); if (pl && pl.catch) pl.catch(function () {}); }

    go(0);
    return { refresh: layout };
  })();

  /* ---------- rendering ---------- */
  var note = function (t) { return '<p class="load-note">' + t + "</p>"; };
  var ofKind = function (k) { return ITEMS.filter(function (x) { return x.kind === k; }); };

  // Pehle 8 item ek line mein, zyada hon to aakhir mein "View All" card aur upar "View All" link.
  function fillLine(gridId, type, rows, emptyText, moreCls) {
    var t = Q.TYPES[type], more = rows.length > Q.LIMIT;
    var grid = $(gridId);
    grid.innerHTML = rows.length
      ? rows.slice(0, Q.LIMIT).map(function (x) { return Q.cardHtml(x, t.interest); }).join("") + (more ? Q.moreHtml(type, moreCls) : "")
      : (emptyText ? note(emptyText) : "");
    grid.scrollLeft = 0;
    $(type + "-all").hidden = !more;
  }

  function renderCourses() {
    var courses = ofKind("course");
    // Filter ke button usi kram mein jis kram mein exams ki list hai.
    var exams = courses.map(function (c) { return c.exam; }).filter(function (e, i, a) { return a.indexOf(e) === i; });
    exams.sort(function (a, b) {
      var ia = Q.EXAMS.indexOf(a), ib = Q.EXAMS.indexOf(b);
      return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
    });
    if (exams.indexOf(courseFilter) < 0) courseFilter = "";
    $("course-chips").innerHTML = exams.length > 1
      ? '<button class="chip" type="button" aria-pressed="' + (courseFilter === "") + '" data-f="">' + esc(T("chip_all")) + "</button>" + exams.map(function (e) {
        return '<button class="chip" type="button" aria-pressed="' + (courseFilter === e) + '" data-f="' + esc(e) + '">' + esc(e) + "</button>";
      }).join("") : "";
    var shown = courses.filter(function (c) { return !courseFilter || c.exam === courseFilter; });
    fillLine("course-grid", "courses", shown, "New courses are coming soon. Send an enquiry for details.");
    // "View All" usi exam ki list khole jo abhi chuni hui hai.
    var href = "all.html?type=courses" + (courseFilter ? "&exam=" + encodeURIComponent(courseFilter) : "");
    $("courses-all").href = href;
    var card = $("course-grid").querySelector(".more-card");
    if (card) card.href = href;
    updateSliders();
  }

  // Books section: upar ka banner (Settings se) aur neeche books ki list (admin > Books se).
  var hasBanner = false, hasBooks = false;
  function showBooks() {
    $("book-banner").hidden = !hasBanner;
    $("book-list-title").hidden = !(hasBanner && hasBooks);
    $("books").hidden = !hasBanner && !hasBooks;
  }

  function renderItems() {
    renderCourses();
    fillLine("test-grid", "tests", ofKind("test"), "New test series are coming soon.", "on-dark");
    var books = ofKind("book");
    fillLine("book-grid", "books", books, "");
    hasBooks = books.length > 0;
    showBooks();
    updateSliders();
  }

  function renderReels() {
    Q.stopReel();
    var html = REELS.slice(0, Q.LIMIT).map(Q.reelHtml).join("");
    var more = REELS.length > Q.LIMIT;
    $("reel-grid").innerHTML = html + (html && more ? Q.moreHtml("reels", "tall") : "");
    $("reels-all").hidden = !more;
    $("faculty").hidden = !html;
    updateSliders();
  }

  function renderBlog(posts) {
    $("blog-grid").innerHTML = posts.map(Q.postCard).join("");
    $("blog").hidden = !posts.length;
    updateSliders();
  }

  var AVATAR_M = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="#DCE6FF"/><path d="M7 66c1-16 11-24.500 25-24.500S56 50 57 66z" fill="#1F3A8A"/><path d="M27 36h10v7a5 5 0 0 1-10 0z" fill="#E3AE86"/><circle cx="32" cy="27" r="11.500" fill="#F4C9A3"/><path d="M20.200 27.500C18.800 17.500 25 11.500 32.500 11.500c7.500 0 13 5.500 11.300 15.500-2.300-4.500-5.300-6.500-9.800-6.500-5.500 0-9.800 2.500-13.800 7z" fill="#262A3B"/></svg>';
  var AVATAR_F = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="#FFE3EC"/><path d="M16 31c0-13 7-20 16-20s16 7 16 20v21H16z" fill="#3B2A2E"/><path d="M7 66c1-16 11-24.500 25-24.500S56 50 57 66z" fill="#D9416B"/><path d="M27 37h10v6.500a5 5 0 0 1-10 0z" fill="#E3AE86"/><circle cx="32" cy="28" r="11" fill="#F4C9A3"/><path d="M20.800 29c-.800-9 4.700-14 11.200-14 6.500 0 12 5 11.200 14-3-4-6.500-6-11.200-6-4.700 0-8.200 2-11.200 6z" fill="#3B2A2E"/></svg>';

  // Students ka feedback. Sirf wahi dikhta hai jise admin ne publish kiya hai.
  function renderTestimonials(rows) {
    $("testi-grid").innerHTML = rows.map(function (t) {
      var photo = Q.safeLink(t.image_url), stars = Math.max(1, Math.min(5, Number(t.rating) || 5));
      var pic = photo ? '<img src="' + esc(photo) + '" alt="" loading="lazy">' : (t.gender === "female" ? AVATAR_F : AVATAR_M);
      return '<article class="course testi"><div class="stars" aria-label="' + stars + ' out of 5">' + "★★★★★".slice(0, stars) + "<span>" + "★★★★★".slice(stars) + "</span></div>"
        + "<blockquote>" + esc(t.message) + '</blockquote><div class="who"><div class="ava pic">' + pic + "</div><div><b>" + esc(t.name) + "</b>"
        + (t.detail ? "<small>" + esc(t.detail) + "</small>" : "") + "</div></div></article>";
    }).join("");
    $("testimonials").hidden = false;
    updateSliders();
  }

  /* ---------- feedback form (popup) ---------- */
  (function () {
    var dlg = $("fb"), form = $("fb-form"), status = $("fb-status"), btn = $("fb-btn");
    var say = function (text, ok) { status.textContent = text; status.className = "msg " + (ok ? "ok" : "err"); };
    $("fb-open").addEventListener("click", function () { say("", true); dlg.showModal(); });
    $("fb-close").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = $("fb-name").value.trim(), text = $("fb-msg").value.trim();
      if (name.length < 2) return say("Please enter your name.");
      if (text.length < 20) return say("Please write at least a couple of sentences (20 characters or more).");
      var done = "Thank you! Your feedback has been submitted. It will appear on the website after review.";
      if ($("fb-web").value) { form.reset(); return say(done, true); } // honeypot
      var sent = 0;
      try { sent = Number(localStorage.getItem("qe_fb_day") === new Date().toDateString() ? localStorage.getItem("qe_fb_n") : 0) || 0; } catch (x) {}
      if (sent >= 3) return say("You have already submitted feedback today. Thank you!");
      if (!sb) return say("Your feedback could not be sent. Please try again later.");
      btn.disabled = true;
      sb.from("testimonials").insert({
        name: name.slice(0, 60), detail: $("fb-detail").value.trim().slice(0, 80), gender: $("fb-gender").value === "female" ? "female" : "male",
        rating: Number($("fb-rating").value) || 5, message: text.slice(0, 600)
      }).then(function (r) {
        if (r.error) return say("Your feedback could not be sent. Please try again later.");
        try { localStorage.setItem("qe_fb_day", new Date().toDateString()); localStorage.setItem("qe_fb_n", sent + 1); } catch (x) {}
        form.reset(); say(done, true);
      }).catch(function () { say("Your feedback could not be sent. Please check your internet connection and try again."); })
        .then(function () { btn.disabled = false; });
    });
  })();

  function renderResults(rows) {
    $("result-grid").innerHTML = rows.map(function (r, i) {
      // Photo ho to wahi; na ho to admin mein chune gaye gender ke hisaab se ladke ya ladki ka bana hua chitra.
      var photo = Q.safeLink(r.image_url);
      var pic = photo ? '<img src="' + esc(photo) + '" alt="" loading="lazy">' : (r.gender === "female" ? AVATAR_F : AVATAR_M);
      return '<div class="stu"><div class="ava pic">' + pic + "</div><h4>" + esc(r.name) + "</h4><p>" + esc(r.detail) + "</p></div>";
    }).join("");
  }

  function renderApps() {
    var apps = [["mobile", "app1", "play_url"], ["tablet", "app2", "ios_url"], ["screen", "app3", "windows_url"]];
    $("app-grid").innerHTML = apps.map(function (a) {
      var link = Q.safeLink(Q.SET[a[2]]), name = T(a[1] + "_t");
      return '<div class="app"><i>' + icon(a[0]) + "</i><h3>" + esc(name) + "</h3><p>" + esc(T(a[1] + "_d")) + "</p>"
        // Link kisi file ka ho (jaise .exe) to click karte hi download shuru hota hai; warna naya tab khulta hai.
        + (link ? '<a class="btn dark" href="' + esc(link) + '"' + (/\.(exe|msi|msix|zip|apk|dmg)(\?.*)?$/i.test(link) ? " download" : ' target="_blank" rel="noopener"') + ">" + esc(T(a[1] + "_btn")) + "</a>"
          : '<a class="btn line" ' + Q.enqAttrs("Other", "Video Course", "Please share the link for the " + name + ".") + ">" + esc(T("app_ask")) + "</a>")
        + "</div>";
    }).join("");
  }

  // RAS Mains Test Series: the menu link and the packages section show only when enabled in Admin > RAS Mains.
  // The whole card is a link to ras-mains.html.
  function renderRas() {
    var on = (Q.SET.ras_on || "") === "1";
    if ($("nav-ras")) $("nav-ras").hidden = !on;
    if ($("nav-ras-free")) $("nav-ras-free").hidden = true;
    if (!on || !$("ras-mains") || !Q.rasCardHtml) return;
    // The packages of the last visit are drawn at once; the fresh list replaces them when it arrives.
    var draw = function (all) {
      // Free packages have their own menu link and page; the section of the home page shows the paid packages only.
      var hasFree = all.some(function (x) { return x.free; }), rows = all.filter(function (x) { return !x.free; });
      if ($("nav-ras-free")) $("nav-ras-free").hidden = !hasFree || !T("ras_free_nav");
      $("ras-mains").hidden = !rows.length;
      if (!rows.length) return;
      $("ras-grid").innerHTML = rows.slice(0, Q.LIMIT).map(function (x) { return Q.rasCardHtml(x, false); }).join("");
      updateSliders();
    };
    var old = keep("qe_home_ras");
    if (old) draw(old);
    sb.rpc("ras_mains_public").then(function (r) {
      if (r.error) return;
      var all = (r.data && r.data.packages) || [];
      if (JSON.stringify(all) === JSON.stringify(old)) return;
      keep("qe_home_ras", all); draw(all);
    }, function () {});
  }

  function renderSettings() {
    var get = function (k) { return (Q.SET[k] || "").trim(); };

    buildExams();
    Q.applyTexts();
    shots.refresh();
    document.title = T("brand_name") + " | " + T("brand_tag");

    $("notice-text").textContent = get("notice_text");
    $("notice").hidden = !get("notice_text");
    $("pbar").hidden = get("paper_on") !== "1"; // Admin > Paper Download se chalu / band hota hai
    if ($("nbar")) $("nbar").hidden = get("cet_norm_open") !== "1"; // Admin > Normalization se chalu / band hota hai
    // RAS Mains strip: shown while the RAS Mains page is enabled and the strip has a text (Admin > RAS Mains > Page Text).
    if ($("rbar")) $("rbar").hidden = get("ras_on") !== "1" || !String($("rbar-text").textContent || "").trim() || get("t_ras_bar") === "-";

    var social = [["Instagram", "instagram"], ["YouTube", "youtube"], ["Telegram", "telegram"], ["WhatsApp Channel", "whatsapp_channel"],
      ["Facebook", "facebook"], ["Twitter / X", "twitter"], ["LinkedIn", "linkedin"], [T("nav_app"), "play_url"]]
      .map(function (p) { return [p[0], Q.safeLink(get(p[1]))]; }).filter(function (p) { return p[1]; });
    $("connect-dd").innerHTML = social.map(function (p) { return '<a href="' + esc(p[1]) + '" target="_blank" rel="noopener">' + esc(p[0]) + "</a>"; }).join("");
    $("connect").hidden = !social.length;

    $("hero-stats").innerHTML = Q.pairs(get("hero_stats")).map(function (p) { return "<div><b>" + esc(p[0]) + "</b><small>" + esc(p[1]) + "</small></div>"; }).join("");
    $("result-stats").innerHTML = Q.pairs(get("result_stats")).map(function (p) { return "<div><b>" + esc(p[0]) + "</b><span>" + esc(p[1]) + "</span></div>"; }).join("");

    hasBanner = !!get("book_title");
    showBooks();
    $("book-title").textContent = get("book_title");
    $("book-desc").textContent = get("book_desc");
    $("book-points").innerHTML = Q.pairs(get("book_points")).map(function (p) { return "<span>" + icon("check") + esc(p[0]) + "</span>"; }).join("");
    $("book-btn").dataset.msg = "I want to order " + get("book_title") + ".";
    // Book ki photo (admin > Settings > Book Banner). Photo ho to bana hua cover chhup jata hai.
    var photo = Q.safeLink(get("book_image"));
    $("book-photo").hidden = !photo;
    if (photo) { $("book-photo").src = photo; $("book-photo").alt = get("book_title"); }
    $("book-cover").hidden = !!photo;
    $("book-cover").classList.toggle("no-text", get("book_cover_hide") === "1");
    // Button: link bhara ho to seedha us page par, warna enquiry form.
    var bbtn = $("book-btn"), buy = Q.safeLink(get("book_buy_url"));
    if (buy) { bbtn.href = buy; bbtn.target = "_blank"; bbtn.rel = "noopener"; bbtn.removeAttribute("data-enq"); }
    else { bbtn.href = "#contact"; bbtn.removeAttribute("target"); bbtn.setAttribute("data-enq", ""); }

    if (get("phone")) {
      document.querySelectorAll("[data-phone]").forEach(function (el) { el.textContent = get("phone"); });
      document.querySelectorAll("[data-tel]").forEach(function (el) { el.href = "tel:+91" + get("phone").replace(/\D/g, "").slice(-10); });
    }
    if (get("email")) {
      document.querySelectorAll("[data-email]").forEach(function (el) { el.textContent = get("email"); });
      $("mail-link").href = "mailto:" + get("email");
    }
    if (get("address")) document.querySelectorAll("[data-address]").forEach(function (el) { el.textContent = get("address"); });

    renderApps();
  }

  // "View All" page ke Enquire button se aaye hon to form pehle se bhara mile.
  function fromOtherPage() {
    var p = new URLSearchParams(location.search);
    if (!p.get("int")) return;
    fillForm(p.get("exam") || "", p.get("int"), p.get("msg") || "");
    $("contact").scrollIntoView();
  }

  /* ---------- load from Supabase ---------- */
  // The content of the last visit is kept in the browser and drawn at once, so the page does not first show its
  // built-in sample look and then jump to the real one. The fresh content replaces it as soon as it arrives.
  function keep(key, val) {
    try {
      if (arguments.length > 1) localStorage.setItem(key, JSON.stringify(val));
      else return JSON.parse(localStorage.getItem(key) || "null");
    } catch (e) {}
    return null;
  }
  // On a first visit the page waits, hidden, for its content (index.html sets "qe-wait"); this shows it.
  function reveal() { document.documentElement.classList.remove("qe-wait"); }
  var painted = false;
  function paint(d) {
    Q.SET = {};
    Q.loadSettings(d.set);
    ITEMS = d.items || [];
    REELS = d.reels || [];
    renderSettings();
    renderItems();
    renderRas();
    renderReels();
    renderResults(d.results || []);
    renderBlog(d.posts || []);
    if (d.testi) renderTestimonials(d.testi);
    painted = true;
    reveal();
  }
  function failed() {
    reveal();
    // The content of the last visit is already on the page: it stays.
    if (painted) return fromOtherPage();
    var t = "Unable to load the list right now. Please try again in a little while or call us.";
    $("course-grid").innerHTML = note(t);
    $("test-grid").innerHTML = note(t);
    renderApps();
    fromOtherPage();
  }

  var last = keep("qe_home");
  if (last && last.set && sb) { try { paint(last); } catch (e) { painted = false; reveal(); } }
  if (!sb) {
    failed();
  } else {
    Promise.all([
      sb.from("items").select("*").eq("is_active", true).order("sort").order("id"),
      sb.from("reels").select("*").eq("is_active", true).order("sort").order("id"),
      sb.from("results").select("*").order("sort").order("id"),
      sb.from("settings").select("*"),
      sb.from("posts").select("id,title,summary,image_url,created_at").eq("is_active", true).order("created_at", { ascending: false }).limit(Q.LIMIT),
      sb.from("testimonials").select("*").eq("is_active", true).order("created_at", { ascending: false }).limit(12)
    ]).then(function (r) {
      if (r[0].error || r[3].error) return failed();
      // posts / testimonials: when the table is missing the section stays hidden.
      var d = { set: r[3].data || [], items: r[0].data || [], reels: r[1].data || [], results: r[2].data || [],
        posts: r[4] && !r[4].error ? r[4].data || [] : [], testi: r[5] && !r[5].error ? r[5].data || [] : null };
      // Nothing changed since the last visit: the page is already right, so it is not drawn again.
      if (!painted || JSON.stringify(d) !== JSON.stringify(last)) { keep("qe_home", d); paint(d); }
      fromOtherPage();
    }).catch(failed);
  }

  /* ---------- enquiry form ---------- */
  var form = $("enq-form"), msg = $("enq-msg"), btn = $("enq-btn");
  function say(text, ok) { msg.textContent = text; msg.className = "msg " + (ok ? "ok" : "err"); }
  var thanks = "Thank you! We have received your enquiry. Our team will call you shortly.";

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("f-name").value.trim(), phone = $("f-phone").value.replace(/\D/g, "");
    if (name.length < 2) return say("Please enter your name.");
    if (!/^[6-9]\d{9}$/.test(phone)) return say("Please enter a valid 10-digit mobile number.");
    if ($("f-web").value) { form.reset(); return say(thanks, true); } // honeypot: bots yeh field bharte hain
    if (!sb) return say("Your enquiry could not be sent. Please call or WhatsApp us.");

    btn.disabled = true;
    sb.from("enquiries").insert({
      name: name.slice(0, 60), phone: phone, exam: $("f-exam").value.slice(0, 30), interest: $("f-interest").value,
      city: $("f-city").value.trim().slice(0, 60), message: $("f-msg").value.trim().slice(0, 500)
    }).then(function (r) {
      if (r.error) say("Your enquiry could not be sent. Please try again or call us.");
      else { form.reset(); say(thanks, true); }
    }).catch(function () {
      say("Your enquiry could not be sent. Please check your internet connection and try again.");
    }).then(function () { btn.disabled = false; });
  });
})();
