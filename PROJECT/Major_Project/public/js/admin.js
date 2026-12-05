// public/js/admin.js - Admin Dashboard logic: Notices CRUD, Events CRUD, Registrations & CSV Export

// ---- 1. Check if Admin is Logged In ----
const authToken = localStorage.getItem('jmi_token');
const savedAdmin = JSON.parse(localStorage.getItem('jmi_admin') || 'null');

if (!authToken) {
  window.location.href = '/admin-login.html';
}

if (savedAdmin) {
  const adminNameLabel = document.getElementById('adminName');
  if (adminNameLabel) {
    adminNameLabel.textContent = '👤 ' + savedAdmin.name;
  }
}

// Logout button
const logoutButton = document.getElementById('logoutBtn');
if (logoutButton) {
  logoutButton.addEventListener('click', function () {
    localStorage.removeItem('jmi_token');
    localStorage.removeItem('jmi_admin');
    window.location.href = '/admin-login.html';
  });
}

// Helper to send JWT token in API requests
function getAuthHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: 'Bearer ' + authToken,
  };
}

// ---- 2. Helper Functions ----
function showMessage(type, title, message) {
  const container = document.getElementById('toast-container');
  const box = document.createElement('div');
  box.className = 'toast ' + type;

  const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : type === 'warning' ? '⚠️' : 'ℹ️';
  box.innerHTML =
    '<span class="toast-icon">' + icon + '</span>' +
    '<div class="toast-content">' +
      '<div class="toast-title">' + safeText(title) + '</div>' +
      (message ? '<div class="toast-msg">' + safeText(message) + '</div>' : '') +
    '</div>' +
    '<button class="toast-close" onclick="this.parentElement.remove()">✕</button>';

  container.appendChild(box);
  setTimeout(function () {
    box.remove();
  }, 4000);
}

