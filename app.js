const API_BASE_URL = "http://127.0.0.1:8000";
const TOKEN_STORAGE_KEY = "studyLibraryAuthToken";

const loginLayout = document.querySelector(".login-layout");
const loginCard = document.querySelector(".login-card");
const loginView = document.querySelector("#login-view");
const signupView = document.querySelector("#signup-view");
const signupForm = document.querySelector("#signup-form");
const signupSubmit = document.querySelector("#signup-submit");
const signupMessage = document.querySelector("#signup-message");
const signupDocumentsInput = document.querySelector("#signup-documents");
const signupPending = document.querySelector("#signup-pending");
const signupGeneratedUsername = document.querySelector("#signup-generated-username");
const signupPaymentMonths = document.querySelector("#signup-payment-months");
const signupPaymentTotal = document.querySelector("#signup-payment-total");
const signupReturnLogin = document.querySelector("#signup-return-login");
const loginForm = document.querySelector("#login-form");
const usernameInput = document.querySelector("#username");
const passwordInput = document.querySelector("#password");
const passwordToggle = document.querySelector("#password-toggle");
const submitButton = document.querySelector("#submit-button");
const formMessage = document.querySelector("#form-message");
const signOutButton = document.querySelector("#sign-out-button");
const dashboardScreen = document.querySelector("#dashboard-screen");
const overviewPage = document.querySelector("#overview-page");
const studentsPage = document.querySelector("#students-page");
const seatsPage = document.querySelector("#seats-page");
const paymentsPage = document.querySelector("#payments-page");
const documentsPage = document.querySelector("#documents-page");
const overviewNav = document.querySelector("#overview-nav");
const studentsNav = document.querySelector("#students-nav");
const seatsNav = document.querySelector("#seats-nav");
const paymentsNav = document.querySelector("#payments-nav");
const documentsNav = document.querySelector("#documents-nav");
const dashboardFeedback = document.querySelector("#dashboard-feedback");
const dashboardErrorText = document.querySelector("#dashboard-error-text");
const dashboardRetry = document.querySelector("#dashboard-retry");
const metricsGrid = document.querySelector("#metrics-grid");
const studentSearchForm = document.querySelector("#student-search-form");
const studentSearchInput = document.querySelector("#student-search-input");
const studentList = document.querySelector("#student-list");
const studentCount = document.querySelector("#student-count");
const studentsFeedback = document.querySelector("#students-feedback");
const seatsDate = document.querySelector("#seats-date");
const seatSummary = document.querySelector("#seat-summary");
const seatsFeedback = document.querySelector("#seats-feedback");
const tableGrid = document.querySelector("#table-grid");
const paymentStudentSelect = document.querySelector("#payment-student");
const paymentFeedback = document.querySelector("#payments-feedback");
const paymentSummary = document.querySelector("#payment-summary");
const billingCycleList = document.querySelector("#billing-cycle-list");
const paymentHistoryList = document.querySelector("#payment-history-list");
const paymentForm = document.querySelector("#payment-form");
const paymentDueDate = document.querySelector("#payment-due-date");
const paymentAmount = document.querySelector("#payment-amount");
const paymentPaidOn = document.querySelector("#payment-paid-on");
const paymentSubmit = document.querySelector("#payment-submit");
const documentStudentSelect = document.querySelector("#document-student");
const documentFeedback = document.querySelector("#documents-feedback");
const documentSlots = document.querySelector("#document-slots");
const documentPreviewDialog = document.querySelector("#document-preview-dialog");
const documentPreviewImage = document.querySelector("#document-preview-image");
const documentPreviewDownload = document.querySelector("#document-preview-download");
const studentEditorDialog = document.querySelector("#student-editor-dialog");
const studentEditorForm = document.querySelector("#student-editor-form");
const studentEditorTitle = document.querySelector("#student-editor-title");
const studentEditorSave = document.querySelector("#student-editor-save");
const studentEditorCancel = document.querySelector("#student-editor-cancel");
const studentEditorClose = document.querySelector("#student-editor-close");
const studentFormMessage = document.querySelector("#student-form-message");
const studentDetailDialog = document.querySelector("#student-detail-dialog");
let currentStudent = null;
let dashboardRequestId = 0;
let studentsRequestId = 0;
let seatsRequestId = 0;
let paymentStudentsRequestId = 0;
let paymentsRequestId = 0;
let documentStudentsRequestId = 0;
let documentsRequestId = 0;
let studentSearchTimeout;
let dashboardAsOfDate = "";
let documentsById = new Map();
let activePreviewDocument = null;
let activePreviewBlob = null;
let activePreviewUrl = "";

const STUDENT_DOCUMENT_TYPES = {
  passport_photo: {
    label: "Passport-size photo",
    accept: ".jpg,.jpeg,.png,image/jpeg,image/png",
  },
  government_id: {
    label: "Government ID",
    accept: ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png",
  },
};

function showMessage(message, kind = "error") {
  formMessage.textContent = message;
  formMessage.dataset.kind = kind;
  formMessage.hidden = false;
}

function showAuthView(view) {
  loginView.hidden = view !== "login";
  signupView.hidden = view !== "signup";
  signupPending.hidden = view !== "pending";
  loginCard.classList.toggle("is-signing-up", view === "signup");
  document.title = view === "signup"
    ? "Create account | LibraryHQ"
    : view === "pending"
      ? "Payment instructions | LibraryHQ"
      : "Sign in | LibraryHQ";
  if (view === "login") {
    formMessage.hidden = true;
  } else {
    signupMessage.hidden = true;
  }
}

function showDashboard() {
  loginLayout.hidden = true;
  dashboardScreen.hidden = false;
  overviewPage.hidden = false;
  studentsPage.hidden = true;
  seatsPage.hidden = true;
  paymentsPage.hidden = true;
  documentsPage.hidden = true;
  overviewNav.classList.add("is-active");
  studentsNav.classList.remove("is-active");
  seatsNav.classList.remove("is-active");
  paymentsNav.classList.remove("is-active");
  documentsNav.classList.remove("is-active");
  overviewNav.setAttribute("aria-current", "page");
  studentsNav.removeAttribute("aria-current");
  seatsNav.removeAttribute("aria-current");
  paymentsNav.removeAttribute("aria-current");
  documentsNav.removeAttribute("aria-current");
  document.title = "Dashboard | LibraryHQ";
}

function showLogin(message) {
  dashboardRequestId += 1;
  studentsRequestId += 1;
  seatsRequestId += 1;
  paymentStudentsRequestId += 1;
  paymentsRequestId += 1;
  documentStudentsRequestId += 1;
  documentsRequestId += 1;
  clearTimeout(studentSearchTimeout);
  if (studentEditorDialog.open) {
    studentEditorDialog.close();
  }
  if (studentDetailDialog.open) {
    studentDetailDialog.close();
  }
  if (documentPreviewDialog.open) {
    documentPreviewDialog.close();
  }
  releaseDocumentPreview();
  dashboardScreen.hidden = true;
  loginLayout.hidden = false;
  showAuthView("login");
  document.title = "Sign in | LibraryHQ";
  if (message) {
    showMessage(message);
  }
}

function getErrorMessage(payload) {
  if (typeof payload?.detail === "string") {
    return payload.detail;
  }

  if (Array.isArray(payload?.non_field_errors)) {
    return payload.non_field_errors.join(" ");
  }

  if (payload && typeof payload === "object") {
    const collectMessages = (value) => {
      if (typeof value === "string") {
        return [value];
      }
      if (Array.isArray(value)) {
        return value.flatMap(collectMessages);
      }
      if (value && typeof value === "object") {
        return Object.values(value).flatMap(collectMessages);
      }
      return [];
    };
    const messages = Object.values(payload).flatMap(collectMessages);
    if (messages.length > 0) {
      return messages.join(" ");
    }
  }

  return "Sign in failed. Check your username and password, then try again.";
}

