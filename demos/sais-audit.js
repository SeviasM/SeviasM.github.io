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

// --- SAIS Deterministic Rule Engine ---
const CATALOG_UNIT_COST = 40;
const PRICE_VARIANCE_THRESHOLD = 0.20;
const THEFT_PRONE = new Set(["ITE", "ELE", "TYR", "FUE", "TOO"]);

function getTier(score) {
  if (score >= 55) return "High";
  if (score >= 30) return "Medium";
  return "Low";
}

function isAfterHours(timeStr) {
  if (!timeStr || !timeStr.includes(":")) return false;
  const [h, m] = timeStr.split(":").map(Number);
  const mins = h * 60 + m;
  return mins < 450 || mins >= 1020;
}

function scoreIssueInput(input) {
  const hits = [];
  const qty = Number(input.qty);
  const unitPrice = Number(input.unitPrice);
  const limit = Number(input.limit) > 0 ? Number(input.limit) : 500;
  const value = Number.isFinite(qty) && Number.isFinite(unitPrice) ? Math.max(0, qty) * Math.max(0, unitPrice) : 0;
  const reqBy = (input.requestedBy || "").trim();
  const appBy = (input.approvedBy || "").trim();
  const issBy = (input.issuedBy || "").trim();
  const afterHours = isAfterHours(input.time);

  if (!Number.isFinite(qty) || qty <= 0) {
    hits.push({ rule: "non_positive_qty", weight: 40, label: "Non-positive qty (+40)" });
  }
  if (reqBy && appBy && reqBy.toLowerCase() === appBy.toLowerCase()) {
    hits.push({ rule: "self_approval", weight: 35, label: "Self-approval SoD (+35)" });
  }
  if (!appBy) {
    hits.push({ rule: "missing_approver", weight: 30, label: "Missing approver (+30)" });
  }
  if (reqBy && issBy && reqBy.toLowerCase() === issBy.toLowerCase()) {
    hits.push({ rule: "self_issuance", weight: 30, label: "Self-issuance SoD (+30)" });
  }
  if (appBy && issBy && appBy.toLowerCase() === issBy.toLowerCase()) {
    hits.push({ rule: "approver_is_issuer", weight: 25, label: "Approver is issuer SoD (+25)" });
  }
  if (!reqBy) {
    hits.push({ rule: "missing_requester", weight: 20, label: "Missing requester (+20)" });
  }
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
    hits.push({ rule: "no_price", weight: 5, label: "Missing unit price (+5)" });
  } else if (Math.abs(unitPrice - CATALOG_UNIT_COST) / CATALOG_UNIT_COST > PRICE_VARIANCE_THRESHOLD) {
    hits.push({ rule: "price_variance", weight: 20, label: "Price variance >20% (+20)" });
  }
  if (afterHours) {
    hits.push({ rule: "after_hours", weight: 20, label: "After-hours 07:30–17:00 (+20)" });
    if (THEFT_PRONE.has(input.category)) {
      hits.push({ rule: "after_hours_theft_prone", weight: 15, label: "After-hours theft-prone (+15)" });
    }
  }
  if (input.weekend) {
    hits.push({ rule: "is_weekend", weight: 15, label: "Weekend activity (+15)" });
  }
  if (value >= 0.8 * limit && value < limit) {
    hits.push({ rule: "just_below_limit", weight: 15, label: `Just below $${limit} limit (+15)` });
  }

  const rawScore = hits.reduce((sum, h) => sum + h.weight, 0);
  const riskScore = Math.min(100, rawScore);
  return {
    riskScore,
    tier: getTier(riskScore),
    value,
    hits,
  };
}

