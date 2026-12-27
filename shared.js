// Website aur admin panel dono mein kaam aane wala code.
(function () {
  // Clean addresses: an old link that ends in ".html" still opens, and the address bar then shows the short form
  // ("/ras-mains", and "/" for the home page). The admin page keeps its own address.
  var m = /^(.*\/)([a-z0-9-]+)\.html$/.exec(location.pathname);
  if (m && m[2] !== "admin" && window.history && history.replaceState) {
    try { history.replaceState(history.state, "", m[1] + (m[2] === "index" ? "" : m[2]) + location.search + location.hash); } catch (e) {}
  }
})();
(function () {
  var Q = window.QE = window.QE || {};

  Q.EXAMS = ["RAS", "LDC", "PSI", "VDO", "CET", "Patwar", "Police", "4th Grade", "Other"];
  Q.INTERESTS = ["Video Course", "Test Series", "Book", "Study Material"];
  Q.STATUSES = ["new", "contacted", "enrolled", "closed"];

  Q.configured = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(Q.url || "") && !!Q.key && Q.key.indexOf("APNI-") !== 0;
  Q.sb = Q.configured && window.supabase ? window.supabase.createClient(Q.url, Q.key) : null;

  Q.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  Q.inr = function (n) { return "₹" + Number(n || 0).toLocaleString("en-IN"); };

  // YouTube ya Instagram ke link ko embed link mein badalta hai. Pehchan na ho to "".
  Q.embedUrl = function (url) {
    url = String(url || "").trim();
    var m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/i);
    if (m) return "https://www.youtube.com/embed/" + m[1];
    m = url.match(/instagram\.com\/(?:[\w.]+\/)?(reels?|p|tv)\/([\w-]+)/i);
    if (m) return "https://www.instagram.com/" + (m[1].toLowerCase() === "p" ? "p" : "reel") + "/" + m[2] + "/embed";
    return "";
  };

  Q.safeLink = function (url) {
    url = String(url || "").trim();
    return /^https?:\/\//i.test(url) ? url : "";
  };

  // "10L+|App Downloads" jaisi lines ko [value, label] mein todta hai.
  Q.pairs = function (text) {
    return String(text || "").split(/\r?\n/).filter(function (l) { return l.trim() !== ""; }).map(function (l) {
      var i = l.indexOf("|");
      return i < 0 ? [l.trim(), ""] : [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    });
  };
})();

