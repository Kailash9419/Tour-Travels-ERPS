/**
 * MVD TRAVELS — CLEAN & MODERN APPLICATION LOGIC
 * Manages clean booking bar, instant fare estimation, passenger booking modal,
 * dedicated driver highlight interactions, and the operations admin portal.
 */

document.addEventListener("DOMContentLoaded", function () {
  // Global Application State
  const state = {
    currentView: "website", // 'website' | 'admin'
    adminSection: "overview",
    calculator: {
      tripType: "one-way",
      routeId: "delhi-haldwani",
      vehicleId: "sedan",
      date: "2026-10-22",
      time: "06:00"
    },
    routes: [...POPULAR_ROUTES],
    bookings: [...INITIAL_BOOKINGS],
    enquiries: [...INITIAL_ENQUIRIES],
    fleet: [...INITIAL_FLEET],
    drivers: [...INITIAL_DRIVERS],
    reels: typeof INSTAGRAM_REEL_REVIEWS !== "undefined" ? [...INSTAGRAM_REEL_REVIEWS] : []
  };

  // Centralized Backend API Helper
  async function apiFetch(url, options = {}) {
    const token = localStorage.getItem("mvd_auth_token");
    const headers = {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    };
    const res = await fetch(url, {
      ...options,
      credentials: "include",
      headers
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && url.startsWith("/api/v1/admin")) {
      localStorage.removeItem("mvd_current_user");
      localStorage.removeItem("mvd_auth_token");
      state.currentUser = null;
    }
    return { ok: res.ok, status: res.status, data };
  }

  async function loadPublicDataFromServer() {
    try {
      const [routesRes, fleetRes, reelsRes] = await Promise.all([
        apiFetch("/api/v1/public/routes"),
        apiFetch("/api/v1/public/fleet"),
        apiFetch("/api/v1/public/reels")
      ]);
      if (routesRes.ok && Array.isArray(routesRes.data.routes)) {
        state.routes = routesRes.data.routes;
        renderCleanRoutesGrid();
        if (typeof window.reloadBookingRoutesDropdown === "function") {
          window.reloadBookingRoutesDropdown();
        }
      }
      if (fleetRes.ok && Array.isArray(fleetRes.data.fleet)) {
        state.fleet = fleetRes.data.fleet;
        renderCleanFleetGrid();
      }
      if (reelsRes.ok && Array.isArray(reelsRes.data.reels)) {
        state.reels = reelsRes.data.reels;
        if (typeof window.renderPublicReels === "function") {
          window.renderPublicReels();
        }
      }
    } catch (err) {
      console.warn("Could not sync public catalog from backend:", err.message);
    }
  }

  async function loadAdminDataFromServer() {
    try {
      const [enqRes, bookRes, fleetRes, drvRes, routesRes, reelsRes] = await Promise.all([
        apiFetch("/api/v1/admin/enquiries"),
        apiFetch("/api/v1/admin/bookings"),
        apiFetch("/api/v1/admin/fleet"),
        apiFetch("/api/v1/admin/drivers"),
        apiFetch("/api/v1/admin/routes"),
        apiFetch("/api/v1/admin/reels")
      ]);

      if ([enqRes, bookRes, fleetRes, drvRes].some(r => r.status === 401)) {
        switchView("website");
        openAdminLoginModal();
        return false;
      }

      if (enqRes.ok && Array.isArray(enqRes.data.enquiries)) state.enquiries = enqRes.data.enquiries;
      if (bookRes.ok && Array.isArray(bookRes.data.bookings)) state.bookings = bookRes.data.bookings;
      if (fleetRes.ok && Array.isArray(fleetRes.data.fleet)) state.fleet = fleetRes.data.fleet;
      if (drvRes.ok && Array.isArray(drvRes.data.drivers)) state.drivers = drvRes.data.drivers;
      if (routesRes.ok && Array.isArray(routesRes.data.routes)) state.routes = routesRes.data.routes;
      if (reelsRes.ok && Array.isArray(reelsRes.data.reels)) state.reels = reelsRes.data.reels;

      if (typeof window.refreshAllocationDropdowns === "function") {
        window.refreshAllocationDropdowns();
      }
      renderAdminDashboard();
      return true;
    } catch (err) {
      console.warn("Could not load admin data from backend:", err.message);
      return false;
    }
  }

  // DOM Elements
  const demoSwitchWebsite = document.getElementById("demo-switch-website");
  const demoSwitchAdmin = document.getElementById("demo-switch-admin");
  const publicWebsiteView = document.getElementById("public-website-view");
  const adminDashboardView = document.getElementById("admin-dashboard-view");

  // Init App
  initViewSwitcher();
  initMobileMenu();
  initHeroSlideshow();
  initCleanBookingBar();
  initRouteCategoryTabs();
  renderCleanRoutesGrid();
  renderCleanPilgrimageGrid();
  renderCleanFleetGrid();
  initInstagramReels();
  renderCleanReviewsGrid();
  initRouteItineraryModal();
  initPassengerBookingModal();
  initAdminDashboard();
  initThemeSwitcher();
  loadPublicDataFromServer();

  /* ==========================================================================
     THEME SWITCHER LOGIC (Admin Controlled Brand Re-Theming)
     ========================================================================== */
  function applyTheme(selectedTheme) {
    document.body.setAttribute("data-theme", selectedTheme);
    try {
      localStorage.setItem("mvd_active_theme", selectedTheme);
    } catch (e) {}

    // Update active state in admin header theme pills
    document.querySelectorAll(".admin-theme-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.theme === selectedTheme);
    });

    // Update active state in settings cards if rendered
    document.querySelectorAll(".theme-admin-card").forEach(card => {
      card.classList.toggle("active", card.dataset.theme === selectedTheme);
    });
  }
  window.applyTheme = applyTheme;

  function initThemeSwitcher() {
    const savedTheme = localStorage.getItem("mvd_active_theme") || "emerald";
    applyTheme(savedTheme);

    document.querySelectorAll(".admin-theme-btn").forEach(btn => {
      btn.addEventListener("click", function () {
        const selected = this.dataset.theme;
        applyTheme(selected);
      });
    });
  }

  /* ==========================================================================
     HERO SLIDESHOW LOGIC
     ========================================================================== */
  function initHeroSlideshow() {
    const slides = document.querySelectorAll(".hero-slide");
    const dots = document.querySelectorAll(".slide-dot-btn");
    if (!slides.length) return;

    let currentSlide = 0;
    let slideTimer = null;

    function activateSlide(index) {
      slides.forEach((s, i) => s.classList.toggle("active", i === index));
      dots.forEach((d, i) => d.classList.toggle("active", i === index));
      currentSlide = index;
    }

    dots.forEach(btn => {
      btn.addEventListener("click", function () {
        const target = parseInt(this.dataset.targetSlide, 10);
        activateSlide(target);
        clearInterval(slideTimer);
        startTimer();
      });
    });

    function startTimer() {
      slideTimer = setInterval(() => {
        const next = (currentSlide + 1) % slides.length;
        activateSlide(next);
      }, 5500);
    }

    startTimer();
  }

  /* ==========================================================================
     1. VIEW SWITCHER & ADMIN AUTHENTICATION
     ========================================================================== */
  function initViewSwitcher() {
    if (demoSwitchWebsite) demoSwitchWebsite.addEventListener("click", () => switchView("website"));
    if (demoSwitchAdmin) demoSwitchAdmin.addEventListener("click", () => handleAdminAccess());

    document.querySelectorAll(".trigger-admin-view").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        handleAdminAccess();
      });
    });

    initAdminLoginModal();
  }

  function handleAdminAccess() {
    const savedUser = localStorage.getItem("mvd_current_user");
    const savedToken = localStorage.getItem("mvd_auth_token");
    if (savedUser && savedToken) {
      try {
        state.currentUser = JSON.parse(savedUser);
        updateAdminSidebarUser();
        switchView("admin");
        loadAdminDataFromServer();
        return;
      } catch (e) {}
    }
    // If not logged in, open the authentication modal
    openAdminLoginModal();
  }

  function openAdminLoginModal() {
    const modal = document.getElementById("admin-login-modal");
    if (modal) {
      const errBox = document.getElementById("admin-login-error");
      if (errBox) errBox.style.display = "none";
      modal.classList.add("active");
    }
  }

  function closeAdminLoginModal() {
    const modal = document.getElementById("admin-login-modal");
    if (modal) modal.classList.remove("active");
  }

  function initAdminLoginModal() {
    const modal = document.getElementById("admin-login-modal");
    const closeBtn = document.getElementById("close-admin-login-modal");
    const form = document.getElementById("admin-login-form");
    const errBox = document.getElementById("admin-login-error");
    const logoutBtn = document.getElementById("admin-logout-btn");

    if (closeBtn) closeBtn.addEventListener("click", closeAdminLoginModal);
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeAdminLoginModal();
      });
    }

    // Role preset convenience buttons
    document.querySelectorAll(".btn-role-preset").forEach(btn => {
      btn.addEventListener("click", function () {
        document.getElementById("admin-login-email").value = this.dataset.email;
        document.getElementById("admin-login-password").value = this.dataset.pass;
      });
    });

    // Form submit
    if (form) {
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        const email = document.getElementById("admin-login-email").value.trim();
        const password = document.getElementById("admin-login-password").value;
        const submitBtn = document.getElementById("btn-submit-admin-login");

        if (errBox) errBox.style.display = "none";
        submitBtn.disabled = true;
        submitBtn.innerHTML = "<span>⏳ Verifying Credentials...</span>";

        try {
          const res = await fetch("/api/v1/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
          });
          const data = await res.json();

          if (data.success && data.user) {
            state.currentUser = data.user;
            localStorage.setItem("mvd_current_user", JSON.stringify(data.user));
            if (data.token) localStorage.setItem("mvd_auth_token", data.token);
            closeAdminLoginModal();
            updateAdminSidebarUser();
            switchView("admin");
            await loadAdminDataFromServer();
            return;
          } else {
            showError(data.error || "Invalid email or password.");
          }
        } catch (fetchErr) {
          showError("Unable to reach server. Please ensure the backend server is running.");
        } finally {
          submitBtn.disabled = false;
          submitBtn.innerHTML = "<span>🔒 Secure Login to Command Center</span>";
        }

        function showError(msg) {
          if (errBox) {
            errBox.textContent = msg;
            errBox.style.display = "block";
          }
        }
      });
    }

    // Logout Button
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        try {
          await fetch("/api/v1/auth/logout", { method: "POST" });
        } catch (e) {}
        localStorage.removeItem("mvd_current_user");
        localStorage.removeItem("mvd_auth_token");
        state.currentUser = null;
        switchView("website");
        alert("Aapne Operations Portal se successfully sign out kar liya hai.");
      });
    }
  }

  function updateAdminSidebarUser() {
    const user = state.currentUser || JSON.parse(localStorage.getItem("mvd_current_user") || "null");
    if (!user) return;

    const nameEl = document.getElementById("admin-user-name");
    const roleEl = document.getElementById("admin-user-role");
    const avatarEl = document.getElementById("admin-user-avatar");

    if (nameEl) nameEl.textContent = user.fullName || "Kundan Singh";
    if (roleEl) {
      const roleTitle = user.role === "super_admin" ? "Super Admin" : user.role === "operations_lead" ? "Operations Lead" : "Dispatcher Desk";
      roleEl.textContent = roleTitle;
    }
    if (avatarEl) {
      const initials = (user.fullName || "KS").split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
      avatarEl.textContent = initials;
    }
  }

  window.switchView = function (viewName) {
    state.currentView = viewName;
    if (viewName === "website") {
      publicWebsiteView.style.display = "block";
      adminDashboardView.style.display = "none";
      if (demoSwitchWebsite) demoSwitchWebsite.classList.add("active");
      if (demoSwitchAdmin) demoSwitchAdmin.classList.remove("active");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      updateAdminSidebarUser();
      publicWebsiteView.style.display = "none";
      adminDashboardView.style.display = "flex";
      if (demoSwitchAdmin) demoSwitchAdmin.classList.add("active");
      if (demoSwitchWebsite) demoSwitchWebsite.classList.remove("active");
      renderAdminDashboard();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  /* ==========================================================================
     MOBILE NAVIGATION DRAWER LOGIC
     ========================================================================== */
  function initMobileMenu() {
    const toggleBtn = document.getElementById("mobile-hamburger-btn");
    const drawer = document.getElementById("mobile-nav-drawer");
    const backdrop = document.getElementById("mobile-drawer-backdrop");
    const closeBtn = document.getElementById("mobile-drawer-close");
    const navLinks = document.querySelectorAll(".mobile-nav-link");

    if (!toggleBtn || !drawer) return;

    function openDrawer() {
      drawer.classList.add("open");
      if (backdrop) backdrop.classList.add("active");
      document.body.style.overflow = "hidden";
    }

    function closeDrawer() {
      drawer.classList.remove("open");
      if (backdrop) backdrop.classList.remove("active");
      document.body.style.overflow = "";
    }

    toggleBtn.addEventListener("click", openDrawer);
    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
    if (backdrop) backdrop.addEventListener("click", closeDrawer);

    navLinks.forEach(link => {
      link.addEventListener("click", function () {
        navLinks.forEach(l => l.classList.remove("active"));
        this.classList.add("active");
        closeDrawer();
      });
    });
  }

  /* ==========================================================================
     2. CLEAN STRAIGHTFORWARD QUICK BOOKING BAR
     ========================================================================== */
  function initCleanBookingBar() {
    const routeSelect = document.getElementById("calc-route-select");
    const dateInput = document.getElementById("calc-date-input");
    const vehSelect = document.getElementById("calc-veh-select");
    const tabs = document.querySelectorAll(".booking-tabs .tab-pill");
    const waDirectBtn = document.getElementById("booking-whatsapp-direct");

    // Populate Routes function
    function populateRouteOptions() {
      if (!routeSelect) return;
      routeSelect.innerHTML = (state.routes || POPULAR_ROUTES).map(r => `
        <option value="${r.id}" ${r.id === state.calculator.routeId ? "selected" : ""}>
          ${r.from} ➔ ${r.to} (${r.distance})
        </option>
      `).join("");
    }

    populateRouteOptions();
    window.reloadBookingRoutesDropdown = function () {
      populateRouteOptions();
      updateQuickSelection();
    };

    // Set Default Date to Tomorrow
    if (dateInput) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      dateInput.value = tomorrow.toISOString().split("T")[0];
      state.calculator.date = dateInput.value;
    }

    // Tabs Click
    tabs.forEach(tab => {
      tab.addEventListener("click", function () {
        tabs.forEach(t => t.classList.remove("active"));
        this.classList.add("active");
        state.calculator.tripType = this.dataset.tripType;
        updateQuickSelection();
      });
    });

    // Inputs Change
    if (routeSelect) {
      routeSelect.addEventListener("change", function () {
        state.calculator.routeId = this.value;
        updateQuickSelection();
      });
    }

    if (dateInput) {
      dateInput.addEventListener("change", function () {
        state.calculator.date = this.value;
        updateQuickSelection();
      });
    }

    if (vehSelect) {
      vehSelect.addEventListener("change", function () {
        state.calculator.vehicleId = this.value;
        updateQuickSelection();
      });
    }

    function updateQuickSelection() {
      const curRoute = (state.routes || POPULAR_ROUTES).find(r => r.id === state.calculator.routeId) || (state.routes && state.routes[0]);
      const curVeh = VEHICLE_CATEGORIES.find(v => v.id === state.calculator.vehicleId) || VEHICLE_CATEGORIES[0];
      const tripTypeName = state.calculator.tripType === "round-trip" ? "Round Trip" : "One-Way";

      // Dynamic WhatsApp message with chosen parameters
      if (waDirectBtn && curRoute && curVeh) {
        const msg = `Hi MVD Travels, I want to book a cab for ${curRoute.from} to ${curRoute.to} (${tripTypeName}) on ${state.calculator.date}. Preferred Cab: ${curVeh.name}. Please confirm availability.`;
        waDirectBtn.href = `https://wa.me/918160240124?text=${encodeURIComponent(msg)}`;
      }

      // Safe update for mobile dock if present
      const mobileDockFare = document.getElementById("mobile-dock-fare");
      if (mobileDockFare) {
        let base = curRoute ? (curRoute.startingFare || 3800) : 3800;
        if (state.calculator.tripType === "round-trip") base = Math.round(base * 1.85);
        mobileDockFare.textContent = "₹" + base.toLocaleString('en-IN');
      }
    }

    updateQuickSelection();
  }

  /* ==========================================================================
     3. PASSENGER BOOKING MODAL & SUBMISSION FLOW
     ========================================================================== */
  function initPassengerBookingModal() {
    const openBtn = document.getElementById("btn-open-booking-modal");
    const modal = document.getElementById("passenger-booking-modal");
    const closeBtn = document.getElementById("close-booking-modal");
    const cancelBtn = document.getElementById("cancel-booking-modal-btn");
    const form = document.getElementById("passenger-enquiry-form");

    const modalRoute = document.getElementById("modal-route-display");
    const modalVeh = document.getElementById("modal-veh-display");
    const modalFare = document.getElementById("modal-fare-display");

    const successModal = document.getElementById("booking-success-modal");
    const closeSuccessBtn = document.getElementById("close-success-modal");

    openBtn.addEventListener("click", function () {
      const curRoute = (state.routes || POPULAR_ROUTES).find(r => r.id === state.calculator.routeId) || state.routes[0];
      const curVeh = VEHICLE_CATEGORIES.find(v => v.id === state.calculator.vehicleId);
      const currentFare = calculateFareNow();

      modalRoute.textContent = `${curRoute.from} ➔ ${curRoute.to} (${state.calculator.date})`;
      modalVeh.textContent = `${curVeh.name} (${curVeh.category})`;
      modalFare.textContent = "₹" + currentFare.toLocaleString('en-IN');

      modal.classList.add("active");
    });

    function calculateFareNow() {
      const v = VEHICLE_CATEGORIES.find(item => item.id === state.calculator.vehicleId);
      const r = (state.routes || POPULAR_ROUTES).find(item => item.id === state.calculator.routeId) || state.routes[0];
      let base = r.startingFare || 3800;
      if (r.id === "kathgodam-nainital" || r.id === "haldwani-kainchi") base = v.kathgodamNainitalFixed;
      else if (r.id === "delhi-haldwani" || r.id === "haldwani-delhi") base = v.delhiHaldwaniFixed;
      else {
        if (v.id === "sedan") base = r.startingFare || 3800;
        else if (v.id === "mpv") base = Math.round((r.startingFare || 3800) * 1.4);
        else if (v.id === "premium_mpv") base = Math.round((r.startingFare || 3800) * 1.7);
        else if (v.id === "hill_suv") base = Math.round((r.startingFare || 3800) * 1.5);
        else if (v.id === "tempo") base = Math.round((r.startingFare || 3800) * 2.5);
      }
      if (state.calculator.tripType === "round-trip") base = Math.round(base * 1.85);
      return base;
    }

    form.addEventListener("submit", async function (e) {
      e.preventDefault();

      const custName = document.getElementById("modal-cust-name").value.trim();
      const custPhone = document.getElementById("modal-cust-phone").value.trim();
      const pickupAddr = document.getElementById("modal-pickup-addr").value.trim();
      const dropAddr = document.getElementById("modal-drop-addr").value.trim();

      const curRoute = (state.routes || POPULAR_ROUTES).find(r => r.id === state.calculator.routeId) || state.routes[0];
      const curVeh = VEHICLE_CATEGORIES.find(v => v.id === state.calculator.vehicleId);
      const fare = calculateFareNow();
      const routeLabel = `${curRoute.from} ➔ ${curRoute.to}`;

      const submitBtn = form.querySelector('button[type="submit"]');
      const origBtnHtml = submitBtn ? submitBtn.innerHTML : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting...";
      }

      let refId = `ENQ-${Math.floor(1000 + Math.random() * 9000)}`;
      try {
        const { ok, data } = await apiFetch("/api/v1/public/enquiries", {
          method: "POST",
          body: JSON.stringify({
            name: custName,
            phone: custPhone,
            route: routeLabel,
            dates: state.calculator.date,
            vehicleType: curVeh.name,
            passengers: 3,
            notes: `Trip: ${state.calculator.tripType} | Pickup: ${pickupAddr} | Drop: ${dropAddr || "Main Market"} | Est. Fare: ₹${fare}`
          })
        });

        if (ok && data.enquiry) {
          refId = data.enquiry.id;
          state.enquiries.unshift(data.enquiry);
        } else {
          alert(data.error || "Could not submit booking enquiry. Please try again.");
          return;
        }
      } catch (err) {
        alert("Unable to reach server. Please try again or call +91 81602 40124.");
        return;
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = origBtnHtml;
        }
      }

      // Populate Success Modal
      document.getElementById("modal-ref-number").textContent = refId;
      document.getElementById("modal-summary-route").textContent = routeLabel;
      document.getElementById("modal-summary-fare").textContent = `₹${fare.toLocaleString('en-IN')}`;

      // WhatsApp link
      const waText = encodeURIComponent(
        `*Hi MVD Travels!* I just submitted a cab booking on your website.\n\n` +
        `*Enquiry Ref:* ${refId}\n` +
        `*Name:* ${custName}\n` +
        `*Phone:* ${custPhone}\n` +
        `*Route:* ${curRoute.from} to ${curRoute.to}\n` +
        `*Date:* ${state.calculator.date}\n` +
        `*Cab Category:* ${curVeh.name}\n` +
        `*Estimated Fare:* ₹${fare.toLocaleString('en-IN')}\n\n` +
        `Please confirm mountain pilot availability.`
      );
      document.getElementById("modal-whatsapp-trigger").href = `https://wa.me/918160240124?text=${waText}`;

      modal.classList.remove("active");
      form.reset();
      successModal.classList.add("active");
    });

    closeBtn.addEventListener("click", () => modal.classList.remove("active"));
    cancelBtn.addEventListener("click", () => modal.classList.remove("active"));
    closeSuccessBtn.addEventListener("click", () => successModal.classList.remove("active"));
  }

  /* ==========================================================================
     ROUTE CATEGORY FILTER TABS
     ========================================================================== */
  function initRouteCategoryTabs() {
    const tabs = document.querySelectorAll("#route-category-tabs .route-filter-tab");
    tabs.forEach(tab => {
      tab.addEventListener("click", function () {
        tabs.forEach(t => t.classList.remove("active"));
        this.classList.add("active");
        const category = this.dataset.category;
        renderCleanRoutesGrid(category);
      });
    });
  }

  /* ==========================================================================
     4. RENDER SCENIC ROUTES WITH CATEGORY FILTERING & STOP CHIPS
     ========================================================================== */
  function renderCleanRoutesGrid(categoryFilter = "all") {
    const container = document.getElementById("popular-routes-grid");
    if (!container) return;

    // Update filter counts
    const countAllEl = document.getElementById("count-filter-all");
    const countUkEl = document.getElementById("count-filter-uk");
    const countIndiaEl = document.getElementById("count-filter-india");
    const countAirEl = document.getElementById("count-filter-air");

    if (countAllEl) countAllEl.textContent = state.routes.length;
    if (countUkEl) countUkEl.textContent = state.routes.filter(r => r.category === "uttarakhand").length;
    if (countIndiaEl) countIndiaEl.textContent = state.routes.filter(r => r.category === "all-india").length;
    if (countAirEl) countAirEl.textContent = state.routes.filter(r => r.category === "airport-railway").length;

    // Filter routes
    const routesToDisplay = categoryFilter === "all" 
      ? state.routes 
      : state.routes.filter(r => r.category === categoryFilter);

    if (routesToDisplay.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 48px; background: #FFFFFF; border-radius: var(--radius-xl); border: 1px dashed #CBD5E1;">
          <div style="font-size: 36px; margin-bottom: 12px;">🗺️</div>
          <h3 style="font-size: 17px; font-weight: 700; color: var(--brand-dark); margin-bottom: 6px;">Is category mein abhi koi route listed nahi hai</h3>
          <p style="font-size: 13px; color: var(--text-muted); margin-bottom: 16px;">Aap dispatcher login karke kabhi bhi naya route add kar sakte hain ya hume call karein.</p>
          <a href="tel:+918160240124" class="btn btn-primary btn-sm">📞 Call Helpline: +91 81602 40124</a>
        </div>
      `;
      return;
    }

    container.innerHTML = routesToDisplay.map(r => {
      const permitTag = r.permitBadge || (r.category === 'all-india' ? '🇮🇳 All India Permit' : '🏔️ Mountain Ghat');
      const categoryClass = r.category || 'uttarakhand';
      const imgSrc = r.image || 'images/route_expressway.jpg';

      return `
        <div class="route-card-scenic" data-category="${categoryClass}">
          <div class="route-card-img-wrap">
            <img src="${imgSrc}" alt="${r.from} to ${r.to}" class="route-card-img" loading="lazy" />
            <div class="route-card-img-overlay"></div>
            <span class="route-card-permit-tag ${categoryClass}">${permitTag}</span>
            <span class="route-card-time-pill">⏱️ ${r.duration}</span>
            <div class="route-card-img-title">
              <div class="route-card-img-highway">🛣️ ${r.highways || "Expressway Corridor"}</div>
            </div>
          </div>

          <div class="route-card-body">
            <h3 class="route-card-path">${r.from} ➔ ${r.to}</h3>
            <div class="route-card-metrics-row">
              <span>📏 ${r.distance}</span>
              <span>⏱️ ${r.duration}</span>
              <span>🛡️ Certified Pilot</span>
            </div>

            ${r.stops && r.stops.length ? `
              <div class="route-stops-bar">
                <div class="route-stops-label">📍 Key Corridor Stops</div>
                <div class="route-stops-chips">
                  ${r.stops.map((s, i, a) => `<span>${s}</span>${i < a.length - 1 ? '<span class="route-stop-arrow">➔</span>' : ''}`).join("")}
                </div>
              </div>
            ` : ''}

            <p class="route-card-desc">${r.description || 'Verified commercial outstation cab journey with doorstep pickup and experienced mountain pilot.'}</p>

            <div class="route-card-footer">
              <div class="route-price-stack">
                <span class="route-price-label">Starting Base Fare</span>
                <span class="route-price-num">₹${r.startingFare.toLocaleString('en-IN')}</span>
                <span class="route-price-sub">✓ All Tolls & State Tax Included</span>
              </div>
              <div class="route-card-actions">
                <button class="btn btn-outline btn-sm view-itinerary-btn" data-route-id="${r.id}" style="padding: 7px 11px; font-size: 12px;">
                  ℹ️ Details
                </button>
                <button class="btn btn-primary btn-sm quick-book-route-trigger" data-route-id="${r.id}" style="padding: 7px 14px; font-size: 12px;">
                  Book Cab ➔
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join("");

    container.querySelectorAll(".view-itinerary-btn").forEach(btn => {
      btn.addEventListener("click", function () {
        const rId = this.dataset.routeId;
        if (typeof window.openRouteItinerary === "function") window.openRouteItinerary(rId);
      });
    });

    container.querySelectorAll(".quick-book-route-trigger").forEach(btn => {
      btn.addEventListener("click", function () {
        const rId = this.dataset.routeId;
        state.calculator.routeId = rId;
        const select = document.getElementById("calc-route-select");
        if (select) select.value = rId;
        window.scrollTo({ top: document.getElementById("booking-engine").offsetTop - 80, behavior: "smooth" });
        const evt = new Event("change");
        if (select) select.dispatchEvent(evt);
      });
    });
  }

  /* ==========================================================================
     ROUTE ITINERARY & TRAVEL GUIDE MODAL
     ========================================================================== */
  function initRouteItineraryModal() {
    const modal = document.getElementById("route-itinerary-modal");
    const closeBtn = document.getElementById("btn-close-itinerary-modal");
    const closeBtn2 = document.getElementById("btn-close-itinerary-modal-2");
    const titleEl = document.getElementById("itinerary-modal-title");
    const subEl = document.getElementById("itinerary-modal-sub");
    const bodyEl = document.getElementById("itinerary-modal-body");
    const bookBtn = document.getElementById("btn-book-this-itinerary");
    if (!modal) return;

    window.openRouteItinerary = function (routeId) {
      const r = (state.routes || POPULAR_ROUTES).find(item => item.id === routeId) || (state.routes || POPULAR_ROUTES)[0];
      titleEl.textContent = `${r.from} ➔ ${r.to}`;
      subEl.textContent = `Transit Highway: ${r.highways || "Expressway Corridor"} • Distance: ${r.distance} • Est. Time: ${r.duration}`;

      let foodStop = "Tadkewala Gajraula / Shiva Tourist Dhaba (NH-9)";
      let adviceTip = "Early morning 5:30 AM departure recommended to beat Delhi-NCR traffic and reach the hills by afternoon.";
      if (r.id === "haldwani-kainchi" || r.id === "kathgodam-nainital") {
        foodStop = "Bhowali Fruit Market & Pine Forest Tea Point";
        adviceTip = "Kainchi Dham Temple Aarti Timings: 6:30 AM and 7:00 PM. Decent modest clothing required.";
      } else if (r.id === "delhi-dehradun") {
        foodStop = "Cheetal Grand Khatauli (Delhi-Dehradun Highway)";
        adviceTip = "Expressway route via Saharanpur bypass. Smooth wide lanes with zero mountain hairpins.";
      }

      bodyEl.innerHTML = `
        <div style="background: var(--bg-subtle); border-radius: var(--radius-lg); padding: 18px; margin-bottom: 20px;">
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; text-align: center;">
            <div>
              <span style="font-size: 11px; color: var(--text-muted); text-transform: uppercase; font-weight: 700;">DISTANCE</span>
              <div style="font-size: 18px; font-weight: 800; color: var(--brand-dark);">${r.distance}</div>
            </div>
            <div>
              <span style="font-size: 11px; color: var(--text-muted); text-transform: uppercase; font-weight: 700;">EST. TRANSIT TIME</span>
              <div style="font-size: 18px; font-weight: 800; color: var(--brand-primary);">${r.duration}</div>
            </div>
            <div>
              <span style="font-size: 11px; color: var(--text-muted); text-transform: uppercase; font-weight: 700;">STARTING FARE</span>
              <div style="font-size: 18px; font-weight: 800; color: var(--accent-green);">₹${r.startingFare.toLocaleString('en-IN')}</div>
            </div>
          </div>
        </div>

        <div style="margin-bottom: 20px;">
          <h4 style="font-size: 14px; font-weight: 700; color: var(--brand-dark); margin-bottom: 8px;">🛣️ Corridor Overview & Traveler Guide:</h4>
          <p style="font-size: 13.5px; color: var(--text-body); line-height: 1.6; margin-bottom: 14px;">
            ${r.description}
          </p>
          <div style="display: flex; flex-direction: column; gap: 9px; font-size: 13px; background: #F8FAFC; padding: 14px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
            <div><strong style="color: var(--brand-primary);">Main Highway:</strong> ${r.highways}</div>
            <div><strong style="color: var(--brand-primary);">Recommended Food Stop:</strong> ${foodStop}</div>
            <div><strong style="color: var(--brand-primary);">Traveler Advice:</strong> ${adviceTip}</div>
          </div>
        </div>

        <div style="background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: var(--radius-md); padding: 12px 16px; font-size: 12.5px; color: #047857;">
          <strong>🛡️ Hill Safety Guarantee:</strong> Verified mountain veteran driver, sanitized AC cab, and guaranteed motion-sickness smooth acceleration on all mountain curves.
        </div>
      `;

      bookBtn.onclick = function (e) {
        e.preventDefault();
        state.calculator.routeId = r.id;
        document.getElementById("calc-route-select").value = r.id;
        modal.classList.remove("active");
        window.scrollTo({ top: document.getElementById("booking-engine").offsetTop - 80, behavior: "smooth" });
        const evt = new Event("change");
        document.getElementById("calc-route-select").dispatchEvent(evt);
      };

      modal.classList.add("active");
    };

    function closeModal() {
      modal.classList.remove("active");
    }

    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (closeBtn2) closeBtn2.addEventListener("click", closeModal);
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeModal();
    });
  }

  function renderCleanPilgrimageGrid() {
    const container = document.getElementById("pilgrimage-packages-grid");
    if (!container) return;

    container.innerHTML = PILGRIMAGE_PACKAGES.map(p => `
      <div class="package-card-clean">
        <div class="package-img-box">
          <img src="${p.image}" alt="${p.title}" loading="lazy">
          <span class="package-badge-float">${p.badge}</span>
        </div>
        <div class="package-body-clean">
          <div>
            <h3 class="package-title-clean">${p.title}</h3>
            <p class="package-subtitle-clean">${p.deity} • ${p.duration}</p>
            <ul class="package-bullets">
              ${p.highlights.map(h => `<li>${h}</li>`).join("")}
            </ul>
          </div>
          <div class="package-foot-clean">
            <div>
              <span style="font-size: 11px; color: var(--text-muted); display: block;">Package Tariff</span>
              <strong style="font-size: 15px; color: var(--brand-dark);">${p.startingPrice}</strong>
            </div>
            <a href="https://wa.me/918160240124?text=${encodeURIComponent('Hi MVD Travels, I want to book: ' + p.title + ' with experienced hill driver.')}" 
               target="_blank" class="btn btn-whatsapp btn-sm">
              <span>💬</span> WhatsApp
            </a>
          </div>
        </div>
      </div>
    `).join("");
  }

  function renderCleanFleetGrid() {
    const container = document.getElementById("fleet-showcase-grid");
    if (!container) return;

    container.innerHTML = VEHICLE_CATEGORIES.map(v => `
      <div class="fleet-item-clean">
        <div class="fleet-photo-box">
          <img src="${v.image}" alt="${v.name}" loading="lazy">
        </div>
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <h4 style="font-size: 16px; font-weight: 700; color: var(--brand-dark);">${v.name}</h4>
            <span style="font-size: 12px; color: var(--text-muted);">${v.category}</span>
          </div>
          <span class="mini-pill" style="background: var(--brand-primary-soft); color: var(--brand-primary); font-weight: 700;">
            ${v.tag}
          </span>
        </div>
        <div class="fleet-chips-clean">
          <span class="mini-pill">👥 ${v.seating}</span>
          <span class="mini-pill">🧳 ${v.luggage}</span>
          <span class="mini-pill">❄️ AC / Heater</span>
          <span class="mini-pill">⛰️ ${v.hillSuitability} Terrain</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-light); padding-top: 14px;">
          <div>
            <span style="font-size: 11px; color: var(--text-muted); display: block;">Per KM Outstation Rate</span>
            <strong style="font-size: 18px; color: var(--brand-primary);">₹${v.perKmRate} / km</strong>
          </div>
          <button class="btn btn-outline btn-sm quick-select-fleet-btn" data-veh-id="${v.id}">
            Select Cab
          </button>
        </div>
      </div>
    `).join("");

    container.querySelectorAll(".quick-select-fleet-btn").forEach(btn => {
      btn.addEventListener("click", function () {
        state.calculator.vehicleId = this.dataset.vehId;
        document.getElementById("calc-veh-select").value = this.dataset.vehId;
        window.scrollTo({ top: 100, behavior: "smooth" });
        const evt = new Event("change");
        document.getElementById("calc-veh-select").dispatchEvent(evt);
      });
    });
  }

  function renderCleanReviewsGrid() {
    const container = document.getElementById("customer-reviews-grid");
    if (!container) return;

    container.innerHTML = VERIFIED_REVIEWS.map(r => `
      <div class="route-box-modern">
        <div>
          <div style="color: var(--accent-amber); font-size: 15px; margin-bottom: 10px;">★★★★★</div>
          <p style="font-size: 13.5px; color: var(--text-body); line-height: 1.6; font-style: italic; margin-bottom: 16px;">
            "${r.comment}"
          </p>
        </div>
        <div style="display: flex; align-items: center; gap: 12px; border-top: 1px solid var(--border-light); padding-top: 12px;">
          <div style="width: 38px; height: 38px; border-radius: 50%; background: var(--brand-primary); color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700;">
            ${r.name.charAt(0)}
          </div>
          <div>
            <div style="font-weight: 700; font-size: 13px;">${r.name}</div>
            <div style="font-size: 11px; color: var(--text-muted);">${r.tour} • ${r.location}</div>
          </div>
        </div>
      </div>
    `).join("");
  }

  /* ==========================================================================
     4B. INSTAGRAM REELS & CUSTOMER VIDEO STORIES (100% FREE OFFICIAL EMBED)
     ========================================================================== */
  function initInstagramReels() {
    const container = document.getElementById("instagram-reels-container");
    const modal = document.getElementById("reel-player-modal");
    const btnClose = document.getElementById("btn-close-reel-modal");
    const btnClose2 = document.getElementById("btn-close-reel-modal-2");
    if (!container) return;

    renderReelsGrid();

    function renderReelsGrid() {
      container.innerHTML = state.reels.map(r => `
        <div class="reel-card-vertical" style="background: ${r.gradientBg};" data-reel-id="${r.id}">
          <div class="reel-card-top">
            <span class="reel-tag-pill">${r.tag}</span>
            <span class="reel-duration-badge">⏱️ ${r.duration}</span>
          </div>

          <div class="reel-play-btn-center">▶</div>

          <div class="reel-card-bottom">
            <div class="reel-customer-name">
              <span>${r.customerName}</span>
              <span style="color: #38BDF8; font-size: 13px;" title="Verified Customer">✓</span>
            </div>
            <div class="reel-route-sub">
              📍 ${r.route}
            </div>
            <div class="reel-quote-preview">
              "${r.caption}"
            </div>
            <div class="reel-card-actions">
              <span>👁 ${r.views} views</span>
              <span class="reel-play-link">▶ Play Reel ↗</span>
            </div>
          </div>
        </div>
      `).join("");

      // Bind Click to Open Modal
      container.querySelectorAll(".reel-card-vertical").forEach(card => {
        card.addEventListener("click", function () {
          const reelId = this.dataset.reelId;
          const reel = state.reels.find(item => item.id === reelId);
          if (reel) openReelModal(reel);
        });
      });
    }

    function openReelModal(reel) {
      if (!modal) return;
      document.getElementById("reel-modal-customer-name").textContent = reel.customerName;
      document.getElementById("reel-modal-route-name").textContent = `${reel.route} (${reel.vehicle || "Hill Cab"})`;
      document.getElementById("reel-modal-driver").textContent = `👨‍✈️ Verified Mountain Pilot: ${reel.driver}`;
      document.getElementById("reel-modal-caption").textContent = `"${reel.caption}"`;
      document.getElementById("reel-modal-insta-link").href = reel.reelUrl;

      const embedBox = document.getElementById("reel-embed-box");
      embedBox.innerHTML = `
        <div style="width: 100%; height: 100%; position: relative; display: flex; flex-direction: column; justify-content: space-between; padding: 20px; background: ${reel.gradientBg};">
          <!-- Top Reel Header -->
          <div style="display: flex; justify-content: space-between; align-items: center; z-index: 2;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="width: 32px; height: 32px; border-radius: 50%; background: #fff; color: #E1306C; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 14px;">MVD</div>
              <div style="text-align: left;">
                <div style="font-size: 12px; font-weight: 700; color: #fff;">@mvdtravels • Customer Story</div>
                <div style="font-size: 10px; color: #E2E8F0;">Audio: Live Passenger Feedback</div>
              </div>
            </div>
            <span style="background: rgba(0,0,0,0.5); padding: 3px 8px; border-radius: 4px; font-size: 11px;">100% Free Embed</span>
          </div>

          <!-- Video Playback Center Simulation -->
          <div style="text-align: center; z-index: 2;">
            <div style="width: 64px; height: 64px; border-radius: 50%; background: rgba(255,255,255,0.25); backdrop-filter: blur(8px); display: inline-flex; align-items: center; justify-content: center; font-size: 26px; border: 2px solid rgba(255,255,255,0.6); margin-bottom: 12px; cursor: pointer;">
              ▶
            </div>
            <div style="font-size: 15px; font-weight: 700; color: #fff; text-shadow: 0 2px 8px rgba(0,0,0,0.6); margin-bottom: 4px;">
              ${reel.tag}
            </div>
            <div style="font-size: 12px; color: #CBD5E1;">
              ${reel.customerName} sharing their hill travel experience with Kundan Ji & Manish Ji
            </div>
          </div>

          <!-- Reel Bottom Controls & Engagement -->
          <div style="z-index: 2;">
            <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 12px;">
              <div style="text-align: left; max-width: 75%;">
                <div style="font-size: 12px; color: #fff; line-height: 1.4; margin-bottom: 4px;">
                  <strong>@mvdtravels:</strong> ${reel.caption}
                </div>
                <div style="font-size: 11px; color: #FDBA74;">
                  #UttarakhandCab #KainchiDham #SafeHillDriving #MVDTravels
                </div>
              </div>
              <div style="display: flex; flex-direction: column; gap: 8px; align-items: center; font-size: 11px;">
                <span>❤️ ${reel.likes}</span>
                <span>💬 52</span>
                <span>↗ Share</span>
              </div>
            </div>

            <!-- Progress Bar -->
            <div style="width: 100%; height: 3px; background: rgba(255,255,255,0.3); border-radius: 2px; overflow: hidden;">
              <div style="width: 70%; height: 100%; background: #F97316;"></div>
            </div>
          </div>
        </div>
      `;

      modal.classList.add("active");
    }

    function closeReelModal() {
      if (modal) modal.classList.remove("active");
    }

    if (btnClose) btnClose.addEventListener("click", closeReelModal);
    if (btnClose2) btnClose2.addEventListener("click", closeReelModal);
    if (modal) {
      modal.addEventListener("click", function (e) {
        if (e.target === modal) closeReelModal();
      });
    }

    window.renderPublicReels = renderReelsGrid;
  }

  /* ==========================================================================
     5. OPERATIONS ADMIN PORTAL
     ========================================================================== */
  function initAdminDashboard() {
    document.querySelectorAll(".admin-nav-item").forEach(link => {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        document.querySelectorAll(".admin-nav-item").forEach(l => l.classList.remove("active"));
        this.classList.add("active");
        state.adminSection = this.dataset.section;
        renderAdminDashboard();
      });
    });

    initAllocationModal();
    initVoucherModal();
  }

  function renderAdminDashboard() {
    const mainContentArea = document.getElementById("admin-dynamic-content");
    const headerTitle = document.getElementById("admin-header-title-text");
    const headerSub = document.getElementById("admin-header-sub-text");

    document.getElementById("nav-count-enquiries").textContent = state.enquiries.length;
    document.getElementById("nav-count-bookings").textContent = state.bookings.length;
    document.getElementById("nav-count-fleet").textContent = state.fleet.length;
    const reelsCountBadge = document.getElementById("nav-count-reels");
    if (reelsCountBadge) reelsCountBadge.textContent = state.reels.length;
    const routesCountBadge = document.getElementById("nav-count-routes");
    if (routesCountBadge) routesCountBadge.textContent = state.routes.length;

    switch (state.adminSection) {
      case "overview":
        headerTitle.textContent = "Operations Command Center";
        headerSub.textContent = "Real-time dispatch overview, fleet readiness, and active bookings.";
        renderAdminOverview(mainContentArea);
        break;
      case "routes-manager":
        headerTitle.textContent = "Routes & Outstation Rates Manager";
        headerSub.textContent = "Add new routes to your website, update fares, and toggle All India Permit status.";
        renderAdminRoutesManager(mainContentArea);
        break;
      case "enquiries":
        headerTitle.textContent = "Inbound Leads & Enquiries";
        headerSub.textContent = "Website form leads, WhatsApp inquiries, and quote status.";
        renderAdminEnquiries(mainContentArea);
        break;
      case "bookings":
        headerTitle.textContent = "Bookings Master Roster";
        headerSub.textContent = "Confirmed outstation journeys and pilgrimage itineraries.";
        renderAdminBookings(mainContentArea);
        break;
      case "trips":
        headerTitle.textContent = "Live Mountain Dispatch Board";
        headerSub.textContent = "Active trips and driver reporting status across Uttarakhand.";
        renderAdminTrips(mainContentArea);
        break;
      case "fleet":
        headerTitle.textContent = "Fleet Inventory & RTO Compliance";
        headerSub.textContent = "Vehicle registry, RC/Insurance/Permit expiry tracking.";
        renderAdminFleet(mainContentArea);
        break;
      case "drivers":
        headerTitle.textContent = "Hill-Certified Pilot Directory";
        headerSub.textContent = "Experienced mountain pilots, license validity, and safety ratings.";
        renderAdminDrivers(mainContentArea);
        break;
      case "reels":
        headerTitle.textContent = "Instagram Reels & Video Reviews";
        headerSub.textContent = "Manage 100% free video testimonials embedded directly from your Instagram page.";
        renderAdminReels(mainContentArea);
        break;
      case "reports":
        headerTitle.textContent = "Analytics & Route Performance";
        headerSub.textContent = "Monthly revenue summaries and fleet utilization rates.";
        renderAdminReports(mainContentArea);
        break;
      case "settings":
        headerTitle.textContent = "System Settings & Roles";
        headerSub.textContent = "Access permissions and rate-card engine configuration.";
        renderAdminSettings(mainContentArea);
        break;
      default:
        renderAdminOverview(mainContentArea);
    }
  }

  function renderAdminOverview(container) {
    const totalRev = state.bookings.reduce((sum, b) => sum + (b.fareQuoted || 0), 0);
    const availableCabs = state.fleet.filter(f => f.status === "Available").length;

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top">
            <span style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Inbound Leads</span>
            <span style="font-size: 20px;">📥</span>
          </div>
          <div class="kpi-val">${state.enquiries.length}</div>
          <span style="font-size: 12px; color: var(--accent-green); font-weight: 600;">↑ 4 new today</span>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Active Trips</span>
            <span style="font-size: 20px;">🚖</span>
          </div>
          <div class="kpi-val">${state.bookings.filter(b => b.status === 'In Progress').length}</div>
          <span style="font-size: 12px; color: var(--text-muted);">All running on time</span>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Available Cabs</span>
            <span style="font-size: 20px;">🚗</span>
          </div>
          <div class="kpi-val">${availableCabs} / ${state.fleet.length}</div>
          <span style="font-size: 12px; color: var(--accent-blue); font-weight: 600;">Ready for immediate dispatch</span>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Booked Revenue</span>
            <span style="font-size: 20px;">💰</span>
          </div>
          <div class="kpi-val">₹${totalRev.toLocaleString('en-IN')}</div>
          <span style="font-size: 12px; color: var(--accent-green); font-weight: 600;">October bookings</span>
        </div>
      </div>

      <div class="admin-card">
        <div class="admin-card-header">
          <h3 style="font-size: 15px; font-weight: 700;">Recent Confirmed Bookings</h3>
          <button class="btn btn-primary btn-sm" id="btn-quick-allocate">
            + Allocate Cab & Driver
          </button>
        </div>
        <div style="overflow-x: auto;">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Booking Ref</th>
                <th>Passenger</th>
                <th>Route & Schedule</th>
                <th>Assigned Cab & Pilot</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${state.bookings.map(b => `
                <tr>
                  <td><strong style="color: var(--brand-primary);">${b.refId}</strong></td>
                  <td>
                    <strong>${b.customerName}</strong>
                    <div style="font-size: 11px; color: var(--text-muted);">${b.phone}</div>
                  </td>
                  <td>
                    <div>${b.route}</div>
                    <div style="font-size: 11px; color: var(--text-muted);">${b.pickupDate} at ${b.pickupTime}</div>
                  </td>
                  <td>
                    <div>${b.vehiclePlate} (${b.vehicleModel})</div>
                    <div style="font-size: 11px; color: var(--accent-green); font-weight: 600;">Pilot: ${b.driverName}</div>
                  </td>
                  <td>
                    <span class="status-pill status-${b.status.toLowerCase().replace(' ', '')}">
                      ${b.status}
                    </span>
                  </td>
                  <td>
                    <button class="btn btn-outline btn-sm view-voucher-trigger" data-ref="${b.refId}">
                      Voucher
                    </button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("btn-quick-allocate").addEventListener("click", openAllocationModal);
    attachVoucherListeners(container);
  }

  function renderAdminEnquiries(container) {
    container.innerHTML = `
      <div class="admin-card">
        <div class="admin-card-header">
          <h3 style="font-size: 15px; font-weight: 700;">Inbound Customer Leads</h3>
        </div>
        <table class="admin-table">
          <thead>
            <tr>
              <th>Lead ID</th>
              <th>Customer</th>
              <th>Requested Route</th>
              <th>Dates & Cab</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${state.enquiries.map(enq => `
              <tr>
                <td><strong style="color: var(--brand-primary);">${enq.id}</strong></td>
                <td>
                  <strong>${enq.name}</strong>
                  <div style="font-size: 11px; color: var(--text-muted);">${enq.phone}</div>
                </td>
                <td>${enq.route}</td>
                <td>${enq.dates} (${enq.vehicleType})</td>
                <td><span class="status-pill status-${enq.status.toLowerCase()}">${enq.status}</span></td>
                <td>
                  <a href="https://wa.me/${enq.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent('Hi ' + enq.name + ', Greetings from MVD Travels Haldwani! Regarding your trip request for ' + enq.route + '...')}" 
                     target="_blank" class="btn btn-whatsapp btn-sm">
                    💬 Send Quote
                  </a>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderAdminBookings(container) {
    renderAdminOverview(container);
  }

  function renderAdminTrips(container) {
    container.innerHTML = `
      <div class="admin-card">
        <div class="admin-card-header">
          <h3 style="font-size: 15px; font-weight: 700;">Live Dispatch & Mountain Tracking</h3>
        </div>
        <table class="admin-table">
          <thead>
            <tr>
              <th>Trip Ref</th>
              <th>Assigned Pilot & Cab</th>
              <th>Route</th>
              <th>Pickup Schedule</th>
              <th>Live Status</th>
            </tr>
          </thead>
          <tbody>
            ${state.bookings.map(b => `
              <tr>
                <td><strong style="color: var(--brand-primary);">${b.refId}</strong></td>
                <td>
                  <strong>${b.driverName}</strong> (${b.driverPhone})
                  <div style="font-size: 11px; color: var(--text-muted);">${b.vehiclePlate} (${b.vehicleModel})</div>
                </td>
                <td>${b.route}</td>
                <td>${b.pickupDate} at ${b.pickupTime}</td>
                <td>
                  <span class="status-pill status-${b.status.toLowerCase().replace(' ', '')}">
                    ${b.status}
                  </span>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderAdminFleet(container) {
    container.innerHTML = `
      <div class="admin-card">
        <div class="admin-card-header">
          <h3 style="font-size: 15px; font-weight: 700;">Vehicle Registry & Compliance</h3>
        </div>
        <table class="admin-table">
          <thead>
            <tr>
              <th>Plate Number</th>
              <th>Model & Category</th>
              <th>Assigned Pilot</th>
              <th>Compliance Status</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${state.fleet.map(v => `
              <tr>
                <td><strong>${v.plate}</strong></td>
                <td>${v.model} (${v.year})</td>
                <td>${v.assignedDriver}</td>
                <td>
                  ${v.complianceOk ? '<span class="status-pill status-confirmed">✓ Papers Valid</span>' : '<span class="status-pill status-cancelled">⚠️ ' + v.complianceWarning + '</span>'}
                </td>
                <td><span class="status-pill status-${v.status.toLowerCase().replace(' ', '')}">${v.status}</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderAdminDrivers(container) {
    container.innerHTML = `
      <div class="admin-card">
        <div class="admin-card-header">
          <h3 style="font-size: 15px; font-weight: 700;">Hill-Certified Pilot Directory</h3>
        </div>
        <table class="admin-table">
          <thead>
            <tr>
              <th>Pilot Name</th>
              <th>Hill Terrain Experience</th>
              <th>Phone</th>
              <th>License No</th>
              <th>Rating & Trips</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${state.drivers.map(d => `
              <tr>
                <td>
                  <strong>${d.name}</strong>
                  <div style="font-size: 11px; color: var(--brand-primary);">${d.badge}</div>
                </td>
                <td>${d.hillExperience}</td>
                <td><a href="tel:${d.phone}" style="color: var(--accent-blue); font-weight: 600;">${d.phone}</a></td>
                <td><code>${d.dlNumber}</code></td>
                <td><strong style="color: var(--accent-amber);">★ ${d.rating}</strong> (${d.tripsCompleted} Trips)</td>
                <td><span class="status-pill status-${d.status.toLowerCase().replace(' ', '')}">${d.status}</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderAdminReports(container) {
    container.innerHTML = `
      <div class="admin-card" style="padding: 24px;">
        <h3 style="font-size: 16px; margin-bottom: 16px;">Top Revenue Corridors (October 2026)</h3>
        <div style="display: flex; flex-direction: column; gap: 14px;">
          <div>
            <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 4px;">
              <strong>Delhi ↔ Haldwani Corridor</strong>
              <span>₹1,48,000 (42%)</span>
            </div>
            <div style="height: 8px; background: #E2E8F0; border-radius: 4px; overflow: hidden;">
              <div style="width: 42%; height: 100%; background: var(--brand-primary);"></div>
            </div>
          </div>
          <div>
            <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 4px;">
              <strong>Kainchi Dham & Temple Tours</strong>
              <span>₹98,500 (28%)</span>
            </div>
            <div style="height: 8px; background: #E2E8F0; border-radius: 4px; overflow: hidden;">
              <div style="width: 28%; height: 100%; background: var(--accent-green);"></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }


  function renderAdminSettings(container) {
    const currentTheme = localStorage.getItem("mvd_active_theme") || "emerald";

    container.innerHTML = `
      <!-- Brand Theme & Styling White-Label Suite -->
      <div class="admin-card" style="margin-bottom: 24px;">
        <div class="admin-card-header">
          <div>
            <h3 style="font-size: 16px; font-weight: 800; color: var(--brand-dark); margin: 0 0 4px 0;">🎨 Brand Color Themes & White-Label Customization</h3>
            <span style="font-size: 12px; color: var(--text-muted);">Website ka color palette yahan se live change karein. Ek click me customer website aur admin portal dono re-brand ho jayenge.</span>
          </div>
          <span class="status-pill status-confirmed">Live System Sync</span>
        </div>
        <div style="padding: 24px;">
          <div class="theme-cards-admin-grid">
            <div class="theme-admin-card ${currentTheme === 'emerald' ? 'active' : ''}" data-theme="emerald">
              <div class="theme-preview-strip" style="background: linear-gradient(135deg, #0F4C3A 0%, #D4AF37 100%);"></div>
              <div class="theme-admin-card-body">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                  <strong style="font-size: 14px; color: #0F172A;">🌲 Pine Emerald & Gold</strong>
                  ${currentTheme === 'emerald' ? '<span class="status-pill status-confirmed">Active</span>' : ''}
                </div>
                <div style="font-size: 12px; color: var(--text-muted); margin-bottom: 14px; line-height: 1.45;">
                  Devbhoomi pine hills, lush Kedarnath valleys & luxury champagne gold accents.
                </div>
                <button class="btn btn-sm ${currentTheme === 'emerald' ? 'btn-primary' : 'btn-outline'} btn-apply-theme" data-theme="emerald" style="width: 100%; justify-content: center;">
                  ${currentTheme === 'emerald' ? '✓ Currently Active' : 'Apply Pine Emerald'}
                </button>
              </div>
            </div>

            <div class="theme-admin-card ${currentTheme === 'blue' ? 'active' : ''}" data-theme="blue">
              <div class="theme-preview-strip" style="background: linear-gradient(135deg, #1E40AF 0%, #38BDF8 100%);"></div>
              <div class="theme-admin-card-body">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                  <strong style="font-size: 14px; color: #0F172A;">🏔️ Royal Himalayan Blue</strong>
                  ${currentTheme === 'blue' ? '<span class="status-pill status-confirmed">Active</span>' : ''}
                </div>
                <div style="font-size: 12px; color: var(--text-muted); margin-bottom: 14px; line-height: 1.45;">
                  Aviation clear skies, pristine glaciers & high-trust corporate travel grade.
                </div>
                <button class="btn btn-sm ${currentTheme === 'blue' ? 'btn-primary' : 'btn-outline'} btn-apply-theme" data-theme="blue" style="width: 100%; justify-content: center;">
                  ${currentTheme === 'blue' ? '✓ Currently Active' : 'Apply Royal Blue'}
                </button>
              </div>
            </div>

            <div class="theme-admin-card ${currentTheme === 'amber' ? 'active' : ''}" data-theme="amber">
              <div class="theme-preview-strip" style="background: linear-gradient(135deg, #D97706 0%, #1E293B 100%);"></div>
              <div class="theme-admin-card-body">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                  <strong style="font-size: 14px; color: #0F172A;">🌅 Sunset Amber & Navy</strong>
                  ${currentTheme === 'amber' ? '<span class="status-pill status-confirmed">Active</span>' : ''}
                </div>
                <div style="font-size: 12px; color: var(--text-muted); margin-bottom: 14px; line-height: 1.45;">
                  Warm Himalayan twilight, vibrant spiritual energy & rich navy contrast.
                </div>
                <button class="btn btn-sm ${currentTheme === 'amber' ? 'btn-primary' : 'btn-outline'} btn-apply-theme" data-theme="amber" style="width: 100%; justify-content: center;">
                  ${currentTheme === 'amber' ? '✓ Currently Active' : 'Apply Sunset Amber'}
                </button>
              </div>
            </div>

            <div class="theme-admin-card ${currentTheme === 'terracotta' ? 'active' : ''}" data-theme="terracotta">
              <div class="theme-preview-strip" style="background: linear-gradient(135deg, #C2410C 0%, #475569 100%);"></div>
              <div class="theme-admin-card-body">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                  <strong style="font-size: 14px; color: #0F172A;">🍂 Warm Terracotta</strong>
                  ${currentTheme === 'terracotta' ? '<span class="status-pill status-confirmed">Active</span>' : ''}
                </div>
                <div style="font-size: 12px; color: var(--text-muted); margin-bottom: 14px; line-height: 1.45;">
                  Rustic hill brick, organic pottery tones & contemporary Scandinavian luxury.
                </div>
                <button class="btn btn-sm ${currentTheme === 'terracotta' ? 'btn-primary' : 'btn-outline'} btn-apply-theme" data-theme="terracotta" style="width: 100%; justify-content: center;">
                  ${currentTheme === 'terracotta' ? '✓ Currently Active' : 'Apply Terracotta'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Role-Based Access Card -->
      <div class="admin-card" style="padding: 24px;">
        <h3 style="font-size: 16px; margin-bottom: 16px;">Role-Based Access</h3>
        <p style="font-size: 13px; color: var(--text-muted); margin-bottom: 16px;">Kundan Singh (Super Admin) • Manish Joshi (Operations Lead)</p>
        <div style="font-size: 12px; color: var(--accent-green);">✓ Least-privilege security enforced. Financials restricted to owners.</div>
      </div>
    `;

    // Attach listeners to theme buttons and cards
    container.querySelectorAll(".btn-apply-theme, .theme-admin-card").forEach(element => {
      element.addEventListener("click", function (e) {
        const theme = this.dataset.theme;
        if (!theme) return;
        applyTheme(theme);
        renderAdminSettings(container);
      });
    });
  }

  function renderAdminReels(container) {
    container.innerHTML = `
      <div style="background: linear-gradient(135deg, #0B132B 0%, #1E293B 100%); border-radius: var(--radius-lg); padding: 24px; color: #fff; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px;">
        <div>
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
            <span style="font-size: 24px;">📸</span>
            <h3 style="color: #fff; margin: 0; font-size: 18px;">Instagram Video Reviews Manager (100% Free Integration)</h3>
          </div>
          <p style="font-size: 13px; color: #CBD5E1; margin: 0; max-width: 680px; line-height: 1.5;">
            Aap jo bhi customer reviews apne Instagram page par Reels ke roop mein upload karte hain, 
            unka link bas yahan paste karein. Yeh bina kisi monthly charge (₹0/month) ke public website par turant live ho jayega.
          </p>
        </div>
        <div style="background: rgba(16, 185, 129, 0.15); border: 1px solid #10B981; color: #A7F3D0; padding: 8px 16px; border-radius: var(--radius-pill); font-size: 12px; font-weight: 700;">
          ✓ ₹0 API Cost • Meta Official Embed
        </div>
      </div>

      <!-- Add New Reel Form Card -->
      <div class="admin-card" style="margin-bottom: 24px;">
        <div class="admin-card-header">
          <strong style="font-size: 14px; color: var(--brand-dark);">➕ Publish New Customer Video Reel to Website</strong>
          <span style="font-size: 12px; color: var(--text-muted);">Takes 10 seconds to publish</span>
        </div>
        <div style="padding: 24px;">
          <form id="admin-add-reel-form">
            <div style="display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 16px; margin-bottom: 16px;">
              <div>
                <label style="display: block; font-size: 11px; font-weight: 700; color: var(--text-muted); margin-bottom: 6px;">INSTAGRAM REEL URL / LINK *</label>
                <input type="url" class="input-box" id="admin-reel-url" placeholder="https://www.instagram.com/reel/Cxxxxxx/" required value="https://www.instagram.com/reel/C_live_demo/">
              </div>
              <div>
                <label style="display: block; font-size: 11px; font-weight: 700; color: var(--text-muted); margin-bottom: 6px;">CUSTOMER / FAMILY NAME *</label>
                <input type="text" class="input-box" id="admin-reel-customer" placeholder="e.g. Verma Family (Lucknow)" required>
              </div>
              <div>
                <label style="display: block; font-size: 11px; font-weight: 700; color: var(--text-muted); margin-bottom: 6px;">TOUR ROUTE *</label>
                <input type="text" class="input-box" id="admin-reel-route" placeholder="e.g. Delhi to Kainchi Dham" required>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 2fr auto; gap: 16px; align-items: flex-end;">
              <div>
                <label style="display: block; font-size: 11px; font-weight: 700; color: var(--text-muted); margin-bottom: 6px;">DRIVER ALLOCATED</label>
                <select class="input-box" id="admin-reel-driver">
                  <option value="Kundan Singh Ji">Kundan Singh Ji (Founder Pilot)</option>
                  <option value="Manish Joshi Ji">Manish Joshi Ji (Mountain Specialist)</option>
                  <option value="Ramesh Chandra Ji">Ramesh Chandra Ji (Chaar Dham Veteran)</option>
                  <option value="Harish Bisht Ji">Harish Bisht Ji (Night Specialist)</option>
                </select>
              </div>
              <div>
                <label style="display: block; font-size: 11px; font-weight: 700; color: var(--text-muted); margin-bottom: 6px;">CUSTOMER FEEDBACK QUOTE *</label>
                <input type="text" class="input-box" id="admin-reel-caption" placeholder="e.g. Bhot smooth pahadi driving thi, family ne enjoy kiya." required>
              </div>
              <div>
                <button type="submit" class="btn btn-primary" style="height: 52px; padding: 0 24px;">
                  <span>🚀 Publish Reel Live</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <!-- Published Reels Roster -->
      <div class="admin-card">
        <div class="admin-card-header">
          <strong style="font-size: 14px; color: var(--brand-dark);">Currently Live Video Reviews on Website (${state.reels.length})</strong>
          <span class="status-pill status-confirmed">Live on Homepage</span>
        </div>
        <table class="admin-table">
          <thead>
            <tr>
              <th>Tag & Duration</th>
              <th>Customer Name</th>
              <th>Route Corridor</th>
              <th>Driver Pilot</th>
              <th>Views / Likes</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${state.reels.map((r, idx) => `
              <tr>
                <td>
                  <span class="status-pill status-progress">${r.tag}</span>
                  <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">⏱️ ${r.duration}</div>
                </td>
                <td>
                  <strong>${r.customerName}</strong>
                  <div style="font-size: 11px; color: var(--text-muted); font-style: italic;">"${r.caption.substring(0, 48)}..."</div>
                </td>
                <td>${r.route}</td>
                <td><strong>${r.driver}</strong></td>
                <td>
                  <span style="font-weight: 700; color: var(--brand-primary);">${r.views}</span> views
                </td>
                <td>
                  <button class="btn btn-outline btn-sm btn-delete-reel" data-index="${idx}" data-reel-id="${r.id}" style="color: var(--accent-red); border-color: #FCA5A5;">
                    Delete
                  </button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;

    // Handle Form Submit
    const form = document.getElementById("admin-add-reel-form");
    if (form) {
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        const url = document.getElementById("admin-reel-url").value.trim();
        const customer = document.getElementById("admin-reel-customer").value.trim();
        const route = document.getElementById("admin-reel-route").value.trim();
        const driver = document.getElementById("admin-reel-driver").value.trim();
        const caption = document.getElementById("admin-reel-caption").value.trim();

        const { ok, data } = await apiFetch("/api/v1/admin/reels", {
          method: "POST",
          body: JSON.stringify({ customerName: customer, route, driver, caption, reelUrl: url })
        });
        if (!ok || !data.reel) {
          alert(data.error || "Failed to publish reel.");
          return;
        }

        state.reels.unshift(data.reel);
        if (typeof window.renderPublicReels === "function") window.renderPublicReels();
        renderAdminReels(container);
        const countBadge = document.getElementById("nav-count-reels");
        if (countBadge) countBadge.textContent = state.reels.length;
        alert(`🎉 Naya Customer Reel Website par Live ho gaya hai!\nCustomer: ${customer}\nRoute: ${route}`);
      });
    }

    // Handle Delete
    container.querySelectorAll(".btn-delete-reel").forEach(btn => {
      btn.addEventListener("click", async function () {
        const reelId = this.dataset.reelId;
        if (confirm("Kya aap sach me is reel review ko website se hatana chahte hain?")) {
          const { ok, data } = await apiFetch(`/api/v1/admin/reels/${encodeURIComponent(reelId)}`, {
            method: "DELETE"
          });
          if (!ok) {
            alert(data.error || "Failed to delete reel.");
            return;
          }
          state.reels = state.reels.filter(r => r.id !== reelId);
          if (typeof window.renderPublicReels === "function") window.renderPublicReels();
          renderAdminReels(container);
          const countBadge = document.getElementById("nav-count-reels");
          if (countBadge) countBadge.textContent = state.reels.length;
        }
      });
    });
  }

  /* ==========================================================================
     ADMIN: ROUTES & RATES MANAGER (Self-Service Route Publishing)
     ========================================================================== */
  function renderAdminRoutesManager(container) {
    const totalRoutes = state.routes.length;
    const ukRoutes = state.routes.filter(r => r.category === "uttarakhand").length;
    const indiaRoutes = state.routes.filter(r => r.category === "all-india").length;

    container.innerHTML = `
      <div style="background: linear-gradient(135deg, #0F172A 0%, #1E293B 100%); border-radius: var(--radius-xl); padding: 24px 28px; color: #FFFFFF; margin-bottom: 28px; display: flex; justify-content: space-between; align-items: center; border: 1px solid rgba(245, 158, 11, 0.3); flex-wrap: wrap; gap: 16px;">
        <div>
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 6px;">
            <span style="font-size: 24px;">🗺️</span>
            <h3 style="color: #FFFFFF; font-size: 18px; font-weight: 800;">Self-Service Route & Fare Publishing System</h3>
            <span class="status-pill status-confirmed">Live Front-End Sync</span>
          </div>
          <p style="color: #CBD5E1; font-size: 13px; max-width: 720px; line-height: 1.5;">
            Kundan Ji & Manish Ji: Kal ke din aapko koi bhi naya route add karna ho (jaise Delhi-Rishikesh, Haldwani-Chandigarh, Jaipur ya Ayodhya), toh aap yahan se direct publish kar sakte hain. Developer ko call karne ki bilkul zaroorat nahi hai! Form bharte hi website par scenic photo ke sath live ho jayega.
          </p>
        </div>
        <button id="btn-reset-default-routes" class="btn btn-outline btn-sm" style="color: #E2E8F0; border-color: rgba(255,255,255,0.2); background: rgba(255,255,255,0.06); font-size: 11.5px;">
          🔄 Reset Default Routes
        </button>
      </div>

      <!-- Add New Route Card -->
      <div class="admin-route-form-card">
        <div class="admin-route-form-title">
          <span>➕</span> Naya Route Add Karein (Publish New Route Live)
        </div>
        <div class="admin-route-form-sub">
          Form fill karke "Publish Route Live" par click karein. Yeh route website par 'Popular Routes' section mein photo ke sath aur Booking Calculator dropdown mein turant dikhne lagega.
        </div>

        <form id="admin-add-route-form">
          <div class="route-form-grid">
            <div class="form-group-half">
              <label class="form-label-clean">📍 Kahan Se (Pickup Origin):</label>
              <input type="text" id="route-input-from" class="form-input-clean" placeholder="e.g. Delhi-NCR / IGI Airport" required />
            </div>

            <div class="form-group-half">
              <label class="form-label-clean">🎯 Kahan Tak (Destination):</label>
              <input type="text" id="route-input-to" class="form-input-clean" placeholder="e.g. Rishikesh / Haridwar" required />
            </div>

            <div class="form-group-half">
              <label class="form-label-clean">🏷️ Category (Kahan Ka Route Hai):</label>
              <select id="route-input-category" class="form-input-clean" required>
                <option value="uttarakhand">🏔️ Uttarakhand & Hills</option>
                <option value="all-india" selected>🇮🇳 All India Outstation (Rajasthan / UP / Haryana)</option>
                <option value="airport-railway">✈️ Airport / Railway Transit</option>
              </select>
            </div>

            <div class="form-group-half">
              <label class="form-label-clean">📏 Distance (Kilometers):</label>
              <input type="text" id="route-input-distance" class="form-input-clean" placeholder="e.g. 240 km" required />
            </div>

            <div class="form-group-half">
              <label class="form-label-clean">⏱️ Approx Travel Time:</label>
              <input type="text" id="route-input-duration" class="form-input-clean" placeholder="e.g. 5 - 5.5 Hours" required />
            </div>

            <div class="form-group-half">
              <label class="form-label-clean">🛣️ Highway / Route Via:</label>
              <input type="text" id="route-input-highways" class="form-input-clean" placeholder="e.g. Meerut Expressway / NH-58" required />
            </div>

            <div class="form-group-half">
              <label class="form-label-clean">💰 Starting Base Fare (₹):</label>
              <input type="number" id="route-input-fare" class="form-input-clean" placeholder="e.g. 3800" required />
            </div>

            <div class="form-group-half">
              <label class="form-label-clean">🇮🇳 Permit Status Badge:</label>
              <select id="route-input-permit" class="form-input-clean">
                <option value="🇮🇳 All India Tourist Permit">🇮🇳 All India Tourist Permit (AITP)</option>
                <option value="🏔️ Scenic Mountain Ghat">🏔️ Scenic Mountain Ghat (Uttarakhand)</option>
                <option value="✈️ Airport On-Time Catch">✈️ Airport On-Time Catch</option>
                <option value="🛕 Sacred Pilgrimage Corridor">🛕 Sacred Pilgrimage Corridor</option>
              </select>
            </div>

            <div class="form-group-half">
              <label class="form-label-clean">📸 Scenic Image Banner:</label>
              <select id="route-input-image" class="form-input-clean">
                <option value="images/route_expressway.jpg">🛣️ 6-Lane Expressway (Highways / Outstation)</option>
                <option value="images/route_pine_hills.jpg">🌲 Himalayan Mountain Ghats (Pines & Valley)</option>
                <option value="images/temple_banner.jpg">🛕 Sacred Temple / Ashram (Pilgrimage)</option>
                <option value="images/lake_banner.jpg">⛵ Scenic Lake / Nainital (Tourist Spot)</option>
                <option value="images/hero_banner.jpg">⛰️ Majestic Snow Peaks Panorama</option>
              </select>
            </div>

            <div class="form-group-full">
              <label class="form-label-clean">📍 Key Corridor Stops (Comma separated):</label>
              <input type="text" id="route-input-stops" class="form-input-clean" placeholder="e.g. Delhi Akshardham, Meerut Bypass, Muzaffarnagar, Roorkee, Haridwar, Rishikesh" />
            </div>

            <div class="form-group-full">
              <label class="form-label-clean">📝 Route Description (Website Display Summary):</label>
              <textarea id="route-input-desc" class="form-input-clean" rows="2" placeholder="e.g. Fast expressway connectivity with verified All India Tourist Permit. Seamless doorstep pickup across NCR."></textarea>
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 12px;">
            <button type="submit" class="btn btn-primary">
              <span>🚀</span> Publish Route Live to Website
            </button>
          </div>
        </form>
      </div>

      <!-- Published Routes Master Table -->
      <div class="admin-card">
        <div class="admin-card-header">
          <div>
            <h4 style="font-size: 15px; font-weight: 700; color: var(--brand-dark);">Currently Published Routes (${totalRoutes} Active)</h4>
            <span style="font-size: 12px; color: var(--text-muted);">${ukRoutes} Uttarakhand Hills • ${indiaRoutes} All India Outstation</span>
          </div>
        </div>

        <div style="overflow-x: auto;">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Photo</th>
                <th>Route Path</th>
                <th>Category</th>
                <th>Permit Type</th>
                <th>Distance & Time</th>
                <th>Starting Fare</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${state.routes.map((r, idx) => `
                <tr>
                  <td>
                    <img src="${r.image || 'images/route_expressway.jpg'}" alt="${r.from}" class="admin-route-thumbnail" />
                  </td>
                  <td>
                    <strong style="color: var(--brand-dark); font-size: 13.5px;">${r.from} ➔ ${r.to}</strong>
                    <div style="font-size: 11px; color: var(--text-muted);">${r.highways || ''}</div>
                  </td>
                  <td>
                    <span class="route-badge-pill ${r.category === 'all-india' ? 'route-badge-aitp' : 'route-badge-hill'}">
                      ${r.category === 'all-india' ? '🇮🇳 All India' : r.category === 'airport-railway' ? '✈️ Airport' : '🏔️ Uttarakhand'}
                    </span>
                  </td>
                  <td>
                    <span style="font-size: 11.5px; font-weight: 600; color: #475569;">
                      ${r.permitBadge || (r.category === 'all-india' ? 'All India Permit' : 'Hill Corridor')}
                    </span>
                  </td>
                  <td>
                    <div style="font-size: 12px; font-weight: 600;">📏 ${r.distance}</div>
                    <div style="font-size: 11px; color: var(--text-muted);">⏱️ ${r.duration}</div>
                  </td>
                  <td>
                    <strong style="color: var(--brand-primary); font-size: 15px;">₹${r.startingFare.toLocaleString('en-IN')}</strong>
                  </td>
                  <td>
                    <div style="display: flex; gap: 6px;">
                      <button class="btn btn-outline btn-sm btn-delete-route" data-route-id="${r.id}" style="padding: 4px 8px; font-size: 11px; color: #DC2626; border-color: #FECACA;">
                        🗑️ Remove
                      </button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Handle Form Submit
    const form = document.getElementById("admin-add-route-form");
    if (form) {
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        const from = document.getElementById("route-input-from").value.trim();
        const to = document.getElementById("route-input-to").value.trim();
        const category = document.getElementById("route-input-category").value;
        const distance = document.getElementById("route-input-distance").value.trim();
        const duration = document.getElementById("route-input-duration").value.trim();
        const highways = document.getElementById("route-input-highways").value.trim();
        const startingFare = parseInt(document.getElementById("route-input-fare").value.trim(), 10) || 3500;
        const permitBadge = document.getElementById("route-input-permit").value;
        const image = document.getElementById("route-input-image").value;
        const rawStops = document.getElementById("route-input-stops").value.trim();
        const desc = document.getElementById("route-input-desc").value.trim();

        const stops = rawStops ? rawStops.split(",").map(s => s.trim()).filter(Boolean) : [from, to];

        const { ok, data } = await apiFetch("/api/v1/admin/routes", {
          method: "POST",
          body: JSON.stringify({
            from, to, category, distance, duration, highways,
            startingFare, permitBadge, image, stops, description: desc
          })
        });
        if (!ok || !data.route) {
          alert(data.error || "Failed to publish route.");
          return;
        }

        state.routes.unshift(data.route);
        renderCleanRoutesGrid();
        if (typeof window.reloadBookingRoutesDropdown === "function") {
          window.reloadBookingRoutesDropdown();
        }
        renderAdminRoutesManager(container);
        const countBadge = document.getElementById("nav-count-routes");
        if (countBadge) countBadge.textContent = state.routes.length;

        alert(`✅ Route "${from} ➔ ${to}" website par publish ho gaya hai!\n\nPopular Routes section aur Booking Calculator dono mein add ho gaya hai.`);
      });
    }

    // Handle Delete Route
    container.querySelectorAll(".btn-delete-route").forEach(btn => {
      btn.addEventListener("click", async function () {
        const rId = this.dataset.routeId;
        if (confirm("Kya aap sach me is route ko website se hatana chahte hain?")) {
          const { ok, data } = await apiFetch(`/api/v1/admin/routes/${encodeURIComponent(rId)}`, {
            method: "DELETE"
          });
          if (!ok) {
            alert(data.error || "Failed to delete route.");
            return;
          }
          state.routes = state.routes.filter(r => r.id !== rId);
          renderCleanRoutesGrid();
          if (typeof window.reloadBookingRoutesDropdown === "function") {
            window.reloadBookingRoutesDropdown();
          }
          renderAdminRoutesManager(container);
          const countBadge = document.getElementById("nav-count-routes");
          if (countBadge) countBadge.textContent = state.routes.length;
        }
      });
    });

    // Handle Reset Default Routes
    const resetBtn = document.getElementById("btn-reset-default-routes");
    if (resetBtn) {
      resetBtn.addEventListener("click", async function () {
        if (confirm("Kya aap sabhi routes ko original default corridors me reset karna chahte hain?")) {
          const { ok, data } = await apiFetch("/api/v1/admin/routes/reset", {
            method: "POST"
          });
          if (!ok || !Array.isArray(data.routes)) {
            alert(data.error || "Failed to reset routes.");
            return;
          }
          state.routes = data.routes;
          renderCleanRoutesGrid();
          if (typeof window.reloadBookingRoutesDropdown === "function") {
            window.reloadBookingRoutesDropdown();
          }
          renderAdminRoutesManager(container);
          const countBadge = document.getElementById("nav-count-routes");
          if (countBadge) countBadge.textContent = state.routes.length;
          alert("Default routes restored successfully!");
        }
      });
    }
  }

  /* ==========================================================================
     6. CONFLICT-FREE ALLOCATION MODAL
     ========================================================================== */
  function initAllocationModal() {
    const modal = document.getElementById("allocation-modal");
    const closeBtn = document.getElementById("close-allocation-modal");
    const cancelBtn = document.getElementById("cancel-allocation-btn");
    const form = document.getElementById("allocation-form");
    const vehSelect = document.getElementById("alloc-vehicle-select");
    const drvSelect = document.getElementById("alloc-driver-select");
    const dateInput = document.getElementById("alloc-date-input");
    const conflictAlert = document.getElementById("alloc-conflict-alert");

    window.refreshAllocationDropdowns = function () {
      vehSelect.innerHTML = `<option value="">Select Vehicle...</option>` +
        state.fleet.map(v => `<option value="${v.id}">${v.plate} — ${v.model} (${v.status})</option>`).join("");

      drvSelect.innerHTML = `<option value="">Select Pilot...</option>` +
        state.drivers.map(d => `<option value="${d.id}">${d.name} — ${d.badge} (${d.status})</option>`).join("");
    };
    window.refreshAllocationDropdowns();

    vehSelect.addEventListener("change", runConflictCheck);
    drvSelect.addEventListener("change", runConflictCheck);
    dateInput.addEventListener("change", runConflictCheck);

    function runConflictCheck() {
      const selectedVeh = state.fleet.find(v => v.id === vehSelect.value);
      const selectedDrv = state.drivers.find(d => d.id === drvSelect.value);
      const date = dateInput.value;

      let conflict = false;
      let msg = "";

      if (selectedVeh && selectedVeh.status === "On Trip" && date === "2026-10-17") {
        conflict = true;
        msg = `CONFLICT DETECTED: Vehicle ${selectedVeh.plate} (${selectedVeh.model}) is currently marked "On Trip"! Please choose an Available cab.`;
      } else if (selectedDrv && selectedDrv.status === "On Trip" && date === "2026-10-17") {
        conflict = true;
        msg = `CONFLICT DETECTED: Pilot ${selectedDrv.name} is currently driving on an active trip! Please choose an Available driver.`;
      }

      if (conflict) {
        conflictAlert.style.display = "flex";
        conflictAlert.querySelector(".conflict-msg-text").textContent = msg;
        document.getElementById("confirm-allocation-btn").disabled = true;
        document.getElementById("confirm-allocation-btn").style.opacity = "0.5";
      } else {
        conflictAlert.style.display = "none";
        document.getElementById("confirm-allocation-btn").disabled = false;
        document.getElementById("confirm-allocation-btn").style.opacity = "1";
      }
    }

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const custName = document.getElementById("alloc-customer-name").value.trim();
      const custPhone = document.getElementById("alloc-customer-phone").value.trim();
      const route = document.getElementById("alloc-route").value.trim();
      const fare = parseFloat(document.getElementById("alloc-fare").value) || 3800;

      const veh = state.fleet.find(v => v.id === vehSelect.value);
      const drv = state.drivers.find(d => d.id === drvSelect.value);
      if (!veh || !drv) {
        alert("Please select both a vehicle and a pilot.");
        return;
      }

      const { ok, status, data } = await apiFetch("/api/v1/admin/bookings/allocate", {
        method: "POST",
        body: JSON.stringify({
          customerName: custName,
          phone: custPhone,
          route,
          pickupDate: dateInput.value,
          vehiclePlate: veh.plate,
          vehicleModel: veh.model,
          driverName: drv.name,
          driverPhone: drv.phone,
          fareQuoted: fare
        })
      });

      if (status === 409) {
        conflictAlert.style.display = "flex";
        conflictAlert.querySelector(".conflict-msg-text").textContent = data.error || "Vehicle or Driver conflict detected.";
        return;
      }
      if (!ok || !data.booking) {
        alert(data.error || "Failed to schedule booking.");
        return;
      }

      state.bookings.unshift(data.booking);
      veh.status = "Scheduled";
      drv.status = "Scheduled";
      window.refreshAllocationDropdowns();

      modal.classList.remove("active");
      form.reset();
      alert(`Trip ${data.booking.refId} scheduled successfully with ${drv.name} on ${veh.plate}!`);
      renderAdminDashboard();
    });

    closeBtn.addEventListener("click", () => modal.classList.remove("active"));
    cancelBtn.addEventListener("click", () => modal.classList.remove("active"));
  }

  window.openAllocationModal = function () {
    const modal = document.getElementById("allocation-modal");
    document.getElementById("alloc-date-input").value = new Date().toISOString().split("T")[0];
    document.getElementById("alloc-conflict-alert").style.display = "none";
    modal.classList.add("active");
  };

  /* ==========================================================================
     7. DIGITAL TRIP VOUCHER MODAL
     ========================================================================== */
  function initVoucherModal() {
    const modal = document.getElementById("voucher-modal");
    document.getElementById("close-voucher-modal").addEventListener("click", () => modal.classList.remove("active"));
  }

  function attachVoucherListeners(container) {
    container.querySelectorAll(".view-voucher-trigger").forEach(btn => {
      btn.addEventListener("click", function () {
        const refId = this.dataset.ref;
        const b = state.bookings.find(item => item.refId === refId);
        if (!b) return;

        document.getElementById("voucher-ref-code").textContent = b.refId;
        document.getElementById("voucher-cust-name").textContent = b.customerName;
        document.getElementById("voucher-cust-phone").textContent = b.phone;
        document.getElementById("voucher-route").textContent = b.route;
        document.getElementById("voucher-datetime").textContent = `${b.pickupDate} at ${b.pickupTime}`;
        document.getElementById("voucher-veh-details").textContent = `${b.vehiclePlate} (${b.vehicleModel})`;
        document.getElementById("voucher-driver-details").textContent = `${b.driverName} (${b.driverPhone})`;
        document.getElementById("voucher-fare-total").textContent = `₹${b.fareQuoted.toLocaleString('en-IN')}`;
        document.getElementById("voucher-fare-balance").textContent = `₹${b.balanceDue.toLocaleString('en-IN')}`;

        document.getElementById("voucher-modal").classList.add("active");
      });
    });
  }
});
