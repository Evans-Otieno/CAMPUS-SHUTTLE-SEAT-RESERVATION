/* CampusRide Pro - Reservations Filter, Boarded/Cancelled Actions & CSV Export */

document.addEventListener("DOMContentLoaded", () => {
  const listEl = document.getElementById("resList");
  const searchEl = document.getElementById("resSearch");
  const statusEl = document.getElementById("resStatus");
  const exportBtn = document.getElementById("exportCsvBtn");
  const seedBtn = document.getElementById("seedDemoBtn");
  const noticeEl = document.getElementById("resNotice");

  function render() {
    const q = searchEl.value.trim().toLowerCase();
    const st = statusEl.value;
    const items = CampusRide.getReservations().filter(r => {
      const textMatch =
        !q ||
        r.reference.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.regNumber.toLowerCase().includes(q) ||
        r.routeName.toLowerCase().includes(q);
      const statusMatch = !st || r.status === st;
      return textMatch && statusMatch;
    });

    if (!items.length) {
      listEl.innerHTML = `
        <div class="panel-card empty-state">
          No matching reservations found.
          <div class="card-actions" style="margin-top:1rem;">
            <a href="seats.html" class="btn btn-primary btn-sm">Reserve a Seat</a>
            <button type="button" id="emptySeedBtn" class="btn btn-outline btn-sm">Load Demo Bookings</button>
          </div>
        </div>
      `;
      const b = document.getElementById("emptySeedBtn");
      if (b) b.addEventListener("click", () => { CampusRide.seedSampleBookings(); render(); });
      return;
    }

    listEl.innerHTML = items.map(r => {
      const seatsLabel = Array.isArray(r.seatNumbers) && r.seatNumbers.length
        ? r.seatNumbers.map(n => `#${n}`).join(", ")
        : `Seat #${r.seatNumber}`;

      return `
        <article class="reservation-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;flex-wrap:wrap;">
            <span class="ref-code">${r.reference}</span>
            <span class="meta-pill">${r.status}</span>
            <span class="rush-pill">${r.period || CampusRide.getRushPeriod(r.departureTime)}</span>
          </div>
          <div class="summary-kv"><span>Student</span><strong>${r.studentName} (${r.regNumber})</strong></div>
          <div class="summary-kv"><span>Route</span><strong>${r.routeName}</strong></div>
          <div class="summary-kv"><span>Date &amp; Time</span><strong>${r.date} | ${r.departureTime}</strong></div>
          <div class="summary-kv"><span>Seat(s) &amp; Fare</span><strong>${seatsLabel} &bull; KSh ${r.fare || 0}</strong></div>
          <div class="card-actions">
            <button type="button" class="btn btn-outline btn-sm copy-btn" data-ref="${r.reference}">Copy Code</button>
            <a href="confirmation.html?ref=${encodeURIComponent(r.reference)}" class="btn btn-outline btn-sm">Pass</a>
            ${r.status === "Confirmed"
              ? `
                <button type="button" class="btn btn-success btn-sm board-btn" data-ref="${r.reference}">Mark Boarded</button>
                <button type="button" class="btn btn-danger btn-sm cancel-btn" data-ref="${r.reference}">Cancel</button>
              `
              : r.status === "Cancelled"
                ? `<span class="meta-pill">Seats Freed</span>`
                : `<span class="meta-pill">Checked In</span>`}
          </div>
        </article>
      `;
    }).join("");

    document.querySelectorAll(".copy-btn").forEach(btn => {
      btn.addEventListener("click", () => CampusRide.copyText(btn.getAttribute("data-ref")));
    });

    document.querySelectorAll(".board-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const ref = btn.getAttribute("data-ref");
        const updated = CampusRide.getReservations().map(x => x.reference === ref ? { ...x, status: "Boarded" } : x);
        CampusRide.saveReservations(updated);
        noticeEl.innerHTML = `<div class="alert-box">Marked <strong>${ref}</strong> as <strong>Boarded</strong>.</div>`;
        CampusRide.notify(`Boarded ${ref}`);
        render();
      });
    });

    document.querySelectorAll(".cancel-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const ref = btn.getAttribute("data-ref");
        let freed = "";
        const updated = CampusRide.getReservations().map(x => {
          if (x.reference === ref) {
            freed = Array.isArray(x.seatNumbers) && x.seatNumbers.length
              ? x.seatNumbers.map(n => `#${n}`).join(", ")
              : `Seat #${x.seatNumber}`;
            return { ...x, status: "Cancelled" };
          }
          return x;
        });
        CampusRide.saveReservations(updated);
        noticeEl.innerHTML = `<div class="alert-box">Cancelled <strong>${ref}</strong>. ${freed} returned to available pool.</div>`;
        CampusRide.notify(`Cancelled ${ref} - seats freed`);
        render();
      });
    });
  }

  searchEl.addEventListener("input", render);
  statusEl.addEventListener("change", render);
  exportBtn.addEventListener("click", () => CampusRide.exportReservationsCSV());
  seedBtn.addEventListener("click", () => { CampusRide.seedSampleBookings(); render(); });
  render();
});
