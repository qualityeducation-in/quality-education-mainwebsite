// Student login / create profile page (login.html).
// After a successful login the student is sent back to the page named in ?next= (default: ras-mains.html).
(function () {
  var Q = window.QE, T = Q.T, stu = Q.stu, sb = stu.sb;
  var $ = function (id) { return document.getElementById(id); };
  $("year").textContent = new Date().getFullYear();

  // Only pages of this website are allowed as the return address.
  var next = new URLSearchParams(location.search).get("next") || "";
  if (!/^[a-z0-9-]+\.html(\?[A-Za-z0-9=&%_.-]*)?$/.test(next) || /^login\.html/.test(next)) next = "ras-mains.html";
  $("lg-back").href = next;
  function goNext() { location.replace(next); }

  function say(id, text, ok) { var m = $(id); m.textContent = text || ""; m.className = "msg " + (ok ? "ok" : "err"); }
  function busy(btn, on) { btn.disabled = on; btn.classList.toggle("busy", on); }
  function show(mode) {
    ["in", "up", "me"].forEach(function (k) { $("lg-" + k).hidden = k !== mode; });
    $("lg-tabs").hidden = mode === "me";
    $("lg-tab-in").classList.toggle("on", mode === "in"); $("lg-tab-up").classList.toggle("on", mode === "up");
    say("in-msg", ""); say("up-msg", "");
    var first = mode === "in" ? $("in-phone") : mode === "up" ? $("up-name") : null;
    if (first && window.matchMedia("(min-width:700px)").matches) first.focus();
  }
  function showMe(me) {
    $("lg-me-name").textContent = (me.name || "Student") + " (" + me.phone + ")";
    show("me");
  }
  function netError(e) { return e && /fetch|network/i.test(e.message || "") ? "No internet connection. Please try again." : "Something went wrong. Please try again."; }

  // Make sure the profile row exists (it is created at sign-up; this repairs it if that call was interrupted).
  function ensureProfile(user) {
    var md = (user && user.user_metadata) || {};
    return sb.rpc("student_me").then(function (r) {
      if (r.error || r.data || !md.name) return;
      return stu.saveProfile(md);
    }).catch(function () {});
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-mode]");
    if (t) { e.preventDefault(); return show(t.dataset.mode); }
    var eye = e.target.closest("[data-eye]");
    if (eye) { var inp = $(eye.dataset.eye), on = inp.type === "password"; inp.type = on ? "text" : "password"; eye.textContent = on ? "Hide" : "Show"; return; }
    if (e.target.closest("#lg-forgot")) { e.preventDefault(); $("lg-forgot-box").hidden = !$("lg-forgot-box").hidden; return; }
    if (e.target.closest("#lg-go")) return goNext();
    if (e.target.closest("#lg-out")) return stu.logout().then(function () { show("in"); });
  });

  $("in-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var phone = stu.cleanPhone($("in-phone").value), pass = $("in-pass").value, btn = $("in-btn");
    if (!phone) { $("in-phone").focus(); return say("in-msg", "Enter your 10-digit mobile number."); }
    if (!pass) { $("in-pass").focus(); return say("in-msg", "Enter your password."); }
    busy(btn, true); say("in-msg", "");
    sb.auth.signInWithPassword({ email: stu.email(phone), password: pass }).then(function (r) {
      if (r.error) {
        busy(btn, false);
        return say("in-msg", /invalid login/i.test(r.error.message || "") ? "Mobile number or password is incorrect. If you are new here, create a new profile." : netError(r.error));
      }
      return ensureProfile(r.data.user).then(goNext);
    }).catch(function (err) { busy(btn, false); say("in-msg", netError(err)); });
  });

  $("up-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var val = function (id) { return $(id).value.replace(/\s+/g, " ").trim(); };
    var bad = function (id, text) { $(id).focus(); return say("up-msg", text); };
    var phone = stu.cleanPhone($("up-phone").value), pass = $("up-pass").value, btn = $("up-btn");
    var p = { name: val("up-name"), email: val("up-email").toLowerCase(), phone: phone, father: val("up-father"), category: $("up-category").value,
      gender: $("up-gender").value, state: $("up-state").value, city: val("up-city") };
    if (p.name.length < 2) return bad("up-name", "Enter your full name.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email)) return bad("up-email", "Enter a valid Mail ID (for example name@gmail.com).");
    if (!phone) return bad("up-phone", "Enter a valid 10-digit mobile number.");
    if (p.father.length < 2) return bad("up-father", "Enter your father's name.");
    if (!p.category) return bad("up-category", "Select your category.");
    if (!p.gender) return bad("up-gender", "Select your gender.");
    if (!p.state) return bad("up-state", "Select your state.");
    if (p.city.length < 2) return bad("up-city", "Enter your city.");
    if (pass.length < 6) return bad("up-pass", "The password must have at least 6 characters.");
    busy(btn, true); say("up-msg", "");
    sb.auth.signUp({ email: stu.email(phone), password: pass, options: { data: p } }).then(function (r) {
      if (r.error) {
        busy(btn, false);
        if (/already registered|already exists/i.test(r.error.message || "")) {
          $("in-phone").value = phone; show("in");
          return say("in-msg", "This mobile number already has a profile. Please login with your password.");
        }
        return say("up-msg", /password/i.test(r.error.message || "") ? "Please choose a stronger password (at least 6 characters)." : netError(r.error));
      }
      if (!r.data || !r.data.session) { busy(btn, false); return say("up-msg", "New profiles cannot be created right now. Please contact us."); }
      return stu.saveProfile(p).then(goNext, goNext);
    }).catch(function (err) { busy(btn, false); say("up-msg", netError(err)); });
  });

  function options(id, list, first, chosen) {
    $(id).innerHTML = (first ? '<option value="">' + Q.esc(first) + "</option>" : "")
      + list.map(function (v) { return "<option" + (v === chosen ? " selected" : "") + ">" + Q.esc(v) + "</option>"; }).join("");
  }
  options("up-category", stu.CATEGORIES, "Select category");
  options("up-gender", stu.GENDERS, "Select gender");
  options("up-state", stu.STATES, "", "Rajasthan");

  function start() {
    Q.applyTexts();
    document.title = T("login_title") + " | " + T("brand_name");
    var phone = (Q.SET.phone || "").replace(/\D/g, "").slice(-10);
    if (phone) { $("lg-call").href = "tel:+91" + phone; $("lg-call").textContent = "Call " + phone; $("lg-call").hidden = false; }
    stu.current().then(function (me) { $("lg-load").hidden = true; $("lg-card").hidden = false; if (me) showMe(me); else show(location.hash === "#new" ? "up" : "in"); });
  }
  if (!Q.sb) return start();
  Q.sb.from("settings").select("*").then(function (r) { if (!r.error) Q.loadSettings(r.data); start(); }, start);
})();
