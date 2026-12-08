export function renderAdminLoginHtml({ configured }) {
  const configBanner = configured
    ? ""
    : `<div class="alert alert-error" role="alert">
        Admin credentials are not configured yet. Set <code>ADMIN_PASSWORD</code> in your Vercel backend Environment Variables and redeploy.
      </div>`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Admin Sign In | Portfolio Backend</title>
    <link rel="stylesheet" href="/admin/styles.css" />
  </head>
  <body data-page="login">
    <main class="auth-shell">
      <section class="auth-card" aria-labelledby="login-heading">
        <div class="brand-badge">Portfolio Admin</div>
        <h1 id="login-heading">Sign in to Submissions</h1>
        <p class="muted">
          Protected dashboard for reviewing portfolio contact inquiries.
        </p>
        ${configBanner}
        <form id="login-form" class="auth-form" novalidate>
          <div class="field">
            <label for="username">Username</label>
            <input
              id="username"
              name="username"
              type="text"
              autocomplete="username"
              placeholder="admin"
              required
            />
          </div>
          <div class="field">
            <label for="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autocomplete="current-password"
              placeholder="Enter admin password"
              required
            />
          </div>
          <div id="login-error" class="alert alert-error hidden" role="alert"></div>
          <button id="login-btn" type="submit" class="btn btn-primary btn-full">
            Sign In
          </button>
        </form>
      </section>
    </main>
    <script src="/admin/app.js" defer></script>
  </body>
</html>`;
}

export function renderAdminDashboardHtml({ username }) {
  const safeUser = String(username || "admin")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Admin Dashboard | Contact Submissions</title>
    <link rel="stylesheet" href="/admin/styles.css" />
  </head>
  <body data-page="dashboard">
    <header class="topbar">
      <div class="container topbar-inner">
        <div>
          <span class="brand-badge">Portfolio Admin</span>
          <h1 class="topbar-title">Contact Submissions</h1>
        </div>
        <div class="topbar-actions">
          <span class="user-pill">Signed in as <strong>${safeUser}</strong></span>
          <button id="refresh-btn" type="button" class="btn btn-secondary">
            Refresh
          </button>
          <button id="logout-btn" type="button" class="btn btn-ghost">
            Sign Out
          </button>
        </div>
      </div>
    </header>

    <main class="container dashboard-main">
      <section class="stats-grid" aria-label="Submission metrics">
        <article class="stat-card">
          <p class="stat-label">Total Submissions</p>
          <p id="stat-total" class="stat-value">—</p>
        </article>
        <article class="stat-card">
          <p class="stat-label">Last 7 Days</p>
          <p id="stat-recent" class="stat-value">—</p>
        </article>
        <article class="stat-card">
          <p class="stat-label">Showing</p>
          <p id="stat-showing" class="stat-value">—</p>
        </article>
      </section>

      <section class="toolbar" aria-label="Filter submissions">
        <div class="search-wrap">
          <label for="search-input" class="sr-only">Search submissions</label>
          <input
            id="search-input"
            type="search"
            placeholder="Search by name, email, subject, or message..."
            autocomplete="off"
          />
        </div>
        <div class="filter-wrap">
          <label for="range-select" class="sr-only">Filter by date</label>
          <select id="range-select">
            <option value="all">All Submissions</option>
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
        </div>
      </section>

      <div id="dashboard-error" class="alert alert-error hidden" role="alert"></div>

      <section class="panel" aria-label="Submissions list">
        <div id="loading-state" class="state-box">
          Loading submissions...
        </div>
        <div id="empty-state" class="state-box hidden">
          <h2>No submissions found</h2>
          <p class="muted">
            No contact inquiries match your current filter yet.
          </p>
        </div>
        <div id="table-wrap" class="table-wrap hidden">
          <table>
            <thead>
              <tr>
                <th>Visitor</th>
                <th>Email</th>
                <th>Subject</th>
                <th>Message</th>
                <th>Submitted</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="submissions-body"></tbody>
          </table>
        </div>
        <div id="mobile-cards" class="mobile-cards hidden"></div>
      </section>
    </main>

    <div id="message-modal" class="modal hidden" role="dialog" aria-modal="true" aria-labelledby="modal-subject">
      <div id="modal-backdrop" class="modal-backdrop"></div>
      <div class="modal-dialog">
        <div class="modal-header">
          <div>
            <h2 id="modal-subject">Submission Details</h2>
            <p id="modal-meta" class="muted"></p>
          </div>
          <button id="modal-close" type="button" class="btn btn-ghost" aria-label="Close modal">
            Close
          </button>
        </div>
        <div class="modal-body">
          <div class="modal-row">
            <span class="modal-label">From</span>
            <span id="modal-name"></span>
          </div>
          <div class="modal-row">
            <span class="modal-label">Email</span>
            <a id="modal-email" href="#"></a>
          </div>
          <div class="modal-row">
            <span class="modal-label">Submitted</span>
            <span id="modal-date"></span>
          </div>
          <div class="modal-message-box">
            <span class="modal-label">Message</span>
            <p id="modal-message"></p>
          </div>
        </div>
      </div>
    </div>

    <script src="/admin/app.js" defer></script>
  </body>
</html>`;
}

