/* CampusRide - Reservations View & Cancellation */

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
      listEl.innerHTML = `<div class="panel-card empty-state">No reservations found. <br><br><a href="seats.html" class="btn btn-primary">Reserve a Seat</a></div>`;
      return;
    }

    listEl.innerHTML = items.map(r => `
      <article class="reservation-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="ref-code">${r.reference}</span>
          <span class="meta-pill">${r.status}</span>
        </div>
        <div class="summary-kv"><span>Student</span><strong>${r.studentName} (${r.regNumber})</strong></div>
        <div class="summary-kv"><span>Route</span><strong>${r.routeName}</strong></div>
        <div class="summary-kv"><span>Date &amp; Time</span><strong>${r.date} | ${r.departureTime}</strong></div>
        <div class="summary-kv"><span>Seat</span><strong>Seat #${r.seatNumber}</strong></div>
        <div class="card-actions">
          <a href="confirmation.html?ref=${encodeURIComponent(r.reference)}" class="btn btn-outline btn-sm">Ticket</a>
          ${r.status === "Confirmed"
            ? `<button type="button" class="btn btn-danger btn-sm cancel-btn" data-ref="${r.reference}">Cancel Reservation</button>`
            : `<span class="meta-pill">Seat Freed</span>`}
        </div>
      </article>
    `).join("");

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
        render();
      });
    });
  }

  searchEl.addEventListener("input", render);
  render();
});