function safeText(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateForInput(dateString) {
  if (!dateString) return '';
  return new Date(dateString).toISOString().slice(0, 16);
}

// ---- 3. Sidebar Tab Switching ----
function switchTab(tabName) {
  const allTabs = document.querySelectorAll('.tab-content');
  for (const tab of allTabs) tab.classList.remove('active');

  const allNavItems = document.querySelectorAll('.admin-nav-item');
  for (const item of allNavItems) item.classList.remove('active');

  const targetTab = document.getElementById('tab-' + tabName);
  if (targetTab) targetTab.classList.add('active');

  const targetNav = document.querySelector('[data-tab="' + tabName + '"]');
  if (targetNav) targetNav.classList.add('active');

  if (tabName === 'dashboard') loadDashboard();
  if (tabName === 'notices') loadNotices();
  if (tabName === 'events') loadEvents();
  if (tabName === 'registrations') loadEventDropdown();
}

const navButtons = document.querySelectorAll('.admin-nav-item');
for (const button of navButtons) {
  button.addEventListener('click', function () {
    switchTab(button.dataset.tab);
  });
}

// ============================================================
//  4. DASHBOARD OVERVIEW
// ============================================================
async function loadDashboard() {
  try {
    const noticesResponse = await fetch('/api/notices?limit=5', { headers: getAuthHeaders() });
    const noticesResult = await noticesResponse.json();

    const eventsResponse = await fetch('/api/events', { headers: getAuthHeaders() });
    const eventsResult = await eventsResponse.json();

    const notices = noticesResult.data || [];
    const events = eventsResult.data || [];

    // Count upcoming events and total registrations using simple loops
    const now = new Date();
    const upcomingEvents = [];
    let totalRegistrations = 0;

    for (const event of events) {
      totalRegistrations += event.registeredCount || 0;
      if (new Date(event.eventDate) >= now) {
        upcomingEvents.push(event);
      }
    }

    document.getElementById('statNotices').textContent = noticesResult.total || notices.length;
    document.getElementById('statAllEvents').textContent = events.length;
    document.getElementById('statEvents').textContent = upcomingEvents.length;
    document.getElementById('statRegs').textContent = totalRegistrations;
    document.getElementById('lastUpdated').textContent = 'Last updated: ' + new Date().toLocaleTimeString();

    // Show recent notices
    const recentNoticesBox = document.getElementById('dashRecentNotices');
    if (notices.length === 0) {
      recentNoticesBox.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:20px">No notices yet.</p>';
    } else {
      let noticesHtml = '<div class="notices-grid" style="gap:8px">';
      for (const notice of notices.slice(0, 4)) {
        noticesHtml +=
          '<div class="notice-card" style="padding:14px 18px;">' +
            '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">' +
              '<span class="notice-category-badge cat-' + notice.category + '" style="font-size:10px">' + notice.category + '</span>' +
              '<span style="font-size:12px;color:var(--text-muted)">' + formatDate(notice.createdAt) + '</span>' +
            '</div>' +
            '<p style="font-weight:600;font-size:14px;color:var(--text-heading)">' + safeText(notice.title) + '</p>' +
          '</div>';
      }
      noticesHtml += '</div>';
      recentNoticesBox.innerHTML = noticesHtml;
    }

    // Show upcoming events
    const upcomingBox = document.getElementById('dashUpcomingEvents');
    if (upcomingEvents.length === 0) {
      upcomingBox.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:20px">No upcoming events.</p>';
    } else {
      let eventsHtml = '<div class="admin-table-wrapper"><table class="admin-table"><thead><tr><th>Event</th><th>Date</th><th>Venue</th><th>Seats</th></tr></thead><tbody>';
      for (const event of upcomingEvents.slice(0, 5)) {
        eventsHtml +=
          '<tr>' +
            '<td><strong>' + safeText(event.title) + '</strong></td>' +
            '<td>' + formatDate(event.eventDate) + '</td>' +
            '<td>' + safeText(event.venue) + '</td>' +
            '<td>' + (event.registeredCount || 0) + '/' + event.maxSeats + '</td>' +
          '</tr>';
      }
      eventsHtml += '</tbody></table></div>';
      upcomingBox.innerHTML = eventsHtml;
    }
  } catch (error) {
    showMessage('error', 'Load Error', 'Failed to load dashboard data.');
  }
}

const refreshButton = document.getElementById('refreshStats');
if (refreshButton) {
  refreshButton.addEventListener('click', loadDashboard);
}

// ============================================================
//  5. NOTICES MANAGEMENT
// ============================================================
let allNoticesList = [];
let noticeSearchTimer = null;

async function loadNotices(searchText) {
  try {
    let url = '/api/notices?limit=200';
    if (searchText) {
      url += '&search=' + encodeURIComponent(searchText);
    }

    const response = await fetch(url, { headers: getAuthHeaders() });
    const result = await response.json();

    if (!result.success) throw new Error(result.message);
    allNoticesList = result.data || [];
    displayNoticesTable(allNoticesList);
  } catch (error) {
    showMessage('error', 'Error', error.message || 'Failed to load notices');
  }
}

function displayNoticesTable(notices) {
  document.getElementById('adminNoticeCount').textContent = notices.length;
  const tableBody = document.getElementById('noticesTableBody');

  if (notices.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:40px">No notices found</td></tr>';
    return;
  }

  let rowsHtml = '';
  for (const notice of notices) {
    const urgentBadge = notice.isUrgent ? '<span class="tag tag-red">Urgent</span>' : '—';
    const safeTitleForClick = safeText(notice.title).replace(/'/g, "\\'");

    rowsHtml +=
      '<tr>' +
        '<td><strong>' + safeText(notice.title) + '</strong></td>' +
        '<td><span class="notice-category-badge cat-' + notice.category + '">' + notice.category + '</span></td>' +
        '<td>' + safeText(notice.department || '—') + '</td>' +
        '<td>' + formatDate(notice.createdAt) + '</td>' +
        '<td>' + urgentBadge + '</td>' +
        '<td>' +
          '<div class="table-actions">' +
            '<button class="btn btn-secondary btn-sm" onclick="editNotice(\'' + notice._id + '\')">Edit</button>' +
            '<button class="btn btn-danger btn-sm" onclick="deleteNotice(\'' + notice._id + '\', \'' + safeTitleForClick + '\')">Delete</button>' +
          '</div>' +
        '</td>' +
      '</tr>';
  }
  tableBody.innerHTML = rowsHtml;
}

// Notice Form Controls
const noticeFormPanel = document.getElementById('noticeFormPanel');
const noticeForm = document.getElementById('noticeForm');
const noticeFormTitle = document.getElementById('noticeFormTitle');
const noticeFormError = document.getElementById('noticeFormError');
const editNoticeIdInput = document.getElementById('editNoticeId');

function setupCharacterCounter(inputId, counterId, maxLength) {
  const input = document.getElementById(inputId);
  const counter = document.getElementById(counterId);
  if (!input || !counter) return;

  function updateCounter() {
    const length = input.value.length;
    counter.textContent = length + '/' + maxLength;
    if (length > maxLength * 0.9) counter.className = 'char-counter danger';
    else if (length > maxLength * 0.75) counter.className = 'char-counter warning';
    else counter.className = 'char-counter';
  }

  input.addEventListener('input', updateCounter);
  updateCounter();
}

setupCharacterCounter('nTitle', 'nTitleCount', 150);
setupCharacterCounter('nDescription', 'nDescCount', 1500);
setupCharacterCounter('eDescription', 'eDescCount', 1500);

function hideNoticeForm() {
  noticeFormPanel.classList.add('hidden');
  noticeForm.reset();
  editNoticeIdInput.value = '';
}

document.getElementById('openNoticeFormBtn')?.addEventListener('click', function () {
  noticeFormTitle.textContent = 'Create Notice';
  editNoticeIdInput.value = '';
  noticeForm.reset();
  noticeFormError.classList.add('hidden');
  document.getElementById('noticeSubmitBtn').textContent = 'Publish Notice';
  noticeFormPanel.classList.remove('hidden');
  noticeFormPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.getElementById('cancelNoticeForm')?.addEventListener('click', hideNoticeForm);
document.getElementById('cancelNoticeFormBtn')?.addEventListener('click', hideNoticeForm);

function editNotice(noticeId) {
  const notice = allNoticesList.find(function (item) {
    return item._id === noticeId;
  });
  if (!notice) return;

  editNoticeIdInput.value = noticeId;
  document.getElementById('nTitle').value = notice.title;
  document.getElementById('nCategory').value = notice.category;
  document.getElementById('nDepartment').value = notice.department || '';
  document.getElementById('nDescription').value = notice.description;
  document.getElementById('nAttachmentUrl').value = notice.attachmentUrl || '';
  document.getElementById('nIsUrgent').checked = notice.isUrgent || false;

  noticeFormTitle.textContent = 'Edit Notice';
  document.getElementById('noticeSubmitBtn').textContent = 'Update Notice';
  noticeFormError.classList.add('hidden');
  noticeFormPanel.classList.remove('hidden');
  noticeFormPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });

  document.getElementById('nTitleCount').textContent = notice.title.length + '/150';
  document.getElementById('nDescCount').textContent = notice.description.length + '/1500';
}
window.editNotice = editNotice;

if (noticeForm) {
  noticeForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    const submitButton = document.getElementById('noticeSubmitBtn');
    noticeFormError.classList.add('hidden');

    const noticeData = {
      title: document.getElementById('nTitle').value.trim(),
      description: document.getElementById('nDescription').value.trim(),
      category: document.getElementById('nCategory').value,
      department: document.getElementById('nDepartment').value.trim(),
      attachmentUrl: document.getElementById('nAttachmentUrl').value.trim() || null,
      isUrgent: document.getElementById('nIsUrgent').checked,
    };

    if (!noticeData.title || !noticeData.description) {
      noticeFormError.textContent = 'Title and description are required.';
      noticeFormError.classList.remove('hidden');
      return;
    }

    const isUpdating = Boolean(editNoticeIdInput.value);
    submitButton.textContent = isUpdating ? 'Updating…' : 'Publishing…';
    submitButton.disabled = true;

    try {
      const url = isUpdating ? '/api/notices/' + editNoticeIdInput.value : '/api/notices';
      const method = isUpdating ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: getAuthHeaders(),
        body: JSON.stringify(noticeData),
      });
      const result = await response.json();

      if (result.success) {
        hideNoticeForm();
        showMessage('success', isUpdating ? 'Notice Updated' : 'Notice Published', noticeData.title);
        loadNotices();
      } else {
        noticeFormError.textContent = result.message;
        noticeFormError.classList.remove('hidden');
      }
    } catch (error) {
      noticeFormError.textContent = 'Server error. Please try again.';
      noticeFormError.classList.remove('hidden');
    } finally {
      submitButton.textContent = isUpdating ? 'Update Notice' : 'Publish Notice';
      submitButton.disabled = false;
    }
  });
}

