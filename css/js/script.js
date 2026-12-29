const USER_KEY = "srwms_users_simple";
const TICKET_KEY = "srwms_tickets_simple";
const SESSION_KEY = "srwms_session_simple";

const DEFAULT_TICKETS = [
  {
    id: "WO-101",
    client: "Northstar Logistics",
    ownerEmail: "client@lzm.pk",
    category: "HVAC",
    priority: "Critical",
    issue: "Server room AC stopped",
    techEmail: "",
    techName: "Unassigned",
    status: "Overdue",
    feedback: "",
    date: "2026-12-26"
  }
];

function getUsers() {
  return JSON.parse(localStorage.getItem(USER_KEY) || "[]");
}

function saveUsers(users) {
  localStorage.setItem(USER_KEY, JSON.stringify(users));
}

function getTickets() {
  const data = localStorage.getItem(TICKET_KEY);
  if (!data) {
    localStorage.setItem(TICKET_KEY, JSON.stringify(DEFAULT_TICKETS));
    return DEFAULT_TICKETS;
  }
  return JSON.parse(data);
}

function saveTickets(tickets) {
  localStorage.setItem(TICKET_KEY, JSON.stringify(tickets));
}

function getCurrentUser() {
  return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
}

function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  window.location.href = "login.html";
}

function showNavUser() {
  const user = getCurrentUser();
  const box = document.getElementById("userInfo");
  if (!box) return;
  box.textContent = user ? `${user.username} (${user.role})` : "Guest";
}

function checkRole(allowedRoles) {
  showNavUser();
  const user = getCurrentUser();
  if (!user) {
    alert("Please login first.");
    window.location.href = "login.html";
    return null;
  }
  if (!allowedRoles.includes(user.role)) {
    alert("You do not have permission for this page.");
    window.location.href = "index.html";
    return null;
  }
  return user;
}

function registerAccount(event) {
  event.preventDefault();
  const username = document.getElementById("regUser").value.trim();
  const email = document.getElementById("regEmail").value.trim().toLowerCase();
  const password = document.getElementById("regPass").value;
  const role = document.getElementById("regRole").value;

  const users = getUsers();
  const exists = users.some(u => u.email === email || u.username.toLowerCase() === username.toLowerCase());
  if (exists) {
    alert("Username or email already registered.");
    return;
  }

  users.push({ username, email, password, role });
  saveUsers(users);
  alert("Account created! Now you can login.");
  event.target.reset();
}

function loginAccount(event) {
  event.preventDefault();
  const id = document.getElementById("loginId").value.trim().toLowerCase();
  const password = document.getElementById("loginPass").value;

  const users = getUsers();
  const found = users.find(u =>
    (u.email === id || u.username.toLowerCase() === id) && u.password === password
  );

  if (!found) {
    alert("Wrong username/email or password.");
    return;
  }

  sessionStorage.setItem(SESSION_KEY, JSON.stringify({
    username: found.username,
    email: found.email,
    role: found.role
  }));

  if (found.role === "Customer") window.location.href = "customer.html";
  else if (found.role === "Technician") window.location.href = "technician.html";
  else window.location.href = "manager.html";
}

function addRequest(event) {
  event.preventDefault();
  const user = checkRole(["Customer", "Manager"]);
  if (!user) return;

  const tickets = getTickets();
  const newId = "WO-" + (101 + tickets.length);

  tickets.unshift({
    id: newId,
    client: document.getElementById("clientName").value.trim(),
    ownerEmail: user.email,
    category: document.getElementById("category").value,
    priority: document.getElementById("priority").value,
    issue: document.getElementById("issue").value.trim(),
    techEmail: "",
    techName: "Unassigned",
    status: "Open",
    feedback: "",
    date: new Date().toISOString().slice(0, 10)
  });

  saveTickets(tickets);
  event.target.reset();
  alert("Request submitted: " + newId);
  renderStats();
  renderCustomerTable();
}

function assignTechnician(ticketId) {
  const select = document.getElementById("tech-" + ticketId);
  const techEmail = select.value;
  const techUser = getUsers().find(u => u.email === techEmail);

  const tickets = getTickets();
  const ticket = tickets.find(t => t.id === ticketId);
  if (!ticket) return;

  ticket.techEmail = techEmail;
  ticket.techName = techUser ? techUser.username : "Unassigned";
  if (techEmail && ticket.status === "Open") ticket.status = "Assigned";

  saveTickets(tickets);
  alert("Updated assignment for " + ticketId);
  renderStats();
  renderManagerTable();
}