function getLoginFailureMessage(payload) {
  const statusMessages = {
    pending: "Your application is waiting for admin approval. You can sign in once it is approved.",
    rejected: "Your owner application was rejected. Contact the administrator for next steps.",
    suspended: "Your owner account is suspended. Contact the administrator for assistance.",
    expired: "Your subscription has expired. Contact the administrator to renew it before signing in.",
  };
  if (statusMessages[payload?.status]) {
    return statusMessages[payload.status];
  }
  if (
    typeof payload?.detail === "string"
    && payload.detail.toLowerCase().includes("subscription has expired")
  ) {
    return statusMessages.expired;
  }
  return getErrorMessage(payload);
}

function isInformationalLoginFailure(payload) {
  return ["pending", "expired"].includes(payload?.status)
    || (
      typeof payload?.detail === "string"
      && payload.detail.toLowerCase().includes("subscription has expired")
    );
}

function getRequestErrorMessage(error, fallback) {
  if (error instanceof TypeError) {
    return "Could not reach the API. Check that Django is running, the API URL is correct, and this frontend origin is allowed by backend CORS.";
  }
  return error instanceof Error ? error.message : fallback;
}

function showSignupMessage(message, kind = "error") {
  signupMessage.textContent = message;
  signupMessage.dataset.kind = kind;
  signupMessage.hidden = false;
}

function showSignupPage() {
  formMessage.hidden = true;
  showAuthView("signup");
  document.querySelector("#signup-full-name").focus();
}

function returnToLogin() {
  const username = signupGeneratedUsername.textContent;
  if (username) {
    usernameInput.value = username;
  }
  showAuthView("login");
  usernameInput.focus();
}

function setSignupPaymentSummary(months) {
  signupPaymentMonths.replaceChildren();
  for (let monthCount = 1; monthCount <= 120; monthCount += 1) {
    const option = document.createElement("option");
    option.value = String(monthCount);
    option.textContent = `${monthCount} ${monthCount === 1 ? "month" : "months"}`;
    signupPaymentMonths.append(option);
  }
  signupPaymentMonths.value = String(months);
  const total = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(2000 * months);
  signupPaymentTotal.textContent = `Rs ${total}`;
}

async function submitSignup(event) {
  event.preventDefault();
  if (!signupForm.reportValidity()) {
    return;
  }

  const files = Array.from(signupDocumentsInput.files);
  if (files.length < 1 || files.length > 5) {
    showSignupMessage("Upload between 1 and 5 supporting documents.");
    return;
  }
  if (files.some((file) => file.size > 10 * 1024 * 1024)) {
    showSignupMessage("Each supporting document must be 10 MB or smaller.");
    return;
  }

  const body = new FormData();
  for (const field of [
    "full_name",
    "phone",
    "email",
    "password",
    "library_name",
    "library_address",
    "requested_lease_months",
  ]) {
    body.append(field, signupForm.elements.namedItem(field).value);
  }
  for (const file of files) {
    body.append("documents", file, file.name);
  }

  signupMessage.hidden = true;
  signupSubmit.disabled = true;
  signupSubmit.querySelector("span").textContent = "Submitting...";
  try {
    const response = await fetch(
      `${API_BASE_URL.replace(/\/+$/, "")}/api/auth/signup/`,
      { method: "POST", body },
    );
    let payload;
    try {
      payload = await response.json();
    } catch {
      showSignupMessage("The server returned an unreadable response. Please try again.");
      return;
    }

    if (!response.ok) {
      showSignupMessage(getErrorMessage(payload));
      return;
    }
    if (
      payload?.status !== "pending"
      || typeof payload?.username !== "string"
      || !Number.isInteger(payload?.requested_lease_months)
      || payload.requested_lease_months < 1
      || payload.requested_lease_months > 120
    ) {
      showSignupMessage(
        "The application was received, but its confirmation details were incomplete. Contact the administrator before submitting again.",
        "info",
      );
      return;
    }

    signupGeneratedUsername.textContent = payload.username;
    setSignupPaymentSummary(payload.requested_lease_months);
    signupForm.reset();
    showAuthView("pending");
  } catch (error) {
    showSignupMessage(
      getRequestErrorMessage(error, "Could not submit your application. Please try again."),
    );
  } finally {
    signupSubmit.disabled = false;
    signupSubmit.querySelector("span").textContent = "Submit application";
  }
}

async function requestApi(path, options = {}) {
  let token;
  try {
    token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    showLogin("This browser tab does not allow session storage. Please sign in again.");
    throw new Error("Session storage is unavailable.");
  }

  if (!token) {
    showLogin("Your sign-in token is missing. Please sign in again.");
    throw new Error("Your sign-in token is missing.");
  }

  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Token ${token}`);
  if (options.body instanceof FormData) {
    headers.delete("Content-Type");
  } else if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(
    `${API_BASE_URL.replace(/\/+$/, "")}${path}`,
    { ...options, headers },
  );

  let payload;
  try {
    payload = response.status === 204 ? null : await response.json();
  } catch {
    throw new Error("The server returned an unreadable response.");
  }

  if (response.status === 401) {
    let message = "Your session expired. Please sign in again.";
    try {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      message = "Your session expired, and this browser could not clear its saved token.";
    }
    showLogin(message);
    throw new Error(message);
  }

  if (!response.ok) {
    throw new Error(getErrorMessage(payload));
  }

  return payload;
}

function formatCount(value) {
  const number = Number(value);
  return Number.isFinite(number)
    ? new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(number)
    : "--";
}

function formatAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(amount)
    : "--";
}

function formatDate(value) {
  if (typeof value !== "string") {
    return "--";
  }
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date);
}

function formatDateTime(value) {
  if (typeof value !== "string") {
    return "--";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(date);
}

function formatMonth(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}$/.test(value)) {
    return "--";
  }
  const date = new Date(`${value}-01T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        month: "long",
        year: "numeric",
      }).format(date);
}

function renderDashboard(data) {
  const totalTables = Number(data.total_tables);
  const studentsWithDues = Number(data.students_with_dues);
  dashboardAsOfDate = typeof data.as_of === "string" ? data.as_of : "";

  document.querySelector("#total-students").textContent = formatCount(data.total_students);
  document.querySelector("#free-seats").textContent = formatCount(data.free_seats);
  document.querySelector("#free-seats-detail").textContent = Number.isFinite(totalTables)
    ? `of ${formatCount(totalTables)} tables in total`
    : "Total table count unavailable";
  document.querySelector("#payments-due").textContent = formatAmount(data.outstanding_dues);
  document.querySelector("#payments-due-detail").textContent = Number.isFinite(studentsWithDues)
    ? `${formatCount(studentsWithDues)} ${studentsWithDues === 1 ? "student" : "students"} with dues`
    : "Students with dues unavailable";
  document.querySelector("#monthly-collection").textContent = formatAmount(data.monthly_collection);
  document.querySelector("#collection-period").textContent = formatMonth(data.collection_month);
  document.querySelector("#dashboard-date").textContent = formatDate(data.as_of);
  if (!seatsDate.dataset.userSelected) {
    seatsDate.value = dashboardAsOfDate || getLocalDateString();
  }
  metricsGrid.setAttribute("aria-busy", "false");
}

