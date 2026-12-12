/* CampusRide Pro - Multi-Seat Map (Up to 4 Seats) & Double-Booking Guard */

document.addEventListener("DOMContentLoaded", async () => {
  const MAX_SEATS = 4;
  const pickSel = document.getElementById("schedulePick");
  const gridEl = document.getElementById("seatGrid");
  const summaryEl = document.getElementById("seatSummary");
  const breakdownEl = document.getElementById("seatBreakdown");
  const busInfoEl = document.getElementById("busInfo");
  const bannerEl = document.getElementById("seatBanner");
  const clearBtn = document.getElementById("clearSeatBtn");
  const nextBtn = document.getElementById("toBookingBtn");

  let routes = [];
  let schedules = [];
  let shuttles = [];
  let current = null;
  let chosenSeats = [];

  try {
    const data = await CampusRide.loadAll();
    routes = data.routes;
    schedules = data.schedules;
    shuttles = data.shuttles;

    schedules.forEach(s => {
      const r = routes.find(rt => rt.routeId === s.routeId);
      const period = CampusRide.getRushPeriod(s.departureTime, s.period);
      const label = r ? `${r.routeName} - ${s.date} (${s.departureTime}, ${period})` : s.scheduleId;
      pickSel.insertAdjacentHTML("beforeend", `<option value="${s.scheduleId}">${label}</option>`);
    });

    const qId = CampusRide.getParam("scheduleId");
    const draft = CampusRide.getDraft();
    current =
      schedules.find(s => s.scheduleId === qId) ||
      schedules.find(s => draft && s.scheduleId === draft.scheduleId) ||
      schedules[0];

    if (draft && draft.scheduleId === current.scheduleId) {
      const prev = Array.isArray(draft.seatNumbers) && draft.seatNumbers.length
        ? draft.seatNumbers
        : draft.seatNumber ? [draft.seatNumber] : [];
      chosenSeats = prev.map(Number).filter(n => !CampusRide.isSeatTaken(current, n)).slice(0, MAX_SEATS);
    }

    pickSel.value = current.scheduleId;
    draw();
  } catch (err) {
    gridEl.innerHTML = `<div class="alert-box">${err.message}</div>`;
  }

  function draw() {
    const r = routes.find(rt => rt.routeId === current.routeId);
    const sh = shuttles.find(st => st.shuttleId === current.shuttleId);
    const period = CampusRide.getRushPeriod(current.departureTime, current.period);
    const taken = CampusRide.getTakenSeats(current);
    chosenSeats = chosenSeats.filter(n => !taken.includes(n));

    busInfoEl.innerHTML = sh
      ? `
        <div class="summary-kv"><span>Shuttle</span><strong>${sh.plateNumber}</strong></div>
        <div class="summary-kv"><span>Model</span><strong>${sh.model}</strong></div>
        <div class="summary-kv"><span>Driver</span><strong>${sh.driver}</strong></div>
        <div class="summary-kv"><span>Period</span><strong>${period}</strong></div>
      `
      : "";

    gridEl.innerHTML = "";
    const rows = Math.ceil(current.totalSeats / 4);
    let num = 1;

    for (let row = 1; row <= rows; row++) {
      for (let col = 1; col <= 4; col++) {
        if (col === 3) {
          const aisle = document.createElement("div");
          aisle.style.fontSize = "0.72rem";
          aisle.style.fontWeight = "700";
          aisle.style.color = "var(--text-muted)";
          aisle.textContent = `R${row}`;
          gridEl.appendChild(aisle);
        }
        if (num > current.totalSeats) {
          gridEl.appendChild(document.createElement("div"));
          continue;
        }
        const seatNo = num++;
        const isRes = taken.includes(seatNo);
        const isSel = chosenSeats.includes(seatNo);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = String(seatNo).padStart(2, "0");
        btn.className = `seat-btn ${isRes ? "reserved" : isSel ? "selected" : "available"}`;
        btn.disabled = isRes;

        btn.addEventListener("click", () => {
          if (isRes || CampusRide.isSeatTaken(current, seatNo)) {
            chosenSeats = chosenSeats.filter(x => x !== seatNo);
            bannerEl.textContent = `Seat #${seatNo} is reserved and cannot be booked again.`;
            CampusRide.notify(`Seat #${seatNo} is already reserved`);
            draw();
            return;
          }
          if (chosenSeats.includes(seatNo)) {
            chosenSeats = chosenSeats.filter(x => x !== seatNo);
            CampusRide.notify(`Seat #${seatNo} removed`);
          } else {
            if (chosenSeats.length >= MAX_SEATS) {
              CampusRide.notify(`Maximum ${MAX_SEATS} seats per booking`);
              return;
            }
            chosenSeats.push(seatNo);
            chosenSeats.sort((a, b) => a - b);
            CampusRide.notify(`Seat #${seatNo} selected`);
          }
          bannerEl.textContent = chosenSeats.length
            ? `Selected ${chosenSeats.map(n => `#${n}`).join(", ")}. Click Continue to Booking.`
            : "No seats selected. Click an available Green seat.";
          draw();
        });
        gridEl.appendChild(btn);
      }
    }

    const availCount = Math.max(0, current.totalSeats - taken.length - chosenSeats.length);
    const unitFare = r ? Number(r.fare) : 0;
    const totalFare = unitFare * chosenSeats.length;

    breakdownEl.innerHTML = `
      <span class="meta-pill">Avail: ${availCount}</span>
      <span class="meta-pill">Taken: ${taken.length}</span>
      <span class="meta-pill">Picked: ${chosenSeats.length}/${MAX_SEATS}</span>
    `;

    summaryEl.innerHTML = `
      <div class="summary-kv"><span>Route</span><strong>${r ? r.routeName : current.routeId}</strong></div>
      <div class="summary-kv"><span>Period</span><strong>${period}</strong></div>
      <div class="summary-kv"><span>Date &amp; Time</span><strong>${current.date} | ${current.departureTime}</strong></div>
      <div class="summary-kv"><span>Seats</span><strong>${chosenSeats.length ? chosenSeats.map(n => `#${n}`).join(", ") : "None"}</strong></div>
      <div class="summary-kv"><span>Total Fare</span><strong>KSh ${totalFare}</strong></div>
    `;
    nextBtn.disabled = chosenSeats.length === 0;
  }

  pickSel.addEventListener("change", () => {
    current = schedules.find(s => s.scheduleId === pickSel.value) || schedules[0];
    chosenSeats = [];
    draw();
    CampusRide.notify(`Loaded schedule ${current.scheduleId}`);
  });

  clearBtn.addEventListener("click", () => {
    chosenSeats = [];
    bannerEl.textContent = "Selection cleared. Click an available Green seat.";
    CampusRide.notify("Seat selection cleared");
    draw();
  });

  nextBtn.addEventListener("click", () => {
    if (!chosenSeats.length) return;
    const r = routes.find(rt => rt.routeId === current.routeId);
    const period = CampusRide.getRushPeriod(current.departureTime, current.period);
    const unitFare = r ? Number(r.fare) : 0;
    CampusRide.setDraft({
      scheduleId: current.scheduleId,
      routeId: current.routeId,
      routeName: r ? r.routeName : current.routeId,
      origin: r ? r.origin : "",
      destination: r ? r.destination : "",
      date: current.date,
      departureTime: current.departureTime,
      period,
      seatNumbers: chosenSeats,
      seatNumber: chosenSeats[0],
      unitFare,
      fare: unitFare * chosenSeats.length
    });
    window.location.href = "booking.html";
  });
});
