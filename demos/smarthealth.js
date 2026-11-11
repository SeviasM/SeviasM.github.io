const activityPanel = document.querySelector("#activity-panel");
const tabButtons = document.querySelectorAll("[data-view]");
const claims = [
  { title: "Dental check-up", date: "Jul 8, 2026", id: "CL-1032", amount: 120, status: "review", statusLabel: "In review" },
  { title: "Pharmacy visit", date: "Jun 21, 2026", id: "CL-1024", amount: 48.5, status: "approved", statusLabel: "Approved" },
  { title: "General consultation", date: "Jun 2, 2026", id: "CL-1011", amount: 75, status: "processing", statusLabel: "Processing" },
];

function renderClaims() {
  activityPanel.setAttribute("aria-labelledby", "tab-claims");
  const list = document.createElement("div");
  list.className = "claim-list";

  for (const claim of claims) {
    const row = document.createElement("div");
    row.className = "claim-row";
    row.dataset.status = claim.status;

    const details = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = claim.title;
    const metadata = document.createElement("small");
    metadata.textContent = `${claim.date} · ${claim.id}`;
    details.append(title, metadata);

    const amount = document.createElement("span");
    amount.className = "claim-amount";
    amount.textContent = `$${claim.amount.toFixed(2)}`;

    const status = document.createElement("span");
    status.className = `claim-status ${claim.status === "review" || claim.status === "approved" ? claim.status : ""}`.trim();
    status.textContent = claim.statusLabel;

    row.append(details, amount, status);
    list.append(row);
  }

  activityPanel.replaceChildren(list);
  document.querySelector("#all-count").textContent = String(claims.length);
  document.querySelector("#review-count").textContent = String(claims.filter((claim) => claim.status === "review").length);
  document.querySelector("#approved-count").textContent = String(claims.filter((claim) => claim.status === "approved").length);
}

function renderSubmitForm() {
  activityPanel.setAttribute("aria-labelledby", "tab-submit");
  activityPanel.innerHTML = `
    <form class="claim-form" id="claim-form">
      <label>Service or provider<input name="provider" placeholder="e.g. Community Dental" required></label>
      <label>Claim amount (USD)<input name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" required></label>
      <label>Claim type<select name="type" required><option value="">Choose a type</option><option>Medical</option><option>Dental</option><option>Pharmacy</option><option>Other</option></select></label>
      <label>Notes<textarea name="notes" rows="3" placeholder="Optional details"></textarea></label>
      <button class="demo-button" type="submit">Add sample claim <span aria-hidden="true">↗</span></button>
      <p class="form-feedback" aria-live="polite"></p>
    </form>`;

  document.querySelector("#claim-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    claims.unshift({
      title: data.get("type").toString() + " · " + data.get("provider").toString().trim(),
      date: new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date()),
      id: `DEMO-${String(claims.length + 1).padStart(3, "0")}`,
      amount: Number(data.get("amount")),
      status: "review",
      statusLabel: "In review",
    });
    form.reset();
    form.querySelector(".form-feedback").textContent = "Sample claim added to this page only; nothing was sent or saved.";
  });
}

function renderUpdates() {
  activityPanel.setAttribute("aria-labelledby", "tab-updates");
  activityPanel.innerHTML = `
    <div class="notification-list">
      <article class="notification"><strong>Claim received</strong><p>Your dental check-up claim is being reviewed. · Jul 8, 2026</p></article>
      <article class="notification"><strong>Claim approved</strong><p>Your pharmacy claim has been approved. · Jun 21, 2026</p></article>
      <article class="notification"><strong>Plan reminder</strong><p>Review your sample annual cover summary any time. · Jun 1, 2026</p></article>
    </div>`;
}

for (const tab of tabButtons) {
  tab.addEventListener("click", () => {
    for (const button of tabButtons) button.setAttribute("aria-selected", String(button === tab));
    if (tab.dataset.view === "claims") renderClaims();
    if (tab.dataset.view === "submit") renderSubmitForm();
    if (tab.dataset.view === "updates") renderUpdates();
  });
}
