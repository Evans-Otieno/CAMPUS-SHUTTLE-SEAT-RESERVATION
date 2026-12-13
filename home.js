/* CampusRide Pro - Home Controller with Live Rush Load & Stats */

document.addEventListener("DOMContentLoaded", async () => {
  const originSel = document.getElementById("findOrigin");
  const destSel = document.getElementById("findDest");
  const periodSel = document.getElementById("findPeriod");
  const dateInput = document.getElementById("findDate");
  const form = document.getElementById("quickFindForm");
  const previewGrid = document.getElementById("previewGrid");

  try {
    const { routes, schedules, shuttles } = await CampusRide.loadAll();

    document.getElementById("statRoutes").textContent = routes.length;
    document.getElementById("statSchedules").textContent = schedules.length;

    let totalCapacity = 0;
    let totalTaken = 0;
    schedules.forEach(s => {
      const takenCount = CampusRide.getTakenSeats(s).length;
      totalCapacity += Number(s.totalSeats || 0);
      totalTaken += takenCount;
    });

    const openTotal = Math.max(0, totalCapacity - totalTaken);
    const loadPct = totalCapacity ? Math.round((totalTaken / totalCapacity) * 100) : 0;

    document.getElementById("statOpenSeats").textContent = openTotal;
    document.getElementById("statPeakLoad").textContent = `${loadPct}%`;

    [...new Set(routes.map(r => r.origin))].forEach(o => {
      originSel.insertAdjacentHTML("beforeend", `<option value="${o}">${o}</option>`);
    });

    [...new Set(routes.map(r => r.destination))].forEach(d => {
      destSel.insertAdjacentHTML("beforeend", `<option value="${d}">${d}</option>`);
    });

    if (schedules[0] && schedules[0].date) {
      dateInput.value = schedules[0].date;
    }

    previewGrid.innerHTML = routes.map(r => {
      const trips = schedules.filter(s => s.routeId === r.routeId);
      const sh = shuttles.find(s => s.shuttleId === r.shuttleId);
      const cap = trips.reduce((sum, s) => sum + Number(s.totalSeats || 0), 0);
      const taken = trips.reduce((sum, s) => sum + CampusRide.getTakenSeats(s).length, 0);
      const open = Math.max(0, cap - taken);
      const pct = cap ? Math.round((taken / cap) * 100) : 0;
      const periods = [...new Set(trips.map(s => CampusRide.getRushPeriod(s.departureTime, s.period)))];
      const nextTrip = trips[0];

      return `
        <article class="route-card">
          <div class="meta-row">
            <span class="meta-pill">${r.routeId}</span>
            <span class="meta-pill">KSh ${r.fare}</span>
            <span class="meta-pill">${r.duration}</span>
          </div>
          <h3>${r.routeName}</h3>
          <div class="route-endpoints">
            <div><strong>From:</strong> ${r.origin}</div>
            <div><strong>To:</strong> ${r.destination}</div>
            <div><strong>Stops:</strong> ${(r.stops || []).join(" &rarr; ")}</div>
            <div><strong>Shuttle:</strong> ${sh ? `${sh.plateNumber} (${sh.driver})` : r.shuttleId}</div>
          </div>
          <div>
            <div style="display:flex; justify-content:space-between; font-size:0.8rem; font-weight:700;">
              <span>Occupancy: ${pct}%</span>
              <span>${open} open seats</span>
            </div>
            <div class="load-bar-track">
              <div class="load-bar-fill" style="width:${pct}%;"></div>
            </div>
          </div>
          <div class="meta-row">
            ${periods.map(p => `<span class="rush-pill">${p}</span>`).join("")}
          </div>
          <div class="card-actions">
            <a href="schedules.html?routeId=${encodeURIComponent(r.routeId)}" class="btn btn-outline btn-sm">Schedules (${trips.length})</a>
            ${nextTrip ? `<a href="seats.html?scheduleId=${encodeURIComponent(nextTrip.scheduleId)}" class="btn btn-primary btn-sm">Pick Seat</a>` : ""}
          </div>
        </article>
      `;
    }).join("");

    form.addEventListener("submit", e => {
      e.preventDefault();
      const qs = new URLSearchParams();
      if (originSel.value) qs.set("origin", originSel.value);
      if (destSel.value) qs.set("destination", destSel.value);
      if (periodSel.value) qs.set("period", periodSel.value);
      if (dateInput.value) qs.set("date", dateInput.value);
      window.location.href = `schedules.html${qs.toString() ? `?${qs.toString()}` : ""}`;
    });
  } catch (err) {
    previewGrid.innerHTML = `<div class="alert-box">${err.message}</div>`;
  }
});
