// IMPORTANT: set backend URL here (if backend runs on same machine)
// Example: http://localhost:3000
const API_BASE = "http://localhost:3000";

let chartInstance = null;

function setError(msg) {
  document.getElementById("error").textContent = msg || "";
}

function setMetric(id, val) {
  document.getElementById(id).textContent = (val === null || val === undefined) ? "—" : String(val);
}

function isoDateTodayMinus(days) {
  const dt = new Date();
  dt.setDate(dt.getDate() - days);
  return dt.toISOString().slice(0, 10);
}

async function fetchJSON(url) {
  const r = await fetch(url);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    throw new Error(data.error || `Request failed (${r.status})`);
  }
  return data;
}

function renderChart(type, labels, values, field) {
  const ctx = document.getElementById("chart").getContext("2d");
  if (chartInstance) chartInstance.destroy();

  chartInstance = new Chart(ctx, {
    type,
    data: {
      labels,
      datasets: [
        {
          label: field,
          data: values,
          borderWidth: 2,
        }
      ]
    },
    options: {
      responsive: true,
      parsing: false,
      scales: {
        x: {
          ticks: {
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 12
          }
        }
      }
    }
  });
}

async function load() {
  try {
    setError("");

    const field = document.getElementById("field").value;
    const start = document.getElementById("start").value;
    const end = document.getElementById("end").value;
    const chartType = document.getElementById("chartType").value;

    if (!start || !end) {
      setError("Please select start and end dates.");
      return;
    }

    const dataUrl = `${API_BASE}/api/measurements?field=${encodeURIComponent(field)}&start_date=${encodeURIComponent(start)}&end_date=${encodeURIComponent(end)}&limit=2000`;
    const metricsUrl = `${API_BASE}/api/measurements/metrics?field=${encodeURIComponent(field)}&start_date=${encodeURIComponent(start)}&end_date=${encodeURIComponent(end)}`;

    const [series, metrics] = await Promise.all([fetchJSON(dataUrl), fetchJSON(metricsUrl)]);

    const labels = series.map(p => new Date(p.timestamp).toISOString().slice(0, 16).replace("T", " "));
    const values = series.map(p => p[field]);

    renderChart(chartType, labels, values, field);

    setMetric("mAvg", metrics.avg);
    setMetric("mMin", metrics.min);
    setMetric("mMax", metrics.max);
    setMetric("mStd", metrics.stdDev);
    setMetric("mCount", metrics.count);
  } catch (e) {
    setError(e.message || String(e));
  }
}

document.getElementById("loadBtn").addEventListener("click", load);

// Default dates: last 7 days
document.getElementById("start").value = isoDateTodayMinus(7);
document.getElementById("end").value = new Date().toISOString().slice(0, 10);
