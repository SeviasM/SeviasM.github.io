// --- Theme Sync ---
const THEME_STORAGE_KEY = "sm_portfolio_theme";
const themeButtons = document.querySelectorAll("[data-set-theme]");

function applyDemoTheme(theme, save = true) {
  document.documentElement.dataset.theme = theme;
  for (const option of themeButtons) {
    option.setAttribute("aria-pressed", String(option.dataset.setTheme === theme));
  }
  if (save) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (_) {}
  }
}

const savedTheme = (() => {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY);
  } catch (_) {
    return null;
  }
})();

if (savedTheme) {
  applyDemoTheme(savedTheme, false);
} else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
  applyDemoTheme("dark", false);
} else {
  applyDemoTheme("light", false);
}

for (const button of themeButtons) {
  button.addEventListener("click", () => {
    applyDemoTheme(button.dataset.setTheme);
  });
}

// --- SmartHealth Prototype State ---
const activityPanel = document.querySelector("#activity-panel");
const tabButtons = document.querySelectorAll("[data-view]");

const claims = [
  { title: "Dental check-up", date: "Jul 8, 2026", id: "CL-1032", amount: 120.0, status: "review", statusLabel: "In review" },
  { title: "Pharmacy prescription", date: "Jun 21, 2026", id: "CL-1024", amount: 48.5, status: "approved", statusLabel: "Approved" },
  { title: "General consultation", date: "Jun 2, 2026", id: "CL-1011", amount: 75.0, status: "processing", statusLabel: "Processing" },
];

let activeFilter = "all";

function updateCounts() {
  const allCount = document.querySelector("#all-count");
  const reviewCount = document.querySelector("#review-count");
  const approvedCount = document.querySelector("#approved-count");

  if (allCount) allCount.textContent = String(claims.length);
  if (reviewCount) reviewCount.textContent = String(claims.filter((c) => c.status === "review").length);
  if (approvedCount) approvedCount.textContent = String(claims.filter((c) => c.status === "approved").length);
}

function renderClaims() {
  activityPanel.setAttribute("aria-labelledby", "tab-claims");
  
  const container = document.createElement("div");

  // Status Filter Bar
  const filterBar = document.createElement("div");
  filterBar.className = "filter-bar";
  filterBar.innerHTML = `
    <span>Filter:</span>
    <button type="button" class="filter-pill ${activeFilter === "all" ? "active" : ""}" data-filter="all">All (${claims.length})</button>
    <button type="button" class="filter-pill ${activeFilter === "review" ? "active" : ""}" data-filter="review">In review (${claims.filter(c => c.status === "review").length})</button>
    <button type="button" class="filter-pill ${activeFilter === "approved" ? "active" : ""}" data-filter="approved">Approved (${claims.filter(c => c.status === "approved").length})</button>
    <button type="button" class="filter-pill ${activeFilter === "processing" ? "active" : ""}" data-filter="processing">Processing (${claims.filter(c => c.status === "processing").length})</button>
  `;

  filterBar.querySelectorAll(".filter-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.filter;
      renderClaims();
    });
  });
  container.appendChild(filterBar);

  const filteredClaims = activeFilter === "all" ? claims : claims.filter((c) => c.status === activeFilter);

  if (filteredClaims.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = `No claims with status "${activeFilter}".`;
    container.appendChild(empty);
  } else {
    const list = document.createElement("div");
    list.className = "claim-list";

    for (const claim of filteredClaims) {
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
    container.appendChild(list);
  }

  activityPanel.replaceChildren(container);
  updateCounts();
}

function renderSubmitForm() {
  activityPanel.setAttribute("aria-labelledby", "tab-submit");
  activityPanel.innerHTML = `
    <form class="claim-form" id="claim-form">
      <label>Service or provider
        <input name="provider" placeholder="e.g. Harare Central Dental Clinic" required>
      </label>
      <label>Claim amount (USD)
        <input name="amount" type="number" min="0.01" step="0.01" placeholder="95.00" required>
      </label>
      <label>Claim type
        <select name="type" required>
          <option value="">Choose a type</option>
          <option value="Dental">Dental Care</option>
          <option value="Pharmacy">Prescription / Pharmacy</option>
          <option value="Consultation">General Consultation</option>
          <option value="Optical">Optical &amp; Vision</option>
          <option value="Other">Specialist Treatment</option>
        </select>
      </label>
      <label>Notes / Procedure summary
        <textarea name="notes" rows="3" placeholder="Brief description of the consultation or procedure..."></textarea>
      </label>
      <button class="demo-button" type="submit">Submit sample claim <span aria-hidden="true">↗</span></button>
      <div class="form-feedback" id="submit-feedback" aria-live="polite"></div>
    </form>`;

  const form = document.querySelector("#claim-form");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const provider = data.get("provider").toString().trim();
    const claimType = data.get("type").toString();
    const amountVal = Number(data.get("amount"));

    claims.unshift({
      title: `${claimType} · ${provider}`,
      date: new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date()),
      id: `DEMO-${String(claims.length + 1).padStart(3, "0")}`,
      amount: amountVal,
      status: "review",
      statusLabel: "In review",
    });

    updateCounts();
    form.reset();

    const feedback = form.querySelector("#submit-feedback");
    feedback.innerHTML = `
      ✓ Claim of $${amountVal.toFixed(2)} submitted for review! 
      <button type="button" class="demo-button demo-button-secondary" id="go-to-claims-btn" style="margin-left: 10px; padding: 4px 12px; font-size: .7rem;">View Claims List →</button>
    `;

    feedback.querySelector("#go-to-claims-btn").addEventListener("click", () => {
      activeFilter = "all";
      switchTab("claims");
    });
  });
}

function renderUpdates() {
  activityPanel.setAttribute("aria-labelledby", "tab-updates");
  activityPanel.innerHTML = `
    <div class="notification-list">
      <article class="notification">
        <strong>Claim under review · Dental check-up</strong>
        <p>Your dental claim (CL-1032) is being processed by the adjudications team. · Jul 8, 2026</p>
      </article>
      <article class="notification">
        <strong>Claim approved · Pharmacy prescription</strong>
        <p>$48.50 has been approved and credited towards your annual allowance. · Jun 21, 2026</p>
      </article>
      <article class="notification">
        <strong>Benefit limit reminder</strong>
        <p>You have used $243.50 of your $2,400.00 annual outpatient limit. · Jun 1, 2026</p>
      </article>
    </div>`;
}

function switchTab(viewName) {
  for (const button of tabButtons) {
    button.setAttribute("aria-selected", String(button.dataset.view === viewName));
  }
  if (viewName === "claims") renderClaims();
  if (viewName === "submit") renderSubmitForm();
  if (viewName === "updates") renderUpdates();
}

for (const tab of tabButtons) {
  tab.addEventListener("click", () => switchTab(tab.dataset.view));
}

// Initial render
renderClaims();