// ---------- Exams ki list (admin > Settings se badalti hai) ----------
(function () {
  var Q = window.QE;
  // Text ki har line ek exam. "Other" hamesha aakhir mein rehta hai.
  Q.setExams = function (text) {
    var list = String(text || "").split(/\r?\n/).map(function (l) { return l.trim().slice(0, 30); })
      .filter(function (l, i, a) { return l && l.toLowerCase() !== "other" && a.indexOf(l) === i; });
    if (!list.length) return;
    Q.EXAMS.length = 0;
    list.forEach(function (l) { Q.EXAMS.push(l); });
    Q.EXAMS.push("Other");
  };

  // ---------- Website ka saara text (admin > Website Text se badalta hai) ----------
  // [group, [[key, admin mein dikhne wala naam, default text, lamba text?], ...]]
  Q.TEXTS = [
    ["Header and Menu", [
      ["brand_name", "Institute name", "Quality Education"],
      ["brand_tag", "Tagline under the name", "Rajasthan Govt. Exam Preparation"],
      ["notice_btn", "Notice bar button", "Order Now"],
      ["nav_courses", "Menu: Courses", "Courses"],
      ["nav_tests", "Menu: Tests", "Tests"],
      ["nav_books", "Menu: Books", "Books"],
      ["nav_faculty", "Menu: Faculty", "Faculty"],
      ["nav_resources", "Menu: Resources", "Resources"],
      ["nav_blog", "Menu: Blog", "Blog"],
      ["nav_app", "Menu: Download App", "Download App"],
      ["nav_contact", "Menu: Contact", "Contact"],
      ["nav_connect", "Menu: Connect With Us", "Connect With Us"],
      ["cta", "Enquiry button (header and mobile bar)", "Enquire Now"],
      ["mbar_call", "Call button (mobile bar)", "Call"]]],
    ["Hero Section", [
      ["hero_pill", "Small badge", "Trusted by Rajasthan Aspirants"],
      ["hero_h1_a", "Main heading: first part", "Prepare Smarter for"],
      ["hero_h1_hl", "Main heading: highlighted part", "RAS, LDC, PSI, CET, VDO"],
      ["hero_h1_b", "Main heading: last part", "& Rajasthan Govt Exams"],
      ["hero_lead", "Text under the heading", "Live classes, recorded courses, test series, books, current affairs, toppers strategy and daily motivation in one premium learning platform.", true],
      ["hero_btn1", "First button", "Explore Courses"],
      ["hero_btn2", "Second button", "Attempt Free Test"]]],
    ["Hero App Screens (caption under the phone)", [
      ["shot1", "Screen 1", "Home Screen"],
      ["shot2", "Screen 2", "Daily Free Test"],
      ["shot3", "Screen 3", "Test Attempt"],
      ["shot4", "Screen 4", "Submit Screen"],
      ["shot5", "Screen 5", "Result"],
      ["shot6", "Screen 6", "Subject Wise Analysis"],
      ["shot7", "Screen 7", "Leaderboard"],
      ["shot8", "Screen 8 (video)", "Class Recording"],
      ["shot9", "Screen 9", "Download Option"]]],
    ["Courses section", [
      ["courses_eyebrow", "Small heading", "Premium Learning Programs"],
      ["courses_title", "Main heading", "Featured Courses"],
      ["chip_all", "First filter button", "All"],
      ["view_all", "View all button (shown when there are more than 8 items)", "View All"],
      ["btn_enquire", "Card button (when no Buy Now link is set)", "Enquire"],
      ["btn_buy", "Card button (when a Buy Now link is set)", "Buy Now"],
      ["btn_demo", "Demo video button", "Watch Demo"],
      ["fee_note", "Text shown when the price is empty", "Enquire for price"]]],
    ["Test Series section", [
      ["tests_eyebrow", "Small heading", "Online + Offline Practice"],
      ["tests_title", "Main heading", "Test Series Platform"],
      ["feat1_t", "Feature 1 title", "Online Mock Tests"],
      ["feat1_d", "Feature 1 description", "Topic-wise, subject-wise and full length papers."],
      ["feat2_t", "Feature 2 title", "Offline Test Centers"],
      ["feat2_d", "Feature 2 description", "Jaipur, Ajmer, Jodhpur, Bikaner centers."],
      ["feat3_t", "Feature 3 title", "Detailed Analysis"],
      ["feat3_d", "Feature 3 description", "Rank, accuracy, speed and subject performance."],
      ["feat4_t", "Feature 4 title", "Leaderboard"],
      ["feat4_d", "Feature 4 description", "State level ranking and topper performance."]]],
    ["Books section", [
      ["book_pill", "Banner badge", "Book Store"],
      ["book_btn", "Banner button", "Order Book"],
      ["cover_top", "Book cover: top text", "Quality Education"],
      ["cover_title", "Book cover: title", "Science"],
      ["cover_sub", "Book cover: subtitle", "LDC 2026"],
      ["cover_badge", "Book cover: badge", "Free PYQ Booklet"],
      ["books_eyebrow", "Book list: small heading", "Book Store"],
      ["books_title", "Book list: main heading", "Our Books"],
      ["btn_order", "Book card button", "Order"]]],
    ["Faculty / Videos section", [
      ["faculty_eyebrow", "Small heading", "Teachers + Reels"],
      ["faculty_title", "Main heading", "Faculty Highlights"]]],
    ["Resources section", [
      ["res_eyebrow", "Small heading", "Free Preparation Tools"],
      ["res_title", "Main heading", "Resources & Updates"],
      ["res_pill", "Large box badge", "Daily"],
      ["res_main_t", "Large box heading", "Daily Current Affairs"],
      ["res_main_d", "Large box description", "Exam-oriented current affairs with short notes and PDF download."],
      ["res_btn", "Large box button", "Get PDF"],
      ["res1", "List item 1", "Syllabus PDFs"],
      ["res2", "List item 2", "Previous Year Papers"],
      ["res3", "List item 3", "Vacancy Updates"],
      ["res4", "List item 4", "Preparation Strategy"],
      ["res_view", "PDF page: view button", "View"],
      ["res_download", "PDF page: download button", "Download"],
      ["res_empty", "PDF page: text when no PDF is available", "No PDFs have been added to this section yet. Please check back soon."]]],
    ["Blog", [
      ["blog_eyebrow", "Small heading", "Latest Articles"],
      ["blog_title", "Main heading", "Blog"],
      ["blog_read", "Read post button", "Read More"],
      ["blog_back", "Back to all posts link", "All Posts"],
      ["blog_empty", "Text when there are no posts", "No posts yet. New articles will be published here soon."]]],
    ["Results section", [
      ["results_eyebrow", "Small heading", "Results & Feedback"],
      ["results_title", "Main heading", "Selected Students & Success Stories"],
      ["results_badge", "Box badge", "Our Results"],
      ["results_box_title", "Box heading", "Rajasthan Govt. Exam Selections"]]],
    ["Testimonials section", [
      ["testi_eyebrow","Small heading","Student Feedback"],
      ["testi_title","Main heading","What Our Students Say"],
      ["testi_cta","Text above the feedback button","Studied with us? Tell other students about your experience."],
      ["testi_btn","Feedback button","Share Your Feedback"],
      ["testi_form_title","Feedback form heading","Share Your Feedback"],
      ["testi_form_sub","Feedback form description","Your feedback appears on the website after our team reviews it.", true]]],
    ["RAS Mains Test Series (home page section and page)", [
      ["ras_nav", "Menu: RAS Mains", "RAS Mains"],
      ["ras_free_nav", "Menu: free RAS Mains content (shown when a free package is published)", "Free RAS Mains Content"],
      ["ras_eyebrow", "Home page section: small heading", "Answer Writing Practice"],
      ["ras_title", "Home page section: main heading", "RAS Mains Test Series"],
      ["ras_view", "Home page section: button on each package", "View Details"],
      ["ras_all", "Home page section: link to the page", "View All Packages"],
      ["ras_page_eyebrow", "Page: small heading", "RAS Mains"],
      ["ras_bar", "Home page: blinking strip at the top for RAS Mains (shown while RAS Mains is enabled). Type only - to hide the strip", "RAS Mains Test Series 2026: Online और Offline दोनों में एडमिशन शुरू"],
      ["ras_bar_btn", "Home page: button of the RAS Mains strip", "पैकेज देखें"],
      ["ras_page_title", "Page: main heading", "RAS Mains Test Series"],
      ["ras_page_sub", "Page: text under the heading", "Choose the package that suits your preparation. Every package comes with its own set of tests.", true],
      ["ras_buy", "Page: buy button on each package", "Buy Now"],
      ["ras_owned", "Page: label on a package the student already has", "Purchased"],
      ["ras_free_btn", "Free package: button on the card", "Add to My Packages"],
      ["ras_free_title", "Free package popup: heading", "Add this free package"],
      ["ras_free_text", "Free package popup: message", "This package is free. Press Done to add it to My Packages. You can open it any time from there.", true],
      ["ras_free_ok", "Free package popup: confirm button", "Done"],
      ["ras_free_cancel", "Free package popup: cancel button", "Cancel"],
      ["ras_free_done_title", "Free package: heading after it is added", "Added to My Packages"],
      ["ras_free_done", "Free package: message after it is added", "This package is now in My Packages. Open it to see its content."],
      ["ras_free_price", "Free package: word shown in place of the price", "Free"],
      ["ras_valid", "Validity: words before the end date on the card", "Valid till"],
      ["acc_title", "Account menu: heading", "My Account"],
      ["acc_buys", "Account menu: purchase history", "Purchase History"],
      ["acc_contact", "Account menu: contact", "Contact Us"],
      ["acc_help", "Account menu: help", "Help & Support"],
      ["acc_privacy", "Account menu: privacy policy", "Privacy Policy"],
      ["acc_terms", "Account menu: terms", "Terms & Service"],
      ["acc_feedback", "Account menu: feedback", "Feedback"],
      ["acc_fb_intro", "Feedback: line above the stars", "How is your experience with the RAS Mains Test Series? Your feedback helps us improve."],
      ["acc_fb_rate", "Feedback: name of the star rating", "Your rating"],
      ["acc_fb_label", "Feedback: label of the text box", "Write your feedback"],
      ["acc_fb_send", "Feedback: send button", "Send Feedback"],
      ["acc_fb_update", "Feedback: button when feedback was sent earlier", "Update Feedback"],
      ["acc_fb_need_rate", "Feedback: message when no star is chosen", "Please choose a star rating."],
      ["acc_fb_need_text", "Feedback: message when the text is too short", "Please write at least a few words."],
      ["acc_fb_done", "Feedback: message after sending", "Thank you. Your feedback has been sent to our team."],
      ["acc_fb_setup", "Feedback: shown while the feature is being set up", "Feedback is being set up. Please try again in a little while."],
      ["ras_fb_role", "RAS Mains page: small line under the student's name in a feedback card", "RAS Mains Student"],
      ["ras_fb_title", "RAS Mains page: heading of the published feedback at the end of the page", "What our students say"],
      ["acc_call", "Account menu: call button (the number is added after it)", "Call"],
      ["acc_wa", "Account menu: WhatsApp button", "Chat on WhatsApp"],
      ["acc_no_contact", "Account menu: shown when no phone number is set", "Please use the Enquire Now form on the home page."],
      ["acc_contact_text", "Account menu: text of Contact Us", "Our team is available from 10 am to 6 pm, Monday to Saturday.", 600],
      ["acc_help_text", "Account menu: text of Help & Support", "Facing a problem with login, payment, a test paper, copy upload or your result? Tell us your registered mobile number and the name of the test. A screenshot of the problem helps us solve it faster.", 1500],
      ["acc_privacy_text", "Account menu: full text of the Privacy Policy", "Quality Education respects your privacy. This page explains what we collect and how we use it.\n\n1. What we collect: your name, father's name, mobile number, Mail ID, category, gender, state and district that you fill in while creating your profile; the answer copies you upload; your marks and results; and the details of your payments (amount, date and payment ID).\n\n2. How we use it: to create your account, to give you the tests and results of the packages you have, to check your copies, to contact you about your tests, and to improve our service.\n\n3. Payments: online payments are handled by our payment partner. We do not see or store your card, UPI PIN or bank password.\n\n4. Sharing: we do not sell your information. It is shared only with the services that run this website (hosting, database, payment and copy checking) and when the law requires it.\n\n5. Rank lists: your name and marks can appear in the rank list of a test for other students of the same test.\n\n6. Your choices: you can see and edit your profile at any time from My Profile. To correct your mobile number or Mail ID, or to delete your account, contact our team.\n\n7. Contact: for any question about this policy, use Contact Us.", 8000],
      ["acc_terms_text", "Account menu: full text of Terms & Service", "By creating a profile or buying a package on this website you agree to these terms.\n\n1. Account: give correct details and keep your password safe. One account is for one student only; do not share it.\n\n2. Packages and validity: a package gives you its tests and content for the validity shown at the time of purchase. After the validity ends the content closes.\n\n3. Payments and refunds: the price is shown before payment. A payment once made is not refunded, except where a payment was taken twice or the package could not be given to you; in such a case contact our team.\n\n4. Offline packages: tests of an offline package are written at the centre you choose. Check the centre and its timing before buying.\n\n5. Content: test papers, answer keys, model answers and checked copies are for your personal study only. Copying, sharing, recording or selling them is not allowed.\n\n6. Answer copies and results: upload your own work before the last date. Marks and remarks given by the evaluator are final. Schedules and dates can change; changes are shown on the test.\n\n7. Misuse: an account that shares content, uses unfair means or misbehaves can be closed without refund.\n\n8. Changes: these terms can be updated; the latest version is always on this page.\n\n9. Contact: for any question use Contact Us.", 8000],
      ["acc_invoice", "Purchase history: word before the invoice number", "Invoice:"],
      ["acc_added", "Purchase history: words before the purchase date", "Added on:"],
      ["acc_expires", "Purchase history: words before the last valid day", "Expires on:"],
      ["acc_paid", "Purchase history: label of the amount", "Amount paid"],
      ["acc_how_online", "Purchase history: note for an online payment", "Online payment"],
      ["acc_how_team", "Purchase history: note for a package added by the team", "Added by Quality Education"],
      ["acc_how_free", "Purchase history: note for a free package", "Free package"],
      ["acc_txn", "Purchase history: label of the payment ID", "Transaction ID"],
      ["acc_order", "Purchase history: label of the order ID", "Order ID"],
      ["ras_my_paid", "My Packages: label of a paid package", "Paid"],
      ["ras_my_free", "My Packages: label of a free package", "Free"],
      ["ras_my_bought", "My Packages: words before the purchase date", "Purchased on:"],
      ["ras_my_days", "My Packages: word before the days left (shown as Days: 355/365)", "Days :"],
      ["ras_my_expired", "My Packages: shown when the validity has ended", "Validity ended"],
      ["ras_cen_line", "Offline centres: words before the cities on the package card", "Offline centres:"],
      ["ras_cen_view", "Offline centres: small link under the cities on the card", "View centre details"],
      ["ras_cen_title", "Centres popup: heading before buying", "Choose your centre"],
      ["ras_cen_title_view", "Centres popup: heading when the package is already bought", "Offline centres"],
      ["ras_cen_text", "Centres popup: line under the package name", "This is an offline test series. You will write the tests at the centre you choose."],
      ["ras_cen_ok", "Centres popup: button of a paid package", "Continue to payment"],
      ["ras_cen_ok_free", "Centres popup: button of a free package", "Continue"],
      ["ras_cen_need", "Centres popup: message when no centre is chosen", "Please choose a centre first."],
      ["ras_cen_map", "Centres popup: map link", "Open in Maps"],
      ["ras_cen_close", "Centres popup: close button", "Close"],
      ["ras_valid_days", "Validity in days on the card: words before the number", "Validity:"],
      ["ras_days", "Validity in days on the card: word after the number", "days from purchase"],
      ["ras_expired", "Validity: words before the end date when it has passed", "Validity ended on"],
      ["ras_closed", "Validity: label in place of the buttons when the package has ended", "Closed"],
      ["ras_expired_msg", "Validity: message when a student tries to open a package that has ended", "The validity of this package has ended."],
      ["ras_offer_btn", "More Offers: button next to Buy Now", "More Offers"],
      ["ras_offer_title", "More Offers popup: heading", "Get the best offer"],
      ["ras_offer_text", "More Offers popup: message", "You can call our team directly or send a message on WhatsApp to get the best available offer on this package.", true],
      ["ras_offer_call", "More Offers popup: call button", "Call Now"],
      ["ras_offer_wa", "More Offers popup: WhatsApp button", "WhatsApp"],
      ["ras_phone", "RAS Mains contact number (10 digits): used by every Call and WhatsApp button on the RAS Mains pages", "7300080475"],
      ["ras_content", "Page: button on a purchased package (opens its content)", "Content"],
      ["ras_peek", "Page: button that shows the tests of a package before buying. Leave empty to hide the button", "View Content"],
      ["rc_peek_note", "Preview of a package: line at the top", "This is a preview. Buy the package to open the schedules and test papers and to upload your copies."],
      ["rc_lock_title", "Preview of a package: heading of the locked message", "This content is locked"],
      ["rc_lock_text", "Preview of a package: text of the locked message", "Buy this package to open the test schedule and test papers, upload your answer copies and see your result."],
      ["rc_lock_buy", "Preview of a package: buy button", "Buy Now"],
      ["rc_lock_close", "Preview of a package: close button", "Close"],
      ["rc_peek_back", "Preview of a package: back link in the header", "All Packages"],
      ["ras_my", "Page: My Packages button (shown after login)", "My Packages"],
      ["ras_my_title", "My Packages: heading", "My Packages"],
      ["ras_my_sub", "My Packages: text under the heading", "The test series you have purchased are listed here.", true],
      ["ras_my_empty", "My Packages: text when the student has no package", "You do not have any package yet."],
      ["ras_my_all", "My Packages: button to go back to all packages", "All Packages"],
      ["ras_free_content", "Free content page: heading", "Free RAS Mains Content"],
      ["ras_free_sub", "Free Content: text under the heading", "Add the free package to your account, then open its content.", true],
      ["ras_empty", "Page: text when no package has been added", "Packages will be available here soon."],
      ["ras_pay_title", "Payment popup: heading", "Complete your payment"],
      ["ras_pay_amount", "Payment popup: label before the amount", "Amount to pay"],
      ["ras_pay_scan", "Payment popup: line above the QR code", "Scan this QR code with any UPI app"],
      ["ras_pay_upi", "Payment popup: label before the UPI ID", "UPI ID"],
      ["ras_pay_name", "Payment popup: label before the account name", "Name"],
      ["ras_pay_text", "Payment popup: instruction under the QR code", "After the payment, share the payment screenshot and your details on this WhatsApp number. Your test series will be assigned within 24 hours.", true],
      ["ras_pay_wa", "Payment popup: WhatsApp button (the number is added after it)", "Share on WhatsApp"],
      ["ras_rz_wait", "Online payment: button text while the payment window opens", "Please wait…"],
      ["ras_rz_ok_title", "Online payment: heading after a successful payment", "Payment successful"],
      ["ras_rz_ok_text", "Online payment: text after a successful payment", "Your package is now active. Open it to see the tests.", true],
      ["ras_rz_checking", "Online payment: text while the payment is being confirmed", "Confirming your payment…"],
      ["ras_rz_late", "Online payment: text when the payment could not be confirmed at once", "Your payment was received, but it could not be confirmed right now. Please open My Packages after a minute. If the package is still not there, contact us with your payment ID.", true],
      ["ras_soon_title", "Popup after Buy Now: heading", "Online purchase opens soon"],
      ["ras_soon_text", "Popup after Buy Now: text", "Online purchase of this package is opening shortly. Send us an enquiry and our team will help you enrol.", true],
      ["ras_soon_btn", "Popup after Buy Now: button", "Enquire Now"],
      ["ras_closed_title", "Page heading while the page is disabled", "This page is not available right now"],
      ["ras_closed_text", "Page text while the page is disabled", "The RAS Mains Test Series will be available here soon. Please check again later.", true]]],
    ["RAS Mains package content (tests, copy upload, result)", [
      ["rc_tests", "Tile and heading: tests", "Tests"],
      ["rc_mini", "Tile and heading: mini tests", "Mini Tests"],
      ["rc_free_tag", "Test list of a package that is not bought: mark on a free test", "FREE"],
      ["rc_free_back", "Free content page: back link in the header", "Free Content"],
      ["rc_notes", "Tile and heading: notes (study material)", "Notes PDF"],
      ["rc_videos", "Tile and heading: videos (study material)", "Guidance Videos"],
      ["rc_pyq", "Tile and heading: previous year papers (study material)", "Previous Year Papers"],
      ["rc_other", "Tile and heading: other study material", "Other"],
      ["rc_mat_pdf", "Study material: button that opens a PDF", "Open PDF"],
      ["rc_mat_video", "Study material: button that plays a video", "Watch Video"],
      ["rc_mat_close", "Study material: button that closes the video", "Close Video"],
      ["rc_mat_link", "Study material: button that opens a link", "Open Link"],
      ["rc_mat_none", "Study material: text when a box is empty", "Nothing has been added here yet."],
      ["rc_dash", "Tile: dashboard", "Dashboard"],
      ["rc_dash_title", "Dashboard: heading", "My Performance"],
      ["rc_dash_hello", "Dashboard: word before the student's name", "Welcome,"],
      ["rc_dash_pick", "Dashboard: label of the test list", "Select test"],
      ["rc_dash_test", "Dashboard test list: word before the test number (Test 1, Test 2)", "Test"],
      ["rc_dl_copy", "Rank list: small text under the download icon of a top 5 copy", "Download Copy"],
      ["rc_dash_open", "Result page: button that opens the dashboard on this test", "View My Dashboard"],
      ["rc_dash_marks", "Dashboard: marks box", "Marks"],
      ["rc_dash_g_bad", "Dashboard score ring: word for below 35%", "Bad"],
      ["rc_dash_g_avg", "Dashboard score ring: word for 35% to below 46%", "Average"],
      ["rc_dash_g_good", "Dashboard score ring: word for 46% to below 56%", "Good"],
      ["rc_dash_g_exc", "Dashboard score ring: word for 56% and above", "Excellent"],
      ["rc_dash_rank", "Dashboard: rank box", "Rank"],
      ["rc_dash_top5", "Dashboard: top 5 average (box and graph)", "Top 5 average"],
      ["rc_dash_you", "Dashboard graph: this student's line", "Your score"],
      ["rc_dash_not", "Dashboard: test not attempted", "Not attempted"],
      ["rc_dash_not_open", "Dashboard: line under Not attempted while upload is open", "You have not uploaded your copy for this test yet."],
      ["rc_dash_not_closed", "Dashboard: line under Not attempted after upload is closed", "You did not upload a copy for this test."],
      ["rc_dash_wait", "Dashboard: result not declared", "Result not declared yet"],
      ["rc_dash_s_wait", "Dashboard test list: short word for a result that is not declared", "Result awaited"],
      ["rc_dash_wait_sub", "Dashboard: line under it", "Your copy is uploaded. Marks and rank appear here when the result is declared."],
      ["rc_dash_unchecked", "Dashboard: copy not checked", "Your copy is not checked yet"],
      ["rc_dash_plan", "Dashboard: improvement plan heading", "My Improvement Plan"],
      ["rc_dash_focus", "Dashboard: label of the main improvement", "Focus on this first"],
      ["rc_dash_neg", "Dashboard: heading of the mistakes list", "Mistakes in this test"],
      ["rc_dash_pos", "Dashboard: heading of the good points list", "What you did well"],
      ["rc_dash_noplan", "Dashboard: no improvement points for this test", "Improvement points are not added for this test."],
      ["rc_dash_trend", "Dashboard: graph heading", "Score Trend"],
      ["rc_dash_notrend", "Dashboard: graph before any result", "The graph appears after the first result is declared."],
      ["rc_dash_table", "Dashboard: link that shows the graph numbers as a table", "Show these numbers as a table"],
      ["rc_dash_none", "Dashboard: package without tests", "No tests have been added to this package yet."],
      ["rc_dash_soon", "Dashboard: when it cannot be loaded", "The dashboard is being set up. Please check again in a little while."],
      ["rc_schedule", "Test button: schedule", "Schedule"],
      ["rc_paper", "Test button: question paper", "Test Paper"],
      ["rc_upload", "Test button: upload the answer copy", "Upload Paper"],
      ["rc_view_copy", "Test button: open the copy the student uploaded", "Check Your Uploaded Copy"],
      ["rc_key", "Test button: answer key", "Answer Key"],
      ["rc_questions", "Test button: questions typed as text", "View Questions"],
      ["rc_wait_title", "Scheduled answer key popup: heading", "Answer key coming soon"],
      ["rc_wait_text", "Scheduled answer key popup: words before the date and time", "The answer key of this test will be shown on"],
      ["rc_wait_paper_title", "Scheduled test paper popup: heading", "Test paper coming soon"],
      ["rc_wait_paper_text", "Scheduled test paper popup: words before the date and time", "The test paper of this test will be available on"],
      ["rc_share", "Scheduled answer key popup: share button", "Share"],
      ["rc_wait_ok", "Scheduled answer key popup: close button", "OK"],
      ["rc_share_text", "Share message ({package} = package name, {test} = test name). The link to the RAS Mains page is added after it", "I am practising {package} on Quality Education. Join here:"],
      ["rc_questions_head", "Text questions page: small heading", "Questions"],
      ["rc_key_pick", "Answer key popup: heading (shown when both languages are uploaded)", "Download the answer key in"],
      ["rc_key_hi", "Answer key popup: Hindi button", "Hindi"],
      ["rc_key_en", "Answer key popup: English button", "English"],
      ["rc_result", "Test button: result", "Result"],
      ["rc_last", "Test: text before the last date", "Last date to upload your paper:"],
      ["rc_closed", "Test: text when uploads are closed", "Paper upload is closed for this test."],
      ["rc_starts", "Test: text before the date and time of a test paper that is not live yet", "Test paper will be live on"],
      ["rc_uploaded", "Test: text before the date of the student's upload", "Your paper was uploaded on"],
      ["rc_soon", "Test: text when nothing is available yet", "Details will be available soon."],
      ["rc_no_tests", "Tests: text when no test has been added", "No test has been added yet."],
      ["rc_uploading", "Upload: button text while uploading", "Uploading…"],
      ["rc_lang_pick", "Upload popup: question about the language of the copy", "In which language have you written your answers?"],
      ["rc_lang_note", "Upload popup: line under the question", "Your copy will be checked in the same language."],
      ["rc_lang_hi", "Upload popup: Hindi button", "Hindi"],
      ["rc_lang_en", "Upload popup: English button", "English"],
      ["rc_upload_ok", "Upload: message after a successful upload", "Your paper has been uploaded.", true],
      ["rc_only_pdf", "Upload: message when the file is not a PDF", "Please upload your paper as one PDF file.", true],
      ["rc_my_marks", "Result: label of the student's marks", "Your marks"],
      ["rc_my_rank", "Result: label of the student's rank", "Your rank"],
      ["rc_checked", "Result: button to download the checked copy", "Download My Checked Copy"],
      ["rc_pending", "Result: text when the copy is not checked yet", "Your copy is being checked. Your marks will appear here soon.", true],
      ["rc_not_uploaded", "Result: text when the student did not upload a copy", "You did not upload a paper for this test.", true],
      ["rc_rank_title", "Result: heading of the rank list", "Rank List"],
      ["rc_col_rank", "Rank list: column 1", "Rank"],
      ["rc_col_name", "Rank list: column 2", "Name"],
      ["rc_col_marks", "Rank list: column 3", "Marks"],
      ["rc_no_rank", "Result: text when no marks are entered yet", "Marks have not been added yet."],
      ["rc_not_yours", "Message when the package is not in the student's account", "This package is not in your account."],
      ["rc_expired", "Message when the validity of the package has ended", "The validity of this package has ended."]]],
    ["Student Login (login page)", [
      ["login_title", "Login page: heading", "Login to continue"],
      ["login_sub", "Login page: text under the heading", "Login with your mobile number. If you are new here, create your profile first.", true],
      ["login_tab_in", "Tab: login", "Login"],
      ["login_tab_up", "Tab: create a new profile", "Create New Profile"],
      ["login_name", "Field: name", "Full name"],
      ["login_email", "Field: mail id", "Mail ID"],
      ["login_phone", "Field: mobile number", "Mobile number (10 digits)"],
      ["login_father", "Field: father's name", "Father's name"],
      ["login_category", "Field: category", "Category"],
      ["login_gender", "Field: gender", "Gender"],
      ["login_state", "Field: state", "State"],
      ["login_city", "Field: district", "District"],
      ["login_pass", "Field: password (login)", "Password"],
      ["login_pass_new", "Field: password (new profile)", "Set password (at least 6 characters)"],
      ["login_btn_in", "Button: login", "Login"],
      ["login_btn_up", "Button: create profile", "Create Profile"],
      ["login_to_up", "Link under the login form", "New here? Create a new profile"],
      ["login_to_in", "Link under the new profile form", "Already have a profile? Login"],
      ["login_forgot", "Link: forgot password", "Forgot password?"],
      ["login_forgot_text", "Text shown after Forgot password", "Call us from your registered mobile number and we will set a new password for you.", true],
      ["login_as", "Text before the student name when logged in", "Logged in as"],
      ["login_continue", "Button: continue (already logged in)", "Continue"],
      ["login_out", "Button: logout", "Logout"],
      ["prof_title", "Profile box: heading (also the name of the profile button)", "My Profile"],
      ["prof_phone", "Profile box: label of the mobile number", "Mobile number"],
      ["prof_note", "Profile box: note under the mobile number and Mail ID", "The mobile number and the Mail ID cannot be changed here. To change them, please contact our team."],
      ["prof_save", "Profile box: save button", "Save Changes"],
      ["prof_saved", "Profile box: message after saving", "Your profile has been updated."],
      ["login_link", "RAS Mains page: login link for visitors", "Login / Create Profile"]]],
    ["Normalization Survey (top bar on the home page)", [
      ["norm_bar", "Top bar text", "CET 12th Level 2026: नॉर्मलाइजेशन से आपके नंबर बढ़ेंगे या घटेंगे?"],
      ["norm_bar_btn", "Top bar button", "अभी जानें"]]],
    ["Answer Key / Paper Download (top bar and page)", [
      ["paper_bar", "Top bar text on the home page", "CET Answer Key 2026: सभी 144 पेपर कोड की Answer Key उपलब्ध"],
      ["paper_bar_btn", "Top bar button", "Answer Key देखें"],
      ["paper_tag", "Page: line under the institute name", "राजस्थान की प्रतियोगी परीक्षाओं की तैयारी का साथी"],
      ["paper_title", "Page: main heading", "CET ANSWER KEY 2026"],
      ["paper_gold", "Page: yellow line", "सभी 144 पेपर कोड की Answer Key"],
      ["paper_sub", "Page: line under the yellow line", "अपनी Answer Key बिल्कुल FREE देखें"],
      ["paper_stats", "Page: three numbers (one per line: number|label)", "8 लाख+|YouTube Subscribers\n30 लाख+|Social Media Reach\n144|Paper Codes", true],
      ["paper_form_title", "Page: form heading", "अपनी जानकारी भरें"],
      ["paper_ph_name", "Page: name box", "Student Name"],
      ["paper_ph_roll", "Page: roll number box", "Roll Number"],
      ["paper_ph_phone", "Page: mobile number box", "Mobile Number"],
      ["paper_ph_city", "Page: city box", "City"],
      ["paper_code", "Page: paper code list", "Select Question Paper Code"],
      ["paper_shift_title", "Heading above the exam shift cards", "Your exam shift"],
      ["paper_code_tag", "Small label under the code on each card", "paper code"],
      ["paper_sym", "Line above the symbols (after a card is selected)", "Select the symbol printed on your question paper"],
      ["paper_btn", "Page: main button", "अपनी ANSWER KEY देखें"],
      ["paper_share_btn", "Page: share button (under the main button)", "दोस्तों के साथ Share करें"],
      ["paper_share_msg", "Page: message sent with the link when a student shares", "CET Answer Key 2026: अपने पेपर कोड की Answer Key बिल्कुल FREE देखें 👇", true],
      ["paper_note", "Page: line under the button", "Free Access | Expert-Prepared Answer Keys"],
      ["paper_next", "Page: heading above Video Courses / Test Series / Books", "Quality Education के साथ करें अगली परीक्षा की तैयारी"],
      ["paper_tile1", "Page: first box (opens all Video Courses)", "Video Courses"],
      ["paper_tile2", "Page: second box (opens all Test Series)", "Test Series"],
      ["paper_tile3", "Page: third box (opens all Books)", "Books"],
      ["paper_app_btn", "Page: green app button", "Download Quality Education App"],
      ["paper_off", "Page: message when this option is disabled", "Answer Key अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद देखें।"]]],
    ["App Download section", [
      ["app_eyebrow", "Small heading", "Learning On Every Device"],
      ["app_title", "Main heading", "Download Quality Education App"],
      ["app1_t", "App 1 name", "Android App"],
      ["app1_d", "App 1 description", "Best for mobile learning, live classes, recorded videos, PDFs and mock tests."],
      ["app1_btn", "App 1 button", "Get it on Play Store"],
      ["app2_t", "App 2 name", "iOS App"],
      ["app2_d", "App 2 description", "For iPhone and iPad students with smooth course access and test series support."],
      ["app2_btn", "App 2 button", "Download on App Store"],
      ["app3_t", "App 3 name", "Windows App"],
      ["app3_d", "App 3 description", "Large screen learning experience for live classes, recorded lectures and study material."],
      ["app3_btn", "App 3 button", "Download for Windows"],
      ["app_ask", "Button when no link is set", "Ask for link"],
      ["help_title", "Help bar text", "Need Help Installing?"]]],
    ["Contact and Enquiry Form", [
      ["contact_title", "Main heading", "Start Your Preparation Today"],
      ["contact_sub", "Text under the heading", "Contact us for courses, books, test series or technical support."],
      ["c_call", "Phone box label", "Call / WhatsApp"],
      ["c_email", "Email box label", "Support Email"],
      ["c_office", "Address box label", "Offices"],
      ["form_title", "Form heading", "Student Enquiry"],
      ["form_sub", "Form description", "Fill in the form and our team will call you back."],
      ["f_name", "Form: Name", "Name"],
      ["f_phone", "Form: Mobile", "Mobile Number"],
      ["f_exam", "Form: Exam", "Exam"],
      ["f_interest", "Form: Interested In", "Interested In"],
      ["f_city", "Form: City", "City / District"],
      ["f_msg", "Form: Message", "Message (optional)"],
      ["form_btn", "Form button", "Send Enquiry"]]],
    ["Footer", [
      ["foot_copy", "Copyright text", "Quality Education. All rights reserved."]]]
  ];
  Q.TEXT = {};
  Q.TEXTS.forEach(function (g) { g[1].forEach(function (f) { Q.TEXT[f[0]] = f[2]; }); });
})();

