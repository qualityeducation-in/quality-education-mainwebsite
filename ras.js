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

  var me = null, packs = [], owned = [], myPacks = [], mine = false, wantMine = location.hash === "#my";
  var pop = $("ras-pop"), loginPop = $("ras-login"), wanted = null;
  function openPop(d) { if (d.showModal) d.showModal(); else d.setAttribute("open", ""); }
  function closePop(d) { if (d.close) d.close(); else d.removeAttribute("open"); }

  // Login / create profile happens in a popup on this page. After it, the student continues with the
  // package whose Buy Now button was pressed (if any).
  var loginForm = Q.stu.mountForm($("lg-holder"), {
    onDone: function (student) {
      me = student; drawAcct(); closePop(loginPop);
      var id = wanted; wanted = null;
      loadOwned().then(function () { if (wantMine) setMine(true); else if (id != null) buy(id); });
    }
  });
  function openLogin(id, mode) { wanted = id == null ? null : id; openPop(loginPop); loginForm.show(mode || "in"); }

  // Slim strip above the packages: who is logged in (with Logout), or a login link for visitors.
  function drawAcct() {
    var box = $("ras-acct");
    box.innerHTML = me
      ? '<span class="who"><small>' + Q.esc(T("login_as")) + "</small><b>" + Q.esc(me.name || "Student") + " · " + Q.esc(me.phone) + "</b></span>"
        + '<span class="acts"><button type="button" class="btn sm' + (mine ? " line" : "") + '" id="ras-my">' + Q.esc(T(mine ? "ras_my_all" : "ras_my")) + "</button>"
        + '<button type="button" class="btn sm line" id="ras-out">' + Q.esc(T("login_out")) + "</button></span>"
      : '<span class="who"></span><button type="button" class="btn sm line" id="ras-in">' + Q.esc(T("login_link")) + "</button>";
    box.classList.toggle("guest", !me);
    box.hidden = false;
  }

  // Packages the logged-in student already has (assigned by an admin). Their Buy Now button becomes a "Purchased" label.
  function isOwned(id) { return owned.indexOf(Number(id)) > -1; }
  // "My Packages" shows only the packages of the logged-in student; the normal view shows every package.
  function drawGrid() {
    var list = mine ? myPacks : packs;
    $("ras-head").hidden = mine; $("ras-my-head").hidden = !mine;
    $("ras-grid").classList.toggle("one", list.length === 1);
    $("ras-grid").innerHTML = list.map(packHtml).join("")
      || '<div class="ras-none"><p>' + Q.esc(T(mine ? "ras_my_empty" : "ras_empty")) + "</p>" + (mine ? '<button type="button" class="btn" id="ras-all">' + Q.esc(T("ras_my_all")) + "</button>" : "") + "</div>";
  }
  // One package: poster, price box with the buttons, then the title, tags and what the student gets.
  var ICON = {
    share: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.7l6.8-4M8.6 13.3l6.8 4"/></svg>',
    dot: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l4.5 4.5L19 7"/></svg>'
  };
  function packHtml(x) {
    var e = Q.esc, has = isOwned(x.id), price = Number(x.price) || 0, mrp = Number(x.mrp) || 0;
    var photo = Q.safeLink(x.image_url);
    var meta = String(x.meta || "").split("·").map(function (m) { return m.trim(); }).filter(Boolean);
    var feats = String(x.features || "").split("\n").map(function (f) { return f.trim(); }).filter(Boolean);
    var enq = "index.html?exam=RAS&int=" + encodeURIComponent("Test Series") + "&msg=" + encodeURIComponent("I want to know more about the RAS Mains Test Series package: " + x.title + ".") + "#contact";
    var prices = !price ? '<div class="pk-total"><span>' + e(T("ras_total")) + "</span><b>" + e(T("fee_note")) + "</b></div>"
      : (mrp > price ? '<div class="pk-row"><span>' + e(T("ras_price_label")) + "</span><span><s>" + Q.inr(mrp) + "</s></span></div>"
          + '<div class="pk-row"><span>' + e(T("ras_discount")) + '</span><span class="save">− ' + Q.inr(mrp - price) + "</span></div>" : "")
        + '<div class="pk-total"><span>' + e(T("ras_total")) + "</span><b>" + Q.inr(price) + "</b></div>";
    return '<article class="pk">'
      + (photo ? '<div class="pk-img"><img src="' + e(photo) + '" alt="' + e(x.title) + '" loading="lazy"></div>' : '<div class="pk-img none"><span>RAS Mains</span></div>')
      + '<div class="pk-box">' + prices
      + (has ? '<div class="pk-owned">✓ ' + e(T("ras_owned")) + "</div>"
        : '<button class="pk-buy" type="button" data-ras-buy="' + e(x.id) + '">' + e(T("ras_buy")) + (price ? " — " + Q.inr(price) : "") + "</button>")
      + '<a class="pk-enq" href="' + e(enq) + '">' + e(T("ras_enquire")) + "</a>"
      + (meta.length ? '<ul class="pk-info">' + meta.map(function (m) { return "<li>" + ICON.dot + e(m) + "</li>"; }).join("") + "</ul>" : "")
      + "</div>"
      + '<h3 class="pk-title">' + e(x.title) + "</h3>"
      + '<div class="pk-tags"><button class="pk-share" type="button" data-ras-share="' + e(x.title) + '">' + ICON.share + e(T("ras_share")) + "</button>"
      + (x.tag ? '<span class="pk-tag">' + e(x.tag) + "</span>" : "") + "</div>"
      + (x.descr ? '<p class="pk-descr">' + e(x.descr) + "</p>" : "")
      + (feats.length ? '<div class="pk-feat"><h4>' + e(T("ras_includes")) + "</h4><ul>" + feats.map(function (f) { return "<li>" + e(f) + "</li>"; }).join("") + "</ul></div>" : "")
      + "</article>";
  }
  function sharePack(btn) {
    var url = location.origin + location.pathname, text = btn.dataset.rasShare + " | " + T("brand_name");
    var copied = function () { var old = btn.innerHTML; btn.textContent = "Link copied"; setTimeout(function () { btn.innerHTML = old; }, 1800); };
    if (navigator.share) return navigator.share({ title: text, text: text, url: url }).catch(function () {});
    if (navigator.clipboard) return navigator.clipboard.writeText(url).then(copied, function () {});
  }
  function setOwned(list, ids) { myPacks = list; owned = ids.map(Number); drawGrid(); }
  function loadOwned() {
    if (!me) { mine = false; setOwned([], []); return Promise.resolve(); }
    var cl = Q.stu.sb;
    return cl.rpc("student_my_package_list").then(function (r) {
      if (!r.error && Array.isArray(r.data)) return setOwned(r.data, r.data.map(function (x) { return x.id; }));
      // Older database (update19.sql not run yet): fall back to the ids and the packages shown on the page.
      return cl.rpc("student_my_packages").then(function (r2) {
        var ids = (!r2.error && Array.isArray(r2.data) ? r2.data : []).map(Number);
        setOwned(packs.filter(function (p) { return ids.indexOf(Number(p.id)) > -1; }), ids);
      });
    }).catch(function () { setOwned([], []); });
  }
  function setMine(on) {
    mine = !!on && !!me; wantMine = false;
    history.replaceState(null, "", location.pathname + location.search + (mine ? "#my" : ""));
    drawAcct(); drawGrid();
    if (mine) window.scrollTo({ top: 0 });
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
    var sh = e.target.closest("[data-ras-share]");
    if (sh) return sharePack(sh);
    if (e.target.closest("#ras-in")) return openLogin(null);
    if (e.target.closest("#ras-my")) return setMine(!mine);
    if (e.target.closest("#ras-all")) return setMine(false);
    if (e.target.closest("#ras-out")) return Q.stu.logout().then(function () { me = null; mine = false; history.replaceState(null, "", location.pathname + location.search); drawAcct(); loadOwned(); });
    if (e.target.closest("[data-ras-close]") || e.target === pop) return closePop(pop);
    if (e.target.closest("[data-login-close]")) { wanted = null; wantMine = false; closePop(loginPop); }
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
    // A link ending in #my opens My Packages (after login when needed).
    loadOwned().then(function () {
      if (wantMine) { if (me) setMine(true); else openLogin(null); }
      else if (want) buy(want);
    });
  }).catch(closed);
})();
