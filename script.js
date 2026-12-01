
// Uzhavar Nanban frontend. Use only the Supabase publishable/anon key here.
// Never place a Supabase service_role or secret key in browser code.
const SUPABASE_URL = "https://dmlvcqwidxnyiksxnqvv.supabase.co";
const SUPABASE_KEY = "sb_publishable_1rh_38bqyy7IJY3zUv3T9Q_oBDQPiOu";
let supabaseClient = null;
let language = localStorage.getItem("un-language") || "ta";

if (window.supabase && SUPABASE_URL && SUPABASE_KEY) {
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
}

const $ = (id) => document.getElementById(id);
const isLoginPage = () => /(^|\/)index\.html$/.test(location.pathname) || location.pathname.endsWith("/");
const isProtectedPage = () =>
  /\/(dashboard|crop-guide|water|market|calculator)\.html$/.test(location.pathname);

function setLanguage(next) {
  language = next;
  localStorage.setItem("un-language", language);
  document.documentElement.lang = language;
  document.querySelectorAll("[data-en][data-ta]").forEach(el => {
    el.textContent = el.dataset[language];
  });
  const btn = $("languageBtn");
  if (btn) btn.textContent = language === "ta" ? "English" : "தமிழ்";
  const search = $("cropSearch");
  if (search) search.placeholder = language === "ta" ? "பயிரைத் தேடுங்கள்..." : "Search crops...";
}

function showMessage(id, message, isError=false) {
  const el = $(id);
  if (el) {
    el.textContent = message;
    el.style.color = isError ? "#b42318" : "var(--green)";
  }
}

async function checkSession() {
  if (!supabaseClient) {
    if (isProtectedPage()) location.replace("index.html");
    showMessage("authMessage", "Supabase configuration could not be loaded. Check the project URL and publishable key.", true);
    return null;
  }

  try {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    const session = data.session;

    if (session && isLoginPage()) {
      location.replace("dashboard.html");
      return session;
    }

    if (!session && isProtectedPage()) {
      location.replace("index.html");
      return null;
    }

    if (session) {
      document.body.style.visibility = "visible";
      const status = $("authStatus");
      if (status) status.textContent =
        (language === "ta" ? "உள்நுழைந்துள்ளீர்கள்: " : "Logged in: ") +
        (session.user.email || "");
    }

    return session;
  } catch (err) {
    showMessage("authMessage", "Login check failed: " + err.message, true);
    if (isProtectedPage()) location.replace("index.html");
    return null;
  }
}

function initLogin() {
  $("showLogin")?.addEventListener("click", () => {
    $("loginBox").hidden = false;
    $("signupBox").hidden = true;
    $("showLogin").classList.add("active");
    $("showSignup").classList.remove("active");
  });

  $("showSignup")?.addEventListener("click", () => {
    $("loginBox").hidden = true;
    $("signupBox").hidden = false;
    $("showSignup").classList.add("active");
    $("showLogin").classList.remove("active");
  });

  $("loginBtn")?.addEventListener("click", async () => {
    if (!supabaseClient) return showMessage("authMessage", "Supabase is not configured.", true);

    const email = $("loginEmail").value.trim();
    const password = $("loginPassword").value;

    if (!email || !password)
      return showMessage("authMessage", "Enter your email and password.", true);

    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });

    if (error) return showMessage("authMessage", error.message, true);

    location.href = "dashboard.html";
  });

  $("signUpBtn")?.addEventListener("click", async () => {
    if (!supabaseClient) return showMessage("authMessage", "Supabase is not configured.", true);

    const name = $("signupName").value.trim();
    const email = $("signupEmail").value.trim();
    const password = $("signupPassword").value;

    if (!name || !email || password.length < 6)
      return showMessage("authMessage", "Enter your name, a valid email and a password of at least 6 characters.", true);

    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: "https://naam-uzhavan.netlify.app/index.html"
      }
    });

    if (error) return showMessage("authMessage", error.message, true);

    if (data.session) {
      location.href = "dashboard.html";
    } else {
      showMessage("authMessage", "Account created. Check your email to confirm your account, then log in.");
    }
  });

  $("forgotPasswordBtn")?.addEventListener("click", async () => {
    if (!supabaseClient) return showMessage("authMessage", "Supabase is not configured.", true);

    const email = $("loginEmail").value.trim();

    if (!email)
      return showMessage("authMessage", "Enter your email address first.", true);

    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
      redirectTo: "https://naam-uzhavan.netlify.app/reset-password.html"
    });

    showMessage(
      "authMessage",
      error ? error.message : "If the email is registered, a password reset link will be sent."
    );
  });
}

