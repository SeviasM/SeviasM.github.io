const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const rows = Array.from(document.querySelectorAll(".loan-table tbody tr"));
const runButton = document.querySelector("#run-simulation");
const chart = document.querySelector("#loss-chart");
const feedback = document.querySelector("#run-feedback");

function readLoans() {
  return rows.map((row) => ({
    amount: Number(row.querySelector(".loan-amount").value),
    probability: Number(row.querySelector(".loan-pd").value) / 100,
    recovery: Number(row.querySelector(".loan-recovery").value) / 100,
  }));
}

function updateExposure() {
  const amounts = Array.from(document.querySelectorAll(".loan-amount"), (input) => Number(input.value) || 0);
  document.querySelector("#total-exposure").textContent = currency.format(amounts.reduce((sum, amount) => sum + amount, 0));
}

function renderDistribution(losses, var95) {
  const maximum = Math.max(...losses);
  const binCount = 18;
  const binWidth = maximum === 0 ? 1 : maximum / binCount;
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
    return `<span class="chart-bar ${threshold}" style="height:${height}%" title="${currency.format(low)}–${currency.format(high)}: ${count} scenarios"></span>`;
  }).join("");
  chart.setAttribute("aria-label", `Histogram of ${losses.length} simulated portfolio losses. The highlighted bin contains the 95 percent VaR threshold.`);
  document.querySelector("#chart-min").textContent = currency.format(0);
  document.querySelector("#chart-max").textContent = currency.format(maximum);
}

function runSimulation() {
  const loans = readLoans();
  const invalidLoan = loans.find((loan) => !Number.isFinite(loan.amount) || loan.amount <= 0
    || !Number.isFinite(loan.probability) || loan.probability < 0 || loan.probability > 1
    || !Number.isFinite(loan.recovery) || loan.recovery < 0 || loan.recovery > 1);

  if (invalidLoan) {
    feedback.textContent = "Check inputs: balances must be positive, and default/recovery percentages must be between 0 and 100.";
    feedback.style.color = "#a12828";
    return;
  }

  feedback.style.color = "";
  const scenarioCount = Number(document.querySelector("#simulation-count").value);
  const losses = new Array(scenarioCount);
  let totalLoss = 0;

  for (let scenario = 0; scenario < scenarioCount; scenario += 1) {
    let loss = 0;
    for (const loan of loans) {
      if (Math.random() < loan.probability) loss += loan.amount * (1 - loan.recovery);
    }
    losses[scenario] = loss;
    totalLoss += loss;
  }

  losses.sort((left, right) => left - right);
  const percentile = (value) => losses[Math.ceil(value * losses.length) - 1];
  const median = losses[Math.floor((losses.length - 1) / 2)];
  const mean = totalLoss / losses.length;
  const var95 = percentile(0.95);
  const var99 = percentile(0.99);

  document.querySelector("#mean-loss").textContent = currency.format(mean);
  document.querySelector("#median-loss").textContent = currency.format(median);
  document.querySelector("#var-95").textContent = currency.format(var95);
  document.querySelector("#var-99").textContent = currency.format(var99);
  document.querySelector("#run-summary").textContent = `${scenarioCount.toLocaleString("en-US")} scenarios · sample assumptions`;
  feedback.textContent = "Simulation complete. VaR is the selected percentile of modeled losses, not a maximum-loss estimate.";
  renderDistribution(losses, var95);
}

document.querySelectorAll(".loan-amount").forEach((input) => input.addEventListener("input", updateExposure));
runButton.addEventListener("click", runSimulation);
updateExposure();
runSimulation();
