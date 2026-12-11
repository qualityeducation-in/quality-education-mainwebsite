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

  // Buy Now: online purchase is not built yet, so a short message with an Enquire button is shown.
  // (If the package has a Buy Now link, the button opens that link directly; see cards.js.)
  var pop = $("ras-pop");
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ras-buy]");
    if (b) {
      var title = b.dataset.rasBuy;
      $("ras-pop-pack").textContent = title;
      $("ras-pop-enq").href = "index.html?exam=RAS&int=" + encodeURIComponent("Test Series") + "&msg=" + encodeURIComponent("I want to buy the RAS Mains Test Series package: " + title + ".") + "#contact";
      if (pop.showModal) pop.showModal(); else pop.setAttribute("open", "");
      return;
    }
    if (e.target.closest("[data-ras-close]") || e.target === pop) { if (pop.close) pop.close(); else pop.removeAttribute("open"); }
  });

  if (!sb) return closed();
  Promise.all([sb.rpc("ras_mains_public", key ? { p_key: key } : {}), sb.from("settings").select("*")]).then(function (r) {
    if (!r[1].error) Q.loadSettings(r[1].data);
    var d = r[0].data;
    if (r[0].error || !d || !d.open) return closed();
    texts();
    var rows = d.packages || [];
    $("ras-grid").innerHTML = rows.map(function (x) { return Q.rasCardHtml(x, true); }).join("") || '<p class="load-note">' + Q.esc(T("ras_empty")) + "</p>";
    $("ras-load").hidden = true; $("ras-closed").hidden = true; $("ras-open").hidden = false;
  }).catch(closed);
})();
