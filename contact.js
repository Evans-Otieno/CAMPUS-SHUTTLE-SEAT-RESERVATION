/* CampusRide Pro - Contact Form Validation */

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("contactForm");
  const nameEl = document.getElementById("cName");
  const emailEl = document.getElementById("cEmail");
  const msgEl = document.getElementById("cMsg");
  const errName = document.getElementById("errCName");
  const errEmail = document.getElementById("errCEmail");
  const errMsg = document.getElementById("errCMsg");
  const notice = document.getElementById("contactNotice");

  form.addEventListener("submit", e => {
    e.preventDefault();
    errName.textContent = "";
    errEmail.textContent = "";
    errMsg.textContent = "";
    notice.innerHTML = "";
    let ok = true;

    if (nameEl.value.trim().length < 2) { errName.textContent = "Enter your name."; ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailEl.value.trim())) { errEmail.textContent = "Enter a valid email."; ok = false; }
    if (msgEl.value.trim().length < 5) { errMsg.textContent = "Enter a message."; ok = false; }

    if (!ok) return;
    notice.innerHTML = `<div class="alert-box">Message sent for ${nameEl.value.trim()}.</div>`;
    CampusRide.notify("Message sent to CampusRide dispatch");
    form.reset();
  });
});