export const ADMIN_STYLES_CSS = `:root {
  color-scheme: dark;
  --bg: #09090d;
  --surface: #111218;
  --surface-2: #181a22;
  --border: rgba(255, 255, 255, 0.1);
  --text: #f4f4f5;
  --muted: #a1a1aa;
  --brand: #3b82f6;
  --brand-hover: #2563eb;
  --danger: #f43f5e;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background: var(--bg);
  color: var(--text);
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

.hidden {
  display: none !important;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}

.container {
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
  padding: 0 16px;
}

.muted {
  color: var(--muted);
  font-size: 0.9rem;
}

.brand-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  background: rgba(59, 130, 246, 0.15);
  color: #93c5fd;
  border: 1px solid rgba(59, 130, 246, 0.3);
}

.alert {
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 0.875rem;
  margin-bottom: 16px;
}

.alert-error {
  background: rgba(244, 63, 94, 0.12);
  border: 1px solid rgba(244, 63, 94, 0.35);
  color: #fda4af;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 10px;
  font-size: 0.875rem;
  font-weight: 600;
  border: 1px solid transparent;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-full {
  width: 100%;
}

.btn-primary {
  background: var(--brand);
  color: #fff;
}

.btn-primary:hover:not(:disabled) {
  background: var(--brand-hover);
}

.btn-secondary {
  background: var(--surface-2);
  color: var(--text);
  border-color: var(--border);
}

.btn-secondary:hover:not(:disabled) {
  border-color: rgba(59, 130, 246, 0.5);
}

.btn-ghost {
  background: transparent;
  color: var(--muted);
  border-color: var(--border);
}

.btn-ghost:hover:not(:disabled) {
  color: var(--text);
  background: rgba(255, 255, 255, 0.04);
}

.btn-sm {
  padding: 6px 10px;
  font-size: 0.78rem;
  border-radius: 8px;
}

/* Auth page */
.auth-shell {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
}

.auth-card {
  width: 100%;
  max-width: 420px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 18px;
  padding: 28px;
  box-shadow: 0 24px 48px -24px rgba(0, 0, 0, 0.75);
}

.auth-card h1 {
  margin: 14px 0 6px;
  font-size: 1.45rem;
}

.auth-form {
  margin-top: 20px;
}

.field {
  margin-bottom: 16px;
}

.field label {
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
  margin-bottom: 6px;
}

input[type="text"],
input[type="password"],
input[type="search"],
select {
  width: 100%;
  padding: 10px 13px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: #09090d;
  color: var(--text);
  font-size: 0.9rem;
}

input:focus,
select:focus {
  outline: none;
  border-color: var(--brand);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);
}

/* Topbar */
.topbar {
  border-bottom: 1px solid var(--border);
  background: rgba(17, 18, 24, 0.9);
  backdrop-filter: blur(12px);
  position: sticky;
  top: 0;
  z-index: 20;
}

.topbar-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding-top: 16px;
  padding-bottom: 16px;
}

.topbar-title {
  margin: 6px 0 0;
  font-size: 1.35rem;
}

.topbar-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.user-pill {
  font-size: 0.82rem;
  color: var(--muted);
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border);
}

/* Dashboard */
.dashboard-main {
  padding-top: 24px;
  padding-bottom: 48px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 20px;
}

.stat-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 18px 20px;
}

.stat-label {
  margin: 0;
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
}

.stat-value {
  margin: 6px 0 0;
  font-size: 1.85rem;
  font-weight: 700;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.search-wrap {
  flex: 1 1 280px;
}

.filter-wrap {
  flex: 0 0 200px;
}

.panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 16px;
  overflow: hidden;
}

.state-box {
  padding: 48px 20px;
  text-align: center;
  color: var(--muted);
}

.state-box h2 {
  margin: 0 0 6px;
  color: var(--text);
  font-size: 1.1rem;
}

.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.88rem;
}

th {
  padding: 13px 16px;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
  border-bottom: 1px solid var(--border);
  background: rgba(255, 255, 255, 0.02);
  white-space: nowrap;
}

td {
  padding: 14px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  vertical-align: top;
}

tbody tr:hover {
  background: rgba(255, 255, 255, 0.02);
}

.cell-name {
  font-weight: 600;
  white-space: nowrap;
}

.cell-email a {
  color: #93c5fd;
  text-decoration: none;
  word-break: break-all;
}

.cell-email a:hover {
  text-decoration: underline;
}

.cell-subject {
  min-width: 160px;
}

.cell-message {
  max-width: 320px;
  color: #d4d4d8;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.cell-date {
  white-space: nowrap;
  color: var(--muted);
  font-size: 0.82rem;
}

.mobile-cards {
  display: none;
  padding: 12px;
  gap: 12px;
}

.mobile-card {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 14px;
}

.mobile-card-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 8px;
}

.mobile-card-title {
  font-weight: 600;
  font-size: 0.95rem;
}

.mobile-card-email {
  color: #93c5fd;
  font-size: 0.84rem;
  text-decoration: none;
  word-break: break-all;
}

.mobile-card-subject {
  margin: 8px 0 6px;
  font-size: 0.85rem;
  font-weight: 600;
}

.mobile-card-msg {
  margin: 0 0 10px;
  font-size: 0.86rem;
  color: #d4d4d8;
}

/* Modal */
.modal {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.modal-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.72);
  backdrop-filter: blur(4px);
}

.modal-dialog {
  position: relative;
  width: 100%;
  max-width: 600px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 22px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.8);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--border);
}

.modal-header h2 {
  margin: 0 0 4px;
  font-size: 1.15rem;
}

.modal-body {
  padding-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.modal-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 0.9rem;
}

.modal-row a {
  color: #93c5fd;
  text-decoration: none;
}

.modal-label {
  min-width: 90px;
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--muted);
}

.modal-message-box {
  background: #09090d;
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 14px;
}

.modal-message-box p {
  margin: 8px 0 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 0.92rem;
}

@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }

  .filter-wrap {
    flex: 1 1 100%;
  }

  .table-wrap {
    display: none !important;
  }

  .mobile-cards:not(.hidden) {
    display: flex;
    flex-direction: column;
  }
}
`;

