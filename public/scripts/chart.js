const TEMP_HIGH = 30;
const TEMP_LOW = 15;
const HUM_HIGH = 70;
const HUM_LOW = 30;

function formatTime(date) {
  return date.toLocaleTimeString();
}

function formatFull(date) {
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const y = date.getFullYear();
  const h = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  const s = String(date.getSeconds()).padStart(2, "0");
  return `${d}/${m}/${y} ${h}:${min}:${s}`;
}

function updateValueColor(id, value, low, high) {
  const el = document.getElementById(id);
  if (value > high) el.style.color = "#ff5555";
  else if (value < low) el.style.color = "#1e90ff";
  else el.style.color = "#00d4ff";
}

function setStatus(id, value, low, high, type) {
  const el = document.getElementById(id);
  let text = "";
  let cls = "normal";

  if (value > high) {
    text = type === "temp" ? "Hot" : "High Humidity";
    cls = "high";
  } else if (value < low) {
    text = type === "temp" ? "Cold" : "Dry";
    cls = "low";
  } else {
    text = "Normal";
  }

  el.className = `status-text ${cls}`;
  el.textContent = text;
}

// ----------- Tạo chart chung -------------
const ctx = document.getElementById("combinedChart").getContext("2d");
const timeList = [];
const MAX_POINTS = 20;

const combinedChart = new Chart(ctx, {
  type: "line",
  data: {
    labels: [],
    datasets: [
      {
        label: "Temperature (°C)",
        data: [],
        borderColor: "rgb(255,99,132)",
        backgroundColor: "rgba(255,99,132,0.2)",
        fill: true,
        tension: 0.25,
        pointRadius: 3,
      },
      {
        label: "Humidity (%)",
        data: [],
        borderColor: "rgb(0,255,255)",
        backgroundColor: "rgba(0,255,255,0.2)",
        fill: true,
        tension: 0.25,
        pointRadius: 3,
      },
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 500, easing: "easeOutQuart" },
    plugins: {
      legend: { labels: { color: "#f1f1f1", font: { size: 14 } } },
      tooltip: {
        callbacks: {
          title: (items) => {
            const idx = items[0].dataIndex;
            return formatFull(timeList[idx]);
          },
        },
      },
    },
    scales: {
      x: {
        ticks: { color: "#f1f1f1", maxRotation: 30, minRotation: 30 },
        grid: { color: "#555" },
      },
      y: {
        beginAtZero: true,
        min: -90,
        max: 100, // vì độ ẩm có thể tới 100%, nhiệt độ thường <= 50
        title: { display: true, text: "Value", color: "#f1f1f1" },
        ticks: { color: "#f1f1f1" },
        grid: { color: "#555" },
      },
    },
  },
});

// ----------- Socket.io cập nhật dữ liệu -------------
const socket = io();
socket.on("sensorData", (data) => {
  const now = new Date();
  const shortTime = formatTime(now);

  if (timeList.length >= MAX_POINTS) {
    timeList.shift();
    combinedChart.data.labels.shift();
    combinedChart.data.datasets[0].data.shift();
    combinedChart.data.datasets[1].data.shift();
  }

  timeList.push(now);
  combinedChart.data.labels.push(shortTime);
  combinedChart.data.datasets[0].data.push(data.temperature);
  combinedChart.data.datasets[1].data.push(data.humidity);

  combinedChart.update("active");

  // cập nhật UI
  const d = String(now.getDate()).padStart(2, "0");
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const y = now.getFullYear();
  const h = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  const s = String(now.getSeconds()).padStart(2, "0");

  document.querySelector(
    "#lastUpdate .date-part"
  ).textContent = `${d}/${m}/${y}`;
  document.querySelector(
    "#lastUpdate .time-part"
  ).textContent = `${h}:${min}:${s}`;

  document.getElementById(
    "tempValue"
  ).textContent = `${data.temperature.toFixed(1)} °C`;
  document.getElementById("humValue").textContent = `${data.humidity.toFixed(
    1
  )} %`;

  updateValueColor("tempValue", data.temperature, TEMP_LOW, TEMP_HIGH);
  updateValueColor("humValue", data.humidity, HUM_LOW, HUM_HIGH);

  setStatus("tempStatus", data.temperature, TEMP_LOW, TEMP_HIGH, "temp");
  setStatus("humStatus", data.humidity, HUM_LOW, HUM_HIGH, "hum");
});
