/* ============================================================
   Library Management System - Main Application Logic
   All frontend interactivity, API calls, and UI management
============================================================ */

// ── State ── //
let booksData = [];
let deleteTarget = null;

// ── DOM Ready ── //
document.addEventListener('DOMContentLoaded', () => {
  initLoadingScreen();
  initParticles();
  initNavigation();
  initHamburger();
  initForms();
  loadDashboard();
  loadBooksTable();
  showSection('home');
});

// ============================================================
// Loading Screen
// ============================================================
function initLoadingScreen() {
  const screen = document.getElementById('loading-screen');
  setTimeout(() => {
    screen.classList.add('hidden');
  }, 2200);
}

// ============================================================
// Particles Background
// ============================================================
function initParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  const colors = ['#7c3aed','#06b6d4','#f97316','#a78bfa','#67e8f9'];
  for (let i = 0; i < 20; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 6 + 2;
    p.style.cssText = `
      width:${size}px; height:${size}px;
      background:${colors[Math.floor(Math.random()*colors.length)]};
      left:${Math.random()*100}%;
      animation-duration:${Math.random()*10+8}s;
      animation-delay:${Math.random()*5}s;
      opacity:0.5;
    `;
    container.appendChild(p);
  }

  // Floating book icons
  const books = ['📚','📖','📕','📗','📘','📙'];
  const bookContainer = document.getElementById('floating-books');
  if (!bookContainer) return;
  books.forEach((b, i) => {
    const el = document.createElement('div');
    el.className = 'floating-book';
    el.textContent = b;
    el.style.cssText = `
      left:${10 + i*15}%;
      top:${20 + Math.sin(i)*30}%;
      animation-delay:${i*0.5}s;
      animation-duration:${3+i*0.4}s;
      font-size:${2+Math.random()*2}rem;
    `;
    bookContainer.appendChild(el);
  });
}

// ============================================================
// Navigation
// ============================================================
function initNavigation() {
  document.querySelectorAll('[data-section]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const sec = link.getAttribute('data-section');
      showSection(sec);
      // Close mobile nav
      document.getElementById('mobile-nav').classList.remove('open');
    });
  });
}

function showSection(id) {
  // 1. Fade out current active section first
  const current = document.querySelector('.section.active');
  const isSame = current && current.id === id;

  if (current && !isSame) {
    current.classList.add('fading-out');
    setTimeout(() => {
      current.classList.remove('active', 'fading-out');
    }, 200);
  } else if (current) {
    current.classList.remove('active');
  }

  // 2. Show the target section
  const delay = (current && !isSame) ? 210 : 0;
  setTimeout(() => {
    const target = document.getElementById(id);
    if (!target) return;

    // Remove any previous stagger state
    target.querySelectorAll('.card-stagger').forEach(c => c.classList.remove('card-stagger'));

    target.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'instant' });

    // 3. Stagger cards with CSS class
    const cards = target.querySelectorAll('.stat-card, .form-card, .table-wrapper, .book-result-card');
    cards.forEach((card, i) => {
      card.classList.add('card-stagger');
      card.style.setProperty('--stagger-delay', `${80 + i * 70}ms`);
      // Remove class after animation completes to restore hover effects
      setTimeout(() => card.classList.remove('card-stagger'), 80 + i * 70 + 500);
    });
  }, delay);

  // 4. Update active nav indicators
  document.querySelectorAll('[data-section]').forEach(l => {
    l.classList.toggle('active', l.getAttribute('data-section') === id);
  });

  // 5. Close mobile nav
  const mobileNav = document.getElementById('mobile-nav');
  if (mobileNav) mobileNav.classList.remove('open');

  // 6. Reload data for relevant sections
  if (id === 'dashboard') loadDashboard();
  if (id === 'view-books') loadBooksTable();
  if (id === 'search') { const r = document.getElementById('search-results'); if(r) r.innerHTML = ''; }
}


// ============================================================
// Hamburger Menu
// ============================================================
function initHamburger() {
  const btn = document.getElementById('hamburger');
  const nav = document.getElementById('mobile-nav');
  btn.addEventListener('click', () => nav.classList.toggle('open'));
}

// ============================================================
// API Helpers
// ============================================================
async function apiFetch(url, options = {}) {
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    return await res.json();
  } catch (err) {
    showToast('Network error. Please check the server.', 'error');
    return null;
  }
}