function initReset() {
  $("updatePasswordBtn")?.addEventListener("click", async () => {
    const password = $("newPassword").value;

    if (!supabaseClient)
      return showMessage("resetMessage", "Supabase is not configured.", true);

    if (password.length < 6)
      return showMessage("resetMessage", "Password must be at least 6 characters.", true);

    const { error } = await supabaseClient.auth.updateUser({ password });

    if (error)
      return showMessage("resetMessage", error.message, true);

    showMessage("resetMessage", "Password updated. You can now log in.");
  });
}

function initDashboard() {
  $("calculateBtn")?.addEventListener("click", () => {
    const area = Number($("areaInput").value);
    const rate = Number($("rateInput").value);

    if (!(area > 0) || !(rate > 0))
      return showMessage(
        "seedResult",
        language === "ta" ? "நில அளவு மற்றும் விதை அளவை சரியாக உள்ளிடுங்கள்." : "Enter valid area and seed rate.",
        true
      );

    const total = area * rate;

    showMessage(
      "seedResult",
      language === "ta"
        ? `தேவையான விதை: ${total.toFixed(2)} கிலோ`
        : `Estimated seed required: ${total.toFixed(2)} kg`
    );
  });

  $("logoutBtn")?.addEventListener("click", async () => {
    if (supabaseClient) await supabaseClient.auth.signOut();
    location.replace("index.html");
  });
}