const DEFAULT_RECORDS = [
  {
    reqNo: "REQ-2026-0418",
    dept: "ICT",
    item: "ITE-SSD-1TB · Enterprise NVMe Drive",
    category: "ITE",
    qty: 8,
    unitPrice: 58,
    value: 464,
    time: "21:15",
    weekend: false,
    requestedBy: "K. Ndlovu",
    approvedBy: "K. Ndlovu",
    issuedBy: "R. Chuma",
    riskScore: 85,
    tier: "High",
    hits: ["Self-approval SoD (+35)", "After-hours (+20)", "After-hours theft-prone (+15)", "Just below $500 limit (+15)"],
    triage: "Investigating",
    note: "Same actor requested and approved 8 NVMe drives after 21:00 right under the $500 threshold.",
  },
  {
    reqNo: "REQ-2026-0412",
    dept: "EST",
    item: "FUE-DSL-20L · Diesel Drum Allocation",
    category: "FUE",
    qty: 10,
    unitPrice: 48,
    value: 480,
    time: "18:40",
    weekend: true,
    requestedBy: "M. Sibanda",
    approvedBy: "P. Dube",
    issuedBy: "P. Dube",
    riskScore: 90,
    tier: "High",
    hits: ["Approver is issuer SoD (+25)", "After-hours (+20)", "After-hours theft-prone (+15)", "Weekend activity (+15)", "Just below $500 limit (+15)"],
    triage: "Unreviewed",
    note: "",
  },
  {
    reqNo: "REQ-2026-0409",
    dept: "ENG",
    item: "ELE-CBL-100M · Armored Copper Cable",
    category: "ELE",
    qty: 6,
    unitPrice: 64,
    value: 384,
    time: "14:20",
    weekend: false,
    requestedBy: "B. Ncube",
    approvedBy: "L. Banda",
    issuedBy: "B. Ncube",
    riskScore: 50,
    tier: "Medium",
    hits: ["Self-issuance SoD (+30)", "Price variance >20% (+20)"],
    triage: "Unreviewed",
    note: "",
  },
  {
    reqNo: "REQ-2026-0403",
    dept: "OPS",
    item: "STA-A4-BOX · A4 Printing Paper Box",
    category: "STA",
    qty: 12,
    unitPrice: 36,
    value: 432,
    time: "10:15",
    weekend: false,
    requestedBy: "N. Gumbo",
    approvedBy: "F. Zhou",
    issuedBy: "R. Chuma",
    riskScore: 15,
    tier: "Low",
    hits: ["Just below $500 limit (+15)"],
    triage: "Cleared",
    note: "Verified batch requisition against operations form.",
  },
];

let records = DEFAULT_RECORDS.map((r) => ({ ...r }));
let activeTier = "All";
let selectedReqNo = records[0].reqNo;
let nextSeq = 419;

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const testerForm = document.querySelector("#audit-tester-form");
const reqOrg = document.querySelector("#req-org");
const reqLimit = document.querySelector("#req-limit");
const reqDept = document.querySelector("#req-dept");
const reqCategory = document.querySelector("#req-category");
const reqQty = document.querySelector("#req-qty");
const reqPrice = document.querySelector("#req-price");
const reqTime = document.querySelector("#req-time");
const reqWeekend = document.querySelector("#req-weekend");
const reqRequester = document.querySelector("#req-requester");
const reqApprover = document.querySelector("#req-approver");
const reqIssuer = document.querySelector("#req-issuer");
const liveOrgLabelEl = document.querySelector("#live-org-label");
const liveScoreEl = document.querySelector("#live-score");
const liveTierEl = document.querySelector("#live-tier");
const liveRulesEl = document.querySelector("#live-rules");

const auditTotalEl = document.querySelector("#audit-total");
const auditHighEl = document.querySelector("#audit-high");
const auditMediumEl = document.querySelector("#audit-medium");
const auditFlaggedValEl = document.querySelector("#audit-flagged-value");
const auditQueueEl = document.querySelector("#audit-queue");
const auditInspectorEl = document.querySelector("#audit-inspector");
const filterBarEl = document.querySelector("#audit-filter-bar");
const resetBtn = document.querySelector("#reset-audit-btn");

