// RAS Mains Test Series page (ras-mains.html).
// Packages come from the Supabase function ras_mains_public(): returned only when the page is enabled,
// the visitor is a logged-in admin, or the link carries a valid test key (?test=...). Otherwise the closed box is shown.
(function () {
  var Q = window.QE, sb = Q.sb, T = Q.T;
  var $ = function (id) { return document.getElementById(id); };
  var key = (new URLSearchParams(location.search).get("test") || "").trim();
  $("year").textContent = new Date().getFullYear();

  function texts() {
    Q.applyTexts();
    document.title = T("ras_page_title") + " | " + T("brand_name");
    var phone = (Q.SET.phone || "").trim();
    if (phone) document.querySelectorAll("[data-tel]").forEach(function (el) { el.href = "tel:+91" + phone.replace(/\D/g, "").slice(-10); });
  }
  function closed() { texts(); $("ras-load").hidden = true; $("ras-open").hidden = true; $("ras-closed").hidden = false; }

  var me = null, packs = [], pop = $("ras-pop");
  var here = "ras-mains.html" + (key ? "?test=" + encodeURIComponent(key) : "");
  function loginUrl(id) { return "login.html?next=" + encodeURIComponent(here + (id ? (key ? "&" : "?") + "buy=" + id : "")); }

  // Slim strip above the packages: who is logged in (with Logout), or a login link for visitors.
  function drawAcct() {
    var box = $("ras-acct");
    box.innerHTML = me
      ? '<span class="who"><small>' + Q.esc(T("login_as")) + "</small><b>" + Q.esc(me.name || "Student") + " · " + Q.esc(me.phone) + '</b></span><button type="button" class="btn sm line" id="ras-out">' + Q.esc(T("login_out")) + "</button>"
      : '<span class="who"></span><a class="btn sm line" href="' + Q.esc(loginUrl()) + '">' + Q.esc(T("login_link")) + "</a>";
    box.hidden = false;
  }

  // Buy Now. A visitor is sent to the login page first and comes back here with ?buy=<id>.
  // For a logged-in student: open the package's Buy Now link if it has one; otherwise show the
  // "online purchase opens soon" message with an Enquire button (online purchase is the next step).
  function buy(id) {
    var x = packs.filter(function (p) { return String(p.id) === String(id); })[0];
    if (!x) return;
    if (!me) { location.href = loginUrl(x.id); return; }
    var link = Q.safeLink(x.buy_url);
    if (link) { location.href = link; return; }
    $("ras-pop-pack").textContent = x.title;
    $("ras-pop-enq").href = "index.html?exam=RAS&int=" + encodeURIComponent("Test Series") + "&msg=" + encodeURIComponent("I want to buy the RAS Mains Test Series package: " + x.title + ".") + "#contact";
    if (pop.showModal) pop.showModal(); else pop.setAttribute("open", "");
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ras-buy]");
    if (b) return buy(b.dataset.rasBuy);
    if (e.target.closest("#ras-out")) return Q.stu.logout().then(function () { me = null; drawAcct(); });
    if (e.target.closest("[data-ras-close]") || e.target === pop) { if (pop.close) pop.close(); else pop.removeAttribute("open"); }
  });

  if (!sb) return closed();
  Promise.all([sb.rpc("ras_mains_public", key ? { p_key: key } : {}), sb.from("settings").select("*"), Q.stu.current()]).then(function (r) {
    if (!r[1].error) Q.loadSettings(r[1].data);
    var d = r[0].data;
    if (r[0].error || !d || !d.open) return closed();
    texts();
    me = r[2]; packs = d.packages || [];
    $("ras-grid").innerHTML = packs.map(function (x) { return Q.rasCardHtml(x, true); }).join("") || '<p class="load-note">' + Q.esc(T("ras_empty")) + "</p>";
    drawAcct();
    $("ras-load").hidden = true; $("ras-closed").hidden = true; $("ras-open").hidden = false;
    // Back from the login page: continue with the package the student had chosen.
    var qs = new URLSearchParams(location.search), want = qs.get("buy");
    if (want) {
      qs.delete("buy");
      history.replaceState(null, "", location.pathname + (qs.toString() ? "?" + qs.toString() : ""));
      if (me) buy(want);
    }
  }).catch(closed);
})();
