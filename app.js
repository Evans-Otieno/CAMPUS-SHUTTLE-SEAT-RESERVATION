/* CampusRide Pro - Shared Core Module (Flat Root, Zero Slash Paths) */

const CAMPUS_STORE = {
  RESERVATIONS: "campusride_pro_reservations_v1",
  DRAFT: "campusride_pro_draft_v1",
  CONFIRMATION: "campusride_pro_confirmation_v1",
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

  getRushPeriod(timeStr, explicitPeriod = "") {
    if (explicitPeriod && String(explicitPeriod).trim()) {
      return String(explicitPeriod).trim();
    }
    const match = String(timeStr || "").trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) return "Off-Peak";

    let hour = parseInt(match[1], 10);
    const mins = parseInt(match[2], 10);
    const mer = match[3].toUpperCase();

    if (mer === "PM" && hour !== 12) hour += 12;
    if (mer === "AM" && hour === 12) hour = 0;

    const totalMins = hour * 60 + mins;
    if (totalMins >= 420 && totalMins <= 540) return "Morning Rush";
    if (totalMins >= 660 && totalMins <= 840) return "Mid-Day";
    if (totalMins >= 990 && totalMins <= 1110) return "Evening Rush";
    return "Off-Peak";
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
    const raw = await res.text();
    if (!res.ok) {
      throw new Error(`Could not load ${file} (HTTP ${res.status}). Confirm ${file} is in the repository root.`);
    }
    try {
      return JSON.parse(raw);
    } catch {
      throw new Error(`${file} is not valid JSON. Check that it starts with [ or { and contains no HTML/text.`);
    }
  },

  async loadAll() {
    const [routes, schedules, shuttles] = await Promise.all([
      this.loadJSON("routes.json"),
      this.loadJSON("schedules.json"),
      this.loadJSON("shuttles.json")
    ]);
    return {
      routes: Array.isArray(routes) ? routes : [],
      schedules: Array.isArray(schedules) ? schedules : [],
      shuttles: Array.isArray(shuttles) ? shuttles : []
    };
  },

  getReservations() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CAMPUS_STORE.RESERVATIONS));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  saveReservations(list) {
    localStorage.setItem(CAMPUS_STORE.RESERVATIONS, JSON.stringify(list));
  },

  seedSampleBookings() {
    const samples = [
      {
        reference: "CR-2026-4821",
        scheduleId: "SCH-101",
        routeId: "RT-01",
        routeName: "Main Campus - Bondo Town Express",
        date: "2026-12-14",
        departureTime: "07:15 AM",
        period: "Morning Rush",
        seatNumbers: [19, 20],
        seatNumber: 19,
        fare: 100,
        studentName: "Evance Otieno",
        regNumber: "I132/G/12191/24",
        phoneNumber: "0703268941",
        status: "Confirmed"
      },
      {
        reference: "CR-2026-7309",
        scheduleId: "SCH-104",
        routeId: "RT-01",
        routeName: "Main Campus - Bondo Town Express",
        date: "2026-12-14",
        departureTime: "05:15 PM",
        period: "Evening Rush",
        seatNumbers: [21],
        seatNumber: 21,
        fare: 50,
        studentName: "Austine Otieno",
        regNumber: "I132/G/17132/25",
        phoneNumber: "0712000111",
        status: "Confirmed"
      }
    ];
    const existing = this.getReservations();
    samples.forEach(s => {
      if (!existing.some(r => r.reference === s.reference)) {
        existing.unshift(s);
      }
    });
    this.saveReservations(existing);
    this.notify("Loaded 2 sample group bookings");
  },

  getTakenSeats(schedule) {
    if (!schedule) return [];
    const base = Array.isArray(schedule.bookedSeats) ? schedule.bookedSeats.map(Number) : [];
    const booked = this.getReservations()
      .filter(r => r.scheduleId === schedule.scheduleId && r.status !== "Cancelled")
      .flatMap(r =>
        Array.isArray(r.seatNumbers) && r.seatNumbers.length
          ? r.seatNumbers.map(Number)
          : r.seatNumber != null
            ? [Number(r.seatNumber)]
            : []
      );
    return [...new Set([...base, ...booked])].filter(n => !Number.isNaN(n));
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
  },

  exportReservationsCSV() {
    const rows = this.getReservations();
    if (!rows.length) {
      this.notify("No reservations to export");
      return;
    }
    const headers = [
      "Reference",
      "Student",
      "RegNo",
      "Phone",
      "Route",
      "Date",
      "Time",
      "Period",
      "Seats",
      "Fare",
      "Status"
    ];
    const lines = [
      headers.join(","),
      ...rows.map(r => {
        const seats = Array.isArray(r.seatNumbers) && r.seatNumbers.length
          ? r.seatNumbers.join(";")
          : r.seatNumber;
        return [
          r.reference,
          `"${String(r.studentName || "").replace(/"/g, '""')}"`,
          r.regNumber || "",
          r.phoneNumber || "",
          `"${String(r.routeName || "").replace(/"/g, '""')}"`,
          r.date || "",
          r.departureTime || "",
          r.period || this.getRushPeriod(r.departureTime),
          `"${seats ?? ""}"`,
          r.fare || 0,
          r.status || ""
        ].join(",");
      })
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "campusride-reservations.csv";
    a.click();
    URL.revokeObjectURL(url);
    this.notify("Exported campusride-reservations.csv");
  }
};

document.addEventListener("DOMContentLoaded", () => CampusRide.initShell());
