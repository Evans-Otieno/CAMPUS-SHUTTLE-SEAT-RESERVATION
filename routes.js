/* CampusRide Pro - Routes & Fleet Filter */

document.addEventListener("DOMContentLoaded", async () => {
  const listEl = document.getElementById("routesList");
  const searchEl = document.getElementById("routeSearch");
  const originEl = document.getElementById("routeOrigin");
  const fareEl = document.getElementById("routeMaxFare");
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
    render();
  } catch (err) {
    listEl.innerHTML = `<div class="alert-box">${err.message}</div>`;
  }

  function render() {
    const q = searchEl.value.trim().toLowerCase();
    const oVal = originEl.value;
    const maxFare = fareEl.value ? Number(fareEl.value) : Infinity;

    const items = routes.filter(r => {
      const sh = shuttles.find(s => s.shuttleId === r.shuttleId);
      const blob = `${r.routeName} ${r.origin} ${r.destination} ${(r.stops || []).join(" ")} ${sh ? `${sh.plateNumber} ${sh.model} ${sh.driver}` : ""}`.toLowerCase();
      return (!q || blob.includes(q)) && (!oVal || r.origin === oVal) && Number(r.fare) <= maxFare;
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
            <span class="meta-pill">KSh ${r.fare}</span>
            <span class="meta-pill">${r.distanceKm || "-"} km &bull; ${r.duration}</span>
          </div>
          <h3>${r.routeName}</h3>
          <p style="font-size:0.86rem;color:var(--text-muted);">${r.description}</p>
          <div class="route-endpoints">
            <div><strong>Corridor:</strong> ${r.origin} &rarr; ${r.destination}</div>
            <div><strong>Stops:</strong> ${(r.stops || []).join(" &rarr; ")}</div>
            <div><strong>Shuttle:</strong> ${sh ? `${sh.plateNumber} (${sh.model}, ${sh.status})` : r.shuttleId}</div>
            <div><strong>Driver:</strong> ${sh ? sh.driver : "Assigned"}</div>
          </div>
          <div class="meta-row">
            ${sh ? sh.amenities.map(a => `<span class="meta-pill">${a}</span>`).join("") : ""}
          </div>
          <div class="card-actions">
            <a href="schedules.html?routeId=${encodeURIComponent(r.routeId)}" class="btn btn-outline btn-sm">Schedules (${trips.length})</a>
            ${firstTrip ? `<a href="seats.html?scheduleId=${encodeURIComponent(firstTrip.scheduleId)}" class="btn btn-primary btn-sm">Pick Seat</a>` : ""}
          </div>
        </article>
      `;
    }).join("");
  }

  searchEl.addEventListener("input", render);
  originEl.addEventListener("change", render);
  fareEl.addEventListener("change", render);
  resetEl.addEventListener("click", () => {
    searchEl.value = "";
    originEl.value = "";
    fareEl.value = "";
    render();
    CampusRide.notify("Route filters reset");
  });
});
