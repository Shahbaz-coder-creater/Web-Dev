// public/js/main.js - Handles loading notices, loading events, search, filter, and registration

// Variables to store current data and selected filters
let noticeList = [];
let eventList = [];
let selectedCategory = 'All';
let searchText = '';
let searchTimer = null;

// Page elements
const noticesContainer = document.getElementById('noticesList');
const noticesLoadingBox = document.getElementById('noticesSkeleton');
const eventsContainer = document.getElementById('eventsList');
const eventsLoadingBox = document.getElementById('eventsSkeleton');
const noticeCountBadge = document.getElementById('noticeCount');
const eventCountBadge = document.getElementById('eventCount');
const searchBox = document.getElementById('searchInput');
const categoryFilterBar = document.getElementById('categoryTabs');
const viewSwitchBar = document.getElementById('viewTabs');
const noticesSection = document.getElementById('notices');
const eventsSection = document.getElementById('events');

// Show popup notification message on screen
function showMessage(type, title, message) {
  const container = document.getElementById('toast-container');
  const box = document.createElement('div');
  box.className = 'toast ' + type;

  const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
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

// Convert HTML special characters to plain safe text
function safeText(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Format date in readable Indian format
function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(dateString) {
  return new Date(dateString).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatTimeAgo(dateString) {
  const difference = Date.now() - new Date(dateString).getTime();
  const minutes = Math.floor(difference / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return minutes + 'm ago';
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + 'h ago';
  const days = Math.floor(hours / 24);
  if (days < 30) return days + 'd ago';
  return formatDate(dateString);
}

// Load notices from backend API
async function loadNotices() {
  try {
    let url = '/api/notices?limit=100';
    if (selectedCategory !== 'All') {
      url += '&category=' + encodeURIComponent(selectedCategory);
    }
    if (searchText) {
      url += '&search=' + encodeURIComponent(searchText);
    }

    const response = await fetch(url);
    const result = await response.json();

    if (result.success) {
      noticeList = result.data;
      displayNotices();
    }
  } catch (error) {
    showMessage('error', 'Connection Error', 'Could not load notices. Make sure the server is running.');
    noticesLoadingBox.classList.add('hidden');
    noticesContainer.classList.remove('hidden');
    noticesContainer.innerHTML = '<div class="empty-state"><h3>Server Offline</h3><p>Start the server using npm start.</p></div>';
  }
}

// Show notices on the page
function displayNotices() {
  noticesLoadingBox.classList.add('hidden');
  noticesContainer.classList.remove('hidden');

  const label = noticeList.length === 1 ? 'notice' : 'notices';
  noticeCountBadge.textContent = noticeList.length + ' ' + label;

  if (noticeList.length === 0) {
    noticesContainer.innerHTML = '<div class="empty-state"><h3>No notices found</h3><p>Try another search or category.</p></div>';
    return;
  }

  let html = '';
  for (const notice of noticeList) {
    const urgentClass = notice.isUrgent ? 'urgent' : '';
    const urgentTag = notice.isUrgent ? '<span class="urgent-badge">Urgent</span>' : '';
    const department = safeText(notice.department || 'General');
    const postedBy = notice.postedBy ? '<span>•</span><span>' + safeText(notice.postedBy.name || 'Admin') + '</span>' : '';
    const attachmentLink = notice.attachmentUrl
      ? '<a href="' + safeText(notice.attachmentUrl) + '" target="_blank" rel="noopener" class="notice-attachment">View Attachment →</a>'
      : '';

    html +=
      '<article class="notice-card ' + urgentClass + '">' +
        '<div class="notice-top">' +
          '<span class="notice-category-badge cat-' + notice.category + '">' + notice.category + '</span>' +
          urgentTag +
          '<h3 class="notice-title">' + safeText(notice.title) + '</h3>' +
        '</div>' +
        '<p class="notice-desc">' + safeText(notice.description) + '</p>' +
        '<div class="notice-footer">' +
          '<div class="notice-meta">' +
            '<span>' + department + '</span>' +
            '<span>•</span>' +
            '<span>' + formatTimeAgo(notice.createdAt) + '</span>' +
            postedBy +
          '</div>' +
          attachmentLink +
        '</div>' +
      '</article>';
  }

  noticesContainer.innerHTML = html;
}

// Load upcoming events from backend API
async function loadEvents() {
  try {
    let url = '/api/events?upcoming=true';
    if (searchText) {
      url += '&search=' + encodeURIComponent(searchText);
    }

    const response = await fetch(url);
    const result = await response.json();

    if (result.success) {
      eventList = result.data;
      displayEvents();
    }
  } catch (error) {
    eventsLoadingBox.classList.add('hidden');
    eventsContainer.classList.remove('hidden');
    eventsContainer.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><h3>Server Offline</h3><p>Could not load events.</p></div>';
  }
}

// Show events on the page
function displayEvents() {
  eventsLoadingBox.classList.add('hidden');
  eventsContainer.classList.remove('hidden');

  const label = eventList.length === 1 ? 'event' : 'events';
  eventCountBadge.textContent = eventList.length + ' ' + label;

  if (eventList.length === 0) {
    eventsContainer.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><h3>No upcoming events</h3><p>Check back later for new campus events.</p></div>';
    return;
  }

  let html = '';
  for (const event of eventList) {
    const percentFilled = Math.min((event.registeredCount / event.maxSeats) * 100, 100);
    let barColor = '';
    if (percentFilled >= 90) barColor = 'danger';
    else if (percentFilled >= 70) barColor = 'warning';

    const isFull = event.registeredCount >= event.maxSeats;
    const posterHtml = event.posterUrl
      ? '<div class="event-poster"><img src="' + safeText(event.posterUrl) + '" alt="' + safeText(event.title) + '" onerror="this.parentElement.style.display=\'none\'" /></div>'
      : '';

    const seatText = isFull ? 'Full' : event.availableSeats + ' / ' + event.maxSeats;
    const buttonText = isFull ? 'Event Full' : 'Register Now';
    const safeTitleForClick = safeText(event.title).replace(/'/g, "\\'");

    html +=
      '<div class="event-card ' + (isFull ? 'full' : '') + '">' +
        posterHtml +
        '<div class="event-body">' +
          '<div class="event-date-badge">' + formatDateTime(event.eventDate) + '</div>' +
          '<h3 class="event-title">' + safeText(event.title) + '</h3>' +
          '<p class="event-desc">' + safeText(event.description) + '</p>' +
          '<div class="event-info">' +
            '<span><strong>Venue:</strong> ' + safeText(event.venue) + '</span>' +
            '<span><strong>Dept:</strong> ' + safeText(event.department || 'General') + '</span>' +
          '</div>' +
          '<div class="seats-bar">' +
            '<div class="seats-label">' +
              '<span>Seats Left</span>' +
              '<span class="seats-count">' + seatText + '</span>' +
            '</div>' +
            '<div class="seats-track"><div class="seats-fill ' + barColor + '" style="width:' + percentFilled + '%"></div></div>' +
          '</div>' +
          '<div class="event-footer">' +
            '<button class="btn-register ' + (isFull ? 'full' : '') + '" ' + (isFull ? 'disabled' : '') +
              ' onclick="openRegisterPopup(\'' + event._id + '\', \'' + safeTitleForClick + '\')">' +
              buttonText +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  eventsContainer.innerHTML = html;
}

// ---- Student Event Registration Popup ----
const registerModal = document.getElementById('regModal');
const registerForm = document.getElementById('regForm');
const selectedEventIdInput = document.getElementById('regEventId');
const selectedEventTitleText = document.getElementById('regEventTitle');
const registerErrorBox = document.getElementById('regFormError');

function openRegisterPopup(eventId, eventTitle) {
  selectedEventIdInput.value = eventId;
  selectedEventTitleText.textContent = eventTitle;
  registerForm.reset();
  registerErrorBox.classList.add('hidden');
  registerModal.classList.add('active');
  document.getElementById('regName').focus();
}

function closeRegisterPopup() {
  registerModal.classList.remove('active');
}

document.getElementById('regModalClose').addEventListener('click', closeRegisterPopup);
document.getElementById('regCancelBtn').addEventListener('click', closeRegisterPopup);
registerModal.addEventListener('click', function (event) {
  if (event.target === registerModal) closeRegisterPopup();
});

document.getElementById('regSubmitBtn').addEventListener('click', async function () {
  const submitButton = document.getElementById('regSubmitBtn');
  const studentName = document.getElementById('regName').value.trim();
  const studentId = document.getElementById('regStudentId').value.trim();
  const course = document.getElementById('regCourse').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const eventId = selectedEventIdInput.value;

  registerErrorBox.classList.add('hidden');

  if (!studentName || !studentId || !course || !email) {
    registerErrorBox.textContent = 'All fields are required.';
    registerErrorBox.classList.remove('hidden');
    return;
  }

  submitButton.textContent = 'Registering…';
  submitButton.disabled = true;

  try {
    const response = await fetch('/api/events/' + eventId + '/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentName: studentName,
        studentId: studentId,
        course: course,
        email: email,
      }),
    });
    const result = await response.json();

    if (result.success) {
      closeRegisterPopup();
      showMessage('success', 'Registered!', result.message);
      loadEvents();
    } else {
      registerErrorBox.textContent = result.message;
      registerErrorBox.classList.remove('hidden');
    }
  } catch (error) {
    registerErrorBox.textContent = 'Server error. Please try again.';
    registerErrorBox.classList.remove('hidden');
  } finally {
    submitButton.textContent = 'Register Now';
    submitButton.disabled = false;
  }
});

// ---- Switch between All / Notices / Events ----
if (viewSwitchBar) {
  viewSwitchBar.addEventListener('click', function (event) {
    const clickedTab = event.target.closest('.view-tab');
    if (!clickedTab) return;

    const allTabs = document.querySelectorAll('.view-tab');
    for (const tab of allTabs) tab.classList.remove('active');
    clickedTab.classList.add('active');

    const selectedView = clickedTab.dataset.view;
    noticesSection.classList.toggle('hidden', selectedView === 'events');
    eventsSection.classList.toggle('hidden', selectedView === 'notices');
    categoryFilterBar.classList.toggle('hidden', selectedView === 'events');
  });
}

// ---- Category Filter Click ----
categoryFilterBar.addEventListener('click', function (event) {
  const clickedTab = event.target.closest('.cat-tab');
  if (!clickedTab) return;

  const allCategoryTabs = document.querySelectorAll('.cat-tab');
  for (const tab of allCategoryTabs) tab.classList.remove('active');
  clickedTab.classList.add('active');

  selectedCategory = clickedTab.dataset.cat;
  loadNotices();
});

// ---- Search Input ----
searchBox.addEventListener('input', function () {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(function () {
    searchText = searchBox.value.trim();
    loadNotices();
    loadEvents();
  }, 300);
});

// ---- Mobile Menu Button ----
const menuButton = document.getElementById('navToggle');
if (menuButton) {
  menuButton.addEventListener('click', function () {
    document.getElementById('navMenu').classList.toggle('open');
  });
}

// Load data when page opens
document.addEventListener('DOMContentLoaded', function () {
  loadNotices();
  loadEvents();
});