function deleteNotice(noticeId, title) {
  askBeforeDelete('Delete notice "' + title + '"?', async function () {
    try {
      const response = await fetch('/api/notices/' + noticeId, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const result = await response.json();

      if (result.success) {
        showMessage('success', 'Notice Deleted', title);
        loadNotices();
      } else {
        showMessage('error', 'Delete Failed', result.message);
      }
    } catch (error) {
      showMessage('error', 'Error', 'Server error.');
    }
  });
}
window.deleteNotice = deleteNotice;

document.getElementById('noticeSearch')?.addEventListener('input', function (event) {
  clearTimeout(noticeSearchTimer);
  noticeSearchTimer = setTimeout(function () {
    loadNotices(event.target.value.trim());
  }, 300);
});

// ============================================================
//  6. EVENTS MANAGEMENT
// ============================================================
let allEventsList = [];

async function loadEvents() {
  try {
    const response = await fetch('/api/events', { headers: getAuthHeaders() });
    const result = await response.json();

    if (!result.success) throw new Error(result.message);
    allEventsList = result.data || [];
    displayEventsTable(allEventsList);
    fillEventDropdown(allEventsList);
  } catch (error) {
    showMessage('error', 'Error', error.message || 'Failed to load events');
  }
}

function displayEventsTable(events) {
  document.getElementById('adminEventCount').textContent = events.length;
  const tableBody = document.getElementById('eventsTableBody');

  if (events.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:40px">No events found</td></tr>';
    return;
  }

  const now = new Date();
  let rowsHtml = '';

  for (const event of events) {
    const isPast = new Date(event.eventDate) < now;
    const isFull = event.registeredCount >= event.maxSeats;

    let statusTag = '<span class="tag tag-green">Open</span>';
    if (isPast) statusTag = '<span class="tag tag-gold">Past</span>';
    else if (isFull) statusTag = '<span class="tag tag-red">Full</span>';

    const safeTitleForClick = safeText(event.title).replace(/'/g, "\\'");

    rowsHtml +=
      '<tr>' +
        '<td><strong>' + safeText(event.title) + '</strong><br/><span style="font-size:12px;color:var(--text-muted)">' + safeText(event.department || '') + '</span></td>' +
        '<td>' + formatDateTime(event.eventDate) + '</td>' +
        '<td>' + safeText(event.venue) + '</td>' +
        '<td>' + event.maxSeats + '</td>' +
        '<td>' + (event.registeredCount || 0) + '</td>' +
        '<td>' + statusTag + '</td>' +
        '<td>' +
          '<div class="table-actions">' +
            '<button class="btn btn-secondary btn-sm" onclick="editEvent(\'' + event._id + '\')">Edit</button>' +
            '<button class="btn btn-danger btn-sm" onclick="deleteEvent(\'' + event._id + '\', \'' + safeTitleForClick + '\')">Delete</button>' +
          '</div>' +
        '</td>' +
      '</tr>';
  }
  tableBody.innerHTML = rowsHtml;
}

// Event Form Controls
const eventFormPanel = document.getElementById('eventFormPanel');
const eventForm = document.getElementById('eventForm');
const eventFormTitle = document.getElementById('eventFormTitle');
const eventFormError = document.getElementById('eventFormError');
const editEventIdInput = document.getElementById('editEventId');

function hideEventForm() {
  eventFormPanel.classList.add('hidden');
  eventForm.reset();
  editEventIdInput.value = '';
}

document.getElementById('openEventFormBtn')?.addEventListener('click', function () {
  eventFormTitle.textContent = 'Create Event';
  editEventIdInput.value = '';
  eventForm.reset();
  document.getElementById('eMaxSeats').value = 200;
  document.getElementById('eventSubmitBtn').textContent = 'Create Event';
  eventFormError.classList.add('hidden');
  eventFormPanel.classList.remove('hidden');
  eventFormPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.getElementById('cancelEventForm')?.addEventListener('click', hideEventForm);
document.getElementById('cancelEventFormBtn')?.addEventListener('click', hideEventForm);

function editEvent(eventId) {
  const event = allEventsList.find(function (item) {
    return item._id === eventId;
  });
  if (!event) return;

  editEventIdInput.value = eventId;
  document.getElementById('eTitle').value = event.title;
  document.getElementById('eDepartment').value = event.department || '';
  document.getElementById('eDescription').value = event.description;
  document.getElementById('eEventDate').value = formatDateForInput(event.eventDate);
  document.getElementById('eVenue').value = event.venue;
  document.getElementById('eMaxSeats').value = event.maxSeats;
  document.getElementById('ePosterUrl').value = event.posterUrl || '';

  eventFormTitle.textContent = 'Edit Event';
  document.getElementById('eventSubmitBtn').textContent = 'Update Event';
  eventFormError.classList.add('hidden');
  eventFormPanel.classList.remove('hidden');
  eventFormPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  document.getElementById('eDescCount').textContent = event.description.length + '/1500';
}
window.editEvent = editEvent;

if (eventForm) {
  eventForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    const submitButton = document.getElementById('eventSubmitBtn');
    eventFormError.classList.add('hidden');

    const eventData = {
      title: document.getElementById('eTitle').value.trim(),
      description: document.getElementById('eDescription').value.trim(),
      eventDate: document.getElementById('eEventDate').value,
      venue: document.getElementById('eVenue').value.trim(),
      department: document.getElementById('eDepartment').value.trim(),
      maxSeats: parseInt(document.getElementById('eMaxSeats').value, 10) || 200,
      posterUrl: document.getElementById('ePosterUrl').value.trim() || null,
    };

    if (!eventData.title || !eventData.description || !eventData.eventDate || !eventData.venue) {
      eventFormError.textContent = 'Title, description, date, and venue are required.';
      eventFormError.classList.remove('hidden');
      return;
    }

    const isUpdating = Boolean(editEventIdInput.value);
    submitButton.textContent = isUpdating ? 'Updating…' : 'Creating…';
    submitButton.disabled = true;

    try {
      const url = isUpdating ? '/api/events/' + editEventIdInput.value : '/api/events';
      const method = isUpdating ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: getAuthHeaders(),
        body: JSON.stringify(eventData),
      });
      const result = await response.json();

      if (result.success) {
        hideEventForm();
        showMessage('success', isUpdating ? 'Event Updated' : 'Event Created', eventData.title);
        loadEvents();
      } else {
        eventFormError.textContent = result.message;
        eventFormError.classList.remove('hidden');
      }
    } catch (error) {
      eventFormError.textContent = 'Server error.';
      eventFormError.classList.remove('hidden');
    } finally {
      submitButton.textContent = isUpdating ? 'Update Event' : 'Create Event';
      submitButton.disabled = false;
    }
  });
}

