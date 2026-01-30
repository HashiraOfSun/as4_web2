require("dotenv").config();
const mongoose = require("mongoose");
const Measurement = require("./models/Measurement");

const MONGO_URI = process.env.MONGO_URI;

function randomNormal(mu = 0, sigma = 1) {
  // Box-Muller
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return mu + sigma * Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

async function run() {
  if (!MONGO_URI) {
    console.error("Missing MONGO_URI in .env");
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI);
  console.log("✅ Connected for seeding");

  // Clear existing (optional)
  await Measurement.deleteMany({});
  console.log("🧹 Cleared old measurements");

  // Generate 30 days hourly data
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 30, 0, 0, 0, 0));

  const docs = [];
  const hours = 30 * 24;

  for (let i = 0; i < hours; i++) {
    const ts = new Date(start.getTime() + i * 60 * 60 * 1000);
    // Example patterns:
    // field1: temperature-like daily sinusoid + noise
    const dayFrac = (ts.getUTCHours() / 24) * 2 * Math.PI;
    const field1 = 20 + 5 * Math.sin(dayFrac) + randomNormal(0, 0.8);

    // field2: satisfaction-ish slowly drifting + noise
    const field2 = 70 + (i / hours) * 5 + randomNormal(0, 2);

    // field3: traffic-ish higher daytime + noise
    const field3 = 200 + 80 * Math.max(0, Math.sin(dayFrac)) + randomNormal(0, 10);

    docs.push({
      timestamp: ts,
      field1: Number(field1.toFixed(3)),
      field2: Number(field2.toFixed(3)),
      field3: Number(field3.toFixed(3)),
    });
  }

  await Measurement.insertMany(docs);
  console.log(`✅ Inserted ${docs.length} documents into measurements`);

  await mongoose.disconnect();
  console.log("✅ Done");
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
