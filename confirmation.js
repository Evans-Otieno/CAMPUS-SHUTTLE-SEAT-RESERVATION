/* CampusRide Pro - Boarding Pass, Copy Code & Print */

document.addEventListener("DOMContentLoaded", () => {
  const view = document.getElementById("ticketView");
  const all = CampusRide.getReservations();
  const refParam = CampusRide.getParam("ref");
  const item = all.find(r => r.reference === refParam) || CampusRide.getConfirmation() || all[0];

  if (!item) {
    view.innerHTML = `<div class="panel-card empty-state">No reservation found. <br><br><a href="seats.html" class="btn btn-primary">Book a Seat</a></div>`;
    return;
  }

  const seatsDisplay = Array.isArray(item.seatNumbers) && item.seatNumbers.length
    ? item.seatNumbers.map(n => `#${n}`).join(", ")
    : `Seat #${item.seatNumber}`;

  view.innerHTML = `
    <div class="boarding-pass">
      <div style="text-align:center;margin-bottom:1rem;">
        <span class="meta-pill">${item.status}</span>
        <span class="rush-pill">${item.period || CampusRide.getRushPeriod(item.departureTime)}</span>
        <h2 style="margin-top:0.45rem;color:var(--brand-primary);">CampusRide Boarding Pass</h2>
        <div class="ref-code" id="refValue">${item.reference}</div>
      </div>
      <div class="ticket-grid">
        <div class="summary-kv"><span>Student Name</span><strong>${item.studentName}</strong></div>
        <div class="summary-kv"><span>Reg. Number</span><strong>${item.regNumber}</strong></div>
        <div class="summary-kv"><span>Phone</span><strong>${item.phoneNumber || "-"}</strong></div>
        <div class="summary-kv"><span>Seat(s)</span><strong>${seatsDisplay}</strong></div>
        <div class="summary-kv"><span>Route</span><strong>${item.routeName}</strong></div>
        <div class="summary-kv"><span>Total Fare</span><strong>KSh ${item.fare || 0}</strong></div>
        <div class="summary-kv"><span>Travel Date</span><strong>${item.date}</strong></div>
        <div class="summary-kv"><span>Departure Time</span><strong>${item.departureTime}</strong></div>
      </div>
      <div class="card-actions no-print" style="margin-top:1rem;">
        <button type="button" id="copyRefBtn" class="btn btn-primary">Copy Reference</button>
        <button type="button" id="printBtn" class="btn btn-navy">Print Pass</button>
        <a href="reservations.html" class="btn btn-outline">My Reservations</a>
      </div>
    </div>
  `;

  document.getElementById("copyRefBtn").addEventListener("click", () => CampusRide.copyText(item.reference));
  document.getElementById("printBtn").addEventListener("click", () => window.print());
});