// ============================================================
// Dashboard
// ============================================================
async function loadDashboard() {
  const data = await apiFetch('/api/stats');
  if (!data) return;
  animateCounter('stat-total',     data.total_books);
  animateCounter('stat-issued',    data.issued_books);
  animateCounter('stat-available', data.available_books);
  animateCounter('stat-titles',    data.total_titles);

  // Load recent books table
  const books = await apiFetch('/api/books');
  if (!books) return;
  booksData = books;
  const tbody = document.getElementById('recent-tbody');
  if (!tbody) return;
  tbody.innerHTML = books.slice(0, 5).map(b => `
    <tr>
      <td><strong>${b.id}</strong></td>
      <td>${b.name}</td>
      <td>${b.author}</td>
      <td>${b.quantity}</td>
      <td><span class="badge ${b.available > 0 ? 'badge-green' : 'badge-red'}">
        ${b.available > 0 ? b.available + ' Available' : 'Out of Stock'}
      </span></td>
    </tr>
  `).join('');
}

function animateCounter(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let current = 0;
  const step = Math.ceil(target / 40);
  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current;
    if (current >= target) clearInterval(timer);
  }, 30);
}

// ============================================================
// View Books Table
// ============================================================
async function loadBooksTable(query = '') {
  const url = query ? `/api/books?q=${encodeURIComponent(query)}` : '/api/books';
  const books = await apiFetch(url);
  if (!books) return;
  booksData = books;
  renderTable(books);
}

