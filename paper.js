// Answer Key / paper download page (paper.html, ya seedha code ke saath: paper.html?code=101A)
(function () {
  var Q = window.QE, sb = Q.sb, T = Q.T, esc = Q.esc;
  var $ = function (id) { return document.getElementById(id); };
  var form = $("pp-form"), msg = $("pp-msg"), btn = $("pp-btn"), sel = $("pp-code-sel"), box = $("pp-code");
  var KEY = "qe_paper_user", useList = false;

  $("year").textContent = new Date().getFullYear();
  function say(text, ok) { msg.textContent = text; msg.className = "msg " + (ok ? "ok" : "err"); }
  function show(id) { ["pp-wait", "pp-off", "pp-form", "pp-done"].forEach(function (x) { $(x).hidden = x !== id; }); }
  function cleanCode(v) { return String(v || "").toUpperCase().replace(/\s+/g, "").slice(0, 20); }
  // "+91 98765 43210" jaisa paste kiya hua number bhi sahi 10 ank ban jata hai.
  function cleanPhone(v) { v = String(v || "").replace(/\D/g, ""); return v.length > 10 ? v.slice(-10) : v; }
  function cleanRoll(v) { return String(v || "").toUpperCase().replace(/\s+/g, "").slice(0, 20); }

  // Link mein code ho to pehle se chuna aata hai; pichhli baar ki details bhi yaad rehti hain.
  var linkCode = cleanCode(new URLSearchParams(location.search).get("code"));
  box.value = linkCode;
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved) { $("pp-name").value = saved.name || ""; $("pp-roll").value = saved.roll || ""; $("pp-phone").value = saved.phone || ""; $("pp-city").value = saved.city || ""; }
  } catch (e) {}
  box.addEventListener("input", function () { this.value = cleanCode(this.value); });
  $("pp-phone").addEventListener("input", function () { this.value = cleanPhone(this.value); });
  $("pp-roll").addEventListener("input", function () { this.value = cleanRoll(this.value); });
  sel.addEventListener("change", function () { sel.classList.toggle("empty", !sel.value); });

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
  // Paper code ki list (jaise 101A, 101B ... numbers sahi kram mein).
  function drawCodes(codes) {
    codes = codes.slice().sort(function (a, b) { return a.localeCompare(b, "en", { numeric: true }); });
    sel.innerHTML = '<option value="">' + esc(T("paper_code")) + "</option>" + codes.map(function (c) {
      return '<option value="' + esc(c) + '"' + (c === linkCode ? " selected" : "") + ">" + esc(c) + "</option>";
    }).join("");
    sel.classList.toggle("empty", !sel.value);
    useList = true; sel.hidden = false; box.hidden = true;
  }

  function ready(on, codes) {
    Q.applyTexts();
    drawStats();
    drawLogo(Q.safeLink(Q.SET.logo_url));
    box.placeholder = T("paper_code").replace(/^Select\s+/i, "");
    document.title = T("paper_title") + " | " + T("brand_name");
    var app = Q.safeLink(Q.SET.play_url);
    if (app) { $("ak-app").href = app; $("ak-app").target = "_blank"; $("ak-app").rel = "noopener"; }
    if (on && codes && codes.length) drawCodes(codes);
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
    var file = (p.code + " " + p.title).replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim() + ".pdf";
    var dl = ours ? url + "?download=" + encodeURIComponent(file) : url;
    $("pp-done-title").textContent = p.title;
    $("pp-done-meta").textContent = ["Paper Code: " + p.code, p.exam_date, p.shift].filter(Boolean).join(" · ");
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
    var code = useList ? sel.value : cleanCode(box.value);
    if (name.length < 2) { $("pp-name").focus(); return say(ERR.name); }
    if (!/^[A-Z0-9\/-]{3,20}$/.test(roll)) { $("pp-roll").focus(); return say(ERR.roll); }
    if (!/^[6-9]\d{9}$/.test(phone)) { $("pp-phone").focus(); return say(ERR.phone); }
    if (city.length < 2) { $("pp-city").focus(); return say(ERR.city); }
    if (code.length < 2) { (useList ? sel : box).focus(); return say("Please select your question paper code."); }
    if ($("pp-web").value) return say(ERR.code); // honeypot: bots yeh field bharte hain

    btn.disabled = true; say("");
    sb.rpc("get_paper", { p_name: name, p_roll: roll, p_phone: phone, p_city: city, p_code: code }).then(function (r) {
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

  $("pp-more").addEventListener("click", function () {
    box.value = ""; sel.value = ""; sel.classList.add("empty"); say(""); show("pp-form"); (useList ? sel : box).focus();
    history.replaceState(null, "", "paper.html");
  });

  if (!sb) return ready(false);
  Promise.all([sb.from("settings").select("*"), sb.rpc("paper_codes")]).then(function (r) {
    if (!r[0].error) Q.loadSettings(r[0].data);
    // List na mile (purana database) to code type karne wala box dikhta hai.
    ready(!r[0].error && Q.SET.paper_on === "1", r[1].error ? null : r[1].data);
  }).catch(function () { ready(false); });
})();
