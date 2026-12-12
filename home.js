/* CampusRide - Home Page Controller */

document.addEventListener("DOMContentLoaded", async () => {
  const originSel = document.getElementById("findOrigin");
  const destSel = document.getElementById("findDest");
  const timeSel = document.getElementById("findTime");
  const dateInput = document.getElementById("findDate");
  const form = document.getElementById("quickFindForm");
  const previewGrid = document.getElementById("previewGrid");

  try {
    const { routes, schedules } = await CampusRide.loadAll();
    document.getElementById("statRoutes").textContent = routes.length;
    document.getElementById("statSchedules").textContent = schedules.length;

    [...new Set(routes.map(r => r.origin))].forEach(o => {
      originSel.insertAdjacentHTML("beforeend", `<option value="${o}">${o}</option>`);
    });
    [...new Set(routes.map(r => r.destination))].forEach(d => {
      destSel.insertAdjacentHTML("beforeend", `<option value="${d}">${d}</option>`);
    });
    [...new Set(schedules.map(s => s.departureTime))].forEach(t => {
      timeSel.insertAdjacentHTML("beforeend", `<option value="${t}">${t}</option>`);
    });

    if (schedules[0]) dateInput.value = schedules[0].date;

    previewGrid.innerHTML = routes.map(r => {
      const tripList = schedules.filter(s => s.routeId === r.routeId);
      const firstTrip = tripList[0];
      const openSeats = tripList.reduce((acc, s) => acc + Math.max(0, s.totalSeats - CampusRide.getTakenSeats(s).length), 0);

      return `
        <article class="route-card">
          <div class="meta-row"><span class="meta-pill">${r.routeId}</span><span class="meta-pill">KSh ${r.fare}</span><span class="meta-pill">${r.duration}</span></div>
          <h3>${r.routeName}</h3>
          <div class="route-endpoints">
            <div><strong>From:</strong> ${r.origin}</div>
            <div><strong>To:</strong> ${r.destination}</div>
            <div><strong>Next Time:</strong> ${firstTrip ? firstTrip.departureTime : "Scheduled"}</div>
          </div>
          <div class="meta-row"><span class="meta-pill">${openSeats} Available Seats</span></div>
          <div class="card-actions">
            <a href="schedules.html?routeId=${encodeURIComponent(r.routeId)}" class="btn btn-outline btn-sm">View Route</a>
            <a href="seats.html?scheduleId=${encodeURIComponent(firstTrip ? firstTrip.scheduleId : "")}" class="btn btn-primary btn-sm">Pick Seat</a>
          </div>
        </article>
      `;
    }).join("");

    form.addEventListener("submit", e => {
      e.preventDefault();
      const qs = new URLSearchParams();
      if (originSel.value) qs.set("origin", originSel.value);
      if (destSel.value) qs.set("destination", destSel.value);
      if (dateInput.value) qs.set("date", dateInput.value);
      if (timeSel.value) qs.set("time", timeSel.value);
      window.location.href = `schedules.html?${qs.toString()}`;
    });
  } catch (err) {
    previewGrid.innerHTML = `<div class="alert-box">${err.message}</div>`;
  }
});
