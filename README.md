# UPI Shield - Fraud Reporting Portal

A simple full-stack web application for reporting and managing UPI and digital payment fraud incidents.

## Features

- Submit a new fraud/scam report
- View all submitted reports
- View complete details of a report
- Search reports
- Filter by incident type
- Filter by report status
- Edit report details
- Change report status
- Delete reports
- Form validation
- Success and error messages
- SQLite database
- REST API
- Responsive frontend

## Technologies Used

- HTML
- CSS
- JavaScript
- Node.js
- Express.js
- SQLite through Node.js `node:sqlite`

## Node.js Requirement

This version uses the built-in SQLite API available in modern Node.js versions. It is intended for Node.js 24.x.

You do **not** need `better-sqlite3`, Visual Studio C++ build tools, or `node-gyp`.

## Project Structure

```text
upi-fraud-reporting-portal/
│
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── package.json
├── server.js
├── sample-data.js
├── README.md
└── .gitignore
```

The `fraud_reports.db` file is created automatically when the server is started.

## How to Run

1. Make sure Node.js 24.x is installed.

2. Open the project folder in VS Code.

3. Open the terminal.

4. If you copied the old version, delete the old `node_modules` folder first.

5. Run:

```bash
npm install
```

6. Start the server:

```bash
npm start
```

7. Open:

```text
http://localhost:3000
```

## API Endpoints

### Create report

`POST /api/reports`

### Get all reports

`GET /api/reports`

Optional query parameters:

- `search`
- `type`
- `status`

### Get one report

`GET /api/reports/:id`

### Update report

`PUT /api/reports/:id`

### Delete report

`DELETE /api/reports/:id`

## Notes

This is an academic/demo project. A real fraud reporting system would need authentication, authorization, encrypted sensitive information, audit logs, rate limiting and stronger security controls.

Made as a student full-stack project.