function readTesterInput() {
  return {
    org: (reqOrg.value || "SAIS Audit Workspace").trim(),
    limit: reqLimit.value,
    dept: reqDept.value,
    category: reqCategory.value,
    qty: reqQty.value,
    unitPrice: reqPrice.value,
    time: reqTime.value,
    weekend: reqWeekend.checked,
    requestedBy: reqRequester.value,
    approvedBy: reqApprover.value,
    issuedBy: reqIssuer.value,
  };
}

function updateLivePreview() {
  const input = readTesterInput();
  const result = scoreIssueInput(input);
  liveOrgLabelEl.textContent = `${input.org.toUpperCase()} · RISK SCORE`;
  liveScoreEl.textContent = String(result.riskScore);
  liveTierEl.textContent = result.tier;
  liveTierEl.className = `risk-pill tier-${result.tier.toLowerCase()}`;

  if (result.hits.length === 0) {
    liveRulesEl.innerHTML = `<span class="rule-chip clean">No deterministic policy violations</span>`;
  } else {
    liveRulesEl.innerHTML = result.hits
      .map((h) => `<span class="rule-chip">${escapeHtml(h.label)}</span>`)
      .join("");
  }
}

function updateKPIs() {
  const high = records.filter((r) => r.tier === "High").length;
  const medium = records.filter((r) => r.tier === "Medium").length;
  const flaggedVal = records
    .filter((r) => r.tier === "High" || r.tier === "Medium")
    .reduce((sum, r) => sum + r.value, 0);

  auditTotalEl.textContent = String(records.length);
  auditHighEl.textContent = String(high);
  auditMediumEl.textContent = String(medium);
  auditFlaggedValEl.textContent = currency.format(flaggedVal);
}

function renderQueue() {
  const filtered = activeTier === "All" ? records : records.filter((r) => r.tier === activeTier);
  if (!filtered.length) {
    auditQueueEl.innerHTML = `<div class="empty-state">No issues in the ${escapeHtml(activeTier)} risk tier.</div>`;
    return;
  }

  auditQueueEl.innerHTML = "";
  for (const rec of filtered) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `audit-row ${rec.reqNo === selectedReqNo ? "selected" : ""}`;
    btn.innerHTML = `
      <div>
        <strong>${escapeHtml(rec.reqNo)} · ${escapeHtml(rec.dept)} (${escapeHtml(rec.category)})</strong>
        <small>${escapeHtml(rec.item)} · ${currency.format(rec.value)} · ${escapeHtml(rec.time)}${rec.weekend ? " (Wknd)" : ""}</small>
      </div>
      <span class="triage-badge">${escapeHtml(rec.triage)}</span>
      <span class="risk-pill tier-${rec.tier.toLowerCase()}">${rec.riskScore} · ${rec.tier}</span>
    `;
    btn.addEventListener("click", () => {
      selectedReqNo = rec.reqNo;
      renderQueue();
      renderInspector();
    });
    auditQueueEl.appendChild(btn);
  }
}