function showDashboardError(message) {
  dashboardErrorText.textContent = message;
  dashboardFeedback.hidden = false;
  metricsGrid.setAttribute("aria-busy", "false");
}

async function loadDashboard() {
  const requestId = ++dashboardRequestId;
  dashboardFeedback.hidden = true;
  metricsGrid.setAttribute("aria-busy", "true");

  try {
    const data = await requestApi("/api/dashboard/");
    if (requestId !== dashboardRequestId) {
      return;
    }
    renderDashboard(data);
  } catch (error) {
    if (requestId === dashboardRequestId && !dashboardScreen.hidden) {
      showDashboardError(
        getRequestErrorMessage(
          error,
          "Could not load dashboard data. Please try again.",
        ),
      );
    }
  }
}

function showStudentsFeedback(message, kind = "error") {
  studentsFeedback.textContent = message;
  studentsFeedback.dataset.kind = kind;
  studentsFeedback.hidden = false;
}

function createStudentElement(student) {
  const card = document.createElement("article");
  card.className = "student-row";

  const identity = document.createElement("div");
  identity.className = "student-identity";
  const avatar = document.createElement("span");
  avatar.className = "student-avatar";
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = String(student.name || "?").trim().charAt(0).toUpperCase() || "?";

  const nameBlock = document.createElement("div");
  nameBlock.className = "student-name-block";
  const name = document.createElement("h2");
  name.className = "student-row-name";
  name.textContent = student.name;
  const phone = document.createElement("p");
  phone.className = "student-row-phone";
  phone.textContent = student.phone;
  nameBlock.append(name, phone);
  identity.append(avatar, nameBlock);

  const joined = document.createElement("div");
  joined.className = "student-row-field";
  joined.dataset.label = "Joined";
  joined.textContent = formatDate(student.joining_date);

  const hours = document.createElement("div");
  hours.className = "student-row-field";
  hours.dataset.label = "Hours / day";
  hours.textContent = student.paid_hours_per_day
    ? `${student.paid_hours_per_day} hrs`
    : "Not set";

  const fee = document.createElement("div");
  fee.className = "student-row-field";
  fee.dataset.label = "Monthly fee";
  fee.textContent = student.monthly_fee
    ? formatAmount(student.monthly_fee)
    : "Not set";

  const viewButton = document.createElement("button");
  viewButton.className = "student-view-button";
  viewButton.type = "button";
  viewButton.dataset.studentId = String(student.id);
  viewButton.textContent = "View";
  viewButton.setAttribute("aria-label", `View ${student.name}`);

  card.append(identity, joined, hours, fee, viewButton);
  return card;
}

function renderStudents(students) {
  studentList.replaceChildren();
  studentCount.textContent = `${formatCount(students.length)} ${
    students.length === 1 ? "student" : "students"
  }`;

  if (students.length === 0) {
    const empty = document.createElement("div");
    empty.className = "students-empty";
    const title = document.createElement("h2");
    title.textContent = studentSearchInput.value.trim()
      ? "No students found"
      : "Your student list is empty";
    const message = document.createElement("p");
    message.textContent = studentSearchInput.value.trim()
      ? "Try another name or phone number."
      : "Add your first student to get started.";
    empty.append(title, message);
    studentList.append(empty);
    return;
  }

  for (const student of students) {
    studentList.append(createStudentElement(student));
  }
}

async function loadStudents() {
  const requestId = ++studentsRequestId;
  const search = studentSearchInput.value.trim();
  const query = search ? `?search=${encodeURIComponent(search)}` : "";
  studentList.setAttribute("aria-busy", "true");
  studentCount.textContent = "Loading students...";
  studentsFeedback.hidden = true;

  try {
    const students = await requestApi(`/api/students/${query}`);
    if (requestId !== studentsRequestId || studentsPage.hidden) {
      return;
    }
    if (!Array.isArray(students)) {
      throw new Error("The server returned an invalid student list.");
    }
    renderStudents(students);
  } catch (error) {
    if (requestId !== studentsRequestId || dashboardScreen.hidden) {
      return;
    }
    studentList.replaceChildren();
    studentCount.textContent = "";
    showStudentsFeedback(
      getRequestErrorMessage(
        error,
        "Could not load students. Please try again.",
      ),
    );
  } finally {
    if (requestId === studentsRequestId) {
      studentList.setAttribute("aria-busy", "false");
    }
  }
}

function showPaymentsFeedback(message, kind = "error") {
  paymentFeedback.textContent = message;
  paymentFeedback.dataset.kind = kind;
  paymentFeedback.hidden = false;
}

function setPaymentFormEnabled(enabled) {
  paymentDueDate.disabled = !enabled || paymentDueDate.options.length <= 1;
  paymentAmount.disabled = !enabled || paymentDueDate.options.length <= 1;
  paymentPaidOn.disabled = !enabled;
  paymentSubmit.disabled = !enabled || paymentDueDate.options.length <= 1;
}

function setPaymentTableMessage(element, columns, message) {
  const row = document.createElement("tr");
  const cell = document.createElement("td");
  cell.className = "payment-table-empty";
  cell.colSpan = columns;
  cell.textContent = message;
  row.append(cell);
  element.replaceChildren(row);
}

function renderBillingCycles(billing) {
  const cycles = Array.isArray(billing.cycles) ? billing.cycles : [];
  billingCycleList.replaceChildren();
  paymentDueDate.replaceChildren();

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Choose an unpaid due date";
  paymentDueDate.append(placeholder);

  const outstanding = cycles.reduce((total, cycle) => {
    const balance = Number(cycle.balance);
    return total + (Number.isFinite(balance) && balance > 0 ? balance : 0);
  }, 0);
  document.querySelector("#payment-monthly-fee").textContent =
    billing.monthly_fee ? formatAmount(billing.monthly_fee) : "Not set";
  document.querySelector("#payment-next-due").textContent =
    billing.next_due_date ? formatDate(billing.next_due_date) : "--";
  document.querySelector("#payment-outstanding").textContent = formatAmount(outstanding);
  paymentSummary.hidden = false;

  const eligibleCycles = cycles.filter((cycle) => {
    const balance = Number(cycle.balance);
    return typeof cycle.due_date === "string" && Number.isFinite(balance) && balance > 0;
  });
  for (const cycle of cycles) {
    const row = document.createElement("tr");
    const values = [
      formatDate(cycle.due_date),
      cycle.due_amount === null ? "--" : formatAmount(cycle.due_amount),
      formatAmount(cycle.paid_amount),
      cycle.balance === null ? "--" : formatAmount(cycle.balance),
    ];
    for (const value of values) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    const statusCell = document.createElement("td");
    const status = document.createElement("span");
    const statusName = String(cycle.status || "unknown");
    status.className = `payment-status payment-status-${statusName.replaceAll("_", "-")}`;
    status.textContent = statusName.replaceAll("_", " ");
    statusCell.append(status);
    row.append(statusCell);
    billingCycleList.append(row);
  }
  if (cycles.length === 0) {
    setPaymentTableMessage(billingCycleList, 5, "No billing cycles are available.");
  }
  for (const cycle of eligibleCycles) {
    const option = document.createElement("option");
    option.value = cycle.due_date;
    option.dataset.balance = String(cycle.balance);
    option.textContent = `${formatDate(cycle.due_date)} - ${formatAmount(cycle.balance)} remaining`;
    paymentDueDate.append(option);
  }

  paymentDueDate.value = "";
  paymentAmount.value = "";
  paymentPaidOn.value = getLocalDateString();
  setPaymentFormEnabled(true);
  if (eligibleCycles.length === 0) {
    paymentDueDate.options[0].textContent = billing.monthly_fee
      ? "No unpaid balance to collect"
      : "Set a monthly fee before recording payments";
  }
}