function changeStatus(ticketId, status) {
  const tickets = getTickets();
  const ticket = tickets.find(t => t.id === ticketId);
  if (!ticket) return;

  ticket.status = status;
  saveTickets(tickets);
  renderStats();
  renderManagerTable();
  renderTechTable();
}

function saveFeedback(ticketId) {
  const input = document.getElementById("fb-" + ticketId);
  const text = input.value.trim();
  if (!text) return alert("Type feedback first.");

  const tickets = getTickets();
  const ticket = tickets.find(t => t.id === ticketId);
  if (!ticket) return;

  ticket.feedback = text;
  saveTickets(tickets);
  alert("Feedback saved.");
  renderCustomerTable();
}

function renderStats() {
  const tickets = getTickets();
  const total = tickets.length;
  const done = tickets.filter(t => t.status === "Completed").length;
  const overdue = tickets.filter(t => t.status === "Overdue").length;
  const pending = total - done - overdue;

  if (document.getElementById("statTotal")) document.getElementById("statTotal").textContent = total;
  if (document.getElementById("statPending")) document.getElementById("statPending").textContent = pending;
  if (document.getElementById("statOverdue")) document.getElementById("statOverdue").textContent = overdue;
  if (document.getElementById("statDone")) document.getElementById("statDone").textContent = done;
}

function renderCustomerTable() {
  const body = document.getElementById("customerRows");
  if (!body) return;
  const search = (document.getElementById("searchBox")?.value || "").toLowerCase();
  const tickets = getTickets().filter(t =>
    t.id.toLowerCase().includes(search) || t.client.toLowerCase().includes(search)
  );

  body.innerHTML = tickets.map(t => `
    <tr>
      <td><b>${t.id}</b><br><small>${t.date}</small></td>
      <td>${t.client} (${t.category})<br><small>${t.issue}</small></td>
      <td>${t.techName}</td>
      <td><span class="badge ${t.status}">${t.status}</span></td>
      <td>
        ${t.feedback ? t.feedback : `
          <input id="fb-${t.id}" placeholder="5/5 good work" style="width:110px;display:inline-block">
          <button class="btn-small" onclick="saveFeedback('${t.id}')">Save</button>
        `}
      </td>
    </tr>
  `).join("");
}

function renderManagerTable() {
  const body = document.getElementById("managerRows");
  if (!body) return;
  const filter = document.getElementById("statusFilter")?.value || "All";
  const techs = getUsers().filter(u => u.role === "Technician");
  const tickets = getTickets().filter(t => filter === "All" || t.status === filter);

  body.innerHTML = tickets.map(t => `
    <tr>
      <td><b>${t.id}</b><br><small>${t.priority}</small></td>
      <td>${t.client}<br><small>${t.issue}</small></td>
      <td>
        <select id="tech-${t.id}">
          <option value="">Unassigned</option>
          ${techs.map(u => `<option value="${u.email}" ${t.techEmail === u.email ? "selected" : ""}>${u.username}</option>`).join("")}
        </select>
        <button class="btn-small" style="margin-top:4px" onclick="assignTechnician('${t.id}')">Assign</button>
      </td>
      <td>
        <select onchange="changeStatus('${t.id}', this.value)">
          ${["Open", "Assigned", "In Progress", "Completed", "Overdue"].map(s =>
            `<option ${t.status === s ? "selected" : ""}>${s}</option>`
          ).join("")}
        </select>
      </td>
      <td>${t.feedback || "-"}</td>
    </tr>
  `).join("");
}

function renderTechTable() {
  const body = document.getElementById("techRows");
  if (!body) return;
  const user = getCurrentUser();
  const tickets = getTickets().filter(t =>
    user && (user.role === "Manager" || t.techEmail === user.email)
  );

  body.innerHTML = tickets.map(t => `
    <tr>
      <td><b>${t.id}</b></td>
      <td>${t.techName}</td>
      <td>${t.client} - ${t.issue}</td>
      <td><span class="badge ${t.status}">${t.status}</span></td>
      <td>
        <button class="btn-small" onclick="changeStatus('${t.id}', 'In Progress')">Start</button>
        <button class="btn-small" onclick="changeStatus('${t.id}', 'Completed')">Complete</button>
      </td>
    </tr>
  `).join("");
}

function downloadCSV() {
  const tickets = getTickets();
  let csv = "ID,Client,Category,Priority,Technician,Status,Feedback\n";
  tickets.forEach(t => {
    csv += `${t.id},"${t.client}",${t.category},${t.priority},"${t.techName}",${t.status},"${t.feedback}"\n`;
  });
  const blob = new Blob([csv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "SRWMS_Report.csv";
  a.click();
}
