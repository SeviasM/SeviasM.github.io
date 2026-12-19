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

// --- Monte Carlo Engine ---
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const tableBody = document.querySelector("#loan-table-body");
const runButton = document.querySelector("#run-simulation");
const chart = document.querySelector("#loss-chart");
const feedback = document.querySelector("#run-feedback");
const addLoanBtn = document.querySelector("#add-loan-btn");
const resetLoansBtn = document.querySelector("#reset-loans-btn");

const DEFAULT_LOANS = [
  { id: "A-101", amount: 12000, pd: 2.5, recovery: 60 },
  { id: "A-102", amount: 8500, pd: 4.0, recovery: 45 },
  { id: "A-103", amount: 15000, pd: 1.8, recovery: 70 },
  { id: "A-104", amount: 6000, pd: 6.0, recovery: 35 },
];

function createRowElement(loan) {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <th scope="row">${loan.id}</th>
    <td><input aria-label="${loan.id} balance" class="loan-amount" type="number" min="1" value="${loan.amount}"></td>
    <td><input aria-label="${loan.id} default probability" class="loan-pd" type="number" min="0" max="100" step="0.1" value="${loan.pd}"></td>
    <td><input aria-label="${loan.id} recovery rate" class="loan-recovery" type="number" min="0" max="100" step="0.1" value="${loan.recovery}"></td>
    <td><button type="button" class="table-del-btn" aria-label="Delete loan ${loan.id}" title="Delete loan">×</button></td>
  `;

  tr.querySelector(".table-del-btn").addEventListener("click", () => {
    if (tableBody.querySelectorAll("tr").length <= 1) {
      alert("At least one loan is required in the portfolio.");
      return;
    }
    tr.remove();
    updateExposure();
    runSimulation();
  });

  tr.querySelectorAll("input").forEach((input) => {
    input.addEventListener("input", () => {
      updateExposure();
    });
  });

  return tr;
}

function resetToDefaults() {
  tableBody.innerHTML = "";
  DEFAULT_LOANS.forEach((loan) => {
    tableBody.appendChild(createRowElement(loan));
  });
  updateExposure();
  runSimulation();
}

function readLoans() {
  const rows = Array.from(tableBody.querySelectorAll("tr"));
  return rows.map((row) => ({
    amount: Number(row.querySelector(".loan-amount").value),
    probability: Number(row.querySelector(".loan-pd").value) / 100,
    recovery: Number(row.querySelector(".loan-recovery").value) / 100,
  }));
}

function updateExposure() {
  const amounts = Array.from(tableBody.querySelectorAll(".loan-amount"), (input) => Number(input.value) || 0);
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  const exposureEl = document.querySelector("#total-exposure");
  if (exposureEl) exposureEl.textContent = currency.format(total);
}

function renderDistribution(losses, var95) {
  const maximum = Math.max(...losses, 1);
  const binCount = 18;
  const binWidth = maximum / binCount;
  const bins = Array(binCount).fill(0);

  for (const loss of losses) {
    const index = Math.min(binCount - 1, Math.floor(loss / binWidth));
    bins[index] += 1;
  }

  const peak = Math.max(...bins, 1);
  const varBin = Math.min(binCount - 1, Math.floor(var95 / binWidth));

  chart.innerHTML = bins.map((count, index) => {
    const height = count === 0 ? 1 : Math.max(3, (count / peak) * 100);
    const low = index * binWidth;
    const high = (index + 1) * binWidth;
    const threshold = index === varBin ? "var-bin" : "";
    const label = `${currency.format(low)} – ${currency.format(high)}: ${count.toLocaleString()} scenarios (${((count / losses.length) * 100).toFixed(1)}%)`;
    return `<span class="chart-bar ${threshold}" style="height:${height}%" title="${label}"></span>`;
  }).join("");

  chart.setAttribute("aria-label", `Histogram of ${losses.length} simulated portfolio losses. The lime bin marks the 95 percent VaR threshold.`);
  document.querySelector("#chart-min").textContent = currency.format(0);
  document.querySelector("#chart-max").textContent = currency.format(maximum);
}

function runSimulation() {
  const loans = readLoans();
  const invalidLoan = loans.find((loan) => !Number.isFinite(loan.amount) || loan.amount <= 0
    || !Number.isFinite(loan.probability) || loan.probability < 0 || loan.probability > 1
    || !Number.isFinite(loan.recovery) || loan.recovery < 0 || loan.recovery > 1);

  if (invalidLoan) {
    feedback.textContent = "Check inputs: balances must be positive (> 0), default rate and recovery rate must be between 0% and 100%.";
    feedback.style.color = "#d03030";
    return;
  }

  feedback.style.color = "";
  const scenarioCount = Number(document.querySelector("#simulation-count").value);
  const losses = new Float64Array(scenarioCount);
  let totalSimulatedLoss = 0;

  // Calculate Analytical Expected Loss: sum(Balance * PD * (1 - Recovery))
  const analyticalEL = loans.reduce((sum, loan) => sum + (loan.amount * loan.probability * (1 - loan.recovery)), 0);

  // Monte Carlo Simulation
  for (let s = 0; s < scenarioCount; s += 1) {
    let loss = 0;
    for (let i = 0; i < loans.length; i += 1) {
      if (Math.random() < loans[i].probability) {
        loss += loans[i].amount * (1 - loans[i].recovery);
      }
    }
    losses[s] = loss;
    totalSimulatedLoss += loss;
  }

  losses.sort();
  const percentile = (p) => losses[Math.min(losses.length - 1, Math.floor(p * losses.length))];
  const mean = totalSimulatedLoss / scenarioCount;
  const var95 = percentile(0.95);
  const var99 = percentile(0.99);

  document.querySelector("#mean-loss").textContent = currency.format(mean);
  document.querySelector("#expected-loss").textContent = currency.format(analyticalEL);
  document.querySelector("#var-95").textContent = currency.format(var95);
  document.querySelector("#var-99").textContent = currency.format(var99);

  const runsLabel = document.querySelector("#chart-runs-label");
  if (runsLabel) runsLabel.textContent = `${scenarioCount.toLocaleString()} samples`;

  document.querySelector("#run-summary").textContent = `${scenarioCount.toLocaleString()} scenarios completed. Analytical EL matches mean loss as N increases.`;
  feedback.textContent = `✓ Simulation complete. 95% of simulated scenarios incurred losses below ${currency.format(var95)}.`;

  renderDistribution(losses, var95);
}

// Bind Dynamic Events
if (addLoanBtn) {
  addLoanBtn.addEventListener("click", () => {
    const currentCount = tableBody.querySelectorAll("tr").length;
    const newId = `A-${101 + currentCount}`;
    tableBody.appendChild(createRowElement({ id: newId, amount: 10000, pd: 3.0, recovery: 50 }));
    updateExposure();
    runSimulation();
  });
}

if (resetLoansBtn) {
  resetLoansBtn.addEventListener("click", resetToDefaults);
}

// Attach delete & input events to pre-existing rows
tableBody.querySelectorAll("tr").forEach((row) => {
  const id = row.querySelector("th").textContent.trim();
  const delBtn = row.querySelector(".table-del-btn");
  if (delBtn) {
    delBtn.addEventListener("click", () => {
      if (tableBody.querySelectorAll("tr").length <= 1) {
        alert("At least one loan is required in the portfolio.");
        return;
      }
      row.remove();
      updateExposure();
      runSimulation();
    });
  }
  row.querySelectorAll("input").forEach((input) => {
    input.addEventListener("input", updateExposure);
  });
});

runButton.addEventListener("click", runSimulation);
document.querySelector("#simulation-count").addEventListener("change", runSimulation);

// Initial run
updateExposure();
runSimulation();
