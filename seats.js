/* CampusRide Pro - Seat Map & Multi-Seat Selection Controller (All Seats Green) */

document.addEventListener("DOMContentLoaded", async () => {
  const scheduleSel = document.getElementById("seatScheduleSelect");
  const seatGrid = document.getElementById("seatGrid");
  const selectedListEl = document.getElementById("selectedSeatsList");
  const totalFareEl = document.getElementById("seatTotalFare");
  const proceedBtn = document.getElementById("proceedToBookBtn");
  const summaryTrip = document.getElementById("summaryTrip");
  const summaryShuttle = document.getElementById("summaryShuttle");
  const summaryFareEach = document.getElementById("summaryFareEach");
  const summaryAvailCount = document.getElementById("summaryAvailCount");
  const cabinNotice = document.getElementById("cabinNotice");

  const MAX_SEATS = 4;
  let selectedSeats = [];
  let currentSchedule = null;
  let currentRoute = null;

  try {
    const { routes, schedules, shuttles } = await CampusRide.loadAll();
    const params = new URLSearchParams(window.location.search);
    const initialScheduleId = params.get("scheduleId");

    scheduleSel.innerHTML = schedules.map(s => {
      const r = routes.find(rt => rt.routeId === s.routeId);
      const period = CampusRide.getRushPeriod(s.departureTime, s.period);
      return `<option value="${s.scheduleId}">${r ? r.routeName : s.routeId} - ${s.date} (${s.departureTime}, ${period})</option>`;
    }).join("");

    if (initialScheduleId && schedules.some(s => s.scheduleId === initialScheduleId)) {
      scheduleSel.value = initialScheduleId;
    }

    function renderCabin() {
      const schedId = scheduleSel.value;
      currentSchedule = schedules.find(s => s.scheduleId === schedId) || schedules[0];
      currentRoute = routes.find(r => r.routeId === currentSchedule.routeId) || {};
      const shuttle = shuttles.find(sh => sh.shuttleId === currentSchedule.shuttleId) || {};

      selectedSeats = selectedSeats.filter(num => num <= Number(currentSchedule.totalSeats || 28));

      const total = Number(currentSchedule.totalSeats || 28);
      const fare = Number(currentRoute.fare || 0);
      const period = CampusRide.getRushPeriod(currentSchedule.departureTime, currentSchedule.period);

      summaryTrip.textContent = `${currentRoute.routeName || currentSchedule.routeId} (${currentSchedule.departureTime}, ${period})`;
      summaryShuttle.textContent = `${shuttle.model || currentSchedule.shuttleId} - ${shuttle.plateNumber || ""}`;
      summaryFareEach.textContent = `KSh ${fare}`;
      summaryAvailCount.textContent = `${total} of ${total}`;

      if (cabinNotice) {
        cabinNotice.textContent = `All ${total} seats are shown in green. Click up to ${MAX_SEATS} seats to select; click a selected seat again to remove it.`;
      }

      seatGrid.innerHTML = "";
      for (let i = 1; i <= total; i++) {
        const label = String(i).padStart(2, "0");
        const isSelected = selectedSeats.includes(i);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `seat-btn available${isSelected ? " selected" : ""}`;
        btn.textContent = label;
        btn.title = `Seat ${label}${isSelected ? " (Selected)" : " (Available)"}`;

        btn.addEventListener("click", () => {
          const idx = selectedSeats.indexOf(i);
          if (idx > -1) {
            selectedSeats.splice(idx, 1);
          } else {
            if (selectedSeats.length >= MAX_SEATS) {
              CampusRide.showToast(`You can select up to ${MAX_SEATS} seats per booking.`);
              return;
            }
            selectedSeats.push(i);
            selectedSeats.sort((a, b) => a - b);
          }
          renderCabin();
        });

        seatGrid.appendChild(btn);
      }

      updateSelectionSummary();
    }

    function updateSelectionSummary() {
      const fare = Number(currentRoute?.fare || 0);
      if (!selectedSeats.length) {
        selectedListEl.textContent = "None";
        totalFareEl.textContent = "KSh 0";
        proceedBtn.disabled = true;
        return;
      }
      const formatted = selectedSeats.map(n => String(n).padStart(2, "0")).join(", ");
      selectedListEl.textContent = formatted;
      totalFareEl.textContent = `KSh ${selectedSeats.length * fare}`;
      proceedBtn.disabled = false;
    }

    scheduleSel.addEventListener("change", () => {
      selectedSeats = [];
      renderCabin();
    });

    proceedBtn.addEventListener("click", () => {
      if (!selectedSeats.length || !currentSchedule) return;
      const qs = new URLSearchParams({
        scheduleId: currentSchedule.scheduleId,
        seats: selectedSeats.join(",")
      });
      window.location.href = `booking.html?${qs.toString()}`;
    });

    renderCabin();
  } catch (err) {
    seatGrid.innerHTML = `<div class="alert-box">${err.message}</div>`;
  }
});