function deleteEvent(eventId, title) {
  askBeforeDelete('Delete event "' + title + '"? All student registrations for this event will also be deleted.', async function () {
    try {
      const response = await fetch('/api/events/' + eventId, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const result = await response.json();

      if (result.success) {
        showMessage('success', 'Event Deleted', result.message);
        loadEvents();
      } else {
        showMessage('error', 'Delete Failed', result.message);
      }
    } catch (error) {
      showMessage('error', 'Error', 'Server error.');
    }
  });
}
window.deleteEvent = deleteEvent;

// ============================================================
//  7. REGISTRATIONS LIST & CSV EXPORT
// ============================================================
let registrationList = [];
let selectedEventTitle = '';

function fillEventDropdown(events) {
  const dropdown = document.getElementById('regEventSelect');
  if (!dropdown) return;

  const previousValue = dropdown.value;
  dropdown.innerHTML = '<option value="">— Select Event —</option>';

  for (const event of events) {
    const option = document.createElement('option');
    option.value = event._id;
    option.textContent = event.title + ' (' + formatDate(event.eventDate) + ')';
    dropdown.appendChild(option);
  }
  if (previousValue) dropdown.value = previousValue;
}

function loadEventDropdown() {
  if (allEventsList.length === 0) {
    loadEvents();
  } else {
    fillEventDropdown(allEventsList);
  }
}

document.getElementById('regEventSelect')?.addEventListener('change', function () {
  const eventId = this.value;
  if (!eventId) {
    document.getElementById('regTableWrapper').classList.add('hidden');
    return;
  }
  loadRegistrations(eventId);
});

async function loadRegistrations(eventId) {
  try {
    const response = await fetch('/api/events/' + eventId + '/registrations', {
      headers: getAuthHeaders(),
    });
    const result = await response.json();

    if (!result.success) throw new Error(result.message);

    registrationList = result.data || [];
    selectedEventTitle = result.event ? result.event.title : 'Event';

    document.getElementById('regEventInfo').innerHTML =
      '<strong>' + safeText(selectedEventTitle) + '</strong> — ' +
      formatDate(result.event ? result.event.eventDate : null) + ' — ' +
      '<strong>' + registrationList.length + '</strong> registration(s)';

    const tableBody = document.getElementById('regTableBody');
    if (registrationList.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:40px">No registrations for this event</td></tr>';
    } else {
      let rowsHtml = '';
      for (let i = 0; i < registrationList.length; i++) {
        const student = registrationList[i];
        rowsHtml +=
          '<tr>' +
            '<td>' + (i + 1) + '</td>' +
            '<td><strong>' + safeText(student.studentName) + '</strong></td>' +
            '<td><code>' + safeText(student.studentId) + '</code></td>' +
            '<td>' + safeText(student.course) + '</td>' +
            '<td>' + safeText(student.email) + '</td>' +
            '<td style="font-size:12px;color:var(--text-muted)">' + formatDateTime(student.createdAt) + '</td>' +
          '</tr>';
      }
      tableBody.innerHTML = rowsHtml;
    }

    document.getElementById('regTableWrapper').classList.remove('hidden');
  } catch (error) {
    showMessage('error', 'Error', error.message || 'Failed to load registrations');
  }
}

// Download registrations as CSV file
document.getElementById('exportCsvBtn')?.addEventListener('click', function () {
  if (registrationList.length === 0) {
    showMessage('warning', 'No Data', 'No registrations to export.');
    return;
  }

  const lines = ['#,Student Name,Student ID,Course,Email,Registered At'];
  for (let i = 0; i < registrationList.length; i++) {
    const student = registrationList[i];
    const row = [
      i + 1,
      '"' + student.studentName + '"',
      student.studentId,
      '"' + student.course + '"',
      student.email,
      new Date(student.createdAt).toISOString(),
    ];
    lines.push(row.join(','));
  }

  const csvFile = new Blob([lines.join('\n')], { type: 'text/csv' });
  const downloadUrl = URL.createObjectURL(csvFile);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = 'registrations_' + selectedEventTitle.replace(/\s+/g, '_') + '.csv';
  link.click();
  URL.revokeObjectURL(downloadUrl);

  showMessage('success', 'CSV Exported', registrationList.length + ' records downloaded.');
});

// ============================================================
//  8. ADMIN SETUP TAB
// ============================================================
document.getElementById('setupForm')?.addEventListener('submit', async function (event) {
  event.preventDefault();
  const submitButton = document.getElementById('setupBtn');
  const messageBox = document.getElementById('setupMsg');
  messageBox.classList.add('hidden');

  const setupData = {
    authKey: document.getElementById('setupAuthKey').value,
    name: document.getElementById('setupName').value.trim(),
    email: document.getElementById('setupEmail').value.trim(),
    password: document.getElementById('setupPassword').value,
    department: document.getElementById('setupDept').value.trim() || 'Administration',
  };

  if (!setupData.authKey || !setupData.name || !setupData.email || !setupData.password) {
    messageBox.style.cssText = 'background:#fdf2f0;border:1px solid #f5c2ba;color:#b2493b;padding:10px 14px;border-radius:8px;font-size:13px;';
    messageBox.textContent = 'All required fields must be filled.';
    messageBox.classList.remove('hidden');
    return;
  }

  submitButton.textContent = 'Processing…';
  submitButton.disabled = true;

  try {
    const response = await fetch('/api/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(setupData),
    });
    const result = await response.json();

    if (result.success) {
      messageBox.style.cssText = 'background:#e6f9ef;border:1px solid #deebe5;color:#248657;padding:10px 14px;border-radius:8px;font-size:13px;';
      messageBox.textContent = result.message;
      messageBox.classList.remove('hidden');
      showMessage('success', 'Admin Account Ready', result.message);
    } else {
      messageBox.style.cssText = 'background:#fdf2f0;border:1px solid #f5c2ba;color:#b2493b;padding:10px 14px;border-radius:8px;font-size:13px;';
      messageBox.textContent = result.message;
      messageBox.classList.remove('hidden');
    }
  } catch (error) {
    messageBox.style.cssText = 'background:#fdf2f0;border:1px solid #f5c2ba;color:#b2493b;padding:10px 14px;border-radius:8px;font-size:13px;';
    messageBox.textContent = 'Server error.';
    messageBox.classList.remove('hidden');
  } finally {
    submitButton.textContent = 'Create / Update Admin';
    submitButton.disabled = false;
  }
});

// ============================================================
//  9. DELETE CONFIRMATION POPUP
// ============================================================
let actionAfterConfirm = null;
const confirmModal = document.getElementById('confirmModal');

function askBeforeDelete(message, onConfirm) {
  document.getElementById('confirmMsg').textContent = message;
  actionAfterConfirm = onConfirm;
  confirmModal.classList.add('active');
}

document.getElementById('confirmCancel')?.addEventListener('click', function () {
  confirmModal.classList.remove('active');
  actionAfterConfirm = null;
});

document.getElementById('confirmOk')?.addEventListener('click', async function () {
  confirmModal.classList.remove('active');
  if (actionAfterConfirm) await actionAfterConfirm();
  actionAfterConfirm = null;
});

confirmModal?.addEventListener('click', function (event) {
  if (event.target === confirmModal) {
    confirmModal.classList.remove('active');
    actionAfterConfirm = null;
  }
});

// Load dashboard when page opens
document.addEventListener('DOMContentLoaded', function () {
  loadDashboard();
});
