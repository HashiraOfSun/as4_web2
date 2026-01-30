const express = require("express");
const Measurement = require("../models/Measurement");
const { isValidField, parseISODateOnly, addDaysUTC } = require("../utils/validation");

const router = express.Router();

/**
 * GET /api/measurements?field=field1&start_date=YYYY-MM-DD&end_date=YYYY-MM-DD&page=1&limit=500
 * Returns [{ timestamp, <field> }]
 */
router.get("/", async (req, res, next) => {
  try {
    const { field, start_date, end_date, page = "1", limit = "500" } = req.query;

    if (!field) return res.status(400).json({ error: "Missing required query param: field" });
    if (!isValidField(field)) return res.status(400).json({ error: `Invalid field name. Allowed: field1, field2, field3` });

    const start = parseISODateOnly(start_date);
    const end = parseISODateOnly(end_date);

    if (!start || !end) {
      return res.status(400).json({ error: "Invalid or missing date(s). Use format YYYY-MM-DD for start_date and end_date." });
    }
    if (start > end) return res.status(400).json({ error: "start_date must be <= end_date" });

    // Make end exclusive by adding 1 day (covers full end_date)
    const endExclusive = addDaysUTC(end, 1);

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 500, 1), 2000);
    const skip = (pageNum - 1) * limitNum;

    const query = { timestamp: { $gte: start, $lt: endExclusive } };

    const projection = { timestamp: 1 };
    projection[field] = 1;

    const docs = await Measurement.find(query, projection).sort({ timestamp: 1 }).skip(skip).limit(limitNum).lean();

    if (!docs.length) {
      return res.status(404).json({ error: "No data found in the specified date range." });
    }

    // Only output timestamp and selected field
    const out = docs.map(d => ({ timestamp: d.timestamp, [field]: d[field] }));
    res.json(out);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/measurements/metrics?field=field2&start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
 * start/end are optional; if omitted, metrics over all documents.
 */
router.get("/metrics", async (req, res, next) => {
  try {
    const { field, start_date, end_date } = req.query;

    if (!field) return res.status(400).json({ error: "Missing required query param: field" });
    if (!isValidField(field)) return res.status(400).json({ error: `Invalid field name. Allowed: field1, field2, field3` });

    let match = {};
    if (start_date || end_date) {
      const start = parseISODateOnly(start_date);
      const end = parseISODateOnly(end_date);
      if (!start || !end) {
        return res.status(400).json({ error: "Invalid date(s). Use format YYYY-MM-DD for start_date and end_date." });
      }
      if (start > end) return res.status(400).json({ error: "start_date must be <= end_date" });
      const endExclusive = addDaysUTC(end, 1);
      match = { timestamp: { $gte: start, $lt: endExclusive } };
    }

    const pipeline = [
      { $match: match },
      {
        $group: {
          _id: null,
          avg: { $avg: `$${field}` },
          min: { $min: `$${field}` },
          max: { $max: `$${field}` },
          stdDev: { $stdDevPop: `$${field}` },
          count: { $sum: 1 }
        }
      },
      { $project: { _id: 0, avg: 1, min: 1, max: 1, stdDev: 1, count: 1 } }
    ];

    const result = await Measurement.aggregate(pipeline);
    if (!result.length || result[0].count === 0) {
      return res.status(404).json({ error: "No data found for metrics calculation." });
    }

    // Round to 4 decimals for readability
    const r = result[0];
    const round = (x) => (typeof x === "number" ? Math.round(x * 10000) / 10000 : x);

    res.json({
      avg: round(r.avg),
      min: round(r.min),
      max: round(r.max),
      stdDev: round(r.stdDev),
      count: r.count
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
