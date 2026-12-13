/* CampusRide Pro - Seat Map & Multi-Seat Selection Controller (Green / Blue / Red) */

document.addEventListener("DOMContentLoaded", async () => {
  const scheduleSel =
    document.getElementById("seatScheduleSelect") ||
    document.getElementById("scheduleSelect") ||
    document.querySelector("select");

  const seatGrid =
    document.getElementById("seatGrid") ||
    document.querySelector(".seat-grid");

  const selectedListEl =
    document.getElementById("selectedSeatsList") ||
    document.getElementById("selectedSeats");

  const totalFareEl =
    document.getElementById("seatTotalFare") ||
    document.getElementById("totalFare");

  const allButtons = Array.from(document.querySelectorAll("button, a.btn"));

  const proceedBtn =
    document.getElementById("proceedToBookBtn") ||
    document.getElementById("continueBookingBtn") ||
    document.getElementById("continueToBookingBtn") ||
    document.getElementById("bookSeatsBtn") ||
    allButtons.find(el => /continue to booking|proceed to book/i.test(el.textContent));

  const clearBtn =
    document.getElementById("clearSelectionBtn") ||
    document.getElementById("clearSeatsBtn") ||
    allButtons.find(el => /clear selection|clear seats/i.test(el.textContent));

  const summaryTrip = document.getElementById("summaryTrip");
  const summaryShuttle = document.getElementById("summaryShuttle");
  const summaryFareEach = document.getElementById("summaryFareEach");
  const summaryAvailCount = document.getElementById("summaryAvailCount");
  const cabinNotice = document.getElementById("cabinNotice");

  if (!seatGrid) return;

  const MAX_SEATS = 4;
  let selectedSeats = [];
  let currentSchedule = null;
  let currentRoute = null;

  try {
    const { routes, schedules, shuttles } = await CampusRide.loadAll();
    const params = new URLSearchParams(window.location.search);
    const initialScheduleId = params.get("scheduleId");

    if (scheduleSel) {
      scheduleSel.innerHTML = schedules.map(s => {
        const r = routes.find(rt => rt.routeId === s.routeId);
        const period = CampusRide.getRushPeriod(s.departureTime, s.period);
        return `<option value="${s.scheduleId}">${r ? r.routeName : s.routeId} - ${s.date} (${s.departureTime}, ${period})</option>`;
      }).join("");

      if (initialScheduleId && schedules.some(s => s.scheduleId === initialScheduleId)) {
        scheduleSel.value = initialScheduleId;
      }
    }

    function renderCabin() {
      const schedId = scheduleSel ? scheduleSel.value : initialScheduleId;
      currentSchedule = schedules.find(s => s.scheduleId === schedId) || schedules[0];
      if (!currentSchedule) {
        seatGrid.innerHTML = `<div class="alert-box">No shuttle schedules available.</div>`;
        return;
      }

      currentRoute = routes.find(r => r.routeId === currentSchedule.routeId) || {};
      const shuttle = shuttles.find(sh => sh.shuttleId === currentSchedule.shuttleId) || {};

      const taken = CampusRide.getTakenSeats(currentSchedule).map(Number);
      const total = Number(currentSchedule.totalSeats || 28);
      selectedSeats = selectedSeats.filter(num => !taken.includes(num) && num <= total);

      const availCount = Math.max(0, total - taken.length);
      const fare = Number(currentRoute.fare || 0);
      const period = CampusRide.getRushPeriod(currentSchedule.departureTime, currentSchedule.period);

      if (summaryTrip) {
        summaryTrip.textContent = `${currentRoute.routeName || currentSchedule.routeId} (${currentSchedule.departureTime}, ${period})`;
      }
      if (summaryShuttle) {
        summaryShuttle.textContent = `${shuttle.model || currentSchedule.shuttleId} - ${shuttle.plateNumber || ""}`;
      }
      if (summaryFareEach) {
        summaryFareEach.textContent = `KSh ${fare}`;
      }
      if (summaryAvailCount) {
        summaryAvailCount.textContent = `${availCount} of ${total}`;
      }
      if (cabinNotice) {
        cabinNotice.textContent = `Green = Available, Blue = Selected (up to ${MAX_SEATS}), Red = Booked.`;
      }

      seatGrid.innerHTML = "";
      for (let i = 1; i <= total; i++) {
        const label = String(i).padStart(2, "0");
        const isBooked = taken.includes(i);
        const isSelected = !isBooked && selectedSeats.includes(i);

        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = label;

        if (isBooked) {
          btn.className = "seat-btn reserved";
          btn.disabled = true;
          btn.title = `Seat ${label} (Booked)`;
        } else if (isSelected) {
          btn.className = "seat-btn selected";
          btn.title = `Seat ${label} (Selected — click to unselect)`;
        } else {
          btn.className = "seat-btn available";
          btn.title = `Seat ${label} (Available — click to select)`;
        }

        if (!isBooked) {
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
        }

        seatGrid.appendChild(btn);
      }

      updateSelectionSummary();
    }

    function updateSelectionSummary() {
      const fare = Number(currentRoute?.fare || 0);
      if (!selectedSeats.length) {
        if (selectedListEl) selectedListEl.textContent = "None";
        if (totalFareEl) totalFareEl.textContent = "KSh 0";
        if (proceedBtn) {
          proceedBtn.disabled = true;
          proceedBtn.setAttribute("aria-disabled", "true");
        }
        return;
      }

      const formatted = selectedSeats.map(n => String(n).padStart(2, "0")).join(", ");
      if (selectedListEl) selectedListEl.textContent = formatted;
      if (totalFareEl) totalFareEl.textContent = `KSh ${selectedSeats.length * fare}`;
      if (proceedBtn) {
        proceedBtn.disabled = false;
        proceedBtn.removeAttribute("disabled");
        proceedBtn.setAttribute("aria-disabled", "false");
      }
    }

    if (scheduleSel) {
      scheduleSel.addEventListener("change", () => {
        selectedSeats = [];
        renderCabin();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", e => {
        e.preventDefault();
        selectedSeats = [];
        renderCabin();
      });
    }

    if (proceedBtn) {
      proceedBtn.addEventListener("click", e => {
        e.preventDefault();
        if (!selectedSeats.length || !currentSchedule) {
          CampusRide.showToast("Please select at least 1 seat before continuing.");
          return;
        }
        const qs = new URLSearchParams({
          scheduleId: currentSchedule.scheduleId,
          seats: selectedSeats.join(",")
        });
        window.location.href = `booking.html?${qs.toString()}`;
      });
    }

    renderCabin();
  } catch (err) {
    seatGrid.innerHTML = `<div class="alert-box">${err.message}</div>`;
  }
});