function renderPaymentHistory(payments) {
  paymentHistoryList.replaceChildren();
  const sortedPayments = [...payments].sort((left, right) =>
    String(right.paid_on || "").localeCompare(String(left.paid_on || "")),
  );
  if (sortedPayments.length === 0) {
    setPaymentTableMessage(paymentHistoryList, 3, "No payments have been recorded for this student.");
    return;
  }
  for (const payment of sortedPayments) {
    const row = document.createElement("tr");
    for (const value of [
      formatDate(payment.paid_on),
      formatDate(payment.due_date),
      formatAmount(payment.amount),
    ]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    paymentHistoryList.append(row);
  }
}

async function loadPaymentsForStudent() {
  const studentId = paymentStudentSelect.value;
  const requestId = ++paymentsRequestId;
  paymentFeedback.hidden = true;
  paymentSummary.hidden = true;
  setPaymentFormEnabled(false);
  if (!studentId) {
    setPaymentTableMessage(billingCycleList, 5, "Choose a student to view billing cycles.");
    setPaymentTableMessage(paymentHistoryList, 3, "Choose a student to view payment history.");
    paymentDueDate.replaceChildren(new Option("Choose an unpaid due date", ""));
    return;
  }

  setPaymentTableMessage(billingCycleList, 5, "Loading billing cycles...");
  setPaymentTableMessage(paymentHistoryList, 3, "Loading payment history...");
  try {
    const [billing, payments] = await Promise.all([
      requestApi(`/api/students/${encodeURIComponent(studentId)}/billing/`),
      requestApi(`/api/payments/?student=${encodeURIComponent(studentId)}`),
    ]);
    if (requestId !== paymentsRequestId || paymentsPage.hidden) {
      return;
    }
    if (!Array.isArray(billing?.cycles) || !Array.isArray(payments)) {
      throw new Error("The server returned invalid billing or payment history.");
    }
    renderBillingCycles(billing);
    renderPaymentHistory(payments);
  } catch (error) {
    if (requestId !== paymentsRequestId || dashboardScreen.hidden) {
      return;
    }
    setPaymentTableMessage(billingCycleList, 5, "Billing cycles could not be loaded.");
    setPaymentTableMessage(paymentHistoryList, 3, "Payment history could not be loaded.");
    showPaymentsFeedback(
      getRequestErrorMessage(error, "Could not load billing details. Please try again."),
    );
  }
}

async function loadPaymentStudents() {
  const requestId = ++paymentStudentsRequestId;
  const previouslySelected = paymentStudentSelect.value;
  paymentFeedback.hidden = true;
  paymentStudentSelect.disabled = true;
  paymentStudentSelect.replaceChildren(new Option("Loading students...", ""));
  setPaymentFormEnabled(false);
  try {
    const students = await requestApi("/api/students/");
    if (requestId !== paymentStudentsRequestId || paymentsPage.hidden) {
      return;
    }
    if (!Array.isArray(students)) {
      throw new Error("The server returned an invalid student list.");
    }

    paymentStudentSelect.replaceChildren(new Option("Choose a student", ""));
    for (const student of students) {
      const option = document.createElement("option");
      option.value = String(student.id);
      option.textContent = student.name;
      paymentStudentSelect.append(option);
    }
    paymentStudentSelect.disabled = false;
    const selected = students.find((student) => String(student.id) === previouslySelected)
      || students[0];
    if (selected) {
      paymentStudentSelect.value = String(selected.id);
      await loadPaymentsForStudent();
    } else {
      setPaymentTableMessage(billingCycleList, 5, "Add a student to view billing cycles.");
      setPaymentTableMessage(paymentHistoryList, 3, "No students to show payment history for.");
      showPaymentsFeedback("Add a student before recording payments.", "info");
    }
  } catch (error) {
    if (requestId !== paymentStudentsRequestId || dashboardScreen.hidden) {
      return;
    }
    paymentStudentSelect.replaceChildren(new Option("Students could not be loaded", ""));
    paymentStudentSelect.disabled = true;
    setPaymentTableMessage(billingCycleList, 5, "Billing cycles are unavailable.");
    setPaymentTableMessage(paymentHistoryList, 3, "Payment history is unavailable.");
    showPaymentsFeedback(
      getRequestErrorMessage(error, "Could not load students. Please try again."),
    );
  }
}

async function savePayment(event) {
  event.preventDefault();
  if (!paymentForm.reportValidity() || !paymentStudentSelect.value || !paymentDueDate.value) {
    return;
  }

  paymentSubmit.disabled = true;
  paymentSubmit.textContent = "Saving...";
  paymentFeedback.hidden = true;
  const studentId = paymentStudentSelect.value;
  try {
    await requestApi("/api/payments/", {
      method: "POST",
      body: JSON.stringify({
        student: Number(studentId),
        amount: paymentAmount.value,
        paid_on: paymentPaidOn.value,
        due_date: paymentDueDate.value,
      }),
    });
    await loadPaymentsForStudent();
    await loadDashboard();
    showPaymentsFeedback("Payment recorded successfully.", "success");
  } catch (error) {
    if (!dashboardScreen.hidden) {
      showPaymentsFeedback(
        getRequestErrorMessage(error, "Could not record this payment. Please try again."),
      );
    }
  } finally {
    paymentSubmit.textContent = "Record payment";
    setPaymentFormEnabled(Boolean(paymentStudentSelect.value));
  }
}

function showDocumentsFeedback(message, kind = "error") {
  documentFeedback.textContent = message;
  documentFeedback.dataset.kind = kind;
  documentFeedback.hidden = false;
}

function setDocumentSlotsMessage(message) {
  const empty = document.createElement("p");
  empty.className = "document-empty";
  empty.textContent = message;
  documentSlots.replaceChildren(empty);
}

function createDocumentCard(documentType, record) {
  const typeInfo = STUDENT_DOCUMENT_TYPES[documentType];
  const card = document.createElement("article");
  card.className = "document-card";

  const heading = document.createElement("header");
  heading.className = "document-card-heading";
  const title = document.createElement("h2");
  title.textContent = typeInfo.label;
  const status = document.createElement("span");
  status.className = record
    ? "document-slot-status is-uploaded"
    : "document-slot-status";
  status.textContent = record ? "Uploaded" : "Not uploaded";
  heading.append(title, status);

  const body = document.createElement("div");
  body.className = "document-card-body";
  const fileInfo = document.createElement("div");
  fileInfo.className = "document-file-info";
  const fileName = document.createElement("span");
  fileName.className = "document-file-name";
  fileName.textContent = record ? record.original_filename : "No file in this document slot.";
  fileInfo.append(fileName);

  if (record) {
    documentsById.set(String(record.id), record);
    const uploadedAt = document.createElement("span");
    uploadedAt.className = "document-uploaded-at";
    uploadedAt.textContent = `Uploaded ${formatDateTime(record.uploaded_at)}`;
    fileInfo.append(uploadedAt);

    const actions = document.createElement("div");
    actions.className = "document-actions";
    const extension = String(record.original_filename || "").split(".").pop().toLowerCase();
    if (["jpg", "jpeg", "png"].includes(extension)) {
      const previewButton = document.createElement("button");
      previewButton.className = "document-action-button";
      previewButton.type = "button";
      previewButton.dataset.documentAction = "preview";
      previewButton.dataset.documentId = String(record.id);
      previewButton.textContent = "Preview";
      actions.append(previewButton);
    }

    const downloadButton = document.createElement("button");
    downloadButton.className = "document-action-button";
    downloadButton.type = "button";
    downloadButton.dataset.documentAction = "download";
    downloadButton.dataset.documentId = String(record.id);
    downloadButton.textContent = "Download";
    actions.append(downloadButton);
    body.append(fileInfo, actions);
  } else {
    body.append(fileInfo);
  }

  const form = document.createElement("form");
  form.className = "document-upload-form";
  form.dataset.documentType = documentType;
  form.dataset.existing = String(Boolean(record));
  const inputId = `document-file-${documentType}`;
  const label = document.createElement("label");
  label.htmlFor = inputId;
  label.textContent = record ? "Choose a replacement file" : "Choose a file";
  const input = document.createElement("input");
  input.id = inputId;
  input.name = "file";
  input.type = "file";
  input.accept = typeInfo.accept;
  input.required = true;
  const submit = document.createElement("button");
  submit.className = "document-upload-button";
  submit.type = "submit";
  submit.textContent = record ? "Replace document" : "Upload document";
  form.append(label, input, submit);
  body.append(form);

  card.append(heading, body);
  return card;
}

function createLegacyDocumentCard(record) {
  const card = document.createElement("article");
  card.className = "document-card";

  const heading = document.createElement("header");
  heading.className = "document-card-heading";
  const title = document.createElement("h2");
  title.textContent = "Previous document";
  const status = document.createElement("span");
  status.className = "document-slot-status";
  status.textContent = "Type not assigned";
  heading.append(title, status);

  const body = document.createElement("div");
  body.className = "document-card-body";
  const fileInfo = document.createElement("div");
  fileInfo.className = "document-file-info";
  const fileName = document.createElement("span");
  fileName.className = "document-file-name";
  fileName.textContent = record.original_filename;
  const uploadedAt = document.createElement("span");
  uploadedAt.className = "document-uploaded-at";
  uploadedAt.textContent = `Uploaded ${formatDateTime(record.uploaded_at)}`;
  fileInfo.append(fileName, uploadedAt);

  const actions = document.createElement("div");
  actions.className = "document-actions";
  const extension = String(record.original_filename || "").split(".").pop().toLowerCase();
  if (["jpg", "jpeg", "png"].includes(extension)) {
    const previewButton = document.createElement("button");
    previewButton.className = "document-action-button";
    previewButton.type = "button";
    previewButton.dataset.documentAction = "preview";
    previewButton.dataset.documentId = String(record.id);
    previewButton.textContent = "Preview";
    actions.append(previewButton);
  }
  const downloadButton = document.createElement("button");
  downloadButton.className = "document-action-button";
  downloadButton.type = "button";
  downloadButton.dataset.documentAction = "download";
  downloadButton.dataset.documentId = String(record.id);
  downloadButton.textContent = "Download";
  actions.append(downloadButton);

  body.append(fileInfo, actions);
  card.append(heading, body);
  documentsById.set(String(record.id), record);
  return card;
}

function renderStudentDocuments(records, studentId) {
  documentsById = new Map();
  const studentRecords = records.filter(
    (record) => String(record.student) === String(studentId),
  );
  const knownTypes = Object.keys(STUDENT_DOCUMENT_TYPES);
  const recordByType = new Map(
    studentRecords
      .filter((record) => knownTypes.includes(record.document_type))
      .map((record) => [record.document_type, record]),
  );
  const cards = [
    createDocumentCard(
      "passport_photo",
      recordByType.get("passport_photo"),
    ),
    createDocumentCard(
      "government_id",
      recordByType.get("government_id"),
    ),
  ];
  for (const record of studentRecords) {
    if (!knownTypes.includes(record.document_type)) {
      cards.push(createLegacyDocumentCard(record));
    }
  }
  documentSlots.replaceChildren(...cards);
}

async function loadStudentDocuments() {
  const studentId = documentStudentSelect.value;
  const requestId = ++documentsRequestId;
  documentFeedback.hidden = true;
  if (!studentId) {
    setDocumentSlotsMessage("Choose a student to view their documents.");
    documentSlots.setAttribute("aria-busy", "false");
    return false;
  }

  documentSlots.setAttribute("aria-busy", "true");
  setDocumentSlotsMessage("Loading student documents...");
  try {
    const records = await requestApi(
      `/api/student-documents/?student=${encodeURIComponent(studentId)}`,
    );
    if (requestId !== documentsRequestId || documentsPage.hidden) {
      return false;
    }
    if (!Array.isArray(records)) {
      throw new Error("The server returned an invalid document list.");
    }
    renderStudentDocuments(records, studentId);
    return true;
  } catch (error) {
    if (requestId !== documentsRequestId || dashboardScreen.hidden) {
      return false;
    }
    setDocumentSlotsMessage("Student documents could not be loaded.");
    showDocumentsFeedback(
      getRequestErrorMessage(error, "Could not load student documents. Please try again."),
    );
    return false;
  } finally {
    if (requestId === documentsRequestId) {
      documentSlots.setAttribute("aria-busy", "false");
    }
  }
}

async function loadDocumentStudents() {
  const requestId = ++documentStudentsRequestId;
  const previouslySelected = documentStudentSelect.value;
  documentFeedback.hidden = true;
  documentStudentSelect.disabled = true;
  documentStudentSelect.replaceChildren(new Option("Loading students...", ""));
  documentSlots.setAttribute("aria-busy", "true");
  setDocumentSlotsMessage("Loading students...");
  try {
    const students = await requestApi("/api/students/");
    if (requestId !== documentStudentsRequestId || documentsPage.hidden) {
      return;
    }
    if (!Array.isArray(students)) {
      throw new Error("The server returned an invalid student list.");
    }
    documentStudentSelect.replaceChildren(new Option("Choose a student", ""));
    for (const student of students) {
      const option = document.createElement("option");
      option.value = String(student.id);
      option.textContent = student.name;
      documentStudentSelect.append(option);
    }
    documentStudentSelect.disabled = students.length === 0;
    const selected = students.find(
      (student) => String(student.id) === previouslySelected,
    ) || students[0];
    if (selected) {
      documentStudentSelect.value = String(selected.id);
      await loadStudentDocuments();
    } else {
      setDocumentSlotsMessage("Add a student before uploading documents.");
      documentSlots.setAttribute("aria-busy", "false");
      showDocumentsFeedback("There are no students in this library yet.", "info");
    }
  } catch (error) {
    if (requestId !== documentStudentsRequestId || dashboardScreen.hidden) {
      return;
    }
    documentStudentSelect.replaceChildren(new Option("Students could not be loaded", ""));
    documentStudentSelect.disabled = true;
    setDocumentSlotsMessage("Student documents are unavailable.");
    documentSlots.setAttribute("aria-busy", "false");
    showDocumentsFeedback(
      getRequestErrorMessage(error, "Could not load students. Please try again."),
    );
  }
}

async function requestPrivateDocument(path) {
  let token;
  try {
    token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    showLogin("This browser tab does not allow session storage. Please sign in again.");
    throw new Error("Session storage is unavailable.");
  }
  if (!token) {
    showLogin("Your sign-in token is missing. Please sign in again.");
    throw new Error("Your sign-in token is missing.");
  }

  const response = await fetch(
    `${API_BASE_URL.replace(/\/+$/, "")}${path}`,
    { headers: { Authorization: `Token ${token}` } },
  );
  if (response.status === 401) {
    let message = "Your session expired. Please sign in again.";
    try {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      message = "Your session expired, and this browser could not clear its saved token.";
    }
    showLogin(message);
    throw new Error(message);
  }
  if (!response.ok) {
    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new Error(`Could not retrieve the document (HTTP ${response.status}).`);
    }
    throw new Error(getErrorMessage(payload));
  }
  return response.blob();
}

