const { DatabaseSync } = require("node:sqlite");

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

const add = db.prepare(`
  INSERT INTO reports
  (reporterName, contact, incidentDate, transactionId, paymentMethod,
   amount, incidentType, description, extraInfo, status, createdAt)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

add.run(
  "Rahul Kumar",
  "rahul@example.com",
  "2026-08-10",
  "UPI123456789",
  "UPI",
  2500,
  "UPI Scam",
  "Received a fake payment request from an unknown person.",
  "The person claimed to be a delivery agent.",
  "Submitted",
  new Date().toISOString()
);

add.run(
  "Ananya Rao",
  "9876543210",
  "2026-08-12",
  "",
  "UPI",
  8500,
  "Fake Customer Care",
  "A caller claimed to be from customer support and asked for payment details.",
  "",
  "Under Review",
  new Date().toISOString()
);

console.log("Sample reports added.");
db.close();