const cropData = [
 ["maize","🌽","Maize","மக்காச்சோளம்","Well-drained field; certified locally suitable seed; follow local spacing and seed-rate recommendations.","நீர் தேங்காத நிலம்; உள்ளூர் பருவத்திற்கு ஏற்ற சான்றளிக்கப்பட்ட விதை; இடைவெளி மற்றும் விதை அளவுக்கு உள்ளூர் பரிந்துரையைப் பின்பற்றுங்கள்.","Avoid moisture stress at flowering and grain filling; prevent waterlogging.","பூக்கும் மற்றும் மணி நிரம்பும் காலத்தில் ஈரப்பதம் குறையாமல் பார்த்து, நீர் தேக்கத்தைத் தவிர்க்கவும்.","Use soil-test-based fertilizer and split nitrogen as locally recommended.","மண் பரிசோதனைப்படி உரமிட்டு, நைட்ரஜனை உள்ளூர் பரிந்துரைப்படி பிரித்து இடுங்கள்.","Monitor fall armyworm, stem borer and leaf diseases; seek correct identification before spraying.","படைப்புழு, தண்டு துளைப்பான் மற்றும் இலை நோய்களை கண்காணித்து, உறுதி செய்த பிறகே மருந்து தெளிக்கவும்.","Harvest mature dry cobs; dry grain well before storage.","முதிர்ந்த கதிர்களை அறுவடை செய்து, சேமிப்பதற்கு முன் தானியத்தை நன்றாக உலர்த்துங்கள்."],
 ["paddy","🌾","Paddy","நெல்","Choose a district-season-suitable variety and certified seed; maintain a clean nursery.","மாவட்டப் பருவத்திற்கு ஏற்ற ரகம் மற்றும் சான்றளிக்கப்பட்ட விதையைத் தேர்வு செய்து சுத்தமான நாற்றங்கால் அமைக்கவும்.","Manage water by crop stage; avoid unnecessary deep continuous flooding and drain before harvest as advised.","பயிர் நிலைக்கு ஏற்ப நீரை நிர்வகித்து, தேவையற்ற ஆழமான நீர் தேக்கத்தைத் தவிர்த்து அறுவடைக்கு முன் வடிகட்டவும்.","Apply basal and top-dress nutrients according to soil test and local schedule.","மண் பரிசோதனை மற்றும் உள்ளூர் அட்டவணைப்படி அடியுரம், மேலுரம் இடுங்கள்.","Monitor stem borer, leaf folder, blast and bacterial leaf blight; avoid unnecessary sprays.","தண்டு துளைப்பான், இலை சுருட்டுப்புழு, குலை நோய் ஆகியவற்றைக் கண்காணித்து தேவையற்ற தெளிப்பைத் தவிர்க்கவும்.","Harvest when grains mature; dry thoroughly before storage.","தானியங்கள் முதிர்ந்ததும் அறுவடை செய்து நன்றாக உலர்த்தி சேமியுங்கள்."],
 ["coconut","🥥","Coconut","தென்னை","Select healthy seedlings from a reliable nursery and a site with good drainage.","நம்பகமான நாற்றங்காலில் ஆரோக்கியமான கன்றுகளைத் தேர்வு செய்து நல்ல வடிகால் உள்ள இடத்தில் நடவும்.","Maintain moisture while seedlings establish; irrigate mature palms during dry periods according to water availability.","கன்றுகள் நிலைபெறும் வரை ஈரப்பதம் காக்கவும்; வறட்சிக் காலத்தில் கிடைக்கும் நீருக்கு ஏற்ப பாசனம் செய்யவும்.","Base nutrients on soil test and palm age; organic mulch can conserve moisture.","மண் பரிசோதனை மற்றும் மர வயதுக்கு ஏற்ப உரமிடுங்கள்; இயற்கை மூடாக்கு ஈரத்தைப் பாதுகாக்கும்.","Watch for rhinoceros beetle, red palm weevil and bud rot symptoms; seek local advice.","காண்டாமிருக வண்டு, சிவப்பு கூன் வண்டு மற்றும் மொட்டு அழுகல் அறிகுறிகளைக் கவனித்து ஆலோசனை பெறுங்கள்.","Harvest nuts at the maturity required for the intended use.","பயன்பாட்டிற்கு ஏற்ற முதிர்ச்சி நிலையில் காய்களைப் பறியுங்கள்."],
 ["banana","🍌","Banana","வாழை","Use disease-free tissue-culture plants or healthy suckers from a trusted source.","நம்பகமான இடத்தில் நோயற்ற திசு வளர்ப்பு கன்றுகள் அல்லது ஆரோக்கியமான கிழங்கு கன்றுகளைப் பெறுங்கள்.","Maintain steady moisture; avoid drought stress and waterlogging. Drip irrigation may help.","சீரான ஈரப்பதம் காக்கவும்; வறட்சியையும் நீர் தேக்கத்தையும் தவிர்க்கவும். சொட்டு நீர்ப்பாசனம் உதவும்.","Use soil-test-based nutrition; support plants carrying heavy bunches.","மண் பரிசோதனைப்படி உரமிட்டு, கனமான குலை உள்ள செடிகளுக்கு ஆதரவு கொடுங்கள்.","Monitor Sigatoka, wilt and pseudostem or corm borers; do not move infected plants.","சிகடோகா, வாடல் மற்றும் தண்டு/கிழங்கு துளைப்பான் அறிகுறிகளைக் கண்காணிக்கவும்.","Harvest at suitable maturity for market and transport distance.","சந்தை மற்றும் போக்குவரத்து தூரத்திற்கு ஏற்ற முதிர்ச்சியில் அறுவடை செய்யுங்கள்."],
 ["sugarcane","🎋","Sugarcane","கரும்பு","Choose healthy, disease-free setts of a recommended variety.","பரிந்துரைக்கப்பட்ட ரகத்தின் ஆரோக்கியமான, நோயற்ற கரணைகளைத் தேர்வு செய்யுங்கள்.","Pay attention to water during germination, tillering and stalk growth; ensure drainage.","முளைப்பு, தூர் கட்டுதல், தண்டு வளர்ச்சி காலங்களில் நீர் அளவைக் கவனித்து வடிகால் வசதி செய்யுங்கள்.","Follow soil-test-based fertilizer recommendations; return organic matter where suitable.","மண் பரிசோதனைப்படி உரமிட்டு, ஏற்ற இடங்களில் கரிமப் பொருட்களை மண்ணில் சேர்க்கவும்.","Monitor borers, red rot and wilt; use healthy planting material.","துளைப்பான்கள், செவ்வழுகல், வாடல் நோயைக் கண்காணித்து நோயற்ற கரணை பயன்படுத்துங்கள்.","Harvest according to variety, crop age and mill guidance.","ரகம், பயிர் வயது மற்றும் சர்க்கரை ஆலை வழிகாட்டுதல்படி அறுவடை செய்யுங்கள்."],
 ["groundnut","🥜","Groundnut","நிலக்கடலை","Use certified, high-germination seed suited to the season and well-drained soil.","பருவத்திற்கு ஏற்ற சான்றளிக்கப்பட்ட, நல்ல முளைப்புத்திறன் கொண்ட விதையை நல்ல வடிகால் மண்ணில் பயன்படுத்துங்கள்.","Maintain moisture during establishment, flowering and pod formation; avoid excess water near harvest.","முளைப்பு, பூக்கும், காய் உருவாகும் காலங்களில் ஈரப்பதம் காக்கவும்; அறுவடைக்கு முன் அதிக நீரைத் தவிர்க்கவும்.","Use soil-test-based nutrients; confirm gypsum need with local recommendations.","மண் பரிசோதனைப்படி உரமிட்டு, ஜிப்சம் தேவை உள்ளூர் பரிந்துரையுடன் உறுதி செய்யுங்கள்.","Monitor leaf spot, rust, root rot and defoliators; practice crop rotation.","இலைப்புள்ளி, துரு, வேர் அழுகல் மற்றும் இலை உண்ணும் பூச்சிகளைக் கண்காணித்து பயிர் சுழற்சி செய்யுங்கள்.","Harvest at maturity and dry pods properly before storage.","முதிர்ந்ததும் அறுவடை செய்து காய்களை நன்றாக உலர்த்தி சேமியுங்கள்."],
 ["turmeric","🫚","Turmeric","மஞ்சள்","Select healthy, viable seed rhizomes from a reliable source and use well-drained soil.","நம்பகமான இடத்தில் நோயற்ற, முளைப்புத்திறன் கொண்ட விதை மஞ்சளைப் பெற்று நல்ல வடிகால் மண்ணில் நடவும்.","Maintain even moisture; organic mulch helps conserve moisture and suppress weeds.","சீரான ஈரப்பதம் காக்கவும்; இயற்கை மூடாக்கு ஈரத்தைப் பாதுகாத்து களையைக் குறைக்கும்.","Use soil-test-based fertilizer and well-decomposed organic manure.","மண் பரிசோதனைப்படி உரம் மற்றும் நன்கு மக்கிய இயற்கை உரம் இடுங்கள்.","Monitor rhizome rot and leaf spot; avoid waterlogging and infected seed rhizomes.","கிழங்கு அழுகல், இலைப்புள்ளி நோயைக் கண்காணித்து நீர் தேக்கத்தையும் நோயுற்ற விதை மஞ்சளையும் தவிர்க்கவும்.","Harvest as foliage yellows and dries; follow local curing and drying guidance.","இலைகள் மஞ்சளாகி உலரும்போது முதிர்ச்சியை மதிப்பிட்டு உள்ளூர் பதப்படுத்தல் முறையைப் பின்பற்றுங்கள்."],
 ["cotton","☁️","Cotton","பருத்தி","Choose a variety suited to your zone and use certified, legally marketed seed.","உங்கள் மண்டலத்திற்கு ஏற்ற ரகத்தையும் சான்றளிக்கப்பட்ட சட்டபூர்வ விதையையும் தேர்வு செய்யுங்கள்.","Avoid moisture stress during flowering and boll formation; prevent waterlogging.","பூக்கும் மற்றும் காய் பிடிக்கும் காலத்தில் நீர் அழுத்தம் வராமல் பார்த்து நீர் தேக்கத்தைத் தவிர்க்கவும்.","Apply balanced nutrients based on soil testing; excess nitrogen can cause excess vegetative growth.","மண் பரிசோதனைப்படி சமநிலை உரமிடுங்கள்; அதிக நைட்ரஜன் இலை வளர்ச்சியை அதிகரிக்கலாம்.","Monitor pink bollworm, bollworms, whitefly and thrips; use integrated pest management.","இளஞ்சிவப்பு காய்ப்புழு, காய்ப்புழு, வெள்ளை ஈ, த்ரிப்ஸ் ஆகியவற்றைக் கண்காணித்து ஒருங்கிணைந்த மேலாண்மை செய்யுங்கள்.","Pick fully opened dry kapas and keep damp cotton separate.","முழுமையாக வெடித்த உலர்ந்த பஞ்சை மட்டும் பறித்து ஈரமான பஞ்சை தனியே உலர்த்துங்கள்."],
 ["millets","🌱","Millets","சிறுதானியங்கள்","Choose pearl millet, sorghum, finger millet or other suitable millet based on rainfall, soil and market.","மழை, மண், சந்தைக்கு ஏற்ற கம்பு, சோளம், கேழ்வரகு அல்லது பிற சிறுதானியங்களைத் தேர்வு செய்யுங்கள்.","Moisture is important during establishment and flowering even in drought-tolerant millets.","வறட்சியைத் தாங்கும் சிறுதானியங்களிலும் முளைப்பு மற்றும் பூக்கும் நிலையில் ஈரப்பதம் முக்கியம்.","Test soil and apply nutrients according to crop and soil fertility.","மண் பரிசோதனை செய்து பயிர் மற்றும் மண் வளத்திற்கு ஏற்ப உரமிடுங்கள்.","Control weeds early and monitor earhead pests and diseases.","ஆரம்பத்திலேயே களையைக் கட்டுப்படுத்தி கதிர் பூச்சி மற்றும் நோய்களைக் கண்காணிக்கவும்.","Harvest mature earheads and dry grain thoroughly before storage.","கதிர்கள் முதிர்ந்ததும் அறுவடை செய்து தானியத்தை நன்றாக உலர்த்தி சேமியுங்கள்."]
];