function releaseDocumentPreview() {
  if (activePreviewUrl) {
    URL.revokeObjectURL(activePreviewUrl);
  }
  activePreviewUrl = "";
  activePreviewBlob = null;
  activePreviewDocument = null;
  documentPreviewImage.removeAttribute("src");
  documentPreviewImage.alt = "";
}

function triggerDocumentDownload(blob, filename) {
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = filename || "student-document";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
}

async function previewStudentDocument(record) {
  const studentId = String(record.student);
  const extension = String(record.original_filename || "").split(".").pop().toLowerCase();
  const imageType = extension === "png" ? "image/png" : "image/jpeg";
  try {
    const file = await requestPrivateDocument(
      `/api/student-documents/${encodeURIComponent(record.id)}/download/`,
    );
    if (documentsPage.hidden || documentStudentSelect.value !== studentId) {
      return;
    }
    activePreviewDocument = record;
    activePreviewBlob = new Blob([file], { type: imageType });
    activePreviewUrl = URL.createObjectURL(activePreviewBlob);
    document.querySelector("#document-preview-heading").textContent =
      record.original_filename;
    documentPreviewImage.src = activePreviewUrl;
    const typeLabel = STUDENT_DOCUMENT_TYPES[record.document_type]?.label
      || "Student document";
    documentPreviewImage.alt = `${typeLabel} for ${documentStudentSelect.selectedOptions[0].textContent}`;
    documentPreviewImage.hidden = false;
    documentPreviewDialog.showModal();
  } catch (error) {
    if (!dashboardScreen.hidden) {
      showDocumentsFeedback(
        getRequestErrorMessage(error, "Could not preview this document. Please try again."),
      );
    }
  }
}

