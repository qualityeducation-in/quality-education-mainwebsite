// Student login helpers and the login / create-profile form, shared by login.html, ras-mains.html and admin.html.
// Students sign in through Supabase Auth with the id s<mobile>@qualityeducation.in and their own password.
// No email is ever sent; the address is only a login id built from the mobile number.
(function () {
  // Student pages always run on the main domain: logins are kept per address, and online payments are
  // accepted only from the registered website. (The admin page is left where it is.)
  if (/\.onrender\.com$/i.test(location.hostname) && !/admin\.html$/i.test(location.pathname)) {
    location.replace("https://qualityeducation.in" + location.pathname + location.search + location.hash);
    return;
  }
  var Q = window.QE;
  // A separate client with its own storage key: the student login and the admin login (admin.html) are kept
  // apart, so both can stay logged in in the same browser.
  var sb = Q.configured && window.supabase
    ? window.supabase.createClient(Q.url, Q.key, { auth: { storageKey: "qe-student-auth" } }) : null;
  var RE = /^s([6-9]\d{9})@qualityeducation\.in$/;
  var $ = function (id) { return document.getElementById(id); };

  var AV_M = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="#DCE6FF"/><path d="M7 66c1-16 11-24.500 25-24.500S56 50 57 66z" fill="#1F3A8A"/><path d="M27 36h10v7a5 5 0 0 1-10 0z" fill="#E3AE86"/><circle cx="32" cy="27" r="11.500" fill="#F4C9A3"/><path d="M20.200 27.500C18.800 17.500 25 11.500 32.500 11.500c7.500 0 13 5.500 11.300 15.500-2.300-4.500-5.300-6.500-9.800-6.500-5.500 0-9.800 2.500-13.800 7z" fill="#262A3B"/></svg>';
  var AV_F = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="#FFE3EC"/><path d="M16 31c0-13 7-20 16-20s16 7 16 20v21H16z" fill="#3B2A2E"/><path d="M7 66c1-16 11-24.500 25-24.500S56 50 57 66z" fill="#D9416B"/><path d="M27 37h10v6.500a5 5 0 0 1-10 0z" fill="#E3AE86"/><circle cx="32" cy="28" r="11" fill="#F4C9A3"/><path d="M20.800 29c-.800-9 4.700-14 11.200-14 6.500 0 12 5 11.200 14-3-4-6.500-6-11.200-6-4.700 0-8.200 2-11.200 6z" fill="#3B2A2E"/></svg>';
  var AV_N = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="#E6E9F2"/><path d="M7 66c1-16 11-24.500 25-24.500S56 50 57 66z" fill="#5B6478"/><circle cx="32" cy="27" r="11.500" fill="#5B6478"/></svg>';

  var stu = Q.stu = {
    sb: sb,
    CATEGORIES: ["GEN", "OBC", "EWS", "SC", "ST", "PH"],
    GENDERS: ["Male", "Female", "Other"],
    STATES: ["Rajasthan", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh",
      "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Sikkim",
      "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh",
      "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"],
    // Districts of every state and union territory (names separated by ", "). "Other" is added at the end of every list.
    DISTRICTS: {
      "Rajasthan": "Ajmer, Alwar, Balotra, Banswara, Baran, Barmer, Beawar, Bharatpur, Bhilwara, Bikaner, Bundi, Chittorgarh, Churu, Dausa, Deeg, Dholpur, Didwana-Kuchaman, Dungarpur, Hanumangarh, Jaipur, Jaisalmer, Jalore, Jhalawar, Jhunjhunu, Jodhpur, Karauli, Khairthal-Tijara, Kota, Kotputli-Behror, Nagaur, Pali, Phalodi, Pratapgarh, Rajsamand, Salumbar, Sawai Madhopur, Sikar, Sirohi, Sri Ganganagar, Tonk, Udaipur",
      "Andhra Pradesh": "Alluri Sitharama Raju, Anakapalli, Ananthapuramu, Annamayya, Bapatla, Chittoor, Dr. B.R. Ambedkar Konaseema, East Godavari, Eluru, Guntur, Kakinada, Krishna, Kurnool, Nandyal, NTR, Palnadu, Parvathipuram Manyam, Prakasam, Sri Potti Sriramulu Nellore, Sri Sathya Sai, Srikakulam, Tirupati, Visakhapatnam, Vizianagaram, West Godavari, YSR Kadapa",
      "Arunachal Pradesh": "Anjaw, Bichom, Changlang, Dibang Valley, East Kameng, East Siang, Itanagar Capital Complex, Kamle, Keyi Panyor, Kra Daadi, Kurung Kumey, Leparada, Lohit, Longding, Lower Dibang Valley, Lower Siang, Lower Subansiri, Namsai, Pakke-Kessang, Papum Pare, Shi Yomi, Siang, Tawang, Tirap, Upper Siang, Upper Subansiri, West Kameng, West Siang",
      "Assam": "Bajali, Baksa, Barpeta, Biswanath, Bongaigaon, Cachar, Charaideo, Chirang, Darrang, Dhemaji, Dhubri, Dibrugarh, Dima Hasao, Goalpara, Golaghat, Hailakandi, Hojai, Jorhat, Kamrup, Kamrup Metropolitan, Karbi Anglong, Kokrajhar, Lakhimpur, Majuli, Morigaon, Nagaon, Nalbari, Sivasagar, Sonitpur, South Salmara-Mankachar, Sribhumi (Karimganj), Tamulpur, Tinsukia, Udalguri, West Karbi Anglong",
      "Bihar": "Araria, Arwal, Aurangabad, Banka, Begusarai, Bhagalpur, Bhojpur, Buxar, Darbhanga, East Champaran, Gaya, Gopalganj, Jamui, Jehanabad, Kaimur, Katihar, Khagaria, Kishanganj, Lakhisarai, Madhepura, Madhubani, Munger, Muzaffarpur, Nalanda, Nawada, Patna, Purnia, Rohtas, Saharsa, Samastipur, Saran, Sheikhpura, Sheohar, Sitamarhi, Siwan, Supaul, Vaishali, West Champaran",
      "Chhattisgarh": "Balod, Baloda Bazar, Balrampur, Bastar, Bemetara, Bijapur, Bilaspur, Dantewada, Dhamtari, Durg, Gariaband, Gaurela-Pendra-Marwahi, Janjgir-Champa, Jashpur, Kabirdham, Kanker, Khairagarh-Chhuikhadan-Gandai, Kondagaon, Korba, Koriya, Mahasamund, Manendragarh-Chirmiri-Bharatpur, Mohla-Manpur-Ambagarh Chowki, Mungeli, Narayanpur, Raigarh, Raipur, Rajnandgaon, Sakti, Sarangarh-Bilaigarh, Sukma, Surajpur, Surguja",
      "Goa": "North Goa, South Goa",
      "Gujarat": "Ahmedabad, Amreli, Anand, Aravalli, Banaskantha, Bharuch, Bhavnagar, Botad, Chhota Udaipur, Dahod, Dang, Devbhumi Dwarka, Gandhinagar, Gir Somnath, Jamnagar, Junagadh, Kheda, Kutch, Mahisagar, Mehsana, Morbi, Narmada, Navsari, Panchmahal, Patan, Porbandar, Rajkot, Sabarkantha, Surat, Surendranagar, Tapi, Vadodara, Valsad, Vav-Tharad",
      "Haryana": "Ambala, Bhiwani, Charkhi Dadri, Faridabad, Fatehabad, Gurugram, Hansi, Hisar, Jhajjar, Jind, Kaithal, Karnal, Kurukshetra, Mahendragarh, Nuh, Palwal, Panchkula, Panipat, Rewari, Rohtak, Sirsa, Sonipat, Yamunanagar",
      "Himachal Pradesh": "Bilaspur, Chamba, Hamirpur, Kangra, Kinnaur, Kullu, Lahaul and Spiti, Mandi, Shimla, Sirmaur, Solan, Una",
      "Jharkhand": "Bokaro, Chatra, Deoghar, Dhanbad, Dumka, East Singhbhum, Garhwa, Giridih, Godda, Gumla, Hazaribagh, Jamtara, Khunti, Koderma, Latehar, Lohardaga, Pakur, Palamu, Ramgarh, Ranchi, Sahibganj, Seraikela-Kharsawan, Simdega, West Singhbhum",
      "Karnataka": "Bagalkot, Ballari, Belagavi, Bengaluru Rural, Bengaluru South (Ramanagara), Bengaluru Urban, Bidar, Chamarajanagar, Chikkaballapur, Chikkamagaluru, Chitradurga, Dakshina Kannada, Davanagere, Dharwad, Gadag, Hassan, Haveri, Kalaburagi, Kodagu, Kolar, Koppal, Mandya, Mysuru, Raichur, Shivamogga, Tumakuru, Udupi, Uttara Kannada, Vijayanagara, Vijayapura, Yadgir",
      "Kerala": "Alappuzha, Ernakulam, Idukki, Kannur, Kasaragod, Kollam, Kottayam, Kozhikode, Malappuram, Palakkad, Pathanamthitta, Thiruvananthapuram, Thrissur, Wayanad",
      "Madhya Pradesh": "Agar Malwa, Alirajpur, Anuppur, Ashoknagar, Balaghat, Barwani, Betul, Bhind, Bhopal, Burhanpur, Chhatarpur, Chhindwara, Damoh, Datia, Dewas, Dhar, Dindori, Guna, Gwalior, Harda, Indore, Jabalpur, Jhabua, Katni, Khandwa, Khargone, Maihar, Mandla, Mandsaur, Mauganj, Morena, Narmadapuram, Narsinghpur, Neemuch, Niwari, Pandhurna, Panna, Raisen, Rajgarh, Ratlam, Rewa, Sagar, Satna, Sehore, Seoni, Shahdol, Shajapur, Sheopur, Shivpuri, Sidhi, Singrauli, Tikamgarh, Ujjain, Umaria, Vidisha",
      "Maharashtra": "Ahilyanagar (Ahmednagar), Akola, Amravati, Beed, Bhandara, Buldhana, Chandrapur, Chhatrapati Sambhajinagar (Aurangabad), Dharashiv (Osmanabad), Dhule, Gadchiroli, Gondia, Hingoli, Jalgaon, Jalna, Kolhapur, Latur, Mumbai City, Mumbai Suburban, Nagpur, Nanded, Nandurbar, Nashik, Palghar, Parbhani, Pune, Raigad, Ratnagiri, Sangli, Satara, Sindhudurg, Solapur, Thane, Wardha, Washim, Yavatmal",
      "Manipur": "Bishnupur, Chandel, Churachandpur, Imphal East, Imphal West, Jiribam, Kakching, Kamjong, Kangpokpi, Noney, Pherzawl, Senapati, Tamenglong, Tengnoupal, Thoubal, Ukhrul",
      "Meghalaya": "East Garo Hills, East Jaintia Hills, East Khasi Hills, Eastern West Khasi Hills, North Garo Hills, Ri-Bhoi, South Garo Hills, South West Garo Hills, South West Khasi Hills, West Garo Hills, West Jaintia Hills, West Khasi Hills",
      "Mizoram": "Aizawl, Champhai, Hnahthial, Khawzawl, Kolasib, Lawngtlai, Lunglei, Mamit, Saitual, Serchhip, Siaha",
      "Nagaland": "Chumoukedima, Dimapur, Kiphire, Kohima, Longleng, Meluri, Mokokchung, Mon, Niuland, Noklak, Peren, Phek, Shamator, Tseminyu, Tuensang, Wokha, Zunheboto",
      "Odisha": "Angul, Balangir, Balasore, Bargarh, Bhadrak, Boudh, Cuttack, Deogarh, Dhenkanal, Gajapati, Ganjam, Jagatsinghpur, Jajpur, Jharsuguda, Kalahandi, Kandhamal, Kendrapara, Kendujhar, Khordha, Koraput, Malkangiri, Mayurbhanj, Nabarangpur, Nayagarh, Nuapada, Puri, Rayagada, Sambalpur, Subarnapur, Sundargarh",
      "Punjab": "Amritsar, Barnala, Bathinda, Faridkot, Fatehgarh Sahib, Fazilka, Ferozepur, Gurdaspur, Hoshiarpur, Jalandhar, Kapurthala, Ludhiana, Malerkotla, Mansa, Moga, Pathankot, Patiala, Rupnagar, Sahibzada Ajit Singh Nagar (Mohali), Sangrur, Shaheed Bhagat Singh Nagar, Sri Muktsar Sahib, Tarn Taran",
      "Sikkim": "Gangtok, Gyalshing, Mangan, Namchi, Pakyong, Soreng",
      "Tamil Nadu": "Ariyalur, Chengalpattu, Chennai, Coimbatore, Cuddalore, Dharmapuri, Dindigul, Erode, Kallakurichi, Kancheepuram, Kanniyakumari, Karur, Krishnagiri, Madurai, Mayiladuthurai, Nagapattinam, Namakkal, Nilgiris, Perambalur, Pudukkottai, Ramanathapuram, Ranipet, Salem, Sivaganga, Tenkasi, Thanjavur, Theni, Thoothukudi, Tiruchirappalli, Tirunelveli, Tirupathur, Tiruppur, Tiruvallur, Tiruvannamalai, Tiruvarur, Vellore, Viluppuram, Virudhunagar",
      "Telangana": "Adilabad, Bhadradri Kothagudem, Hanumakonda, Hyderabad, Jagtial, Jangaon, Jayashankar Bhupalpally, Jogulamba Gadwal, Kamareddy, Karimnagar, Khammam, Kumuram Bheem Asifabad, Mahabubabad, Mahabubnagar, Mancherial, Medak, Medchal-Malkajgiri, Mulugu, Nagarkurnool, Nalgonda, Narayanpet, Nirmal, Nizamabad, Peddapalli, Rajanna Sircilla, Rangareddy, Sangareddy, Siddipet, Suryapet, Vikarabad, Wanaparthy, Warangal, Yadadri Bhuvanagiri",
      "Tripura": "Dhalai, Gomati, Khowai, North Tripura, Sepahijala, South Tripura, Unakoti, West Tripura",
      "Uttar Pradesh": "Agra, Aligarh, Ambedkar Nagar, Amethi, Amroha, Auraiya, Ayodhya, Azamgarh, Baghpat, Bahraich, Ballia, Balrampur, Banda, Barabanki, Bareilly, Basti, Bhadohi, Bijnor, Budaun, Bulandshahr, Chandauli, Chitrakoot, Deoria, Etah, Etawah, Farrukhabad, Fatehpur, Firozabad, Gautam Buddha Nagar, Ghaziabad, Ghazipur, Gonda, Gorakhpur, Hamirpur, Hapur, Hardoi, Hathras, Jalaun, Jaunpur, Jhansi, Kannauj, Kanpur Dehat, Kanpur Nagar, Kasganj, Kaushambi, Kushinagar, Lakhimpur Kheri, Lalitpur, Lucknow, Maharajganj, Mahoba, Mainpuri, Mathura, Mau, Meerut, Mirzapur, Moradabad, Muzaffarnagar, Pilibhit, Pratapgarh, Prayagraj, Raebareli, Rampur, Saharanpur, Sambhal, Sant Kabir Nagar, Shahjahanpur, Shamli, Shravasti, Siddharthnagar, Sitapur, Sonbhadra, Sultanpur, Unnao, Varanasi",
      "Uttarakhand": "Almora, Bageshwar, Chamoli, Champawat, Dehradun, Haridwar, Nainital, Pauri Garhwal, Pithoragarh, Rudraprayag, Tehri Garhwal, Udham Singh Nagar, Uttarkashi",
      "West Bengal": "Alipurduar, Bankura, Birbhum, Cooch Behar, Dakshin Dinajpur, Darjeeling, Hooghly, Howrah, Jalpaiguri, Jhargram, Kalimpong, Kolkata, Malda, Murshidabad, Nadia, North 24 Parganas, Paschim Bardhaman, Paschim Medinipur, Purba Bardhaman, Purba Medinipur, Purulia, South 24 Parganas, Uttar Dinajpur",
      "Andaman and Nicobar Islands": "Nicobar, North and Middle Andaman, South Andaman",
      "Chandigarh": "Chandigarh",
      "Dadra and Nagar Haveli and Daman and Diu": "Dadra and Nagar Haveli, Daman, Diu",
      "Delhi": "Central Delhi, East Delhi, New Delhi, North Delhi, North East Delhi, North West Delhi, Shahdara, South Delhi, South East Delhi, South West Delhi, West Delhi",
      "Jammu and Kashmir": "Anantnag, Bandipora, Baramulla, Budgam, Doda, Ganderbal, Jammu, Kathua, Kishtwar, Kulgam, Kupwara, Poonch, Pulwama, Rajouri, Ramban, Reasi, Samba, Shopian, Srinagar, Udhampur",
      "Ladakh": "Kargil, Leh",
      "Lakshadweep": "Lakshadweep",
      "Puducherry": "Karaikal, Mahe, Puducherry, Yanam"
    },
    // Options of the district list for a state. A value saved earlier that is not in the list is kept as an extra option.
    districtOptions: function (state, chosen) {
      var list = String(stu.DISTRICTS[state] || "").split(", ").filter(Boolean);
      if (chosen && chosen !== "Other" && list.indexOf(chosen) < 0) list.unshift(chosen);
      return stu.options(list.concat(["Other"]), "Select", chosen);
    },
    // Keeps a district list in step with its state list.
    linkDistrict: function (stateId, distId) {
      var st = $(stateId), di = $(distId);
      if (st && di) st.addEventListener("change", function () { di.innerHTML = stu.districtOptions(st.value, ""); });
    },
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
        return stu.fromUser(r.data && r.data.session && r.data.session.user);
      }).catch(function () { return null; });
    },
    profileArgs: function (p) {
      return { p_name: p.name, p_email: p.email, p_father: p.father, p_category: p.category, p_gender: p.gender, p_state: p.state, p_city: p.city };
    },
    // Saves the profile row from the fields collected at sign-up (also kept in the login's metadata).
    saveProfile: function (p, client) { return (client || sb).rpc("student_profile_save", stu.profileArgs(p)); },
    logout: function () { return sb.auth.signOut({ scope: "local" }).catch(function () {}); },

    // Profile picture drawn for the gender saved in the profile (same pictures as the feedback cards on the home page).
    avatar: function (gender) { return gender === "Female" ? AV_F : gender === "Male" ? AV_M : AV_N; },
    // Full profile of the logged-in student (null when it cannot be read).
    profile: function () {
      return sb.rpc("student_me").then(function (r) { return r.error ? null : r.data; }).catch(function () { return null; });
    },
    // Opens the profile box. The student can change every detail except the mobile number and the Mail ID.
    // onSaved(profile) is called after a successful save.
    openProfile: function (onSaved) {
      var T = Q.T || function () { return ""; }, t = function (k, d) { return T(k) || d; };
      var d = $("stu-prof");
      if (!d) {
        d = document.createElement("dialog");
        d.id = "stu-prof"; d.className = "lg-pop"; d.setAttribute("aria-labelledby", "pf-title");
        document.body.appendChild(d);
        d.addEventListener("click", function (e) { if (e.target === d || e.target.closest("[data-pf-close]")) d.close(); });
      }
      var say = function (text, ok) { var m = $("pf-msg"); if (m) { m.textContent = text || ""; m.style.color = ok ? "#0B6B3A" : "#B42318"; } };
      d.innerHTML = '<div class="lg-pop-head"><h3 id="pf-title">' + Q.esc(t("prof_title", "My Profile")) + '</h3><button type="button" class="x" aria-label="Close" data-pf-close>✕</button></div>'
        + '<p class="lg-sub" id="pf-load">' + Q.esc(t("prof_loading", "Loading your details…")) + "</p>";
      if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute("open", "");
      stu.profile().then(function (p) {
        if (!p) { $("pf-load").textContent = t("prof_fail", "Your details could not be loaded. Please try again."); return; }
        var L = function (k, def) { return Q.esc(t(k, def)); };
        d.innerHTML = '<div class="lg-pop-head"><h3 id="pf-title">' + L("prof_title", "My Profile") + '</h3><button type="button" class="x" aria-label="Close" data-pf-close>✕</button></div>'
          + '<div class="pf-top"><span class="pf-pic" id="pf-pic">' + stu.avatar(p.gender) + '</span><span><b id="pf-name">' + Q.esc(p.name || "") + "</b><small>" + Q.esc(p.phone || "") + "</small></span></div>"
          + '<form id="pf-form" class="lg-form" novalidate>'
          + '<div class="lg-two"><label><span>' + L("login_name", "Full name") + '</span><input id="pf-n" type="text" maxlength="80" required value="' + Q.esc(p.name || "") + '"></label>'
          + '<label><span>' + L("login_father", "Father's name") + '</span><input id="pf-f" type="text" maxlength="80" required value="' + Q.esc(p.father || "") + '"></label></div>'
          + '<div class="lg-two"><label><span>' + L("login_category", "Category") + '</span><select id="pf-c" required>' + stu.options(stu.CATEGORIES, "Select", p.category) + "</select></label>"
          + '<label><span>' + L("login_gender", "Gender") + '</span><select id="pf-g" required>' + stu.options(stu.GENDERS, "Select", p.gender) + "</select></label></div>"
          + '<div class="lg-two"><label><span>' + L("login_state", "State") + '</span><select id="pf-s" required>' + stu.options(stu.STATES, "Select", p.state) + "</select></label>"
          + '<label><span>' + L("login_city", "District") + '</span><select id="pf-ci" required>' + stu.districtOptions(p.state, p.city) + "</select></label></div>"
          + '<label><span>' + L("prof_phone", "Mobile number") + '</span><input type="text" class="pf-lock" value="' + Q.esc(p.phone || "") + '" readonly aria-describedby="pf-note"></label>'
          + '<label><span>' + L("login_email", "Mail ID") + '</span><input type="text" class="pf-lock" value="' + Q.esc(p.email || "") + '" readonly aria-describedby="pf-note"></label>'
          + '<p class="pf-note" id="pf-note">' + L("prof_note", "The mobile number and the Mail ID cannot be changed here. To change them, please contact our team.") + "</p>"
          + '<button class="btn" type="submit" id="pf-save">' + L("prof_save", "Save Changes") + '</button><p class="msg" id="pf-msg" role="status"></p></form>';
        stu.linkDistrict("pf-s", "pf-ci");
        $("pf-g").addEventListener("change", function () { $("pf-pic").innerHTML = stu.avatar($("pf-g").value); });
        $("pf-form").addEventListener("submit", function (e) {
          e.preventDefault();
          var val = function (id) { return $(id).value.replace(/\s+/g, " ").trim(); }, btn = $("pf-save");
          var n = { name: val("pf-n"), father: val("pf-f"), category: $("pf-c").value, gender: $("pf-g").value, state: $("pf-s").value, city: val("pf-ci") };
          var bad = n.name.length < 2 ? ["pf-n", "Enter the full name."] : n.father.length < 2 ? ["pf-f", "Enter the father's name."] : !n.category ? ["pf-c", "Select the category."]
            : !n.gender ? ["pf-g", "Select the gender."] : !n.state ? ["pf-s", "Select the state."] : n.city.length < 2 ? ["pf-ci", "Select the district."] : null;
          if (bad) { $(bad[0]).focus(); return say(bad[1]); }
          btn.classList.add("busy"); btn.disabled = true; say("");
          var end = function () { btn.classList.remove("busy"); btn.disabled = false; };
          sb.rpc("student_profile_update", { p_name: n.name, p_father: n.father, p_category: n.category, p_gender: n.gender, p_state: n.state, p_city: n.city }).then(function (r) {
            end();
            if (r.error) {
              return say(/student_profile_update|schema cache|does not exist/i.test(r.error.message || "") ? t("prof_setup", "Profile editing is being set up. Please try again in a little while.") : stu.errText(r.error, "Your details could not be saved. Please try again."));
            }
            $("pf-name").textContent = n.name;
            say(t("prof_saved", "Your profile has been updated."), true);
            // Refresh the name kept with the login so that every page shows the new name.
            try { if (sb.auth.refreshSession) sb.auth.refreshSession().catch(function () {}); } catch (err) {}
            if (onSaved) onSaved(Object.assign({}, p, n));
          }).catch(function (err) { end(); say(stu.errText(err, "Your details could not be saved. Please try again.")); });
        });
      });
    },


    // Checks the profile fields. Returns null when all are fine, else [fieldKey, message].
    checkProfile: function (p, pass) {
      if (p.name.length < 2) return ["name", "Enter the full name."];
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email)) return ["email", "Enter a valid Mail ID (for example name@gmail.com)."];
      if (!p.phone) return ["phone", "Enter a valid 10-digit mobile number."];
      if (p.father.length < 2) return ["father", "Enter the father's name."];
      if (!p.category) return ["category", "Select the category."];
      if (!p.gender) return ["gender", "Select the gender."];
      if (!p.state) return ["state", "Select the state."];
      if (p.city.length < 2) return ["city", "Select the district."];
      if (pass.length < 6) return ["pass", "The password must have at least 6 characters."];
      return null;
    },

    // Turns a Supabase error into a message for the screen. The exact reason from the server is always
    // added at the end, so a setup problem can be found from a screenshot.
    errText: function (e, fallback) {
      var raw = String((e && (e.message || e.error_description || e.code)) || "").trim();
      var text = fallback || "This could not be completed. Please try again.";
      if (/failed to fetch|networkerror|load failed/i.test(raw)) return "No internet connection. Please check your network and try again.";
      if (/rate limit|too many/i.test(raw) || (e && e.status === 429)) text = "Too many attempts. Please wait a few minutes and try again.";
      else if (/not authorized|confirmation (e)?mail|sending.*mail/i.test(raw)) text = "New profiles cannot be created right now. Please contact us.";
      else if (/signups? (are )?(not allowed|disabled)|provider is disabled|logins are disabled/i.test(raw)) text = "New profiles are turned off right now. Please contact us.";
      else if (/password/i.test(raw)) text = "Please choose a different password (at least 6 characters).";
      else if (/INVALID_|NOT_STUDENT/.test(raw)) text = "Some details were not accepted. Please check the form and try again.";
      return raw ? text + " (Reason: " + raw + ")" : text;
    },

    options: function (list, first, chosen) {
      return (first ? '<option value="">' + Q.esc(first) + "</option>" : "")
        + list.map(function (v) { return "<option" + (v === chosen ? " selected" : "") + ">" + Q.esc(v) + "</option>"; }).join("");
    },

    // The login / create-profile form. The same markup is used on login.html and inside the popup on ras-mains.html.
    formHtml: function () {
      return '<div class="lg-tabs" id="lg-tabs" role="tablist">'
        + '<button type="button" id="lg-tab-in" class="on" data-mode="in" data-t="login_tab_in">Login</button>'
        + '<button type="button" id="lg-tab-up" data-mode="up" data-t="login_tab_up">Create New Profile</button></div>'
        + '<div id="lg-in"><form id="in-form" class="lg-form" novalidate>'
        + '<label><span data-t="login_phone">Mobile number (10 digits)</span><input id="in-phone" type="tel" inputmode="numeric" autocomplete="username" maxlength="16" required></label>'
        + '<label><span data-t="login_pass">Password</span><span class="lg-pass"><input id="in-pass" type="password" autocomplete="current-password" maxlength="72" required><button type="button" data-eye="in-pass">Show</button></span></label>'
        + '<button class="btn" type="submit" id="in-btn" data-t="login_btn_in">Login</button><p class="msg" id="in-msg" role="alert"></p></form>'
        + '<p class="lg-links"><a href="#new" data-mode="up" data-t="login_to_up">New here? Create a new profile</a><a href="#" id="lg-forgot" data-t="login_forgot">Forgot password?</a></p>'
        + '<div class="lg-forgot" id="lg-forgot-box" hidden><p data-t="login_forgot_text">Call us from your registered mobile number and we will set a new password for you.</p><a class="btn sm line" id="lg-call" hidden></a></div></div>'
        + '<div id="lg-up" hidden><form id="up-form" class="lg-form" novalidate>'
        + '<div class="lg-two"><label><span data-t="login_name">Full name</span><input id="up-name" type="text" autocomplete="name" maxlength="80" required></label>'
        + '<label><span data-t="login_father">Father\'s name</span><input id="up-father" type="text" autocomplete="off" maxlength="80" required></label></div>'
        + '<label><span data-t="login_phone">Mobile number (10 digits)</span><input id="up-phone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="16" required></label>'
        + '<label><span data-t="login_email">Mail ID</span><input id="up-email" type="email" inputmode="email" autocomplete="email" maxlength="120" required></label>'
        + '<div class="lg-two"><label><span data-t="login_category">Category</span><select id="up-category" required>' + stu.options(stu.CATEGORIES, "Select") + "</select></label>"
        + '<label><span data-t="login_gender">Gender</span><select id="up-gender" required>' + stu.options(stu.GENDERS, "Select") + "</select></label></div>"
        + '<div class="lg-two"><label><span data-t="login_state">State</span><select id="up-state" autocomplete="address-level1" required>' + stu.options(stu.STATES, "", "Rajasthan") + "</select></label>"
        + '<label><span data-t="login_city">District</span><select id="up-city" required>' + stu.districtOptions("Rajasthan", "") + "</select></label></div>"
        + '<label><span data-t="login_pass_new">Set password (at least 6 characters)</span><span class="lg-pass"><input id="up-pass" type="password" autocomplete="new-password" minlength="6" maxlength="72" required><button type="button" data-eye="up-pass">Show</button></span></label>'
        + '<button class="btn" type="submit" id="up-btn" data-t="login_btn_up">Create Profile</button><p class="msg" id="up-msg" role="alert"></p></form>'
        + '<p class="lg-links"><a href="#" data-mode="in" data-t="login_to_in">Already have a profile? Login</a></p></div>';
    },

    // Puts the form into `holder` and wires it up. opts.onDone(student) is called after a successful login
    // or after a new profile is created. Returns { show(mode) } where mode is "in" or "up".
    mountForm: function (holder, opts) {
      holder.innerHTML = stu.formHtml();
      Q.applyTexts();
      function say(id, text) { var m = $(id); m.textContent = text || ""; m.className = "msg err"; }
      function busy(btn, on) { btn.disabled = on; btn.classList.toggle("busy", on); }
      function show(mode) {
        $("lg-in").hidden = mode !== "in"; $("lg-up").hidden = mode !== "up";
        $("lg-tab-in").classList.toggle("on", mode === "in"); $("lg-tab-up").classList.toggle("on", mode === "up");
        say("in-msg", ""); say("up-msg", "");
        var first = mode === "in" ? $("in-phone") : $("up-name");
        if (window.matchMedia("(min-width:700px)").matches) first.focus();
      }
      function done(user) { if (Q.ad) Q.ad.claim(); opts.onDone(stu.fromUser(user)); }
      // Make sure the profile row exists (it is created at sign-up; this repairs it if that call was interrupted).
      function ensureProfile(user) {
        var md = (user && user.user_metadata) || {};
        return sb.rpc("student_me").then(function (r) {
          if (r.error || r.data || !md.name) return;
          return stu.saveProfile(md);
        }).catch(function () {});
      }

      holder.addEventListener("click", function (e) {
        var t = e.target.closest("[data-mode]");
        if (t) { e.preventDefault(); return show(t.dataset.mode); }
        var eye = e.target.closest("[data-eye]");
        if (eye) { var inp = $(eye.dataset.eye), on = inp.type === "password"; inp.type = on ? "text" : "password"; eye.textContent = on ? "Hide" : "Show"; return; }
        if (e.target.closest("#lg-forgot")) { e.preventDefault(); $("lg-forgot-box").hidden = !$("lg-forgot-box").hidden; }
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
            return say("in-msg", /invalid login/i.test(r.error.message || "") ? "Mobile number or password is incorrect. If you are new here, create a new profile." : stu.errText(r.error, "Login failed. Please try again."));
          }
          return ensureProfile(r.data.user).then(function () { busy(btn, false); $("in-pass").value = ""; done(r.data.user); });
        }).catch(function (err) { busy(btn, false); say("in-msg", stu.errText(err, "Login failed. Please try again.")); });
      });

      stu.linkDistrict("up-state", "up-city");
      $("up-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var val = function (id) { return $(id).value.replace(/\s+/g, " ").trim(); };
        var pass = $("up-pass").value, btn = $("up-btn");
        var p = { name: val("up-name"), email: val("up-email").toLowerCase(), phone: stu.cleanPhone($("up-phone").value), father: val("up-father"),
          category: $("up-category").value, gender: $("up-gender").value, state: $("up-state").value, city: val("up-city") };
        var bad = stu.checkProfile(p, pass);
        if (bad) { $("up-" + bad[0]).focus(); return say("up-msg", bad[1]); }
        busy(btn, true); say("up-msg", "");
        var fail = function (err, fallback) { busy(btn, false); say("up-msg", stu.errText(err, fallback)); };
        // Save the profile row, then finish. If saving fails the reason is shown; pressing the button again continues from here.
        var finish = function (user) {
          return stu.saveProfile(p).then(function (r) {
            if (r.error) return fail(r.error, "Your login was created, but the profile details could not be saved. Please press the button again.");
            busy(btn, false); $("up-pass").value = ""; if (Q.ad) Q.ad.track("CompleteRegistration", { content_name: "Student profile" }); done(user);
          });
        };
        sb.auth.signUp({ email: stu.email(p.phone), password: pass, options: { data: p } }).then(function (r) {
          if (r.error && /already registered|already exists/i.test(r.error.message || "")) {
            // Same number again: if the password matches, this is the same student finishing the profile.
            return sb.auth.signInWithPassword({ email: stu.email(p.phone), password: pass }).then(function (r2) {
              if (!r2.error) return finish(r2.data.user);
              busy(btn, false); $("in-phone").value = p.phone; show("in");
              say("in-msg", "This mobile number already has a profile. Please login with your password.");
            });
          }
          if (r.error) return fail(r.error, "The profile could not be created. Please try again.");
          if (!r.data || !r.data.session) return fail({ message: "Email confirmation is turned on in Supabase" }, "New profiles cannot be created right now. Please contact us.");
          return finish(r.data.user);
        }).catch(function (err) { fail(err, "The profile could not be created. Please try again."); });
      });

      return {
        show: show,
        // Fills the "Call us" button of the Forgot password box (needs the settings to be loaded).
        setPhone: function (phone) {
          phone = String(phone || "").replace(/\D/g, "").slice(-10);
          if (phone.length === 10) { $("lg-call").href = "tel:+91" + phone; $("lg-call").textContent = "Call " + phone; $("lg-call").hidden = false; }
        }
      };
    }
  };
})();
