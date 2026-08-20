import fs from "fs";
import path from "path";

const dataDir = path.join(process.cwd(), "data");
const file = path.join(dataDir, "reports.json");
const auditFile = path.join(dataDir, "audit.json");

function ensure() {
  fs.mkdirSync(dataDir, { recursive: true });

  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, "[]");
  }

  if (!fs.existsSync(auditFile)) {
    fs.writeFileSync(auditFile, "[]");
  }
}

export function getReports() {
  ensure();

  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export function saveReports(reports) {
  ensure();

  fs.writeFileSync(file, JSON.stringify(reports, null, 2));
}

export function addReport(report) {
  const reports = getReports();

  reports.push(report);

  saveReports(reports);

  return report;
}

export function updateTest(id, name, value) {
  const reports = getReports();

  const report = reports.find((r) => r.id === id);

  if (!report) return null;

  const wanted = normalizeTestName(name);

  const test = report.tests.find((t) => normalizeTestName(t.name) === wanted);

  if (!test) return null;

  test.value = value;
  test.dataQuality = "corrected";
  test.status = status(value, test.referenceRange);

  saveReports(reports);

  return report;
}

/* -----------------------------
   REPORT DATA TOOLS
----------------------------- */

export function getLatestResult(testName) {
  const reports = getReports();

  const wanted = normalizeTestName(testName);

  const results = [];

  for (const report of reports) {
    for (const test of report.tests || []) {
      if (normalizeTestName(test.name) === wanted) {
        results.push({
          reportId: report.id,
          date: report.date,
          fileName: report.fileName,
          name: test.name,
          value: test.value,
          unit: test.unit,
          referenceRange: test.referenceRange,
          critical: test.critical,
          dataQuality: test.dataQuality,
          status: test.status,
        });
      }
    }
  }

  if (!results.length) {
    return {
      found: false,
      message: `No result found for ${testName}.`,
    };
  }

  results.sort((a, b) => new Date(b.date) - new Date(a.date));

  return {
    found: true,
    result: results[0],
  };
}

export function getTestHistory(testName) {
  const reports = getReports();

  const wanted = normalizeTestName(testName);

  const history = [];

  for (const report of reports) {
    for (const test of report.tests || []) {
      if (normalizeTestName(test.name) === wanted) {
        history.push({
          reportId: report.id,
          date: report.date,
          fileName: report.fileName,
          name: test.name,
          value: test.value,
          unit: test.unit,
          referenceRange: test.referenceRange,
          critical: test.critical,
          dataQuality: test.dataQuality,
          status: test.status,
        });
      }
    }
  }

  history.sort((a, b) => new Date(a.date) - new Date(b.date));

  if (!history.length) {
    return {
      found: false,
      history: [],
      message: `No history found for ${testName}.`,
    };
  }

  return {
    found: true,
    testName,
    history,
  };
}

export function listOutOfRangeResults() {
  const reports = getReports();

  const results = [];

  for (const report of reports) {
    for (const test of report.tests || []) {
      if (test.status === "out_of_range") {
        results.push({
          reportId: report.id,
          date: report.date,
          fileName: report.fileName,
          name: test.name,
          value: test.value,
          unit: test.unit,
          referenceRange: test.referenceRange,
          dataQuality: test.dataQuality,
        });
      }
    }
  }

  results.sort((a, b) => new Date(b.date) - new Date(a.date));

  return {
    found: results.length > 0,
    results,
  };
}

/* -----------------------------
   AUDIT
----------------------------- */

export function addAudit(entry) {
  ensure();

  const logs = JSON.parse(fs.readFileSync(auditFile, "utf8"));

  logs.push({
    id: cryptoId(),
    timestamp: new Date().toISOString(),
    ...entry,
  });

  fs.writeFileSync(auditFile, JSON.stringify(logs, null, 2));
}

export function getAudit() {
  ensure();

  return JSON.parse(fs.readFileSync(auditFile, "utf8"));
}

/* -----------------------------
   HELPERS
----------------------------- */

function cryptoId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeTestName(value) {
  let name = String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

  /*
   * Handle common aliases.
   * This is important for longitudinal
   * comparisons across differently-written reports.
   */

  if (
    name === "a1c" ||
    name === "hemoglobin a1c" ||
    name === "hemoglobin a1c (a1c)" ||
    name === "hba1c"
  ) {
    return "hba1c";
  }

  if (name === "ldl-c" || name === "ldl cholesterol" || name === "ldl") {
    return "ldl";
  }

  if (name === "hdl-c" || name === "hdl cholesterol" || name === "hdl") {
    return "hdl";
  }

  return name;
}

function status(value, range) {
  const nums = String(range || "").match(/-?\d+(?:\.\d+)?/g);

  const number = Number(value);

  if (!Number.isFinite(number) || !nums || nums.length < 2) {
    return "unknown";
  }

  return number < Number(nums[0]) || number > Number(nums[1])
    ? "out_of_range"
    : "normal";
}
