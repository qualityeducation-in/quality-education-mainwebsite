// Normalization Survey page (normalization.html) ke saare shabd, upar se neeche ke kram mein.
// Har line: [naam, admin mein dikhne wala label, asli (default) text, lamba text ho to true].
// Admin > Normalization > Page Text se badle hue shabd database mein rehte hain; yahan ke shabd tab dikhte hain jab wahan kuch na badla ho.
window.NORM_TEXTS = [
  ["Top of the page", [
    ["norm_tag", "Small line under the institute name", "NR Sir · qualityeducation.in"],
    ["norm_h1", "Main heading", "CET 12th Level 2026 – नॉर्मलाइजेशन से आपके नंबर बढ़ेंगे या घटेंगे?", true],
    ["norm_sub", "Line under the heading", "अपनी शिफ्ट और प्रश्नों की गिनती भरें। हज़ारों छात्रों के डेटा से हम हर शिफ्ट का नॉर्मलाइजेशन निकालेंगे — सिर्फ़ 1 मिनट।", true]]],
  ["Form, step 1: student details", [
    ["norm_s1", "Step 1 heading", "आपकी जानकारी"],
    ["norm_name", "Name label", "पूरा नाम *"],
    ["norm_mobile", "Mobile label", "मोबाइल नंबर *"],
    ["norm_mobile_note", "Small note beside the mobile label", "(एक नंबर से एक ही एंट्री; दोबारा भरने पर पुरानी एंट्री अपडेट होगी)", true],
    ["norm_mobile_ph", "Text inside the mobile box", "10 अंकों का नंबर"],
    ["norm_district", "District label", "ज़िला"],
    ["norm_category", "Category label", "वर्ग (Category)"],
    ["norm_gender", "Gender label", "लिंग"],
    ["norm_roll", "Roll number label", "रोल नंबर"],
    ["norm_optional", "Word shown beside optional boxes", "(वैकल्पिक)"],
    ["norm_choose", "First option in the lists", "चुनें"]]],
  ["Form, step 2: exam shift", [
    ["norm_s2", "Step 2 heading", "आपकी परीक्षा शिफ्ट *"],
    ["norm_paper", "Paper code label", "पेपर कोड / सीरीज़"],
    ["norm_paper_note", "Small note beside the paper code label", "(वैकल्पिक, जैसे 56Z)"]]],
  ["Form, step 3: marks", [
    ["norm_s3", "Step 3 heading", "आंसर की से मिलान करके भरें *"],
    ["norm_s3_hint", "Marking rule under the heading", "कुल 120 प्रश्न। सही +2, गलत −⅓ (0.67), E गोला भरा = 0, कोई भी गोला नहीं भरा = −0.67", true],
    ["norm_c", "Right questions box", "✅ सही प्रश्न"],
    ["norm_w", "Wrong questions box", "❌ गलत प्रश्न"],
    ["norm_e", "Option E box", "⭕ E विकल्प भरा"],
    ["norm_b", "Nothing marked box", "⬜ कुछ नहीं भरा"],
    ["norm_b_note", "Small note beside \"nothing marked\"", "(अपने-आप)"],
    ["norm_raw", "Label above the raw marks", "आपके Raw अंक (240 में से)"],
    ["norm_att", "Label above the attempted count", "प्रयास किए"],
    ["norm_src", "Question: how were the marks worked out", "ये अंक कैसे निकाले? *"],
    ["norm_src_exact", "Choice: matched with answer key", "आंसर की से मिलान किया (सटीक)"],
    ["norm_src_approx", "Choice: estimate", "अंदाज़े से"],
    ["norm_diff", "Question: how was the paper", "आपको पेपर कैसा लगा?"],
    ["norm_d1", "Choice 1", "बहुत आसान"], ["norm_d2", "Choice 2", "आसान"], ["norm_d3", "Choice 3", "मध्यम"], ["norm_d4", "Choice 4", "कठिन"], ["norm_d5", "Choice 5", "बहुत कठिन"]]],
  ["Form: consent and button", [
    ["norm_consent", "Consent line", "मैं सहमत हूँ कि मेरी दी गई जानकारी का उपयोग केवल शिफ्ट-वार नॉर्मलाइजेशन एनालिसिस के लिए होगा। मेरा नाम/मोबाइल सार्वजनिक नहीं किया जाएगा।", true],
    ["norm_submit", "Submit button", "सबमिट करें और अपना अनुमान देखें →"],
    ["norm_saving", "Button text while saving", "सेव हो रहा है…"]]],
  ["After submitting: result", [
    ["norm_done", "Thank-you heading", "धन्यवाद! आपकी एंट्री सेव हो गई ✅"],
    ["norm_updated", "Added when an old entry was replaced", "आपकी पुरानी एंट्री अपडेट की गई"],
    ["norm_r_raw", "Label under the raw marks", "Raw अंक"],
    ["norm_r_pct", "Label under the percentile", "शिफ्ट में Percentile*"],
    ["norm_r_norm", "Label under the normalized marks", "अनुमानित Normalized*"],
    ["norm_zero", "Result line when there is almost no change", "अनुमान: आपकी शिफ्ट में नॉर्मलाइजेशन का असर लगभग शून्य है।", true],
    ["norm_up", "Result line when marks go up ({d} = marks)", "अनुमान: नॉर्मलाइजेशन से लगभग {d} अंक बढ़ सकते हैं।", true],
    ["norm_down", "Result line when marks go down ({d} = marks)", "अनुमान: नॉर्मलाइजेशन से लगभग {d} अंक घट सकते हैं।", true],
    ["norm_wait", "Line shown until every shift has enough entries ({n} = entries needed)", "अनुमान तब दिखेगा जब हर शिफ्ट से कम से कम {n} छात्र फॉर्म भर देंगे। अभी तक:", true],
    ["norm_note", "Small note under the result", "* यह अनुमान सिर्फ़ इस सर्वे में भरे गए डेटा पर आधारित है, बोर्ड का आधिकारिक परिणाम नहीं। जितने ज़्यादा छात्र भरेंगे, अनुमान उतना सटीक होगा — 2–3 दिन बाद यही लिंक दोबारा खोलें।", true],
    ["norm_wa", "WhatsApp button", "WhatsApp पर भेजें"],
    ["norm_copy", "Copy link button", "लिंक कॉपी करें"],
    ["norm_copied", "Copy button after copying", "कॉपी हो गया ✓"],
    ["norm_share", "Message sent on WhatsApp (the link is added at the end)", "Quality Education (NR Sir) – CET 12th Level 2026: नॉर्मलाइजेशन से आपके नंबर बढ़ेंगे या घटेंगे? अपनी शिफ्ट और अंक भरें 👉", true],
    ["norm_yt", "YouTube link under the result", "▶ शिफ्ट-वार एनालिसिस वीडियो – Quality Education"]]],
  ["Blue box at the bottom, footer and closed message", [
    ["norm_promo", "Heading of the blue box", "Quality Education के साथ तैयारी जारी रखें"],
    ["norm_app", "App button", "📱 Quality Education App डाउनलोड करें"],
    ["norm_enroll", "Course button", "🎓 कोर्स में Enroll करें"],
    ["norm_foot", "Last line of the page", "यह सर्वे RSSB से संबद्ध नहीं है।"],
    ["norm_closed_title", "Heading when the form is disabled", "फॉर्म अभी बंद है"],
    ["norm_closed_text", "Text when the form is disabled", "यह फॉर्म अभी उपलब्ध नहीं है। शिफ्ट-वार नॉर्मलाइजेशन एनालिसिस के लिए हमारा YouTube चैनल देखें।", true],
    ["norm_closed_yt", "YouTube link when the form is disabled", "▶ Quality Education YouTube"]]]
];
