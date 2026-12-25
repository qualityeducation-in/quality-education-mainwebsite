// Student login / create profile page (login.html). The form itself lives in student.js.
// After a successful login the student is sent back to the page named in ?next= (default: ras-mains.html).
(function () {
  var Q = window.QE, T = Q.T, stu = Q.stu;
  var $ = function (id) { return document.getElementById(id); };
  $("year").textContent = new Date().getFullYear();

  // Only pages of this website are allowed as the return address.
  var next = new URLSearchParams(location.search).get("next") || "";
  if (!/^[a-z0-9-]+(\.html)?(\?[A-Za-z0-9=&%_.-]*)?$/.test(next) || /^login(\.html)?(\?|$)/.test(next)) next = "ras-mains";
  $("lg-back").href = next;
  function goNext() { location.replace(next); }

  var form = stu.mountForm($("lg-holder"), { onDone: goNext });
  function showForm(mode) { $("lg-holder").hidden = false; $("lg-me").hidden = true; form.show(mode); }
  function showMe(me) {
    $("lg-me-name").textContent = (me.name || "Student") + " (" + me.phone + ")";
    $("lg-holder").hidden = true; $("lg-me").hidden = false;
  }
  $("lg-go").addEventListener("click", goNext);
  $("lg-out").addEventListener("click", function () { stu.logout().then(function () { showForm("in"); }); });

  function start() {
    Q.applyTexts();
    document.title = T("login_title") + " | " + T("brand_name");
    form.setPhone(Q.SET.phone);
    stu.current().then(function (me) {
      $("lg-load").hidden = true; $("lg-card").hidden = false;
      if (me) showMe(me); else showForm(location.hash === "#new" ? "up" : "in");
    });
  }
  if (!Q.sb) return start();
  Q.sb.from("settings").select("*").then(function (r) { if (!r.error) Q.loadSettings(r.data); start(); }, start);
})();
