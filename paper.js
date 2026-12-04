// Paper download page (paper.html, ya seedha code ke saath: paper.html?code=CET101)
(function () {
  var Q = window.QE, sb = Q.sb, T = Q.T;
  var $ = function (id) { return document.getElementById(id); };
  var form = $("pp-form"), msg = $("pp-msg"), btn = $("pp-btn");
  var KEY = "qe_paper_user";

  $("year").textContent = new Date().getFullYear();
  function say(text, ok) { msg.textContent = text; msg.className = "msg " + (ok ? "ok" : "err"); }
  function show(id) { ["pp-wait", "pp-off", "pp-form", "pp-done"].forEach(function (x) { $(x).hidden = x !== id; }); }
  function cleanCode(v) { return String(v || "").toUpperCase().replace(/\s+/g, "").slice(0, 20); }

  // Link mein code ho to pehle se bhara aata hai; pichhli baar ki details bhi yaad rehti hain.
  $("pp-code").value = cleanCode(new URLSearchParams(location.search).get("code"));
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved) { $("pp-name").value = saved.name || ""; $("pp-phone").value = saved.phone || ""; $("pp-city").value = saved.city || ""; }
  } catch (e) {}
  $("pp-code").addEventListener("input", function () { this.value = cleanCode(this.value); });
  // "+91 98765 43210" jaisa paste kiya hua number bhi sahi 10 ank ban jata hai.
  function cleanPhone(v) { v = String(v || "").replace(/\D/g, ""); return v.length > 10 ? v.slice(-10) : v; }
  $("pp-phone").addEventListener("input", function () { this.value = cleanPhone(this.value); });

  function ready(on) {
    Q.applyTexts();
    document.title = T("paper_title") + " | " + T("brand_name");
    var phone = (Q.SET.phone || "").trim();
    if (phone) document.querySelectorAll("[data-tel]").forEach(function (el) { el.href = "tel:+91" + phone.replace(/\D/g, "").slice(-10); });
    show(on ? "pp-form" : "pp-off");
  }

  var ERR = {
    name: "Please enter your name.",
    phone: "Please enter a valid 10-digit mobile number.",
    city: "Please enter your city.",
    code: "No paper was found for this code. Please check the code and try again."
  };

  function done(p) {
    var url = Q.safeLink(p.file_url);
    if (!url) return say("This paper could not be opened. Please try again in a little while.");
    // Supabase par rakhi file seedhi download hoti hai; bahar ka link (jaise Google Drive) naye tab mein khulta hai.
    var ours = url.indexOf("/storage/v1/object/public/") > -1;
    var file = (p.code + " " + p.title).replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim() + ".pdf";
    var dl = ours ? url + "?download=" + encodeURIComponent(file) : url;
    $("pp-done-title").textContent = p.title;
    $("pp-done-meta").textContent = ["Code: " + p.code, p.exam_date, p.shift].filter(Boolean).join(" · ");
    $("pp-dl").href = dl;
    $("pp-dl").textContent = ours ? "Download PDF" : "Open Paper";
    if (ours) $("pp-dl").removeAttribute("target"); else { $("pp-dl").target = "_blank"; $("pp-dl").rel = "noopener"; }
    $("pp-view").href = url; $("pp-view").hidden = !ours;
    $("pp-started").hidden = !ours;
    show("pp-done");
    window.scrollTo(0, 0);
    if (ours) location.href = dl; // download apne aap shuru ho jata hai, page nahi badalta
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("pp-name").value.trim(), phone = cleanPhone($("pp-phone").value), city = $("pp-city").value.trim(), code = cleanCode($("pp-code").value);
    if (name.length < 2) { $("pp-name").focus(); return say(ERR.name); }
    if (!/^[6-9]\d{9}$/.test(phone)) { $("pp-phone").focus(); return say(ERR.phone); }
    if (city.length < 2) { $("pp-city").focus(); return say(ERR.city); }
    if (code.length < 2) { $("pp-code").focus(); return say("Please enter the paper code."); }
    if ($("pp-web").value) return say(ERR.code); // honeypot: bots yeh field bharte hain

    btn.disabled = true; say("");
    sb.rpc("get_paper", { p_name: name, p_phone: phone, p_city: city, p_code: code }).then(function (r) {
      var d = r.data;
      if (r.error || !d) return say("The paper could not be loaded. Please try again in a little while.");
      if (d.error === "off") return show("pp-off");
      if (!d.ok) return say(ERR[d.error] || ERR.code);
      try { localStorage.setItem(KEY, JSON.stringify({ name: name, phone: phone, city: city })); } catch (e2) {}
      done(d);
    }).catch(function () {
      say("The paper could not be loaded. Please check your internet connection and try again.");
    }).then(function () { btn.disabled = false; });
  });

  $("pp-more").addEventListener("click", function () {
    $("pp-code").value = ""; say(""); show("pp-form"); $("pp-code").focus();
    history.replaceState(null, "", "paper.html");
  });

  if (!sb) return ready(false);
  sb.from("settings").select("*").then(function (r) {
    if (!r.error) Q.loadSettings(r.data);
    ready(!r.error && Q.SET.paper_on === "1");
  }).catch(function () { ready(false); });
})();
