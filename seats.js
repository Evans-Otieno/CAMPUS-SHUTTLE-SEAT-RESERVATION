/* CampusRide - Seat Map Selection, Live Counts & Double-Booking Guard */

document.addEventListener("DOMContentLoaded", async () => {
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
  let chosenSeat = null;

  try {
    const data = await CampusRide.loadAll();
    routes = data.routes;
    schedules = data.schedules;
    shuttles = data.shuttles;

    schedules.forEach(s => {
      const r = routes.find(rt => rt.routeId === s.routeId);
      const label = r ? `${r.routeName} - ${s.date} (${s.departureTime})` : s.scheduleId;
      pickSel.insertAdjacentHTML("beforeend", `<option value="${s.scheduleId}">${label}</option>`);
    });

    const qId = CampusRide.getParam("scheduleId");
    const draft = CampusRide.getDraft();
    current =
      schedules.find(s => s.scheduleId === qId) ||
      schedules.find(s => draft && s.scheduleId === draft.scheduleId) ||
      schedules[0];

    if (draft && draft.scheduleId === current.scheduleId && !CampusRide.isSeatTaken(current, draft.seatNumber)) {
      chosenSeat = Number(draft.seatNumber);
    }

    pickSel.value = current.scheduleId;
    draw();
  } catch (err) {
    gridEl.innerHTML = `<div class="alert-box">${err.message}</div>`;
  }

  function draw() {
    const r = routes.find(rt => rt.routeId === current.routeId);
    const sh = shuttles.find(st => st.shuttleId === current.shuttleId);
    const taken = CampusRide.getTakenSeats(current);

    busInfoEl.innerHTML = sh
      ? `
        <div class="summary-kv"><span>Shuttle</span><strong>${sh.plateNumber}</strong></div>
        <div class="summary-kv"><span>Model</span><strong>${sh.model}</strong></div>
        <div class="summary-kv"><span>Amenities</span><strong>${sh.amenities.join(", ")}</strong></div>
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
        const isSel = chosenSeat === seatNo;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = String(seatNo).padStart(2, "0");
        btn.className = `seat-btn ${isRes ? "reserved" : isSel ? "selected" : "available"}`;
        btn.disabled = isRes;
        btn.setAttribute("aria-label", `Seat ${seatNo}, ${isRes ? "Reserved" : isSel ? "Selected" : "Available"}`);

        btn.addEventListener("click", () => {
          if (isRes || CampusRide.isSeatTaken(current, seatNo)) {
            chosenSeat = null;
            bannerEl.textContent = `Seat #${seatNo} is reserved and cannot be booked again.`;
            CampusRide.notify(`Seat #${seatNo} is already reserved`);
            draw();
            return;
          }
          chosenSeat = chosenSeat === seatNo ? null : seatNo;
          bannerEl.textContent = chosenSeat
            ? `Seat #${chosenSeat} selected. Click Continue to Booking.`
            : "Seat deselected.";
          CampusRide.notify(chosenSeat ? `Seat #${chosenSeat} selected` : `Seat #${seatNo} deselected`);
          draw();
        });
        gridEl.appendChild(btn);
      }
    }

    const availCount = Math.max(0, current.totalSeats - taken.length - (chosenSeat ? 1 : 0));
    breakdownEl.innerHTML = `
      <span class="meta-pill">Avail: ${availCount}</span>
      <span class="meta-pill">Taken: ${taken.length}</span>
      <span class="meta-pill">Picked: ${chosenSeat ? 1 : 0}</span>
    `;

    summaryEl.innerHTML = `
      <div class="summary-kv"><span>Route</span><strong>${r ? r.routeName : current.routeId}</strong></div>
      <div class="summary-kv"><span>Date</span><strong>${current.date}</strong></div>
      <div class="summary-kv"><span>Time</span><strong>${current.departureTime}</strong></div>
      <div class="summary-kv"><span>Seat</span><strong>${chosenSeat ? `Seat #${chosenSeat}` : "None"}</strong></div>
      <div class="summary-kv"><span>Fare</span><strong>${r ? `KSh ${r.fare}` : "-"}</strong></div>
    `;
    nextBtn.disabled = !chosenSeat;
  }

  pickSel.addEventListener("change", () => {
    current = schedules.find(s => s.scheduleId === pickSel.value) || schedules[0];
    chosenSeat = null;
    draw();
    CampusRide.notify(`Loaded schedule ${current.scheduleId}`);
  });

  clearBtn.addEventListener("click", () => {
    chosenSeat = null;
    bannerEl.textContent = "Selection cleared. Click an available Green seat.";
    CampusRide.notify("Seat selection cleared");
    draw();
  });

  nextBtn.addEventListener("click", () => {
    if (!chosenSeat) return;
    const r = routes.find(rt => rt.routeId === current.routeId);
    CampusRide.setDraft({
      scheduleId: current.scheduleId,
      routeId: current.routeId,
      routeName: r ? r.routeName : current.routeId,
      origin: r ? r.origin : "",
      destination: r ? r.destination : "",
      date: current.date,
      departureTime: current.departureTime,
      seatNumber: chosenSeat,
      fare: r ? r.fare : 0
    });
    window.location.href = "booking.html";
  });
});