export const ADMIN_APP_JS = `(function () {
  var page = document.body.getAttribute("data-page");

  if (page === "login") {
    initLoginPage();
  } else if (page === "dashboard") {
    initDashboardPage();
  }

  function initLoginPage() {
    var form = document.getElementById("login-form");
    var errorBox = document.getElementById("login-error");
    var submitBtn = document.getElementById("login-btn");

    if (!form) return;

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      errorBox.classList.add("hidden");
      errorBox.textContent = "";

      var username = document.getElementById("username").value.trim();
      var password = document.getElementById("password").value;

      if (!username || !password) {
        errorBox.textContent = "Please enter both username and password.";
        errorBox.classList.remove("hidden");
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Signing in...";

      try {
        var res = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ username: username, password: password }),
        });

        var payload = await res.json().catch(function () {
          return {};
        });

        if (!res.ok || !payload.success) {
          throw new Error(payload.message || "Invalid username or password.");
        }

        window.location.href = "/admin";
      } catch (err) {
        errorBox.textContent = err.message || "Sign in failed.";
        errorBox.classList.remove("hidden");
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Sign In";
      }
    });
  }

  function initDashboardPage() {
    var statTotal = document.getElementById("stat-total");
    var statRecent = document.getElementById("stat-recent");
    var statShowing = document.getElementById("stat-showing");
    var searchInput = document.getElementById("search-input");
    var rangeSelect = document.getElementById("range-select");
    var refreshBtn = document.getElementById("refresh-btn");
    var logoutBtn = document.getElementById("logout-btn");
    var errorBox = document.getElementById("dashboard-error");
    var loadingState = document.getElementById("loading-state");
    var emptyState = document.getElementById("empty-state");
    var tableWrap = document.getElementById("table-wrap");
    var tbody = document.getElementById("submissions-body");
    var mobileCards = document.getElementById("mobile-cards");

    var modal = document.getElementById("message-modal");
    var modalBackdrop = document.getElementById("modal-backdrop");
    var modalClose = document.getElementById("modal-close");
    var modalSubject = document.getElementById("modal-subject");
    var modalMeta = document.getElementById("modal-meta");
    var modalName = document.getElementById("modal-name");
    var modalEmail = document.getElementById("modal-email");
    var modalDate = document.getElementById("modal-date");
    var modalMessage = document.getElementById("modal-message");

    var currentSubmissions = [];
    var searchTimer = null;

    function formatDate(iso) {
      if (!iso) return "—";
      var d = new Date(iso);
      if (isNaN(d.getTime())) return iso;
      return d.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    function openModal(item) {
      modalSubject.textContent = item.subject || "Contact Inquiry";
      modalMeta.textContent = "Submission #" + item.id;
      modalName.textContent = item.name || "—";
      modalEmail.textContent = item.email || "—";
      modalEmail.href = item.email ? "mailto:" + item.email : "#";
      modalDate.textContent = formatDate(item.created_at);
      modalMessage.textContent = item.message || "";
      modal.classList.remove("hidden");
    }

    function closeModal() {
      modal.classList.add("hidden");
    }

    modalBackdrop.addEventListener("click", closeModal);
    modalClose.addEventListener("click", closeModal);
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeModal();
    });

    function renderSubmissions(items) {
      tbody.innerHTML = "";
      mobileCards.innerHTML = "";

      if (!items || items.length === 0) {
        tableWrap.classList.add("hidden");
        mobileCards.classList.add("hidden");
        emptyState.classList.remove("hidden");
        return;
      }

      emptyState.classList.add("hidden");
      tableWrap.classList.remove("hidden");
      mobileCards.classList.remove("hidden");

      items.forEach(function (item) {
        var tr = document.createElement("tr");

        var tdName = document.createElement("td");
        tdName.className = "cell-name";
        tdName.textContent = item.name || "";

        var tdEmail = document.createElement("td");
        tdEmail.className = "cell-email";
        var emailLink = document.createElement("a");
        emailLink.href = "mailto:" + (item.email || "");
        emailLink.textContent = item.email || "";
        tdEmail.appendChild(emailLink);

        var tdSubject = document.createElement("td");
        tdSubject.className = "cell-subject";
        tdSubject.textContent = item.subject || "";

        var tdMsg = document.createElement("td");
        var msgDiv = document.createElement("div");
        msgDiv.className = "cell-message";
        msgDiv.textContent = item.message || "";
        tdMsg.appendChild(msgDiv);

        var tdDate = document.createElement("td");
        tdDate.className = "cell-date";
        tdDate.textContent = formatDate(item.created_at);

        var tdAction = document.createElement("td");
        var viewBtn = document.createElement("button");
        viewBtn.type = "button";
        viewBtn.className = "btn btn-secondary btn-sm";
        viewBtn.textContent = "View";
        viewBtn.addEventListener("click", function () {
          openModal(item);
        });
        tdAction.appendChild(viewBtn);

        tr.appendChild(tdName);
        tr.appendChild(tdEmail);
        tr.appendChild(tdSubject);
        tr.appendChild(tdMsg);
        tr.appendChild(tdDate);
        tr.appendChild(tdAction);
        tbody.appendChild(tr);

        // Mobile card
        var card = document.createElement("article");
        card.className = "mobile-card";

        var head = document.createElement("div");
        head.className = "mobile-card-head";

        var titleWrap = document.createElement("div");
        var title = document.createElement("div");
        title.className = "mobile-card-title";
        title.textContent = item.name || "";
        var mEmail = document.createElement("a");
        mEmail.className = "mobile-card-email";
        mEmail.href = "mailto:" + (item.email || "");
        mEmail.textContent = item.email || "";
        titleWrap.appendChild(title);
        titleWrap.appendChild(mEmail);

        var mDate = document.createElement("span");
        mDate.className = "cell-date";
        mDate.textContent = formatDate(item.created_at);

        head.appendChild(titleWrap);
        head.appendChild(mDate);

        var mSubj = document.createElement("div");
        mSubj.className = "mobile-card-subject";
        mSubj.textContent = item.subject || "";

        var mMsg = document.createElement("p");
        mMsg.className = "mobile-card-msg";
        mMsg.textContent = item.message || "";

        var mBtn = document.createElement("button");
        mBtn.type = "button";
        mBtn.className = "btn btn-secondary btn-sm";
        mBtn.textContent = "Read Full Message";
        mBtn.addEventListener("click", function () {
          openModal(item);
        });

        card.appendChild(head);
        card.appendChild(mSubj);
        card.appendChild(mMsg);
        card.appendChild(mBtn);
        mobileCards.appendChild(card);
      });
    }

    async function loadSubmissions() {
      errorBox.classList.add("hidden");
      refreshBtn.disabled = true;
      refreshBtn.textContent = "Refreshing...";
      if (currentSubmissions.length === 0) {
        loadingState.classList.remove("hidden");
      }

      try {
        var params = new URLSearchParams();
        var searchVal = searchInput.value.trim();
        var rangeVal = rangeSelect.value;
        if (searchVal) params.set("search", searchVal);
        if (rangeVal && rangeVal !== "all") params.set("range", rangeVal);

        var qs = params.toString();
        var res = await fetch(
          "/api/admin/submissions" + (qs ? "?" + qs : ""),
          { credentials: "same-origin" }
        );

        if (res.status === 401) {
          window.location.reload();
          return;
        }

        var payload = await res.json().catch(function () {
          return {};
        });

        if (!res.ok || !payload.success) {
          throw new Error(payload.message || "Failed to load submissions.");
        }

        currentSubmissions = payload.submissions || [];
        statTotal.textContent = String(payload.totalCount ?? 0);
        statRecent.textContent = String(payload.recent7dCount ?? 0);
        statShowing.textContent = String(currentSubmissions.length);
        renderSubmissions(currentSubmissions);
      } catch (err) {
        errorBox.textContent = err.message || "Unable to fetch submissions.";
        errorBox.classList.remove("hidden");
      } finally {
        loadingState.classList.add("hidden");
        refreshBtn.disabled = false;
        refreshBtn.textContent = "Refresh";
      }
    }

    refreshBtn.addEventListener("click", loadSubmissions);
    rangeSelect.addEventListener("change", loadSubmissions);
    searchInput.addEventListener("input", function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(loadSubmissions, 250);
    });

    logoutBtn.addEventListener("click", async function () {
      logoutBtn.disabled = true;
      try {
        await fetch("/api/admin/logout", {
          method: "POST",
          credentials: "same-origin",
        });
      } finally {
        window.location.href = "/admin";
      }
    });

    loadSubmissions();
  }
})();
`;
