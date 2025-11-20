// Configuration
const API_BASE_URL = 'https://isys556-attendance-production.up.railway.app';

// State
let authToken = localStorage.getItem('authToken') || '';
let currentUser = null;
let classDays = [];
let currentDate = null;
let attendanceData = [];

// DOM Elements
const loginPage = document.getElementById('loginPage');
const dashboardPage = document.getElementById('dashboardPage');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');
const teacherName = document.getElementById('teacherName');
const dayTabs = document.getElementById('dayTabs');
const attendanceTable = document.getElementById('attendanceTable');
const attendanceTableBody = document.getElementById('attendanceTableBody');
const loadingIndicator = document.getElementById('loadingIndicator');
const errorMessage = document.getElementById('errorMessage');
const resetDayBtn = document.getElementById('resetDayBtn');
const deleteDayBtn = document.getElementById('deleteDayBtn');
const exportCsvBtn = document.getElementById('exportCsvBtn');

// Initialize
init();

function init() {
  // Hide both pages initially to prevent flash
  loginPage.classList.add('hidden');
  dashboardPage.classList.add('hidden');
  
  // Check if user is already logged in
  if (authToken) {
    checkAuth();
  } else {
    showLoginPage();
  }

  // Event listeners
  loginForm.addEventListener('submit', handleLogin);
  logoutBtn.addEventListener('click', handleLogout);
  resetDayBtn.addEventListener('click', handleResetDay);
  deleteDayBtn.addEventListener('click', handleDeleteDay);
  exportCsvBtn.addEventListener('click', handleExportCsv);
}

// Authentication
async function checkAuth() {
  try {
    const response = await fetch(`${API_BASE_URL}/me`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!response.ok) {
      throw new Error('Not authenticated');
    }

    const user = await response.json();
    
    // Only allow teachers
    if (user.role !== 'teacher') {
      localStorage.removeItem('authToken');
      authToken = '';
      showLoginPage();
      showError(loginError, 'Only teachers can access this dashboard');
      return;
    }

    currentUser = user;
    showDashboard();
    loadClassDays();
  } catch (error) {
    console.error('Auth check failed:', error);
    localStorage.removeItem('authToken');
    authToken = '';
    showLoginPage();
  }
}