async function downloadStudentDocument(record) {
  const studentId = String(record.student);
  try {
    const file = await requestPrivateDocument(
      `/api/student-documents/${encodeURIComponent(record.id)}/download/`,
    );
    if (documentsPage.hidden || documentStudentSelect.value !== studentId) {
      return;
    }
    triggerDocumentDownload(file, record.original_filename);
  } catch (error) {
    if (!dashboardScreen.hidden) {
      showDocumentsFeedback(
        getRequestErrorMessage(error, "Could not download this document. Please try again."),
      );
    }
  }
}

async function uploadStudentDocument(form) {
  const fileInput = form.elements.namedItem("file");
  const file = fileInput.files[0];
  if (!file) {
    fileInput.reportValidity();
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    showDocumentsFeedback("Each document must be 10 MB or smaller.");
    return;
  }

  const submit = form.querySelector('button[type="submit"]');
  const replacing = form.dataset.existing === "true";
  const studentSelectWasDisabled = documentStudentSelect.disabled;
  submit.disabled = true;
  submit.textContent = "Uploading...";
  documentStudentSelect.disabled = true;
  document.querySelector("#documents-refresh").disabled = true;
  documentFeedback.hidden = true;
  const body = new FormData();
  body.append("student", documentStudentSelect.value);
  body.append("document_type", form.dataset.documentType);
  body.append("file", file);
  try {
    await requestApi("/api/student-documents/", {
      method: "POST",
      body,
    });
    const refreshed = await loadStudentDocuments();
    showDocumentsFeedback(
      refreshed
        ? `Document ${replacing ? "replaced" : "uploaded"} successfully.`
        : "The upload succeeded, but the document list could not be refreshed. Use Refresh to check it.",
      refreshed ? "success" : "info",
    );
  } catch (error) {
    if (!dashboardScreen.hidden) {
      showDocumentsFeedback(
        getRequestErrorMessage(error, "Could not upload this document. Please try again."),
      );
    }
  } finally {
    submit.disabled = false;
    submit.textContent = replacing ? "Replace document" : "Upload document";
    documentStudentSelect.disabled = studentSelectWasDisabled;
    document.querySelector("#documents-refresh").disabled = false;
  }
}

function getLocalDateString() {
  const today = new Date();
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatBookingRange(startTime, durationHours) {
  const match = typeof startTime === "string"
    ? startTime.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/)
    : null;
  const duration = Number(durationHours);
  if (!match || !Number.isFinite(duration)) {
    return "--:--";
  }

  const startSeconds =
    Number(match[1]) * 3600
    + Number(match[2]) * 60
    + Number(match[3] || 0);
  const endSeconds = startSeconds + Math.round(duration * 3600);
  const formatClock = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;
    const clock = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    return remainingSeconds
      ? `${clock}:${String(remainingSeconds).padStart(2, "0")}`
      : clock;
  };
  return `${formatClock(startSeconds)} - ${formatClock(endSeconds)}`;
}

function formatHours(value) {
  const hours = Number(value);
  return Number.isFinite(hours) ? `${hours.toFixed(2)} h` : "Not set";
}

function createReservationElement(booking, student) {
  const item = document.createElement("article");
  item.className = "reservation-item";

  const time = document.createElement("span");
  time.className = "reservation-time";
  time.textContent = booking.full_day
    ? "Full day"
    : formatBookingRange(booking.start_time, booking.duration_hours);

  const details = document.createElement("div");
  details.className = "reservation-details";
  const name = document.createElement("h3");
  name.className = "reservation-student";
  name.textContent = student?.name || `Student #${booking.student}`;

  const hours = document.createElement("p");
  hours.className = "reservation-hours";
  hours.textContent = booking.full_day
    ? `Full-day booking / ${formatHours(student?.paid_hours_per_day)} paid per day`
    : `${formatHours(booking.duration_hours)} booked / ${formatHours(
        student?.paid_hours_per_day,
      )} paid per day`;

  details.append(name, hours);
  item.append(time, details);
  return item;
}

