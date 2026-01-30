const ALLOWED_FIELDS = ["field1", "field2", "field3"];

function isValidField(field) {
  return ALLOWED_FIELDS.includes(field);
}

// Accepts YYYY-MM-DD (no time) and returns Date object at 00:00:00.000Z
function parseISODateOnly(dateStr) {
  if (!dateStr) return null;
  // strict YYYY-MM-DD
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  // create in UTC to avoid timezone surprises
  const dt = new Date(Date.UTC(y, mo - 1, d, 0, 0, 0, 0));
  // validate that the components match (e.g., 2025-02-30 should fail)
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt;
}

function addDaysUTC(dateObj, days) {
  const dt = new Date(dateObj.getTime());
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt;
}

module.exports = { ALLOWED_FIELDS, isValidField, parseISODateOnly, addDaysUTC };
