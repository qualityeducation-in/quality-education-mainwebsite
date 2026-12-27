(function () {
  var Q = window.QE, sb = Q.sb, esc = Q.esc;
  var $ = function (id) { return document.getElementById(id); };

  /* Har list ki definition. Naya field jodna ho to yahin jodein (aur Supabase table mein column bhi). */
  var itemFields = [
    ["title", "Title", "text", 150, true],
    ["exam", "Exam", "select", Q.EXAMS],
    ["tag", "Badge (e.g. Most Popular)", "text", 40],
    ["meta", 'Highlights, separated by " · " (e.g. 12 Months · PDF Notes)', "text", 120],
    ["descr", "Description", "textarea", 500],
    ["image_url", "Thumbnail photo", "image"],
    ["price", 'Price (₹). Leave empty to show "Enquire for price"', "number"],
    ["mrp", "MRP (₹). Shown struck through next to the price (optional)", "number"],
    ["video_url", "Demo video link (YouTube or Instagram, optional)", "text", 300],
    ["buy_url", 'Buy Now link. The page where the student buys this item. Leave empty to show the "Enquire" button instead', "text", 500],
    ["sort", "Display order (lower number first)", "number"],
    ["is_free", "Free", "check"],
    ["is_active", "Show on website", "check"]
  ];
  // Paper ke form ki dono list (code aur symbol) database se bharti hain; neeche loadPaperMeta() dekhein.
  var CODE_OPTS = [["", "Select paper code"]], SYM_OPTS = [["", "No symbol"]];
  var ENT = {
    courses: { label: "Video Courses", one: "Video Course", table: "items", fixed: { kind: "course" }, fields: itemFields, cols: ["title", "exam", "price", "video_url", "is_active"] },
    tests: { label: "Test Series", one: "Test Series", table: "items", fixed: { kind: "test" }, fields: itemFields, cols: ["title", "exam", "price", "is_active"] },
    // RAS Mains Test Series packages (ras-mains.html and the home page section). SQL: update16.sql
    rasmains: {
      // Paid packages only: the free package has its own tab (RAS Mains > Free Content).
      label: "RAS Mains", one: "Package", table: "ras_packages", fixed: { is_free: false }, cols: ["title", "price", "enrolled", "sort", "is_active"],
      activeLabels: ["Published", "Unpublished"],
      fields: [
        ["title", "Package name (e.g. RAS Mains Complete Test Series)", "text", 150, true],
        ["tag", "Badge (e.g. Most Popular)", "text", 40],
        ["meta", 'Highlights, separated by " · " (e.g. 20 Tests · Hindi Medium · Copy Evaluation)', "text", 120],
        ["descr", "Short description", "textarea", 500],
        ["features", "What the student gets. One point per line; each line is shown with a tick mark on the page", "textarea", 1500],
        ["image_url", "Thumbnail photo", "image"],
        ["price", 'Price (₹). Leave empty to show "Enquire for price"', "number"],
        ["mrp", "MRP (₹). Shown struck through next to the price (optional)", "number"],
        ["centres_on", "Offline centres: show the centres (Centres tab) on this package. The cities appear on the card, and before payment the student must choose a centre", "check"],
        ["top_copies_on", "Top 5 copies: in the rank list of a result, students of this package can download the copies of the top 5 students", "check"],
        ["dash_on", "Dashboard: show the Dashboard button (My Performance, Improvement Plan, Score Trend) to the students of this package", "check"],
        ["valid_days", "Validity in days (required). Every student gets the package for this many days, counted from the day of purchase or assignment. Example: 365", "number"],
        ["valid_till", "Valid till (optional). Last day on which students can buy this package and open its content. Leave empty for no end date", "date"],
        ["buy_url", "Buy Now link (optional). If a link is added, Buy Now opens it. Leave empty for now: Buy Now then shows a short message with an Enquire button", "text", 500],
        ["pay_upi", "UPI ID for this package only (optional). Leave empty to use the common UPI ID from the Payment tab", "text", 80],
        ["pay_name", "Name on that UPI account (optional)", "text", 60],
        ["pay_qr", "QR code for this package only (optional)", "image", "Leave empty to use the common QR code from the Payment tab. If you add a UPI ID or a QR code here, only these are shown for this package."],
        ["sort", "Display order (lower number first)", "number"],
        ["is_active", "Published: the package is shown on the RAS Mains page and the home page. When it is unpublished it leaves those pages and cannot be bought, but students who already have it still see it in My Packages and can use its content", "check"]
      ]
    },
    books: {
      label: "Books", one: "Book", table: "items", fixed: { kind: "book" }, cols: ["title", "exam", "price", "is_active"],
      hint: "Every book added here appears as a card in the Books section of the website. If the price is left empty, \"Enquire for price\" is shown.",
      fields: itemFields.map(function (f) {
        if (f[0] === "meta") return ["meta", 'Highlights, separated by " · " (e.g. 450 Pages · PYQ 2018-2024)', "text", 120];
        if (f[0] === "price") return ["price", 'Price (₹). Leave empty to show "Enquire for price"', "number"];
        if (f[0] === "video_url") return ["video_url", "Book video link (YouTube or Instagram, optional)", "text", 300];
        return f;
      })
    },
    reels: {
      label: "Videos / Reels", one: "Video", table: "reels", fixed: {}, cols: ["title", "url", "is_active"],
      hint: "Paste the link of an Instagram reel or a YouTube video. The website shows its thumbnail on a card, and the video plays in the same box when clicked. A channel or profile link opens in a new tab.",
      fields: [
        ["title", "Title", "text", 100, true],
        ["subtitle", "Subtitle (e.g. Faculty Reel)", "text", 100],
        ["url", "Instagram reel or YouTube video link", "text", 300, true],
        ["image_url", "Thumbnail photo", "image", "YouTube thumbnails are added automatically, so no image is needed here. For an Instagram reel, upload a portrait image (720 × 1280 recommended); otherwise the card shows a plain colour. JPG, PNG or WebP.", false, "tall"],
        ["sort", "Display order (lower number first)", "number"],
        ["is_active", "Show on website", "check"]
      ]
    },
    docs: {
      label: "PDFs", one: "PDF", table: "docs", fixed: {}, order: "created_at", cols: ["title", "category", "file_url", "is_active"],
      hint: "Every PDF added here appears on the Resources page of the website, in the section you choose, with View and Download buttons. The newest PDF is listed first.",
      fields: [
        ["title", "PDF title (e.g. 25 November 2026 Current Affairs)", "text", 150, true],
        ["category", "Section", "select", Q.DOC_CATS.map(function (c) { return [c[0], Q.TEXT[c[1]]]; })],
        ["descr", "Short description (optional)", "text", 200],
        ["file_url", "PDF file", "pdf", "Choose a PDF from your computer (up to 20 MB). If the PDF is hosted elsewhere, such as Google Drive, paste its link in the box above instead.", true],
        ["is_active", "Show on website", "check"]
      ]
    },
    papers: {
      label: "Paper Download", one: "Paper", table: "papers", fixed: {}, order: "created_at", folder: "papers",
      cols: ["code", "symbol_id", "title", "downloads", "file_url", "is_active"],
      fields: [
        ["code", "Paper code", "select", CODE_OPTS, true],
        ["symbol_id", "Symbol printed on the paper", "select", SYM_OPTS],
        ["title", "Title (optional). Leave empty to use \"CET Answer Key 2026\" with the code and symbol", "text", 100],
        ["file_url", "PDF", "pdf", "Choose the PDF from your computer (up to 20 MB). If the PDF is hosted elsewhere, such as Google Drive, paste its link in the box above instead.", true],
        ["is_active", "Available for download", "check"]
      ]
    },
    // Paper Download > Codes & Symbols mein dikhta hai, upar alag tab nahi banta.
    // The free package behind the Free Content button of the website (RAS Mains > Free Content > Free Package).
    rfree: {
      label: "RAS Mains Free Content", one: "Free Package", table: "ras_packages", fixed: { is_free: true }, hidden: true, cols: ["title", "enrolled", "sort", "is_active"],
      activeLabels: ["Published", "Unpublished"],
      fields: [
        ["title", "Name of the free content (shown as the heading of its page)", "text", 150, true],
        ["descr", "Short description (optional)", "textarea", 500],
        ["image_url", "Picture (optional, shown in My Packages)", "image"],
        ["valid_days", "Validity in days (required). Every student keeps the free content for this many days from the day of the first click. Example: 365", "number"],
        ["sort", "Display order (lower number first)", "number"],
        ["is_active", "Published: the Free Content button on the RAS Mains page opens this. When it is unpublished, new students cannot open it; students who already have it keep it in My Packages", "check"]
      ]
    },
    // Feedback sent by students from their account menu (Admin > RAS Mains > Feedback). Only published feedback is shown on the RAS Mains page.
    rfeedback: {
      label: "RAS Mains", one: "Feedback", table: "ras_feedback", fixed: {}, hidden: true, order: "created_at", cols: ["name", "rating", "body", "is_active"],
      activeLabels: ["Published", "Pending"],
      fields: [
        ["name", "Student name (shown with the feedback)", "text", 80, true],
        ["rating", "Stars (1 to 5)", "number"],
        ["body", "Feedback text", "textarea", 500],
        ["is_active", "Published: show this feedback at the end of the RAS Mains page", "check"]
      ]
    },
    // Offline centres of RAS Mains (Admin > RAS Mains > Centres). Shown on packages whose "Offline centres" switch is on.
    rcentres: {
      label: "RAS Mains", one: "Centre", table: "ras_centres", fixed: {}, hidden: true, cols: ["city", "name", "phone", "sort", "is_active"],
      fields: [
        ["city", "City (shown on the package card, e.g. Jaipur)", "text", 40, true],
        ["name", "Centre name (e.g. Quality Education, Gopalpura)", "text", 100, true],
        ["address", "Full address", "textarea", 300],
        ["timing", "Timing (e.g. 10 am to 6 pm, Monday to Saturday)", "text", 100],
        ["phone", "Phone number of the centre", "text", 20],
        ["map_url", "Google Maps link (optional)", "text", 300],
        ["sort", "Display order (lower number first)", "number"],
        ["is_active", "Show to students", "check"]
      ]
    },
    psymbols: {
      label: "Paper Download", one: "Symbol", table: "paper_symbols", fixed: {}, hidden: true, cols: ["name", "image_url", "sort"],
      imgOpts: { max: 240, keepPng: true },
      fields: [
        ["name", "Symbol name (e.g. Circle, Star, Block)", "text", 30, true],
        ["image_url", "Symbol picture (optional)", "image", "Upload a small square picture of the symbol exactly as it is printed on the question paper. A PNG of about 200 × 200 works best. Without a picture, only the name is shown."],
        ["sort", "Display order (lower number first)", "number"]
      ]
    },
    posts: {
      label: "Blog", one: "Blog Post", table: "posts", fixed: {}, order: "created_at", cols: ["title", "created_at", "is_active"],
      hint: "Every post appears on the Blog page of the website, and the latest posts also appear on the home page. The newest post is listed first.",
      fields: [
        ["title", "Post title", "text", 150, true],
        ["summary", "Summary (shown on the card, 1-2 lines)", "textarea", 300],
        ["image_url", "Post image (optional)", "image", "Recommended size: 1280 × 720 (16:9). JPG, PNG or WebP."],
        ["body", "Full article", "longtext", 30000, true],
        ["is_active", "Show on website", "check"]
      ]
    },
    testimonials: {
      label: "Testimonials", one: "Testimonial", table: "testimonials", fixed: {}, order: "created_at", cols: ["name", "message", "rating", "created_at", "is_active"],
      activeLabels: ["Published", "Pending"],
      hint: "Feedback sent by students from the website arrives here as Pending and is not visible on the website. Open it with Edit, tick \"Publish on website\" and save to show it. You can also correct spelling, add a photo, or add a testimonial yourself.",
      fields: [
        ["name", "Student name", "text", 60, true],
        ["detail", "Exam / Course (e.g. Selected in VDO 2025)", "text", 80],
        ["gender", "Gender (decides the default picture when no photo is uploaded)", "select", [["male", "Male"], ["female", "Female"]]],
        ["rating", "Rating", "select", [["5", "★★★★★ (5)"], ["4", "★★★★ (4)"], ["3", "★★★ (3)"], ["2", "★★ (2)"], ["1", "★ (1)"]]],
        ["message", "Feedback (20 to 600 characters)", "textarea", 600, true],
        ["image_url", "Student photo (optional)", "image", "A square image, about 400 × 400, works best. JPG, PNG or WebP. Without a photo, a male or female illustration is shown."],
        ["is_active", "Publish on website", "check"]
      ]
    },
    results: {
      label: "Results", one: "Selected Student", table: "results", fixed: {}, cols: ["name", "detail", "gender"],
      fields: [
        ["name", "Student name", "text", 100, true],
        ["detail", "Detail (e.g. Selected in RAS 2018)", "text", 200],
        ["gender", "Gender (decides the default picture when no photo is uploaded)", "select", [["male", "Male"], ["female", "Female"]]],
        ["image_url", "Student photo (optional)", "image", "Upload a clear photo of the student's face. A square image, about 400 × 400, works best. JPG, PNG or WebP. Without a photo, a male or female illustration is shown according to the gender chosen above."],
        ["sort", "Display order (lower number first)", "number"]
      ]
    }
  };
  var SETTINGS = [
    ["Exam List", [
      ["exams", "One exam per line. This list is used for the Exam field of courses, the filter buttons on the website, the scrolling strip in the hero and the enquiry form. \"Other\" is added at the end automatically.", true]]],
    ["Meta Pixel (Facebook / Instagram ads)", [
      ["meta_pixel", "Meta Pixel ID: only the number (15 or 16 digits) from Meta Events Manager. Leave empty to switch the pixel off. With it, Ads Manager can show page views, new profiles and purchases that came from your ads."]]],
    ["Notice and Contact", [
      ["notice_text", "Notice bar text (leave empty to hide the bar)"], ["phone", "Phone / WhatsApp number"],
      ["email", "Support email"], ["address", "Offices"]]],
    ["Statistics (one per line: number|label)", [
      ["hero_stats", "Hero statistics (4)", true], ["result_stats", "Results statistics", true]]],
    ["Book section", [
      ["book_title", "Book title (leave empty to hide the whole book banner)"], ["book_desc", "Book description", true],
      ["book_points", "Highlights (one per line)", true]]],
    ["App and Social Links (leave empty to hide)", [
      ["play_url", "Play Store link"], ["ios_url", "App Store link"], ["windows_url", "Windows app link"],
      ["instagram", "Instagram"], ["youtube", "YouTube"], ["telegram", "Telegram"], ["whatsapp_channel", "WhatsApp Channel"],
      ["facebook", "Facebook"], ["twitter", "Twitter / X"], ["linkedin", "LinkedIn"]]]
  ];
  var COL_LABEL = { is_active: "Status", video_url: "Demo video", url: "Link", price: "Price", enrolled: "Students enrolled", category: "Section", file_url: "File", created_at: "Date", gender: "Picture", message: "Feedback", rating: "Rating", code: "Code", exam_date: "Exam date", downloads: "Downloads", symbol_id: "Symbol", image_url: "Picture", sort: "Order" };

  var S = { tab: "enquiries", edit: null, rows: [], enq: [], fq: "", fs: "", psub: "list", pon: false, codes: [], codeLines: [], syms: [], pq: "", leads: [], leadCount: 0, leadFound: 0, lpage: 0, lsize: 100, lq: "", bulkNote: "" };
  var view = $("view");

  /* ---------- helpers ---------- */
  var flashTimer;
  function flash(text, bad) {
    var f = $("flash");
    f.textContent = text; f.className = "flash" + (bad ? " bad" : ""); f.hidden = false;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(function () { f.hidden = true; }, 4500);
  }
  function fail(error) {
    if (error && /'kind' column of 'ras_tests'|column "kind"/.test(error.message || "")) return flash("One step is pending for mini tests: run update42.sql once in Supabase (SQL Editor), then save again.", true);
    if (error && /is_free.*ras_test_packages|ras_test_packages.*is_free/.test(error.message || "")) return flash("One step is pending for free tests: run update51.sql once in Supabase (SQL Editor), then save again.", true);
    if (error && /centres_on|ras_centres/.test(error.message || "")) return flash("One step is pending for the offline centres: run update39.sql once in Supabase (SQL Editor), then save again.", true);
    if (error && /paper_at|key_at/.test(error.message || "")) return flash("One step is pending for the PDF schedule: run update38.sql once in Supabase (SQL Editor), then save again.", true);
    if (error && /'plan'|"plan"|column .*plan/.test(error.message || "")) return flash("One step is pending for the improvement plan: run update37.sql once in Supabase (SQL Editor), then save again.", true);
    if (error && /top_copies_on/.test(error.message || "")) return flash("One step is pending for the top 5 copies switch: run update36.sql once in Supabase (SQL Editor), then save again.", true);
    if (error && /valid_days|expires_on/.test(error.message || "")) return flash("One step is pending for the validity in days: run update34.sql once in Supabase (SQL Editor), then save again.", true);
    if (error && /dash_on/.test(error.message || "")) return flash("One step is pending for the dashboard switch: run update33.sql once in Supabase (SQL Editor), then save again.", true);
    if (error && /is_free|valid_till/.test(error.message || "")) return flash("One step is pending for free packages and validity: run update29.sql once in Supabase (SQL Editor), then save again.", true);
    flash("Something went wrong" + (error && error.message ? ": " + error.message : ". Please try again."), true);
  }
  function fmtDate(t) {
    return t ? new Date(t).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* ---------- login ---------- */
  function showLogin(text) {
    $("body").className = "auth"; $("app").hidden = true; $("login").hidden = false;
    $("login-msg").textContent = text || "";
  }
  function enter() {
    sb.rpc("is_admin").then(function (r) {
      if (r.error || r.data !== true) {
        return sb.auth.signOut().then(function () { showLogin("This account does not have admin access."); });
      }
      $("body").className = ""; $("login").hidden = true; $("app").hidden = false;
      readView();
      drawTabs();
      // Kitne feedback publish hone ka intezaar kar rahe hain, tab par dikhane ke liye.
      sb.from("testimonials").select("id").eq("is_active", false).then(function (x) {
        if (x.data) { S.pending = x.data.length; drawTabs(); }
      });
      sb.from("settings").select("*").eq("k", "exams").then(function (x) {
        if (x.data && x.data[0]) Q.setExams(x.data[0].v);
        render();
      });
    });
  }
  $("login").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!sb) return;
    $("l-btn").disabled = true; $("login-msg").textContent = "";
    sb.auth.signInWithPassword({ email: $("l-email").value.trim(), password: $("l-pass").value }).then(function (r) {
      $("l-btn").disabled = false;
      if (r.error) return showLogin("Incorrect email or password.");
      $("l-pass").value = "";
      enter();
    });
  });
  $("logout").addEventListener("click", function () { sb.auth.signOut().then(function () { showLogin(""); }); });

  if (!sb) {
    showLogin("Supabase details are missing. Add the project URL and key in config.js.");
  } else {
    sb.auth.getSession().then(function (r) { if (r.data && r.data.session) enter(); });
  }

  /* ---------- tabs ---------- */
  function drawTabs() {
    var newCount = S.enq.filter(function (x) { return x.status === "new"; }).length;
    var tabs = [["enquiries", "Enquiries" + (newCount ? " <b>" + newCount + "</b>" : "")]]
      .concat(Object.keys(ENT).filter(function (k) { return !ENT[k].hidden; }).map(function (k) { return [k, ENT[k].label + (k === "testimonials" && S.pending ? " <b>" + S.pending + "</b>" : "")]; }), [["norm", "Normalization"], ["ads", "Ad Report"], ["texts", "Website Text"], ["settings", "Settings"]]);
    // "RAS Mains Free Content" has its own place in the side bar, right under RAS Mains. Inside, it is the RAS Mains
    // tab with the part "free", so everything of the free packages stays apart from the paid ones.
    var at = tabs.map(function (t) { return t[0]; }).indexOf("rasmains");
    if (at > -1) tabs.splice(at + 1, 0, ["rasfree", "RAS Mains Free Content"]);
    var free = S.tab === "rasmains" && S.rsub === "free";
    $("tabs").innerHTML = tabs.map(function (t) {
      var on = t[0] === "rasfree" ? free : t[0] === "rasmains" ? S.tab === "rasmains" && !free : S.tab === t[0];
      return '<button type="button" data-tab="' + t[0] + '" class="' + (on ? "on" : "") + '">' + t[1] + "</button>";
    }).join("");
  }
  $("tabs").addEventListener("click", function (e) {
    var b = e.target.closest("[data-tab]"); if (!b) return;
    S.tab = b.dataset.tab; S.edit = null; S.psub = "list"; S.rsub = "list"; S.bulkNote = "";
    if (S.tab === "rasfree") { S.tab = "rasmains"; S.rsub = "free"; }
    TS.edit = null; TS.copiesOf = null; MT.edit = null;
    drawTabs(); render();
  });

  /* Khula hua tab pate (address) ke aakhir mein yaad rehta hai, jaise admin.html#norm/analysis.
     Isliye page reload karne par wahi tab aur wahi hissa dobara khulta hai, Enquiries par nahi lautta. */
  var PSUBS = ["list", "symbols", "texts", "leads"], NSUBS = ["list", "analysis", "texts"], RSUBS = ["list", "tests", "mini", "free", "students", "payment", "centres", "feedback", "texts"];
  function validTab(k) { return k === "enquiries" || k === "ads" || k === "norm" || k === "texts" || k === "settings" || (ENT[k] && !ENT[k].hidden); }
  function readView() {
    var p = decodeURIComponent(location.hash.replace(/^#/, "")).split("/");
    // "#rasfree" is the side bar entry RAS Mains Free Content.
    if (p[0] === "rasfree") p = ["rasmains", "free"];
    if (!validTab(p[0])) return false;
    S.tab = p[0]; S.edit = null;
    S.psub = S.tab === "papers" && PSUBS.indexOf(p[1]) > -1 ? p[1] : "list";
    N.sub = S.tab === "norm" && NSUBS.indexOf(p[1]) > -1 ? p[1] : "list";
    S.rsub = S.tab === "rasmains" && RSUBS.indexOf(p[1]) > -1 ? p[1] : "list";
    return true;
  }
  function saveView() {
    var sub = S.tab === "papers" ? S.psub : S.tab === "norm" ? N.sub : S.tab === "rasmains" ? (S.rsub || "list") : "list";
    var hash = S.tab === "rasmains" && sub === "free" ? "#rasfree" : "#" + S.tab + (sub !== "list" ? "/" + sub : "");
    if (location.hash !== hash) { try { history.replaceState(null, "", hash); } catch (e) { location.hash = hash; } }
  }
  // Pata haath se badla jaye (ya bookmark khola jaye) to bhi wahi tab khulta hai.
  window.addEventListener("hashchange", function () { if (!$("app").hidden && readView()) { drawTabs(); render(); } });

  // Abhi kis list par kaam ho raha hai (Paper Download ke andar Symbols ki apni list hai).
  function EN() { return S.tab === "papers" && S.psub === "symbols" ? ENT.psymbols : S.tab === "rasmains" && S.rsub === "centres" ? ENT.rcentres : S.tab === "rasmains" && S.rsub === "feedback" ? ENT.rfeedback : S.tab === "rasmains" && S.rsub === "free" ? ENT.rfree : ENT[S.tab]; }

  function render() {
    saveView();
    view.innerHTML = '<p class="loading">Loading…</p>';
    if (S.tab === "enquiries") loadEnquiries();
    else if (S.tab === "settings") loadSettings();
    else if (S.tab === "ads") loadAds();
    else if (S.tab === "texts") loadTexts();
    else if (S.tab === "norm") loadNorm();
    else if (S.tab === "papers" && S.psub === "leads") loadLeads();
    else if (S.tab === "papers" && S.psub === "texts") loadPaperTexts();
    else if (S.tab === "rasmains" && S.rsub === "texts") loadRasTexts();
    else if (S.tab === "rasmains" && (S.rsub === "students" || (S.rsub === "free" && fsub() === "students"))) loadStudents();
    else if (S.tab === "rasmains" && S.rsub === "payment") loadRasPayment();
    else if (S.tab === "rasmains" && (S.rsub === "tests" || S.rsub === "mini")) loadRasTests();
    else if (S.tab === "rasmains" && S.rsub === "free" && (fsub() === "tests" || fsub() === "mini")) loadRasTests();
    else if (S.tab === "rasmains" && S.rsub === "free" && (fsub() === "material" || fsub() === "schedule")) loadMaterials();
    else loadEntity();
  }

  /* ---------- enquiries ---------- */
  function loadEnquiries() {
    sb.from("enquiries").select("*").order("id", { ascending: false }).limit(2000).then(function (r) {
      if (r.error) return fail(r.error);
      S.enq = r.data || []; drawTabs(); drawEnquiries();
    });
  }
  function filteredEnq() {
    var q = S.fq.toLowerCase();
    return S.enq.filter(function (x) {
      return (!S.fs || x.status === S.fs) && (!q || [x.name, x.phone, x.city].some(function (v) { return String(v || "").toLowerCase().indexOf(q) > -1; }));
    });
  }
  function enqRows() {
    var rows = filteredEnq();
    if (!rows.length) return '<tr><td colspan="9" class="none">' + (S.enq.length ? "No enquiries match this filter." : "No enquiries yet. Every enquiry sent from the website form will appear here.") + "</td></tr>";
    return rows.map(function (x) {
      return '<tr><td class="num">' + fmtDate(x.created_at) + "</td><td><b>" + esc(x.name) + '</b></td><td class="num"><a href="tel:+91' + esc(x.phone) + '">' + esc(x.phone) + "</a></td><td>"
        + esc(x.exam) + "</td><td>" + esc(x.interest) + "</td><td>" + esc(x.city) + "</td><td>" + esc(x.message) + "</td>"
        + '<td><select class="st s-' + esc(x.status) + '" data-status="' + x.id + '" aria-label="Status">' + Q.STATUSES.map(function (s) {
          return '<option value="' + s + '"' + (s === x.status ? " selected" : "") + ">" + cap(s) + "</option>";
        }).join("") + "</select></td>"
        + '<td><button class="link del" type="button" data-del-enq="' + x.id + '">Delete</button></td></tr>';
    }).join("");
  }
  function drawEnquiries() {
    var c = function (k) { return S.enq.filter(function (x) { return x.status === k; }).length; };
    view.innerHTML = "<h1>Student Enquiries</h1>"
      + '<div class="tiles"><div class="tile"><b>' + S.enq.length + '</b><span>Total</span></div><div class="tile t-new"><b>' + c("new") + '</b><span>New</span></div>'
      + '<div class="tile t-con"><b>' + c("contacted") + '</b><span>Contacted</span></div><div class="tile t-enr"><b>' + c("enrolled") + "</b><span>Enrolled</span></div></div>"
      + '<div class="tools"><input type="search" id="fq" value="' + esc(S.fq) + '" placeholder="Search by name, mobile or city" aria-label="Search">'
      + '<select id="fs" aria-label="Status"><option value="">All status</option>' + Q.STATUSES.map(function (s) { return '<option value="' + s + '"' + (S.fs === s ? " selected" : "") + ">" + cap(s) + "</option>"; }).join("") + "</select>"
      + '<button class="btn sm line" type="button" id="csv">Download Excel (CSV)</button></div>'
      + '<div class="scroll"><table><thead><tr><th>Date</th><th>Name</th><th>Mobile</th><th>Exam</th><th>Interest</th><th>City</th><th>Message</th><th>Status</th><th></th></tr></thead><tbody id="enq-body">' + enqRows() + "</tbody></table></div>";
  }
  function csvFile(name, rows) {
    // Excel formula injection se bachav: = + - @ se shuru hone wali value ke aage ' lagta hai
    var cell = function (v) { v = String(v == null ? "" : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    var lines = rows.map(function (r) { return r.map(cell).join(","); }).join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + lines], { type: "text/csv;charset=utf-8" }));
    a.download = name + "-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function downloadCsv() {
    csvFile("enquiries", [["Date", "Name", "Mobile", "Exam", "Interest", "City", "Message", "Status"]].concat(filteredEnq().map(function (x) {
      return [fmtDate(x.created_at), x.name, x.phone, x.exam, x.interest, x.city, x.message, x.status];
    })));
  }

  /* ---------- paper download: chalu / band, link, bulk upload, students ki list ---------- */
  // Address of the website for the links shown in the admin. When the admin is opened on the Render address
  // (…onrender.com), the links still point to the main domain, which is the one to share with students.
  function siteBase() {
    if (/\.onrender\.com$/i.test(location.hostname)) return "https://qualityeducation.in/";
    return location.href.replace(/admin\.html.*$/, "").replace(/[?#].*$/, "");
  }
  function paperLink(code, sid) { return siteBase() + "paper" + (code ? "?code=" + encodeURIComponent(code) + (sid ? "&sym=" + sid : "") : ""); }
  function symOf(id) { return S.syms.filter(function (x) { return x.id === Number(id); })[0] || null; }
  function symHtml(sm) {
    if (!sm) return "—";
    var u = Q.safeLink(sm.image_url);
    return '<span class="symc">' + (u ? '<img src="' + esc(u) + '" alt="">' : "") + esc(sm.name) + "</span>";
  }
  // Ek line = ek code. Chaho to uske aage date, shift aur samay: "D347 | 1 Dec 2026 | Shift 1 | 10:00 AM - 12:30 PM".
  // Website par card isi kram mein aur inhi shabdon ke saath dikhte hain.
  function parseCodes(text) {
    var seen = {}, codes = [], lines = [];
    String(text || "").split("\n").forEach(function (line) {
      var rows = line.indexOf("|") > -1 ? [line.split("|")] : line.split(",").map(function (c) { return [c]; });
      rows.forEach(function (p) {
        var c = String(p[0]).replace(/\s+/g, "");
        if (!/^[A-Za-z0-9-]{2,20}$/.test(c) || seen[c]) return;
        var rest = p.slice(1, 4).map(function (x) { return x.replace(/\s+/g, " ").trim().slice(0, 40); });
        while (rest.length && !rest[rest.length - 1]) rest.pop();
        seen[c] = 1; codes.push(c); lines.push([c].concat(rest).join(" | "));
      });
    });
    return { codes: codes, lines: lines };
  }
  function fillOpts() {
    CODE_OPTS.length = 0; CODE_OPTS.push(["", "Select paper code"]);
    S.codes.forEach(function (c) { CODE_OPTS.push([c, c]); });
    SYM_OPTS.length = 0; SYM_OPTS.push(["", "No symbol"]);
    S.syms.forEach(function (x) { SYM_OPTS.push([String(x.id), x.name]); });
  }
  function paperPanel() {
    return '<div class="panel ppanel"><div class="pstat ' + (S.pon ? "on" : "off") + '"><div><b>Paper download is ' + (S.pon ? "ENABLED" : "DISABLED") + "</b><span>"
      + (S.pon ? "The download bar is showing at the top of the website and students can download papers."
        : "The download bar is hidden from the website and the download page is closed.") + "</span></div>"
      + '<button class="btn sm' + (S.pon ? " line" : "") + '" type="button" id="p-toggle">' + (S.pon ? "Disable" : "Enable") + "</button></div>"
      + '<div class="plink"><label>Direct link (share this on your channels)<input readonly id="p-link" value="' + esc(paperLink()) + '"></label>'
      + '<button class="btn sm line" type="button" data-copy="' + esc(paperLink()) + '">Copy Link</button></div>'
      + '<small class="help">To change the words on the top bar and the Answer Key page, open "Page Text" below.</small>'
      + '<div class="pcache"><span>' + (S.cacheBad ? "Fast list for the website: not set up yet (the page reads from the database)." : S.cacheAt ? "Fast list for the website: updated at " + S.cacheAt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) + "." : "Fast list for the website: updates automatically after every change.")
      + '</span><button class="link" type="button" id="p-cache">Refresh website list</button></div></div>'
      + '<div class="subnav"><button type="button" data-psub="list" class="' + (S.psub === "list" ? "on" : "") + '">Papers</button>'
      + '<button type="button" data-psub="symbols" class="' + (S.psub === "symbols" ? "on" : "") + '">Codes &amp; Symbols</button>'
      + '<button type="button" data-psub="texts" class="' + (S.psub === "texts" ? "on" : "") + '">Page Text</button>'
      + '<button type="button" data-psub="leads" class="' + (S.psub === "leads" ? "on" : "") + '">Student Downloads (' + S.leadCount + ")</button></div>";
  }
  /* Website ke liye taiyaar file (cache/paper.json): Answer Key page isi ko padhta hai, taaki bheed mein database par bojh na pade.
     Paper, code, symbol, text ya setting badalte hi yeh dobara likh di jati hai. File na ban sake to page seedha database se chalta hai. */
  function publishPaperCache(loud) {
    var pages = function (from, acc) {
      return sb.from("papers").select("code,symbol_id").eq("is_active", true).order("id").range(from, from + 999).then(function (r) {
        if (r.error) throw r.error;
        acc = acc.concat(r.data || []);
        return (r.data || []).length === 1000 && acc.length < 20000 ? pages(from + 1000, acc) : acc;
      });
    };
    return Promise.all([sb.from("settings").select("*"), sb.from("paper_symbols").select("*").order("sort").order("id"), pages(0, [])]).then(function (r) {
      if (r[0].error) throw r[0].error;
      if (r[1].error) throw r[1].error;
      var set = {}, codes = {}, used = {};
      (r[0].data || []).forEach(function (row) { if (row.v !== "" && row.v != null) set[row.k] = row.v; });
      r[2].forEach(function (p) { (codes[p.code] = codes[p.code] || []).push(p.symbol_id || 0); if (p.symbol_id) used[p.symbol_id] = 1; });
      var body = JSON.stringify({ v: 1, at: new Date().toISOString(), on: set.paper_on === "1", set: set, codes: codes,
        syms: (r[1].data || []).filter(function (x) { return used[x.id]; }).map(function (x) { return [x.id, x.name, x.image_url || ""]; }) });
      return sb.storage.from("cache").upload("paper.json", new Blob([body], { type: "application/json" }), { contentType: "application/json", cacheControl: "60", upsert: true });
    }).then(function (r) {
      if (r.error) throw r.error;
      S.cacheAt = new Date(); S.cacheBad = false;
      if (loud) flash("Website list refreshed. Students will see the latest codes within a minute or two.");
    }).catch(function (err) {
      S.cacheBad = true;
      if (loud) flash("The website list could not be refreshed" + (err && err.message ? " (" + err.message + ")" : "") + ". Run update10.sql in Supabase once, then try again. Until then the page reads directly from the database and still works.", true);
    });
  }
  function loadPaperMeta() {
    return Promise.all([
      sb.from("settings").select("*"),
      sb.from("paper_leads").select("id", { count: "exact", head: true }),
      sb.from("paper_symbols").select("*").order("sort").order("id")
    ]).then(function (r) {
      var set = {};
      (r[0].data || []).forEach(function (row) { set[row.k] = row.v; });
      S.pon = set.paper_on === "1";
      var pc = parseCodes(set.paper_codes); S.codes = pc.codes; S.codeLines = pc.lines;
      S.leadCount = r[1].count || 0;
      S.syms = r[2].data || [];
      fillOpts();
    });
  }
  function togglePapers(btn) {
    var now = !S.pon;
    btn.disabled = true;
    sb.from("settings").upsert([{ k: "paper_on", v: now ? "1" : "0" }]).then(function (r) {
      if (r.error) { btn.disabled = false; return fail(r.error); }
      S.pon = now; publishPaperCache();
      flash(now ? "Paper download enabled. The bar is now showing at the top of the website." : "Paper download disabled. The bar has been removed from the website.");
      S.psub === "leads" ? drawLeads() : S.psub === "texts" ? loadPaperTexts() : drawEntity();
    });
  }
  // Kai PDF ek saath: file ka naam batata hai kaunsa code aur kaunsa symbol (56Z-Star.pdf -> code 56Z, symbol Star).
  // Naya code list mein jud jata hai aur naya symbol apne aap ban jata hai.
  function bulkUpload(files) {
    var list = Array.prototype.slice.call(files), i = 0, ok = 0, skipped = [], seen = {}, btn = $("bulk-btn"), newCodes = false;
    var key = function (code, sid) { return code + "|" + (sid || 0); };
    var norm = function (t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, ""); };
    S.rows.forEach(function (r) { seen[key(r.code, r.symbol_id)] = 1; });
    btn.disabled = true; $("e-new").disabled = true;
    function symbolFor(name) {
      if (!name) return Promise.resolve(null);
      var have = S.syms.filter(function (x) { return norm(x.name) === norm(name); })[0];
      if (have) return Promise.resolve(have);
      return sb.from("paper_symbols").insert({ name: name.slice(0, 30), sort: S.syms.length + 1 }).select().then(function (r) {
        if (r.error || !r.data || !r.data[0]) throw { message: "symbol \"" + name + "\" could not be created" };
        S.syms.push(r.data[0]); return r.data[0];
      });
    }
    function finish() {
      S.bulkNote = skipped.length ? skipped.join("\n") : "";
      flash(ok + " paper" + (ok === 1 ? "" : "s") + " uploaded." + (skipped.length ? " " + skipped.length + " skipped; see the list below." : ""), !ok && skipped.length > 0);
      (newCodes ? sb.from("settings").upsert([{ k: "paper_codes", v: S.codeLines.join("\n") }]) : Promise.resolve()).then(function () { return publishPaperCache(); }).then(loadEntity);
    }
    function next() {
      if (i >= list.length) return finish();
      var f = list[i++], m = f.name.replace(/\.pdf$/i, "").trim().match(/^([A-Za-z0-9]+)(?:[\s_-]+(.+))?$/);
      btn.textContent = "Uploading " + i + " / " + list.length + "…";
      if (!m || m[1].length < 2 || m[1].length > 20) { skipped.push(f.name + ": name the file with the paper code, or code-symbol (for example 56Z.pdf or 56Z-Star.pdf)"); return next(); }
      var code = m[1], sname = (m[2] || "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
      if (f.type !== "application/pdf" && !/\.pdf$/i.test(f.name)) { skipped.push(f.name + ": only PDF files are allowed"); return next(); }
      symbolFor(sname).then(function (sm) {
        if (seen[key(code, sm && sm.id)]) { skipped.push(f.name + ": a paper for code " + code + (sm ? " with symbol " + sm.name : "") + " already exists"); return; }
        return uploadPdf(f, "papers").then(function (url) {
          return sb.from("papers").insert({ code: code, symbol_id: sm ? sm.id : null, title: T_PAPER + " (" + code + (sm ? " " + sm.name : "") + ")", file_url: url, file_size: f.size });
        }).then(function (r) {
          if (r.error) return skipped.push(f.name + ": " + (r.error.code === "23505" ? "this code and symbol already exist" : r.error.message));
          ok++; seen[key(code, sm && sm.id)] = 1;
          if (S.codes.indexOf(code) < 0) { S.codes.push(code); S.codeLines.push(code); newCodes = true; }
        });
      }).catch(function (err) { skipped.push(f.name + ": " + (err && err.message || "upload failed")); }).then(next);
    }
    next();
  }
  var T_PAPER = "CET Answer Key 2026";
  /* Student Downloads: ek page mein 100 (ya 200 / 500), baaki agle page par. Khoj bhi poori list mein hoti hai, sirf dikh rahe page mein nahi. */
  var LEAD_SIZES = [100, 200, 500], leadTimer = null, leadSeq = 0;
  function leadQuery() {
    var qy = sb.from("paper_leads").select("*", { count: "exact" }).order("id", { ascending: false });
    // Khoj ke shabd se wo nishaan hata dete hain jo filter ko tod sakte hain (, ( ) % * \ ").
    var q = S.lq.replace(/[,()%*\\"]/g, " ").replace(/\s+/g, " ").trim();
    if (q) qy = qy.or(["name", "roll", "phone", "city", "code", "symbol"].map(function (c) { return c + ".ilike.%" + q + "%"; }).join(","));
    return qy.range(S.lpage * S.lsize, S.lpage * S.lsize + S.lsize - 1);
  }
  function loadLeads(keepShell) {
    var seq = ++leadSeq;
    Promise.all([leadQuery(), keepShell ? null : loadPaperMeta()]).then(function (r) {
      if (seq !== leadSeq) return; // is beech nayi khoj shuru ho chuki hai
      if (r[0].error) return fail(r[0].error);
      S.leads = r[0].data || []; S.leadFound = r[0].count || 0;
      // Aakhri page khaali ho gaya ho (jaise page size badalne par) to pehle page par laut aate hain.
      if (!S.leads.length && S.lpage > 0) { S.lpage = 0; return loadLeads(keepShell); }
      if (keepShell && $("lead-area")) $("lead-area").innerHTML = leadArea(); else drawLeads();
    });
  }
  function leadRows() {
    if (!S.leads.length) return '<tr><td colspan="8" class="none">' + (S.lq ? "No students match this search." : "No downloads yet. Every student who downloads a paper will appear here.") + "</td></tr>";
    return S.leads.map(function (x) {
      return '<tr><td class="num">' + fmtDate(x.created_at) + "</td><td><b>" + esc(x.name) + '</b></td><td class="num">' + esc(x.roll) + '</td><td class="num"><a href="tel:+91' + esc(x.phone) + '">' + esc(x.phone) + "</a></td><td>"
        + esc(x.city) + "</td><td><b>" + esc(x.code) + "</b></td><td>" + esc(x.symbol) + "</td><td>" + esc(x.paper_title) + "</td></tr>";
    }).join("");
  }
  function leadPager() {
    var pages = Math.max(1, Math.ceil(S.leadFound / S.lsize)), from = S.leadFound ? S.lpage * S.lsize + 1 : 0, to = Math.min(S.leadFound, (S.lpage + 1) * S.lsize);
    return '<div class="pager"><span>Showing <b>' + from + "–" + to + "</b> of <b>" + S.leadFound + "</b>" + (S.lq ? " matching students" : " downloads") + "</span>"
      + '<span class="pgbtns"><button class="btn sm line" type="button" data-lpage="0"' + (S.lpage === 0 ? " disabled" : "") + ">« First</button>"
      + '<button class="btn sm line" type="button" data-lpage="' + (S.lpage - 1) + '"' + (S.lpage === 0 ? " disabled" : "") + ">‹ Previous</button>"
      + "<b>Page " + (S.lpage + 1) + " of " + pages + "</b>"
      + '<button class="btn sm line" type="button" data-lpage="' + (S.lpage + 1) + '"' + (S.lpage >= pages - 1 ? " disabled" : "") + ">Next ›</button>"
      + '<button class="btn sm line" type="button" data-lpage="' + (pages - 1) + '"' + (S.lpage >= pages - 1 ? " disabled" : "") + ">Last »</button></span></div>";
  }
  function leadArea() {
    return leadPager()
      + '<div class="scroll"><table><thead><tr><th>Date</th><th>Name</th><th>Roll No.</th><th>Mobile</th><th>City</th><th>Code</th><th>Symbol</th><th>Paper</th></tr></thead><tbody id="lead-body">' + leadRows() + "</tbody></table></div>"
      + (S.leads.length > 15 ? leadPager() : "");
  }
  function drawLeads() {
    view.innerHTML = '<div class="head"><h1>Paper Download</h1></div>' + paperPanel()
      + '<div class="tools"><input type="search" id="lq" value="' + esc(S.lq) + '" placeholder="Search by name, roll number, mobile, city, code or symbol" aria-label="Search">'
      + '<label class="psize">Show <select id="lsize" aria-label="Students per page">' + LEAD_SIZES.map(function (n) { return "<option" + (n === S.lsize ? " selected" : "") + ">" + n + "</option>"; }).join("") + "</select> per page</label>"
      + '<button class="btn sm line" type="button" id="lead-csv">Download Excel (CSV) of all ' + S.leadCount + "</button></div>"
      + '<div id="lead-area">' + leadArea() + "</div>";
  }
  // Supabase ek baar mein 1000 row deta hai, isliye poori list tukdon mein aati hai.
  function leadsCsv(btn) {
    var all = [], label = btn.textContent;
    btn.disabled = true; btn.textContent = "Preparing…";
    var end = function () { btn.disabled = false; btn.textContent = label; };
    (function page(from) {
      sb.from("paper_leads").select("*").order("id", { ascending: false }).range(from, from + 999).then(function (r) {
        if (r.error) { end(); return fail(r.error); }
        all = all.concat(r.data || []);
        if ((r.data || []).length === 1000 && all.length < 200000) return page(from + 1000);
        csvFile("paper-downloads", [["Date", "Name", "Roll Number", "Mobile", "City", "Paper Code", "Symbol", "Paper"]].concat(all.map(function (x) {
          return [fmtDate(x.created_at), x.name, x.roll, x.phone, x.city, x.code, x.symbol, x.paper_title];
        })));
        end();
      });
    })(0);
  }

  /* ---------- courses / tests / reels / results ---------- */
  function isPapersList() { return EN() === ENT.papers; }
  function loadEntity() {
    var E = EN(), qy = sb.from(E.table).select("*");
    Object.keys(E.fixed).forEach(function (k) { qy = qy.eq(k, E.fixed[k]); });
    qy = E.order ? qy.order(E.order, { ascending: false }) : qy.order("sort").order("id");
    // Supabase ek baar mein 1000 row deta hai; papers (code x symbol) isse zyada ho sakte hain, isliye tukdon mein aate hain.
    var all = !isPapersList() ? qy : (function page(from, acc) {
      return sb.from("papers").select("*").order("created_at", { ascending: false }).order("id").range(from, from + 999).then(function (r) {
        if (r.error) return r;
        acc = acc.concat(r.data || []);
        return (r.data || []).length === 1000 && acc.length < 20000 ? page(from + 1000, acc) : { data: acc, error: null };
      });
    })(0, []);
    Promise.all([all, S.tab === "papers" ? loadPaperMeta() : S.tab === "rasmains" ? Promise.all([loadRasMeta(), loadEnroll().catch(function () {})]) : null]).then(function (res) {
      var r = res[0];
      if (r.error && S.tab === "rasmains" && S.rsub === "feedback") { view.innerHTML = '<div class="head"><h1>RAS Mains</h1></div>' + rasPanel() + '<p class="hint bad"><b>One step is pending.</b> Run update43.sql once in Supabase (SQL Editor), then refresh this page.</p>'; return; }
      if (r.error && S.tab === "rasmains" && S.rsub === "centres") { view.innerHTML = '<div class="head"><h1>RAS Mains</h1></div>' + rasPanel() + '<p class="hint bad"><b>One step is pending.</b> Run update39.sql once in Supabase (SQL Editor), then refresh this page.</p>'; return; }
      if (r.error && S.tab === "rasmains") { view.innerHTML = '<div class="head"><h1>RAS Mains</h1></div><p class="hint bad"><b>One step is pending.</b> Run update16.sql once in Supabase (SQL Editor), then refresh this page.</p>'; return; }
      if (r.error) return fail(r.error);
      S.rows = r.data || [];
      if (S.tab === "testimonials") { S.pending = S.rows.filter(function (x) { return !x.is_active; }).length; drawTabs(); }
      drawEntity();
    });
  }
  function fieldHtml(f, cur) {
    var k = f[0], label = esc(f[1]), type = f[2];
    var val = cur ? cur[k] : (k === "is_active" ? true : "");
    if (type === "check") return '<label class="check"><input type="checkbox" id="e-' + k + '"' + (val ? " checked" : "") + "> " + label + "</label>";
    if (type === "date") return "<label>" + label + '<input type="date" id="e-' + k + '" value="' + esc(String(val || "").slice(0, 10)) + '"></label>';
    // Naya paper: ek saath kai symbol tick kar sakte hain; har tick kiye symbol ke liye wahi PDF lag jati hai.
    if (k === "symbol_id" && !cur && S.syms.length) {
      return '<div class="full symsel"><span class="lbl">Symbols printed on the paper. Tick one or more; the same PDF is added for every symbol you tick</span>'
        + '<input type="hidden" id="e-symbol_id" value="">'
        + '<div class="symtools"><button class="btn sm line" type="button" id="sym-all">Select all</button><button class="btn sm line" type="button" id="sym-none">Clear</button>'
        + '<input type="search" id="sym-find" placeholder="Search symbol" aria-label="Search symbol"><b id="sym-count">0 selected</b></div>'
        + '<div class="symgrid" id="sym-grid">' + S.syms.map(function (x) {
          var u = Q.safeLink(x.image_url);
          return '<label data-name="' + esc(x.name.toLowerCase()) + '"><input type="checkbox" data-symcheck value="' + x.id + '">' + (u ? '<img src="' + esc(u) + '" alt="">' : "") + "<span>" + esc(x.name) + "</span></label>";
        }).join("") + "</div><small>Leave all unticked for a paper that has no symbol. If every symbol has its own PDF, use \"Upload many PDFs at once\" instead and name the files code-symbol (for example 57Z-Pen.pdf).</small></div>";
    }
    if (type === "select") {
      // Option ya to seedha naam hota hai, ya [value, dikhne wala naam].
      var opts = f[3].map(function (o) { return Array.isArray(o) ? o : [o, o]; });
      if (val && !opts.some(function (o) { return String(o[0]) === String(val); })) opts.unshift([val, val]); // purana exam jo ab list mein nahi hai
      var optHtml = opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("");
      if (k === "exam") {
        // Exam ki list mein yahin se naya exam joda ja sakta hai (wahi list jo Settings > Exam List mein hai).
        return '<div class="examf"><label>' + label + '<select id="e-exam" data-prev="' + esc(val || opts[0][0]) + '">' + optHtml + '<option value="__new__">+ Add new exam…</option></select></label>'
          + '<div class="newexam" id="e-exam-new" hidden><input id="e-exam-name" maxlength="30" placeholder="New exam name (e.g. REET)" aria-label="New exam name">'
          + '<button class="btn sm" type="button" id="e-exam-add">Add</button><button class="link" type="button" id="e-exam-cancel">Cancel</button></div></div>';
      }
      return "<label>" + label + '<select id="e-' + k + '">' + optHtml + "</select></label>";
    }
    if (type === "image") {
      var url = Q.safeLink(val);
      return '<div class="full imgf"><span class="lbl">' + label + '</span><div class="imgrow">'
        + '<div class="thumb' + (f[5] === "tall" ? " tall" : "") + '" id="e-' + k + '-box">' + (url ? '<img src="' + esc(url) + '" alt="">' : "<span>No image</span>") + "</div>"
        + '<div class="imgctl"><input type="file" id="e-' + k + '-file" accept="image/png,image/jpeg,image/webp" aria-label="' + label + '">'
        + '<input type="hidden" id="e-' + k + '" value="' + esc(url) + '">'
        + '<button class="link del" type="button" data-clear-img="' + k + '"' + (url ? "" : " hidden") + ">Remove image</button>"
        + "<small>" + esc(f[3] || "Recommended size: 1280 × 720 (16:9, same as a YouTube thumbnail). An image of this size is shown in full on the card without cropping. JPG, PNG or WebP.") + "</small></div></div></div>";
    }
    if (type === "pdf") {
      return '<div class="full imgf"><span class="lbl">' + label + '</span><div class="imgctl">'
        + '<input id="e-' + k + '" maxlength="500" placeholder="PDF link (filled in automatically when you choose a file)" value="' + esc(val) + '">'
        + '<input type="file" id="e-' + k + '-file" accept="application/pdf,.pdf" aria-label="' + label + '">'
        + (val ? '<a href="' + esc(Q.safeLink(val)) + '" target="_blank" rel="noopener">View current PDF ↗</a>' : "")
        + "<small>" + esc(f[3]) + "</small></div></div>";
    }
    if (type === "longtext") {
      return '<label class="full">' + label + '<textarea id="e-' + k + '" rows="16" maxlength="' + f[3] + '">' + esc(val) + "</textarea>"
        + '<small class="help">Formatting: leave a blank line to start a new paragraph. Start a line with "## " for a heading. Start each line with "- " for bullet points. Use **word** for bold text. Paste links as they are; they become clickable automatically.</small></label>';
    }
    if (type === "textarea") return '<label class="full">' + label + '<textarea id="e-' + k + '" rows="3" maxlength="' + f[3] + '">' + esc(val) + "</textarea></label>";
    if (type === "number") return "<label>" + label + '<input id="e-' + k + '" inputmode="numeric" value="' + (Number(val) ? Number(val) : "") + '"></label>';
    return '<label class="' + (f[3] > 110 ? "full" : "") + '">' + label + '<input id="e-' + k + '" maxlength="' + f[3] + '" value="' + esc(val) + '"' + (f[4] ? " required" : "") + "></label>";
  }
  function cellHtml(E, c, r) {
    if (c === "is_active") {
      var lab = E.activeLabels || ["Live", "Hidden"];
      return r[c] ? '<span class="live">' + lab[0] + "</span>" : '<span class="' + (E.activeLabels ? "pend" : "hid") + '">' + lab[1] + "</span>";
    }
    if (c === "symbol_id") return symHtml(symOf(r[c]));
    if (c === "image_url") { var iu = Q.safeLink(r[c]); return iu ? '<img class="symi" src="' + esc(iu) + '" alt="">' : "—"; }
    if (c === "rating") return "★★★★★".slice(0, Math.max(1, Math.min(5, Number(r[c]) || 5)));
    if (c === "message") return esc(String(r[c] || "").length > 90 ? String(r[c]).slice(0, 89) + "…" : r[c]);
    if (c === "price") return r.is_free ? "Free" : (r[c] ? Q.inr(r[c]) : "—");
    if (c === "video_url" || c === "url") {
      if (!r[c]) return "—";
      var short = r[c].length > 42 ? r[c].slice(0, 41) + "…" : r[c];
      return (Q.embedUrl(r[c]) ? "Video ✓" : "Link") + " <small>" + esc(short) + "</small>";
    }
    // RAS Mains packages: number of students who have the package; a click opens their list in the Students tab.
    if (c === "enrolled") {
      var n = R.enroll[r.id];
      return n == null ? "…" : '<button class="link enr-go" type="button" data-enr-go="' + r.id + '"><b>' + n + "</b> " + (n === 1 ? "student" : "students") + "</button>";
    }
    if (c === "file_url") return r[c] ? '<a href="' + esc(Q.safeLink(r[c])) + '" target="_blank" rel="noopener">Open PDF ↗</a>' : "—";
    if (c === "gender") return (r.image_url ? "Photo" : "Illustration") + " · " + (r[c] === "female" ? "Female" : "Male");
    if (c === "created_at") return esc(fmtDate(r[c]).split(",")[0]);
    if (c === "category") {
      var cat = Q.DOC_CATS.filter(function (x) { return x[0] === r[c]; })[0];
      return esc(cat ? Q.TEXT[cat[1]] : r[c]);
    }
    return c === E.fields[0][0] ? "<b>" + esc(r[c]) + "</b>" : esc(r[c]);
  }
  function drawEntity() {
    var E = EN(), cur = null, isP = E.table === "papers", isS = E === ENT.psymbols;
    if (S.edit !== null && S.edit !== "new") {
      cur = S.rows.filter(function (r) { return r.id === S.edit; })[0] || null;
      if (!cur) S.edit = null;
    }
    var form = "";
    if (S.edit !== null) {
      form = '<form class="panel" id="e-form"><h2>' + (cur ? "Edit: " + esc(cur[E.fields[0][0]]) : "New " + esc(E.one)) + '</h2><div class="fields">'
        + E.fields.map(function (f) { return fieldHtml(f, cur); }).join("")
        + '</div><button class="btn" type="submit" id="e-save">Save</button> <button class="btn line" type="button" id="e-cancel">Cancel</button></form>';
    }
    view.innerHTML = '<div class="head"><h1>' + esc(E.label) + '</h1><span class="headbtns">'
      + (isP ? '<button class="btn sm line" type="button" id="bulk-btn">Upload many PDFs at once</button><input type="file" id="bulk-file" accept="application/pdf,.pdf" multiple hidden>' : "")
      + '<button class="btn sm" type="button" id="e-new">+ Add ' + esc(E.one) + "</button></span></div>"
      + (isP ? paperPanel() + '<p class="hint">Upload one PDF for every paper code and symbol. On the website a student fills in the details, selects the paper code and the symbol, and the matching PDF downloads directly. '
        + 'First add your codes and symbols under "Codes &amp; Symbols". To upload many PDFs together, name each file as code-symbol (for example 56Z-Star.pdf, or just 56Z.pdf when there is no symbol) and use "Upload many PDFs at once"; a new code or symbol in a file name is added automatically.</p>'
        + (S.bulkNote ? '<div class="hint bad"><b>These files were not uploaded:</b><br>' + esc(S.bulkNote).replace(/\n/g, "<br>") + "</div>" : "") : "")
      + (isS ? paperPanel() + '<form class="panel" id="pc-form"><h2>Paper Codes</h2><label>One code per line, in the order the cards should appear on the website. To show the date, shift and time on the card, add them after the code, separated by | like this:'
        + '<code class="eg">D347 | 1 Dec 2026 | Shift 1 | 10:00 AM – 12:30 PM</code>'
        + '<textarea id="pc-list" rows="8" spellcheck="false" placeholder="D347 | 1 Dec 2026 | Shift 1 | 10:00 AM – 12:30 PM">' + esc(S.codeLines.join("\n")) + '</textarea></label><p style="margin:14px 0 0"><button class="btn sm" type="submit">Save Codes</button></p></form>'
        + '<h2 class="subh">Symbols</h2><p class="hint">Add every symbol that is printed on the question papers. Give it a name and, if you can, upload its picture so students can recognise it. Use "+ Add Symbol" at the top.</p>' : "")
      + (E === ENT.rfree ? rasPanel() + '<p class="hint">This is the free package behind the <b>Free Content</b> button of the RAS Mains page. Students open it with one click after login; it is not shown among the paid packages. Fill its Study Material, Tests and Mini Tests in the tabs above. Every published free package is shown there as a card.</p>'
        : E === ENT.rfeedback ? rasPanel() + '<p class="hint">Feedback sent by students from their account menu (profile picture > Feedback) comes here as <b>Pending</b>. Press <b>Publish</b> to show it at the end of the RAS Mains page; Unpublish takes it off again. You can correct the text with Edit before publishing.</p>'
        : E === ENT.rcentres ? rasPanel() + '<p class="hint">Add every offline centre here. The centres are shown only on packages whose "Offline centres" switch is on (Packages > Edit): the cities appear on the package card, and before payment the student sees every centre with its address and chooses one. Use "+ Add Centre" at the top.</p>'
        : S.tab === "rasmains" ? rasPanel() + '<p class="hint">Every package added here appears as a card on the RAS Mains Test Series page, and in the RAS Mains section of the home page. On the home page a click anywhere on a card opens the page with all packages. Use "+ Add Package" at the top.</p>' : "")
      + (E.hint ? '<p class="hint">' + esc(E.hint) + "</p>" : "") + form
      + (isP && S.rows.length > 8 ? '<div class="tools"><input type="search" id="pq" value="' + esc(S.pq) + '" placeholder="Filter by code or symbol (e.g. 57Z)" aria-label="Filter papers"><span class="cnt">' + S.rows.length + " papers in total</span></div>" : "")
      + '<div class="scroll"><table><thead><tr>' + E.cols.map(function (c) { return "<th>" + (COL_LABEL[c] || cap(c)) + "</th>"; }).join("") + "<th></th></tr></thead><tbody>"
      + (S.rows.length ? S.rows.filter(function (r) {
        var pq = S.pq.trim().toLowerCase();
        if (!isP || !pq) return true;
        var sm1 = symOf(r.symbol_id);
        return [r.code, sm1 && sm1.name, r.title].some(function (v) { return String(v || "").toLowerCase().indexOf(pq) > -1; });
      }).map(function (r) {
        return "<tr>" + E.cols.map(function (c) { return "<td>" + cellHtml(E, c, r) + "</td>"; }).join("")
          + '<td class="acts">'
          // Testimonials mein Publish / Unpublish seedha list se, Edit kholne ki zaroorat nahi.
          + (E.activeLabels ? '<button class="pubbtn' + (r.is_active ? " off" : "") + '" type="button" data-pub="' + r.id + '">' + (r.is_active ? "Unpublish" : "Publish") + "</button>" : "")
          + (isP ? '<button class="link" type="button" data-copy="' + esc(paperLink(r.code, r.symbol_id)) + '">Copy link</button>' : "")
          + '<button class="link" type="button" data-edit="' + r.id + '">Edit</button><button class="link del" type="button" data-del="' + r.id + '">Delete</button></td></tr>';
      }).join("") : '<tr><td colspan="' + (E.cols.length + 1) + '" class="none">Nothing has been added yet. Use the button above to add one.</td></tr>')
      + "</tbody></table></div>";
  }
  function saveEntity() {
    var E = EN(), data = {}, missing = null, uploads = [], badLink = false;
    Object.keys(E.fixed).forEach(function (k) { data[k] = E.fixed[k]; });
    E.fields.forEach(function (f) {
      var el = $("e-" + f[0]);
      if (f[2] === "check") data[f[0]] = el.checked;
      else if (f[2] === "date") data[f[0]] = /^\d{4}-\d{2}-\d{2}$/.test(el.value) ? el.value : null;
      else if (f[2] === "number") data[f[0]] = Math.min(Number(el.value.replace(/\D/g, "")) || 0, 100000000);
      else if (f[2] === "image" || f[2] === "pdf") {
        data[f[0]] = el.value.trim();
        var picked = $("e-" + f[0] + "-file").files[0];
        if (picked) { uploads.push([f[0], picked, f[2]]); data[f[0]] = "uploading"; } // asli link upload ke baad bharta hai
        else if (f[2] === "pdf" && data[f[0]] && !Q.safeLink(data[f[0]])) { badLink = true; }
      }
      else data[f[0]] = el.value.trim();
      if (f[0] === "rating") data.rating = Number(data.rating) || 5;
      if (f[4] && !data[f[0]] && !missing) missing = f;
    });
    if (missing) { flash(missing[1] + " is required.", true); $("e-" + missing[0]).focus(); return; }
    if (E.table === "ras_packages" && $("e-valid_days")) {
      if (!(data.valid_days >= 1)) { flash("Enter the validity in days (for example 365). It is required for every package.", true); $("e-valid_days").focus(); return; }
      data.valid_days = Math.min(data.valid_days, 3650);
    }
    if (data.exam === "__new__") { flash("Type the new exam name and press Add, or choose an exam from the list.", true); return; }
    if (E.table === "papers") {
      data.symbol_id = data.symbol_id ? Number(data.symbol_id) : null;
      var typedTitle = data.title, many = Array.prototype.map.call(view.querySelectorAll("[data-symcheck]:checked"), function (c) { return Number(c.value); });
      var titleFor = function (sid) { var sm0 = symOf(sid); return typedTitle || T_PAPER + " (" + data.code + (sm0 ? " " + sm0.name : "") + ")"; };
      data.title = titleFor(data.symbol_id);
    }
    if (badLink) { flash("The PDF link must start with https://, or choose a file from your computer.", true); return; }
    var btn = $("e-save"), savedNote = "";
    btn.disabled = true; btn.textContent = uploads.length ? "Uploading…" : "Saving…";
    var done = function () { btn.disabled = false; btn.textContent = "Save"; };
    Promise.all(uploads.map(function (u) {
      if (u[2] === "pdf") return uploadPdf(u[1], E.folder || data.category || "pdf").then(function (url) { data[u[0]] = url; data.file_size = u[1].size; });
      return uploadImage(u[1], E.fixed.kind || E.table, E.imgOpts).then(function (url) { data[u[0]] = url; });
    })).then(function () {
      if (S.edit === "new" && many && many.length) {
        // Har tick kiye symbol ki ek line; jo code + symbol pehle se hai wo chhoot jata hai.
        var fresh = many.filter(function (sid) { return !S.rows.some(function (x) { return x.code === data.code && x.symbol_id === sid; }); });
        if (!fresh.length) return { error: { code: "23505" } };
        savedNote = fresh.length + " paper" + (fresh.length === 1 ? "" : "s") + " saved for code " + data.code + "." + (many.length > fresh.length ? " " + (many.length - fresh.length) + " already existed and were left as they are." : "");
        return sb.from(E.table).insert(fresh.map(function (sid) {
          var row = {}; Object.keys(data).forEach(function (kk) { row[kk] = data[kk]; });
          row.symbol_id = sid; row.title = titleFor(sid); return row;
        }));
      }
      return S.edit === "new" ? sb.from(E.table).insert(data) : sb.from(E.table).update(data).eq("id", S.edit);
    }).then(function (r) {
      if (r.error) {
        done();
        if (r.error.code === "23505" && E.table === "papers") { flash("A paper for this code and symbol already exists. Edit that paper, or choose a different code or symbol.", true); return $("e-code").focus(); }
        return fail(r.error);
      }
      S.edit = null; flash(savedNote || E.one + " saved.");
      (S.tab === "papers" ? publishPaperCache() : Promise.resolve()).then(loadEntity);
    }).catch(function (err) { done(); fail(err); });
  }

  /* ---------- thumbnail upload (Supabase Storage, bucket "thumbs") ---------- */
  // Badi photo ko 1200px chaudai tak chhota karke JPG banata hai, taaki website halki rahe.
  function shrinkImage(file, opts) {
    opts = opts || {};
    var png = opts.keepPng && file.type !== "image/jpeg";
    return new Promise(function (resolve) {
      var img = new Image(), src = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(src);
        var scale = Math.min(1, (opts.max || 1200) / img.naturalWidth);
        var c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
        var ctx = c.getContext("2d");
        if (!png) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { resolve(b || file); }, png ? "image/png" : "image/jpeg", 0.86);
      };
      img.onerror = function () { URL.revokeObjectURL(src); resolve(file); };
      img.src = src;
    });
  }
  function uploadPdf(file, folder) {
    if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) return Promise.reject({ message: "Only PDF files are allowed." });
    if (file.size > 20 * 1024 * 1024) return Promise.reject({ message: "The PDF must be smaller than 20 MB. For a larger file, upload it to Google Drive and paste its link instead." });
    var clean = file.name.replace(/\.pdf$/i, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "file";
    var path = folder + "/" + Date.now() + "-" + clean + ".pdf";
    return sb.storage.from("docs").upload(path, file, { contentType: "application/pdf", cacheControl: "3600" }).then(function (r) {
      if (r.error) throw { message: "The PDF could not be uploaded (" + r.error.message + ")" };
      return sb.storage.from("docs").getPublicUrl(path).data.publicUrl;
    });
  }
  function uploadImage(file, folder, opts) {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return Promise.reject({ message: "Only JPG, PNG or WebP images are allowed." });
    if (file.size > 8 * 1024 * 1024) return Promise.reject({ message: "The image must be smaller than 8 MB." });
    return shrinkImage(file, opts).then(function (blob) {
      var ext = blob.type === "image/jpeg" ? "jpg" : (blob.type === "image/png" ? "png" : "webp");
      var path = folder + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
      return sb.storage.from("thumbs").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" }).then(function (r) {
        if (r.error) throw { message: "The image could not be uploaded (" + r.error.message + ")" };
        return sb.storage.from("thumbs").getPublicUrl(path).data.publicUrl;
      });
    });
  }

  /* ---------- settings ---------- */
  /* ---------- Ad Report: visitors who came from an ad link, and how many of them joined and bought. SQL: update48.sql ---------- */
  var AD = { days: 30, rows: [], bad: false, list: [], listBad: false, camp: null, known: false, link: { page: "ras-mains", source: "meta", campaign: "ras-mains" } };
  var AD_PAGES = [["ras-mains", "RAS Mains Test Series"], ["ras-mains#free", "Free RAS Mains Content"], ["", "Home page"], ["paper", "Answer Key page"]];
  function adLink() {
    var base = siteBase(), p = AD.link.page.split("#"), camp = AD.link.campaign.trim().replace(/[^A-Za-z0-9_.-]+/g, "-").replace(/^-+|-+$/g, "");
    return base + p[0] + "?utm_source=" + encodeURIComponent(AD.link.source) + "&utm_medium=ad" + (camp ? "&utm_campaign=" + encodeURIComponent(camp) : "") + (p[1] ? "#" + p[1] : "");
  }
  function loadAds() {
    // AD.camp: null = every ad; otherwise [source, ad name] of the row whose visitors are listed.
    var listArgs = { p_days: AD.days, p_source: AD.camp ? AD.camp[0] : "", p_campaign: AD.camp ? AD.camp[1] : null, p_known: AD.known, p_limit: 500 };
    Promise.all([sb.rpc("ad_report", { p_days: AD.days }), sb.rpc("ad_visit_list", listArgs)]).then(function (both) {
      var r = both[0], l = both[1];
      AD.bad = !!r.error; AD.rows = r.error ? [] : r.data || [];
      if (r.error && !/function|schema cache/i.test(r.error.message || "")) return fail(r.error);
      // The detail list needs update49.sql; without it the report above still works.
      AD.listBad = !!l.error; AD.list = l.error ? [] : l.data || [];
      drawAds();
    }, fail);
  }
  var AD_PAGE_NAMES = { "ras-mains": "RAS Mains", "ras-content": "RAS Mains content", home: "Home page", "": "Home page", index: "Home page", paper: "Answer Key", login: "Login", all: "All courses", blog: "Blog", resources: "Resources" };
  function adStatus(x) { return x.paid > 0 ? "Bought" : x.is_new ? "New profile" : x.name ? "Logged in" : "Visitor"; }
  function adListHtml() {
    if (AD.bad) return "";
    var title = AD.camp ? "Visitors of: " + AD.camp[0] + " / " + (AD.camp[1] || "(no name)") : "Visitors of all ads";
    var head = '<div class="head adl-head"><h2>' + esc(title) + '</h2><span class="adl-tools">'
      + (AD.camp ? '<button class="btn sm line" type="button" id="adl-all">Show all ads</button>' : "")
      + '<label class="check"><input type="checkbox" id="adl-known"' + (AD.known ? " checked" : "") + "> Only with name and mobile</label>"
      + (AD.list.length ? '<button class="btn sm line" type="button" id="adl-csv">Download CSV</button>' : "") + "</span></div>";
    if (AD.listBad) return head + '<p class="hint">One step is pending for this list: run <b>update49.sql</b> once in Supabase (SQL Editor).</p>';
    if (!AD.list.length) return head + '<p class="hint">' + (AD.known ? "No visitor of this period has logged in or created a profile yet." : "No visit in this period.") + "</p>";
    return head + '<div class="table-wrap"><table><thead><tr><th>Date and time</th><th>Ad name</th><th>Page opened</th><th>Device</th><th>Student</th><th>Mobile</th><th>City</th><th>Status</th><th>Paid online</th></tr></thead><tbody>'
      + AD.list.map(function (x) {
        var st = adStatus(x);
        return "<tr><td>" + esc(fmtDate(x.at)) + "</td><td>" + esc(x.campaign || "(no name)") + "</td><td>" + esc(AD_PAGE_NAMES[x.page] || x.page) + "</td><td>" + esc(x.device || "-")
          + "</td><td>" + (x.name ? "<b>" + esc(x.name) + "</b>" : '<span class="muted">Not logged in · ' + esc(x.visitor) + "</span>") + "</td><td>" + esc(x.phone || "-")
          + "</td><td>" + esc([x.city, x.state].filter(Boolean).join(", ") || "-") + '</td><td><span class="tpk adl-' + st.toLowerCase().replace(/ /g, "-") + '">' + st + "</span></td><td>"
          + (x.paid > 0 ? esc(Q.inr(x.paid)) + (x.bought ? '<div class="mt-note">' + esc(x.bought) + "</div>" : "") : "-") + "</td></tr>";
      }).join("") + "</tbody></table></div>"
      + (AD.list.length >= 500 ? '<p class="hint">Showing the newest 500 visits. Choose a shorter period or one ad to see the others.</p>' : "")
      + '<p class="hint">Name and mobile appear only after the visitor logs in or creates a profile on the website. Until then the visitor is shown as "Not logged in" with a short code, so that repeat visits of the same phone can be recognised. A website cannot know the name or number of a visitor who does not log in.</p>';
  }
  function adListCsv() {
    csvFile("ad-visitors", [["Date and time", "Source", "Ad name", "Page", "Device", "Visitor code", "Name", "Mobile", "City", "State", "Status", "Paid online (Rs)", "Bought"]].concat(AD.list.map(function (x) {
      return [fmtDate(x.at), x.source, x.campaign || "(no name)", AD_PAGE_NAMES[x.page] || x.page, x.device, x.visitor, x.name || "", x.phone || "", x.city || "", x.state || "", adStatus(x), x.paid || 0, x.bought || ""];
    })));
  }
  function drawAds() {
    var sum = function (k) { return AD.rows.reduce(function (n, x) { return n + (Number(x[k]) || 0); }, 0); };
    var opt = function (list, val) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === val ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); };
    var maker = '<div class="panel"><h2>Make an ad link</h2><div class="fields">'
      + '<label>Page that the ad opens<select id="ad-page">' + opt(AD_PAGES, AD.link.page) + "</select></label>"
      + '<label>Where the ad runs<select id="ad-source">' + opt([["meta", "Meta (Facebook / Instagram)"], ["google", "Google"], ["youtube", "YouTube"], ["whatsapp", "WhatsApp"], ["telegram", "Telegram"]], AD.link.source) + "</select></label>"
      + '<label>Name of this ad (your own short name, English letters)<input id="ad-camp" maxlength="60" value="' + esc(AD.link.campaign) + '"></label>'
      + '<label class="full">Use this link in the ad<input id="ad-link" readonly value="' + esc(adLink()) + '"></label>'
      + '<div class="full"><button class="btn sm line" type="button" id="ad-copy" data-copy="' + esc(adLink()) + '">Copy Link</button></div>'
      + '</div><p class="hint">Give every ad its own name, so that each one gets its own row below. The page opens exactly as usual; the words after "?" only tell the report where the visitor came from.</p></div>';
    var body = AD.bad ? '<p class="hint">One step is pending: run <b>update48.sql</b> once in Supabase (SQL Editor). After that this report starts counting.</p>'
      : '<div class="enroll">'
        + [["visits", "Visits from ads"], ["visitors", "Visitors"], ["signups", "New profiles"], ["buyers", "Buyers"]].map(function (k) { return '<div class="enr"><b>' + sum(k[0]) + "</b><span>" + k[1] + "</span></div>"; }).join("")
        + '<div class="enr"><b>' + esc(Q.inr(sum("revenue"))) + "</b><span>Paid online</span></div></div>"
        + (AD.rows.length ? '<div class="table-wrap"><table><thead><tr><th>Source</th><th>Ad name</th><th>Visits</th><th>Visitors</th><th>New profiles</th><th>Buyers</th><th>Paid online</th><th>Last visit</th><th></th></tr></thead><tbody>'
          + AD.rows.map(function (x) {
            return "<tr><td>" + esc(x.source) + "</td><td><b>" + esc(x.campaign || "(no name)") + "</b></td><td>" + x.visits + "</td><td>" + x.visitors + "</td><td>" + x.signups + "</td><td>" + x.buyers
              + "</td><td>" + esc(Q.inr(x.revenue || 0)) + "</td><td>" + esc(fmtDate(x.last_at))
              + '</td><td><button class="btn sm line" type="button" data-adl="' + esc(x.source) + '" data-adl-camp="' + esc(x.campaign || "") + '">View visitors</button></td></tr>';
          }).join("") + "</tbody></table></div>"
          : '<p class="hint">No visitor has come from an ad link in this period yet.</p>')
        + '<p class="hint"><b>Visits</b>: the page was opened from the ad link (one visitor counts once a day). <b>Visitors</b>: different phones or browsers. <b>New profiles</b>: visitors who then created a profile. <b>Buyers</b> and <b>Paid online</b>: visitors who then paid online for a package. A click that never loaded the page is not counted here, so these numbers are a little lower than "Link clicks" in Meta Ads Manager.</p>';
    view.innerHTML = '<div class="head"><h1>Ad Report</h1>' + (AD.bad ? "" : '<select id="ad-days" aria-label="Period">' + opt([["1", "Today and yesterday"], ["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"], ["0", "All time"]], String(AD.days)) + "</select>") + "</div>" + maker + body + adListHtml();
  }

  function loadSettings() {
    sb.from("settings").select("*").then(function (r) {
      if (r.error) return fail(r.error);
      var s = {};
      (r.data || []).forEach(function (row) { s[row.k] = row.v; });
      if (!(s.exams || "").trim()) s.exams = Q.EXAMS.filter(function (x) { return x !== "Other"; }).join("\n");
      var logo = Q.safeLink(s.logo_url);
      var logoPanel = '<form class="panel" id="logo-form"><h2>Logo</h2><div class="imgrow">'
        + '<div class="thumb logo" id="e-logo_url-box">' + (logo ? '<img src="' + esc(logo) + '" alt="">' : "<span>No image</span>") + "</div>"
        + '<div class="imgctl"><input type="file" id="e-logo_url-file" accept="image/png,image/jpeg,image/webp" aria-label="Logo">'
        + '<input type="hidden" id="e-logo_url" value="' + esc(logo) + '">'
        + '<button class="link del" type="button" data-clear-img="logo_url"' + (logo ? "" : " hidden") + ">Remove image</button>"
        + '<label class="check"><input type="checkbox" id="logo-only"' + (s.logo_only === "1" ? " checked" : "") + "> Show only the logo (hide the institute name and tagline beside it)</label>"
        + "<small>The logo appears in the header of every page and as the browser tab icon. A PNG with a transparent background works best, at least 400 px wide. JPG, PNG or WebP. Without a logo, the default QE mark is shown.</small>"
        + '</div></div><button class="btn" type="submit" id="logo-save">Save Logo</button></form>';
      var bimg = Q.safeLink(s.book_image);
      var bk = function (id, key, label) {
        return "<label>" + label + '<input id="' + id + '" maxlength="60" value="' + esc((s["t_" + key] || "").trim() || Q.TEXT[key]) + '"></label>';
      };
      var bookPanel = '<form class="panel" id="book-form"><h2>Book Banner (the large book box on the home page)</h2><div class="imgrow">'
        + '<div class="thumb bookimg" id="e-book_image-box">' + (bimg ? '<img src="' + esc(bimg) + '" alt="">' : "<span>No image</span>") + "</div>"
        + '<div class="imgctl"><span class="lbl">Book image</span><input type="file" id="e-book_image-file" accept="image/png,image/jpeg,image/webp" aria-label="Book image">'
        + '<input type="hidden" id="e-book_image" value="' + esc(bimg) + '">'
        + '<button class="link del" type="button" data-clear-img="book_image"' + (bimg ? "" : " hidden") + ">Remove image</button>"
        + "<small>Upload a photo of the book cover. It replaces the blue sample cover on the website. A portrait image about 600 × 800 works best. JPG, PNG or WebP. Without an image, the blue cover with the text below is shown.</small></div></div>"
        + '<h2>Text on the blue cover (used only when no image is uploaded)</h2><div class="fields">'
        + bk("bk-top", "cover_top", "Top text") + bk("bk-title", "cover_title", "Title") + bk("bk-sub", "cover_sub", "Subtitle") + bk("bk-badge", "cover_badge", "Badge")
        + '<label class="check full"><input type="checkbox" id="bk-hide"' + (s.book_cover_hide === "1" ? " checked" : "") + "> Hide all text on the cover</label></div>"
        + '<h2>Button</h2><div class="fields"><label class="full">Buy link for the banner button. Leave empty to open the enquiry form instead<input id="bk-buy" maxlength="500" value="' + esc(s.book_buy_url) + '"></label></div>'
        + '<small class="help" style="display:block;margin-bottom:14px">The book title, description and highlights are in the "Book section" box further down. The button text is under Website Text &gt; Books section.</small>'
        + '<button class="btn" type="submit" id="book-save">Save Book Banner</button></form>';
      view.innerHTML = '<h1>Settings</h1>' + logoPanel + bookPanel + '<form class="panel" id="s-form">' + SETTINGS.map(function (g) {
        return "<h2>" + esc(g[0]) + '</h2><div class="fields">' + g[1].map(function (f) {
          return f[2] ? '<label class="full">' + esc(f[1]) + '<textarea id="s-' + f[0] + '" rows="4">' + esc(s[f[0]]) + "</textarea></label>"
            : "<label>" + esc(f[1]) + '<input id="s-' + f[0] + '" value="' + esc(s[f[0]]) + '"></label>';
        }).join("") + "</div>";
      }).join("") + '<button class="btn" type="submit">Save Settings</button></form>'
        + '<form class="panel" id="p-form" style="max-width:520px"><h2>Change Password</h2><div class="fields">'
        + '<label class="full">New password (at least 8 characters)<input type="password" id="p-new" required minlength="8" autocomplete="new-password"></label>'
        + '<label class="full">Confirm new password<input type="password" id="p-again" required autocomplete="new-password"></label>'
        + '</div><button class="btn" type="submit">Change Password</button></form>';
    });
  }

  /* ---------- course ke form se naya exam jodna ---------- */
  function addExam() {
    var sel = $("e-exam"), name = $("e-exam-name").value.trim().replace(/\s+/g, " ").slice(0, 30);
    var done = function (pick) {
      sel.innerHTML = Q.EXAMS.map(function (x) { return '<option value="' + esc(x) + '">' + esc(x) + "</option>"; }).join("") + '<option value="__new__">+ Add new exam…</option>';
      sel.value = pick; sel.dataset.prev = pick; $("e-exam-new").hidden = true;
    };
    if (!name) { flash("Type the exam name first.", true); return $("e-exam-name").focus(); }
    var same = Q.EXAMS.filter(function (x) { return x.toLowerCase() === name.toLowerCase(); })[0];
    if (same) { done(same); return flash('"' + same + '" is already in the list, so it has been selected.'); }
    var list = Q.EXAMS.filter(function (x) { return x !== "Other"; }).concat([name]).join("\n");
    $("e-exam-add").disabled = true;
    sb.from("settings").upsert([{ k: "exams", v: list }]).then(function (r) {
      $("e-exam-add").disabled = false;
      if (r.error) return fail(r.error);
      Q.setExams(list); done(name);
      flash('Exam "' + name + '" added. It is now available for courses, test series, books and the enquiry form.');
    });
  }

  function symCount() {
    var n = view.querySelectorAll("[data-symcheck]:checked").length;
    $("sym-count").textContent = n + " selected";
  }

  /* ---------- Paper Download > Page Text: Answer Key page aur top bar ke saare shabd ---------- */
  function paperTextGroup() { return Q.TEXTS.filter(function (g) { return g[1].some(function (f) { return f[0] === "paper_title"; }); })[0]; }
  function textField(f, s, pre) {
    // f[3] as a number is the length limit of a long text (policies, help text).
    var val = (s["t_" + f[0]] || "").trim() || f[2], long = f[3] || f[2].length > 60, big = typeof f[3] === "number";
    return '<label class="' + (long ? "full" : "") + '">' + esc(cap(f[1].replace(/^Page: /, ""))) + (long
      ? '<textarea id="' + pre + f[0] + '" rows="' + (big ? (f[3] > 2000 ? 12 : 4) : f[0] === "paper_stats" ? 3 : 2) + '" maxlength="' + (big ? f[3] : 400) + '">' + esc(val) + "</textarea>"
      : '<input id="' + pre + f[0] + '" maxlength="120" value="' + esc(val) + '">') + "</label>";
  }
  function loadPaperTexts() {
    Promise.all([sb.from("settings").select("*"), loadPaperMeta()]).then(function (r) {
      if (r[0].error) return fail(r[0].error);
      var s = {}, g = paperTextGroup();
      (r[0].data || []).forEach(function (row) { s[row.k] = row.v; });
      var bar = g[1].filter(function (f) { return /^paper_bar/.test(f[0]); }), page = g[1].filter(function (f) { return !/^paper_bar/.test(f[0]); });
      view.innerHTML = '<div class="head"><h1>Paper Download</h1></div>' + paperPanel()
        + '<p class="hint">Change any words shown on the top bar and on the Answer Key page. Leave a box empty and save to bring back its original text. The three numbers are written one per line as number|label (for example 144|Paper Codes).</p>'
        + '<form id="pt-form"><div class="panel"><h2>Top bar on the home page</h2><div class="fields">' + bar.map(function (f) { return textField(f, s, "pt-"); }).join("") + "</div></div>"
        + '<div class="panel"><h2>Answer Key page (from top to bottom)</h2><div class="fields">' + page.map(function (f) { return textField(f, s, "pt-"); }).join("") + "</div></div>"
        + '<div class="savebar"><button class="btn" type="submit">Save Page Text</button> <a href="' + esc(paperLink()) + '" target="_blank" rel="noopener" style="margin-left:14px;font-weight:700">View page ↗</a></div></form>';
    });
  }

  /* ---------- RAS Mains Test Series (ras-mains.html): enable / disable, link, test link, page text ---------- */
  var R = { on: false, key: "", keyBad: false, stu: [], stuCount: 0, stuPage: 0, stuQ: "", stuBad: false, stuNew: false, packs: [], own: [], ownBad: false, assign: null, stuPack: "", enroll: {} };
  var STU_PER = 100;
  function rasLink() { return siteBase() + "ras-mains"; }
  // Fields of the "RAS Mains" and "Student Login" text groups (both are edited in RAS Mains > Page Text).
  function rasTextFields() {
    return Q.TEXTS.filter(function (g) { return g[1].some(function (f) { return f[0] === "ras_page_title" || f[0] === "login_title" || f[0] === "rc_tests"; }); })
      .reduce(function (all, g) { return all.concat(g[1]); }, []);
  }
  function loadRasMeta() {
    return Promise.all([sb.from("settings").select("*").eq("k", "ras_on"), sb.from("cet_norm_secret").select("*").eq("k", "ras_key")]).then(function (r) {
      R.on = !!(r[0].data && r[0].data[0] && r[0].data[0].v === "1");
      R.keyBad = !!r[1].error;
      R.key = (r[1].data && r[1].data[0] && r[1].data[0].v) || "";
    });
  }
  function rasPanel() {
    // RAS Mains Free Content (side bar) shows only its own tabs.
    if (S.rsub === "free") return freeNav();
    return '<div class="panel ppanel"><div class="pstat ' + (R.on ? "on" : "off") + '"><div><b>RAS Mains Test Series is ' + (R.on ? "ENABLED" : "DISABLED") + "</b><span>"
      + (R.on ? "The page is open for everyone. The home page shows the RAS Mains section and the menu link."
        : "The page is closed and nothing is shown on the home page. You can still open the page while you are logged in here, to test it.") + "</span></div>"
      + '<button class="btn sm' + (R.on ? " line" : "") + '" type="button" id="r-toggle">' + (R.on ? "Disable" : "Enable") + "</button></div>"
      + '<div class="plink"><label>Direct link (share this on your channels)<input readonly value="' + esc(rasLink()) + '"></label>'
      + '<button class="btn sm line" type="button" data-copy="' + esc(rasLink()) + '">Copy Link</button>'
      + '<a class="btn sm line" href="' + esc(rasLink()) + '" target="_blank" rel="noopener">Open Page ↗</a></div>'
      + (R.keyBad ? '<small class="help">To share a test link with other people while the page is disabled, run update16.sql in Supabase once.</small>'
        : R.key
          ? '<div class="plink"><label>Test link for other people (works even while the page is disabled; anyone who has this link can see the page)<input readonly value="' + esc(rasLink() + "?test=" + R.key) + '"></label>'
            + '<button class="btn sm line" type="button" data-copy="' + esc(rasLink() + "?test=" + R.key) + '">Copy Test Link</button>'
            + '<button class="btn sm line" type="button" id="r-key-new">New Link</button><button class="btn sm line" type="button" id="r-key-off">Turn Off</button></div>'
          : '<div class="plink"><label>Test link for other people<input readonly value="No test link yet. Create one to let someone else see the page while it is disabled."></label>'
            + '<button class="btn sm line" type="button" id="r-key-new">Create Test Link</button></div>')
      + '</div><div class="subnav"><button type="button" data-rsub="list" class="' + (S.rsub === "list" || !S.rsub ? "on" : "") + '">Packages</button>'
      + '<button type="button" data-rsub="tests" class="' + (S.rsub === "tests" ? "on" : "") + '">Tests</button>'
      + '<button type="button" data-rsub="mini" class="' + (S.rsub === "mini" ? "on" : "") + '">Mini Tests</button>'
      + '<button type="button" data-rsub="students" class="' + (S.rsub === "students" ? "on" : "") + '">Students</button>'
      + '<button type="button" data-rsub="payment" class="' + (S.rsub === "payment" ? "on" : "") + '">Payment</button>'
      + '<button type="button" data-rsub="centres" class="' + (S.rsub === "centres" ? "on" : "") + '">Centres</button>'
      + '<button type="button" data-rsub="feedback" class="' + (S.rsub === "feedback" ? "on" : "") + '">Feedback</button>'
      + '<button type="button" data-rsub="texts" class="' + (S.rsub === "texts" ? "on" : "") + '">Page Text</button></div>';
  }
  // Free Content has its own inner tabs: everything of the free package is kept apart from the paid packages.
  try { S.fsub = sessionStorage.getItem("qe_ras_fsub") || "material"; } catch (err) { S.fsub = "material"; }
  var FSUBS = [["material", "Study Material"], ["schedule", "Schedule"], ["tests", "Tests"], ["mini", "Mini Tests"], ["students", "Students"], ["setup", "Free Package"]];
  function fsub() { return FSUBS.some(function (f) { return f[0] === S.fsub; }) ? S.fsub : "material"; }
  function freeNav() {
    if (S.rsub !== "free") return "";
    return '<div class="subnav">' + FSUBS.map(function (f) {
      return '<button type="button" data-fsub="' + f[0] + '" class="' + (fsub() === f[0] ? "on" : "") + '">' + f[1] + "</button>";
    }).join("") + "</div>";
  }
  function loadRasTexts() {
    Promise.all([sb.from("settings").select("*"), loadRasMeta()]).then(function (r) {
      if (r[0].error) return fail(r[0].error);
      var s = {}, g = rasTextFields();
      (r[0].data || []).forEach(function (row) { s[row.k] = row.v; });
      var isLogin = function (f) { return /^login_/.test(f[0]); }, isRc = function (f) { return /^rc_/.test(f[0]); };
      var isHome = function (f) { return /^Home page section|^Menu/.test(f[1]); }, isPop = function (f) { return /^Popup|^Payment popup/.test(f[1]); }, isOff = function (f) { return /disabled/.test(f[1]); };
      var box = function (title, list) { return '<div class="panel"><h2>' + title + '</h2><div class="fields">' + list.map(function (f) { return textField(f, s, "rt-"); }).join("") + "</div></div>"; };
      view.innerHTML = '<div class="head"><h1>RAS Mains</h1></div>' + rasPanel()
        + '<p class="hint">Change any words shown in the RAS Mains section of the home page and on the RAS Mains Test Series page. Leave a box empty and save to bring back its original text.</p>'
        + '<form id="rt-form">' + box("Home page (menu and section)", g.filter(isHome))
        + box("RAS Mains Test Series page", g.filter(function (f) { return !isHome(f) && !isPop(f) && !isOff(f) && !isLogin(f) && !isRc(f) && !/^acc_/.test(f[0]); }))
        + box("Account menu of a student (opens from the profile picture): Purchase History, Contact Us, Help & Support, Privacy Policy, Terms & Service, Feedback", g.filter(function (f) { return /^acc_/.test(f[0]); }))
        + box("Content page of a purchased package (tests, paper upload, result)", g.filter(isRc))
        + box("Message after Buy Now", g.filter(isPop)) + box("Login page (login and create new profile)", g.filter(isLogin)) + box("While the page is disabled", g.filter(isOff))
        + '<div class="savebar"><button class="btn" type="submit">Save Page Text</button> <a href="' + esc(rasLink()) + '" target="_blank" rel="noopener" style="margin-left:14px;font-weight:700">View page ↗</a></div></form>';
    });
  }
  function redrawRas() { S.rsub === "texts" ? loadRasTexts() : S.rsub === "students" ? loadStudents() : S.rsub === "payment" ? loadRasPayment() : S.rsub === "tests" || S.rsub === "mini" ? loadRasTests() : S.rsub === "free" && fsub() !== "setup" ? render() : drawEntity(); }

  /* ---------- RAS Mains > Tests: tests of each package, answer copies, marks and checked copies ---------- */
  // Tables ras_tests and ras_copies, private storage folder "ras" (SQL: update21.sql).
  // Study material of Free Content (notes, videos, previous year papers, other).
  var MT = { list: [], links: {}, edit: null, bad: false, freeId: 0, frees: [] };
  var MSEC = [["notes", "Notes PDF"], ["videos", "Guidance Videos"], ["pyq", "Previous Year Papers"], ["other", "Other"]];
  var MKIND = [["pdf", "PDF file"], ["youtube", "YouTube video link"], ["link", "Other link"]];
  function loadMaterials() {
    Promise.all([sb.from("ras_packages").select("id,title,is_free,sort").eq("is_free", true).order("sort").order("id"), loadRasMeta(),
      sb.from("ras_materials").select("*").order("sort").order("id"), sb.from("ras_material_packages").select("material_id,package_id")]).then(function (r) {
      if (r[0].error) return fail(r[0].error);
      MT.frees = r[0].data || [];
      MT.freeId = MT.frees.length ? MT.frees[0].id : 0;
      MT.bad = !!(r[2].error || r[3].error);
      MT.links = {};
      (r[3].data || []).forEach(function (x) { (MT.links[x.material_id] = MT.links[x.material_id] || []).push(x.package_id); });
      var freeIds = MT.frees.map(function (p) { return p.id; });
      // The Schedule tab holds the items of the "schedule" box; Study Material holds the other four boxes.
      MT.sched = fsub() === "schedule";
      MT.list = (r[2].data || []).filter(function (x) { return (x.section === "schedule") === MT.sched && (MT.links[x.id] || []).some(function (id) { return freeIds.indexOf(id) > -1; }); });
      drawMaterials();
    });
  }
  function drawMaterials() {
    var head = '<div class="head"><h1>RAS Mains Free Content</h1>' + (!MT.bad && MT.freeId && MT.edit === null ? '<button class="btn" type="button" id="mt-new">' + (MT.sched ? "+ Add Schedule" : "+ Add Study Material") + "</button>" : "") + "</div>";
    if (MT.bad) { view.innerHTML = head + rasPanel() + '<p class="hint bad"><b>One step is pending.</b> Run update46.sql once in Supabase (SQL Editor), then refresh this page.</p>'; return; }
    if (!MT.freeId) { view.innerHTML = head + rasPanel() + '<p class="hint">Create the free package first: open the <b>Free Package</b> tab above and press "+ Add Free Package".</p>'; return; }
    var name = function (list, k) { var f = list.filter(function (x) { return x[0] === k; })[0]; return f ? f[1] : k; };
    var order = MSEC.map(function (x) { return x[0]; });
    var rows = MT.list.slice().sort(function (a, b) { return order.indexOf(a.section) - order.indexOf(b.section) || (a.sort || 0) - (b.sort || 0) || a.id - b.id; }).map(function (x) {
      var open = x.kind === "pdf" ? (x.file_path ? '<button class="link" type="button" data-tfile="' + esc(x.file_path) + '">View PDF</button>' : '<span class="off">no file</span>')
        : (Q.safeLink(x.url) ? '<a class="link" target="_blank" rel="noopener" href="' + esc(Q.safeLink(x.url)) + '">Open link</a>' : '<span class="off">no link</span>');
      return "<tr><td>" + (x.sort || 0) + "</td>" + (MT.sched ? "" : '<td><span class="tpk">' + esc(name(MSEC, x.section)) + "</span></td>") + "<td><b>" + esc(x.title) + "</b>" + (x.note ? '<div class="mt-note">' + esc(x.note) + "</div>" : "")
        + (MT.frees.length > 1 ? '<div class="tpks">' + MT.frees.filter(function (p) { return (MT.links[x.id] || []).indexOf(p.id) > -1; }).map(function (p) { return '<span class="tpk">' + esc(p.title) + "</span>"; }).join("") + "</div>" : "")
        + "</td><td>" + esc(name(MKIND, x.kind)) + "</td><td>" + open + '</td><td><span class="' + (x.is_active ? "live" : "off") + '">' + (x.is_active ? "Published" : "Hidden") + "</span></td>"
        + '<td class="acts"><button class="link" type="button" data-mt-edit="' + x.id + '">Edit</button><button class="link del" type="button" data-mt-del="' + x.id + '">Delete</button></td></tr>';
    }).join("");
    view.innerHTML = head + rasPanel()
      + (MT.sched ? '<p class="hint">Schedule of Free Content (for example the test schedule PDF). Students see a <b>Schedule</b> box before the Tests box. With one PDF the box opens it directly; with more items it shows a list.</p>'
        : '<p class="hint">Study material of Free Content. Each item goes into one of four boxes on the student page: Notes PDF, Guidance Videos, Previous Year Papers or Other. A box appears for students only when it has at least one published item. PDF files open inside the website; YouTube links play on the page.</p>')
      + (MT.edit !== null ? materialForm() : "")
      + (rows ? '<div class="tablewrap"><table><thead><tr><th>Order</th>' + (MT.sched ? "" : "<th>Box</th>") + '<th>Title</th><th>Type</th><th>File / link</th><th>Status</th><th></th></tr></thead><tbody>' + rows + "</tbody></table></div>"
        : MT.edit === null ? '<p class="hint">Nothing added yet. Use "' + (MT.sched ? "+ Add Schedule" : "+ Add Study Material") + '" at the top.</p>' : "");
    materialKindShow();
  }
  function materialForm() {
    var x = MT.edit === "new" ? { section: MT.sched ? "schedule" : "notes", kind: "pdf", is_active: true, sort: MT.list.length + 1 } : MT.list.filter(function (m) { return m.id === MT.edit; })[0] || {};
    var opts = function (list, cur) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === cur ? " selected" : "") + ">" + o[1] + "</option>"; }).join(""); };
    return '<form class="panel" id="mt-form" autocomplete="off"><h2>' + (MT.edit === "new" ? "Add" : "Edit") + (MT.sched ? " Schedule" : " Study Material") + '</h2><div class="fields">'
      + '<label class="full">Title (shown to students)<input id="mt-title" maxlength="150" required value="' + esc(x.title || "") + '"></label>'
      + (MT.sched ? '<input type="hidden" id="mt-section" value="schedule">' : '<label>Box on the student page<select id="mt-section">' + opts(MSEC, x.section) + "</select></label>")
      + '<label>Type<select id="mt-kind">' + opts(MKIND, x.kind) + "</select></label>"
      + '<label class="full" id="mt-file-box">PDF file' + (x.file_path ? ' <span class="live">uploaded</span> <button class="link" type="button" data-tfile="' + esc(x.file_path) + '">View</button> (choose a file only to replace it)' : "")
      + '<input id="mt-file" type="file" accept="application/pdf,.pdf"></label>'
      + '<label class="full" id="mt-url-box">Link (for a video: the YouTube link, for example https://youtu.be/...)<input id="mt-url" maxlength="500" inputmode="url" value="' + esc(x.url || "") + '"></label>'
      + '<label class="full">Short note under the title (optional)<input id="mt-note" maxlength="200" value="' + esc(x.note || "") + '"></label>'
      + '<div class="full tpick"><b>Show this item in these free packages</b><span class="tpick-list">' + MT.frees.map(function (p) {
          var on = MT.edit === "new" ? MT.frees.length === 1 : (MT.links[x.id] || []).indexOf(p.id) > -1;
          return '<label class="check"><input type="checkbox" class="mt-pk" value="' + p.id + '"' + (on ? " checked" : "") + "> " + esc(p.title) + "</label>";
        }).join("") + '</span><small class="help">Students who joined a ticked free package see this item. Tick at least one.</small></div>'
      + '<label>Display order (lower number first)<input id="mt-sort" type="number" min="0" max="9999" value="' + (x.sort || 0) + '"></label>'
      + '<label class="check"><input id="mt-active" type="checkbox"' + (x.is_active ? " checked" : "") + "> Published: show this item to students</label>"
      + '</div><div class="savebar plain"><button class="btn" type="submit" id="mt-save">Save</button><button class="btn line" type="button" id="mt-cancel">Cancel</button></div></form>';
  }
  function materialKindShow() {
    if (!$("mt-kind")) return;
    var pdf = $("mt-kind").value === "pdf";
    $("mt-file-box").hidden = !pdf; $("mt-url-box").hidden = pdf;
  }
  function saveMaterial() {
    var old = MT.edit === "new" ? {} : MT.list.filter(function (m) { return m.id === MT.edit; })[0] || {};
    var kind = $("mt-kind").value, title = $("mt-title").value.replace(/\s+/g, " ").trim(), url = $("mt-url").value.trim(), file = $("mt-file").files[0], btn = $("mt-save");
    if (title.length < 2) { $("mt-title").focus(); return flash("Enter the title.", true); }
    var mpks = Array.prototype.map.call(document.querySelectorAll(".mt-pk:checked"), function (c) { return Number(c.value); });
    if (!mpks.length) return flash("Tick at least one free package for this item.", true);
    if (kind === "pdf" && !file && !old.file_path) return flash("Choose the PDF file.", true);
    if (kind !== "pdf") {
      if (!/^https:\/\/\S+$/i.test(url)) { $("mt-url").focus(); return flash("Enter the full link, starting with https://", true); }
      if (kind === "youtube" && !/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)[A-Za-z0-9_-]{11}/.test(url)) { $("mt-url").focus(); return flash("For a video, paste the link of one YouTube video (for example https://youtu.be/... or https://www.youtube.com/watch?v=...).", true); }
    }
    var row = { title: title, section: $("mt-section").value, kind: kind, note: $("mt-note").value.replace(/\s+/g, " ").trim(), url: kind === "pdf" ? "" : url,
      sort: Math.max(0, Math.min(9999, Number($("mt-sort").value) || 0)), is_active: $("mt-active").checked };
    if (kind !== "pdf") row.file_path = "";
    btn.disabled = true;
    // Before update47.sql is run the database does not know the "schedule" box yet.
    var stop = function (err) { btn.disabled = false; if (MT.sched && /check constraint|section_check/i.test((err && err.message) || "")) return flash("One step is pending: run update47.sql once in Supabase (SQL Editor), then save again.", true); fail(err); };
    var saved = MT.edit === "new"
      ? sb.from("ras_materials").insert([row]).select().then(function (r) { if (r.error) throw r.error; MT.edit = r.data[0].id; return r.data[0].id; }) // a retry after a failed upload updates this item
      : sb.from("ras_materials").update(row).eq("id", old.id).then(function (r) { if (r.error) throw r.error; return old.id; });
    saved.then(function (id) {
      // The PDF is kept in the private storage, in the folder of its item.
      if (kind !== "pdf" || !file) return id;
      return rasUpload(file, "materials/" + id + "/" + Date.now() + ".pdf", true).then(function (path) {
        return sb.from("ras_materials").update({ file_path: path }).eq("id", id).then(function (r) {
          if (r.error) throw r.error;
          if (old.file_path) sb.storage.from("ras").remove([old.file_path]);
          return id;
        });
      });
    }).then(function (id) {
      // Bring the package links in step with the ticks: remove the unticked free packages, add the newly ticked ones.
      var had = MT.links[id] || [], freeIds = MT.frees.map(function (p) { return p.id; });
      var gone = had.filter(function (p) { return freeIds.indexOf(p) > -1 && mpks.indexOf(p) < 0; }), add = mpks.filter(function (p) { return had.indexOf(p) < 0; });
      return Promise.all(gone.map(function (g) { return sb.from("ras_material_packages").delete().eq("material_id", id).eq("package_id", g); }))
        .then(function (rs) { rs.forEach(function (r) { if (r.error) throw r.error; }); return add.length ? sb.from("ras_material_packages").insert(add.map(function (p) { return { material_id: id, package_id: p }; })) : {}; })
        .then(function (r) { if (r && r.error) throw r.error; });
    }).then(function () { MT.edit = null; flash(MT.sched ? "Schedule saved." : "Study material saved."); loadMaterials(); }).catch(stop);
  }
  function delMaterial(id) {
    var x = MT.list.filter(function (m) { return m.id === id; })[0];
    if (!x || !window.confirm('Delete "' + x.title + '"? Students will no longer see it.')) return;
    sb.from("ras_materials").delete().eq("id", id).then(function (r) {
      if (r.error) return fail(r.error);
      if (x.file_path) sb.storage.from("ras").remove([x.file_path]);
      flash("Deleted."); loadMaterials();
    });
  }
  var TS = { pack: Number(sessionStorage.getItem("qe_ras_tp")) || 0, packs: [], tests: [], counts: {}, edit: null, bad: false, copiesOf: null, copies: [], stu: {} };
  // [column prefix, label, short name in the list]. The answer key has a Hindi file and an English file.
  var TFILES = [["schedule", "Schedule (PDF or image)", "schedule"], ["paper", "Test paper (PDF)", "paper"], ["key", "Answer key - Hindi (PDF)", "key Hindi"], ["key_en", "Answer key - English (PDF)", "key English"],
    ["model", "Separate model answer for AI checking (PDF, optional). Needed only when the answer keys above should not be used for checking. Students never see this file", "model answer"]];
  function tsPack() { return TS.packs.filter(function (p) { return p.id === TS.pack; })[0]; }
  function tsTest(id) { return TS.tests.filter(function (t) { return t.id === id; })[0]; }
  // Private files open in the viewer page of the website (view.html) in a new tab, so the address bar never shows the storage server.
  function openRasFile(path) {
    try { sessionStorage.setItem("qe-view", JSON.stringify({ p: path, who: "a" })); }
    catch (err) { return fail({ message: "The file could not be opened." }); }
    if (!window.open("view", "_blank")) location.href = "view";
  }
  // Returns a message when the file cannot be accepted, else "".
  function rasFileProblem(file, pdfOnly) {
    var isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    if (pdfOnly ? !isPdf : !(isPdf || /^image\/(png|jpeg|webp)$/.test(file.type))) return pdfOnly ? "Only PDF files are allowed." : "Only PDF, JPG, PNG or WebP files are allowed.";
    return file.size > 25 * 1024 * 1024 ? "The file must be smaller than 25 MB." : "";
  }
  function rasUpload(file, path, pdfOnly) {
    var isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name), bad = rasFileProblem(file, pdfOnly);
    if (bad) return Promise.reject({ message: bad });
    return sb.storage.from("ras").upload(path, file, { contentType: isPdf ? "application/pdf" : file.type, upsert: false }).then(function (r) {
      if (r.error) throw { message: "The file could not be uploaded (" + r.error.message + ")" };
      return path;
    });
  }
  function fileExt(file) { return (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) ? "pdf" : file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg"; }

  function tsWord() { return TS.kind === "mini" ? "Mini Test" : "Test"; }
  function loadRasTests() {
    Promise.all([sb.from("ras_packages").select("*").order("sort"), loadRasMeta()]).then(function (r) {
      if (r[0].error) return fail(r[0].error);
      TS.packs = r[0].data || [];
      // Tests are common: one test can be shown in several packages. TS.pack only filters the list (0 = all tests).
      if (!tsPack()) TS.pack = 0;
      return Promise.all([sb.from("ras_tests").select("*").order("sort").order("id"),
        sb.from("ras_test_packages").select("*").then(function (l) { return l; }, function () { return { error: true }; })]).then(function (both) {
        var t = both[0], l = both[1];
        TS.bad = !!t.error; TS.all = t.data || []; TS.counts = {};
        // TS.links: test id -> package ids. Before update41.sql is run the old single package of a test is used.
        TS.linkBad = !!(l && l.error); TS.links = {};
        if (TS.linkBad) TS.all.forEach(function (x) { TS.links[x.id] = x.package_id ? [x.package_id] : []; });
        else ((l && l.data) || []).forEach(function (x) { (TS.links[x.test_id] = TS.links[x.test_id] || []).push(x.package_id); });
        // TS.freeIn: test id -> ids of the packages in which the test is free (update51.sql). TS.freeOk: the database knows it.
        TS.freeIn = {}; TS.freeOk = !TS.linkBad && !!(l && l.data) && (!l.data.length || l.data[0].is_free !== undefined);
        if (TS.freeOk) l.data.forEach(function (x) { if (x.is_free) (TS.freeIn[x.test_id] = TS.freeIn[x.test_id] || []).push(x.package_id); });
        // The Tests tab and the Mini Tests tab share everything; a test belongs to one of them by its kind.
        // Free Content keeps its own tests: they are listed only in its tab, and the Tests tabs list only the others.
        TS.free = S.rsub === "free";
        var freeIds = TS.packs.filter(function (p) { return p.is_free; }).map(function (p) { return p.id; });
        TS.freeId = freeIds.length ? freeIds[0] : 0;
        TS.kind = (TS.free ? fsub() : S.rsub) === "mini" ? "mini" : "test";
        TS.all = TS.all.filter(function (x) { return (x.kind || "test") === TS.kind; });
        if (TS.free) {
          TS.pack = TS.freeId;
          TS.all = TS.all.filter(function (x) { return (TS.links[x.id] || []).some(function (id) { return freeIds.indexOf(id) > -1; }); });
        } else {
          if (freeIds.indexOf(TS.pack) > -1) TS.pack = 0;
          TS.all = TS.all.filter(function (x) { var ids = TS.links[x.id] || []; return !ids.length || ids.some(function (id) { return freeIds.indexOf(id) < 0; }); });
        }
        TS.tests = TS.pack && !TS.free ? TS.all.filter(function (x) { return (TS.links[x.id] || []).indexOf(TS.pack) > -1; }) : TS.all;
        if (TS.bad || !TS.tests.length) return TS.copiesOf ? loadRasCopies() : drawRasTests();
        return sb.from("ras_copies").select("test_id,marks").in("test_id", TS.tests.map(function (x) { return x.id; })).then(function (c) {
          (c.data || []).forEach(function (x) {
            var k = TS.counts[x.test_id] = TS.counts[x.test_id] || { all: 0, done: 0 };
            k.all++; if (x.marks !== null && x.marks !== undefined) k.done++;
          });
          return TS.copiesOf && tsTest(TS.copiesOf) ? loadRasCopies() : (TS.copiesOf = null, drawRasTests());
        });
      });
    });
  }
  // What students see for uploads right now (same rule as the database): while the switch is Open,
  // uploads start when the test paper goes live and end after the last date.
  function upNote(t) {
    if (!t.upload_on) return "";
    var today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    if (t.paper_at && new Date(t.paper_at) > new Date()) return '<small class="upnote">starts with the paper</small>';
    if (t.upload_last && String(t.upload_last).slice(0, 10) < today) return '<small class="upnote end">ended on the last date</small>';
    return "";
  }
  function onOff(on, id, what, yes, no) {
    return '<button type="button" class="tgl' + (on ? " on" : "") + '" data-tflip="' + what + '" data-id="' + id + '">' + (on ? yes : no) + "</button>";
  }
  function drawRasTests() {
    var p = tsPack(), head = '<div class="head"><h1>' + (TS.free ? "RAS Mains Free Content" : "RAS Mains") + "</h1>" + (TS.packs.length && !TS.bad && TS.edit === null ? '<button class="btn" type="button" id="ts-new">+ Add ' + tsWord() + "</button>" : "") + "</div>";
    if (TS.bad) { view.innerHTML = head + rasPanel() + '<p class="hint bad"><b>One step is pending.</b> Run update21.sql once in Supabase (SQL Editor), then refresh this page.</p>'; return; }
    if (TS.free && !TS.freeId) { view.innerHTML = '<div class="head"><h1>RAS Mains Free Content</h1></div>' + rasPanel() + '<p class="hint">Create the free package first: open the <b>Free Package</b> tab above and press "+ Add Free Package".</p>'; return; }
    if (!TS.packs.length) { view.innerHTML = head + rasPanel() + '<p class="hint">Add a package in the Packages tab first. A test is shown to students through the packages you tick in it.</p>'; return; }
    var packNames = function (id) {
      var ids = TS.links[id] || [];
      return ids.length ? TS.packs.filter(function (x) { return ids.indexOf(x.id) > -1; }).map(function (x) { var fr = (TS.freeIn[id] || []).indexOf(x.id) > -1; return '<span class="tpk' + (fr ? " ts-freetag" : "") + '">' + esc(x.title) + (fr ? " · FREE" : "") + "</span>"; }).join("") : '<span class="tpk none">No package</span>';
    };
    var rows = TS.tests.map(function (t) {
      var c = TS.counts[t.id] || { all: 0, done: 0 };
      return "<tr><td>" + (t.sort || 0) + "</td><td><b>" + esc(t.title) + '</b><div class="tpks">' + packNames(t.id) + "</div></td><td>" + (t.upload_last ? esc(fmtDay(t.upload_last)) : "—") + "</td>"
        + '<td class="tfiles">' + TFILES.map(function (f) { var has = t[f[0] + "_path"]; return '<span class="' + (has ? "has" : "") + '" title="' + f[1] + (has ? ": uploaded" : ": not uploaded") + '">' + (has ? "✓ " : "") + (has && f[0].indexOf("key") === 0 ? '<button class="link" type="button" data-tfile="' + esc(has) + '">' + f[2] + "</button>" : f[2]) + "</span>"; }).join("") + (t.q_text ? '<span class="has">✓ text questions</span>' : "") + (t.key_text ? '<span class="' + (t.key_text_on ? "has" : "") + '">' + (t.key_text_on ? "✓ " : "") + "text answers" + (t.key_text_on ? "" : t.key_text_at ? (new Date(t.key_text_at) <= new Date() ? " (shown since " : " (from ") + esc(fmtDate(t.key_text_at)) + ")" : " (hidden)") + "</span>" : "") + "</td>"
        + '<td><button class="link" type="button" data-tcopies="' + t.id + '">' + c.all + " uploaded" + (c.all ? ", " + c.done + " checked" : "") + "</button></td>"
        + "<td>" + onOff(t.upload_on, t.id, "upload_on", "Open", "Closed") + upNote(t) + "</td><td>" + onOff(t.result_on, t.id, "result_on", "Shown", "Hidden") + "</td>"
        + "<td>" + (t.is_active ? '<span class="live">Live</span>' : '<span class="hid">Hidden</span>') + "</td>"
        + '<td class="acts"><button class="link" type="button" data-tcopies="' + t.id + '">Copies</button> <button class="link" type="button" data-tedit="' + t.id + '">Edit</button> <button class="link danger" type="button" data-tdel="' + t.id + '">Delete</button></td></tr>';
    }).join("");
    view.innerHTML = head + rasPanel()
      + (TS.linkBad ? '<p class="hint bad"><b>One step is pending.</b> Run update41.sql once in Supabase (SQL Editor), then refresh this page. Until then a test can be shown in one package only.</p>' : "")
      + '<p class="hint">Tests are common for all packages: create a test once and tick the packages that should show it (Edit > "Show this test in these packages"). The rank list of a test covers the students of all its packages. A student who has a package sees a <b>Content</b> button on it; the content page shows its tests with Schedule, Test Paper and Upload Paper. '
      + "When you <b>close</b> uploads for a test, its Answer Key appears for students. When you turn the <b>result</b> on, students see the rank list and their own checked copy.</p>"
      + (TS.free ? "" : '<div class="tools"><label style="display:flex;align-items:center;gap:8px;font-weight:600">Show tests of<select id="ts-pack"><option value="0">All packages</option>' + TS.packs.filter(function (x) { return !x.is_free; }).map(function (x) { return '<option value="' + x.id + '"' + (x.id === TS.pack ? " selected" : "") + ">" + esc(x.title) + "</option>"; }).join("") + "</select></label></div>")
      + (TS.edit !== null ? testForm() : "")
      + (rows ? '<div class="scroll"><table><thead><tr><th>Order</th><th>Test</th><th>Last date</th><th>Files</th><th>Answer copies</th><th>Paper upload</th><th>Result</th><th>Status</th><th></th></tr></thead><tbody>' + rows + "</tbody></table></div>"
        : TS.edit === null ? '<p class="hint">' + (p ? "No test is shown in this package yet. Open a test with Edit and tick this package, or use \"+ Add " + tsWord() + "\" at the top." : "No " + tsWord().toLowerCase() + " yet. Use \"+ Add " + tsWord() + "\" at the top.") + "</p>" : "")
      // The banner belongs to one package, so it is offered only while the list is filtered to a package.
      + (!p ? "" : '<form class="panel" id="ts-banner-form"><h2>Banner of the content page</h2><div class="fields">'
      + fieldHtml(["content_banner", "Banner image (shown at the top of this package's content page)", "image", "A wide image, about 1280 × 560, works best. JPG, PNG or WebP. Without a banner, the package photo is shown."], { content_banner: p.content_banner || "" })
      + '</div><div class="savebar plain"><button class="btn" type="submit" id="ts-banner-save">Save Banner</button></div></form>');
  }
  function fmtDay(d) { var x = new Date(String(d).slice(0, 10) + "T00:00:00"); return isNaN(x) ? String(d) : x.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); }
  function testForm() {
    var t = TS.edit === "new" ? { title: "", upload_last: "", max_marks: 200, sort: ((TS.all || TS.tests).length + 1), upload_on: true, result_on: false, is_active: true } : tsTest(TS.edit);
    if (!t) return "";
    return '<form class="panel" id="ts-form"><h2>' + (TS.edit === "new" ? "Add " : "Edit ") + tsWord() + '</h2><div class="fields">'
      + '<label class="full">Test title (e.g. RAS Mains Test 01)<input id="ts-title" maxlength="150" required value="' + esc(t.title) + '"></label>'
      + '<label>Last date for students to upload their paper (shown on the test)<input id="ts-last" type="date" value="' + esc(t.upload_last || "") + '"></label>'
      + '<label>Maximum marks<input id="ts-max" type="number" min="0" max="1000" value="' + (t.max_marks || 0) + '"></label>'
      + '<label>Display order (lower number first)<input id="ts-sort" type="number" min="0" max="9999" value="' + (t.sort || 0) + '"></label>'
      // In Free Content the test belongs to the free package: no package switches, only hidden ticks that keep its links.
      // Free Content: the free packages are offered as ticks. A link to a paid package (made in the main Tests tab) is kept as it is.
      + (TS.free ? '<span hidden>' + TS.packs.filter(function (x) { return !x.is_free && TS.edit !== "new" && (TS.links[t.id] || []).indexOf(x.id) > -1; }).map(function (x) { return '<input type="checkbox" class="ts-pk" value="' + x.id + '" checked>'; }).join("") + "</span>"
        + '<div class="full tpick"><b>Show this ' + tsWord() + ' in these free packages</b><span class="tpick-list">' + TS.packs.filter(function (x) { return x.is_free; }).map(function (x, i, all) {
          var on = TS.edit === "new" ? all.length === 1 : (TS.links[t.id] || []).indexOf(x.id) > -1;
          return '<label class="check"><input type="checkbox" class="ts-pk ts-pk-free" value="' + x.id + '"' + (on ? " checked" : "") + "> " + esc(x.title) + "</label>";
        }).join("") + '</span><small class="help">Students who joined a ticked free package see this ' + tsWord() + ". Tick at least one.</small></div>" : "")
      + (TS.free ? "" : '<div class="full tpick"><b>Show this test in these packages</b><span class="tpick-list">' + TS.packs.filter(function (x) { return !x.is_free; }).map(function (x) {
          var on = TS.edit === "new" ? x.id === TS.pack : (TS.links[t.id] || []).indexOf(x.id) > -1;
          return '<label class="check"><input type="checkbox" class="ts-pk" value="' + x.id + '"' + (on ? " checked" : "") + "> " + esc(x.title) + "</label>";
        }).join("") + '</span><small class="help">Students of every ticked package see this test, upload their copy in it and share one rank list.</small></div>'
        // Free test, package wise (update51.sql): the test opens without buying only in the packages ticked here.
        + (TS.freeOk ? '<div class="full tpick"><b>Free in these packages (optional)</b><span class="tpick-list">' + TS.packs.filter(function (x) { return !x.is_free; }).map(function (x) {
          var on = TS.edit !== "new" && (TS.freeIn[t.id] || []).indexOf(x.id) > -1;
          return '<label class="check"><input type="checkbox" class="ts-fr" value="' + x.id + '"' + (on ? " checked" : "") + "> " + esc(x.title) + "</label>";
        }).join("") + '</span><small class="help">In a ticked package any logged-in student can attempt this ' + tsWord() + " from View Content without buying; it shows a blinking FREE mark there. In the other packages it stays locked. A package ticked here is also ticked above when you save.</small></div>"
          : '<p class="hint full">To make a ' + tsWord() + " free in chosen packages, run <b>update51.sql</b> once in Supabase (SQL Editor).</p>")
        // A test can also be shared with Free Content: the free packages are offered in their own group.
        + (TS.packs.some(function (x) { return x.is_free; }) ? '<div class="full tpick"><b>Also show in Free Content (optional)</b><span class="tpick-list">' + TS.packs.filter(function (x) { return x.is_free; }).map(function (x) {
          var on = TS.edit !== "new" && (TS.links[t.id] || []).indexOf(x.id) > -1;
          return '<label class="check"><input type="checkbox" class="ts-pk" value="' + x.id + '"' + (on ? " checked" : "") + "> " + esc(x.title) + "</label>";
        }).join("") + '</span><small class="help">Tick a free package to give this ' + tsWord() + " to its students too. Leave empty for a paid-only " + tsWord() + ".</small></div>" : ""))
      + '<label class="full">Questions as text (optional). Students read them on the page with a "View Questions" button; no PDF is needed. Write one question per line, for example: Question 1 - ...'
      + '<textarea id="ts-qtext" rows="8" maxlength="60000" spellcheck="false">' + esc(t.q_text || "") + "</textarea></label>"
      + '<label class="full">Answer key as text (optional)<textarea id="ts-ktext" rows="8" maxlength="60000" spellcheck="false">' + esc(t.key_text || "") + "</textarea></label>"
      + '<label class="check full"><input type="checkbox" id="ts-kshow"' + (t.key_text_on ? " checked" : "") + "> Show the text answer key to students now (leave it off until you want students to see the answers)</label>"
      + '<label class="full">Or show the text answer key automatically from this date and time (optional). Until then students see the Answer Key button, and a click tells them when it will open'
      + '<input id="ts-kat" type="datetime-local" value="' + esc(localStamp(t.key_text_at)) + '"></label>'
      + TFILES.map(function (f) {
        var has = t[f[0] + "_path"];
        return '<label class="full">' + f[1] + (has ? ' <span class="live">uploaded</span> <button class="link" type="button" data-tfile="' + esc(has) + '">View</button> <span class="tfile-rm"><input type="checkbox" id="ts-' + f[0] + '-rm"> remove</span>' : "")
          + '<input type="file" id="ts-' + f[0] + '-file" accept="application/pdf,.pdf' + (f[0] === "schedule" ? ",image/png,image/jpeg,image/webp" : "") + '"></label>'
          // Schedule of the PDFs: one time for the test paper, one for the answer key (Hindi and English together).
          + (f[0] === "paper" ? '<label class="full">Show the test paper (PDF) from this date and time (optional). Until then students see the Test Paper button, and a click tells them when it will open. Leave empty to show it at once'
              + '<input id="ts-pat" type="datetime-local" value="' + esc(localStamp(t.paper_at)) + '"></label>' : "")
          + (f[0] === "key_en" ? '<label class="full">Show the answer key (PDF, Hindi and English) from this date and time (optional). When a time is set, only the time decides: the key opens then, even if paper upload is still open. Leave empty to keep the old way (the key appears when paper upload is closed)'
              + '<input id="ts-fkat" type="datetime-local" value="' + esc(localStamp(t.key_at)) + '"></label>' : "");
      }).join("")
      + '<label class="check full"><input type="checkbox" id="ts-upload"' + (t.upload_on ? " checked" : "") + "> Students can upload their paper (turn this off after the last date: the Answer Key then appears for students)</label>"
      + '<label class="check full"><input type="checkbox" id="ts-result"' + (t.result_on ? " checked" : "") + "> Show the result (rank list and each student's checked copy)</label>"
      + '<label class="check full"><input type="checkbox" id="ts-active"' + (t.is_active ? " checked" : "") + "> Show this test to students</label>"
      + '</div><div class="savebar plain"><button class="btn" type="submit" id="ts-save">Save Test</button> <button class="btn line" type="button" id="ts-cancel">Cancel</button></div></form>';
  }
  // A stored moment as the value of a datetime-local input (the admin's own time zone).
  function localStamp(v) {
    if (!v) return "";
    var d = new Date(v), p = function (n) { return ("0" + n).slice(-2); };
    return isNaN(d.getTime()) ? "" : d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  function saveTest() {
    var btn = $("ts-save"), title = $("ts-title").value.trim();
    if (!title) { $("ts-title").focus(); return flash("Enter the test title.", true); }
    var pks = Array.prototype.map.call(document.querySelectorAll(".ts-pk:checked"), function (c) { return Number(c.value); });
    // A package in which the test is free must also show the test, so its tick above is added.
    var frees = Array.prototype.map.call(document.querySelectorAll(".ts-fr:checked"), function (c) { return Number(c.value); });
    frees.forEach(function (x) { if (pks.indexOf(x) < 0) pks.push(x); });
    if (TS.free && !document.querySelector(".ts-pk-free:checked")) return flash("Tick at least one free package for this " + tsWord() + ".", true);
    if (!pks.length && !window.confirm("No package is ticked, so students will not see this test. Save it anyway?")) return;
    // package_id is the old single-package column: it is kept in step for databases where update41.sql is not run yet.
    // The kind is sent only for a mini test, so ordinary tests keep saving before update42.sql is run.
    var row = { title: title, upload_last: $("ts-last").value || null, max_marks: Math.min(Number($("ts-max").value) || 0, 1000),
      sort: Math.min(Number($("ts-sort").value) || 0, 9999), upload_on: $("ts-upload").checked, result_on: $("ts-result").checked, is_active: $("ts-active").checked };
    // Typed questions and answers are sent only when they are used, so tests keep saving before update30.sql is run.
    var qt = $("ts-qtext").value.replace(/\s+$/, ""), kt = $("ts-ktext").value.replace(/\s+$/, ""), old = TS.edit === "new" ? {} : (tsTest(TS.edit) || {});
    if (qt || kt || $("ts-kshow").checked || old.q_text !== undefined) { row.q_text = qt; row.key_text = kt; row.key_text_on = $("ts-kshow").checked; }
    // The scheduled time is typed in the admin's local time and stored as an exact moment.
    var kat = $("ts-kat").value ? new Date($("ts-kat").value) : null;
    if (kat && isNaN(kat.getTime())) kat = null;
    if (kat || old.key_text_at !== undefined) row.key_text_at = kat ? kat.toISOString() : null;
    if (kat && !kt) { $("ts-ktext").focus(); return flash("Type the answer key text first, then set the time to show it.", true); }
    // Schedule of the PDFs, sent only when used so that tests keep saving before update38.sql is run.
    [["ts-pat", "paper_at"], ["ts-fkat", "key_at"]].forEach(function (p) {
      var d = $(p[0]) && $(p[0]).value ? new Date($(p[0]).value) : null;
      if (d && isNaN(d.getTime())) d = null;
      if (d || old[p[1]] !== undefined) row[p[1]] = d ? d.toISOString() : null;
    });
    var picked = TFILES.map(function (f) { return [f[0], $("ts-" + f[0] + "-file").files[0]]; }).filter(function (x) { return x[1]; });
    TFILES.forEach(function (f) { var rm = $("ts-" + f[0] + "-rm"); if (rm && rm.checked) row[f[0] + "_path"] = ""; });
    // Check the chosen files before anything is saved.
    for (var pi = 0; pi < picked.length; pi++) {
      var pb = rasFileProblem(picked[pi][1], picked[pi][0] !== "schedule");
      if (pb) return flash(TFILES.filter(function (f) { return f[0] === picked[pi][0]; })[0][1] + ": " + pb, true);
    }
    if (TS.kind === "mini") row.kind = "mini";
    btn.disabled = true;
    if (TS.linkBad) { if (pks.length) row.package_id = pks[0]; else if (TS.edit === "new") { btn.disabled = false; return flash("Tick a package for this test.", true); } }
    var stop = function (err) { btn.disabled = false; fail(err); };
    var saved = TS.edit === "new"
      ? sb.from("ras_tests").insert([row]).select().then(function (r) { if (r.error) throw r.error; TS.edit = r.data[0].id; return r.data[0].id; }) // a retry after a failed upload updates this test
      : sb.from("ras_tests").update(row).eq("id", TS.edit).then(function (r) { if (r.error) throw r.error; return TS.edit; });
    saved.then(function (id) {
      if (!picked.length) return id;
      var paths = {};
      return Promise.all(picked.map(function (x) {
        return rasUpload(x[1], "tests/" + id + "/" + x[0].replace("_", "-") + "-" + Date.now() + "." + fileExt(x[1]), x[0] !== "schedule").then(function (p) { paths[x[0] + "_path"] = p; });
      })).then(function () {
        return sb.from("ras_tests").update(paths).eq("id", id).then(function (r) { if (r.error) throw r.error; return id; });
      });
    }).then(function (id) {
      // Packages of the test: remove the unticked ones, add the newly ticked ones.
      if (TS.linkBad) {
        if (pks.length > 1) flash("The test was saved for the first ticked package only. Run update41.sql in Supabase to show one test in several packages.", true);
        return id;
      }
      var had = TS.links[id] || [], gone = had.filter(function (x) { return pks.indexOf(x) < 0; }), add = pks.filter(function (x) { return had.indexOf(x) < 0; });
      // Free mark of each link: set on new links, and changed on kept links whose tick changed (only with update51.sql).
      var wasFree = TS.freeIn[id] || [], isFr = function (x) { return frees.indexOf(x) > -1; };
      var flip = TS.freeOk ? pks.filter(function (x) { return had.indexOf(x) > -1 && isFr(x) !== (wasFree.indexOf(x) > -1); }) : [];
      return Promise.all(gone.map(function (g) { return sb.from("ras_test_packages").delete().eq("test_id", id).eq("package_id", g); }))
        .then(function (rs) {
          rs.forEach(function (r) { if (r.error) throw r.error; });
          return add.length ? sb.from("ras_test_packages").insert(add.map(function (x) { var o = { test_id: id, package_id: x }; if (TS.freeOk) o.is_free = isFr(x); return o; })) : {};
        })
        .then(function (r) {
          if (r.error) throw r.error;
          return Promise.all(flip.map(function (x) { return sb.from("ras_test_packages").update({ is_free: isFr(x) }).eq("test_id", id).eq("package_id", x); }));
        })
        .then(function (rs) { rs.forEach(function (r) { if (r.error) throw r.error; }); return id; });
    }).then(function () { TS.edit = null; if (!(TS.linkBad && pks.length > 1)) flash(tsWord() + " saved."); loadRasTests(); }).catch(function (err) {
      if (/key_en_path/.test((err && err.message) || "")) { btn.disabled = false; return flash("One step is pending for the English answer key: run update26.sql once in Supabase (SQL Editor), then save again.", true); }
      if (/key_text_at/.test((err && err.message) || "")) { btn.disabled = false; return flash("One step is pending for the scheduled answer key: run update31.sql once in Supabase (SQL Editor), then save again.", true); }
      if (/q_text|key_text/.test((err && err.message) || "")) { btn.disabled = false; return flash("One step is pending for text questions: run update30.sql once in Supabase (SQL Editor), then save again.", true); }
      if (/model_path/.test((err && err.message) || "")) { btn.disabled = false; return flash("One step is pending for the model answer: run update27.sql once in Supabase (SQL Editor), then save again.", true); }
      stop(err);
    });
  }

  // Answer copies of one test: download each copy, enter marks, upload the checked copy.
  // The AI checking column of this view is filled by ras-ai.js through this small bridge.
  window.QEAdmin = { sb: sb, esc: esc, flash: flash, TS: TS, tsTest: tsTest, tsPack: tsPack, reload: function () { loadRasCopies(); } };
  function loadRasCopies() {
    sb.from("ras_copies").select("*").eq("test_id", TS.copiesOf).order("uploaded_at").then(function (c) {
      if (c.error) return fail(c.error);
      TS.copies = c.data || [];
      var ids = TS.copies.map(function (x) { return x.student_id; });
      return (ids.length ? sb.from("students").select("*").in("id", ids) : Promise.resolve({ data: [] })).then(function (st) {
        TS.stu = {};
        (st.data || []).forEach(function (x) { TS.stu[x.id] = x; });
        drawRasCopies();
      });
    });
  }
  function drawRasCopies() {
    var t = tsTest(TS.copiesOf);
    if (!t) { TS.copiesOf = null; return drawRasTests(); }
    var done = TS.copies.filter(function (x) { return x.marks !== null && x.marks !== undefined; }).length;
    var rows = TS.copies.map(function (x) {
      var st = TS.stu[x.student_id] || {}, hasMarks = x.marks !== null && x.marks !== undefined;
      return '<tr data-copy="' + x.id + '"><td><b>' + esc(st.name || "—") + '</b><br><a href="tel:+91' + esc(st.phone || "") + '">' + esc(st.phone || "") + "</a></td>"
        + "<td>" + esc(fmtDate(x.uploaded_at)) + '<br><button class="link" type="button" data-tfile="' + esc(x.file_path) + '">Download copy</button></td>'
        + '<td><input class="c-marks" type="number" min="0" step="0.25"' + (t.max_marks ? ' max="' + t.max_marks + '"' : "") + ' value="' + (hasMarks ? x.marks : "") + '" aria-label="Marks"></td>'
        + '<td class="c-rem">' + (x.remark ? '<div class="c-remtext">' + esc(x.remark) + "</div>" : '<span class="c-none">No remark</span>') + "</td>"
        + "<td>" + (x.checked_path ? '<span class="live">uploaded</span> <button class="link" type="button" data-tfile="' + esc(x.checked_path) + '">View</button><br>' : "")
        + '<input class="c-file" type="file" accept="application/pdf,.pdf" aria-label="Checked copy"></td>'
        + '<td class="c-ai" data-ai="' + x.id + '"></td>'
        + '<td class="acts"><button class="btn sm" type="button" data-csave="' + x.id + '">Save</button> <button class="btn sm line" type="button" data-cedit="' + x.id + '">Edit</button> <button class="link danger" type="button" data-cdel="' + x.id + '">Remove</button></td></tr>';
    }).join("");
    view.innerHTML = '<div class="head"><h1>RAS Mains</h1></div>' + rasPanel()
      + '<p><button class="link" type="button" id="c-back">← All tests of this package</button></p>'
      + '<div class="panel"><h2>' + esc(t.title) + "</h2><p style=\"color:var(--muted);margin:0 0 12px\">" + esc(TS.packs.filter(function (x) { return (TS.links[t.id] || []).indexOf(x.id) > -1; }).map(function (x) { return x.title; }).join(", ")) + " · Maximum marks " + (t.max_marks || "not set")
      + " · " + TS.copies.length + " copies uploaded, " + done + " checked</p>"
      + '<div class="tools">Paper upload ' + onOff(t.upload_on, t.id, "upload_on", "Open", "Closed") + " &nbsp; Result " + onOff(t.result_on, t.id, "result_on", "Shown", "Hidden")
      + '<button class="btn sm line" type="button" id="c-csv"' + (TS.copies.length ? "" : " disabled") + '>Download CSV</button> <span id="ai-tools"></span></div></div>'
      + '<p class="hint">Download each copy, check it, then enter the marks and upload the checked copy (PDF) and press Save on that line. Press Edit on a line to write or change the remark and see everything of that copy in one box. Students see marks, ranks and checked copies only after the Result is switched to Shown. A student can upload only once; if a wrong file was uploaded, use Remove on that line so the student can upload again.</p>'
      + (rows ? '<p class="hint" id="ai-note"></p><div class="panel ai-prog" id="ai-prog" hidden></div><p class="hint ai-msg" id="ai-msg" hidden></p>' : "")
      + (rows ? '<div class="scroll"><table class="copies"><thead><tr><th>Student</th><th>Uploaded</th><th>Marks</th><th>Remark</th><th>Checked copy</th><th>AI check</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div><div id="ai-panel"></div>'
        : '<p class="hint">No student has uploaded a copy for this test yet.</p>');
    if (window.QEAi) window.QEAi.draw();
  }
  function saveCopy(btn) {
    var id = Number(btn.dataset.csave), tr = btn.closest("tr"), t = tsTest(TS.copiesOf), x = TS.copies.filter(function (c) { return c.id === id; })[0];
    var raw = tr.querySelector(".c-marks").value.trim(), file = tr.querySelector(".c-file").files[0];
    var m = raw === "" ? null : Number(raw);
    if (m !== null && (isNaN(m) || m < 0 || (t.max_marks && m > t.max_marks))) return flash("Marks must be between 0 and " + (t.max_marks || "the maximum") + ".", true);
    // The remark is changed only in the Edit box, so Save on the line leaves it as it is.
    var upd = { marks: m };
    btn.disabled = true;
    (file ? rasUpload(file, "checked/" + t.id + "/" + x.student_id + "/" + Date.now() + ".pdf", true).then(function (p) { upd.checked_path = p; upd.checked_at = new Date().toISOString(); }) : Promise.resolve())
      .then(function () { return sb.from("ras_copies").update(upd).eq("id", id); })
      .then(function (r) {
        if (r.error) throw r.error;
        flash("Saved for " + ((TS.stu[x.student_id] || {}).name || "the student") + "."); loadRasTests();
      }).catch(function (err) { btn.disabled = false; fail(err); });
  }

  // Edit box of one copy: marks, the full remark and the checked copy together. Save writes them and the line shows the new values.
  function closeCopyEdit() { var o = document.getElementById("ce-box"); if (o) o.remove(); }
  function openCopyEdit(id) {
    var t = tsTest(TS.copiesOf), x = TS.copies.filter(function (c) { return c.id === id; })[0];
    if (!t || !x) return;
    closeCopyEdit();
    var st = TS.stu[x.student_id] || {}, hasMarks = x.marks !== null && x.marks !== undefined;
    // Improvement plan: the points saved by hand; when there are none yet, the points of an approved AI check are shown to start from.
    var ai = x.ai_status === "approved" && x.ai_data ? x.ai_data : {};
    var pl = x.plan || { focus: ai.key_improvement || "", negative: ai.negative || ai.improvements || [], positive: ai.positive || ai.strengths || [] };
    var lines = function (v) { return (Array.isArray(v) ? v : []).join("\n"); };
    var o = document.createElement("div");
    o.id = "ce-box"; o.className = "ce-ovl";
    o.innerHTML = '<form class="ce-card" role="dialog" aria-modal="true" aria-labelledby="ce-title" autocomplete="off">'
      + '<h2 id="ce-title">Edit copy</h2><p class="ce-who"><b>' + esc(st.name || "—") + "</b> · " + esc(st.phone || "") + " · " + esc(t.title) + "</p>"
      + '<label>Marks' + (t.max_marks ? " (out of " + t.max_marks + ")" : "") + '<input id="ce-marks" type="number" min="0" step="0.25"' + (t.max_marks ? ' max="' + t.max_marks + '"' : "") + ' value="' + (hasMarks ? x.marks : "") + '"></label>'
      + '<label>Remark / feedback for the student<textarea id="ce-remark" rows="5" maxlength="300">' + esc(x.remark || "") + '</textarea></label><p class="ce-count" id="ce-count"></p>'
      + '<fieldset class="ce-plan"><legend>My Improvement Plan (shown on the student\'s dashboard)</legend>'
      + '<label>Focus on this first (one short line)<input id="ce-focus" maxlength="200" value="' + esc(pl.focus || "") + '"></label>'
      + '<label>Mistakes in this test (one point per line)<textarea id="ce-neg" rows="5" maxlength="1500">' + esc(lines(pl.negative)) + "</textarea></label>"
      + '<label>What you did well (one point per line)<textarea id="ce-pos" rows="4" maxlength="1500">' + esc(lines(pl.positive)) + "</textarea></label>"
      + '<p class="ce-note">The remark above is shown only on the result page. These three boxes are shown only on the dashboard. For a copy approved through AI checking they start with the AI points; what you save here replaces them.</p></fieldset>'
      + '<label>Checked copy (PDF)' + (x.checked_path ? ' <span class="live">uploaded</span>' : "") + '<input id="ce-file" type="file" accept="application/pdf,.pdf"></label>'
      + '<p class="ce-note">' + (x.checked_path ? "Choose a file only if you want to replace the checked copy that is already uploaded." : "Optional: choose the checked copy to upload it now.") + "</p>"
      + '<div class="ce-acts"><button class="btn" type="submit" id="ce-save">Save</button> <button class="btn line" type="button" id="ce-cancel">Cancel</button></div></form>';
    document.body.appendChild(o);
    var ta = o.querySelector("#ce-remark"), cnt = o.querySelector("#ce-count");
    function count() { cnt.textContent = ta.value.length + " / 300 characters"; }
    ta.addEventListener("input", count); count();
    o.querySelector("#ce-cancel").addEventListener("click", closeCopyEdit);
    o.addEventListener("mousedown", function (e) { if (e.target === o) closeCopyEdit(); });
    o.addEventListener("keydown", function (e) { if (e.key === "Escape") closeCopyEdit(); });
    o.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var raw = o.querySelector("#ce-marks").value.trim(), file = o.querySelector("#ce-file").files[0], btn = o.querySelector("#ce-save");
      var m = raw === "" ? null : Number(raw);
      if (m !== null && (isNaN(m) || m < 0 || (t.max_marks && m > t.max_marks))) return flash("Marks must be between 0 and " + (t.max_marks || "the maximum") + ".", true);
      var points = function (id) { return o.querySelector(id).value.split("\n").map(function (v) { return v.replace(/\s+/g, " ").trim().slice(0, 200); }).filter(Boolean).slice(0, 12); };
      var plan = { focus: o.querySelector("#ce-focus").value.replace(/\s+/g, " ").trim(), negative: points("#ce-neg"), positive: points("#ce-pos") };
      var upd = { marks: m, remark: ta.value.trim() };
      // The plan is written only when it was changed in this box. Three empty boxes clear the hand-written plan.
      var same = function (a, b) { return JSON.stringify(a || []) === JSON.stringify(b || []); };
      if (plan.focus !== String(pl.focus || "") || !same(plan.negative, pl.negative) || !same(plan.positive, pl.positive)) {
        upd.plan = plan.focus || plan.negative.length || plan.positive.length ? plan : null;
      }
      btn.disabled = true; btn.textContent = "Saving…";
      (file ? rasUpload(file, "checked/" + t.id + "/" + x.student_id + "/" + Date.now() + ".pdf", true).then(function (p) { upd.checked_path = p; upd.checked_at = new Date().toISOString(); }) : Promise.resolve())
        .then(function () { return sb.from("ras_copies").update(upd).eq("id", id); })
        .then(function (r) {
          if (r.error) throw r.error;
          closeCopyEdit(); flash("Saved for " + (st.name || "the student") + "."); loadRasTests();
        }).catch(function (err) { btn.disabled = false; btn.textContent = "Save"; fail(err); });
    });
    ta.focus();
  }

  // Payment details shown to a student after Buy Now: UPI ID, QR code and the WhatsApp number for the screenshot.
  // Saved in the settings table (keys ras_upi, ras_upi_name, ras_qr, ras_wa).
  function loadRasPayment() {
    Promise.all([sb.from("settings").select("*"), loadRasMeta(), sb.rpc("admin_razorpay_status"),
      sb.from("ras_orders").select("*").order("created_at", { ascending: false }).limit(1000),
      sb.from("ras_packages").select("*"),
      sb.from("ras_offer_clicks").select("*").order("created_at", { ascending: false }).limit(1000)]).then(function (r) {
      r[4] = r[4].data || [];
      OC.bad = !!r[5].error; OC.rows = r[5].data || [];
      if (r[0].error) return fail(r[0].error);
      var s = {};
      (r[0].data || []).forEach(function (row) { s[row.k] = row.v; });
      var on = !!((s.ras_upi || "").trim() || (s.ras_qr || "").trim());
      var rzBad = !!r[2].error, rz = r[2].data || { key_id: "", has_secret: false }, rzMode = s.ras_pay_mode === "razorpay", orders = r[3].data || [];
      var sids = orders.concat(OC.rows).map(function (o) { return o.student_id; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      // Student names are read in groups of 100 ids so that the request address never gets too long.
      var groups = [];
      for (var gi = 0; gi < sids.length; gi += 100) groups.push(sb.from("students").select("*").in("id", sids.slice(gi, gi + 100)));
      // Packages already owned by the students of the More Offers list, to show who bought after asking.
      var ocIds = OC.rows.map(function (o) { return o.student_id; }).filter(function (v, i, a) { return a.indexOf(v) === i; }), ownGroups = [];
      for (var oi = 0; oi < ocIds.length; oi += 100) ownGroups.push(sb.from("student_packages").select("*").in("student_id", ocIds.slice(oi, oi + 100)));
      return Promise.all([Promise.all(groups), Promise.all(ownGroups)]).then(function (both) {
      var names = {}, sts = both[0];
      sts.forEach(function (st) { (st.data || []).forEach(function (x) { names[x.id] = x; }); });
      OC.own = {};
      both[1].forEach(function (g) { (g.data || []).forEach(function (x) { OC.own[x.student_id + "|" + x.package_id] = true; }); });
      PO.orders = orders; PO.names = names; PO.packs = r[4] || [];
      var rzBox = rzBad
        ? '<div class="panel"><h2>Online payment (Razorpay)</h2><p class="hint bad" style="margin:0"><b>One step is pending.</b> Run update23.sql once in Supabase (SQL Editor), then refresh this page.</p></div>'
        : '<form class="panel" id="rz-form"><h2>How students pay</h2>'
          + '<label class="check full"><input type="radio" name="rz-mode" value="upi"' + (rzMode ? "" : " checked") + "> <b>UPI / QR code</b> &nbsp;The student pays to your UPI ID or QR code and sends the screenshot on WhatsApp; you assign the package.</label>"
          + '<label class="check full"><input type="radio" name="rz-mode" value="razorpay"' + (rzMode ? " checked" : "") + "> <b>Razorpay (automatic)</b> &nbsp;The student pays in the Razorpay window and the package is assigned at once.</label>"
          + '<div class="fields" style="margin-top:14px"><label>Razorpay Key ID (starts with rzp_test_ or rzp_live_)<input id="rz-key" maxlength="60" autocomplete="off" value="' + esc(rz.key_id) + '"></label>'
          + "<label>Razorpay Key Secret" + (rz.has_secret ? ' <span class="live">saved</span> (leave empty to keep it)' : "") + '<input id="rz-secret" type="password" maxlength="100" autocomplete="new-password" placeholder="' + (rz.has_secret ? "••••••••" : "") + '"></label></div>'
          + '<p style="color:var(--muted);font-size:.9rem;margin:10px 0 0">The Key Secret is kept only in the database and is never shown again or sent to the website. Use the Test Mode keys first and make one test payment before you switch to the Live keys.</p>'
          + '<div class="savebar plain"><button class="btn" type="submit" id="rz-save">Save Payment Method</button></div></form>';
      var ordBox = rzBad || !orders.length ? "" : payOrdersBox();
      view.innerHTML = '<div class="head"><h1>RAS Mains</h1></div>' + rasPanel() + rzBox
        + '<p class="hint">' + (on ? "<b>Payment details are set.</b> " : "<b>Payment details are not set yet.</b> Until a UPI ID or a QR code is added, Buy Now shows the \"Online purchase opens soon\" message. ")
        + "After Buy Now (and login), the student sees a popup with the package name, the amount, this QR code and UPI ID, and a WhatsApp button to send the payment screenshot. Check the payment in your bank or UPI app, then assign the package in the Students tab.</p>"
        + '<form class="panel" id="pay-form"><h2>Common payment details (used for every package)</h2><div class="fields">'
        + '<label>UPI ID (e.g. qualityeducation@upi)<input id="pay-upi" maxlength="80" autocomplete="off" value="' + esc(s.ras_upi || "") + '"></label>'
        + '<label>Name on the UPI account (shown in the student\'s UPI app)<input id="pay-name" maxlength="60" value="' + esc(s.ras_upi_name || "") + '"></label>'
        + fieldHtml(["ras_qr", "QR code image", "image", "Upload the QR code from your UPI or bank app. A square image works best. JPG, PNG or WebP."], { ras_qr: s.ras_qr || "" })
        + '<label class="full">WhatsApp number for payment screenshots (not used any more: every Call and WhatsApp button of RAS Mains now uses the "RAS Mains contact number" in Page Text)<input id="pay-wa" type="tel" inputmode="numeric" maxlength="16" value="' + esc(s.ras_wa || "") + '"></label>'
        + '</div><div class="savebar"><button class="btn" type="submit" id="pay-save">Save Payment Details</button></div></form>'
        + '<p class="hint"><b>Different UPI ID or QR code for one package:</b> open the Packages tab, press Edit on that package and fill "UPI ID for this package only" or "QR code for this package only". That package then shows its own details; all other packages keep showing the common ones above.</p>'
        + '<p class="hint">The line shown under the QR code ("After the payment, share the payment screenshot…") and the other words of the popup can be changed in the Page Text tab, in the box "Message after Buy Now".</p>'
        + ordBox + offerBox();
      });
    });
  }
  // Online payments list with filters (date range, student, package, amount, status) and a CSV export of the filtered rows.
  var PO = { orders: [], names: {}, packs: [], f: { from: "", to: "", q: "", pack: "", amt: "", status: "" } };
  function poPack(o) { var pk = PO.packs.filter(function (p) { return p.id === o.package_id; })[0]; return pk ? pk.title : "Package " + o.package_id; }
  function poFull(t) { return t ? new Date(t).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : ""; }
  function poDay(v) { var d = new Date(v); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function poList() {
    var f = PO.f, q = f.q.trim().toLowerCase();
    return PO.orders.filter(function (o) {
      var n = PO.names[o.student_id] || {}, day = poDay(o.created_at);
      if (f.from && day < f.from) return false;
      if (f.to && day > f.to) return false;
      if (q && ((n.name || "") + " " + (n.phone || "")).toLowerCase().indexOf(q) < 0) return false;
      if (f.pack && String(o.package_id) !== f.pack) return false;
      if (f.amt && String(o.amount) !== f.amt) return false;
      if (f.status && (o.status === "paid" ? "paid" : "open") !== f.status) return false;
      return true;
    });
  }
  function poRows() {
    var list = poList(), paid = list.filter(function (o) { return o.status === "paid"; });
    var total = paid.reduce(function (t, o) { return t + (Number(o.amount) || 0); }, 0);
    var info = "Showing " + list.length + " of " + PO.orders.length + (PO.orders.length >= 1000 ? " (latest 1000)" : "") + " · Paid: " + paid.length + " · Amount received: ₹" + total.toLocaleString("en-IN");
    var rows = list.slice(0, 500).map(function (o) {
      var n = PO.names[o.student_id] || {};
      return "<tr><td>" + esc(fmtDate(o.created_at)) + "</td><td><b>" + esc(n.name || "—") + "</b><br>" + esc(n.phone || "") + "</td><td>" + esc(poPack(o)) + "</td><td>₹" + o.amount
        + "</td><td>" + (o.status === "paid" ? '<span class="live">Paid</span>' : '<span class="hid">Not completed</span>') + "</td><td>" + esc(o.rz_payment_id || "—") + "</td></tr>";
    }).join("") || '<tr><td colspan="6" class="none">No payment matches these filters.</td></tr>';
    return { info: info + (list.length > 500 ? " · The first 500 rows are shown here; the CSV file has all of them." : ""), rows: rows };
  }
  function payOrdersBox() {
    var f = PO.f, d = poRows(), opt = function (v, t, cur) { return '<option value="' + esc(v) + '"' + (String(cur) === String(v) ? " selected" : "") + ">" + esc(t) + "</option>"; };
    var packIds = PO.orders.map(function (o) { return o.package_id; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var amts = PO.orders.map(function (o) { return o.amount; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (x, y) { return x - y; });
    return '<h2 class="subh">Online payments</h2><div class="tools po-tools">'
      + '<label class="po-f">From date<input type="date" id="po-from" value="' + esc(f.from) + '"></label><label class="po-f">To date<input type="date" id="po-to" value="' + esc(f.to) + '"></label>'
      + '<label class="po-f">Student<input type="search" id="po-q" placeholder="Name or mobile" value="' + esc(f.q) + '"></label>'
      + '<label class="po-f">Package<select id="po-pack">' + opt("", "All packages", f.pack) + packIds.map(function (id) { return opt(id, poPack({ package_id: id }), f.pack); }).join("") + "</select></label>"
      + '<label class="po-f">Amount<select id="po-amt">' + opt("", "All amounts", f.amt) + amts.map(function (v) { return opt(v, "₹" + v, f.amt); }).join("") + "</select></label>"
      + '<label class="po-f">Status<select id="po-status">' + opt("", "All status", f.status) + opt("paid", "Paid", f.status) + opt("open", "Not completed", f.status) + "</select></label>"
      + '<button class="btn sm line" type="button" id="po-clear">Clear</button><button class="btn sm line" type="button" id="po-csv">Download Excel (CSV)</button></div>'
      + '<p class="hint" id="po-info" style="margin:8px 0">' + esc(d.info) + "</p>"
      + '<div class="scroll"><table><thead><tr><th>Date</th><th>Student</th><th>Package</th><th>Amount</th><th>Status</th><th>Razorpay payment ID</th></tr></thead><tbody id="po-body">' + d.rows + "</tbody></table></div>";
  }
  function poRedraw() {
    ["from", "to", "q", "pack", "amt", "status"].forEach(function (k) { PO.f[k] = $("po-" + k).value; });
    var d = poRows(); $("po-body").innerHTML = d.rows; $("po-info").textContent = d.info;
  }
  function poCsv() {
    var list = poList();
    if (!list.length) return flash("No payment matches these filters.", true);
    csvFile("ras-online-payments", [["Date", "Student", "Mobile", "Package", "Amount", "Status", "Razorpay payment ID", "Razorpay order ID", "Paid at"]].concat(list.map(function (o) {
      var n = PO.names[o.student_id] || {};
      return [poFull(o.created_at), n.name || "", n.phone || "", poPack(o), o.amount, o.status === "paid" ? "Paid" : "Not completed", o.rz_payment_id || "", o.rz_order_id || "", poFull(o.paid_at)];
    })));
  }
  // "More Offers" interest list: students who opened the More Offers popup of a package (newest first).
  var OC = { rows: [], own: {}, bad: false, q: "", st: "" };
  function ocList() {
    var q = OC.q.trim().toLowerCase();
    return OC.rows.filter(function (o) {
      var n = PO.names[o.student_id] || {}, bought = !!OC.own[o.student_id + "|" + o.package_id];
      if (q && ((n.name || "") + " " + (n.phone || "") + " " + poPack(o)).toLowerCase().indexOf(q) < 0) return false;
      if (OC.st && (bought ? "yes" : "no") !== OC.st) return false;
      return true;
    });
  }
  function ocRows() {
    var list = ocList();
    return { info: "Showing " + list.length + " of " + OC.rows.length + (OC.rows.length >= 1000 ? " (latest 1000)" : ""),
      rows: list.slice(0, 500).map(function (o) {
        var n = PO.names[o.student_id] || {}, bought = !!OC.own[o.student_id + "|" + o.package_id];
        return "<tr><td>" + esc(fmtDate(o.created_at)) + "</td><td><b>" + esc(n.name || "—") + "</b></td><td>" + esc(n.phone || "") + "</td><td>" + esc(n.city || "") + "</td><td>" + esc(poPack(o))
          + "</td><td>" + (bought ? '<span class="live">Purchased</span>' : '<span class="hid">Not yet</span>') + "</td></tr>";
      }).join("") || '<tr><td colspan="6" class="none">No student matches.</td></tr>' };
  }
  function offerBox() {
    if (OC.bad) return '<h2 class="subh">More Offers clicks</h2><p class="hint bad"><b>One step is pending.</b> Run update25.sql once in Supabase (SQL Editor), then refresh this page.</p>';
    if (!OC.rows.length) return '<h2 class="subh">More Offers clicks</h2><p class="hint">No student has opened More Offers yet. Students who press the More Offers button (after login) are listed here with their name and mobile number.</p>';
    var d = ocRows();
    return '<h2 class="subh">More Offers clicks</h2><div class="tools po-tools">'
      + '<label class="po-f">Search<input type="search" id="oc-q" placeholder="Student, mobile or package" value="' + esc(OC.q) + '"></label>'
      + '<label class="po-f">Purchased<select id="oc-st"><option value="">All students</option><option value="no"' + (OC.st === "no" ? " selected" : "") + '>Not purchased yet</option><option value="yes"' + (OC.st === "yes" ? " selected" : "") + ">Purchased</option></select></label>"
      + '<button class="btn sm line" type="button" id="oc-csv">Download Excel (CSV)</button></div>'
      + '<p class="hint" id="oc-info" style="margin:8px 0">' + esc(d.info) + "</p>"
      + '<div class="scroll"><table><thead><tr><th>Date</th><th>Student</th><th>Mobile</th><th>City</th><th>Package</th><th>Purchased</th></tr></thead><tbody id="oc-body">' + d.rows + "</tbody></table></div>";
  }
  function ocRedraw() { OC.q = $("oc-q").value; OC.st = $("oc-st").value; var d = ocRows(); $("oc-body").innerHTML = d.rows; $("oc-info").textContent = d.info; }
  function ocCsv() {
    var list = ocList();
    if (!list.length) return flash("No student matches.", true);
    csvFile("ras-more-offers", [["Date", "Student", "Mobile", "Mail ID", "City", "Package", "Purchased"]].concat(list.map(function (o) {
      var n = PO.names[o.student_id] || {};
      return [poFull(o.created_at), n.name || "", n.phone || "", n.email || "", n.city || "", poPack(o), OC.own[o.student_id + "|" + o.package_id] ? "Yes" : "No"];
    })));
  }
  function saveRazorpay() {
    var mode = (document.querySelector('input[name="rz-mode"]:checked') || {}).value === "razorpay" ? "razorpay" : "upi";
    var key = $("rz-key").value.trim(), secret = $("rz-secret").value.trim(), btn = $("rz-save");
    if (key && !/^rzp_(test|live)_[A-Za-z0-9]{6,40}$/.test(key)) { $("rz-key").focus(); return flash("The Key ID should start with rzp_test_ or rzp_live_. Copy it again from the Razorpay dashboard.", true); }
    btn.disabled = true;
    sb.rpc("admin_set_razorpay", { p_key_id: key, p_key_secret: secret }).then(function (r) {
      if (r.error) throw r.error;
      var ready = r.data && r.data.key_id && r.data.has_secret;
      if (mode === "razorpay" && !ready) { mode = "upi"; flash("Enter both the Key ID and the Key Secret to turn on Razorpay. UPI / QR is still active.", true); }
      else flash(mode === "razorpay" ? "Razorpay is now active (" + (/^rzp_test_/.test(r.data.key_id) ? "TEST mode keys: no real money is taken" : "LIVE keys") + "). Buy Now opens the Razorpay payment window." : "UPI / QR is now active. Buy Now shows the QR code and UPI ID.");
      return sb.from("settings").upsert([{ k: "ras_pay_mode", v: mode }]).then(function (r2) { if (r2.error) throw r2.error; publishPaperCache(); loadRasPayment(); });
    }).catch(function (err) { btn.disabled = false; fail(err); });
  }
  function saveRasPayment() {
    var upi = $("pay-upi").value.trim(), name = $("pay-name").value.trim(), waRaw = $("pay-wa").value.replace(/\D/g, ""), btn = $("pay-save");
    var wa = waRaw.length > 10 ? waRaw.slice(-10) : waRaw;
    if (upi && !/^[A-Za-z0-9._-]{2,}@[A-Za-z0-9.-]{2,}$/.test(upi)) { $("pay-upi").focus(); return flash("This does not look like a UPI ID. It should look like name@bank, without spaces.", true); }
    if (wa && !/^[6-9]\d{9}$/.test(wa)) { $("pay-wa").focus(); return flash("Enter a valid 10-digit WhatsApp number.", true); }
    var file = $("e-ras_qr-file").files[0];
    btn.disabled = true;
    (file ? uploadImage(file, "pay", { keepPng: true, max: 900 }) : Promise.resolve($("e-ras_qr").value.trim())).then(function (qr) {
      return sb.from("settings").upsert([{ k: "ras_upi", v: upi }, { k: "ras_upi_name", v: name }, { k: "ras_qr", v: qr }, { k: "ras_wa", v: wa }]).then(function (r) {
        if (r.error) throw r.error;
        publishPaperCache();
        flash(upi || qr ? "Payment details saved. Buy Now now shows the payment popup on the website." : "Payment details cleared. Buy Now shows the \"Online purchase opens soon\" message again.");
        loadRasPayment();
      });
    }).catch(function (err) { btn.disabled = false; fail(err); });
  }

  // Students who created a profile on the website (table: students, SQL: update17.sql). 100 per page, newest first.
  function stuQuery(sel, opts) {
    // With a package chosen in the filter, only the students who have that package are listed.
    // RAS Mains Free Content > Students lists only the students who joined a free package (all of them, or the chosen one).
    var join = R.stuPack || R.stuFree;
    var q = sb.from("students").select(join ? sel + ",student_packages!inner(package_id,created_at)" : sel, opts), t = R.stuQ.trim().replace(/[%,()]/g, " ").trim();
    if (R.stuPack) q = q.eq("student_packages.package_id", Number(R.stuPack));
    else if (R.stuFree) q = q.in("student_packages.package_id", stuPacks().map(function (p) { return p.id; }));
    if (t) q = q.or("name.ilike.%" + t + "%,phone.ilike.%" + t + "%,city.ilike.%" + t + "%,email.ilike.%" + t + "%,father.ilike.%" + t + "%");
    return q.order("created_at", { ascending: false });
  }
  // Packages and how many students are enrolled in each one (purchased, assigned by an admin, or a free package taken).
  function loadEnroll() {
    return sb.from("ras_packages").select("*").order("sort").then(function (p) {
      R.packs = p.data || [];
      return Promise.all(R.packs.map(function (k) { return sb.from("student_packages").select("id", { count: "exact", head: true }).eq("package_id", k.id); })).then(function (c) {
        R.enroll = {};
        R.packs.forEach(function (k, i) { R.enroll[k.id] = c[i].error ? null : (c[i].count || 0); });
      });
    });
  }
  // The students of the paid packages (RAS Mains > Students) and of the free packages (RAS Mains Free Content > Students)
  // are kept apart: each list shows, filters, assigns and counts only its own kind of package.
  function stuPacks() { return (R.packs || []).filter(function (p) { return !!p.is_free === !!R.stuFree; }); }
  function loadStudents() {
    var freeNow = S.rsub === "free";
    if (!!R.stuFree !== freeNow) { R.stuFree = freeNow; R.stuQ = ""; R.stuPage = 0; R.stuNew = false; R.stuEdit = null; R.assign = null; }
    var from = R.stuPage * STU_PER;
    loadEnroll().then(function () {
      // A package filter left over from the other list does not apply here.
      if (R.stuPack && !stuPacks().some(function (p) { return String(p.id) === String(R.stuPack); })) R.stuPack = "";
      if (R.stuFree && !stuPacks().length) return [{ data: [], count: 0 }];
      return Promise.all([stuQuery("*", { count: "exact" }).range(from, from + STU_PER - 1), loadRasMeta()]);
    }).then(function (r) {
      R.stuBad = !!r[0].error;
      R.stu = r[0].data || []; R.stuCount = r[0].count || 0;
      if (!R.stuBad && !R.stu.length && R.stuPage > 0) { R.stuPage = 0; return loadStudents(); }
      if (R.stuBad || !R.stu.length) { R.own = []; return drawStudents(); }
      // Packages (for the Assign list) and the packages already assigned to the students on this page.
      var ids = R.stu.map(function (x) { return x.id; });
      // The centre chosen by each student (offline packages). A missing table (update39.sql not run) only leaves it out.
      var cq = sb.from("ras_centre_choices").select("student_id,package_id,centre_name").in("student_id", ids).then(function (c) { return c; }, function () { return { data: [] }; });
      return Promise.all([sb.from("student_packages").select("*").in("student_id", ids), cq]).then(function (both) {
        var p = both[0];
        R.ownBad = !!p.error; R.own = p.data || [];
        R.centre = {};
        ((both[1] && both[1].data) || []).forEach(function (c) { R.centre[c.student_id + ":" + c.package_id] = c.centre_name; });
        drawStudents();
      });
    });
  }
  function drawStudents() {
    var pages = Math.max(1, Math.ceil(R.stuCount / STU_PER)), from = R.stuPage * STU_PER;
    var body = R.stuBad
      ? '<p class="hint bad"><b>One step is pending.</b> Run update17.sql once in Supabase (SQL Editor), then refresh this page.</p>'
      : (R.stuFree ? '<p class="hint">Students who joined a free package (they pressed "Add to My Packages" on the Free RAS Mains Content page). Paid packages and their students are in RAS Mains > Students.</p>'
          : '<p class="hint">Students who created a profile on the website. If a student forgets the password, use "Set Password" and tell the student the new password. Students of the free packages are listed in RAS Mains Free Content > Students.</p>')
        + (stuPacks().length ? '<div class="enroll">' + stuPacks().map(function (k) {
            return '<button type="button" class="enr' + (String(R.stuPack) === String(k.id) ? " on" : "") + '" data-enr="' + k.id + '"><b>' + (R.enroll[k.id] == null ? "—" : R.enroll[k.id]) + "</b><span>" + esc(k.title) + "</span></button>";
          }).join("") + "</div>" : "")
        + '<form class="tools" id="stu-search"><input id="stu-q" type="search" style="min-width:300px" placeholder="Search by name, father name, mobile, mail id or city" value="' + esc(R.stuQ) + '" aria-label="Search students">'
        + '<select id="stu-pack" aria-label="Package" style="max-width:320px"><option value="">' + (R.stuFree ? "All free packages" : "All students") + "</option>" + stuPacks().map(function (k) {
            return '<option value="' + k.id + '"' + (String(R.stuPack) === String(k.id) ? " selected" : "") + ">" + esc(k.title) + (R.enroll[k.id] == null ? "" : " · " + R.enroll[k.id] + " enrolled") + "</option>";
          }).join("") + "</select>"
        + '<button class="btn sm" type="submit">Search</button>' + (R.stuQ || R.stuPack ? '<button class="btn sm line" type="button" id="stu-clear">Clear</button>' : "")
        + '<button class="btn sm line" type="button" id="stu-csv"' + (R.stuCount ? "" : " disabled") + ">Download CSV</button></form>"
        + '<p class="cnt" style="color:var(--muted);margin:0 0 10px">' + (R.stuCount ? "Showing " + (from + 1) + "–" + (from + R.stu.length) + " of " + R.stuCount + (R.stuQ || R.stuPack ? " matching" : "") + " students" + (R.stuPack ? " enrolled in " + esc(packTitle(Number(R.stuPack))) : "") : R.stuQ ? "No student matches this search." : "No student has created a profile yet.") + "</p>"
        + (R.stu.length ? '<div class="scroll"><table><thead><tr><th>' + (R.stuFree ? "Joined free package" : "Joined") + '</th><th>Name</th><th>Father Name</th><th>Mobile</th><th>Mail ID</th><th>Category</th><th>Gender</th><th>State</th><th>District</th><th>Packages</th><th></th></tr></thead><tbody>'
          + R.stu.map(function (x) {
            // Free list: the day the student added the free package (the latest one when there are several).
            var sp = R.stuFree ? (x.student_packages || []).map(function (o) { return o.created_at; }).sort().pop() : "";
            return "<tr><td>" + esc(fmtDate(sp || x.created_at)) + "</td><td><b>" + esc(x.name) + "</b></td><td>" + esc(x.father || "—") + '</td><td><a href="tel:+91' + esc(x.phone) + '">' + esc(x.phone) + "</a></td><td>"
              + (x.email ? '<a href="mailto:' + esc(x.email) + '">' + esc(x.email) + "</a>" : "—") + "</td><td>" + esc(x.category || "—") + "</td><td>" + esc(x.gender || "—") + "</td><td>" + esc(x.state || "—") + "</td><td>" + esc(x.city || "—")
              + "</td><td>" + ownHtml(x)
              + '</td><td class="acts"><button class="link" type="button" data-stu-edit="' + esc(x.id) + '">Edit</button> <button class="link" type="button" data-stu-pass="' + esc(x.phone) + '" data-stu-name="' + esc(x.name) + '">Set Password</button></td></tr>';
          }).join("") + "</tbody></table></div>" : "")
        + (pages > 1 ? '<div class="pager"><button class="btn sm line" type="button" data-stu-page="' + (R.stuPage - 1) + '"' + (R.stuPage ? "" : " disabled") + ">‹ Previous</button><span>Page " + (R.stuPage + 1) + " of " + pages
          + '</span><button class="btn sm line" type="button" data-stu-page="' + (R.stuPage + 1) + '"' + (R.stuPage < pages - 1 ? "" : " disabled") + ">Next ›</button></div>" : "");
    view.innerHTML = '<div class="head"><h1>' + (R.stuFree ? "RAS Mains Free Content" : "RAS Mains") + "</h1>" + (R.stuBad || R.stuNew || R.stuFree ? "" : '<button class="btn" type="button" id="stu-new">+ Add Student</button>') + "</div>"
      + rasPanel() + (R.stuNew && !R.stuBad ? studentForm() : "") + (R.stuEdit && !R.stuBad ? studentEditForm() : "") + (R.assign && !R.stuBad ? assignForm() : "") + body;
  }
  // Packages of one student as small labels (each with a remove button), plus the Assign link.
  function packTitle(id) { var p = R.packs.filter(function (x) { return x.id === id; })[0]; return p ? p.title : "Package " + id; }
  function ownHtml(x) {
    if (R.ownBad) return '<span class="none">Run update18.sql</span>';
    var ids = stuPacks().map(function (p) { return p.id; });
    var mine = R.own.filter(function (o) { return o.student_id === x.id && ids.indexOf(o.package_id) > -1; });
    return '<div class="ownp">' + mine.map(function (o) {
      return '<span class="ownchip" title="' + esc((o.amount ? "₹" + o.amount + " · " : "") + (o.note || "") + " · " + fmtDate(o.created_at)) + '">' + esc(packTitle(o.package_id)) + (o.expires_on ? ' <small class="own-till">till ' + esc(fmtDay(o.expires_on)) + "</small>" : "")
        + (R.centre && R.centre[o.student_id + ":" + o.package_id] ? ' <small class="own-till">· ' + esc(R.centre[o.student_id + ":" + o.package_id]) + "</small>" : "")
        + '<button type="button" aria-label="Remove this package" data-own-del="' + o.id + '" data-own-name="' + esc(x.name) + '" data-own-pack="' + esc(packTitle(o.package_id)) + '">×</button></span>';
    }).join("") + '<button class="link" type="button" data-assign="' + esc(x.id) + '">+ Assign</button></div>';
  }
  function assignForm() {
    var x = R.stu.filter(function (st) { return st.id === R.assign; })[0];
    if (!x) return "";
    var has = R.own.filter(function (o) { return o.student_id === x.id; }).map(function (o) { return o.package_id; });
    var free = stuPacks().filter(function (p) { return has.indexOf(p.id) < 0; });
    return '<form class="panel" id="assign-form"><h2>Assign a package to ' + esc(x.name) + " (" + esc(x.phone) + ")</h2>"
      + (free.length
        ? '<div class="fields"><label class="full">Package<select id="as-pack" required>' + (free.length > 1 ? '<option value="">Select a package</option>' : "")
          + free.map(function (p) { return '<option value="' + p.id + '">' + esc(p.title) + (p.price ? " (₹" + p.price + ")" : "") + (p.is_active ? "" : " · hidden on website") + "</option>"; }).join("") + "</select></label>"
          + '<label>Amount received (₹), for your record<input id="as-amount" type="number" min="0" max="1000000" inputmode="numeric" placeholder="e.g. 5000"></label>'
          + '<label>Note, for your record (e.g. UPI, UTR number, cash, offline)<input id="as-note" maxlength="200"></label></div>'
          + '<div class="savebar"><button class="btn" type="submit" id="as-save">Assign Package</button> <button class="btn line" type="button" id="assign-cancel">Cancel</button></div>'
        : '<p class="hint">' + (stuPacks().length ? "This student already has every package." : "No package has been added yet. Add one in the Packages tab first.") + '</p><div class="savebar"><button class="btn line" type="button" id="assign-cancel">Close</button></div>')
      + "</form>";
  }
  function assignPackage() {
    var pid = Number($("as-pack").value), amount = Math.max(0, Math.round(Number($("as-amount").value) || 0)), btn = $("as-save");
    if (!pid) { $("as-pack").focus(); return flash("Select a package.", true); }
    var x = R.stu.filter(function (st) { return st.id === R.assign; })[0];
    btn.disabled = true;
    sb.from("student_packages").insert([{ student_id: R.assign, package_id: pid, amount: amount, note: $("as-note").value.trim() }]).then(function (r) {
      if (r.error) { btn.disabled = false; return r.error.code === "23505" ? flash("This student already has this package.", true) : fail(r.error); }
      R.assign = null;
      flash(packTitle(pid) + " assigned to " + (x ? x.name : "the student") + ". It now shows as Purchased for this student on the website.");
      loadStudents();
    });
  }
  // Admin creates a profile for a student (same fields as the website form). The student can then login
  // on the website with this mobile number and password.
  function studentForm() {
    var st = Q.stu, f = function (label, inner) { return "<label>" + label + inner + "</label>"; };
    return '<form class="panel" id="stu-new-form" autocomplete="off"><h2>Add Student</h2><div class="fields">'
      + f("Full name", '<input id="sn-name" maxlength="80" required>') + f("Father's name", '<input id="sn-father" maxlength="80" required>')
      + f("Mobile number (10 digits). This is the login id", '<input id="sn-phone" type="tel" inputmode="numeric" maxlength="16" required>')
      + f("Mail ID", '<input id="sn-email" type="email" maxlength="120" required>')
      + f("Category", '<select id="sn-category" required>' + st.options(st.CATEGORIES, "Select") + "</select>")
      + f("Gender", '<select id="sn-gender" required>' + st.options(st.GENDERS, "Select") + "</select>")
      + f("State", '<select id="sn-state" required>' + st.options(st.STATES, "", "Rajasthan") + "</select>")
      + f("District", '<input id="sn-city" maxlength="60" required>')
      + f("Password for the student (at least 6 characters). Tell the student this password", '<input id="sn-pass" type="text" autocomplete="off" minlength="6" maxlength="72" required>')
      + '</div><div class="savebar"><button class="btn" type="submit" id="sn-save">Create Profile</button> <button class="btn line" type="button" id="stu-new-cancel">Cancel</button></div></form>';
  }
  // Admin edits the profile of an existing student. Changing the mobile number also changes the login id.
  function studentEditForm() {
    var x = R.stu.filter(function (v) { return v.id === R.stuEdit; })[0];
    if (!x) return "";
    var st = Q.stu, f = function (label, inner) { return "<label>" + label + inner + "</label>"; };
    var inp = function (id, val, more) { return '<input id="' + id + '" value="' + esc(val || "") + '" ' + (more || "") + ">"; };
    return '<form class="panel" id="stu-edit-form" autocomplete="off"><h2>Edit profile of ' + esc(x.name) + '</h2><div class="fields">'
      + f("Full name", inp("se-name", x.name, 'maxlength="80" required')) + f("Father's name", inp("se-father", x.father, 'maxlength="80"'))
      + f("Mobile number (10 digits). This is the login id: if you change it, the student logs in with the new number and the same password", inp("se-phone", x.phone, 'type="tel" inputmode="numeric" maxlength="16" required'))
      + f("Mail ID", inp("se-email", x.email, 'type="email" maxlength="120"'))
      + f("Category", '<select id="se-category">' + st.options(st.CATEGORIES, "Select", x.category) + "</select>")
      + f("Gender", '<select id="se-gender">' + st.options(st.GENDERS, "Select", x.gender) + "</select>")
      + f("State", '<select id="se-state">' + st.options(st.STATES, "Select", x.state) + "</select>")
      + f("District", inp("se-city", x.city, 'maxlength="60"'))
      + '</div><div class="savebar plain"><button class="btn" type="submit" id="se-save">Save Profile</button> <button class="btn line" type="button" id="stu-edit-cancel">Cancel</button></div></form>';
  }
  function saveStudentEdit() {
    var st = Q.stu, val = function (id) { return $(id).value.replace(/\s+/g, " ").trim(); }, btn = $("se-save");
    var x = R.stu.filter(function (v) { return v.id === R.stuEdit; })[0], phone = st.cleanPhone($("se-phone").value), email = val("se-email").toLowerCase(), name = val("se-name");
    if (!x) return;
    if (name.length < 2) { $("se-name").focus(); return flash("Enter the full name.", true); }
    if (!phone) { $("se-phone").focus(); return flash("Enter a valid 10-digit mobile number.", true); }
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { $("se-email").focus(); return flash("Enter a valid Mail ID, or leave it empty.", true); }
    if (phone !== x.phone && !window.confirm("Change the mobile number of " + x.name + " from " + x.phone + " to " + phone + "?\n\nThe student will then login with " + phone + " and the same password. Tell the student about this change.")) return;
    btn.disabled = true;
    sb.rpc("admin_update_student", { p_id: x.id, p_name: name, p_phone: phone, p_email: email, p_father: val("se-father"),
      p_category: $("se-category").value, p_gender: $("se-gender").value, p_state: $("se-state").value, p_city: val("se-city") }).then(function (r) {
      if (r.error) {
        btn.disabled = false;
        if (/PHONE_IN_USE/.test(r.error.message || "")) return flash("Another student already uses the mobile number " + phone + ". Nothing was changed.", true);
        if (/function|schema cache/i.test(r.error.message || "")) return flash("One step is pending: run update24.sql once in Supabase (SQL Editor), then try again.", true);
        return fail(r.error);
      }
      R.stuEdit = null;
      flash("Profile saved for " + name + "." + (r.data && r.data.phone_changed ? " The login mobile number is now " + phone + "." : ""));
      loadStudents();
    });
  }
  function createStudent() {
    var st = Q.stu, val = function (id) { return $(id).value.replace(/\s+/g, " ").trim(); }, btn = $("sn-save");
    var p = { name: val("sn-name"), email: val("sn-email").toLowerCase(), phone: st.cleanPhone($("sn-phone").value), father: val("sn-father"),
      category: $("sn-category").value, gender: $("sn-gender").value, state: $("sn-state").value, city: val("sn-city") };
    var pass = $("sn-pass").value, bad = st.checkProfile(p, pass);
    if (bad) { $("sn-" + bad[0]).focus(); return flash(bad[1], true); }
    // A throw-away client: the new login must not replace the admin's own login or a student login in this browser.
    var tmp = window.supabase.createClient(Q.url, Q.key, { auth: { persistSession: false, autoRefreshToken: false, storageKey: "qe-admin-new-student" } });
    var stop = function (err, text) { btn.disabled = false; flash(st.errText(err, text), true); };
    btn.disabled = true;
    tmp.auth.signUp({ email: st.email(p.phone), password: pass, options: { data: p } }).then(function (r) {
      if (r.error) return stop(r.error, /already registered|already exists/i.test(r.error.message || "") ? "This mobile number already has a profile. Use Set Password if the student forgot the password." : "The profile could not be created.");
      if (!r.data || !r.data.session) return stop({ message: "Email confirmation is turned on in Supabase" }, "The profile could not be created.");
      return st.saveProfile(p, tmp).then(function (r2) {
        tmp.auth.signOut({ scope: "local" }).catch(function () {});
        if (r2.error) return stop(r2.error, "The login was created, but the profile details could not be saved.");
        R.stuNew = false; R.stuPage = 0; R.stuQ = "";
        flash("Profile created for " + p.name + " (" + p.phone + "). The student can now login on the website with this mobile number and password.");
        loadStudents();
      });
    }).catch(function (err) { stop(err, "The profile could not be created."); });
  }
  function studentsCsv(btn) {
    btn.disabled = true;
    var all = [], step = 1000;
    (function more(from) {
      stuQuery("*").range(from, from + step - 1).then(function (r) {
        if (r.error) { btn.disabled = false; return fail(r.error); }
        all = all.concat(r.data || []);
        if ((r.data || []).length === step) return more(from + step);
        btn.disabled = false;
        // With a package filter the file has that package and the day each student got it.
        var pk = R.stuPack ? packTitle(Number(R.stuPack)) : "";
        csvFile(R.stuFree ? "free-content-students" : pk ? "students-enrolled" : "students", [["Joined", "Name", "Father's Name", "Mobile", "Mail ID", "Category", "Gender", "State", "District"].concat(pk ? ["Package", "Enrolled on"] : [])].concat(all.map(function (x) {
          var sp = (x.student_packages || [])[0] || {};
          return [fmtDate(x.created_at), x.name, x.father, x.phone, x.email, x.category, x.gender, x.state, x.city].concat(pk ? [pk, sp.created_at ? fmtDate(sp.created_at) : ""] : []);
        })));
      });
    })(0);
  }

  /* ---------- CET normalization survey (normalization.html): chalu / band, link, entries ki list ---------- */
  var N = { on: false, min: 100, rows: [], found: 0, counts: [0, 0, 0, 0, 0, 0], sub: "list", page: 0, size: 100, q: "", shift: "" }, normTimer = null, normSeq = 0;
  var NORM_SHIFTS = ["1 Dec Morning", "1 Dec Evening", "2 Dec Morning", "2 Dec Evening", "3 Dec Morning", "3 Dec Evening"];
  function normLink() { return siteBase() + "normalization"; }
  function normQuery(all) {
    var qy = sb.from("cet_norm_entries").select("*", all ? undefined : { count: "exact" }).order("id", { ascending: false });
    if (N.shift) qy = qy.eq("shift_code", Number(N.shift));
    var q = N.q.replace(/[,()%*\\"]/g, " ").replace(/\s+/g, " ").trim();
    if (q) qy = qy.or(["name", "mobile", "roll", "district", "paper", "category"].map(function (c) { return c + ".ilike.%" + q + "%"; }).join(","));
    return qy;
  }
  function loadNormMeta() {
    return Promise.all([sb.from("settings").select("*"), sb.rpc("cet_norm_distribution"), sb.from("cet_norm_secret").select("*").eq("k", "test_key")]).then(function (r) {
      N.keyReady = !r[2].error; // update13.sql chala hai ya nahi
      N.key = (r[2].data && r[2].data[0] && r[2].data[0].v) || "";
      var set = {};
      (r[0].data || []).forEach(function (row) { set[row.k] = row.v; });
      N.on = set.cet_norm_open === "1";
      N.min = parseInt(set.cet_norm_min, 10) || 100;
      N.date = /^\d{4}-\d{2}-\d{2}$/.test(set.cet_norm_result_date || "") ? set.cet_norm_result_date : "";
      N.show = set.cet_norm_show !== "0";
      N.telegram = set.telegram || "";
      N.tgOwn = set.cet_norm_telegram || "";
      N.back = set.cet_norm_back === "1";
      N.other = set.cet_norm_other === "1";
      N.video = set.cet_norm_video || "";
      N.counts = [0, 0, 0, 0, 0, 0];
      N.missing = !!r[1].error; // update11.sql abhi nahi chala
      (r[1].data || []).forEach(function (d) { if (d.shift_code >= 1 && d.shift_code <= 6) N.counts[d.shift_code - 1] += d.n; });
      // Har entry ke normalized ank ke liye wahi hisaab jo student ke page par chalta hai (saari entries, ausat wala tareeka)
      N.model = typeof CETNorm !== "undefined" && r[1].data && r[1].data.length ? CETNorm.buildModel(r[1].data.map(function (d) { return { shift_code: d.shift_code, raw_score: d.raw_score, n: d.n }; })) : null;
    });
  }
  function loadNorm(keepShell) {
    if (N.sub === "analysis") return loadAnalysis();
    if (N.sub === "texts") return loadNormTexts();
    var seq = ++normSeq;
    Promise.all([normQuery().range(N.page * N.size, N.page * N.size + N.size - 1), keepShell ? null : loadNormMeta()]).then(function (r) {
      if (seq !== normSeq) return;
      if (r[0].error && !N.missing) return fail(r[0].error);
      N.rows = r[0].data || []; N.found = r[0].count || 0;
      if (!N.rows.length && N.page > 0) { N.page = 0; return loadNorm(keepShell); }
      if (keepShell && $("norm-area")) $("norm-area").innerHTML = normArea(); else drawNorm();
    });
  }
  // Aaj ki tareekh bharat ke samay mein (YYYY-MM-DD), result date se milane ke liye
  function todayIST() { return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10); }
  function normStatus() {
    var nice = N.date ? new Date(N.date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "";
    if (!N.date) return "<b>Right now:</b> no result date is set. Students see the message without a date, and estimates stay hidden.";
    if (!N.show) return "<b>Right now:</b> students are told the result comes on Telegram on " + nice + ". Estimates are never shown on the page.";
    return todayIST() >= N.date
      ? "<b>Right now:</b> the result date (" + nice + ") has arrived, so students who open the page see their own estimate."
      : "<b>Right now:</b> estimates are hidden. Students are told the result comes on Telegram on " + nice + "; from that day the page also shows each student their own estimate.";
  }
  function normPager() {
    var pages = Math.max(1, Math.ceil(N.found / N.size)), from = N.found ? N.page * N.size + 1 : 0, to = Math.min(N.found, (N.page + 1) * N.size);
    return '<div class="pager"><span>Showing <b>' + from + "–" + to + "</b> of <b>" + N.found + "</b> entries</span>"
      + '<span class="pgbtns"><button class="btn sm line" type="button" data-npage="0"' + (N.page === 0 ? " disabled" : "") + ">« First</button>"
      + '<button class="btn sm line" type="button" data-npage="' + (N.page - 1) + '"' + (N.page === 0 ? " disabled" : "") + ">‹ Previous</button>"
      + "<b>Page " + (N.page + 1) + " of " + pages + "</b>"
      + '<button class="btn sm line" type="button" data-npage="' + (N.page + 1) + '"' + (N.page >= pages - 1 ? " disabled" : "") + ">Next ›</button>"
      + '<button class="btn sm line" type="button" data-npage="' + (pages - 1) + '"' + (N.page >= pages - 1 ? " disabled" : "") + ">Last »</button></span></div>";
  }
  // Ek entry ka percentile, normalized ank aur badlaav (hisaab na ho sake to null)
  function normOf(x) {
    if (!N.model || !N.model.tables[x.shift_code]) return null;
    return CETNorm.normalize(N.model, x.shift_code, Number(x.raw_score), "avg");
  }
  // Chhahon shift ka ausat: raw ank, normalized ank aur ausat badlaav (saari entries, wahi formula jo student ke page par)
  var NORM_LEVELS = { 1: "बहुत आसान", 2: "आसान", 3: "मध्यम", 4: "कठिन", 5: "बहुत कठिन" }; // survey page ke "paper ka star" wale paanch vikalp
  function shiftAvgHtml() {
    if (!N.model || !N.model.present.length) return '<p class="an-note" style="margin:6px 0 12px">Average marks of each shift appear here once entries start coming in.</p>';
    var all = { n: 0, raw: 0, norm: 0 };
    var rows = CETNorm.SHIFTS.map(function (sh, i) {
      var t = N.model.tables[sh.code];
      if (!t) return "<tr><td><b>Shift " + sh.code + "</b> <small>" + NORM_SHIFTS[i] + '</small></td><td class="num">0</td><td class="none" colspan="5">No entries yet</td></tr>';
      var sum = 0; t.pts.forEach(function (p) { sum += p.n * CETNorm.normalize(N.model, sh.code, p.s, "avg").normalized; });
      var nm = sum / t.N, d = nm - t.mean;
      all.n += t.N; all.raw += t.mean * t.N; all.norm += sum;
      return "<tr" + (t.N < N.min ? ' class="weak"' : "") + "><td><b>Shift " + sh.code + "</b> <small>" + NORM_SHIFTS[i] + '</small></td><td class="num">' + t.N + '</td><td class="num"><b>' + t.mean.toFixed(2)
        + '</b></td><td class="num nrm"><b>' + nm.toFixed(2) + '</b></td><td class="num ' + (Math.abs(d) < 0.5 ? "" : d > 0 ? "nup" : "ndown") + '"><b>' + (d > 0 ? "+" : d < 0 ? "−" : "") + Math.abs(d).toFixed(2)
        + '</b></td><td class="num">' + t.min.toFixed(2) + '</td><td class="num">' + t.max.toFixed(2) + "</td></tr>";
    }).join("");
    return '<h2 class="subh" style="margin-top:6px">Average marks of each shift</h2><div class="scroll"><table class="an-table avgt"><thead><tr><th>Shift</th><th>Entries</th><th>Average raw marks</th><th>Average normalized marks</th><th>Average change</th><th>Lowest raw</th><th>Highest raw</th></tr></thead><tbody>'
      + rows + '<tr class="totrow"><td><b>All shifts</b></td><td class="num"><b>' + all.n + '</b></td><td class="num"><b>' + (all.raw / all.n).toFixed(2) + '</b></td><td class="num"><b>' + (all.norm / all.n).toFixed(2) + '</b></td><td></td><td></td><td></td></tr>'
      + '</tbody></table></div><p class="an-note" style="margin-bottom:12px">Average of the students who filled in the form. A shift with a lower average raw mark had the tougher paper, so its marks go up after normalization. Shifts on a yellow line have fewer than ' + N.min + " entries.</p>";
  }
  function normArea() {
    var weak = N.counts.some(function (n) { return n < N.min; });
    var rows = N.rows.length ? N.rows.map(function (x) {
      var nr = normOf(x);
      return '<tr><td class="num">' + fmtDate(x.updated_at) + "</td><td><b>" + esc(x.name) + '</b></td><td class="num"><a href="tel:+91' + esc(x.mobile) + '">' + esc(x.mobile) + "</a></td><td>"
        + esc(x.district) + "</td><td>" + esc(x.category) + '</td><td class="num">S' + x.shift_code + "</td><td>" + esc(x.paper) + '</td><td class="num">' + x.correct + " / " + x.wrong + " / " + x.e_marked + " / " + x.blank
        + '</td><td class="num"><b>' + Number(x.raw_score).toFixed(2) + "</b></td>"
        + (nr ? '<td class="num">' + nr.percentile.toFixed(1) + '</td><td class="num nrm"><b>' + nr.normalized.toFixed(2) + '</b></td><td class="num ' + (Math.abs(nr.delta) < 0.5 ? "" : nr.delta > 0 ? "nup" : "ndown") + '"><b>' + (nr.delta > 0 ? "+" : nr.delta < 0 ? "−" : "") + Math.abs(nr.delta).toFixed(2) + "</b></td>" : '<td class="num">—</td><td class="num">—</td><td class="num">—</td>')
        + "<td>" + (NORM_LEVELS[x.difficulty] || '<span class="none">not answered</span>') + "</td><td>" + (x.source === "exact" ? "Answer key" : "Estimate") + '</td><td class="acts"><button class="link danger" type="button" data-ndel="' + x.id + '">Delete</button></td></tr>';
    }).join("") : '<tr><td colspan="15" class="none">' + (N.q || N.shift ? "No entries match this search." : "No entries yet. Every student who submits the form will appear here.") + "</td></tr>";
    return normPager() + '<div class="scroll"><table><thead><tr><th>Date</th><th>Name</th><th>Mobile</th><th>District</th><th>Category</th><th>Shift</th><th>Paper</th><th>Right / Wrong / E / Blank</th><th>Raw score</th><th>Percentile in shift</th><th>Normalized marks</th><th>Change</th><th>Paper level</th><th>Source</th><th></th></tr></thead><tbody>'
      + rows + "</tbody></table></div>" + (N.rows.length > 15 ? normPager() : "")
      + '<p class="an-note">Normalized marks are worked out from all entries of all six shifts, with the same formula the student page uses. They change as new entries arrive.'
      + (weak ? " <b>Some shifts have fewer than " + N.min + " entries, so these numbers are not reliable yet.</b>" : "") + ' The shift-by-shift table is under "Analysis".</p>';
  }
  function drawNorm() {
    var total = N.counts.reduce(function (a, b) { return a + b; }, 0);
    view.innerHTML = '<div class="head"><h1>CET Normalization Survey</h1></div>'
      + (N.missing ? '<div class="hint bad"><b>Database is not set up yet.</b> Run update11.sql once in Supabase (SQL Editor), then refresh this page.</div>' : "")
      + '<div class="panel ppanel"><div class="pstat ' + (N.on ? "on" : "off") + '"><div><b>The survey form is ' + (N.on ? "ENABLED" : "DISABLED") + "</b><span>"
      + (N.on ? "Everyone can open and fill in the form, and its bar is showing at the top of the website."
        : "The form is closed for visitors and its bar is hidden. You can still test it: stay logged in here and open the link below in this same browser.") + "</span></div>"
      + '<button class="btn sm' + (N.on ? " line" : "") + '" type="button" id="n-toggle">' + (N.on ? "Disable" : "Enable") + "</button></div>"
      + '<div class="plink"><label>Direct link (share this on your channels after you enable it)<input readonly value="' + esc(normLink()) + '"></label>'
      + '<button class="btn sm line" type="button" data-copy="' + esc(normLink()) + '">Copy Link</button>'
      + '<a class="btn sm line" href="' + esc(normLink()) + '" target="_blank" rel="noopener">' + (N.on ? "Open page ↗" : "Open test page ↗") + "</a></div>"
      + (N.keyReady
        ? (N.key
          ? '<div class="plink"><label>Test link for other people (works even while the form is disabled; anyone who has this link can fill in the form)<input readonly value="' + esc(normLink() + "?test=" + N.key) + '"></label>'
            + '<button class="btn sm line" type="button" data-copy="' + esc(normLink() + "?test=" + N.key) + '">Copy Test Link</button>'
            + '<button class="btn sm line" type="button" id="n-key-new">New Link</button><button class="btn sm line" type="button" id="n-key-off">Turn Off</button></div>'
          : '<div class="plink"><label>Test link for other people<input readonly value="No test link yet. Create one to let someone else test the form while it is disabled."></label>'
            + '<button class="btn sm line" type="button" id="n-key-new">Create Test Link</button></div>')
        : '<small class="help">To share a test link with other people while the form is disabled, run update13.sql in Supabase once.</small>')
      + '<form id="n-min-form" class="nset"><h2>Result on Telegram</h2>'
      + '<p class="an-note" style="margin:0 0 12px">After submitting, a student sees only the raw marks and a message to join your Telegram channel. The normalized marks are not shown until the result date. One mobile number can submit the form only once.</p>'
      + '<div class="fields"><label>Result date (shown to students in the Telegram message)<input id="n-date" type="date" value="' + esc(N.date) + '"></label>'
      + '<label>Entries needed in every shift before an estimate is shown<input id="n-min" type="number" min="1" max="100000" value="' + N.min + '"></label>'
      + '<label class="full">Telegram channel link for this survey (the Join button opens it). Leave empty to use the website link from Settings<input id="n-tg" type="url" maxlength="200" placeholder="https://t.me/your_channel" value="' + esc(N.tgOwn) + '"></label>'
      + '<label class="full">Video link under the result (YouTube video link). The video link appears on the page only when a link is added here; leave empty to hide it<input id="n-video" type="url" maxlength="300" placeholder="https://www.youtube.com/watch?v=..." value="' + esc(N.video) + '"></label>'
      + '<label class="check full"><input type="checkbox" id="n-other"' + (N.other ? " checked" : "") + '> Show the "Fill a new form" button under the result (lets the same phone open the form again)</label>'
      + '<label class="check full"><input type="checkbox" id="n-back"' + (N.back ? " checked" : "") + '> Show the "Already filled in the form?" box at the top of the page (a student enters a mobile number to see that entry again)</label>'
      + '<label class="check full"><input type="checkbox" id="n-show"' + (N.show ? " checked" : "") + "> From the result date, also show each student's own estimate on the survey page (untick to share results only on Telegram)</label></div>"
      + '<p class="an-note">' + normStatus() + "<br>Join button opens: " + (function () {
        var u = /^https:\/\//.test(N.tgOwn) ? N.tgOwn : /^https:\/\//.test(N.telegram) ? N.telegram : "";
        return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u) + "</a>" + (u === N.tgOwn ? "" : " (website link from Settings)") : "<b>no link yet</b>, so the Join button stays hidden. Add a link above.";
      })() + "</p>"
      + '<p style="margin:12px 0 0"><button class="btn sm" type="submit">Save</button></p></form>'
      + '<div class="nshifts">' + N.counts.map(function (n, i) { return '<span class="' + (n >= N.min ? "ok" : "") + '"><b>' + n + "</b>Shift " + (i + 1) + "<small>" + NORM_SHIFTS[i] + "</small></span>"; }).join("")
      + '<span class="tot"><b>' + total + "</b>Total<small>entries</small></span></div>"
      + shiftAvgHtml()
      + '<small class="help">The text of the bar on the home page can be changed under Website Text &gt; Normalization Survey.</small></div>'
      + '<div class="subnav"><button type="button" data-nsub="list" class="' + (N.sub === "list" ? "on" : "") + '">Entries</button>'
      + '<button type="button" data-nsub="analysis" class="' + (N.sub === "analysis" ? "on" : "") + '">Analysis</button>'
      + '<button type="button" data-nsub="texts" class="' + (N.sub === "texts" ? "on" : "") + '">Page Text</button></div>'
      + (N.sub === "analysis" ? '<div id="an-area">' + analysisHtml() + "</div>" : N.sub === "texts" ? normTextHtml() : normListHtml(total));
  }
  // Survey page ke saare shabd (form bharne se pehle aur baad ke). Asli shabd normtext.js mein hain.
  function loadNormTexts() {
    Promise.all([sb.from("settings").select("*"), loadNormMeta()]).then(function (r) {
      if (r[0].error) return fail(r[0].error);
      N.set = {}; (r[0].data || []).forEach(function (row) { N.set[row.k] = row.v; });
      drawNorm();
    });
  }
  function normTextHtml() {
    var groups = window.NORM_TEXTS || [];
    if (!groups.length) return '<div class="hint bad">The file normtext.js is missing on the website. Upload it and refresh this page.</div>';
    return '<p class="hint">Change any words shown on the survey page, before and after a student submits the form. Leave a box empty and save to bring back its original text. In the result lines, keep {d} where the marks should appear and {n} where the number of entries should appear.</p>'
      + '<form id="nt-form">' + groups.map(function (g) {
        return '<div class="panel"><h2>' + esc(g[0]) + '</h2><div class="fields">' + g[1].map(function (f) { return textField(f, N.set || {}, "nt-"); }).join("") + "</div></div>";
      }).join("")
      + '<div class="savebar"><button class="btn" type="submit">Save Page Text</button> <a href="' + esc(normLink()) + '" target="_blank" rel="noopener" style="margin-left:14px;font-weight:700">View page ↗</a></div></form>';
  }
  function normListHtml(total) {
    return '<div class="tools"><input type="search" id="nq" value="' + esc(N.q) + '" placeholder="Search by name, mobile, roll number, district or paper code" aria-label="Search">'
      + '<select id="nshift" aria-label="Shift"><option value="">All shifts</option>' + NORM_SHIFTS.map(function (t, i) { return '<option value="' + (i + 1) + '"' + (String(i + 1) === N.shift ? " selected" : "") + ">Shift " + (i + 1) + " · " + t + "</option>"; }).join("") + "</select>"
      + '<label class="psize">Show <select id="nsize" aria-label="Entries per page">' + LEAD_SIZES.map(function (n) { return "<option" + (n === N.size ? " selected" : "") + ">" + n + "</option>"; }).join("") + "</select> per page</label>"
      + '<button class="btn sm line" type="button" id="n-csv">Download Excel (CSV) of all ' + total + "</button></div>"
      + '<div id="norm-area">' + normArea() + "</div>";
  }

  /* ----- Analysis: har shift ka normalization (wahi formula jo student ke page par chalta hai: cetnorm.js) ----- */
  var AN = { src: "all", method: "avg", step: 10, cs: "1", cx: "", dist: [], diff: [], split: true };
  var DIFF_WORDS = ["", "Very easy", "Easy", "Medium", "Hard", "Very hard"];
  function loadAnalysis() {
    Promise.all([loadNormMeta(), sb.rpc("cet_norm_analysis_data")]).then(function (r) {
      var d = r[1] && !r[1].error && r[1].data;
      if (d && d.dist) { AN.dist = d.dist; AN.diff = d.diff || []; AN.split = true; return drawNorm(); }
      // update12.sql abhi nahi chala: sab entries ek saath (answer key / andaaze ka fark nahi milta)
      return sb.rpc("cet_norm_distribution").then(function (r2) { AN.dist = (r2 && r2.data) || []; AN.diff = []; AN.split = false; AN.src = "all"; drawNorm(); });
    });
  }
  function anModel() {
    var rows = AN.dist.filter(function (d) { return AN.src === "all" || d.source === AN.src; }).map(function (d) { return { shift_code: d.shift_code, raw_score: d.raw_score, n: d.n }; });
    return CETNorm.buildModel(rows);
  }
  function sign(v, digits) { return (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(digits == null ? 1 : digits); }
  function deltaCls(v) { return Math.abs(v) < 0.5 ? "" : v > 0 ? "up" : "down"; }
  // Us shift ke saare students par normalization ka ausat asar (har student ka badlaav jod kar, ginti se bhaag)
  function avgEffect(model, t) {
    var sum = 0;
    t.pts.forEach(function (p) { sum += p.n * CETNorm.normalize(model, t.code, p.s, AN.method).delta; });
    return sum / t.N;
  }
  function anRange(model) {
    var lo = 240, hi = 0;
    model.present.forEach(function (t) { lo = Math.min(lo, t.min); hi = Math.max(hi, t.max); });
    lo = Math.max(0, Math.floor(lo / AN.step) * AN.step); hi = Math.min(240, Math.ceil(hi / AN.step) * AN.step);
    var out = []; for (var x = lo; x <= hi; x += AN.step) out.push(x);
    return out;
  }
  function calcHtml(model) {
    var x = parseFloat(AN.cx), t = model.tables[Number(AN.cs)];
    if (AN.cx === "" || isNaN(x)) return '<p class="an-note">Enter raw marks to see the estimate.</p>';
    if (x < -80 || x > 240) return '<p class="an-note">Raw marks must be between −80 and 240.</p>';
    if (!t) return '<p class="an-note">There are no entries for this shift yet.</p>';
    var a = CETNorm.normalize(model, t.code, x, "avg"), b = CETNorm.normalize(model, t.code, x, "base"), main = AN.method === "avg" ? a : b;
    return '<div class="an-calc-out"><span><small>Percentile in shift</small><b>' + main.percentile.toFixed(2) + "</b></span>"
      + '<span><small>Normalized marks</small><b>' + main.normalized.toFixed(2) + "</b></span>"
      + '<span class="' + deltaCls(main.delta) + '"><small>Change</small><b>' + sign(main.delta, 2) + "</b></span></div>"
      + '<p class="an-note">Average-of-shifts method: ' + a.normalized.toFixed(2) + " (" + sign(a.delta, 2) + ") · Base-shift method: " + b.normalized.toFixed(2) + " (" + sign(b.delta, 2) + ")"
      + (x < t.min || x > t.max ? " · These marks are outside what students of this shift have reported (" + t.min + " to " + t.max + "), so the estimate is weak." : "") + "</p>";
  }
  function analysisHtml() {
    if (typeof CETNorm === "undefined") return '<div class="hint bad">The file cetnorm.js is missing on the website. Upload it and refresh this page.</div>';
    var model = anModel(), has = model.present.length;
    var ctl = '<div class="tools an-tools"><label class="psize">Entries used <select id="an-src"' + (AN.split ? "" : " disabled") + '><option value="all">All entries</option><option value="exact"' + (AN.src === "exact" ? " selected" : "") + '>Only "matched with answer key"</option><option value="approx"' + (AN.src === "approx" ? " selected" : "") + '>Only "estimate"</option></select></label>'
      + '<label class="psize">Method <select id="an-method"><option value="avg">Average of all shifts (same as the student page)</option><option value="base"' + (AN.method === "base" ? " selected" : "") + ">Base shift = highest average</option></select></label></div>"
      + (AN.split ? "" : '<p class="hint">Run update12.sql in Supabase to filter by "matched with answer key" and to see how students rated each paper.</p>');
    if (!has) return ctl + '<p class="hint">No entries yet for this selection. The analysis appears as soon as students start filling in the form.</p>';

    var order = model.present.slice().sort(function (a, b) { return a.mean - b.mean; }); // sabse kam ausat = sabse kathin
    var weak = CETNorm.SHIFTS.filter(function (sh) { var t = model.tables[sh.code]; return !t || t.N < N.min; }).map(function (sh) { return "Shift " + sh.code; });
    var eff = {}, maxAbs = 0.5;
    model.present.forEach(function (t) { eff[t.code] = avgEffect(model, t); maxAbs = Math.max(maxAbs, Math.abs(eff[t.code])); });
    var diffBy = {}; AN.diff.forEach(function (d) { diffBy[d.shift_code] = d; });

    var summary = '<h2 class="subh">1. Shift summary</h2><div class="scroll"><table class="an-table"><thead><tr><th>Shift</th><th>Entries</th><th>Average raw</th><th>Median</th><th>Top 10% average</th><th>Spread (SD)</th><th>Difficulty rank</th>'
      + (AN.split ? "<th>Students said</th>" : "") + "<th>Average effect of normalization</th></tr></thead><tbody>" + CETNorm.SHIFTS.map(function (sh) {
        var t = model.tables[sh.code];
        if (!t) return '<tr><td><b>Shift ' + sh.code + "</b><small>" + sh.date.replace(" 2026", "") + " " + sh.slot + '</small></td><td class="num">0</td><td colspan="' + (AN.split ? 7 : 6) + '" class="none">No entries yet</td></tr>';
        var rank = order.indexOf(t) + 1, e = eff[sh.code], d = diffBy[sh.code], w = Math.round(Math.abs(e) / maxAbs * 100);
        return "<tr" + (t.N < N.min ? ' class="weak"' : "") + "><td><b>Shift " + sh.code + (model.base === t ? ' <i class="tag">base</i>' : "") + "</b><small>" + sh.date.replace(" 2026", "") + " " + sh.slot + '</small></td><td class="num">' + t.N + (t.N < N.min ? " <small>(too few)</small>" : "")
          + '</td><td class="num"><b>' + t.mean.toFixed(2) + '</b></td><td class="num">' + CETNorm.marksAtPercentile(t, 50).toFixed(2) + '</td><td class="num">' + t.topAvg(0.1).toFixed(2) + '</td><td class="num">' + t.sd.toFixed(2)
          + "</td><td>" + rank + " of " + order.length + (rank === 1 ? " <small>(toughest)</small>" : rank === order.length ? " <small>(easiest)</small>" : "") + "</td>"
          + (AN.split ? "<td>" + (d ? DIFF_WORDS[Math.round(d.avg)] + " <small>(" + Number(d.avg).toFixed(2) + " of 5, " + d.n + " votes)</small>" : "—") + "</td>" : "")
          + '<td class="an-eff ' + deltaCls(e) + '"><b>' + sign(e, 2) + ' marks</b><span class="bar"><i style="width:' + w + '%"></i></span></td></tr>';
      }).join("") + "</tbody></table></div>"
      + '<p class="an-note">Difficulty rank is by average raw marks: the lowest average is treated as the toughest paper. "Average effect" is the average change for the students of that shift who filled in the form.</p>';

    var xs = anRange(model);
    var table = '<h2 class="subh">2. Raw marks → normalized marks, shift by shift</h2>'
      + '<div class="tools an-tools"><label class="psize">Step <select id="an-step">' + [5, 10, 20].map(function (n) { return "<option" + (n === AN.step ? " selected" : "") + ">" + n + "</option>"; }).join("") + ' marks</select></label>'
      + '<button class="btn sm line" type="button" id="an-csv">Download this table (CSV)</button></div>'
      + '<div class="scroll"><table class="an-table an-grid"><thead><tr><th>Raw marks</th>' + CETNorm.SHIFTS.map(function (sh) { return "<th>Shift " + sh.code + "<small>" + sh.date.replace(" 2026", "") + " " + sh.slot + "</small></th>"; }).join("") + "</tr></thead><tbody>"
      + xs.map(function (x) {
        return '<tr><td class="num"><b>' + x + "</b></td>" + CETNorm.SHIFTS.map(function (sh) {
          var t = model.tables[sh.code]; if (!t) return '<td class="none">—</td>';
          var r = CETNorm.normalize(model, sh.code, x, AN.method), out = x < t.min || x > t.max;
          return '<td class="num ' + (out ? "out" : deltaCls(r.delta)) + '"><b>' + r.normalized.toFixed(1) + "</b> <span>" + sign(r.delta) + "</span></td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>"
      + '<p class="an-note">Each cell shows the normalized marks and, beside it, the change. Green = marks go up, red = marks go down. Grey cells are outside the marks reported for that shift, so they are weak estimates.</p>';

    var calc = '<h2 class="subh">3. Calculator</h2><div class="panel an-calc"><div class="plink"><label>Shift<select id="an-cs">' + CETNorm.SHIFTS.map(function (sh) { return '<option value="' + sh.code + '"' + (String(sh.code) === AN.cs ? " selected" : "") + ">Shift " + sh.code + " · " + sh.date.replace(" 2026", "") + " " + sh.slot + "</option>"; }).join("") + "</select></label>"
      + '<label>Raw marks (out of 240)<input id="an-cx" type="number" step="0.01" min="-80" max="240" value="' + esc(AN.cx) + '" placeholder="e.g. 134.67"></label></div><div id="an-out">' + calcHtml(model) + "</div></div>";

    return ctl
      + (weak.length ? '<div class="hint bad"><b>Not reliable yet.</b> ' + weak.join(", ") + (weak.length === 1 ? " has" : " have") + " fewer than " + N.min + " entries. The numbers below will keep changing until every shift has enough entries.</div>" : "")
      + summary + table + calc
      + '<p class="an-note"><b>How it is calculated:</b> for a student\'s raw marks we find the percentile inside their own shift (share of students at or below those marks). '
      + (AN.method === "avg" ? "Then we find the marks at that same percentile in each shift and take their average. That average is the normalized marks." : "Then we take the marks at that same percentile in the base shift (the shift with the highest average). Those are the normalized marks.")
      + " This is an estimate from the students who filled in this form, not the board's official result.</p>";
  }
  function anCsv() {
    var model = anModel(); if (!model.present.length) return;
    var head = ["Raw marks"]; CETNorm.SHIFTS.forEach(function (sh) { head.push("Shift " + sh.code + " normalized", "Shift " + sh.code + " change"); });
    csvFile("cet-normalization-table", [head].concat(anRange(model).map(function (x) {
      var row = [x];
      CETNorm.SHIFTS.forEach(function (sh) { var r = model.tables[sh.code] ? CETNorm.normalize(model, sh.code, x, AN.method) : null; row.push(r ? r.normalized.toFixed(2) : "", r ? r.delta.toFixed(2) : ""); });
      return row;
    })));
  }
  function normCsv(btn) {
    var all = [], label = btn.textContent, keepQ = N.q, keepS = N.shift;
    btn.disabled = true; btn.textContent = "Preparing…";
    var end = function () { N.q = keepQ; N.shift = keepS; btn.disabled = false; btn.textContent = label; };
    N.q = ""; N.shift = ""; // Excel mein hamesha saari entries aati hain
    (function page(from) {
      normQuery(true).range(from, from + 999).then(function (r) {
        if (r.error) { end(); return fail(r.error); }
        all = all.concat(r.data || []);
        if ((r.data || []).length === 1000 && all.length < 500000) return page(from + 1000);
        csvFile("cet-normalization", [["Date", "Name", "Mobile", "Roll Number", "District", "Category", "Gender", "Shift", "Paper Code", "Right", "Wrong", "E Marked", "Blank", "Raw Score", "Percentile in Shift", "Normalized Marks", "Change", "Source", "Paper Level", "Paper Level (1 very easy - 5 very hard)"]].concat(all.map(function (x) {
          return [fmtDate(x.updated_at), x.name, x.mobile, x.roll, x.district, x.category, x.gender, x.shift_code, x.paper, x.correct, x.wrong, x.e_marked, x.blank, x.raw_score].concat((function (nr) { return nr ? [nr.percentile.toFixed(2), nr.normalized.toFixed(2), nr.delta.toFixed(2)] : ["", "", ""]; })(normOf(x)), [x.source === "exact" ? "Answer key" : "Estimate", NORM_LEVELS[x.difficulty] || "", x.difficulty || ""]);
        })));
        end();
      });
    })(0);
  }

  /* ---------- website text ---------- */
  function loadTexts() {
    sb.from("settings").select("*").then(function (r) {
      if (r.error) return fail(r.error);
      var s = {};
      (r.data || []).forEach(function (row) { s[row.k] = row.v; });
      view.innerHTML = '<div class="head"><h1>Website Text</h1></div>'
        + '<p class="hint">Edit any text shown on the website from here. Leave a box empty and save to restore its default text. Courses, books, results and contact details are managed from their own tabs.</p>'
        + '<form id="t-form">' + Q.TEXTS.map(function (g) {
          return '<div class="panel"><h2>' + esc(g[0]) + '</h2><div class="fields">' + g[1].map(function (f) {
            // f[3] as a number is the length limit of a long text (policies, help text).
    var val = (s["t_" + f[0]] || "").trim() || f[2], long = f[3] || f[2].length > 60, big = typeof f[3] === "number";
            return '<label class="' + (long ? "full" : "") + '">' + esc(f[1]) + (long
              ? '<textarea id="t-' + f[0] + '" rows="2" maxlength="400">' + esc(val) + "</textarea>"
              : '<input id="t-' + f[0] + '" maxlength="120" value="' + esc(val) + '">') + "</label>";
          }).join("") + "</div></div>";
        }).join("") + '<div class="savebar"><button class="btn" type="submit">Save All Text</button></div></form>';
    });
  }

  /* ---------- events inside the view ---------- */
  view.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target.id === "e-exam-name") { e.preventDefault(); addExam(); }
  });
  view.addEventListener("input", function (e) {
    if (e.target.id === "ad-camp") { AD.link.campaign = e.target.value; $("ad-link").value = adLink(); $("ad-copy").dataset.copy = adLink(); return; }
    if (/^po-(from|to|q|pack|amt|status)$/.test(e.target.id || "")) return poRedraw();
    if (e.target.id === "oc-q" || e.target.id === "oc-st") return ocRedraw();
    if (e.target.id === "fq") { S.fq = e.target.value.trim(); $("enq-body").innerHTML = enqRows(); }
    if (e.target.id === "pq") {
      S.pq = e.target.value; drawEntity();
      var box = $("pq"); if (box) { box.focus(); box.setSelectionRange(box.value.length, box.value.length); }
    }
    if (e.target.id === "sym-find") {
      var sq = e.target.value.trim().toLowerCase();
      view.querySelectorAll("#sym-grid label").forEach(function (l) { l.hidden = !!sq && l.dataset.name.indexOf(sq) < 0; });
    }
    if (e.target.id === "an-cx") { AN.cx = e.target.value; $("an-out").innerHTML = calcHtml(anModel()); }
    if (e.target.id === "nq") {
      N.q = e.target.value.trim(); N.page = 0;
      clearTimeout(normTimer); normTimer = setTimeout(function () { loadNorm(true); }, 350);
    }
    if (e.target.id === "lq") {
      // Likhna rukne ke thodi der baad khoj chalti hai, har akshar par nahi.
      S.lq = e.target.value.trim(); S.lpage = 0;
      clearTimeout(leadTimer); leadTimer = setTimeout(function () { loadLeads(true); }, 350);
    }
  });
  view.addEventListener("change", function (e) {
    if (e.target.id === "ad-days") { AD.days = Number(e.target.value); return loadAds(); }
    if (e.target.id === "adl-known") { AD.known = e.target.checked; return loadAds(); }
    if (e.target.id === "ad-page" || e.target.id === "ad-source") { AD.link[e.target.id === "ad-page" ? "page" : "source"] = e.target.value; $("ad-link").value = adLink(); $("ad-copy").dataset.copy = adLink(); return; }
    if (e.target.id === "stu-pack") { R.stuPack = e.target.value; R.stuQ = $("stu-q").value; R.stuPage = 0; return loadStudents(); }
    if (e.target.id === "mt-kind") return materialKindShow();
    if (e.target.id === "ts-pack") { TS.pack = Number(e.target.value); sessionStorage.setItem("qe_ras_tp", String(TS.pack)); TS.edit = null; TS.copiesOf = null; return loadRasTests(); }
    var t = e.target;
    if (t.id === "fs") { S.fs = t.value; $("enq-body").innerHTML = enqRows(); }
    if (t.dataset.symcheck !== undefined) return symCount();
    if (t.id === "an-src" || t.id === "an-method" || t.id === "an-step") {
      if (t.id === "an-src") AN.src = t.value; else if (t.id === "an-method") AN.method = t.value; else AN.step = Number(t.value) || 10;
      $("an-area").innerHTML = analysisHtml(); return;
    }
    if (t.id === "an-cs") { AN.cs = t.value; $("an-out").innerHTML = calcHtml(anModel()); return; }
    if (t.id === "nsize") { N.size = Number(t.value) || 100; N.page = 0; return loadNorm(true); }
    if (t.id === "nshift") { N.shift = t.value; N.page = 0; return loadNorm(true); }
    if (t.id === "lsize") { S.lsize = Number(t.value) || 100; S.lpage = 0; return loadLeads(true); }
    if (t.id === "bulk-file") { if (t.files.length) bulkUpload(t.files); return; }
    if (t.id === "e-exam") {
      if (t.value === "__new__") { $("e-exam-new").hidden = false; $("e-exam-name").value = ""; $("e-exam-name").focus(); }
      else { t.dataset.prev = t.value; $("e-exam-new").hidden = true; }
    }
    if (t.type === "file" && t.files[0] && /^image\//.test(t.files[0].type)) {
      var key = t.id.replace(/^e-|-file$/g, ""), box = $("e-" + key + "-box"), pic = document.createElement("img");
      pic.alt = ""; pic.src = URL.createObjectURL(t.files[0]);
      box.innerHTML = ""; box.appendChild(pic);
      view.querySelector('[data-clear-img="' + key + '"]').hidden = false;
    }
    if (t.dataset.status) {
      sb.from("enquiries").update({ status: t.value }).eq("id", Number(t.dataset.status)).then(function (r) {
        if (r.error) return fail(r.error);
        loadEnquiries();
      });
    }
  });
  view.addEventListener("click", function (e) {
    var t = e.target.closest("button"); if (!t) return;
    if (t.id === "csv") return downloadCsv();
    if (t.id === "po-csv") return poCsv();
    if (t.id === "oc-csv") return ocCsv();
    if (t.id === "po-clear") { ["from", "to", "q", "pack", "amt", "status"].forEach(function (k) { $("po-" + k).value = ""; }); return poRedraw(); }
    if (t.id === "lead-csv") return leadsCsv(t);
    if (t.id === "n-csv") return normCsv(t);
    if (t.id === "n-key-new" || t.id === "n-key-off") {
      if (N.key && !window.confirm(t.id === "n-key-off" ? "Turn off the test link? People who have it will no longer be able to open the form while it is disabled." : "Create a new test link? The old test link will stop working.")) return;
      var nk = "";
      if (t.id === "n-key-new") { var by = new Uint8Array(12); window.crypto.getRandomValues(by); nk = Array.prototype.map.call(by, function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
      t.disabled = true;
      return sb.from("cet_norm_secret").upsert([{ k: "test_key", v: nk }]).then(function (r) {
        if (r.error) { t.disabled = false; return fail(r.error); }
        N.key = nk; flash(nk ? "Test link ready. Copy it and send it to the people who should test the form." : "Test link turned off."); drawNorm();
      });
    }
    if (t.id === "an-csv") return anCsv();
    if (t.dataset.nsub) { N.sub = t.dataset.nsub; saveView(); view.innerHTML = '<p class="loading">Loading…</p>'; return loadNorm(); }
    if (t.id === "n-toggle") {
      var nowOn = !N.on; t.disabled = true;
      return sb.from("settings").upsert([{ k: "cet_norm_open", v: nowOn ? "1" : "0" }]).then(function (r) {
        if (r.error) { t.disabled = false; return fail(r.error); }
        N.on = nowOn;
        flash(nowOn ? "Survey enabled. Everyone can fill in the form now, and its bar is showing at the top of the website." : "Survey disabled. The form is closed for visitors and its bar has been removed.");
        drawNorm();
      });
    }
    if (t.dataset.npage !== undefined) { N.page = Math.max(0, Number(t.dataset.npage) || 0); loadNorm(true); var nt = $("nq"); if (nt && nt.scrollIntoView) nt.scrollIntoView({ block: "start" }); return; }
    if (t.dataset.ndel) {
      if (!window.confirm("Delete this entry? This cannot be undone.")) return;
      return sb.from("cet_norm_entries").delete().eq("id", Number(t.dataset.ndel)).then(function (r) {
        if (r.error) return fail(r.error);
        flash("Entry deleted."); loadNorm();
      });
    }
    if (t.dataset.lpage !== undefined) {
      S.lpage = Math.max(0, Number(t.dataset.lpage) || 0);
      loadLeads(true);
      var top = $("lq"); if (top && top.scrollIntoView) top.scrollIntoView({ block: "start" });
      return;
    }
    if (t.id === "sym-all" || t.id === "sym-none") {
      // "Select all" sirf wahi symbol tick karta hai jo search ke baad dikh rahe hain.
      view.querySelectorAll("#sym-grid label").forEach(function (l) { if (!l.hidden) l.querySelector("input").checked = t.id === "sym-all"; });
      return symCount();
    }
    if (t.id === "p-toggle") return togglePapers(t);
    if (t.id === "r-toggle") {
      var rnow = !R.on; t.disabled = true;
      return sb.from("settings").upsert([{ k: "ras_on", v: rnow ? "1" : "0" }]).then(function (r) {
        if (r.error) { t.disabled = false; return fail(r.error); }
        R.on = rnow; publishPaperCache();
        flash(rnow ? "RAS Mains Test Series enabled. The page is open and the section is showing on the home page." : "RAS Mains Test Series disabled. The page is closed and the section is removed from the home page.");
        redrawRas();
      });
    }
    if (t.id === "r-key-new" || t.id === "r-key-off") {
      if (R.key && !window.confirm(t.id === "r-key-off" ? "Turn off the test link? People who have it will no longer be able to see the page while it is disabled." : "Create a new test link? The old test link will stop working.")) return;
      var rk = "";
      if (t.id === "r-key-new") { var rb = new Uint8Array(12); window.crypto.getRandomValues(rb); rk = Array.prototype.map.call(rb, function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
      t.disabled = true;
      return sb.from("cet_norm_secret").upsert([{ k: "ras_key", v: rk }]).then(function (r) {
        if (r.error) { t.disabled = false; return fail(r.error); }
        R.key = rk; flash(rk ? "Test link ready. Copy it and send it to the people who should see the page." : "Test link turned off."); redrawRas();
      });
    }
    if (t.dataset.rsub) { S.rsub = t.dataset.rsub; S.edit = null; TS.edit = null; TS.copiesOf = null; MT.edit = null; return render(); }
    if (t.dataset.fsub) { S.fsub = t.dataset.fsub; try { sessionStorage.setItem("qe_ras_fsub", S.fsub); } catch (err) {} S.edit = null; TS.edit = null; TS.copiesOf = null; MT.edit = null; return render(); }
    if (t.dataset.adl !== undefined) { AD.camp = [t.dataset.adl, t.dataset.adlCamp || ""]; return loadAds(); }
    if (t.id === "adl-all") { AD.camp = null; return loadAds(); }
    if (t.id === "adl-csv") return adListCsv();
    if (t.id === "mt-new" || t.id === "mt-cancel") { MT.edit = t.id === "mt-new" ? "new" : null; drawMaterials(); if (MT.edit) $("mt-title").focus(); return; }
    if (t.dataset.mtEdit) { MT.edit = Number(t.dataset.mtEdit); drawMaterials(); return $("mt-title").focus(); }
    if (t.dataset.mtDel) return delMaterial(Number(t.dataset.mtDel));
    if (t.id === "ts-new" || t.id === "ts-cancel") { TS.edit = t.id === "ts-new" ? "new" : null; drawRasTests(); if (TS.edit) $("ts-title").focus(); return; }
    if (t.dataset.tedit) { TS.edit = Number(t.dataset.tedit); drawRasTests(); $("ts-form").scrollIntoView({ block: "start" }); return; }
    if (t.dataset.tfile) return openRasFile(t.dataset.tfile);
    if (t.dataset.tcopies) { TS.copiesOf = Number(t.dataset.tcopies); TS.edit = null; return loadRasCopies(); }
    if (t.id === "c-back") { TS.copiesOf = null; return loadRasTests(); }
    if (t.dataset.csave) return saveCopy(t);
    if (t.dataset.cedit) return openCopyEdit(Number(t.dataset.cedit));
    if (t.dataset.cdel) {
      var dc = TS.copies.filter(function (c) { return c.id === Number(t.dataset.cdel); })[0], dn = dc ? ((TS.stu[dc.student_id] || {}).name || "this student") : "";
      if (!dc || !window.confirm("Remove the copy of " + dn + "? The marks and checked copy of this student for this test are also removed, and the student can upload a new copy while the upload is open.")) return;
      return sb.from("ras_copies").delete().eq("id", dc.id).then(function (r) { if (r.error) return fail(r.error); flash("Copy of " + dn + " removed. The student can upload again while the upload is open."); loadRasTests(); });
    }
    if (t.dataset.tflip) {
      var ft = tsTest(Number(t.dataset.id)), fk = t.dataset.tflip, fv = {};
      if (!ft) return;
      fv[fk] = !ft[fk]; t.disabled = true;
      return sb.from("ras_tests").update(fv).eq("id", ft.id).then(function (r) {
        if (r.error) { t.disabled = false; return fail(r.error); }
        flash(fk === "upload_on" ? (fv[fk] ? "Paper upload opened for " + ft.title + ". The Answer Key is hidden again." : "Paper upload closed for " + ft.title + ". Students now see the Answer Key.")
          : (fv[fk] ? "Result is now shown for " + ft.title + "." : "Result hidden for " + ft.title + "."));
        loadRasTests();
      });
    }
    if (t.dataset.tdel) {
      var dt = tsTest(Number(t.dataset.tdel));
      if (!dt || !window.confirm("Delete the test \"" + dt.title + "\"? The answer copies and marks of this test will also be deleted. This cannot be undone.")) return;
      return sb.from("ras_tests").delete().eq("id", dt.id).then(function (r) { if (r.error) return fail(r.error); flash("Test deleted."); loadRasTests(); });
    }
    if (t.id === "c-csv") {
      var ct = tsTest(TS.copiesOf);
      return csvFile("copies-" + (ct ? ct.title : "test"), [["Name", "Mobile", "Uploaded", "Marks", "Remark", "Checked copy"]].concat(TS.copies.map(function (x) {
        var st = TS.stu[x.student_id] || {};
        return [st.name || "", st.phone || "", fmtDate(x.uploaded_at), x.marks === null || x.marks === undefined ? "" : x.marks, x.remark || "", x.checked_path ? "uploaded" : ""];
      })));
    }
    if (t.dataset.stuPage) { R.stuPage = Math.max(0, Number(t.dataset.stuPage)); return loadStudents(); }
    if (t.id === "stu-clear") { R.stuQ = ""; R.stuPack = ""; R.stuPage = 0; return loadStudents(); }
    if (t.dataset.enrGo) {
      // The enrolled count of a free package opens the students list of RAS Mains Free Content.
      R.stuPack = t.dataset.enrGo; R.stuQ = ""; R.stuPage = 0; S.edit = null;
      if (S.rsub === "free") { S.fsub = "students"; try { sessionStorage.setItem("qe_ras_fsub", "students"); } catch (err) {} R.stuFree = true; } else S.rsub = "students";
      return render();
    }
    if (t.dataset.enr) { R.stuPack = String(R.stuPack) === t.dataset.enr ? "" : t.dataset.enr; R.stuPage = 0; return loadStudents(); }
    if (t.dataset.assign || t.id === "assign-cancel") {
      R.assign = t.dataset.assign || null; R.stuNew = false; R.stuEdit = null; drawStudents();
      if (R.assign && $("assign-form")) $("assign-form").scrollIntoView({ block: "center" });
      return;
    }
    if (t.dataset.ownDel) {
      if (!window.confirm("Remove " + t.dataset.ownPack + " from " + t.dataset.ownName + "? The student will no longer have this package.")) return;
      return sb.from("student_packages").delete().eq("id", Number(t.dataset.ownDel)).then(function (r) {
        if (r.error) return fail(r.error);
        flash(t.dataset.ownPack + " removed from " + t.dataset.ownName + "."); loadStudents();
      });
    }
    if (t.id === "stu-new" || t.id === "stu-new-cancel") { R.stuNew = t.id === "stu-new"; R.assign = null; R.stuEdit = null; drawStudents(); if (R.stuNew) $("sn-name").focus(); return; }
    if (t.dataset.stuEdit || t.id === "stu-edit-cancel") {
      R.stuEdit = t.dataset.stuEdit || null; R.stuNew = false; R.assign = null; drawStudents();
      if (R.stuEdit && $("stu-edit-form")) { $("stu-edit-form").scrollIntoView({ block: "start" }); $("se-name").focus(); }
      return;
    }
    if (t.id === "stu-csv") return studentsCsv(t);
    if (t.dataset.stuPass) {
      var np = window.prompt("New password for " + t.dataset.stuName + " (" + t.dataset.stuPass + ").\nAt least 6 characters. Tell the student this password after saving.", "");
      if (np === null) return;
      if (np.length < 6 || np.length > 72) return flash("The password must have 6 to 72 characters. Nothing was changed.", true);
      return sb.rpc("admin_set_student_password", { p_phone: t.dataset.stuPass, p_password: np }).then(function (r) {
        if (r.error) return fail(r.error);
        flash(r.data ? "New password saved for " + t.dataset.stuName + ". The student can now login with it." : "No login was found for this mobile number. Nothing was changed.", !r.data);
      });
    }
    if (t.id === "p-cache") { t.disabled = true; return publishPaperCache(true).then(function () { if (S.tab === "papers" && S.psub !== "texts" && S.psub !== "leads") drawEntity(); else t.disabled = false; }); }
    if (t.id === "bulk-btn") return $("bulk-file").click();
    if (t.dataset.psub) { S.psub = t.dataset.psub; S.edit = null; return render(); }
    if (t.dataset.copy) {
      var link = t.dataset.copy, copied = function () { flash("Link copied: " + link); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(copied, function () { window.prompt("Copy this link:", link); });
      else window.prompt("Copy this link:", link);
      return;
    }
    if (t.id === "e-exam-cancel") { $("e-exam").value = $("e-exam").dataset.prev; $("e-exam-new").hidden = true; return; }
    if (t.id === "e-exam-add") return addExam();
    if (t.dataset.clearImg) {
      var ck = t.dataset.clearImg;
      $("e-" + ck).value = ""; $("e-" + ck + "-file").value = ""; t.hidden = true;
      $("e-" + ck + "-box").innerHTML = "<span>No image</span>";
      return;
    }
    if (t.id === "e-new") { S.edit = "new"; return drawEntity(); }
    if (t.id === "e-cancel") { S.edit = null; return drawEntity(); }
    if (t.dataset.pub) {
      var pid = Number(t.dataset.pub), prow = S.rows.filter(function (x) { return x.id === pid; })[0];
      if (!prow) return;
      var now = !prow.is_active, PE = EN();
      t.disabled = true;
      sb.from(PE.table).update({ is_active: now }).eq("id", pid).then(function (r) {
        if (r.error) { t.disabled = false; return fail(r.error); }
        flash(now ? PE.one + " published. It is now visible on the website." : PE.one + " unpublished. It is no longer visible on the website."
          + (!now && PE.table === "ras_packages" ? " Students who already have it still see it in My Packages." : ""));
        loadEntity();
      });
      return;
    }
    if (t.dataset.edit) { S.edit = Number(t.dataset.edit); drawEntity(); return window.scrollTo(0, 0); }
    if (t.dataset.del && window.confirm("Delete this item?")) {
      var E = EN();
      sb.from(E.table).delete().eq("id", Number(t.dataset.del)).then(function (r) {
        if (r.error && r.error.code === "23503") return flash("This symbol is used by one or more papers. Delete those papers or change their symbol first.", true);
        if (r.error) return fail(r.error);
        flash(E.one + " deleted.");
        (S.tab === "papers" ? publishPaperCache() : Promise.resolve()).then(loadEntity);
      });
    }
    if (t.dataset.delEnq && window.confirm("Delete this enquiry?")) {
      sb.from("enquiries").delete().eq("id", Number(t.dataset.delEnq)).then(function (r) {
        if (r.error) return fail(r.error);
        flash("Enquiry deleted."); loadEnquiries();
      });
    }
  });
  view.addEventListener("submit", function (e) {
    e.preventDefault();
    if (e.target.id === "e-form") return saveEntity();
    if (e.target.id === "n-min-form") {
      var nmin = Math.min(100000, Math.max(1, parseInt($("n-min").value, 10) || 100)), ndate = $("n-date").value, nshow = $("n-show").checked, nback = $("n-back").checked, ntg = $("n-tg").value.trim(), nother = $("n-other").checked, nvideo = $("n-video").value.trim();
      if (ndate && !/^\d{4}-\d{2}-\d{2}$/.test(ndate)) return flash("Please choose a valid result date.", true);
      if (ntg && !/^https:\/\/\S+$/.test(ntg)) { $("n-tg").focus(); return flash("The Telegram link must start with https:// (for example https://t.me/your_channel).", true); }
      if (nvideo && !/^https:\/\/\S+$/.test(nvideo)) { $("n-video").focus(); return flash("The video link must start with https:// (paste the link of the YouTube video).", true); }
      return sb.from("settings").upsert([{ k: "cet_norm_min", v: String(nmin) }, { k: "cet_norm_result_date", v: ndate }, { k: "cet_norm_show", v: nshow ? "1" : "0" }, { k: "cet_norm_telegram", v: ntg }, { k: "cet_norm_back", v: nback ? "1" : "0" }, { k: "cet_norm_other", v: nother ? "1" : "0" }, { k: "cet_norm_video", v: nvideo }]).then(function (r) {
        if (r.error) return fail(r.error);
        N.min = nmin; N.date = ndate; N.show = nshow; N.tgOwn = ntg; N.back = nback; N.other = nother; N.video = nvideo; flash("Saved. The survey page shows the change within a minute or two."); publishPaperCache(); drawNorm();
      });
    }
    if (e.target.id === "pc-form") {
      var pcs = parseCodes($("pc-list").value), typed = $("pc-list").value.split("\n").filter(function (x) { return x.trim(); }).length;
      return sb.from("settings").upsert([{ k: "paper_codes", v: pcs.lines.join("\n") }]).then(function (r) {
        if (r.error) return fail(r.error);
        S.codes = pcs.codes; S.codeLines = pcs.lines; fillOpts(); $("pc-list").value = pcs.lines.join("\n");
        flash(pcs.codes.length + " paper code" + (pcs.codes.length === 1 ? "" : "s") + " saved." + (typed > pcs.codes.length ? " Repeated codes and codes with other characters (only letters, numbers and - are allowed, 2 to 20 characters) were left out." : ""));
        publishPaperCache();
      });
    }
    if (e.target.id === "book-form") {
      var bf = $("e-book_image-file").files[0], bbtn = $("book-save"), blink = $("bk-buy").value.trim();
      if (blink && !Q.safeLink(blink)) return flash("The buy link must start with https://", true);
      bbtn.disabled = true; bbtn.textContent = bf ? "Uploading…" : "Saving…";
      (bf ? uploadImage(bf, "book", { max: 900, keepPng: true }) : Promise.resolve($("e-book_image").value)).then(function (url) {
        var rows = [{ k: "book_image", v: url || "" }, { k: "book_cover_hide", v: $("bk-hide").checked ? "1" : "" }, { k: "book_buy_url", v: blink }];
        [["bk-top", "cover_top"], ["bk-title", "cover_title"], ["bk-sub", "cover_sub"], ["bk-badge", "cover_badge"]].forEach(function (p) {
          var v = $(p[0]).value.trim();
          rows.push({ k: "t_" + p[1], v: v === Q.TEXT[p[1]] ? "" : v });
        });
        return sb.from("settings").upsert(rows);
      }).then(function (r) {
        if (r.error) throw r.error;
        flash("Book banner saved. Refresh the website to see the change."); loadSettings();
      }).catch(function (err) { bbtn.disabled = false; bbtn.textContent = "Save Book Banner"; fail(err); });
    }
    if (e.target.id === "logo-form") {
      var lf = $("e-logo_url-file").files[0], lbtn = $("logo-save");
      lbtn.disabled = true; lbtn.textContent = lf ? "Uploading…" : "Saving…";
      (lf ? uploadImage(lf, "logo", { max: 600, keepPng: true }) : Promise.resolve($("e-logo_url").value)).then(function (url) {
        return sb.from("settings").upsert([{ k: "logo_url", v: url || "" }, { k: "logo_only", v: $("logo-only").checked ? "1" : "" }]);
      }).then(function (r) {
        if (r.error) throw r.error;
        flash("Logo saved. Refresh the website to see the change."); publishPaperCache(); loadSettings();
      }).catch(function (err) { lbtn.disabled = false; lbtn.textContent = "Save Logo"; fail(err); });
    }
    if (e.target.id === "nt-form") {
      var nrow = [];
      (window.NORM_TEXTS || []).forEach(function (g) { g[1].forEach(function (f) {
        var v = $("nt-" + f[0]).value.trim();
        nrow.push({ k: "t_" + f[0], v: v === f[2] ? "" : v }); // default jaisa ho to khaali, taaki default hi chale
      }); });
      return sb.from("settings").upsert(nrow).then(function (r) {
        if (r.error) return fail(r.error);
        nrow.forEach(function (x) { (N.set = N.set || {})[x.k] = x.v; });
        flash("Page text saved. The survey page shows the changes within a minute or two."); publishPaperCache();
      });
    }
    if (e.target.id === "pay-form") return saveRasPayment();
    if (e.target.id === "rz-form") return saveRazorpay();
    if (e.target.id === "ts-form") return saveTest();
    if (e.target.id === "mt-form") return saveMaterial();
    if (e.target.id === "ts-banner-form") {
      var bf = $("e-content_banner-file").files[0], bb = $("ts-banner-save");
      bb.disabled = true;
      return (bf ? uploadImage(bf, "ras-banner", { max: 1600 }) : Promise.resolve($("e-content_banner").value.trim())).then(function (url) {
        return sb.from("ras_packages").update({ content_banner: url }).eq("id", TS.pack).then(function (r) { if (r.error) throw r.error; flash("Banner saved."); loadRasTests(); });
      }).catch(function (err) { bb.disabled = false; fail(err); });
    }
    if (e.target.id === "stu-new-form") return createStudent();
    if (e.target.id === "stu-edit-form") return saveStudentEdit();
    if (e.target.id === "assign-form") return assignPackage();
    if (e.target.id === "stu-search") { R.stuQ = $("stu-q").value; R.stuPack = $("stu-pack").value; R.stuPage = 0; return loadStudents(); }
    if (e.target.id === "rt-form") {
      var rrow = rasTextFields().map(function (f) {
        var v = $("rt-" + f[0]).value.trim();
        return { k: "t_" + f[0], v: v === f[2] ? "" : v }; // store empty when equal to the default
      });
      return sb.from("settings").upsert(rrow).then(function (r) { if (r.error) return fail(r.error); flash("Page text saved. Refresh the website to see the changes."); publishPaperCache(); });
    }
    if (e.target.id === "pt-form") {
      var prow = paperTextGroup()[1].map(function (f) {
        var v = $("pt-" + f[0]).value.trim();
        return { k: "t_" + f[0], v: v === f[2] ? "" : v }; // default jaisa ho to khaali, taaki default hi chale
      });
      return sb.from("settings").upsert(prow).then(function (r) { if (r.error) return fail(r.error); flash("Page text saved. The Answer Key page shows the changes within a minute or two."); publishPaperCache(); });
    }
    if (e.target.id === "t-form") {
      var trows = [];
      Q.TEXTS.forEach(function (g) { g[1].forEach(function (f) {
        var v = $("t-" + f[0]).value.trim();
        trows.push({ k: "t_" + f[0], v: v === f[2] ? "" : v }); // default jaisa ho to khaali, taaki default hi chale
      }); });
      sb.from("settings").upsert(trows).then(function (r) { if (r.error) return fail(r.error); flash("Website text saved. Refresh the website to see the changes."); publishPaperCache(); });
    }
    if (e.target.id === "s-form") {
      var rows = [];
      SETTINGS.forEach(function (g) { g[1].forEach(function (f) { rows.push({ k: f[0], v: $("s-" + f[0]).value.trim().slice(0, 2000) }); }); });
      sb.from("settings").upsert(rows).then(function (r) {
        if (r.error) return fail(r.error);
        Q.setExams($("s-exams").value); flash("Settings saved."); publishPaperCache();
      });
    }
    if (e.target.id === "p-form") {
      var p = $("p-new").value;
      if (p.length < 8) return flash("The password must be at least 8 characters long.", true);
      if (p !== $("p-again").value) return flash("The two passwords do not match.", true);
      sb.auth.updateUser({ password: p }).then(function (r) {
        if (r.error) return fail(r.error);
        e.target.reset(); flash("Password changed.");
      });
    }
  });
})();
