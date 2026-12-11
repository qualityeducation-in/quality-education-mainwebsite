// Student login helpers, shared by login.html and ras-mains.html.
// Students sign in through Supabase Auth with the id s<mobile>@qualityeducation.in and their own password.
// No email is ever sent; the address is only a login id built from the mobile number.
(function () {
  var Q = window.QE;
  // A separate client with its own storage key: the student login and the admin login (admin.html) are kept
  // apart, so both can stay logged in in the same browser.
  var sb = Q.configured && window.supabase
    ? window.supabase.createClient(Q.url, Q.key, { auth: { storageKey: "qe-student-auth" } }) : null;
  var RE = /^s([6-9]\d{9})@qualityeducation\.in$/;
  Q.stu = {
    sb: sb,
    CATEGORIES: ["GEN", "OBC", "EWS", "SC", "ST", "PH"],
    GENDERS: ["Male", "Female", "Other"],
    STATES: ["Rajasthan", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh",
      "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Sikkim",
      "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh",
      "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"],
    email: function (phone) { return "s" + phone + "@qualityeducation.in"; },
    // Keeps digits only and drops +91 / 0 prefixes; returns "" unless it is a valid 10-digit Indian mobile number.
    cleanPhone: function (v) {
      v = String(v || "").replace(/\D/g, "");
      if (v.length > 10) v = v.slice(-10);
      return /^[6-9]\d{9}$/.test(v) ? v : "";
    },
    fromUser: function (u) {
      var m = RE.exec((u && u.email) || "");
      if (!m) return null; // an admin (or anyone else) is not a student
      var md = u.user_metadata || {};
      return { id: u.id, phone: m[1], name: md.name || "" };
    },
    // Resolves to the logged-in student, or null.
    current: function () {
      if (!sb) return Promise.resolve(null);
      return sb.auth.getSession().then(function (r) {
        return Q.stu.fromUser(r.data && r.data.session && r.data.session.user);
      }).catch(function () { return null; });
    },
    // Saves the profile row from the fields collected at sign-up (also kept in the login's metadata).
    saveProfile: function (p) {
      return sb.rpc("student_profile_save", { p_name: p.name, p_email: p.email, p_father: p.father, p_category: p.category,
        p_gender: p.gender, p_state: p.state, p_city: p.city });
    },
    logout: function () { return sb.auth.signOut({ scope: "local" }).catch(function () {}); }
  };
})();
