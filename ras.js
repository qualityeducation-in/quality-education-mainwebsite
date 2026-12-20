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
  var pop = $("ras-pop"), loginPop = $("ras-login"), wanted = null, wantOffer = false;
  function openPop(d) { if (d.showModal) d.showModal(); else d.setAttribute("open", ""); }
  function closePop(d) { if (d.close) d.close(); else d.removeAttribute("open"); }

  // Login / create profile happens in a popup on this page. After it, the student continues with the
  // package whose Buy Now button was pressed (if any).
  var loginForm = Q.stu.mountForm($("lg-holder"), {
    onDone: function (student) {
      me = student; drawAcct(); closePop(loginPop);
      var id = wanted, offer = wantOffer; wanted = null; wantOffer = false;
      loadOwned().then(function () { if (wantMine) setMine(true); else if (id != null) { if (offer) openOffer(id); else buy(id); } });
    }
  });
  function openLogin(id, mode, offer) { wanted = id == null ? null : id; wantOffer = !!offer && id != null; openPop(loginPop); loginForm.show(mode || "in"); }

  // Slim strip above the packages: who is logged in (with Logout), or a login link for visitors.
  // The gender for the profile picture is read once per login from the saved profile.
  function loadGender() {
    var who = me;
    if (!who || who.gender !== undefined) return;
    who.gender = "";
    Q.stu.profile().then(function (p) { if (p && me === who) { who.gender = p.gender || ""; if (p.name) who.name = p.name; drawAcct(); } });
  }
  function drawAcct() {
    var box = $("ras-acct");
    loadGender();
    box.innerHTML = me
      ? '<button type="button" class="prof" id="ras-prof" title="' + Q.esc(T("prof_title") || "My Profile") + '" aria-label="' + Q.esc(T("prof_title") || "My Profile") + '"><span class="pic">' + Q.stu.avatar(me.gender) + "</span>"
        + '<span class="who"><small>' + Q.esc(T("login_as")) + "</small><b>" + Q.esc(me.name || "Student") + " · " + Q.esc(me.phone) + "</b></span></button>"
        + '<span class="acts"><button type="button" class="btn sm' + (mine ? " line" : "") + '" id="ras-my">' + Q.esc(T(mine ? "ras_my_all" : "ras_my")) + "</button>"
        + '<button type="button" class="btn sm line" id="ras-out">' + Q.esc(T("login_out")) + "</button></span>"
      : '<span class="who"></span><button type="button" class="btn sm line" id="ras-in">' + Q.esc(T("login_link")) + "</button>";
    box.classList.toggle("guest", !me);
    box.hidden = false;
  }

  // Packages the logged-in student already has (assigned by an admin). Their Buy Now button becomes a "Purchased" label.
  function isOwned(id) { return owned.indexOf(Number(id)) > -1; }
  // "My Packages" shows only the packages of the logged-in student; the normal view shows every package.
  // My Packages: one compact row per package with the purchase date, the Content button and the days left.
  var DAY = 86400000;
  function istDay(v) {
    // Calendar day in India as a UTC timestamp, from a date ("2026-12-10") or a time.
    if (!v) return null;
    var s = /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : new Date(v).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    var p = s.split("-").map(Number);
    return p.length === 3 && !isNaN(p[0]) ? Date.UTC(p[0], p[1] - 1, p[2]) : null;
  }
  function dayText(ms) { return new Date(ms).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }); }
  function myRow(x) {
    var e = Q.esc, got = istDay(x.assigned_at), end = istDay(x.valid_till), today = istDay(new Date());
    var img = Q.safeLink(x.image_url), days = "";
    if (x.expired) days = '<span class="my-days over">' + e(T("ras_my_expired")) + "</span>";
    else if (end !== null) {
      var left = Math.max(0, Math.round((end - today) / DAY)), total = got !== null ? Math.max(left, Math.round((end - got) / DAY)) : 0;
      days = '<span class="my-days">' + e(T("ras_my_days")) + " " + left + (total ? "/" + total : "") + "</span>";
    }
    return '<article class="my-row' + (x.expired ? " over" : "") + '">'
      + '<span class="my-tag' + (x.free ? " free" : "") + '">' + e(T(x.free ? "ras_my_free" : "ras_my_paid")) + "</span>"
      + '<span class="my-pic">' + (img ? '<img src="' + e(img) + '" alt="" loading="lazy">' : "RAS Mains") + "</span>"
      + '<h3 class="my-title">' + e(x.title) + "</h3>"
      + '<a class="btn sm my-open" href="ras-content.html?p=' + encodeURIComponent(x.id) + '">' + e(T("ras_content")) + "</a>"
      + '<p class="my-got">' + (got !== null ? e(T("ras_my_bought")) + " " + e(dayText(got)) : "") + "</p>"
      + days + "</article>";
  }
  function drawGrid() {
    var list = mine ? myPacks : packs;
    $("ras-head").hidden = mine; $("ras-my-head").hidden = !mine;
    $("ras-grid").classList.toggle("mine", mine && list.length > 0);
    $("ras-grid").innerHTML = list.map(function (x) { return mine ? myRow(x) : Q.rasCardHtml(x, true); }).join("")
      || '<div class="ras-none"><p>' + Q.esc(T(mine ? "ras_my_empty" : "ras_empty")) + "</p>" + (mine ? '<button type="button" class="btn" id="ras-all">' + Q.esc(T("ras_my_all")) + "</button>" : "") + "</div>";
    document.querySelectorAll("#ras-grid [data-ras-buy]").forEach(function (b) {
      if (!isOwned(b.dataset.rasBuy)) return;
      // Purchased package: the Buy Now button becomes a link to its content page (tests, uploads, results).
      var tag = document.createElement("a");
      tag.className = "btn sm ras-open"; tag.href = "ras-content.html?p=" + encodeURIComponent(b.dataset.rasBuy);
      tag.textContent = T("ras_content");
      b.replaceWith(tag);
      // A purchased package needs no offer button.
      var off = document.querySelector('#ras-grid [data-ras-offer="' + b.dataset.rasBuy + '"]');
      if (off) off.remove();
    });
  }
  // "More Offers" popup: a message from the team with a call button and a WhatsApp button. Text and numbers come from the admin.
  var offerPop = $("ras-offer");
  function tenDigits(v) { var d = String(v || "").replace(/\D/g, "").slice(-10); return /^[6-9]\d{9}$/.test(d) ? d : ""; }
  function openOffer(id) {
    var x = packs.concat(myPacks).filter(function (p) { return String(p.id) === String(id); })[0];
    if (!x) return;
    // The offer is shown only to a logged-in student, so that the team knows who asked for it.
    if (!me) return openLogin(x.id, "in", true);
    if (isOwned(x.id)) return;
    // Record the interest for Admin > RAS Mains > Payment. A failure here never blocks the popup.
    try { Q.stu.sb.rpc("ras_offer_click", { p_package: x.id }).then(function () {}, function () {}); } catch (err) {}
    var s = Q.SET || {}, wa = tenDigits(T("ras_offer_wa_no")) || tenDigits(s.ras_wa) || tenDigits(s.phone), call = tenDigits(T("ras_offer_call_no")) || tenDigits(s.phone) || wa;
    $("ras-offer-pack").textContent = x.title;
    $("ras-offer-call").hidden = !call; if (call) $("ras-offer-call").href = "tel:+91" + call;
    $("ras-offer-wa").hidden = !wa;
    if (wa) $("ras-offer-wa").href = "https://wa.me/91" + wa + "?text=" + encodeURIComponent("Hello, I want to know the offers on " + x.title + ".");
    openPop(offerPop);
  }
  // Offline centres: CEN.list holds the active centres, CEN.packs the ids of the packages that show them.
  var CEN = { list: [], packs: [] };
  function withCentres(list) {
    (list || []).forEach(function (p) { p.centres = CEN.list.length && CEN.packs.indexOf(Number(p.id)) > -1 ? CEN.list : null; });
    return list;
  }
  function setOwned(list, ids) { myPacks = withCentres(list); owned = ids.map(Number); drawGrid(); }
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

  // ---------- Razorpay ----------
  // The order is created by the database (which holds the secret key), the Razorpay window takes the payment,
  // and the database checks Razorpay's signature before the package is assigned.
  var msgPop = $("ras-msg"), RZ_FLAG = "qe_rz_pending";
  function rzOn() { return (Q.SET.ras_pay_mode || "") === "razorpay"; }
  function showMsg(title, pack, text, btnText, btnHref) {
    $("ras-msg-title").textContent = title; $("ras-msg-pack").textContent = pack || ""; $("ras-msg-text").textContent = text || "";
    var b = $("ras-msg-btn"); b.hidden = !btnText; b.textContent = btnText || ""; if (btnHref) b.href = btnHref;
    openPop(msgPop);
  }
  function rzScript() {
    if (window.Razorpay) return Promise.resolve();
    return new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = ok;
      s.onerror = function () { bad({ message: "The payment window could not be loaded. Please check your internet connection." }); };
      document.head.appendChild(s);
    });
  }
  function rzFlag(on) { try { if (on) localStorage.setItem(RZ_FLAG, "1"); else localStorage.removeItem(RZ_FLAG); } catch (err) {} }
  function rzPay(x) {
    var btn = document.querySelector('[data-ras-buy="' + x.id + '"]'), old = btn ? btn.textContent : "";
    var busy = function (on) { if (btn) { btn.disabled = on; btn.textContent = on ? T("ras_rz_wait") : old; } };
    var fail = function (err) {
      busy(false);
      // If online payment is not available right now, fall back to UPI / QR when it is set up.
      if (/GATEWAY_|NO_PRICE/.test((err && err.message) || "") && payReady(x)) return openPay(x);
      if (/ALREADY_OWNED/.test((err && err.message) || "")) return loadOwned();
      showMsg(T("ras_buy"), x.title, Q.stu.errText(err, "The payment could not be started. Please try again."));
    };
    busy(true);
    Promise.all([Q.stu.sb.rpc("ras_pay_start", { p_package: x.id }), rzScript()]).then(function (r) {
      if (r[0].error) throw r[0].error;
      var o = r[0].data;
      busy(false);
      rzFlag(true);
      new window.Razorpay({
        key: o.key, order_id: o.order_id, amount: o.amount, currency: "INR",
        name: T("brand_name"), description: o.title,
        prefill: { name: o.name, email: o.email, contact: "+91" + o.phone },
        notes: { package: o.title },
        theme: { color: "#0A1640" },
        handler: function (res) {
          showMsg(T("ras_rz_checking"), x.title, "");
          Q.stu.sb.rpc("ras_pay_verify", { p_order: res.razorpay_order_id, p_payment: res.razorpay_payment_id, p_signature: res.razorpay_signature }).then(function (v) {
            if (v.error) throw v.error;
            rzFlag(false);
            return loadOwned().then(function () { showMsg(T("ras_rz_ok_title"), x.title, T("ras_rz_ok_text"), T("ras_content"), "ras-content.html?p=" + encodeURIComponent(x.id)); });
          }).catch(function () {
            // Paid, but not confirmed yet: the next visit checks again (ras_pay_recheck).
            showMsg(T("ras_rz_ok_title"), x.title, T("ras_rz_late") + " (" + res.razorpay_payment_id + ")");
          });
        }
      }).open();
    }).catch(fail);
  }
  // A payment that was made but not confirmed (page closed, network lost) is confirmed on the next visit.
  function rzRecheck() {
    var pending = false;
    try { pending = localStorage.getItem(RZ_FLAG) === "1"; } catch (err) {}
    if (!me || !pending) return Promise.resolve();
    return Q.stu.sb.rpc("ras_pay_recheck").then(function (r) {
      if (r.error) return;
      rzFlag(false);
      if (r.data && r.data.assigned > 0) return loadOwned();
    }, function () {});
  }

  // Buy Now. A visitor gets the login popup first and then continues with the same package.
  // For a logged-in student: open the package's Buy Now link if it has one; otherwise show the
  // "online purchase opens soon" message with an Enquire button (online purchase is the next step).
  // Free package: the student confirms in a popup, then it is added to My Packages (this also records the
  // enrolment for the admin) and the My Packages view opens.
  var freePop = $("ras-free"), freePack = null;
  function openFree(x) {
    freePack = x; $("ras-free-pack").textContent = x.title; $("ras-free-ok").disabled = false;
    openPop(freePop);
  }
  function claimFree(x) {
    $("ras-free-ok").disabled = true;
    Q.stu.sb.rpc("ras_claim_free", { p_package: x.id }).then(function (r) {
      closePop(freePop);
      if (r.error) {
        var m = r.error.message || "";
        return showMsg(T("ras_free_btn"), x.title, /PACKAGE_EXPIRED/.test(m) ? T("ras_expired_msg")
          : /function|schema cache/i.test(m) ? "Free packages are being set up. Please try again in a little while." : Q.stu.errText(r.error, "This package could not be opened. Please try again."));
      }
      loadOwned().then(function () {
        setMine(true);
        showMsg(T("ras_free_done_title"), x.title, T("ras_free_done"), T("ras_content"), "ras-content.html?p=" + encodeURIComponent(x.id));
      });
    }, function (e) { closePop(freePop); showMsg(T("ras_free_btn"), x.title, Q.stu.errText(e, "This package could not be opened. Please try again.")); });
  }
  // Offline centres popup: every centre of the package with address, timing, phone and map link.
  var cenPop = $("ras-cen"), cenPack = null;
  function openCentres(x) {
    cenPack = x;
    var mineAlready = isOwned(x.id), canBuy = !mineAlready && !x.expired;
    $("ras-cen-pack").textContent = x.title;
    $("ras-cen-title").textContent = T(canBuy ? "ras_cen_title" : "ras_cen_title_view");
    $("ras-cen-list").innerHTML = x.centres.map(function (c) {
      var map = Q.safeLink(c.map_url), ph = String(c.phone || "").replace(/[^0-9+]/g, "");
      return '<label class="cen-item"><input type="radio" name="ras-cen-pick" value="' + Q.esc(c.id) + '"' + (canBuy ? "" : " hidden") + (x.centres.length === 1 && canBuy ? " checked" : "") + ">"
        + '<span class="cen-body"><b>' + Q.esc(c.name || c.city) + "</b>" + (c.city && c.name ? '<i class="cen-city">' + Q.esc(c.city) + "</i>" : "")
        + (c.address ? '<span class="cen-ad">' + Q.esc(c.address) + "</span>" : "")
        + (c.timing ? '<span class="cen-ad">' + Q.esc(c.timing) + "</span>" : "")
        + '<span class="cen-links">' + (ph ? '<a href="tel:' + Q.esc(ph) + '">' + Q.esc(c.phone) + "</a>" : "")
        + (map ? '<a href="' + Q.esc(map) + '" target="_blank" rel="noopener">' + Q.esc(T("ras_cen_map")) + "</a>" : "") + "</span></span></label>";
    }).join("");
    $("ras-cen-note").hidden = !canBuy;
    $("ras-cen-ok").hidden = !canBuy;
    $("ras-cen-ok").textContent = T(x.free ? "ras_cen_ok_free" : "ras_cen_ok");
    $("ras-cen-msg").textContent = "";
    openPop(cenPop);
  }
  function centreNext() {
    var x = cenPack, pick = cenPop.querySelector('input[name="ras-cen-pick"]:checked'), btn = $("ras-cen-ok"), msg = $("ras-cen-msg");
    if (!x) return;
    if (!pick) { msg.textContent = T("ras_cen_need"); return; }
    // Login comes first; after it the same popup opens again.
    if (!me) { closePop(cenPop); return openLogin(x.id); }
    btn.disabled = true; msg.textContent = "";
    Q.stu.sb.rpc("ras_centre_choose", { p_package: x.id, p_centre: Number(pick.value) }).then(function (r) {
      btn.disabled = false;
      if (r.error) { msg.textContent = Q.stu.errText(r.error, "Your centre could not be saved. Please try again."); return; }
      x.centreDone = true; closePop(cenPop); buy(x.id);
    }, function (e) { btn.disabled = false; msg.textContent = Q.stu.errText(e, "Your centre could not be saved. Please try again."); });
  }
  function buy(id) {
    var x = packs.filter(function (p) { return String(p.id) === String(id); })[0];
    if (!x) return;
    if (x.expired) return;
    if (!me) return openLogin(x.id);
    if (isOwned(x.id)) { if (x.free) location.href = "ras-content.html?p=" + encodeURIComponent(x.id); return; }
    // Offline package with centres: the student chooses a centre first, then the purchase goes on.
    if (x.centres && x.centres.length && !x.centreDone) return openCentres(x);
    if (x.free) return openFree(x);
    var link = Q.safeLink(x.buy_url);
    if (link) { location.href = link; return; }
    // Online payment (Razorpay) when it is switched on in Admin > RAS Mains > Payment; otherwise UPI / QR.
    if (rzOn() && Number(x.price) > 0) return rzPay(x);
    if (payReady(x)) return openPay(x);
    $("ras-pop-pack").textContent = x.title;
    $("ras-pop-enq").href = "index.html?exam=RAS&int=" + encodeURIComponent("Test Series") + "&msg=" + encodeURIComponent("I want to buy the RAS Mains Test Series package: " + x.title + ".") + "#contact";
    openPop(pop);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ras-buy]");
    if (b) return buy(b.dataset.rasBuy);
    if (e.target.closest("#ras-free-ok")) return freePack && claimFree(freePack);
    if (e.target.closest("[data-free-close]") || e.target === freePop) return closePop(freePop);
    var cb = e.target.closest("[data-ras-centres]");
    if (cb) { var cx = packs.concat(myPacks).filter(function (p) { return String(p.id) === String(cb.dataset.rasCentres); })[0]; if (cx && cx.centres) openCentres(cx); return; }
    if (e.target.closest("#ras-cen-ok")) return centreNext();
    if (e.target.closest("[data-cen-close]") || e.target === cenPop) return closePop(cenPop);
    var ob = e.target.closest("[data-ras-offer]");
    if (ob) return openOffer(ob.dataset.rasOffer);
    if (e.target.closest("[data-offer-close]") || e.target === offerPop) return closePop(offerPop);
    // Home in the header: from My Packages it goes back to the list of all packages; from that list it opens the main website.
    if (mine && e.target.closest("#ras-home")) { e.preventDefault(); setMine(false); return window.scrollTo({ top: 0 }); }
    if (e.target.closest("#ras-in")) return openLogin(null);
    if (e.target.closest("#ras-prof")) return Q.stu.openProfile(function (p) { if (me) { me.name = p.name; me.gender = p.gender; drawAcct(); } });
    if (e.target.closest("#ras-my")) return setMine(!mine);
    if (e.target.closest("#ras-all")) return setMine(false);
    if (e.target.closest("#ras-out")) return Q.stu.logout().then(function () { me = null; mine = false; history.replaceState(null, "", location.pathname + location.search); drawAcct(); loadOwned(); });
    if (e.target.closest("[data-ras-close]") || e.target === pop) return closePop(pop);
    if (e.target.closest("[data-pay-close]") || e.target === payPop) return closePop(payPop);
    if (e.target.closest("[data-msg-close]") || e.target === msgPop) return closePop(msgPop);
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
    if (e.target.closest("[data-login-close]")) { wanted = null; wantOffer = false; wantMine = false; closePop(loginPop); }
  });

  if (!sb) return closed();
  // The centres are optional: before update39.sql is run this answer is an error and the page works as before.
  var cenLoad = sb.rpc("ras_centres_public").then(function (c) { return c && !c.error && c.data ? c.data : null; }, function () { return null; });
  Promise.all([sb.rpc("ras_mains_public", key ? { p_key: key } : {}), sb.from("settings").select("*"), Q.stu.current(), cenLoad]).then(function (r) {
    if (!r[1].error) Q.loadSettings(r[1].data);
    var d = r[0].data;
    if (r[0].error || !d || !d.open) return closed();
    texts();
    if (r[3]) { CEN.list = r[3].centres || []; CEN.packs = (r[3].packages || []).map(Number); }
    me = r[2]; packs = withCentres(d.packages || []);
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
    loadOwned().then(rzRecheck).then(function () {
      if (wantMine) { if (me) setMine(true); else openLogin(null); }
      else if (want) buy(want);
    });
  }).catch(closed);
})();
