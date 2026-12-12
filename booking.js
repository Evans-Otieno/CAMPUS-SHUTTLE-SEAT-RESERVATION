/* CampusRide - Form Validation & Reservation Creation */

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

  if (!draft || !draft.seatNumber) {
    alertBox.innerHTML = `<div class="alert-box">No seat selected yet. <a href="seats.html" style="text-decoration:underline;">Select a seat first</a>.</div>`;
    form.querySelector("button[type='submit']").disabled = true;
    return;
  }

  routeEl.value = draft.routeName;
  dateEl.value = draft.date;
  timeEl.value = draft.departureTime;
  seatEl.value = `Seat #${draft.seatNumber}`;

  summaryBox.innerHTML = `
    <div class="summary-kv"><span>Route</span><strong>${draft.routeName}</strong></div>
    <div class="summary-kv"><span>From &rarr; To</span><strong>${draft.origin || "Campus"} &rarr; ${draft.destination || "Town"}</strong></div>
    <div class="summary-kv"><span>Date</span><strong>${draft.date}</strong></div>
    <div class="summary-kv"><span>Departure</span><strong>${draft.departureTime}</strong></div>
    <div class="summary-kv"><span>Seat</span><strong>Seat #${draft.seatNumber}</strong></div>
    <div class="summary-kv"><span>Fare</span><strong>KSh ${draft.fare || 0}</strong></div>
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
      errPhone.textContent = "Enter a valid phone number (e.g., 0703268941).";
      ok = false;
    }

    const sched = schedules.find(s => s.scheduleId === draft.scheduleId);
    if (sched && CampusRide.isSeatTaken(sched, draft.seatNumber)) {
      errSeat.textContent = `Seat #${draft.seatNumber} is already taken.`;
      CampusRide.notify(`Seat #${draft.seatNumber} was already reserved`);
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
      seatNumber: Number(draft.seatNumber),
      fare: draft.fare || 0,
      studentName: fullName,
      regNumber: regNo,
      phoneNumber: rawPhone,
      status: "Confirmed"
    };

    list.unshift(record);
    CampusRide.saveReservations(list);
    CampusRide.setConfirmation(record);
    CampusRide.clearDraft();
    CampusRide.notify(`Reserved Seat #${record.seatNumber} (${ref})`);
    window.location.href = "confirmation.html";
  });
});
