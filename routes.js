/* CampusRide - Routes Filter & Render */

document.addEventListener("DOMContentLoaded", async () => {
  const listEl = document.getElementById("routesList");
  const searchEl = document.getElementById("routeSearch");
  const originEl = document.getElementById("routeOrigin");
  const destEl = document.getElementById("routeDest");
  const resetEl = document.getElementById("resetRoutes");

  let routes = [];
  let shuttles = [];
  let schedules = [];

  try {
    const data = await CampusRide.loadAll();
    routes = data.routes;
    shuttles = data.shuttles;
    schedules = data.schedules;

    [...new Set(routes.map(r => r.origin))].forEach(o => {
      originEl.insertAdjacentHTML("beforeend", `<option value="${o}">${o}</option>`);
    });
    [...new Set(routes.map(r => r.destination))].forEach(d => {
      destEl.insertAdjacentHTML("beforeend", `<option value="${d}">${d}</option>`);
    });
    render();
  } catch (err) {
    listEl.innerHTML = `<div class="alert-box">${err.message}</div>`;
  }

  function render() {
    const q = searchEl.value.trim().toLowerCase();
    const oVal = originEl.value;
    const dVal = destEl.value;

    const items = routes.filter(r => {
      const sh = shuttles.find(s => s.shuttleId === r.shuttleId);
      const shText = sh ? `${sh.shuttleId} ${sh.plateNumber} ${sh.model}`.toLowerCase() : "";
      const qMatch =
        !q ||
        r.routeName.toLowerCase().includes(q) ||
        r.origin.toLowerCase().includes(q) ||
        r.destination.toLowerCase().includes(q) ||
        shText.includes(q);
      return qMatch && (!oVal || r.origin === oVal) && (!dVal || r.destination === dVal);
    });

    if (!items.length) {
      listEl.innerHTML = `<div class="panel-card empty-state">No routes match your filter.</div>`;
      return;
    }

    listEl.innerHTML = items.map(r => {
      const sh = shuttles.find(s => s.shuttleId === r.shuttleId);
      const trips = schedules.filter(s => s.routeId === r.routeId);
      const firstTrip = trips[0];
      return `
        <article class="route-card">
          <div class="meta-row">
            <span class="meta-pill">${r.routeId}</span>
            <span class="meta-pill">${r.duration}</span>
            <span class="meta-pill">KSh ${r.fare}</span>
          </div>
          <h3>${r.routeName}</h3>
          <p style="font-size:0.88rem;color:var(--text-muted);">${r.description}</p>
          <div class="route-endpoints">
            <div><strong>Start:</strong> ${r.origin}</div>
            <div><strong>Destination:</strong> ${r.destination}</div>
            <div><strong>Shuttle:</strong> ${sh ? `${sh.plateNumber} (${sh.model}, ${sh.capacity} seats)` : r.shuttleId}</div>
          </div>
          <div class="meta-row"><span class="meta-pill">${trips.length} Trip(s)</span></div>
          <div class="card-actions">
            <a href="schedules.html?routeId=${encodeURIComponent(r.routeId)}" class="btn btn-outline btn-sm">Schedules</a>
            ${firstTrip
              ? `<a href="seats.html?scheduleId=${encodeURIComponent(firstTrip.scheduleId)}" class="btn btn-primary btn-sm">Pick Seat</a>`
              : ""}
          </div>
        </article>
      `;
    }).join("");
  }

  searchEl.addEventListener("input", render);
  originEl.addEventListener("change", render);
  destEl.addEventListener("change", render);
  resetEl.addEventListener("click", () => {
    searchEl.value = "";
    originEl.value = "";
    destEl.value = "";
    render();
    CampusRide.notify("Route filters reset");
  });
});
