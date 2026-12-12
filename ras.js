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
    $("ras-grid").innerHTML = list.map(function (x) { return Q.rasCardHtml(x, true); }).join("")
      || '<div class="ras-none"><p>' + Q.esc(T(mine ? "ras_my_empty" : "ras_empty")) + "</p>" + (mine ? '<button type="button" class="btn" id="ras-all">' + Q.esc(T("ras_my_all")) + "</button>" : "") + "</div>";
    document.querySelectorAll("#ras-grid [data-ras-buy]").forEach(function (b) {
      if (!isOwned(b.dataset.rasBuy)) return;
      // Purchased package: the Buy Now button becomes a link to its content page (tests, uploads, results).
      var tag = document.createElement("a");
      tag.className = "btn sm ras-open"; tag.href = "ras-content.html?p=" + encodeURIComponent(b.dataset.rasBuy);
      tag.textContent = T("ras_content");
      b.replaceWith(tag);
    });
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

  // Payment popup: package and amount, the QR code and UPI ID set in Admin > RAS Mains > Payment, and a WhatsApp
  // button to send the screenshot. The package is assigned by an admin after checking the payment.
  var payPop = $("ras-pay");
  // A package can have its own UPI ID / QR code; when it has neither, the common ones are used.
  // (A package's own UPI ID is never mixed with the common QR code, or the other way round.)
  function paySet(x) {
    var s = Q.SET, wa = String(s.ras_wa || "").replace(/\D/g, "").slice(-10);
    var ownUpi = String((x && x.pay_upi) || "").trim(), ownQr = Q.safeLink(x && x.pay_qr), own = !!(ownUpi || ownQr);
    return {
      upi: own ? ownUpi : String(s.ras_upi || "").trim(),
      name: String((own ? x.pay_name : s.ras_upi_name) || "").trim(),
      qr: own ? ownQr : Q.safeLink(s.ras_qr),
      wa: /^[6-9]\d{9}$/.test(wa) ? wa : ""
    };
  }
  function payReady(x) { var p = paySet(x); return !!(p.upi || p.qr); }
  function openPay(x) {
    var p = paySet(x), price = Number(x.price) || 0;
    $("pay-pack").textContent = x.title;
    $("pay-amount").textContent = price ? Q.inr(price) : "";
    $("pay-amount").parentNode.hidden = !price;
    $("pay-qr-box").hidden = !p.qr; if (p.qr) $("pay-qr").src = p.qr;
    $("pay-upi-box").hidden = !p.upi; $("pay-upi").textContent = p.upi; $("pay-copy").textContent = "Copy";
    $("pay-name-row").hidden = !(p.upi && p.name); $("pay-name").textContent = p.name;
    var wa = $("pay-wa");
    wa.hidden = !p.wa;
    if (p.wa) {
      $("pay-wa-text").textContent = T("ras_pay_wa") + " · " + p.wa;
      wa.href = "https://wa.me/91" + p.wa + "?text=" + encodeURIComponent("Hello, I have paid for " + x.title + (price ? " (" + Q.inr(price) + ")" : "") + ".\nName: " + (me.name || "") + "\nMobile: " + me.phone + "\nI am sharing the payment screenshot.");
    }
    openPop(payPop);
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
    if (payReady(x)) return openPay(x);
    $("ras-pop-pack").textContent = x.title;
    $("ras-pop-enq").href = "index.html?exam=RAS&int=" + encodeURIComponent("Test Series") + "&msg=" + encodeURIComponent("I want to buy the RAS Mains Test Series package: " + x.title + ".") + "#contact";
    openPop(pop);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ras-buy]");
    if (b) return buy(b.dataset.rasBuy);
    if (e.target.closest("#ras-in")) return openLogin(null);
    if (e.target.closest("#ras-my")) return setMine(!mine);
    if (e.target.closest("#ras-all")) return setMine(false);
    if (e.target.closest("#ras-out")) return Q.stu.logout().then(function () { me = null; mine = false; history.replaceState(null, "", location.pathname + location.search); drawAcct(); loadOwned(); });
    if (e.target.closest("[data-ras-close]") || e.target === pop) return closePop(pop);
    if (e.target.closest("[data-pay-close]") || e.target === payPop) return closePop(payPop);
    if (e.target.closest("#pay-copy")) {
      var cb = $("pay-copy"), id = $("pay-upi").textContent;
      var ok = function () { cb.textContent = "Copied"; };
      if (navigator.clipboard) navigator.clipboard.writeText(id).then(ok, function () {});
      else {
        // Older browsers: copy through a temporary text box.
        var box = document.createElement("textarea");
        box.value = id; box.setAttribute("readonly", ""); box.style.position = "fixed"; box.style.opacity = "0";
        payPop.appendChild(box); box.select();
        try { if (document.execCommand("copy")) ok(); } catch (err) {}
        box.remove();
      }
      return;
    }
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