function renderInspector() {
  const rec = records.find((r) => r.reqNo === selectedReqNo) || records[0];
  if (!rec) {
    auditInspectorEl.innerHTML = "";
    return;
  }

  const reqLabel = rec.requestedBy || "— (missing)";
  const appLabel = rec.approvedBy || "— (missing)";
  const issLabel = rec.issuedBy || "— (missing)";
  const sodSameReqApp = rec.requestedBy && rec.approvedBy && rec.requestedBy.toLowerCase() === rec.approvedBy.toLowerCase();
  const sodSameAppIss = rec.approvedBy && rec.issuedBy && rec.approvedBy.toLowerCase() === rec.issuedBy.toLowerCase();
  const sodSameReqIss = rec.requestedBy && rec.issuedBy && rec.requestedBy.toLowerCase() === rec.issuedBy.toLowerCase();

  auditInspectorEl.innerHTML = `
    <div class="inspector-top">
      <div>
        <span class="dot-label" style="color:var(--grey)">DRILL-DOWN LEAD · ${escapeHtml(rec.reqNo)}</span>
        <h3>${escapeHtml(rec.item)}</h3>
      </div>
      <span class="risk-pill tier-${rec.tier.toLowerCase()}">${rec.riskScore} / 100 · ${rec.tier}</span>
    </div>
    <div class="sod-chain">
      <div><span>Requested</span><strong>${escapeHtml(reqLabel)}</strong></div>
      <div><span>Approved</span><strong class="${sodSameReqApp ? "sod-conflict" : ""}">${escapeHtml(appLabel)}</strong></div>
      <div><span>Issued</span><strong class="${sodSameAppIss || sodSameReqIss ? "sod-conflict" : ""}">${escapeHtml(issLabel)}</strong></div>
    </div>
    <div class="rule-chips">
      ${rec.hits.length ? rec.hits.map((h) => `<span class="rule-chip">${escapeHtml(h)}</span>`).join("") : `<span class="rule-chip clean">No deterministic rule hits</span>`}
    </div>
    <div class="triage-controls">
      <label for="inspector-triage">Auditor triage status
        <select id="inspector-triage">
          <option value="Unreviewed" ${rec.triage === "Unreviewed" ? "selected" : ""}>Unreviewed</option>
          <option value="Investigating" ${rec.triage === "Investigating" ? "selected" : ""}>Investigating</option>
          <option value="Confirmed" ${rec.triage === "Confirmed" ? "selected" : ""}>Confirmed</option>
          <option value="Cleared" ${rec.triage === "Cleared" ? "selected" : ""}>Cleared</option>
        </select>
      </label>
      <label for="inspector-note">Auditor note
        <input id="inspector-note" type="text" value="${escapeHtml(rec.note || "")}" placeholder="Record audit lead observation...">
      </label>
    </div>
  `;

  const triageSelect = auditInspectorEl.querySelector("#inspector-triage");
  const noteInput = auditInspectorEl.querySelector("#inspector-note");

  triageSelect.addEventListener("change", () => {
    rec.triage = triageSelect.value;
    renderQueue();
  });

  noteInput.addEventListener("input", () => {
    rec.note = noteInput.value;
  });
}

// Event Wiring
[reqOrg, reqLimit, reqDept, reqCategory, reqQty, reqPrice, reqTime, reqWeekend, reqRequester, reqApprover, reqIssuer].forEach((el) => {
  el.addEventListener("input", updateLivePreview);
  el.addEventListener("change", updateLivePreview);
});

testerForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const input = readTesterInput();
  const scored = scoreIssueInput(input);
  const newReq = `REQ-2026-0${nextSeq++}`;
  records.unshift({
    reqNo: newReq,
    dept: input.dept,
    item: `${input.category}-SIM · Custom Store Requisition (${input.qty} units)`,
    category: input.category,
    qty: Number(input.qty) || 0,
    unitPrice: Number(input.unitPrice) || 0,
    value: scored.value,
    time: input.time || "12:00",
    weekend: input.weekend,
    requestedBy: input.requestedBy.trim(),
    approvedBy: input.approvedBy.trim(),
    issuedBy: input.issuedBy.trim(),
    riskScore: scored.riskScore,
    tier: scored.tier,
    hits: scored.hits.map((h) => h.label),
    triage: "Unreviewed",
    note: "",
  });
  selectedReqNo = newReq;
  activeTier = "All";
  filterBarEl.querySelectorAll(".filter-pill").forEach((b) => {
    b.classList.toggle("active", b.dataset.tier === "All");
  });
  updateKPIs();
  renderQueue();
  renderInspector();
});

filterBarEl.querySelectorAll(".filter-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeTier = btn.dataset.tier;
    filterBarEl.querySelectorAll(".filter-pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderQueue();
  });
});

resetBtn.addEventListener("click", () => {
  records = DEFAULT_RECORDS.map((r) => ({ ...r }));
  selectedReqNo = records[0].reqNo;
  activeTier = "All";
  filterBarEl.querySelectorAll(".filter-pill").forEach((b) => {
    b.classList.toggle("active", b.dataset.tier === "All");
  });
  updateKPIs();
  renderQueue();
  renderInspector();
});

// Initial render
updateLivePreview();
updateKPIs();
renderQueue();
renderInspector();