function renderSeatTables(tables, bookings, students, date) {
  const studentById = new Map(students.map((student) => [String(student.id), student]));
  const tableById = new Map(tables.map((table) => [String(table.id), table]));
  const dayBookings = bookings.filter((booking) => booking.booking_date === date);
  const bookingsByTable = new Map();

  for (const booking of dayBookings) {
    const tableId = String(booking.table);
    if (!tableById.has(tableId)) {
      continue;
    }
    const tableBookings = bookingsByTable.get(tableId) || [];
    tableBookings.push(booking);
    bookingsByTable.set(tableId, tableBookings);
  }

  const sortedTables = [...tables].sort(
    (left, right) => Number(left.table_number) - Number(right.table_number),
  );
  const bookedTableCount = bookingsByTable.size;
  const tableWord = sortedTables.length === 1 ? "table" : "tables";
  const reservationWord = dayBookings.length === 1 ? "reservation" : "reservations";
  seatSummary.textContent =
    `${formatDate(date)} / ${formatCount(sortedTables.length)} ${tableWord} / ` +
    `${formatCount(dayBookings.length)} ${reservationWord} / ` +
    `${formatCount(sortedTables.length - bookedTableCount)} tables with no bookings`;
  tableGrid.replaceChildren();

  if (sortedTables.length === 0) {
    const empty = document.createElement("div");
    empty.className = "seats-empty";
    empty.textContent = "No tables have been added to your library yet.";
    tableGrid.append(empty);
    return;
  }

  for (const table of sortedTables) {
    const tableBookings = (bookingsByTable.get(String(table.id)) || []).sort(
      (left, right) => (left.start_time || "").localeCompare(right.start_time || ""),
    );
    const card = document.createElement("article");
    card.className = "table-card";

    const header = document.createElement("header");
    header.className = "table-card-header";
    const titleBlock = document.createElement("div");
    const kicker = document.createElement("p");
    kicker.className = "table-kicker";
    kicker.textContent = "TABLE";
    const title = document.createElement("h2");
    title.textContent = String(table.table_number);
    titleBlock.append(kicker, title);

    const status = document.createElement("span");
    status.className = tableBookings.length
      ? "table-status table-status-booked"
      : "table-status table-status-free";
    status.textContent = tableBookings.length
      ? tableBookings.some((booking) => booking.full_day)
        ? "Reserved all day"
        : `${tableBookings.length} ${tableBookings.length === 1 ? "booking" : "bookings"}`
      : "No bookings";
    header.append(titleBlock, status);

    const reservationList = document.createElement("div");
    reservationList.className = "reservation-list";
    if (tableBookings.length === 0) {
      const available = document.createElement("p");
      available.className = "table-empty";
      available.textContent = "No reservations for this date.";
      reservationList.append(available);
    } else {
      for (const booking of tableBookings) {
        reservationList.append(
          createReservationElement(
            booking,
            studentById.get(String(booking.student)),
          ),
        );
      }
    }

    card.append(header, reservationList);
    tableGrid.append(card);
  }
}

async function loadSeats() {
  const requestId = ++seatsRequestId;
  const date = seatsDate.value || dashboardAsOfDate || getLocalDateString();
  if (!seatsDate.value) {
    seatsDate.value = date;
  }
  tableGrid.setAttribute("aria-busy", "true");
  seatsFeedback.hidden = true;
  seatSummary.textContent = "Loading the table schedule...";
  tableGrid.replaceChildren();

  try {
    const [tables, bookings, students] = await Promise.all([
      requestApi("/api/tables/"),
      requestApi("/api/bookings/"),
      requestApi("/api/students/"),
    ]);
    if (requestId !== seatsRequestId || seatsPage.hidden) {
      return;
    }
    if (
      !Array.isArray(tables)
      || !Array.isArray(bookings)
      || !Array.isArray(students)
    ) {
      throw new Error("The server returned an invalid table schedule.");
    }
    renderSeatTables(tables, bookings, students, date);
  } catch (error) {
    if (requestId !== seatsRequestId || dashboardScreen.hidden) {
      return;
    }
    seatSummary.textContent = "";
    seatsFeedback.textContent = getRequestErrorMessage(
      error,
      "Could not load the table schedule. Please try again.",
    );
    seatsFeedback.hidden = false;
  } finally {
    if (requestId === seatsRequestId) {
      tableGrid.setAttribute("aria-busy", "false");
    }
  }
}

function setStudentDetail(student) {
  currentStudent = student;
  document.querySelector("#student-detail-heading").textContent = student.name;
  document.querySelector("#detail-phone").textContent = student.phone;
  document.querySelector("#detail-joining-date").textContent = formatDate(student.joining_date);
  document.querySelector("#detail-paid-hours").textContent = student.paid_hours_per_day
    ? `${student.paid_hours_per_day} hours`
    : "Not set";
  document.querySelector("#detail-monthly-fee").textContent = student.monthly_fee
    ? formatAmount(student.monthly_fee)
    : "Not set";
  document.querySelector("#detail-whatsapp-consent").textContent =
    student.whatsapp_consent ? "Consented" : "Not consented";
}

async function viewStudent(studentId) {
  studentsFeedback.hidden = true;
  try {
    const student = await requestApi(`/api/students/${encodeURIComponent(studentId)}/`);
    setStudentDetail(student);
    studentDetailDialog.showModal();
  } catch (error) {
    if (!dashboardScreen.hidden) {
      showStudentsFeedback(
        getRequestErrorMessage(
          error,
          "Could not load this student. Please try again.",
        ),
      );
    }
  }
}

function setFormValue(name, value) {
  studentEditorForm.elements.namedItem(name).value = value ?? "";
}

function openStudentEditor(student = null) {
  currentStudent = student;
  studentEditorForm.reset();
  studentFormMessage.hidden = true;
  const isEditing = Boolean(student);
  studentEditorTitle.textContent = isEditing ? "Edit student" : "Add student";
  studentEditorSave.querySelector("span").textContent = isEditing
    ? "Save changes"
    : "Add student";
  if (isEditing) {
    setFormValue("name", student.name);
    setFormValue("phone", student.phone);
    setFormValue("joining_date", student.joining_date);
    setFormValue("paid_hours_per_day", student.paid_hours_per_day);
    setFormValue("monthly_fee", student.monthly_fee);
    studentEditorForm.elements.namedItem("whatsapp_consent").checked =
      student.whatsapp_consent;
  } else {
    setFormValue("joining_date", getLocalDateString());
  }
  studentEditorDialog.showModal();
  document.querySelector("#student-name").focus();
}

function showStudentFormMessage(message) {
  studentFormMessage.textContent = message;
  studentFormMessage.hidden = false;
}

function studentPayloadFromForm() {
  const form = new FormData(studentEditorForm);
  const hours = form.get("paid_hours_per_day");
  const fee = form.get("monthly_fee");
  return {
    name: String(form.get("name")).trim(),
    phone: String(form.get("phone")).trim(),
    joining_date: form.get("joining_date"),
    whatsapp_consent: studentEditorForm.elements.namedItem("whatsapp_consent").checked,
    paid_hours_per_day: hours ? String(hours) : null,
    monthly_fee: fee ? String(fee) : null,
  };
}

async function saveStudent(event) {
  event.preventDefault();
  if (!studentEditorForm.reportValidity()) {
    return;
  }

  const isEditing = Boolean(currentStudent);
  const path = isEditing
    ? `/api/students/${encodeURIComponent(currentStudent.id)}/`
    : "/api/students/";
  studentEditorSave.disabled = true;
  studentEditorCancel.disabled = true;
  studentEditorClose.disabled = true;
  studentEditorSave.querySelector("span").textContent = "Saving...";
  studentFormMessage.hidden = true;

  try {
    await requestApi(path, {
      method: isEditing ? "PATCH" : "POST",
      body: JSON.stringify(studentPayloadFromForm()),
    });
    studentEditorDialog.close();
    currentStudent = null;
    await loadStudents();
    if (studentsFeedback.hidden) {
      showStudentsFeedback(
        isEditing ? "Student updated successfully." : "Student added successfully.",
        "success",
      );
    }
  } catch (error) {
    if (!dashboardScreen.hidden) {
      showStudentFormMessage(
        getRequestErrorMessage(
          error,
          "Could not save this student. Please try again.",
        ),
      );
    }
  } finally {
    studentEditorSave.disabled = false;
    studentEditorCancel.disabled = false;
    studentEditorClose.disabled = false;
    studentEditorSave.querySelector("span").textContent = currentStudent
      ? "Save changes"
      : "Add student";
  }
}

