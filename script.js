const formModal = document.getElementById("formModal");
const detailsModal = document.getElementById("detailsModal");
const reportForm = document.getElementById("reportForm");
const reportList = document.getElementById("reportList");
const message = document.getElementById("message");

document.addEventListener("DOMContentLoaded", loadReports);

async function loadReports() {
  const search = document.getElementById("searchBox").value.trim();
  const type = document.getElementById("typeFilter").value;
  const status = document.getElementById("statusFilter").value;

  const params = new URLSearchParams();

  if (search) params.append("search", search);
  if (type) params.append("type", type);
  if (status) params.append("status", status);

  try {
    const response = await fetch(`/api/reports?${params.toString()}`);
    const data = await response.json();

    if (!data.success) {
      showMessage("Could not load reports", true);
      return;
    }

    renderReports(data.reports);
    updateStats(data.reports);
  } catch (error) {
    showMessage("Server is not running. Please start the application.", true);
  }
}

function renderReports(reports) {
  if (reports.length === 0) {
    reportList.innerHTML = `
      <div class="empty">
        <h3>No reports found</h3>
        <p>Try changing your search/filter or create a new report.</p>
      </div>
    `;
    return;
  }

  reportList.innerHTML = reports.map(report => `
    <div class="report-card">
      <div class="report-top">
        <div>
          <h3>#${report.id} - ${escapeHtml(report.reporterName)}</h3>
          <p class="report-type">${escapeHtml(report.incidentType)}</p>
        </div>
        <span class="status ${getStatusClass(report.status)}">
          ${escapeHtml(report.status)}
        </span>
      </div>

      <div class="report-info">
        <div class="info-item">
          <small>Date</small>
          <span>${formatDate(report.incidentDate)}</span>
        </div>

        <div class="info-item">
          <small>Amount</small>
          <span>₹${Number(report.amount).toLocaleString("en-IN")}</span>
        </div>

        <div class="info-item">
          <small>Payment</small>
          <span>${escapeHtml(report.paymentMethod)}</span>
        </div>

        <div class="info-item">
          <small>Transaction ID</small>
          <span>${escapeHtml(report.transactionId || "Not provided")}</span>
        </div>
      </div>

      <div class="report-actions">
        <button class="secondary-btn" onclick="viewReport(${report.id})">View</button>
        <button class="secondary-btn" onclick="editReport(${report.id})">Edit</button>
        <button class="danger-btn" onclick="deleteReport(${report.id})">Delete</button>
      </div>
    </div>
  `).join("");
}

function updateStats(reports) {
  document.getElementById("totalReports").textContent = reports.length;
  document.getElementById("reviewReports").textContent =
    reports.filter(r => r.status === "Under Review").length;
  document.getElementById("resolvedReports").textContent =
    reports.filter(r => r.status === "Resolved").length;
}

function openForm() {
  reportForm.reset();
  document.getElementById("reportId").value = "";
  document.getElementById("formTitle").textContent = "New Fraud Report";
  document.getElementById("statusGroup").style.display = "none";
  formModal.classList.remove("hidden");
}

function closeForm() {
  formModal.classList.add("hidden");
}

async function editReport(id) {
  try {
    const response = await fetch(`/api/reports/${id}`);
    const data = await response.json();

    if (!data.success) {
      showMessage(data.message, true);
      return;
    }

    const r = data.report;

    document.getElementById("reportId").value = r.id;
    document.getElementById("reporterName").value = r.reporterName;
    document.getElementById("contact").value = r.contact;
    document.getElementById("incidentDate").value = r.incidentDate;
    document.getElementById("transactionId").value = r.transactionId || "";
    document.getElementById("paymentMethod").value = r.paymentMethod;
    document.getElementById("amount").value = r.amount;
    document.getElementById("incidentType").value = r.incidentType;
    document.getElementById("description").value = r.description;
    document.getElementById("extraInfo").value = r.extraInfo || "";
    document.getElementById("status").value = r.status;

    document.getElementById("formTitle").textContent = "Edit Fraud Report";
    document.getElementById("statusGroup").style.display = "block";

    formModal.classList.remove("hidden");
  } catch (error) {
    showMessage("Could not open the report.", true);
  }
}

reportForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  const id = document.getElementById("reportId").value;

  const report = {
    reporterName: document.getElementById("reporterName").value,
    contact: document.getElementById("contact").value,
    incidentDate: document.getElementById("incidentDate").value,
    transactionId: document.getElementById("transactionId").value,
    paymentMethod: document.getElementById("paymentMethod").value,
    amount: Number(document.getElementById("amount").value),
    incidentType: document.getElementById("incidentType").value,
    description: document.getElementById("description").value,
    extraInfo: document.getElementById("extraInfo").value
  };

  if (id) {
    report.status = document.getElementById("status").value;
  }

  const url = id ? `/api/reports/${id}` : "/api/reports";
  const method = id ? "PUT" : "POST";

  try {
    const response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(report)
    });

    const data = await response.json();

    if (!response.ok) {
      showMessage(data.message || "Something went wrong", true);
      return;
    }

    closeForm();
    showMessage(data.message);
    loadReports();
  } catch (error) {
    showMessage("Could not connect to the server.", true);
  }
});

async function viewReport(id) {
  try {
    const response = await fetch(`/api/reports/${id}`);
    const data = await response.json();

    if (!data.success) {
      showMessage(data.message, true);
      return;
    }

    const r = data.report;

    document.getElementById("detailsSub").textContent =
      `Report #${r.id} • ${r.status}`;

    document.getElementById("detailsContent").innerHTML = `
      <div class="detail-list">
        <div class="detail-row">
          <strong>Reporter Name</strong>
          ${escapeHtml(r.reporterName)}
        </div>

        <div class="detail-row">
          <strong>Contact</strong>
          ${escapeHtml(r.contact)}
        </div>

        <div class="detail-row">
          <strong>Incident Date</strong>
          ${formatDate(r.incidentDate)}
        </div>

        <div class="detail-row">
          <strong>Transaction / UTR ID</strong>
          ${escapeHtml(r.transactionId || "Not provided")}
        </div>

        <div class="detail-row">
          <strong>Payment Method</strong>
          ${escapeHtml(r.paymentMethod)}
        </div>

        <div class="detail-row">
          <strong>Amount Involved</strong>
          ₹${Number(r.amount).toLocaleString("en-IN")}
        </div>

        <div class="detail-row">
          <strong>Incident Type</strong>
          ${escapeHtml(r.incidentType)}
        </div>

        <div class="detail-row">
          <strong>Status</strong>
          ${escapeHtml(r.status)}
        </div>

        <div class="detail-row">
          <strong>Description</strong>
          ${escapeHtml(r.description)}
        </div>

        <div class="detail-row">
          <strong>Additional Information</strong>
          ${escapeHtml(r.extraInfo || "None")}
        </div>
      </div>
    `;

    detailsModal.classList.remove("hidden");
  } catch (error) {
    showMessage("Could not load report details.", true);
  }
}

function closeDetails() {
  detailsModal.classList.add("hidden");
}

async function deleteReport(id) {
  const confirmed = confirm(
    "Are you sure you want to delete this fraud report?"
  );

  if (!confirmed) return;

  try {
    const response = await fetch(`/api/reports/${id}`, {
      method: "DELETE"
    });

    const data = await response.json();

    if (!response.ok) {
      showMessage(data.message, true);
      return;
    }

    showMessage(data.message);
    loadReports();
  } catch (error) {
    showMessage("Could not delete the report.", true);
  }
}

function getStatusClass(status) {
  if (status === "Under Review") return "review";
  if (status === "Resolved") return "resolved";
  if (status === "Rejected") return "rejected";
  return "submitted";
}

function formatDate(date) {
  if (!date) return "-";

  const parts = date.split("-");
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }

  return date;
}

function showMessage(text, isError = false) {
  message.innerHTML = `
    <div class="${isError ? "message-box error-box" : "message-box"}">
      ${escapeHtml(text)}
    </div>
  `;

  setTimeout(() => {
    message.innerHTML = "";
  }, 3500);
}

// Preventing HTML from being inserted directly into the page
function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// Allow Enter in search box to search
document.getElementById("searchBox").addEventListener("keydown", function(event) {
  if (event.key === "Enter") {
    loadReports();
  }
});