// server.js
const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const mqtt = require("mqtt");
const fs = require("fs");
const path = require("path");
const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// ----- Cấu hình -----
// const BROKER = "mqtt://broker.hivemq.com";
const BROKER = "mqtts://0b923ca3cbe94b9c92ec660e39a41149.s1.eu.hivemq.cloud:8883";
const TOPIC = "home/room/dht22";
const PORT = 3000;
const LOG_FILE = path.join(__dirname, "datalog.csv");

USER      = "user1234"
PASSWORD  = "Pass123456"

// Ngưỡng cảnh báo
const TEMP_HIGH = 30; // °C - Nóng
const TEMP_LOW = 15; // °C - Lạnh
const HUM_HIGH = 70; // % - Ẩm cao
const HUM_LOW = 30; // % - Khô

function getStatus(value, low, high, type) {
  if (value > high) return type === "temp" ? "Hot" : "High Humidity";
  if (value < low) return type === "temp" ? "Cold" : "Dry";
  return "Normal";
}

// ----- Khởi tạo file log -----
if (!fs.existsSync(LOG_FILE)) {
  fs.writeFileSync(
    LOG_FILE,
    "Timestamp,Temperature,TempStatus,Humidity,HumStatus\n",
    "utf8"
  );
  console.log(` Log file created: ${LOG_FILE}`);
}

// ----- Serve frontend -----
app.use(express.static("public"));

// ----- MQTT -----
// const client = mqtt.connect(BROKER);
const client = mqtt.connect(BROKER, {
  username: USER,
  password: PASSWORD,
});

client.on("connect", () => {
  console.log(` Connected to MQTT broker: ${BROKER}`);
  client.subscribe(TOPIC, (err) => {
    if (err) console.error(" Subscribe error:", err);
    else console.log(` Subscribed to topic: ${TOPIC}`);
  });
});

client.on("error", (err) => {
  console.error(" MQTT connection error:", err);
});

client.on("message", (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    console.log("MQTT Data:", data);

    const { temperature, humidity } = data;
    const timestamp = new Date().toISOString();

    // Gửi dữ liệu tới frontend
    io.emit("sensorData", { ...data, timestamp });

    const tempStatus = getStatus(temperature, TEMP_LOW, TEMP_HIGH, "temp");
    const humStatus = getStatus(humidity, HUM_LOW, HUM_HIGH, "hum");

    // Ghi log ra CSV
    const line = `${timestamp},${temperature},${tempStatus},${humidity},${humStatus}\n`;
    fs.appendFile(LOG_FILE, line, (err) => {
      if (err) console.error(" Log error:", err);
    });

    // ----- Kiểm tra cảnh báo -----
    let alerts = [];
    if (temperature > TEMP_HIGH) alerts.push(`High Temp (${temperature}°C)`);
    if (temperature < TEMP_LOW) alerts.push(`Low Temp (${temperature}°C)`);
    if (humidity > HUM_HIGH) alerts.push(`High Humidity (${humidity}%)`);
    if (humidity < HUM_LOW) alerts.push(`Low Humidity (${humidity}%)`);

    if (alerts.length > 0) {
      console.warn(`ALERT at ${timestamp}: ${alerts.join(", ")}`);
      io.emit("alert", {
        time: timestamp,
        alerts,
      });
    }
  } catch (e) {
    console.error(" JSON parse error:", e);
  }
});

// ----- Khởi động Server -----
server.listen(PORT, () =>
  console.log(` Server running at http://localhost:${PORT}`)
);