const sectionNames = [
  ["Land / seed","நிலம் / விதை"],
  ["Water management","நீர் மேலாண்மை"],
  ["Nutrients","உர மேலாண்மை"],
  ["Pests and diseases","பூச்சி மற்றும் நோய்"],
  ["Harvest","அறுவடை"]
];

function renderCropCards() {
  const grid = $("cropGrid");
  if (!grid) return;

  const q = ($("cropSearch")?.value || "").trim().toLowerCase();

  const filtered = cropData.filter(c =>
    [c[2], c[3]].some(v => v.toLowerCase().includes(q))
  );

  grid.innerHTML = filtered.map(c => `
    <article class="crop-card">
      <div class="crop-icon">${c[1]}</div>
      <h2>${c[2]} – ${c[3]}</h2>
      <p>${language === "ta" ? c[5] : c[4]}</p>
      <button class="btn btn-primary" type="button" data-crop-id="${c[0]}">
        ${language === "ta" ? "வழிகாட்டியைப் பார்க்க" : "View guide"}
      </button>
    </article>
  `).join("");

  grid.querySelectorAll("[data-crop-id]").forEach(btn => {
    btn.addEventListener("click", () => openCrop(btn.dataset.cropId));
  });
}

function openCrop(id) {
  const c = cropData.find(x => x[0] === id);
  if (!c) return;

  $("modalTitle").textContent = `${c[1]} ${c[2]} – ${c[3]}`;
  $("modalSub").textContent =
    language === "ta" ? "அடிப்படை சாகுபடி வழிகாட்டி" : "Basic cultivation guide";

  const pairs = [[4,5],[6,7],[8,9],[10,11],[12,13]];

  $("modalBody").innerHTML = pairs.map((p, i) => `
    <section class="guide-section">
      <h3>${language === "ta" ? sectionNames[i][1] : sectionNames[i][0]}</h3>
      <p>${c[language === "ta" ? p[1] : p[0]]}</p>
    </section>
  `).join("");

  $("cropModal").hidden = false;
}

document.addEventListener("DOMContentLoaded", async () => {
  document.querySelectorAll(".year").forEach(el => {
    el.textContent = new Date().getFullYear();
  });

  setLanguage(language);

  $("languageBtn")?.addEventListener("click", () => {
    setLanguage(language === "ta" ? "en" : "ta");
  });

  initLogin();
  initReset();
  initDashboard();

  $("cropSearch")?.addEventListener("input", renderCropCards);

  $("closeCropModal")?.addEventListener("click", () => {
    $("cropModal").hidden = true;
  });

  $("cropModal")?.addEventListener("click", e => {
    if (e.target === $("cropModal")) $("cropModal").hidden = true;
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && $("cropModal")) $("cropModal").hidden = true;
  });

  if ($("cropGrid")) renderCropCards();

  await checkSession();

  if (isProtectedPage()) document.body.style.visibility = "visible";
});
