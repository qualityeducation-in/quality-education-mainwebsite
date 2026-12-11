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

  var me = null, packs = [], owned = [], pop = $("ras-pop"), loginPop = $("ras-login"), wanted = null;
  function openPop(d) { if (d.showModal) d.showModal(); else d.setAttribute("open", ""); }
  function closePop(d) { if (d.close) d.close(); else d.removeAttribute("open"); }

  // Login / create profile happens in a popup on this page. After it, the student continues with the
  // package whose Buy Now button was pressed (if any).
  var loginForm = Q.stu.mountForm($("lg-holder"), {
    onDone: function (student) {
      me = student; drawAcct(); closePop(loginPop);
      var id = wanted; wanted = null;
      loadOwned().then(function () { if (id != null) buy(id); });
    }
  });
  function openLogin(id, mode) { wanted = id == null ? null : id; openPop(loginPop); loginForm.show(mode || "in"); }

  // Slim strip above the packages: who is logged in (with Logout), or a login link for visitors.
  function drawAcct() {
    var box = $("ras-acct");
    box.innerHTML = me
      ? '<span class="who"><small>' + Q.esc(T("login_as")) + "</small><b>" + Q.esc(me.name || "Student") + " · " + Q.esc(me.phone) + '</b></span><button type="button" class="btn sm line" id="ras-out">' + Q.esc(T("login_out")) + "</button>"
      : '<span class="who"></span><button type="button" class="btn sm line" id="ras-in">' + Q.esc(T("login_link")) + "</button>";
    box.classList.toggle("guest", !me);
    box.hidden = false;
  }

  // Packages the logged-in student already has (assigned by an admin). Their Buy Now button becomes a "Purchased" label.
  function isOwned(id) { return owned.indexOf(Number(id)) > -1; }
  function drawGrid() {
    $("ras-grid").innerHTML = packs.map(function (x) { return Q.rasCardHtml(x, true); }).join("") || '<p class="load-note">' + Q.esc(T("ras_empty")) + "</p>";
    document.querySelectorAll("#ras-grid [data-ras-buy]").forEach(function (b) {
      if (!isOwned(b.dataset.rasBuy)) return;
      var tag = document.createElement("span");
      tag.className = "ras-owned"; tag.textContent = "✓ " + T("ras_owned");
      b.replaceWith(tag);
    });
  }
  function loadOwned() {
    if (!me) { owned = []; drawGrid(); return Promise.resolve(); }
    return Q.stu.sb.rpc("student_my_packages").then(function (r) {
      owned = (!r.error && Array.isArray(r.data) ? r.data : []).map(Number);
      drawGrid();
    }, function () { owned = []; drawGrid(); });
  }

  // Buy Now. A visitor gets the login popup first and then continues with the same package.
  // For a logged-in student: open the package's Buy Now link if it has one; otherwise show the
  // "online purchase opens soon" message with an Enquire button (online purchase is the next step).
  function buy(id) {
    var x = packs.filter(function (p) { return String(p.id) === String(id); })[0];
    if (!x) return;
    if (!me) return openLogin(x.id);
    if (isOwned(x.id)) return;
    var link = Q.safeLink(x.buy_url);
    if (link) { location.href = link; return; }
    $("ras-pop-pack").textContent = x.title;
    $("ras-pop-enq").href = "index.html?exam=RAS&int=" + encodeURIComponent("Test Series") + "&msg=" + encodeURIComponent("I want to buy the RAS Mains Test Series package: " + x.title + ".") + "#contact";
    openPop(pop);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ras-buy]");
    if (b) return buy(b.dataset.rasBuy);
    if (e.target.closest("#ras-in")) return openLogin(null);
    if (e.target.closest("#ras-out")) return Q.stu.logout().then(function () { me = null; drawAcct(); loadOwned(); });
    if (e.target.closest("[data-ras-close]") || e.target === pop) return closePop(pop);
    if (e.target.closest("[data-login-close]")) { wanted = null; closePop(loginPop); }
  });

  if (!sb) return closed();
  Promise.all([sb.rpc("ras_mains_public", key ? { p_key: key } : {}), sb.from("settings").select("*"), Q.stu.current()]).then(function (r) {
    if (!r[1].error) Q.loadSettings(r[1].data);
    var d = r[0].data;
    if (r[0].error || !d || !d.open) return closed();
    texts();
    me = r[2]; packs = d.packages || [];
    loginForm.setPhone(Q.SET.phone);
    drawGrid(); drawAcct();
    $("ras-load").hidden = true; $("ras-closed").hidden = true; $("ras-open").hidden = false;
    // A link with ?buy=<id> (for example from the login page) continues with that package.
    var qs = new URLSearchParams(location.search), want = qs.get("buy");
    if (want) {
      qs.delete("buy");
      history.replaceState(null, "", location.pathname + (qs.toString() ? "?" + qs.toString() : ""));
    }
    loadOwned().then(function () { if (want) buy(want); });
  }).catch(closed);
})();
