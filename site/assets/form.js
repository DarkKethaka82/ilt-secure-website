// Enquiry form: progressive enhancement. Uses textContent only (never innerHTML),
// so server messages can't inject markup. The server re-validates everything.
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("enquiry");
  const status = document.getElementById("status");
  if (!form) return;
  document.getElementById("started").value = String(Date.now());

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    status.className = "";
    if (!form.checkValidity()) {
      status.textContent = "Please complete every field and tick the consent box.";
      status.className = "err";
      return;
    }
    const button = form.querySelector("button");
    button.disabled = true;
    status.textContent = "Sending…";
    try {
      const res = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const data = await res.json().catch(() => ({}));
      status.textContent = data.message || (res.ok ? "Thank you." : "Something went wrong.");
      status.className = res.ok ? "ok" : "err";
      if (res.ok) form.reset();
    } catch {
      status.textContent = "Network error. Please try again.";
      status.className = "err";
    } finally {
      button.disabled = false;
      document.getElementById("started").value = String(Date.now());
    }
  });
});
