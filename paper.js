// Answer Key / paper download page (paper.html, ya seedha code ke saath: paper.html?code=101A)
(function () {
  var Q = window.QE, sb = Q.sb, T = Q.T, esc = Q.esc;
  var $ = function (id) { return document.getElementById(id); };
  var form = $("pp-form"), msg = $("pp-msg"), btn = $("pp-btn"), pick = $("pp-pick"), menu = $("pp-menu"), box = $("pp-code");
  var KEY = "qe_paper_user", useList = false, OPTS = [], CODES = [], selCode = "", symId = null, openCode = "";

  $("year").textContent = new Date().getFullYear();
  function say(text, ok) { msg.textContent = text; msg.className = "msg " + (ok ? "ok" : "err"); }
  function show(id) { ["pp-wait", "pp-off", "pp-form", "pp-done"].forEach(function (x) { $(x).hidden = x !== id; }); }
  // Code jaisa likha gaya waisa hi rehta hai (Az2hds), sirf khaali jagah hatti hai.
  function cleanCode(v) { return String(v || "").replace(/\s+/g, "").slice(0, 20); }
  // "+91 98765 43210" jaisa paste kiya hua number bhi sahi 10 ank ban jata hai.
  function cleanPhone(v) { v = String(v || "").replace(/\D/g, ""); return v.length > 10 ? v.slice(-10) : v; }
  function cleanRoll(v) { return String(v || "").toUpperCase().replace(/\s+/g, "").slice(0, 20); }

  // Link mein code ho to pehle se chuna aata hai; pichhli baar ki details bhi yaad rehti hain.
  var params = new URLSearchParams(location.search);
  var linkCode = cleanCode(params.get("code")), linkSym = Number(params.get("sym")) || null;
  box.value = linkCode;
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved) { $("pp-name").value = saved.name || ""; $("pp-roll").value = saved.roll || ""; $("pp-phone").value = saved.phone || ""; $("pp-city").value = saved.city || ""; }
  } catch (e) {}
  box.addEventListener("input", function () { this.value = cleanCode(this.value); });
  $("pp-phone").addEventListener("input", function () { this.value = cleanPhone(this.value); });
  $("pp-roll").addEventListener("input", function () { this.value = cleanRoll(this.value); });
  // Admin > Settings mein lagaya hua logo upar dikhta hai; logo na ho to QE wala nishaan.
  function drawLogo(url) {
    if (!url) return;
    var img = $("ak-logo").querySelector("img");
    if (!img) { $("ak-logo").innerHTML = '<img alt="">'; img = $("ak-logo").firstChild; $("ak-logo").classList.add("has-logo"); }
    if (img.getAttribute("src") !== url) img.src = url;
  }
  try { var lg = JSON.parse(localStorage.getItem("qe_logo") || "null"); if (lg && lg[0]) drawLogo(Q.safeLink(lg[0])); } catch (e) {}

  function drawStats() {
    $("ak-stats").innerHTML = Q.pairs(T("paper_stats")).slice(0, 3).map(function (p) {
      return "<div><b>" + esc(p[0]) + "</b><span>" + esc(p[1]) + "</span></div>";
    }).join("");
  }
  /* Ek hi dropdown: pehle paper code, code dabate hi usi ke andar uske saare symbol khulte hain. */
  function symsFor(code) { return OPTS.filter(function (o) { return o.code === code && o.sid; }); }
  function symPic(o) { var u = Q.safeLink(o.image); return u ? '<img src="' + esc(u) + '" alt="">' : ""; }
  function drawPick() {
    var chosen = OPTS.filter(function (o) { return o.code === selCode && (o.sid || null) === symId; })[0];
    $("pp-pick-text").innerHTML = chosen ? "<b>" + esc(chosen.code) + "</b>" + (chosen.sid ? symPic(chosen) + "<span>" + esc(chosen.symbol) + "</span>" : "")
      : esc(T("paper_code"));
    pick.classList.toggle("empty", !chosen);
    menu.innerHTML = CODES.map(function (c) {
      var list = symsFor(c), open = c === openCode && list.length > 0;
      return '<div class="ak-code' + (open ? " open" : "") + '"><button type="button" data-code="' + esc(c) + '"' + (list.length ? ' aria-expanded="' + open + '"' : "")
        + (c === selCode ? ' class="on"' : "") + "><b>" + esc(c) + "</b>" + (list.length ? "<small>" + list.length + " symbol" + (list.length === 1 ? "" : "s") + "</small><i></i>" : "") + "</button>"
        + (open && list.length > 12 ? '<input class="ak-symfind" type="search" placeholder="Search symbol" aria-label="Search symbol">' : "")
        + (open ? '<div class="ak-symrow">' + list.map(function (o) {
          return '<button type="button" data-name="' + esc(String(o.symbol).toLowerCase()) + '" data-sym="' + o.sid + '"' + (c === selCode && o.sid === symId ? ' class="on"' : "") + ">" + symPic(o) + "<span>" + esc(o.symbol) + "</span></button>";
        }).join("") + "</div>" : "") + "</div>";
    }).join("");
  }
  function toggleMenu(open) {
    menu.hidden = !open; pick.setAttribute("aria-expanded", String(open));
    if (open) { if (selCode) openCode = selCode; drawPick(); }
  }
  function choose(code, sid) { selCode = code; symId = sid; say(""); toggleMenu(false); drawPick(); }
  pick.addEventListener("click", function () { toggleMenu(menu.hidden); });
  // Bahut saare symbol hon to naam likh kar dhoondh sakte hain.
  menu.addEventListener("input", function (e) {
    if (!e.target.classList.contains("ak-symfind")) return;
    var q = e.target.value.trim().toLowerCase();
    menu.querySelectorAll(".ak-symrow button").forEach(function (b) { b.hidden = !!q && b.dataset.name.indexOf(q) < 0; });
  });
  menu.addEventListener("click", function (e) {
    e.stopPropagation(); // list dobara banti hai, isliye "bahar click" wali jaanch tak nahi jaane dete
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.sym) return choose(openCode, Number(b.dataset.sym));
    var list = symsFor(b.dataset.code);
    if (!list.length) return choose(b.dataset.code, null);          // is code ka koi symbol nahi
    openCode = openCode === b.dataset.code ? "" : b.dataset.code;   // code khulta / band hota hai
    drawPick();
    var row = menu.querySelector(".ak-code.open");
    if (row && row.scrollIntoView) row.scrollIntoView({ block: "nearest" });
  });
  document.addEventListener("click", function (e) { if (!menu.hidden && !e.target.closest("#pp-pick-wrap")) toggleMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { toggleMenu(false); pick.focus(); } });

  // Paper code ki list (56Z, 51F ... sahi kram mein), har code ek baar.
  function drawCodes() {
    CODES = [];
    OPTS.forEach(function (o) { if (CODES.indexOf(o.code) < 0) CODES.push(o.code); });
    CODES.sort(function (a, b) { return a.localeCompare(b, "en", { numeric: true }); });
    var first = CODES.filter(function (c) { return c === linkCode; })[0] || CODES.filter(function (c) { return linkCode && c.toLowerCase() === linkCode.toLowerCase(); })[0] || "";
    useList = true; $("pp-pick-wrap").hidden = false; box.hidden = true;
    if (first) {
      var list = symsFor(first);
      if (!list.length) { selCode = first; symId = null; }
      else if (list.some(function (o) { return o.sid === linkSym; })) { selCode = first; symId = linkSym; }
      else { toggleMenu(true); openCode = first; } // link mein sirf code tha: dropdown usi code par khula milta hai
    }
    drawPick();
  }

  function ready(on, opts) {
    Q.applyTexts();
    drawStats();
    drawLogo(Q.safeLink(Q.SET.logo_url));
    box.placeholder = T("paper_code").replace(/^Select\s+/i, "");
    [["pp-name", "paper_ph_name"], ["pp-roll", "paper_ph_roll"], ["pp-phone", "paper_ph_phone"], ["pp-city", "paper_ph_city"]].forEach(function (p) {
      $(p[0]).placeholder = T(p[1]); $(p[0]).setAttribute("aria-label", T(p[1]));
    });
    document.title = T("paper_title") + " | " + T("brand_name");
    var app = Q.safeLink(Q.SET.play_url);
    if (app) { $("ak-app").href = app; $("ak-app").target = "_blank"; $("ak-app").rel = "noopener"; }
    if (on && opts && opts.length) { OPTS = opts; drawCodes(); }
    show(on ? "pp-form" : "pp-off");
  }

  var ERR = {
    name: "Please enter your name.",
    roll: "Please enter your roll number.",
    phone: "Please enter a valid 10-digit mobile number.",
    city: "Please enter your city.",
    code: "No answer key was found for this paper code. Please check the code and try again."
  };

  function done(p) {
    var url = Q.safeLink(p.file_url);
    if (!url) return say("This file could not be opened. Please try again in a little while.");
    // Supabase par rakhi file seedhi download hoti hai; bahar ka link (jaise Google Drive) naye tab mein khulta hai.
    var ours = url.indexOf("/storage/v1/object/public/") > -1;
    var file = String(p.title).replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim() + ".pdf";
    var dl = ours ? url + "?download=" + encodeURIComponent(file) : url;
    $("pp-done-title").textContent = p.title;
    $("pp-done-meta").textContent = ["Paper Code: " + p.code, p.symbol ? "Symbol: " + p.symbol : ""].filter(Boolean).join(" · ");
    $("pp-dl").href = dl;
    $("pp-dl").textContent = ours ? "Download PDF" : "Open PDF";
    if (ours) $("pp-dl").removeAttribute("target"); else { $("pp-dl").target = "_blank"; $("pp-dl").rel = "noopener"; }
    $("pp-view").href = url; $("pp-view").hidden = !ours;
    $("pp-started").hidden = !ours;
    show("pp-done");
    $("pp-done").scrollIntoView({ block: "center" });
    if (ours) location.href = dl; // download apne aap shuru ho jata hai, page nahi badalta
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("pp-name").value.trim(), roll = cleanRoll($("pp-roll").value), phone = cleanPhone($("pp-phone").value), city = $("pp-city").value.trim();
    var code = useList ? selCode : cleanCode(box.value);
    if (name.length < 2) { $("pp-name").focus(); return say(ERR.name); }
    if (!/^[A-Z0-9\/-]{3,20}$/.test(roll)) { $("pp-roll").focus(); return say(ERR.roll); }
    if (!/^[6-9]\d{9}$/.test(phone)) { $("pp-phone").focus(); return say(ERR.phone); }
    if (city.length < 2) { $("pp-city").focus(); return say(ERR.city); }
    var needSym = false;
    if (useList) {
      if (!selCode) {
        toggleMenu(true); pick.focus();
        return say(openCode && symsFor(openCode).length ? "Please select the symbol printed on your question paper." : "Please select your question paper code.");
      }
      needSym = symsFor(selCode).length > 0;
      if (needSym && !symId) { toggleMenu(true); return say("Please select the symbol printed on your question paper."); }
    } else if (code.length < 2) { box.focus(); return say("Please enter your question paper code."); }
    if ($("pp-web").value) return say(ERR.code); // honeypot: bots yeh field bharte hain

    btn.disabled = true; say("");
    sb.rpc("get_paper", { p_name: name, p_roll: roll, p_phone: phone, p_city: city, p_code: code, p_symbol: needSym ? symId : null }).then(function (r) {
      var d = r.data;
      if (r.error || !d) return say("The answer key could not be loaded. Please try again in a little while.");
      if (d.error === "off") return show("pp-off");
      if (!d.ok) return say(ERR[d.error] || ERR.code);
      try { localStorage.setItem(KEY, JSON.stringify({ name: name, roll: roll, phone: phone, city: city })); } catch (e2) {}
      done(d);
    }).catch(function () {
      say("The answer key could not be loaded. Please check your internet connection and try again.");
    }).then(function () { btn.disabled = false; });
  });

  // Share button: phone par share ki list khulti hai (WhatsApp, Telegram...); computer par link copy ho jata hai.
  var shareUrl = location.origin + location.pathname;
  function shared(text) {
    document.querySelectorAll(".ak-shared").forEach(function (el) { el.textContent = text; el.hidden = !text; });
    if (text) setTimeout(function () { shared(""); }, 5000);
  }
  function copyLink() {
    var done = function () { shared("Link copied. Paste it in WhatsApp or Telegram to share."); };
    var manual = function () { window.prompt("Copy this link:", shareUrl); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(T("paper_share_msg") + "\n" + shareUrl).then(done, manual);
    else manual();
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-share]")) return;
    if (navigator.share) {
      navigator.share({ title: T("paper_title"), text: T("paper_share_msg"), url: shareUrl }).catch(function (err) {
        if (!err || err.name !== "AbortError") copyLink(); // student ne khud band kiya ho to kuch nahi
      });
    } else copyLink();
  });

  $("pp-more").addEventListener("click", function () {
    box.value = ""; selCode = ""; symId = null; openCode = ""; drawPick(); say(""); show("pp-form"); (useList ? pick : box).focus();
    history.replaceState(null, "", "paper.html");
  });

  if (!sb) return ready(false);
  // Purana tareeka: seedha database se (taiyaar file na mile to yahi chalta hai).
  function fromDb() {
    Promise.all([sb.from("settings").select("*"), sb.rpc("paper_options")]).then(function (r) {
      if (!r[0].error) Q.loadSettings(r[0].data);
      // List na mile (purana database) to code type karne wala box dikhta hai.
      ready(!r[0].error && Q.SET.paper_on === "1", r[1].error ? null : r[1].data);
    }).catch(function () { ready(false); });
  }
  // Tez tareeka: admin ki likhi taiyaar file (settings + code + symbol) CDN se. Database sirf download ke waqt chhua jata hai.
  // Link mein minute judta hai, taaki badlaav ek-do minute mein sab tak pahunch jaye.
  var timer = setTimeout(function () { timer = null; fromDb(); }, 4000);
  fetch(Q.url.replace(/\/$/, "") + "/storage/v1/object/public/cache/paper.json?t=" + Math.floor(Date.now() / 60000)).then(function (r) {
    if (!r.ok) throw 0;
    return r.json();
  }).then(function (c) {
    if (!timer) return; // der ho gayi thi, database wala raasta chal chuka hai
    if (!c || c.v !== 1 || !c.set || !c.codes) throw 0;
    clearTimeout(timer);
    Q.loadSettings(Object.keys(c.set).map(function (k) { return { k: k, v: c.set[k] }; }));
    var sym = {}, opts = [];
    (c.syms || []).forEach(function (x) { sym[x[0]] = x; });
    Object.keys(c.codes).forEach(function (code) {
      c.codes[code].forEach(function (sid) {
        var x = sid ? sym[sid] : null;
        if (sid && !x) return;
        opts.push({ code: code, sid: x ? x[0] : null, symbol: x ? x[1] : null, image: x ? x[2] : null });
      });
    });
    ready(c.on === true, opts);
  }).catch(function () { if (timer) { clearTimeout(timer); timer = null; fromDb(); } });
})();