async function handleLogin(e) {
  e.preventDefault();
  
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  
  loginError.textContent = '';
  loginBtn.disabled = true;
  loginBtn.querySelector('.btn-text').style.display = 'none';
  loginBtn.querySelector('.btn-loader').style.display = 'inline';

  try {
    const response = await fetch(`${API_BASE_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Login failed');
    }

    // Check if user is a teacher
    if (data.role !== 'teacher') {
      throw new Error('Only teachers can access this dashboard');
    }

    authToken = data.token;
    localStorage.setItem('authToken', authToken);
    currentUser = {
      firstName: data.firstName,
      lastName: data.lastName,
      role: data.role
    };

    showDashboard();
    loadClassDays();
  } catch (error) {
    console.error('Login error:', error);
    showError(loginError, error.message || 'Invalid credentials');
  } finally {
    loginBtn.disabled = false;
    loginBtn.querySelector('.btn-text').style.display = 'inline';
    loginBtn.querySelector('.btn-loader').style.display = 'none';
  }
}

function handleLogout() {
  authToken = '';
  localStorage.removeItem('authToken');
  currentUser = null;
  classDays = [];
  currentDate = null;
  attendanceData = [];
  showLoginPage();
}

function showLoginPage() {
  loginPage.classList.remove('hidden');
  dashboardPage.classList.add('hidden');
  loginForm.reset();
  loginError.textContent = '';
}

function showDashboard() {
  loginPage.classList.add('hidden');
  dashboardPage.classList.remove('hidden');
  
  const name = currentUser.firstName && currentUser.lastName
    ? `${currentUser.firstName} ${currentUser.lastName}`
    : 'Teacher';
  teacherName.textContent = name;
}

// Class Days
async function loadClassDays() {
  try {
    const response = await fetch(`${API_BASE_URL}/class-days`);
    if (!response.ok) throw new Error('Failed to load class days');
    
    const data = await response.json();
    classDays = data.dates || [];
    
    renderDayTabs();
    
    // Select the most recent day by default
    if (classDays.length > 0) {
      selectDay(classDays[0]);
    } else {
      attendanceTable.style.display = 'none';
      attendanceTableBody.innerHTML = '<tr><td colspan="5" class="empty-state"><h3>No attendance records</h3><p>No class days with attendance found.</p></td></tr>';
      loadingIndicator.style.display = 'none';
      resetDayBtn.disabled = true;
      deleteDayBtn.disabled = true;
      exportCsvBtn.disabled = true;
    }
  } catch (error) {
    console.error('Error loading class days:', error);
    showError(errorMessage, 'Failed to load class days');
    loadingIndicator.style.display = 'none';
  }
}

function renderDayTabs() {
  dayTabs.innerHTML = '';
  
  if (classDays.length === 0) {
    return;
  }

  classDays.forEach(date => {
    const tab = document.createElement('button');
    tab.className = 'tab';
    tab.textContent = formatDate(date);
    tab.dataset.date = date;
    
    if (date === currentDate) {
      tab.classList.add('active');
    }
    
    tab.addEventListener('click', () => selectDay(date));
    dayTabs.appendChild(tab);
  });
}

function formatDate(dateString) {
  const date = new Date(dateString + 'T00:00:00');
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  if (date.toDateString() === today.toDateString()) {
    return 'Today';
  } else if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  } else {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
    });
  }
}

// Attendance
async function selectDay(date) {
  currentDate = date;
  renderDayTabs();
  loadAttendance(date);
  
  // Enable/disable buttons
  resetDayBtn.disabled = false;
  deleteDayBtn.disabled = false;
  exportCsvBtn.disabled = false;
}

async function loadAttendance(date) {
  loadingIndicator.style.display = 'block';
  errorMessage.style.display = 'none';
  attendanceTable.style.display = 'none';
  attendanceTableBody.innerHTML = '';
  
  try {
    const response = await fetch(`${API_BASE_URL}/attendance/${date}`);
    if (!response.ok) throw new Error('Failed to load attendance');
    
    const data = await response.json();
    attendanceData = data;
    
    renderAttendanceList(data);
    loadingIndicator.style.display = 'none';
    attendanceTable.style.display = 'table';
  } catch (error) {
    console.error('Error loading attendance:', error);
    loadingIndicator.style.display = 'none';
    attendanceTable.style.display = 'none';
    showError(errorMessage, 'Failed to load attendance data');
  }
}

function renderAttendanceList(data) {
  if (data.length === 0) {
    attendanceTableBody.innerHTML = '<tr><td colspan="5" class="empty-state"><h3>No attendance records</h3><p>No students found for this day.</p></td></tr>';
    return;
  }

  // Sort by last name, then first name
  const sorted = [...data].sort((a, b) => {
    const lastNameA = (a.last_name || '').toLowerCase();
    const lastNameB = (b.last_name || '').toLowerCase();
    if (lastNameA !== lastNameB) {
      return lastNameA.localeCompare(lastNameB);
    }
    const firstNameA = (a.first_name || '').toLowerCase();
    const firstNameB = (b.first_name || '').toLowerCase();
    return firstNameA.localeCompare(firstNameB);
  });

  attendanceTableBody.innerHTML = '';
  
  sorted.forEach(student => {
    const row = document.createElement('tr');
    
    const isPresent = student.present === 1;
    const lastName = escapeHtml(student.last_name || '');
    const firstName = escapeHtml(student.first_name || '');
    const username = escapeHtml(student.username || '');
    
    // Format time (subtract 8 hours)
    let timeDisplay = '-';
    let timeClass = 'time-cell';
    if (student.checkin_time) {
      const time = new Date(student.checkin_time);
      if (!isNaN(time.getTime())) {
        // Subtract 8 hours
        time.setHours(time.getHours() - 8);
        const hours = String(time.getHours()).padStart(2, '0');
        const minutes = String(time.getMinutes()).padStart(2, '0');
        timeDisplay = `${hours}:${minutes}`;
        timeClass = 'time-cell has-time';
      }
    }
    
    row.innerHTML = `
      <td>${lastName}</td>
      <td>${firstName}</td>
      <td>${username}</td>
      <td>
        <div class="status-chip ${isPresent ? 'present' : 'absent'}" data-username="${username}">
          ${isPresent ? 'Present' : 'Absent'}
        </div>
      </td>
      <td><span class="${timeClass}">${timeDisplay}</span></td>
    `;
    
    const chip = row.querySelector('.status-chip');
    chip.addEventListener('click', () => toggleAttendance(student.username));
    
    attendanceTableBody.appendChild(row);
  });
}

async function toggleAttendance(username) {
  if (!currentDate) return;
  
  try {
    const response = await fetch(`${API_BASE_URL}/attendance/toggle`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({
        username: username,
        date: currentDate
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to toggle attendance');
    }

    // Reload attendance for current day
    await loadAttendance(currentDate);
  } catch (error) {
    console.error('Error toggling attendance:', error);
    alert('Failed to update attendance: ' + error.message);
  }
}

async function handleResetDay() {
  if (!currentDate) return;
  
  if (!confirm(`Are you sure you want to reset all attendance for ${formatDate(currentDate)}? This will mark all students as absent.`)) {
    return;
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/attendance/reset-day`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({ date: currentDate })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to reset attendance');
    }

    // Reload attendance
    await loadAttendance(currentDate);
    alert('Attendance reset successfully');
  } catch (error) {
    console.error('Error resetting day:', error);
    alert('Failed to reset attendance: ' + error.message);
  }
}

async function handleDeleteDay() {
  if (!currentDate) return;
  
  if (!confirm(`Are you sure you want to delete all attendance records for ${formatDate(currentDate)}? This action cannot be undone.`)) {
    return;
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/attendance/day/${currentDate}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete day');
    }

    // Reload class days (the deleted day should be removed)
    await loadClassDays();
    alert('Day deleted successfully');
  } catch (error) {
    console.error('Error deleting day:', error);
    alert('Failed to delete day: ' + error.message);
  }
}

function handleExportCsv() {
  if (!currentDate || attendanceData.length === 0) return;
  
  // Sort by last name, then first name
  const sorted = [...attendanceData].sort((a, b) => {
    const lastNameA = (a.last_name || '').toLowerCase();
    const lastNameB = (b.last_name || '').toLowerCase();
    if (lastNameA !== lastNameB) {
      return lastNameA.localeCompare(lastNameB);
    }
    const firstNameA = (a.first_name || '').toLowerCase();
    const firstNameB = (b.first_name || '').toLowerCase();
    return firstNameA.localeCompare(firstNameB);
  });

  // Create CSV content
  const headers = ['First Name', 'Last Name', 'Username', 'Status', 'Check-in Time'];
  const rows = sorted.map(student => {
    const firstName = student.first_name || '';
    const lastName = student.last_name || '';
    const username = student.username || '';
    const status = student.present === 1 ? 'Present' : 'Absent';
    const checkinTime = student.checkin_time || '';
    
    return [firstName, lastName, username, status, checkinTime];
  });

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n');

  // Create download link
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `attendance_${currentDate}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Utility functions
function showError(element, message) {
  element.textContent = message;
  element.style.display = 'block';
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

