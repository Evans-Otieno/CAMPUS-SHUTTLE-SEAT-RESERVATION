/* CampusRide - Reservations Lookup, Copy Code, Demo Seed & Cancellation */

document.addEventListener("DOMContentLoaded", () => {
  const listEl = document.getElementById("resList");
  const searchEl = document.getElementById("resSearch");
  const noticeEl = document.getElementById("resNotice");

  function render() {
    const q = searchEl.value.trim().toLowerCase();
    const items = CampusRide.getReservations().filter(r =>
      !q ||
      r.reference.toLowerCase().includes(q) ||
      r.studentName.toLowerCase().includes(q) ||
      r.regNumber.toLowerCase().includes(q) ||
      r.routeName.toLowerCase().includes(q)
    );

    if (!items.length) {
      listEl.innerHTML = `
        <div class="panel-card empty-state">
          No reservations found.
          <div class="card-actions" style="margin-top:1rem;">
            <a href="seats.html" class="btn btn-primary btn-sm">Reserve a Seat</a>
            <button type="button" id="loadSampleBtn" class="btn btn-outline btn-sm">Load Sample Booking</button>
          </div>
        </div>
      `;
      const sampleBtn = document.getElementById("loadSampleBtn");
      if (sampleBtn) {
        sampleBtn.addEventListener("click", () => {
          CampusRide.seedSampleBooking();
          render();
        });
      }
      return;
    }

    listEl.innerHTML = items.map(r => `
      <article class="reservation-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
          <span class="ref-code">${r.reference}</span>
          <span class="meta-pill">${r.status}</span>
        </div>
        <div class="summary-kv"><span>Student</span><strong>${r.studentName} (${r.regNumber})</strong></div>
        <div class="summary-kv"><span>Route</span><strong>${r.routeName}</strong></div>
        <div class="summary-kv"><span>Date &amp; Time</span><strong>${r.date} | ${r.departureTime}</strong></div>
        <div class="summary-kv"><span>Seat</span><strong>Seat #${r.seatNumber}</strong></div>
        <div class="card-actions">
          <button type="button" class="btn btn-outline btn-sm copy-btn" data-ref="${r.reference}">Copy Code</button>
          <a href="confirmation.html?ref=${encodeURIComponent(r.reference)}" class="btn btn-outline btn-sm">Ticket</a>
          ${r.status === "Confirmed"
            ? `<button type="button" class="btn btn-danger btn-sm cancel-btn" data-ref="${r.reference}">Cancel</button>`
            : `<span class="meta-pill">Seat Freed</span>`}
        </div>
      </article>
    `).join("");

    document.querySelectorAll(".copy-btn").forEach(btn => {
      btn.addEventListener("click", () => CampusRide.copyText(btn.getAttribute("data-ref")));
    });

    document.querySelectorAll(".cancel-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const ref = btn.getAttribute("data-ref");
        const all = CampusRide.getReservations();
        let freedSeat = null;
        const updated = all.map(x => {
          if (x.reference === ref) {
            freedSeat = x.seatNumber;
            return { ...x, status: "Cancelled" };
          }
          return x;
        });
        CampusRide.saveReservations(updated);
        noticeEl.innerHTML = `<div class="alert-box">Cancelled <strong>${ref}</strong>. Seat #${freedSeat} is now available again.</div>`;
        CampusRide.notify(`Cancelled ${ref} - Seat #${freedSeat} freed`);
        render();
      });
    });
  }

  searchEl.addEventListener("input", render);
  render();
});