function switchDashboardPage(page) {
  const showStudents = page === "students";
  const showSeats = page === "seats";
  const showPayments = page === "payments";
  const showDocuments = page === "documents";
  if (!showDocuments) {
    documentStudentsRequestId += 1;
    documentsRequestId += 1;
  }
  overviewPage.hidden = showStudents || showSeats || showPayments || showDocuments;
  studentsPage.hidden = !showStudents;
  seatsPage.hidden = !showSeats;
  paymentsPage.hidden = !showPayments;
  documentsPage.hidden = !showDocuments;
  overviewNav.classList.toggle(
    "is-active",
    !showStudents && !showSeats && !showPayments && !showDocuments,
  );
  studentsNav.classList.toggle("is-active", showStudents);
  seatsNav.classList.toggle("is-active", showSeats);
  paymentsNav.classList.toggle("is-active", showPayments);
  documentsNav.classList.toggle("is-active", showDocuments);
  overviewNav.removeAttribute("aria-current");
  studentsNav.removeAttribute("aria-current");
  seatsNav.removeAttribute("aria-current");
  paymentsNav.removeAttribute("aria-current");
  documentsNav.removeAttribute("aria-current");
  if (showStudents) {
    studentsNav.setAttribute("aria-current", "page");
    loadStudents();
  } else if (showSeats) {
    seatsNav.setAttribute("aria-current", "page");
    loadSeats();
  } else if (showPayments) {
    paymentsNav.setAttribute("aria-current", "page");
    loadPaymentStudents();
  } else if (showDocuments) {
    documentsNav.setAttribute("aria-current", "page");
    loadDocumentStudents();
  } else {
    overviewNav.setAttribute("aria-current", "page");
  }
}

passwordToggle.addEventListener("click", () => {
  const shouldShow = passwordInput.type === "password";
  passwordInput.type = shouldShow ? "text" : "password";
  passwordToggle.textContent = shouldShow ? "Hide" : "Show";
  passwordToggle.setAttribute("aria-label", shouldShow ? "Hide password" : "Show password");
  passwordToggle.setAttribute("aria-pressed", String(shouldShow));
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  formMessage.hidden = true;
  submitButton.disabled = true;
  submitButton.querySelector("span").textContent = "Signing in...";

  try {
    const response = await fetch(
      `${API_BASE_URL.replace(/\/+$/, "")}/api/auth/login/`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: usernameInput.value,
          password: passwordInput.value,
        }),
      },
    );

    let payload;
    try {
      payload = await response.json();
    } catch {
      showMessage("The server returned an unreadable response. Please try again.");
      return;
    }

    if (!response.ok) {
      showMessage(
        getLoginFailureMessage(payload),
        isInformationalLoginFailure(payload) ? "info" : "error",
      );
      return;
    }

    if (typeof payload?.token !== "string" || payload.token.length === 0) {
      showMessage("The server response did not include a sign-in token.");
      return;
    }

    try {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, payload.token);
    } catch {
      showMessage("Your browser could not save the sign-in token for this tab.");
      return;
    }

    passwordInput.value = "";
    showDashboard();
    await loadDashboard();
  } catch {
    showMessage(
      "Could not reach the API. Check that Django is running, the API URL is correct, and this frontend origin is allowed by backend CORS.",
    );
  } finally {
    submitButton.disabled = false;
    submitButton.querySelector("span").textContent = "Sign in";
  }
});

document.querySelector("#show-signup").addEventListener("click", showSignupPage);
document.querySelector("#show-login").addEventListener("click", returnToLogin);
document.querySelector("#signup-form").addEventListener("submit", submitSignup);
signupReturnLogin.addEventListener("click", returnToLogin);
overviewNav.addEventListener("click", () => switchDashboardPage("overview"));
studentsNav.addEventListener("click", () => switchDashboardPage("students"));
seatsNav.addEventListener("click", () => switchDashboardPage("seats"));
paymentsNav.addEventListener("click", () => switchDashboardPage("payments"));
documentsNav.addEventListener("click", () => switchDashboardPage("documents"));
document.querySelector("#payments-refresh").addEventListener("click", loadPaymentStudents);
document.querySelector("#documents-refresh").addEventListener("click", loadDocumentStudents);
paymentStudentSelect.addEventListener("change", loadPaymentsForStudent);
documentStudentSelect.addEventListener("change", loadStudentDocuments);
paymentDueDate.addEventListener("change", () => {
  const selected = paymentDueDate.selectedOptions[0];
  if (selected?.dataset.balance) {
    paymentAmount.value = selected.dataset.balance;
    paymentAmount.max = selected.dataset.balance;
  } else {
    paymentAmount.value = "";
    paymentAmount.removeAttribute("max");
  }
});
paymentForm.addEventListener("submit", savePayment);
documentSlots.addEventListener("submit", (event) => {
  const form = event.target.closest(".document-upload-form");
  if (form) {
    event.preventDefault();
    uploadStudentDocument(form);
  }
});
documentSlots.addEventListener("click", (event) => {
  const button = event.target.closest("[data-document-action]");
  if (!button) {
    return;
  }
  const record = documentsById.get(button.dataset.documentId);
  if (!record) {
    showDocumentsFeedback("This document is no longer available. Refresh the list and try again.");
    return;
  }
  button.disabled = true;
  const action = button.dataset.documentAction === "preview"
    ? previewStudentDocument(record)
    : downloadStudentDocument(record);
  action.finally(() => {
    button.disabled = false;
  });
});
documentPreviewDialog.addEventListener("close", releaseDocumentPreview);
document.querySelector("#document-preview-close").addEventListener("click", () => {
  documentPreviewDialog.close();
});
document.querySelector("#document-preview-cancel").addEventListener("click", () => {
  documentPreviewDialog.close();
});
documentPreviewDownload.addEventListener("click", () => {
  if (activePreviewBlob && activePreviewDocument) {
    triggerDocumentDownload(activePreviewBlob, activePreviewDocument.original_filename);
  }
});
seatsDate.addEventListener("change", () => {
  seatsDate.dataset.userSelected = "true";
  loadSeats();
});
document.querySelector("#seats-refresh").addEventListener("click", loadSeats);
studentSearchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  clearTimeout(studentSearchTimeout);
  loadStudents();
});
studentSearchInput.addEventListener("input", () => {
  clearTimeout(studentSearchTimeout);
  studentSearchTimeout = setTimeout(loadStudents, 250);
});
studentList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-student-id]");
  if (button) {
    viewStudent(button.dataset.studentId);
  }
});
document.querySelector("#add-student-button").addEventListener("click", () => {
  openStudentEditor();
});
document.querySelector("#student-editor-form").addEventListener("submit", saveStudent);
studentEditorCancel.addEventListener("click", () => {
  studentEditorDialog.close();
  currentStudent = null;
});
studentEditorClose.addEventListener("click", () => {
  studentEditorDialog.close();
  currentStudent = null;
});
document.querySelector("#student-detail-close").addEventListener("click", () => {
  studentDetailDialog.close();
});
document.querySelector("#student-detail-done").addEventListener("click", () => {
  studentDetailDialog.close();
});
document.querySelector("#student-detail-edit").addEventListener("click", () => {
  studentDetailDialog.close();
  openStudentEditor(currentStudent);
});

signOutButton.addEventListener("click", () => {
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    showLogin();
    loginForm.reset();
    formMessage.hidden = true;
    usernameInput.focus();
  } catch {
    showDashboardError("Could not clear the saved token from this browser tab.");
  }
});

dashboardRetry.addEventListener("click", loadDashboard);

try {
  if (sessionStorage.getItem(TOKEN_STORAGE_KEY)) {
    showDashboard();
    loadDashboard();
  }
} catch {
  showMessage("This browser tab does not allow session storage. Sign-in cannot be saved.");
}
