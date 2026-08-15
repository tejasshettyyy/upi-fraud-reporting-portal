const express = require("express");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const app = express();
const PORT = 3000;

// Node 24 has SQLite built into Node, so no extra SQLite package is needed.
const db = new DatabaseSync("fraud_reports.db");

db.exec(`
  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reporterName TEXT NOT NULL,
    contact TEXT NOT NULL,
    incidentDate TEXT NOT NULL,
    transactionId TEXT,
    paymentMethod TEXT NOT NULL,
    amount REAL NOT NULL,
    incidentType TEXT NOT NULL,
    description TEXT NOT NULL,
    extraInfo TEXT,
    status TEXT NOT NULL DEFAULT 'Submitted',
    createdAt TEXT NOT NULL
  )
`);

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function validateReport(data) {
  const required = [
    "reporterName",
    "contact",
    "incidentDate",
    "paymentMethod",
    "amount",
    "incidentType",
    "description"
  ];

  for (const field of required) {
    if (
      data[field] === undefined ||
      data[field] === null ||
      String(data[field]).trim() === ""
    ) {
      return `${field} is required`;
    }
  }

  if (!Number.isFinite(Number(data.amount)) || Number(data.amount) < 0) {
    return "Amount must be a valid positive number";
  }

  const allowedTypes = [
    "UPI Scam",
    "Phishing",
    "Fake Customer Care",
    "Unauthorized Transaction",
    "QR Code Scam",
    "Other"
  ];

  if (!allowedTypes.includes(data.incidentType)) {
    return "Invalid incident type";
  }

  return null;
}

// Create a new report
app.post("/api/reports", (req, res) => {
  const error = validateReport(req.body);

  if (error) {
    return res.status(400).json({
      success: false,
      message: error
    });
  }

  const {
    reporterName,
    contact,
    incidentDate,
    transactionId,
    paymentMethod,
    amount,
    incidentType,
    description,
    extraInfo
  } = req.body;

  const stmt = db.prepare(`
    INSERT INTO reports
    (reporterName, contact, incidentDate, transactionId, paymentMethod,
     amount, incidentType, description, extraInfo, status, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Submitted', ?)
  `);

  const result = stmt.run(
    reporterName.trim(),
    contact.trim(),
    incidentDate,
    transactionId ? transactionId.trim() : "",
    paymentMethod,
    Number(amount),
    incidentType,
    description.trim(),
    extraInfo ? extraInfo.trim() : "",
    new Date().toISOString()
  );

  const newReport = db
    .prepare("SELECT * FROM reports WHERE id = ?")
    .get(result.lastInsertRowid);

  res.status(201).json({
    success: true,
    message: "Fraud report submitted successfully",
    report: newReport
  });
});

// Get all reports with optional search and filters
app.get("/api/reports", (req, res) => {
  const search = req.query.search || "";
  const type = req.query.type || "";
  const status = req.query.status || "";

  let query = "SELECT * FROM reports WHERE 1=1";
  const params = [];

  if (search) {
    query += `
      AND (
        reporterName LIKE ? OR
        transactionId LIKE ? OR
        description LIKE ?
      )
    `;
    const value = `%${search}%`;
    params.push(value, value, value);
  }

  if (type) {
    query += " AND incidentType = ?";
    params.push(type);
  }

  if (status) {
    query += " AND status = ?";
    params.push(status);
  }

  query += " ORDER BY id DESC";

  const reports = db.prepare(query).all(...params);

  res.json({
    success: true,
    count: reports.length,
    reports
  });
});

// Get one report
app.get("/api/reports/:id", (req, res) => {
  const report = db
    .prepare("SELECT * FROM reports WHERE id = ?")
    .get(req.params.id);

  if (!report) {
    return res.status(404).json({
      success: false,
      message: "Report not found"
    });
  }

  res.json({
    success: true,
    report
  });
});

// Update report
app.put("/api/reports/:id", (req, res) => {
  const existing = db
    .prepare("SELECT * FROM reports WHERE id = ?")
    .get(req.params.id);

  if (!existing) {
    return res.status(404).json({
      success: false,
      message: "Report not found"
    });
  }

  const updated = {
    reporterName: req.body.reporterName ?? existing.reporterName,
    contact: req.body.contact ?? existing.contact,
    incidentDate: req.body.incidentDate ?? existing.incidentDate,
    transactionId: req.body.transactionId ?? existing.transactionId,
    paymentMethod: req.body.paymentMethod ?? existing.paymentMethod,
    amount: req.body.amount ?? existing.amount,
    incidentType: req.body.incidentType ?? existing.incidentType,
    description: req.body.description ?? existing.description,
    extraInfo: req.body.extraInfo ?? existing.extraInfo,
    status: req.body.status ?? existing.status
  };

  const error = validateReport(updated);

  if (error) {
    return res.status(400).json({
      success: false,
      message: error
    });
  }

  const allowedStatus = [
    "Submitted",
    "Under Review",
    "Resolved",
    "Rejected"
  ];

  if (!allowedStatus.includes(updated.status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid report status"
    });
  }

  db.prepare(`
    UPDATE reports SET
      reporterName = ?,
      contact = ?,
      incidentDate = ?,
      transactionId = ?,
      paymentMethod = ?,
      amount = ?,
      incidentType = ?,
      description = ?,
      extraInfo = ?,
      status = ?
    WHERE id = ?
  `).run(
    String(updated.reporterName).trim(),
    String(updated.contact).trim(),
    updated.incidentDate,
    String(updated.transactionId || "").trim(),
    updated.paymentMethod,
    Number(updated.amount),
    updated.incidentType,
    String(updated.description).trim(),
    String(updated.extraInfo || "").trim(),
    updated.status,
    req.params.id
  );

  const report = db
    .prepare("SELECT * FROM reports WHERE id = ?")
    .get(req.params.id);

  res.json({
    success: true,
    message: "Report updated successfully",
    report
  });
});

// Delete report
app.delete("/api/reports/:id", (req, res) => {
  const result = db
    .prepare("DELETE FROM reports WHERE id = ?")
    .run(req.params.id);

  if (result.changes === 0) {
    return res.status(404).json({
      success: false,
      message: "Report not found"
    });
  }

  res.json({
    success: true,
    message: "Report deleted successfully"
  });
});

const HOST = "0.0.0.0";

app.listen(process.env.PORT || PORT, HOST, () => {
  console.log(`UPI Fraud Portal running on port ${process.env.PORT || PORT}`);
});