// ---------- Video ke link se jaankari: kahan ki hai, embed link, thumbnail ----------
(function () {
  var Q = window.QE;
  Q.videoInfo = function (url) {
    url = String(url || "").trim();
    var m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/i);
    if (m) return { type: "yt", embed: "https://www.youtube.com/embed/" + m[1], thumb: "https://i.ytimg.com/vi/" + m[1] + "/hqdefault.jpg" };
    var embed = Q.embedUrl(url);
    return embed ? { type: "ig", embed: embed, thumb: "" } : null;
  };
})();

// ---------- PDF ke section (Resources). Naam Website Text se aate hain. ----------
(function () {
  var Q = window.QE;
  // [link mein aane wala naam, Website Text ki key jisse section ka naam aata hai]
  Q.DOC_CATS = [["current", "res_main_t"], ["syllabus", "res1"], ["papers", "res2"], ["vacancy", "res3"], ["strategy", "res4"]];
})();

// Files kept in the storage of the website (PDFs and pictures linked from any page) open in the viewer page view.html,
// so neither the link nor the address bar shows the storage server.
(function () {
  var Q = window.QE;
  if (!Q || !Q.url || /view(\.html)?$/.test(location.pathname)) return;
  var base = String(Q.url).replace(/\/+$/, "") + "/storage/v1/object/public/";
  function fix(a) {
    var h = a.getAttribute("href");
    if (!h || h.indexOf(base) !== 0) return;
    a.setAttribute("data-qe-file", h);
    a.setAttribute("href", "view");
    a.removeAttribute("download");
    // Same tab: the viewer reads the file name from this tab, and its Back button returns here.
    a.removeAttribute("target");
  }
  function scan(root) {
    if (root.nodeType !== 1) return;
    if (root.tagName === "A") fix(root);
    var list = root.querySelectorAll ? root.querySelectorAll('a[href^="' + base + '"]') : [];
    for (var i = 0; i < list.length; i++) fix(list[i]);
  }
  function begin() {
    scan(document.body);
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        if (m.type === "attributes") fix(m.target);
        else for (var i = 0; i < m.addedNodes.length; i++) scan(m.addedNodes[i]);
      });
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["href"] });
  }
  if (document.body) begin(); else document.addEventListener("DOMContentLoaded", begin);
  // The file to show is handed to the viewer just before the link is followed.
  ["click", "auxclick"].forEach(function (name) {
    document.addEventListener(name, function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a[data-qe-file]") : null;
      if (!a) return;
      try { sessionStorage.setItem("qe-view", JSON.stringify({ u: a.getAttribute("data-qe-file") })); }
      catch (err) { e.preventDefault(); }
    }, true);
  });
})();
