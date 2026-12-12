/* CampusRide - Schedules Filter, Rush Hour Labels & Render */

document.addEventListener("DOMContentLoaded", async () => {
  const listEl = document.getElementById("schedulesList");
  const routeSel = document.getElementById("schedRoute");
  const periodSel = document.getElementById("schedPeriod");
  const dateInp = document.getElementById("schedDate");
  const timeSel = document.getElementById("schedTime");
  const resetBtn = document.getElementById("resetSched");

  let routes = [];
  let schedules = [];
  let shuttles = [];

  function getRushPeriod(timeStr) {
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
  }

  try {
    const data = await CampusRide.loadAll();
    routes = data.routes;
    schedules = data.schedules;
    shuttles = data.shuttles;

    routes.forEach(r => {
      routeSel.insertAdjacentHTML("beforeend", `<option value="${r.routeId}">${r.routeName}</option>`);
    });
    [...new Set(schedules.map(s => s.departureTime))].forEach(t => {
      timeSel.insertAdjacentHTML("beforeend", `<option value="${t}">${t}</option>`);
    });

    if (CampusRide.getParam("routeId")) routeSel.value = CampusRide.getParam("routeId");
    if (CampusRide.getParam("date")) dateInp.value = CampusRide.getParam("date");
    if (CampusRide.getParam("time")) timeSel.value = CampusRide.getParam("time");

    render({
      origin: CampusRide.getParam("origin") || "",
      destination: CampusRide.getParam("destination") || ""
    });
  } catch (err) {
    listEl.innerHTML = `<div class="alert-box">${err.message}</div>`;
  }

  function render(extra = {}) {
    const rVal = routeSel.value;
    const pVal = periodSel.value;
    const dVal = dateInp.value;
    const tVal = timeSel.value;

    const rows = schedules.filter(s => {
      const r = routes.find(rt => rt.routeId === s.routeId);
      if (!r) return false;
      if (rVal && s.routeId !== rVal) return false;
      if (pVal && getRushPeriod(s.departureTime) !== pVal) return false;
      if (dVal && s.date !== dVal) return false;
      if (tVal && s.departureTime !== tVal) return false;
      if (extra.origin && r.origin !== extra.origin) return false;
      if (extra.destination && r.destination !== extra.destination) return false;
      return true;
    });

    if (!rows.length) {
      listEl.innerHTML = `<div class="panel-card empty-state">No schedules match your selected filters.</div>`;
      return;
    }

    listEl.innerHTML = rows.map(s => {
      const r = routes.find(rt => rt.routeId === s.routeId);
      const sh = shuttles.find(st => st.shuttleId === s.shuttleId);
      const period = getRushPeriod(s.departureTime);
      const open = Math.max(0, s.totalSeats - CampusRide.getTakenSeats(s).length);
      const pillCls = open === 0 ? "full" : open <= 5 ? "low" : "open";
      const pillTxt = open === 0 ? "Fully Booked" : `${open}/${s.totalSeats} Available`;

      return `
        <article class="schedule-row-card">
          <div>
            <strong>${s.departureTime}</strong>
            <div style="font-size:0.84rem;color:var(--text-muted);">${s.date}</div>
          </div>
          <div>
            <h3>${r.routeName}</h3>
            <div style="font-size:0.86rem;color:var(--text-muted);">${r.origin} &rarr; ${r.destination} (${r.duration})</div>
            <div class="meta-row" style="justify-content:flex-start;margin-top:0.35rem;">
              <span class="meta-pill">${sh ? `${sh.shuttleId} - ${sh.plateNumber}` : s.shuttleId}</span>
              <span class="meta-pill">${period}</span>
            </div>
          </div>
          <div><span class="seat-pill ${pillCls}">${pillTxt}</span></div>
          <div style="text-align:right;">
            <div style="font-weight:800;color:var(--brand-primary);margin-bottom:0.35rem;">KSh ${r.fare}</div>
            ${open > 0
              ? `<a href="seats.html?scheduleId=${encodeURIComponent(s.scheduleId)}" class="btn btn-primary btn-sm">Pick Seat</a>`
              : `<button class="btn btn-outline btn-sm" disabled>Full</button>`}
          </div>
        </article>
      `;
    }).join("");
  }

  routeSel.addEventListener("change", () => render());
  periodSel.addEventListener("change", () => render());
  dateInp.addEventListener("change", () => render());
  timeSel.addEventListener("change", () => render());
  resetBtn.addEventListener("click", () => {
    routeSel.value = "";
    periodSel.value = "";
    dateInp.value = "";
    timeSel.value = "";
    window.history.replaceState({}, "", "schedules.html");
    render();
    CampusRide.notify("Schedule filters reset");
  });
});
