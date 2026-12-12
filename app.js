/* CampusRide - Shared Core Module (Flat Root, Zero Slash Paths) */

const CAMPUS_STORE = {
  RESERVATIONS: "campusride_reservations_v1",
  DRAFT: "campusride_draft_v1",
  CONFIRMATION: "campusride_confirmation_v1",
  THEME: "campusride_theme_v1",
  MODE: "campusride_mode_v1"
};

const CampusRide = {
  notify(message) {
    let stack = document.getElementById("toastStack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "toastStack";
      stack.className = "toast-stack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    const toast = document.createElement("div");
    toast.className = "toast-msg";
    toast.textContent = message;
    stack.appendChild(toast);
    setTimeout(() => toast.remove(), 2800);
  },

  async copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const temp = document.createElement("textarea");
        temp.value = text;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        temp.remove();
      }
      this.notify(`Copied ${text}`);
    } catch {
      this.notify(`Reference: ${text}`);
    }
  },

  initShell() {
    const theme = localStorage.getItem(CAMPUS_STORE.THEME) || "navy";
    const mode = localStorage.getItem(CAMPUS_STORE.MODE) || "light";

    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("data-mode", mode);

    const navActions = document.querySelector(".nav-actions");
    if (navActions && !document.getElementById("themeSelect")) {
      const wrap = document.createElement("span");
      wrap.style.display = "inline-flex";
      wrap.style.alignItems = "center";
      wrap.style.gap = "0.35rem";
      wrap.innerHTML = `
        <span class="theme-swatch-dot" aria-hidden="true"></span>
        <select id="themeSelect" class="theme-select" aria-label="Color Theme">
          <option value="navy">Navy</option>
          <option value="emerald">Emerald</option>
          <option value="sunset">Sunset</option>
          <option value="violet">Violet</option>
          <option value="crimson">Crimson</option>
        </select>
        <button type="button" id="modeToggleBtn" class="mode-toggle-btn">
          ${mode === "dark" ? "Light" : "Dark"}
        </button>
      `;
      navActions.prepend(wrap);

      const sel = document.getElementById("themeSelect");
      const btn = document.getElementById("modeToggleBtn");
      sel.value = theme;

      sel.addEventListener("change", () => {
        document.documentElement.setAttribute("data-theme", sel.value);
        localStorage.setItem(CAMPUS_STORE.THEME, sel.value);
        this.notify(`Theme: ${sel.options[sel.selectedIndex].text}`);
      });

      btn.addEventListener("click", () => {
        const next = document.documentElement.getAttribute("data-mode") === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-mode", next);
        localStorage.setItem(CAMPUS_STORE.MODE, next);
        btn.textContent = next === "dark" ? "Light" : "Dark";
        this.notify(`Switched to ${next} mode`);
      });
    }

    const menuBtn = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");
    if (menuBtn && navLinks) {
      menuBtn.addEventListener("click", () => navLinks.classList.toggle("open"));
    }
  },

  async loadJSON(file) {
    const res = await fetch(file);
    if (!res.ok) throw new Error(`Failed to fetch ${file}`);
    return await res.json();
  },

  async loadAll() {
    const [routes, schedules, shuttles] = await Promise.all([
      this.loadJSON("routes.json"),
      this.loadJSON("schedules.json"),
      this.loadJSON("shuttles.json")
    ]);
    return { routes, schedules, shuttles };
  },

  getReservations() {
    try {
      return JSON.parse(localStorage.getItem(CAMPUS_STORE.RESERVATIONS)) || [];
    } catch {
      return [];
    }
  },

  saveReservations(list) {
    localStorage.setItem(CAMPUS_STORE.RESERVATIONS, JSON.stringify(list));
  },

  seedSampleBooking() {
    const sample = {
      reference: `CR-${new Date().getFullYear()}-4821`,
      scheduleId: "SCH-101",
      routeId: "RT-01",
      routeName: "Main Campus - Bondo Town Express",
      date: "2026-12-14",
      departureTime: "07:30 AM",
      seatNumber: 6,
      fare: 50,
      studentName: "Demo Student",
      regNumber: "I132/G/12191/24",
      phoneNumber: "0703268941",
      status: "Confirmed"
    };
    const existing = this.getReservations();
    if (!existing.some(r => r.reference === sample.reference)) {
      existing.unshift(sample);
      this.saveReservations(existing);
    }
    this.notify(`Sample booking ${sample.reference} loaded`);
  },

  getTakenSeats(schedule) {
    const base = Array.isArray(schedule.bookedSeats) ? schedule.bookedSeats : [];
    const booked = this.getReservations()
      .filter(r => r.scheduleId === schedule.scheduleId && r.status === "Confirmed")
      .map(r => Number(r.seatNumber));
    return [...new Set([...base, ...booked])];
  },

  isSeatTaken(schedule, seatNumber) {
    return this.getTakenSeats(schedule).includes(Number(seatNumber));
  },

  setDraft(draft) {
    localStorage.setItem(CAMPUS_STORE.DRAFT, JSON.stringify(draft));
  },

  getDraft() {
    try {
      return JSON.parse(localStorage.getItem(CAMPUS_STORE.DRAFT)) || null;
    } catch {
      return null;
    }
  },

  clearDraft() {
    localStorage.removeItem(CAMPUS_STORE.DRAFT);
  },

  setConfirmation(record) {
    localStorage.setItem(CAMPUS_STORE.CONFIRMATION, JSON.stringify(record));
  },

  getConfirmation() {
    try {
      return JSON.parse(localStorage.getItem(CAMPUS_STORE.CONFIRMATION)) || null;
    } catch {
      return null;
    }
  },

  makeReference() {
    return `CR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  },

  getParam(key) {
    return new URLSearchParams(window.location.search).get(key);
  }
};

document.addEventListener("DOMContentLoaded", () => CampusRide.initShell());
