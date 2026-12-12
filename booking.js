/* CampusRide Pro - Multi-Seat Validation & Reservation Creation */

document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("bookingForm");
  const alertBox = document.getElementById("bookingAlert");
  const summaryBox = document.getElementById("bookingSummary");
  const nameEl = document.getElementById("stuName");
  const regEl = document.getElementById("stuReg");
  const phoneEl = document.getElementById("stuPhone");
  const routeEl = document.getElementById("bookRoute");
  const dateEl = document.getElementById("bookDate");
  const timeEl = document.getElementById("bookTime");
  const seatEl = document.getElementById("bookSeat");

  const errName = document.getElementById("errStuName");
  const errReg = document.getElementById("errStuReg");
  const errPhone = document.getElementById("errStuPhone");
  const errSeat = document.getElementById("errBookSeat");

  let schedules = [];
  const draft = CampusRide.getDraft();

  try {
    const data = await CampusRide.loadAll();
    schedules = data.schedules;
  } catch (err) {
    alertBox.innerHTML = `<div class="alert-box">${err.message}</div>`;
  }

  const seatsList = draft && Array.isArray(draft.seatNumbers) && draft.seatNumbers.length
    ? draft.seatNumbers.map(Number)
    : draft && draft.seatNumber ? [Number(draft.seatNumber)] : [];

  if (!draft || !seatsList.length) {
    alertBox.innerHTML = `<div class="alert-box">No seat selected yet. <a href="seats.html" style="text-decoration:underline;">Select seat(s) first</a>.</div>`;
    form.querySelector("button[type='submit']").disabled = true;
    return;
  }

  const period = CampusRide.getRushPeriod(draft.departureTime, draft.period);
  const totalFare = Number(draft.fare || (Number(draft.unitFare || 0) * seatsList.length));

  routeEl.value = draft.routeName;
  dateEl.value = `${draft.date} (${period})`;
  timeEl.value = draft.departureTime;
  seatEl.value = seatsList.map(n => `Seat #${n}`).join(", ");

  summaryBox.innerHTML = `
    <div class="summary-kv"><span>Route</span><strong>${draft.routeName}</strong></div>
    <div class="summary-kv"><span>From &rarr; To</span><strong>${draft.origin || "Campus"} &rarr; ${draft.destination || "Town"}</strong></div>
    <div class="summary-kv"><span>Period</span><strong>${period}</strong></div>
    <div class="summary-kv"><span>Date &amp; Time</span><strong>${draft.date} | ${draft.departureTime}</strong></div>
    <div class="summary-kv"><span>Seats (${seatsList.length})</span><strong>${seatsList.map(n => `#${n}`).join(", ")}</strong></div>
    <div class="summary-kv"><span>Total Fare</span><strong>KSh ${totalFare}</strong></div>
  `;

  form.addEventListener("submit", e => {
    e.preventDefault();
    errName.textContent = "";
    errReg.textContent = "";
    errPhone.textContent = "";
    errSeat.textContent = "";

    const fullName = nameEl.value.trim();
    const regNo = regEl.value.trim().toUpperCase();
    const rawPhone = phoneEl.value.trim().replace(/[\s-]/g, "");
    let ok = true;

    if (fullName.length < 3 || !/^[A-Za-z\s.'-]{3,}$/.test(fullName)) {
      errName.textContent = "Enter your full name.";
      ok = false;
    }
    if (regNo.length < 5) {
      errReg.textContent = "Enter a valid registration number.";
      ok = false;
    }
    if (!/^(?:\+254|254|0)(?:7\d{8}|1\d{8})$/.test(rawPhone)) {
      errPhone.textContent = "Enter a valid phone number (e.g., 0709206464).";
      ok = false;
    }

    const sched = schedules.find(s => s.scheduleId === draft.scheduleId);
    const conflict = sched ? seatsList.find(n => CampusRide.isSeatTaken(sched, n)) : null;
    if (conflict) {
      errSeat.textContent = `Seat #${conflict} is already taken. Go back and pick another seat.`;
      CampusRide.notify(`Seat #${conflict} was already reserved`);
      ok = false;
    }

    if (!ok) return;

    const list = CampusRide.getReservations();
    let ref = CampusRide.makeReference();
    while (list.some(x => x.reference === ref)) ref = CampusRide.makeReference();

    const record = {
      reference: ref,
      scheduleId: draft.scheduleId,
      routeId: draft.routeId,
      routeName: draft.routeName,
      date: draft.date,
      departureTime: draft.departureTime,
      period,
      seatNumbers: seatsList,
      seatNumber: seatsList[0],
      fare: totalFare,
      studentName: fullName,
      regNumber: regNo,
      phoneNumber: rawPhone,
      status: "Confirmed"
    };

    list.unshift(record);
    CampusRide.saveReservations(list);
    CampusRide.setConfirmation(record);
    CampusRide.clearDraft();
    CampusRide.notify(`Reserved ${seatsList.map(n => `#${n}`).join(", ")} (${ref})`);
    window.location.href = "confirmation.html";
  });
});