function renderTable(books) {
  const tbody = document.getElementById('books-tbody');
  if (!tbody) return;
  if (books.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:40px;color:var(--text-secondary)">
      📭 No books found</td></tr>`;
    return;
  }
  tbody.innerHTML = books.map(b => `
    <tr>
      <td><span style="color:var(--purple-light);font-weight:700">${b.id}</span></td>
      <td><strong>${b.name}</strong></td>
      <td style="color:var(--text-secondary)">${b.author}</td>
      <td><strong>${b.quantity}</strong></td>
      <td>
        <span class="badge ${b.available > 0 ? 'badge-green' : 'badge-red'}">${b.available}</span>
      </td>
      <td>
        <span class="badge ${b.issued > 0 ? 'badge-orange' : 'badge-green'}">${b.issued}</span>
      </td>
      <td>
        <button class="del-btn" onclick="confirmDelete('${b.id}','${b.name}')">🗑 Delete</button>
      </td>
    </tr>
  `).join('');
}

// Live search
document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('table-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      loadBooksTable(searchInput.value.trim());
    });
  }
});

// ============================================================
// Form Handlers
// ============================================================
function initForms() {
  // Add Book
  const addForm = document.getElementById('add-book-form');
  if (addForm) {
    addForm.addEventListener('submit', async e => {
      e.preventDefault();
      const payload = {
        id:       document.getElementById('book-id').value.trim(),
        name:     document.getElementById('book-name').value.trim(),
        author:   document.getElementById('book-author').value.trim(),
        quantity: parseInt(document.getElementById('book-qty').value) || 1,
      };
      const btn = addForm.querySelector('.btn-primary');
      setLoading(btn, true);
      const data = await apiFetch('/api/books/add', { method:'POST', body:JSON.stringify(payload) });
      setLoading(btn, false);
      if (!data) return;
      if (data.success) {
        showToast('✅ ' + data.message, 'success');
        addForm.reset();
      } else {
        showToast('❌ ' + data.message, 'error');
      }
    });
  }

  // Issue Book
  const issueForm = document.getElementById('issue-book-form');
  if (issueForm) {
    issueForm.addEventListener('submit', async e => {
      e.preventDefault();
      const payload = {
        book_id:      document.getElementById('issue-book-id').value.trim(),
        student_name: document.getElementById('student-name').value.trim(),
      };
      const btn = issueForm.querySelector('.btn-primary');
      setLoading(btn, true);
      const data = await apiFetch('/api/books/issue', { method:'POST', body:JSON.stringify(payload) });
      setLoading(btn, false);
      if (!data) return;
      if (data.success) {
        showToast('📤 ' + data.message, 'success');
        issueForm.reset();
        loadDashboard();
      } else {
        showToast('❌ ' + data.message, 'error');
      }
    });
  }

  // Return Book
  const returnForm = document.getElementById('return-book-form');
  if (returnForm) {
    returnForm.addEventListener('submit', async e => {
      e.preventDefault();
      const payload = {
        book_id: document.getElementById('return-book-id').value.trim(),
      };
      const btn = returnForm.querySelector('.btn-primary');
      setLoading(btn, true);
      const data = await apiFetch('/api/books/return', { method:'POST', body:JSON.stringify(payload) });
      setLoading(btn, false);
      if (!data) return;
      if (data.success) {
        showToast('📥 ' + data.message, 'success');
        returnForm.reset();
        loadDashboard();
      } else {
        showToast('❌ ' + data.message, 'error');
      }
    });
  }

  // Search Book
  const searchForm = document.getElementById('search-form');
  if (searchForm) {
    searchForm.addEventListener('submit', async e => {
      e.preventDefault();
      const query = document.getElementById('search-query').value.trim();
      if (!query) return;
      const books = await apiFetch(`/api/books?q=${encodeURIComponent(query)}`);
      if (!books) return;
      renderSearchResults(books);
    });
  }
}

function renderSearchResults(books) {
  const container = document.getElementById('search-results');
  if (books.length === 0) {
    container.innerHTML = `
      <div style="text-align:center;padding:60px;color:var(--text-secondary)">
        <div style="font-size:3rem;margin-bottom:16px">🔍</div>
        <h3>No books found</h3>
        <p>Try a different search term</p>
      </div>`;
    return;
  }
  container.innerHTML = `<div class="results-grid">` + books.map(b => `
    <div class="book-result-card">
      <div class="book-id">ID: ${b.id}</div>
      <div class="book-title">${b.name}</div>
      <div class="book-author">by ${b.author}</div>
      <div class="book-qty">
        <span class="qty-pill" style="background:rgba(34,197,94,0.15);color:#86efac">
          ✅ ${b.available} Available
        </span>
        <span class="qty-pill" style="background:rgba(249,115,22,0.15);color:#fb923c">
          📤 ${b.issued} Issued
        </span>
      </div>
    </div>
  `).join('') + `</div>`;
}

// ============================================================
// Delete with Confirmation Modal
// ============================================================
function confirmDelete(bookId, bookName) {
  deleteTarget = bookId;
  document.getElementById('modal-book-name').textContent = bookName;
  document.getElementById('confirm-modal').style.display = 'flex';
}

function closeModal() {
  document.getElementById('confirm-modal').style.display = 'none';
  deleteTarget = null;
}

async function executeDelete() {
  if (!deleteTarget) return;
  const data = await apiFetch(`/api/books/delete/${deleteTarget}`, { method:'DELETE' });
  closeModal();
  if (!data) return;
  if (data.success) {
    showToast('🗑 ' + data.message, 'success');
    loadBooksTable();
    loadDashboard();
  } else {
    showToast('❌ ' + data.message, 'error');
  }
}

// Close modal on overlay click
document.addEventListener('DOMContentLoaded', () => {
  const overlay = document.getElementById('confirm-modal');
  if (overlay) {
    overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
  }
});

// ============================================================
// Toast Notifications
// ============================================================
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = { success:'✅', error:'❌', info:'ℹ️' };
  toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

// ============================================================
// Loading State for Buttons
// ============================================================
function setLoading(btn, isLoading) {
  if (!btn) return;
  btn.disabled = isLoading;
  btn.style.opacity = isLoading ? '0.7' : '1';
  if (isLoading) {
    btn._originalText = btn.innerHTML;
    btn.innerHTML = '⏳ Processing...';
  } else {
    btn.innerHTML = btn._originalText || btn.innerHTML;
  }
}

// ============================================================
// Typing Text Animation (for hero subtitle)
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  const el = document.getElementById('typing-subtitle');
  if (!el) return;
  const texts = [
    'Manage your library efficiently with a modern digital solution.',
    'Track books, issues, and returns in real time.',
    'Built for students, designed for the future.',
  ];
  let ti = 0, ci = 0, deleting = false;
  function type() {
    const current = texts[ti];
    el.textContent = deleting ? current.substring(0, ci--) : current.substring(0, ci++);
    if (!deleting && ci > current.length) {
      setTimeout(() => { deleting = true; }, 1800);
    } else if (deleting && ci < 0) {
      deleting = false;
      ti = (ti + 1) % texts.length;
    }
    setTimeout(type, deleting ? 30 : 55);
  }
  type();
});

// ============================================================
// Stagger animation is now handled inside showSection().
// Cards inside hidden sections are NOT pre-set to opacity:0
// to avoid them staying invisible when the section opens.
// ============================================================

