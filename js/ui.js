/* ==========================================================================
   Intelligent Study Planner — Shared UI Shell & Page Controllers
   Authors: Hamiz (41990), Bilal (42085), Ayan (41620)
   Pure ES6 JavaScript — Zero external libraries or frameworks.
   ========================================================================== */

let ISP_STATE = ispLoadState();
if (!ISP_STATE.timetable || ISP_STATE.timetable.length === 0) {
  if (ISP_STATE.topics.some(t => !t.completed)) {
    ispGenerateTimetable(ISP_STATE, 7);
  }
}

const ISP_NAV_ITEMS = [
  { group: 'Core Planner' },
  { id: 'dashboard', href: 'index.html', icon: '📊', label: 'Dashboard' },
  { id: 'subjects', href: 'subjects.html', icon: '📚', label: 'Subjects & Topics' },
  { id: 'timetable', href: 'timetable.html', icon: '🗓️', label: 'Smart Timetable' },
  { id: 'progress', href: 'progress.html', icon: '📈', label: 'Progress & Charts' },
  { group: 'Planning Tools' },
  { id: 'exams', href: 'exams.html', icon: '⏳', label: 'Exam Countdowns' },
  { id: 'priorities', href: 'priorities.html', icon: '🎯', label: 'Priority Matrix' },
  { id: 'focus', href: 'focus.html', icon: '⏱️', label: 'Focus Timer & Log' },
  { id: 'calendar', href: 'calendar.html', icon: '📅', label: 'Monthly Calendar' },
  { group: 'System & Docs' },
  { id: 'settings', href: 'settings.html', icon: '⚙️', label: 'Settings & Data' },
  { id: 'algorithm', href: 'algorithm.html', icon: '🧮', label: 'Algorithm Lab' },
  { id: 'testing', href: 'testing.html', icon: '🧪', label: 'Testing & QA' },
  { id: 'about', href: 'about.html', icon: 'ℹ️', label: 'Help & About' }
];

/* Toast Notifications */
function ispToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    setTimeout(() => el.remove(), 220);
  }, 3000);
}

/* Custom In-Page Confirm Modal (no native confirm/alert) */
function ispConfirm(title, bodyText, confirmLabel = 'Confirm', isDanger = true) {
  return new Promise(resolve => {
    let backdrop = document.getElementById('isp-confirm-modal');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'isp-confirm-modal';
      backdrop.className = 'modal-backdrop hidden';
      backdrop.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h3 id="isp-confirm-title"></h3>
          </div>
          <p id="isp-confirm-body" style="color:var(--text-muted);margin:0;"></p>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="isp-confirm-cancel">Cancel</button>
            <button type="button" class="btn btn-danger" id="isp-confirm-ok"></button>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);
    }
    backdrop.querySelector('#isp-confirm-title').textContent = title;
    backdrop.querySelector('#isp-confirm-body').textContent = bodyText;
    const okBtn = backdrop.querySelector('#isp-confirm-ok');
    okBtn.textContent = confirmLabel;
    okBtn.className = isDanger ? 'btn btn-danger' : 'btn btn-primary';
    backdrop.classList.remove('hidden');

    const cleanup = result => {
      backdrop.classList.add('hidden');
      okBtn.onclick = null;
      backdrop.querySelector('#isp-confirm-cancel').onclick = null;
      resolve(result);
    };
    okBtn.onclick = () => cleanup(true);
    backdrop.querySelector('#isp-confirm-cancel').onclick = () => cleanup(false);
  });
}

/* Apply Theme */
function ispApplyTheme(theme) {
  const mode = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', mode);
  ISP_STATE.settings.theme = mode;
  ispSaveState(ISP_STATE);
  const btn = document.getElementById('theme-toggle-btn');
  if (btn) {
    btn.innerHTML = mode === 'dark' ? '☀️ <span>Light</span>' : '🌙 <span>Dark</span>';
  }
}

function ispToggleTheme() {
  const next = ISP_STATE.settings.theme === 'dark' ? 'light' : 'dark';
  ispApplyTheme(next);
  if (typeof window._ispActiveRedraw === 'function') {
    window._ispActiveRedraw();
  }
}

/* Shared Shell Renderer */
function ispInitShell(pageId, pageTitle) {
  ispApplyTheme(ISP_STATE.settings.theme);
  const stats = ispGetSummaryStats(ISP_STATE);

  const navHtml = ISP_NAV_ITEMS.map(item => {
    if (item.group) return `<div class="nav-group-label">${item.group}</div>`;
    const active = item.id === pageId ? 'active' : '';
    const badge = item.id === 'timetable' && stats.missedCount > 0
      ? `<span class="nav-badge">${stats.missedCount}</span>` : '';
    return `<a href="${item.href}" class="nav-link ${active}" data-page="${item.id}">
      <span class="nav-icon">${item.icon}</span>
      <span>${item.label}</span>
      ${badge}
    </a>`;
  }).join('');

  const sidebar = document.getElementById('isp-sidebar');
  if (sidebar) {
    sidebar.innerHTML = `
      <a href="index.html" class="sidebar-brand">
        <div class="brand-icon">SP</div>
        <div class="brand-text">
          <strong>Study Planner</strong>
          <span>ICT Project • 12 Pages</span>
        </div>
      </a>
      <nav class="sidebar-nav" aria-label="Main Navigation">${navHtml}</nav>
      <div class="sidebar-footer">
        <div class="streak-mini">
          <span>🔥 Study Streak</span>
          <span>${stats.streak} day${stats.streak === 1 ? '' : 's'}</span>
        </div>
        <div>Hamiz • Bilal • Ayan</div>
        <div>Pure HTML5, CSS3 &amp; ES6 JS</div>
      </div>
    `;
  }

  const topbar = document.getElementById('isp-topbar');
  if (topbar) {
    const niceToday = new Date().toLocaleDateString('en-GB', {
      weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
    });
    topbar.innerHTML = `
      <div class="topbar-left">
        <button type="button" class="menu-toggle" id="mobile-menu-btn" aria-label="Toggle Menu">☰</button>
        <h1 class="page-title">${ispEscape(pageTitle)}</h1>
      </div>
      <div class="topbar-right">
        <span class="date-pill">${niceToday}</span>
        <button type="button" class="theme-toggle" id="theme-toggle-btn" aria-label="Toggle light or dark theme">
          ${ISP_STATE.settings.theme === 'dark' ? '☀️ <span>Light</span>' : '🌙 <span>Dark</span>'}
        </button>
      </div>
    `;
    document.getElementById('theme-toggle-btn').addEventListener('click', ispToggleTheme);
    document.getElementById('mobile-menu-btn').addEventListener('click', () => {
      document.getElementById('isp-sidebar').classList.toggle('open');
      document.getElementById('isp-overlay').classList.toggle('open');
    });
  }

  const overlay = document.getElementById('isp-overlay');
  if (overlay) {
    overlay.onclick = () => {
      document.getElementById('isp-sidebar').classList.remove('open');
      overlay.classList.remove('open');
    };
  }

  const footer = document.getElementById('isp-footer');
  if (footer) {
    footer.innerHTML = `
      <span><strong>Intelligent Study Planner</strong> — ICT Project (Hamiz 41990, Bilal 42085, Ayan 41620)</span>
      <span>Built with HTML5, CSS3, ES6 JS, Canvas API &amp; localStorage — Zero External Libraries</span>
    `;
  }
}

/* ==========================================================================
   PAGE 1: DASHBOARD (index.html)
   ========================================================================== */
function ispRenderDashboard() {
  const root = document.getElementById('page-root');
  if (!root) return;
  const stats = ispGetSummaryStats(ISP_STATE);
  const today = ispTodayStr();
  const todaySessions = ISP_STATE.timetable.filter(s => s.date === today);
  const rankedUrgent = ispGetRankedTopics(ISP_STATE).filter(t => !t.completed).slice(0, 5);
  const exams = ISP_STATE.subjects
    .map(s => ({ ...s, daysLeft: ispDaysUntil(s.examDate) }))
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const goalHrs = Math.max(0.5, Number(ISP_STATE.settings.dailyGoalHours) || 3);
  const goalPct = Math.min(100, Math.round((stats.todayHours / goalHrs) * 100));

  root.innerHTML = `
    <section class="hero-banner">
      <div>
        <h2>Ready to conquer your exams, ${ispEscape(ISP_STATE.settings.studentName || 'Student')}?</h2>
        <p>${stats.nearestExam
          ? `Your nearest exam is <strong>${ispEscape(stats.nearestExam.name)}</strong> in <strong>${stats.nearestExam.daysLeft} day${stats.nearestExam.daysLeft === 1 ? '' : 's'}</strong>. You have ${stats.pendingTopics} topic${stats.pendingTopics === 1 ? '' : 's'} ranked by priority.`
          : 'Add your subjects and exam dates to automatically generate a smart study timetable.'}</p>
      </div>
      <div class="hero-actions">
        <a href="subjects.html" class="btn btn-white">+ Add Subject / Topic</a>
        <a href="timetable.html" class="btn btn-outline-white">View Smart Timetable</a>
      </div>
    </section>

    <section class="grid-4">
      <div class="stat-card">
        <div>
          <div class="stat-label">Overall Progress</div>
          <div class="stat-value">${stats.completionPct}%</div>
          <div class="stat-meta">${stats.completedTopics} of ${stats.totalTopics} topics done</div>
        </div>
        <div class="stat-icon icon-purple">📈</div>
      </div>
      <div class="stat-card">
        <div>
          <div class="stat-label">Study Streak</div>
          <div class="stat-value">${stats.streak}d</div>
          <div class="stat-meta">Today: ${stats.todayHours}h / ${goalHrs}h goal</div>
        </div>
        <div class="stat-icon icon-teal">🔥</div>
      </div>
      <div class="stat-card">
        <div>
          <div class="stat-label">Nearest Exam</div>
          <div class="stat-value">${stats.nearestExam ? `${stats.nearestExam.daysLeft}d` : '—'}</div>
          <div class="stat-meta">${stats.nearestExam ? ispEscape(stats.nearestExam.code || stats.nearestExam.name) : 'No exams added'}</div>
        </div>
        <div class="stat-icon icon-red">⏳</div>
      </div>
      <div class="stat-card">
        <div>
          <div class="stat-label">Hours Logged</div>
          <div class="stat-value">${stats.loggedHours}h</div>
          <div class="stat-meta">${stats.subjectCount} active subject${stats.subjectCount === 1 ? '' : 's'}</div>
        </div>
        <div class="stat-icon icon-blue">⏱️</div>
      </div>
    </section>

    <section class="grid-2-1">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Today's Study Sessions</h3>
            <p class="card-subtitle">${todaySessions.length} session${todaySessions.length === 1 ? '' : 's'} scheduled for ${ispNiceDate(today)}</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="dash-regen-btn">↻ Regenerate Plan</button>
        </div>
        ${todaySessions.length === 0 ? `
          <div class="empty-state">
            <div class="empty-icon">🎉</div>
            <p>No sessions scheduled for today. Click <strong>Regenerate Plan</strong> or add new topics.</p>
          </div>
        ` : `<div class="session-list">
          ${todaySessions.map(s => `
            <div class="session-item ${s.status === 'done' ? 'completed' : s.status === 'missed' ? 'missed' : ''}" style="border-left-color:${ispEscape(s.subjectColor)}">
              <input type="checkbox" class="session-check" data-ses-id="${s.id}" ${s.status === 'done' ? 'checked' : ''} aria-label="Mark ${ispEscape(s.topicTitle)} complete">
              <div class="session-body">
                <div class="session-title">${ispEscape(s.topicTitle)}</div>
                <div class="session-meta">
                  <span>${ispEscape(s.subjectName)}</span>
                  <span>• ${s.duration}h</span>
                  <span>• Priority ${s.priorityScore}</span>
                  ${s.rescheduled ? '<span class="badge badge-warning">Rescheduled</span>' : ''}
                  ${s.status === 'missed' ? '<span class="badge badge-danger">Missed</span>' : ''}
                </div>
              </div>
              <a href="focus.html" class="btn btn-ghost btn-sm" title="Open Focus Timer">▶ Focus</a>
            </div>
          `).join('')}
        </div>`}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Daily Goal Ring</h3>
            <p class="card-subtitle">Live HTML5 Canvas gauge</p>
          </div>
          <a href="progress.html" class="btn btn-ghost btn-sm">Charts →</a>
        </div>
        <div class="timer-ring-wrap" style="width:200px;height:200px;">
          <canvas id="dash-goal-canvas"></canvas>
        </div>
        <p style="text-align:center;color:var(--text-muted);font-size:0.88rem;margin:0;">
          <strong>${stats.todayHours}h</strong> logged out of <strong>${goalHrs}h</strong> daily target (${goalPct}%).
        </p>
      </div>
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Top Priority Topics</h3>
            <p class="card-subtitle">Formula: (${ISP_STATE.settings.w1Urgency} × Urgency) + (${ISP_STATE.settings.w2Difficulty} × Difficulty)</p>
          </div>
          <a href="priorities.html" class="btn btn-ghost btn-sm">Matrix →</a>
        </div>
        ${rankedUrgent.length === 0 ? `<div class="empty-state"><p>All topics completed! Great job.</p></div>` : `
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Topic</th><th>Subject</th><th class="num">Diff</th><th class="num">Score</th></tr>
              </thead>
              <tbody>
                ${rankedUrgent.map(t => `
                  <tr>
                    <td><strong>${ispEscape(t.title)}</strong></td>
                    <td><span class="color-dot" style="background:${ispEscape(t.subjectColor)}"></span> ${ispEscape(t.subjectName)}</td>
                    <td class="num">${t.difficulty}/5</td>
                    <td class="num"><span class="badge ${t.tier.cls}">${t.priorityScore}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Upcoming Exam Countdowns</h3>
            <p class="card-subtitle">Sorted from nearest to farthest</p>
          </div>
          <a href="exams.html" class="btn btn-ghost btn-sm">All Exams →</a>
        </div>
        ${exams.length === 0 ? `<div class="empty-state"><p>No exams scheduled yet.</p></div>` : `
          <div class="session-list">
            ${exams.map(e => {
              const urg = ispUrgencyLabel(e.daysLeft);
              const subTopics = ISP_STATE.topics.filter(t => t.subjectId === e.id);
              const done = subTopics.filter(t => t.completed).length;
              const pct = subTopics.length ? Math.round((done / subTopics.length) * 100) : 0;
              return `
                <div class="session-item" style="border-left-color:${ispEscape(e.color)}">
                  <div class="session-body">
                    <div class="session-title" style="display:flex;justify-content:space-between;gap:8px;">
                      <span>${ispEscape(e.name)}</span>
                      <span class="badge ${urg.cls}">${e.daysLeft >= 0 ? `${e.daysLeft}d left` : 'Passed'}</span>
                    </div>
                    <div class="session-meta">
                      <span>${ispNiceDate(e.examDate)}</span>
                      <span>• ${done}/${subTopics.length} topics (${pct}%)</span>
                    </div>
                    <div class="progress-track mt-12" style="margin-top:6px;">
                      <div class="progress-fill" style="width:${pct}%;background:${ispEscape(e.color)};"></div>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    </section>
  `;

  const redraw = () => {
    const canvas = document.getElementById('dash-goal-canvas');
    ispDrawRingCanvas(canvas, stats.todayHours / goalHrs, goalPct >= 100 ? '#0d9488' : '#5b3fd6', `${goalPct}%`, 'Daily Goal');
  };
  window._ispActiveRedraw = redraw;
  redraw();

  document.getElementById('dash-regen-btn')?.addEventListener('click', () => {
    const res = ispGenerateTimetable(ISP_STATE, 7);
    ispToast(`Generated ${res.sessionsCreated} sessions` + (res.rescheduledCount ? `, rescheduled ${res.rescheduledCount} missed!` : '.'), 'success');
    ispRenderDashboard();
  });

  root.querySelectorAll('.session-check').forEach(chk => {
    chk.addEventListener('change', e => {
      const id = e.target.dataset.sesId;
      const ses = ISP_STATE.timetable.find(s => s.id === id);
      if (!ses) return;
      ses.status = e.target.checked ? 'done' : 'pending';
      if (e.target.checked) {
        ISP_STATE.studyLogs.push({
          id: ispUid('log'), date: ispTodayStr(), topicId: ses.topicId,
          subjectId: ses.subjectId, hours: ses.duration, note: `Completed scheduled session: ${ses.topicTitle}`
        });
        ispToast(`Logged ${ses.duration}h for ${ses.topicTitle}!`, 'success');
      }
      ispSaveState(ISP_STATE);
      ispRenderDashboard();
    });
  });
}

/* ==========================================================================
   PAGE 2: SUBJECTS & TOPICS MANAGER (subjects.html)
   ========================================================================== */
function ispRenderSubjects() {
  const root = document.getElementById('page-root');
  if (!root) return;

  let editingSubjectId = null;
  let editingTopicId = null;
  let selectedDiff = 3;
  let filters = { search: '', subjectId: 'all', difficulty: 'all', status: 'all', sort: 'priority' };

  function draw() {
    const ranked = ispGetRankedTopics(ISP_STATE);
    const filtered = ranked.filter(t => {
      if (filters.subjectId !== 'all' && t.subjectId !== filters.subjectId) return false;
      if (filters.difficulty !== 'all' && Number(t.difficulty) !== Number(filters.difficulty)) return false;
      if (filters.status === 'completed' && !t.completed) return false;
      if (filters.status === 'pending' && t.completed) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (!t.title.toLowerCase().includes(q) && !t.subjectName.toLowerCase().includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (filters.sort === 'difficulty') return b.difficulty - a.difficulty;
      if (filters.sort === 'exam') return a.daysLeft - b.daysLeft;
      if (filters.sort === 'name') return a.title.localeCompare(b.title);
      return b.priorityScore - a.priorityScore;
    });

    const editSub = editingSubjectId ? ispGetSubjectById(ISP_STATE, editingSubjectId) : null;
    const editTop = editingTopicId ? ispGetTopicById(ISP_STATE, editingTopicId) : null;
    if (editTop) selectedDiff = editTop.difficulty;

    root.innerHTML = `
      <div class="grid-2">
        <!-- Subject Form -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${editSub ? 'Edit Subject' : 'Add New Subject'}</h3>
            ${editSub ? `<button type="button" class="btn btn-ghost btn-sm" id="cancel-sub-edit">Cancel</button>` : ''}
          </div>
          <form id="subject-form" novalidate>
            <div class="form-grid">
              <div class="form-group">
                <label for="sub-name">Subject Name *</label>
                <input id="sub-name" class="form-control" type="text" placeholder="e.g. Data Structures" value="${ispEscape(editSub?.name || '')}">
                <span class="error-msg" id="err-sub-name"></span>
              </div>
              <div class="form-group">
                <label for="sub-code">Course Code</label>
                <input id="sub-code" class="form-control" type="text" placeholder="e.g. CS-201" value="${ispEscape(editSub?.code || '')}">
                <span class="error-msg"></span>
              </div>
              <div class="form-group">
                <label for="sub-exam">Exam Date *</label>
                <input id="sub-exam" class="form-control" type="date" min="${ispTodayStr()}" value="${ispEscape(editSub?.examDate || ispAddDays(ispTodayStr(), 10))}">
                <span class="error-msg" id="err-sub-exam"></span>
              </div>
              <div class="form-group">
                <label for="sub-color">Colour Tag</label>
                <select id="sub-color" class="form-control">
                  ${SUBJECT_COLORS.map((c, idx) => `<option value="${c}" ${(editSub?.color || SUBJECT_COLORS[ISP_STATE.subjects.length % SUBJECT_COLORS.length]) === c ? 'selected' : ''}>Palette Colour ${idx + 1}</option>`).join('')}
                </select>
                <span class="error-msg"></span>
              </div>
              <div class="form-group full">
                <label for="sub-notes">Notes (optional)</label>
                <input id="sub-notes" class="form-control" type="text" placeholder="Key chapters or exam format" value="${ispEscape(editSub?.notes || '')}">
              </div>
            </div>
            <div class="mt-12">
              <button type="submit" class="btn btn-primary">${editSub ? 'Save Subject Changes' : '+ Add Subject'}</button>
            </div>
          </form>
        </div>

        <!-- Topic Form -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${editTop ? 'Edit Topic' : 'Add New Topic'}</h3>
            ${editTop ? `<button type="button" class="btn btn-ghost btn-sm" id="cancel-top-edit">Cancel</button>` : ''}
          </div>
          <form id="topic-form" novalidate>
            <div class="form-grid">
              <div class="form-group full">
                <label for="top-title">Topic Title *</label>
                <input id="top-title" class="form-control" type="text" placeholder="e.g. Binary Search Trees" value="${ispEscape(editTop?.title || '')}">
                <span class="error-msg" id="err-top-title"></span>
              </div>
              <div class="form-group">
                <label for="top-subject">Subject *</label>
                <select id="top-subject" class="form-control">
                  <option value="">-- Select Subject --</option>
                  ${ISP_STATE.subjects.map(s => `<option value="${s.id}" ${editTop?.subjectId === s.id ? 'selected' : ''}>${ispEscape(s.name)}</option>`).join('')}
                </select>
                <span class="error-msg" id="err-top-subject"></span>
              </div>
              <div class="form-group">
                <label for="top-hours">Est. Study Hours (0.5–40) *</label>
                <input id="top-hours" class="form-control" type="number" step="0.5" min="0.5" max="40" value="${editTop?.estimatedHours || 2}">
                <span class="error-msg" id="err-top-hours"></span>
              </div>
              <div class="form-group full">
                <label>Difficulty Rating (1 = Easy, 5 = Hard)</label>
                <div class="difficulty-picker" id="diff-picker">
                  ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="diff-btn ${selectedDiff === n ? 'active' : ''}" data-diff="${n}">${n}</button>`).join('')}
                </div>
              </div>
            </div>
            <div class="mt-12">
              <button type="submit" class="btn btn-primary">${editTop ? 'Save Topic Changes' : '+ Add Topic'}</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Subjects Overview Cards -->
      <div class="card mb-24">
        <div class="card-header">
          <div>
            <h3 class="card-title">Your Subjects (${ISP_STATE.subjects.length})</h3>
            <p class="card-subtitle">Manage exam dates, notes, and progress per subject</p>
          </div>
        </div>
        ${ISP_STATE.subjects.length === 0 ? `<div class="empty-state"><p>No subjects added yet. Use the form above to add your first subject.</p></div>` : `
          <div class="grid-3 mb-0">
            ${ISP_STATE.subjects.map(s => {
              const days = ispDaysUntil(s.examDate);
              const urg = ispUrgencyLabel(days);
              const sTopics = ISP_STATE.topics.filter(t => t.subjectId === s.id);
              const done = sTopics.filter(t => t.completed).length;
              const pct = sTopics.length ? Math.round((done / sTopics.length) * 100) : 0;
              return `
                <div class="card" style="border-top:4px solid ${ispEscape(s.color)};padding:16px;">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                    <div>
                      <strong>${ispEscape(s.name)}</strong>
                      <div class="form-hint">${ispEscape(s.code || 'No code')} • Exam ${ispNiceDate(s.examDate)}</div>
                    </div>
                    <span class="badge ${urg.cls}">${days >= 0 ? `${days}d` : 'Past'}</span>
                  </div>
                  <div class="progress-track mt-12">
                    <div class="progress-fill" style="width:${pct}%;background:${ispEscape(s.color)};"></div>
                  </div>
                  <div style="display:flex;justify-content:space-between;font-size:0.8rem;color:var(--text-muted);margin-top:6px;">
                    <span>${done}/${sTopics.length} topics done</span>
                    <span>${pct}%</span>
                  </div>
                  <div style="display:flex;gap:8px;margin-top:12px;">
                    <button type="button" class="btn btn-secondary btn-sm edit-sub-btn" data-id="${s.id}">Edit</button>
                    <button type="button" class="btn btn-ghost btn-sm del-sub-btn" data-id="${s.id}" style="color:var(--danger);">Delete</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>

      <!-- Topics Search, Filter & Table -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">All Topics (${filtered.length} shown)</h3>
            <p class="card-subtitle">Search, filter by subject/difficulty/status, and sort by live priority</p>
          </div>
        </div>
        <div class="toolbar">
          <input type="search" id="f-search" class="form-control" placeholder="🔍 Search topics..." value="${ispEscape(filters.search)}">
          <select id="f-subject" class="form-control">
            <option value="all">All Subjects</option>
            ${ISP_STATE.subjects.map(s => `<option value="${s.id}" ${filters.subjectId === s.id ? 'selected' : ''}>${ispEscape(s.name)}</option>`).join('')}
          </select>
          <select id="f-diff" class="form-control">
            <option value="all">All Difficulties</option>
            ${[5, 4, 3, 2, 1].map(n => `<option value="${n}" ${String(filters.difficulty) === String(n) ? 'selected' : ''}>Difficulty ${n}</option>`).join('')}
          </select>
          <select id="f-status" class="form-control">
            <option value="all" ${filters.status === 'all' ? 'selected' : ''}>All Statuses</option>
            <option value="pending" ${filters.status === 'pending' ? 'selected' : ''}>Pending</option>
            <option value="completed" ${filters.status === 'completed' ? 'selected' : ''}>Completed</option>
          </select>
          <select id="f-sort" class="form-control">
            <option value="priority" ${filters.sort === 'priority' ? 'selected' : ''}>Sort: Priority</option>
            <option value="difficulty" ${filters.sort === 'difficulty' ? 'selected' : ''}>Sort: Difficulty</option>
            <option value="exam" ${filters.sort === 'exam' ? 'selected' : ''}>Sort: Exam Date</option>
            <option value="name" ${filters.sort === 'name' ? 'selected' : ''}>Sort: Name</option>
          </select>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th style="width:42px;">Done</th>
                <th>Topic</th>
                <th>Subject</th>
                <th class="num">Difficulty</th>
                <th class="num">Est. Hrs</th>
                <th class="num">Exam</th>
                <th class="num">Priority</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `<tr><td colspan="8" style="text-align:center;color:var(--text-subtle);padding:24px;">No matching topics found.</td></tr>` :
                filtered.map(t => `
                  <tr style="${t.completed ? 'opacity:0.65;' : ''}">
                    <td><input type="checkbox" class="session-check toggle-top-chk" data-id="${t.id}" ${t.completed ? 'checked' : ''}></td>
                    <td style="${t.completed ? 'text-decoration:line-through;' : ''}"><strong>${ispEscape(t.title)}</strong></td>
                    <td><span class="color-dot" style="background:${ispEscape(t.subjectColor)}"></span> ${ispEscape(t.subjectName)}</td>
                    <td class="num">${'★'.repeat(t.difficulty)}${'☆'.repeat(5 - t.difficulty)}</td>
                    <td class="num">${t.estimatedHours}h</td>
                    <td class="num">${t.daysLeft >= 0 ? `${t.daysLeft}d` : 'Past'}</td>
                    <td class="num">${t.completed ? '<span class="badge badge-success">Done</span>' : `<span class="badge ${t.tier.cls}">${t.priorityScore}</span>`}</td>
                    <td style="white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-sm edit-top-btn" data-id="${t.id}">Edit</button>
                      <button type="button" class="btn btn-ghost btn-sm del-top-btn" data-id="${t.id}" style="color:var(--danger);">Del</button>
                    </td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    bindEvents();
  }

  function bindEvents() {
    root.querySelectorAll('.diff-btn').forEach(b => {
      b.addEventListener('click', () => {
        selectedDiff = Number(b.dataset.diff);
        root.querySelectorAll('.diff-btn').forEach(x => x.classList.toggle('active', Number(x.dataset.diff) === selectedDiff));
      });
    });

    document.getElementById('cancel-sub-edit')?.addEventListener('click', () => { editingSubjectId = null; draw(); });
    document.getElementById('cancel-top-edit')?.addEventListener('click', () => { editingTopicId = null; draw(); });

    // Subject Submit + Validation
    document.getElementById('subject-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const name = document.getElementById('sub-name').value.trim();
      const code = document.getElementById('sub-code').value.trim();
      const examDate = document.getElementById('sub-exam').value;
      const color = document.getElementById('sub-color').value;
      const notes = document.getElementById('sub-notes').value.trim();

      let valid = true;
      document.getElementById('err-sub-name').textContent = '';
      document.getElementById('err-sub-exam').textContent = '';

      if (!name) {
        document.getElementById('err-sub-name').textContent = 'Subject name is required.';
        valid = false;
      }
      if (!examDate) {
        document.getElementById('err-sub-exam').textContent = 'Exam date is required.';
        valid = false;
      } else if (ispDaysUntil(examDate) < 0) {
        document.getElementById('err-sub-exam').textContent = 'Exam date cannot be in the past.';
        valid = false;
      }
      if (!valid) return;

      if (editingSubjectId) {
        const s = ispGetSubjectById(ISP_STATE, editingSubjectId);
        if (s) Object.assign(s, { name, code, examDate, color, notes });
        editingSubjectId = null;
        ispToast('Subject updated & timetable recalculated.', 'success');
      } else {
        ISP_STATE.subjects.push({ id: ispUid('sub'), name, code, examDate, color, notes });
        ispToast(`Added subject "${name}".`, 'success');
      }
      ispGenerateTimetable(ISP_STATE, 7);
      draw();
    });

    // Topic Submit + Validation
    document.getElementById('topic-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const title = document.getElementById('top-title').value.trim();
      const subjectId = document.getElementById('top-subject').value;
      const hours = Number(document.getElementById('top-hours').value);

      let valid = true;
      document.getElementById('err-top-title').textContent = '';
      document.getElementById('err-top-subject').textContent = '';
      document.getElementById('err-top-hours').textContent = '';

      if (!title) {
        document.getElementById('err-top-title').textContent = 'Topic title is required.';
        valid = false;
      }
      if (!subjectId) {
        document.getElementById('err-top-subject').textContent = 'Please select a subject.';
        valid = false;
      }
      if (!Number.isFinite(hours) || hours < 0.5 || hours > 40) {
        document.getElementById('err-top-hours').textContent = 'Enter study hours between 0.5 and 40.';
        valid = false;
      }
      if (!valid) return;

      if (editingTopicId) {
        const t = ispGetTopicById(ISP_STATE, editingTopicId);
        if (t) Object.assign(t, { title, subjectId, difficulty: selectedDiff, estimatedHours: hours });
        editingTopicId = null;
        ispToast('Topic updated!', 'success');
      } else {
        ISP_STATE.topics.push({
          id: ispUid('top'), title, subjectId, difficulty: selectedDiff,
          estimatedHours: hours, completed: false, notes: ''
        });
        ispToast(`Added topic "${title}".`, 'success');
      }
      ispGenerateTimetable(ISP_STATE, 7);
      draw();
    });

    root.querySelectorAll('.edit-sub-btn').forEach(b => b.addEventListener('click', () => {
      editingSubjectId = b.dataset.id; draw(); window.scrollTo({ top: 0, behavior: 'smooth' });
    }));
    root.querySelectorAll('.del-sub-btn').forEach(b => b.addEventListener('click', async () => {
      const sub = ispGetSubjectById(ISP_STATE, b.dataset.id);
      if (!sub) return;
      const ok = await ispConfirm('Delete Subject?', `Delete "${sub.name}" and all of its topics? This cannot be undone.`, 'Delete');
      if (!ok) return;
      ISP_STATE.subjects = ISP_STATE.subjects.filter(s => s.id !== sub.id);
      ISP_STATE.topics = ISP_STATE.topics.filter(t => t.subjectId !== sub.id);
      ispGenerateTimetable(ISP_STATE, 7);
      ispToast(`Deleted "${sub.name}".`, 'warning');
      draw();
    }));

    root.querySelectorAll('.edit-top-btn').forEach(b => b.addEventListener('click', () => {
      editingTopicId = b.dataset.id; draw(); window.scrollTo({ top: 0, behavior: 'smooth' });
    }));
    root.querySelectorAll('.del-top-btn').forEach(b => b.addEventListener('click', async () => {
      const top = ispGetTopicById(ISP_STATE, b.dataset.id);
      if (!top) return;
      const ok = await ispConfirm('Delete Topic?', `Remove "${top.title}" from your study plan?`, 'Delete');
      if (!ok) return;
      ISP_STATE.topics = ISP_STATE.topics.filter(t => t.id !== top.id);
      ispGenerateTimetable(ISP_STATE, 7);
      ispToast(`Deleted "${top.title}".`, 'warning');
      draw();
    }));

    root.querySelectorAll('.toggle-top-chk').forEach(chk => chk.addEventListener('change', e => {
      const top = ispGetTopicById(ISP_STATE, e.target.dataset.id);
      if (!top) return;
      top.completed = e.target.checked;
      ispGenerateTimetable(ISP_STATE, 7);
      ispToast(top.completed ? `Marked "${top.title}" complete!` : `Reopened "${top.title}".`, 'success');
      draw();
    }));

    // Filters
    document.getElementById('f-search')?.addEventListener('input', e => { filters.search = e.target.value; draw(); document.getElementById('f-search').focus(); });
    document.getElementById('f-subject')?.addEventListener('change', e => { filters.subjectId = e.target.value; draw(); });
    document.getElementById('f-diff')?.addEventListener('change', e => { filters.difficulty = e.target.value; draw(); });
    document.getElementById('f-status')?.addEventListener('change', e => { filters.status = e.target.value; draw(); });
    document.getElementById('f-sort')?.addEventListener('change', e => { filters.sort = e.target.value; draw(); });
  }

  draw();
}

/* ==========================================================================
   PAGE 3: SMART WEEKLY TIMETABLE (timetable.html)
   ========================================================================== */
function ispRenderTimetable() {
  const root = document.getElementById('page-root');
  if (!root) return;

  let lastMsg = '';

  function draw() {
    const today = ispTodayStr();
    const missedTotal = ISP_STATE.timetable.filter(s => s.status === 'missed').length;
    const days = Array.from({ length: 7 }, (_, i) => ispAddDays(today, i));

    root.innerHTML = `
      <div class="card mb-24 no-print">
        <div class="card-header">
          <div>
            <h3 class="card-title">Timetable Generator Controls</h3>
            <p class="card-subtitle">Runs the 5-step algorithm: never schedules after exam dates and moves missed sessions forward.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary" id="tt-print-btn">🖨 Print Timetable</button>
            <button type="button" class="btn btn-primary" id="tt-regen-btn">↻ Regenerate Plan</button>
          </div>
        </div>
        <div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr));">
          <div class="form-group">
            <label for="tt-daily-hrs">Hours Available / Day</label>
            <input id="tt-daily-hrs" type="number" min="0.5" max="14" step="0.5" class="form-control" value="${ISP_STATE.settings.dailyHours}">
          </div>
          <div class="form-group">
            <label for="tt-ses-len">Session Block Length</label>
            <select id="tt-ses-len" class="form-control">
              <option value="30" ${ISP_STATE.settings.sessionLength == 30 ? 'selected' : ''}>30 minutes</option>
              <option value="45" ${ISP_STATE.settings.sessionLength == 45 ? 'selected' : ''}>45 minutes</option>
              <option value="60" ${ISP_STATE.settings.sessionLength == 60 ? 'selected' : ''}>60 minutes (1 hr)</option>
              <option value="90" ${ISP_STATE.settings.sessionLength == 90 ? 'selected' : ''}>90 minutes (1.5 hr)</option>
            </select>
          </div>
          <div class="form-group">
            <label>Urgency Weight (w1): <span id="tt-w1-val">${ISP_STATE.settings.w1Urgency}</span></label>
            <input id="tt-w1" type="range" min="0" max="1" step="0.1" value="${ISP_STATE.settings.w1Urgency}" style="accent-color:var(--primary);margin-top:8px;">
          </div>
          <div class="form-group">
            <label>Difficulty Weight (w2): <span id="tt-w2-val">${ISP_STATE.settings.w2Difficulty}</span></label>
            <input id="tt-w2" type="range" min="0" max="1" step="0.1" value="${ISP_STATE.settings.w2Difficulty}" style="accent-color:var(--primary);margin-top:8px;">
          </div>
        </div>
      </div>

      ${missedTotal > 0 ? `
        <div class="alert alert-warning no-print">
          <span>⚠️</span>
          <div>You have <strong>${missedTotal} missed session${missedTotal === 1 ? '' : 's'}</strong>. Click <strong>Regenerate Plan</strong> to automatically reschedule them into upcoming available slots with priority boost!</div>
        </div>
      ` : ''}
      ${lastMsg ? `<div class="alert alert-success no-print"><span>✅</span><div>${ispEscape(lastMsg)}</div></div>` : ''}

      <div class="timetable-grid">
        ${days.map(dateStr => {
          const isToday = dateStr === today;
          const daySessions = ISP_STATE.timetable.filter(s => s.date === dateStr);
          const dayExams = ISP_STATE.subjects.filter(s => s.examDate === dateStr);
          const hrsTotal = daySessions.reduce((a, b) => a + Number(b.duration), 0);
          return `
            <div class="day-col ${isToday ? 'today' : ''}">
              <div class="day-header">
                <div class="day-name">
                  <span>${ispDayShort(dateStr)} ${isToday ? '<span class="badge badge-primary">Today</span>' : ''}</span>
                  <span style="font-size:0.75rem;color:var(--text-subtle);">${hrsTotal.toFixed(1)}h</span>
                </div>
                <div class="day-date">${ispDayMonth(dateStr)}</div>
              </div>
              ${dayExams.map(ex => `<div class="slot-exam-flag">🎓 EXAM: ${ispEscape(ex.name)}</div>`).join('')}
              ${daySessions.length === 0 ? `<div style="color:var(--text-subtle);font-size:0.8rem;text-align:center;padding:18px 4px;">No sessions</div>` :
                daySessions.map(s => `
                  <div class="slot-card ${s.status === 'done' ? 'done' : s.status === 'missed' ? 'missed' : ''}" style="border-left-color:${ispEscape(s.subjectColor)}">
                    <div class="slot-topic">${ispEscape(s.topicTitle)}</div>
                    <div class="slot-sub">${ispEscape(s.subjectName)} • ${s.duration}h • P${s.priorityScore}</div>
                    ${s.rescheduled ? `<span class="badge badge-warning" style="align-self:flex-start;font-size:0.65rem;">Rescheduled</span>` : ''}
                    <div class="slot-actions no-print">
                      <label style="display:flex;align-items:center;gap:4px;cursor:pointer;font-size:0.76rem;">
                        <input type="checkbox" class="tt-done-chk" data-id="${s.id}" ${s.status === 'done' ? 'checked' : ''}> Done
                      </label>
                      <button type="button" class="btn btn-ghost btn-sm tt-miss-btn" data-id="${s.id}" style="padding:2px 6px;font-size:0.72rem;color:${s.status === 'missed' ? 'var(--danger)' : 'var(--text-subtle)'};">
                        ${s.status === 'missed' ? 'Missed!' : 'Mark Missed'}
                      </button>
                    </div>
                  </div>
                `).join('')}
            </div>
          `;
        }).join('')}
      </div>
    `;

    document.getElementById('tt-w1').addEventListener('input', e => {
      document.getElementById('tt-w1-val').textContent = e.target.value;
      ISP_STATE.settings.w1Urgency = Number(e.target.value);
    });
    document.getElementById('tt-w2').addEventListener('input', e => {
      document.getElementById('tt-w2-val').textContent = e.target.value;
      ISP_STATE.settings.w2Difficulty = Number(e.target.value);
    });
    document.getElementById('tt-print-btn').addEventListener('click', () => window.print());
    document.getElementById('tt-regen-btn').addEventListener('click', () => {
      const hrs = Number(document.getElementById('tt-daily-hrs').value);
      if (!Number.isFinite(hrs) || hrs < 0.5 || hrs > 14) {
        ispToast('Please enter daily hours between 0.5 and 14.', 'error');
        return;
      }
      ISP_STATE.settings.dailyHours = hrs;
      ISP_STATE.settings.sessionLength = Number(document.getElementById('tt-ses-len').value);
      const res = ispGenerateTimetable(ISP_STATE, 7);
      lastMsg = `Allocated ${res.sessionsCreated} sessions across 7 days` +
        (res.rescheduledCount ? ` and automatically rescheduled ${res.rescheduledCount} missed session(s)!` : '.');
      ispToast('Smart timetable regenerated!', 'success');
      draw();
    });

    root.querySelectorAll('.tt-done-chk').forEach(chk => chk.addEventListener('change', e => {
      const ses = ISP_STATE.timetable.find(s => s.id === e.target.dataset.id);
      if (!ses) return;
      ses.status = e.target.checked ? 'done' : 'pending';
      if (e.target.checked) {
        ISP_STATE.studyLogs.push({
          id: ispUid('log'), date: ses.date, topicId: ses.topicId,
          subjectId: ses.subjectId, hours: ses.duration, note: `Finished: ${ses.topicTitle}`
        });
      }
      ispSaveState(ISP_STATE);
      draw();
    }));

    root.querySelectorAll('.tt-miss-btn').forEach(btn => btn.addEventListener('click', () => {
      const ses = ISP_STATE.timetable.find(s => s.id === btn.dataset.id);
      if (!ses) return;
      ses.status = ses.status === 'missed' ? 'pending' : 'missed';
      ispSaveState(ISP_STATE);
      ispToast(ses.status === 'missed' ? 'Marked missed — regenerate plan to reschedule.' : 'Restored to pending.', 'warning');
      draw();
    }));
  }

  draw();
}

/* ==========================================================================
   PAGE 4: PROGRESS & ANALYTICS — HTML5 CANVAS CHARTS (progress.html)
   ========================================================================== */
function ispRenderProgress() {
  const root = document.getElementById('page-root');
  if (!root) return;
  const stats = ispGetSummaryStats(ISP_STATE);
  const ranked = ispGetRankedTopics(ISP_STATE);

  root.innerHTML = `
    <div class="alert alert-info">
      <span>🎨</span>
      <div>Every chart below is <strong>drawn by hand using the HTML5 Canvas 2D API</strong> — zero external charting libraries! Hover over any bar or doughnut slice for live interactive details.</div>
    </div>

    <div class="grid-4">
      <div class="stat-card"><div><div class="stat-label">Completion Rate</div><div class="stat-value">${stats.completionPct}%</div><div class="stat-meta">${stats.completedTopics}/${stats.totalTopics} topics</div></div><div class="stat-icon icon-purple">🎯</div></div>
      <div class="stat-card"><div><div class="stat-label">Est. Hours Done</div><div class="stat-value">${stats.completedHours}h</div><div class="stat-meta">of ${stats.totalEstHours}h planned</div></div><div class="stat-icon icon-teal">✅</div></div>
      <div class="stat-card"><div><div class="stat-label">Logged Study</div><div class="stat-value">${stats.loggedHours}h</div><div class="stat-meta">${ISP_STATE.studyLogs.length} study entries</div></div><div class="stat-icon icon-blue">📚</div></div>
      <div class="stat-card"><div><div class="stat-label">Current Streak</div><div class="stat-value">${stats.streak}d</div><div class="stat-meta">Goal: ${ISP_STATE.settings.dailyGoalHours}h/day</div></div><div class="stat-icon icon-amber">🔥</div></div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div><h3 class="card-title">Overall Progress (Doughnut Chart)</h3><p class="card-subtitle">Completed vs. Pending vs. Missed</p></div>
        </div>
        <div class="chart-box"><canvas id="chart-doughnut"></canvas></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div><h3 class="card-title">Completion % per Subject</h3><p class="card-subtitle">Colour-coded by subject tag</p></div>
        </div>
        <div class="chart-box"><canvas id="chart-subjects"></canvas></div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div><h3 class="card-title">Hours Studied per Day (Last 7 Days)</h3><p class="card-subtitle">Compared against your daily goal line</p></div>
        </div>
        <div class="chart-box"><canvas id="chart-daily"></canvas></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div><h3 class="card-title">Topics by Priority Tier</h3><p class="card-subtitle">Pending workload breakdown</p></div>
        </div>
        <div class="chart-box"><canvas id="chart-tiers"></canvas></div>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h3 class="card-title">Subject-by-Subject Breakdown</h3></div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Subject</th><th class="num">Total</th><th class="num">Done</th><th class="num">Pending</th><th class="num">Exam In</th><th class="num">Completion</th></tr>
          </thead>
          <tbody>
            ${ISP_STATE.subjects.length === 0 ? `<tr><td colspan="6" style="text-align:center;color:var(--text-subtle);">No subjects yet.</td></tr>` :
              ISP_STATE.subjects.map(s => {
                const list = ISP_STATE.topics.filter(t => t.subjectId === s.id);
                const done = list.filter(t => t.completed).length;
                const pct = list.length ? Math.round((done / list.length) * 100) : 0;
                const days = ispDaysUntil(s.examDate);
                return `
                  <tr>
                    <td><span class="color-dot" style="background:${ispEscape(s.color)}"></span> <strong>${ispEscape(s.name)}</strong></td>
                    <td class="num">${list.length}</td>
                    <td class="num">${done}</td>
                    <td class="num">${list.length - done}</td>
                    <td class="num">${days >= 0 ? `${days}d` : 'Past'}</td>
                    <td class="num"><strong>${pct}%</strong></td>
                  </tr>
                `;
              }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  const redraw = () => {
    // 1. Doughnut
    ispDrawDoughnutChart(
      document.getElementById('chart-doughnut'),
      [
        { label: 'Completed', value: stats.completedTopics, color: '#0d9488' },
        { label: 'Pending', value: stats.pendingTopics, color: '#5b3fd6' },
        { label: 'Missed Slots', value: stats.missedCount, color: '#dc2626' }
      ],
      `${stats.completionPct}%`,
      'Done'
    );

    // 2. Subject Bar Chart
    const subBars = ISP_STATE.subjects.map(s => {
      const list = ISP_STATE.topics.filter(t => t.subjectId === s.id);
      const done = list.filter(t => t.completed).length;
      const pct = list.length ? Math.round((done / list.length) * 100) : 0;
      return { label: s.code || s.name, fullLabel: s.name, value: pct, color: s.color, detail: `${done} of ${list.length} topics (${pct}%)` };
    });
    ispDrawBarChart(document.getElementById('chart-subjects'), subBars, { maxVal: 100, unit: '%' });

    // 3. Last 7 Days Study Hours
    const today = ispTodayStr();
    const dailyBars = Array.from({ length: 7 }, (_, i) => {
      const d = ispAddDays(today, i - 6);
      const hrs = Number(ispHoursStudiedOn(ISP_STATE, d).toFixed(1));
      return { label: ispDayShort(d), fullLabel: ispNiceDate(d), value: hrs, color: hrs >= ISP_STATE.settings.dailyGoalHours ? '#0d9488' : '#5b3fd6', detail: `${hrs} hours studied` };
    });
    ispDrawBarChart(document.getElementById('chart-daily'), dailyBars, { unit: 'h', goalLine: Number(ISP_STATE.settings.dailyGoalHours) || 3 });

    // 4. Priority Tiers
    const pending = ranked.filter(t => !t.completed);
    const tierBars = [
      { label: 'Critical', fullLabel: 'Critical (≥7.5)', value: pending.filter(t => t.priorityScore >= 7.5).length, color: '#dc2626' },
      { label: 'High', fullLabel: 'High (5.5–7.4)', value: pending.filter(t => t.priorityScore >= 5.5 && t.priorityScore < 7.5).length, color: '#d97706' },
      { label: 'Medium', fullLabel: 'Medium (3.5–5.4)', value: pending.filter(t => t.priorityScore >= 3.5 && t.priorityScore < 5.5).length, color: '#2563eb' },
      { label: 'Low', fullLabel: 'Low (<3.5)', value: pending.filter(t => t.priorityScore < 3.5).length, color: '#0d9488' }
    ];
    ispDrawBarChart(document.getElementById('chart-tiers'), tierBars, { unit: '' });
  };

  window._ispActiveRedraw = redraw;
  window.addEventListener('resize', redraw);
  redraw();
}

/* ==========================================================================
   PAGE 5: EXAM COUNTDOWNS & READINESS (exams.html)
   ========================================================================== */
function ispRenderExams() {
  const root = document.getElementById('page-root');
  if (!root) return;
  const exams = ISP_STATE.subjects
    .map(s => {
      const daysLeft = ispDaysUntil(s.examDate);
      const topics = ISP_STATE.topics.filter(t => t.subjectId === s.id);
      const totalWeight = topics.reduce((sum, t) => sum + t.difficulty, 0);
      const doneWeight = topics.filter(t => t.completed).reduce((sum, t) => sum + t.difficulty, 0);
      const readiness = totalWeight > 0 ? Math.round((doneWeight / totalWeight) * 100) : 0;
      const hrsLeft = topics.filter(t => !t.completed).reduce((sum, t) => sum + Number(t.estimatedHours), 0);
      const capBeforeExam = Math.max(0, daysLeft) * Number(ISP_STATE.settings.dailyHours);
      const overloaded = daysLeft >= 0 && hrsLeft > capBeforeExam;
      return { ...s, daysLeft, topics, readiness, hrsLeft: Number(hrsLeft.toFixed(1)), overloaded };
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);

  root.innerHTML = `
    <div class="grid-2">
      ${exams.length === 0 ? `<div class="card"><div class="empty-state"><p>No exams configured yet. Add subjects on the Subjects page.</p></div></div>` :
        exams.map(e => {
          const urg = ispUrgencyLabel(e.daysLeft);
          return `
            <div class="card" style="border-left:5px solid ${ispEscape(e.color)};">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                <div>
                  <div class="form-hint">${ispEscape(e.code || 'EXAM')} • ${ispNiceDate(e.examDate)}</div>
                  <h3 style="margin:2px 0 6px;">${ispEscape(e.name)}</h3>
                </div>
                <div style="text-align:right;">
                  <div style="font-size:2rem;font-weight:800;color:${e.daysLeft <= 3 ? 'var(--danger)' : 'var(--primary)'};line-height:1;">
                    ${e.daysLeft >= 0 ? e.daysLeft : 0}
                  </div>
                  <div class="form-hint">day${e.daysLeft === 1 ? '' : 's'} left</div>
                </div>
              </div>
              <span class="badge ${urg.cls}">${urg.label}</span>
              ${e.overloaded ? `<span class="badge badge-danger" style="margin-left:6px;">⚠ Heavy Load</span>` : ''}
              <div style="margin-top:14px;">
                <div style="display:flex;justify-content:space-between;font-size:0.84rem;margin-bottom:5px;">
                  <span>Difficulty-Weighted Readiness</span>
                  <strong>${e.readiness}%</strong>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${e.readiness}%;background:${ispEscape(e.color)};"></div>
                </div>
              </div>
              <div class="form-hint mt-12">
                Remaining est. study: <strong>${e.hrsLeft}h</strong> • Topics left: <strong>${e.topics.filter(t => !t.completed).length}</strong>
                ${e.notes ? `<br>${ispEscape(e.notes)}` : ''}
              </div>
            </div>
          `;
        }).join('')}
    </div>
  `;
}

/* ==========================================================================
   PAGE 6: PRIORITY MATRIX & FORMULA LAB (priorities.html)
   ========================================================================== */
function ispRenderPriorities() {
  const root = document.getElementById('page-root');
  if (!root) return;

  let w1 = Number(ISP_STATE.settings.w1Urgency);
  let w2 = Number(ISP_STATE.settings.w2Difficulty);

  function draw() {
    const ranked = ispGetRankedTopics(ISP_STATE, w1, w2);
    const total = (w1 + w2) || 1;
    const nw1 = (w1 / total).toFixed(2);
    const nw2 = (w2 / total).toFixed(2);

    root.innerHTML = `
      <div class="card mb-24">
        <div class="card-header">
          <div>
            <h3 class="card-title">Live Priority Formula Weights</h3>
            <p class="card-subtitle">Slide w1 and w2 to test how rankings shift between exam urgency and topic difficulty.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="pm-save-weights">Save Weights to Settings</button>
        </div>
        <div class="formula-box">
          Priority = (${nw1} × Urgency) + (${nw2} × (Difficulty × 2))
        </div>
        <div class="grid-2 mb-0">
          <div class="form-group">
            <label>Urgency Weight (w1)</label>
            <div class="range-row">
              <input type="range" id="pm-w1" min="0" max="1" step="0.05" value="${w1}">
              <span class="range-val">${w1.toFixed(2)}</span>
            </div>
          </div>
          <div class="form-group">
            <label>Difficulty Weight (w2)</label>
            <div class="range-row">
              <input type="range" id="pm-w2" min="0" max="1" step="0.05" value="${w2}">
              <span class="range-val">${w2.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="card mb-24">
        <div class="card-header">
          <div><h3 class="card-title">Urgency vs. Difficulty Matrix (HTML5 Canvas)</h3><p class="card-subtitle">Bubble size = estimated hours. Hover any bubble for exact scores.</p></div>
        </div>
        <div class="chart-box" style="height:330px;"><canvas id="pm-matrix-canvas"></canvas></div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Full Ranked Topic Queue</h3></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>#</th><th>Topic</th><th>Subject</th><th class="num">Days Left</th><th class="num">Urgency</th><th class="num">Diff</th><th class="num">Score</th><th>Tier</th></tr>
            </thead>
            <tbody>
              ${ranked.map((t, i) => `
                <tr style="${t.completed ? 'opacity:0.55;' : ''}">
                  <td>${i + 1}</td>
                  <td><strong>${ispEscape(t.title)}</strong></td>
                  <td><span class="color-dot" style="background:${ispEscape(t.subjectColor)}"></span> ${ispEscape(t.subjectName)}</td>
                  <td class="num">${t.daysLeft >= 0 ? `${t.daysLeft}d` : 'Past'}</td>
                  <td class="num">${t.urgency}/10</td>
                  <td class="num">${t.difficulty}/5</td>
                  <td class="num"><strong>${t.completed ? '—' : t.priorityScore}</strong></td>
                  <td>${t.completed ? '<span class="badge badge-success">Done</span>' : `<span class="badge ${t.tier.cls}">${t.tier.label}</span>`}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const redraw = () => ispDrawPriorityMatrix(document.getElementById('pm-matrix-canvas'), ranked);
    window._ispActiveRedraw = redraw;
    redraw();

    document.getElementById('pm-w1').addEventListener('input', e => { w1 = Number(e.target.value); draw(); });
    document.getElementById('pm-w2').addEventListener('input', e => { w2 = Number(e.target.value); draw(); });
    document.getElementById('pm-save-weights').addEventListener('click', () => {
      ISP_STATE.settings.w1Urgency = w1;
      ISP_STATE.settings.w2Difficulty = w2;
      ispGenerateTimetable(ISP_STATE, 7);
      ispToast('Saved priority weights & updated timetable!', 'success');
    });
  }

  draw();
}

/* ==========================================================================
   PAGE 7: FOCUS TIMER & STUDY LOG (focus.html)
   ========================================================================== */
function ispRenderFocus() {
  const root = document.getElementById('page-root');
  if (!root) return;

  let totalSec = 25 * 60;
  let remainSec = totalSec;
  let timerId = null;

  function formatMMSS(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function drawLogs() {
    const tbody = document.getElementById('focus-log-body');
    if (!tbody) return;
    const logs = [...ISP_STATE.studyLogs].reverse();
    tbody.innerHTML = logs.length === 0
      ? `<tr><td colspan="5" style="text-align:center;color:var(--text-subtle);">No study sessions logged yet.</td></tr>`
      : logs.map(l => {
          const sub = ispGetSubjectById(ISP_STATE, l.subjectId);
          const top = ispGetTopicById(ISP_STATE, l.topicId);
          return `
            <tr>
              <td>${ispNiceDate(l.date)}</td>
              <td>${sub ? `<span class="color-dot" style="background:${ispEscape(sub.color)}"></span> ${ispEscape(sub.name)}` : 'General'}</td>
              <td>${top ? ispEscape(top.title) : '—'}</td>
              <td class="num"><strong>${l.hours}h</strong></td>
              <td><button type="button" class="btn btn-ghost btn-sm del-log-btn" data-id="${l.id}" style="color:var(--danger);">Del</button></td>
            </tr>
          `;
        }).join('');
    tbody.querySelectorAll('.del-log-btn').forEach(b => b.addEventListener('click', () => {
      ISP_STATE.studyLogs = ISP_STATE.studyLogs.filter(x => x.id !== b.dataset.id);
      ispSaveState(ISP_STATE);
      ispToast('Removed study log entry.', 'warning');
      drawLogs();
    }));
  }

  function drawRing() {
    const canvas = document.getElementById('focus-ring-canvas');
    const ratio = totalSec > 0 ? remainSec / totalSec : 0;
    ispDrawRingCanvas(canvas, ratio, timerId ? '#0d9488' : '#5b3fd6', formatMMSS(remainSec), timerId ? 'Focusing...' : 'Ready');
  }

  root.innerHTML = `
    <div class="grid-2">
      <div class="card timer-display">
        <div class="card-header" style="justify-content:center;">
          <h3 class="card-title">Pomodoro Focus Timer</h3>
        </div>
        <div class="form-group" style="max-width:340px;margin:0 auto 14px;text-align:left;">
          <label for="focus-topic">Studying Topic</label>
          <select id="focus-topic" class="form-control">
            ${ISP_STATE.topics.map(t => `<option value="${t.id}">${ispEscape(t.title)}</option>`).join('')}
          </select>
        </div>
        <div class="timer-ring-wrap"><canvas id="focus-ring-canvas"></canvas></div>
        <div style="display:flex;justify-content:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm preset-btn" data-min="25">25m Classic</button>
          <button type="button" class="btn btn-secondary btn-sm preset-btn" data-min="50">50m Deep</button>
          <button type="button" class="btn btn-secondary btn-sm preset-btn" data-min="15">15m Sprint</button>
        </div>
        <div class="timer-controls">
          <button type="button" class="btn btn-primary btn-lg" id="focus-start-btn">▶ Start</button>
          <button type="button" class="btn btn-secondary btn-lg" id="focus-reset-btn">↺ Reset</button>
          <button type="button" class="btn btn-success btn-lg" id="focus-complete-btn">✓ Log Session</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Quick Manual Study Log</h3></div>
        <form id="manual-log-form" novalidate>
          <div class="form-grid">
            <div class="form-group full">
              <label for="ml-topic">Topic</label>
              <select id="ml-topic" class="form-control">
                ${ISP_STATE.topics.map(t => `<option value="${t.id}">${ispEscape(t.title)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label for="ml-date">Date</label>
              <input id="ml-date" type="date" class="form-control" max="${ispTodayStr()}" value="${ispTodayStr()}">
            </div>
            <div class="form-group">
              <label for="ml-hours">Hours Studied (0.25–12)</label>
              <input id="ml-hours" type="number" step="0.25" min="0.25" max="12" class="form-control" value="1">
            </div>
            <div class="form-group full">
              <label for="ml-note">Session Note</label>
              <input id="ml-note" type="text" class="form-control" placeholder="e.g. Solved past paper questions">
            </div>
          </div>
          <button type="submit" class="btn btn-primary mt-12">+ Add Study Log</button>
        </form>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h3 class="card-title">Study Session History</h3></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Date</th><th>Subject</th><th>Topic</th><th class="num">Hours</th><th>Action</th></tr></thead>
          <tbody id="focus-log-body"></tbody>
        </table>
      </div>
    </div>
  `;

  window._ispActiveRedraw = drawRing;
  drawRing();
  drawLogs();

  root.querySelectorAll('.preset-btn').forEach(b => b.addEventListener('click', () => {
    clearInterval(timerId); timerId = null;
    totalSec = Number(b.dataset.min) * 60;
    remainSec = totalSec;
    document.getElementById('focus-start-btn').textContent = '▶ Start';
    drawRing();
  }));

  document.getElementById('focus-start-btn').addEventListener('click', e => {
    if (timerId) {
      clearInterval(timerId); timerId = null;
      e.target.textContent = '▶ Resume';
      drawRing();
    } else {
      e.target.textContent = '⏸ Pause';
      timerId = setInterval(() => {
        if (remainSec > 0) {
          remainSec--;
          drawRing();
        } else {
          clearInterval(timerId); timerId = null;
          e.target.textContent = '▶ Start';
          ispToast('Focus session finished! Click "Log Session" to save hours.', 'success');
          drawRing();
        }
      }, 1000);
      drawRing();
    }
  });

  document.getElementById('focus-reset-btn').addEventListener('click', () => {
    clearInterval(timerId); timerId = null;
    remainSec = totalSec;
    document.getElementById('focus-start-btn').textContent = '▶ Start';
    drawRing();
  });

  document.getElementById('focus-complete-btn').addEventListener('click', () => {
    const topicId = document.getElementById('focus-topic').value;
    const topic = ispGetTopicById(ISP_STATE, topicId);
    const hrs = Math.max(0.25, Number((totalSec / 3600).toFixed(2)));
    ISP_STATE.studyLogs.push({
      id: ispUid('log'), date: ispTodayStr(), topicId,
      subjectId: topic ? topic.subjectId : '', hours: hrs, note: 'Logged from Focus Timer'
    });
    ispSaveState(ISP_STATE);
    ispToast(`Logged ${hrs}h towards your daily goal!`, 'success');
    drawLogs();
  });

  document.getElementById('manual-log-form').addEventListener('submit', e => {
    e.preventDefault();
    const topicId = document.getElementById('ml-topic').value;
    const topic = ispGetTopicById(ISP_STATE, topicId);
    const date = document.getElementById('ml-date').value || ispTodayStr();
    const hours = Number(document.getElementById('ml-hours').value);
    if (!Number.isFinite(hours) || hours < 0.25 || hours > 12) {
      ispToast('Hours must be between 0.25 and 12.', 'error'); return;
    }
    ISP_STATE.studyLogs.push({
      id: ispUid('log'), date, topicId,
      subjectId: topic ? topic.subjectId : '', hours,
      note: document.getElementById('ml-note').value.trim()
    });
    ispSaveState(ISP_STATE);
    ispToast(`Saved ${hours}h study entry!`, 'success');
    e.target.reset();
    document.getElementById('ml-date').value = ispTodayStr();
    document.getElementById('ml-hours').value = '1';
    drawLogs();
  });
}

/* ==========================================================================
   PAGE 8: MONTHLY STUDY CALENDAR (calendar.html)
   ========================================================================== */
function ispRenderCalendar() {
  const root = document.getElementById('page-root');
  if (!root) return;
  let viewDate = new Date();
  let selectedDate = ispTodayStr();

  function draw() {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const monthName = viewDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay();
    const gridStart = new Date(year, month, 1 - startWeekday);
    const today = ispTodayStr();

    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      const dStr = ispFormatDate(d);
      const isOther = d.getMonth() !== month;
      const exams = ISP_STATE.subjects.filter(s => s.examDate === dStr);
      const sessions = ISP_STATE.timetable.filter(s => s.date === dStr);
      const hrs = ispHoursStudiedOn(ISP_STATE, dStr);
      cells.push({ d, dStr, isOther, exams, sessions, hrs });
    }

    const selExams = ISP_STATE.subjects.filter(s => s.examDate === selectedDate);
    const selSessions = ISP_STATE.timetable.filter(s => s.date === selectedDate);
    const selHrs = ispHoursStudiedOn(ISP_STATE, selectedDate);

    root.innerHTML = `
      <div class="grid-2-1">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${monthName}</h3>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-secondary btn-sm" id="cal-prev">← Prev</button>
              <button type="button" class="btn btn-secondary btn-sm" id="cal-today">Today</button>
              <button type="button" class="btn btn-secondary btn-sm" id="cal-next">Next →</button>
            </div>
          </div>
          <div class="calendar-grid">
            ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(w => `<div class="cal-weekday">${w}</div>`).join('')}
            ${cells.map(c => `
              <div class="cal-cell ${c.isOther ? 'other-month' : ''} ${c.dStr === today ? 'today' : ''} ${c.dStr === selectedDate ? 'selected' : ''}" data-date="${c.dStr}">
                <div class="cal-day-num">
                  <span>${c.d.getDate()}</span>
                  ${c.hrs > 0 ? `<span style="color:var(--secondary);font-size:0.7rem;">●</span>` : ''}
                </div>
                ${c.exams.map(ex => `<div class="cal-pill exam">🎓 ${ispEscape(ex.code || ex.name)}</div>`).join('')}
                ${c.sessions.slice(0, 2).map(s => `<div class="cal-pill ${s.status === 'done' ? 'done' : 'session'}">${ispEscape(s.topicTitle)}</div>`).join('')}
                ${c.sessions.length > 2 ? `<div class="form-hint">+${c.sessions.length - 2} more</div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div><h3 class="card-title">${ispNiceDate(selectedDate)}</h3><p class="card-subtitle">${selHrs.toFixed(1)}h logged on this day</p></div>
          </div>
          ${selExams.length ? `<h4 style="margin:0 0 8px;color:var(--danger);">Exams</h4>` +
            selExams.map(e => `<div class="slot-exam-flag mb-12">🎓 ${ispEscape(e.name)}</div>`).join('') : ''}
          <h4 style="margin:10px 0 8px;">Scheduled Sessions (${selSessions.length})</h4>
          ${selSessions.length === 0 ? `<p class="form-hint">No sessions scheduled for this date.</p>` : `
            <div class="session-list">
              ${selSessions.map(s => `
                <div class="session-item ${s.status === 'done' ? 'completed' : ''}" style="border-left-color:${ispEscape(s.subjectColor)};">
                  <div class="session-body">
                    <div class="session-title">${ispEscape(s.topicTitle)}</div>
                    <div class="session-meta">${ispEscape(s.subjectName)} • ${s.duration}h • ${s.status}</div>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;

    document.getElementById('cal-prev').addEventListener('click', () => { viewDate.setMonth(viewDate.getMonth() - 1); draw(); });
    document.getElementById('cal-next').addEventListener('click', () => { viewDate.setMonth(viewDate.getMonth() + 1); draw(); });
    document.getElementById('cal-today').addEventListener('click', () => { viewDate = new Date(); selectedDate = ispTodayStr(); draw(); });
    root.querySelectorAll('.cal-cell').forEach(cell => cell.addEventListener('click', () => {
      selectedDate = cell.dataset.date; draw();
    }));
  }

  draw();
}

/* ==========================================================================
   PAGE 9: SETTINGS & DATA MANAGEMENT (settings.html)
   ========================================================================== */
function ispRenderSettings() {
  const root = document.getElementById('page-root');
  if (!root) return;
  const kb = (ispGetStorageBytes() / 1024).toFixed(2);
  const pct = Math.min(100, Math.max(1, (ispGetStorageBytes() / (5 * 1024 * 1024)) * 100));

  root.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="card-header"><h3 class="card-title">Planner Preferences</h3></div>
        <form id="settings-form">
          <div class="form-grid">
            <div class="form-group full">
              <label for="st-name">Student Name</label>
              <input id="st-name" class="form-control" type="text" value="${ispEscape(ISP_STATE.settings.studentName)}">
            </div>
            <div class="form-group">
              <label for="st-daily">Daily Available Hours</label>
              <input id="st-daily" class="form-control" type="number" step="0.5" min="0.5" max="14" value="${ISP_STATE.settings.dailyHours}">
            </div>
            <div class="form-group">
              <label for="st-goal">Daily Study Goal (hrs)</label>
              <input id="st-goal" class="form-control" type="number" step="0.5" min="0.5" max="12" value="${ISP_STATE.settings.dailyGoalHours}">
            </div>
            <div class="form-group">
              <label for="st-w1">Default Urgency Weight (w1)</label>
              <input id="st-w1" class="form-control" type="number" step="0.05" min="0" max="1" value="${ISP_STATE.settings.w1Urgency}">
            </div>
            <div class="form-group">
              <label for="st-w2">Default Difficulty Weight (w2)</label>
              <input id="st-w2" class="form-control" type="number" step="0.05" min="0" max="1" value="${ISP_STATE.settings.w2Difficulty}">
            </div>
          </div>
          <div class="mt-16" style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="submit" class="btn btn-primary">Save Preferences</button>
            <button type="button" class="btn btn-secondary" id="st-theme-btn">Switch to ${ISP_STATE.settings.theme === 'dark' ? 'Light' : 'Dark'} Theme</button>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Browser localStorage &amp; Backup</h3></div>
        <p class="form-hint" style="margin-top:0;">All subjects, topics, timetable sessions, and progress charts are stored locally in your browser via the <code>localStorage</code> API — no server required.</p>
        <div class="mb-16">
          <div style="display:flex;justify-content:space-between;font-size:0.84rem;margin-bottom:5px;">
            <span>Storage Used</span><strong>${kb} KB / ~5,120 KB</strong>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:var(--primary);"></div></div>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button type="button" class="btn btn-secondary" id="st-export-btn">⬇ Export Backup (.json)</button>
          <label class="btn btn-secondary" style="cursor:pointer;">
            ⬆ Import Backup (.json)
            <input type="file" id="st-import-file" accept=".json" style="display:none;">
          </label>
          <button type="button" class="btn btn-secondary" id="st-demo-btn">✨ Load Demo Dataset</button>
          <button type="button" class="btn btn-danger" id="st-reset-btn">🗑 Reset All Data</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('settings-form').addEventListener('submit', e => {
    e.preventDefault();
    ISP_STATE.settings.studentName = document.getElementById('st-name').value.trim() || 'Student';
    ISP_STATE.settings.dailyHours = Math.max(0.5, Number(document.getElementById('st-daily').value) || 4);
    ISP_STATE.settings.dailyGoalHours = Math.max(0.5, Number(document.getElementById('st-goal').value) || 3);
    ISP_STATE.settings.w1Urgency = Number(document.getElementById('st-w1').value);
    ISP_STATE.settings.w2Difficulty = Number(document.getElementById('st-w2').value);
    ispGenerateTimetable(ISP_STATE, 7);
    ispToast('Settings saved & timetable updated!', 'success');
  });

  document.getElementById('st-theme-btn').addEventListener('click', () => {
    ispToggleTheme();
    ispRenderSettings();
  });

  document.getElementById('st-export-btn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(ISP_STATE, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `study-planner-backup-${ispTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    ispToast('Exported JSON backup.', 'success');
  });

  document.getElementById('st-import-file').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!Array.isArray(parsed.subjects) || !Array.isArray(parsed.topics)) throw new Error('Invalid format');
        ISP_STATE = parsed;
        ispSaveState(ISP_STATE);
        ispToast('Backup imported successfully!', 'success');
        ispRenderSettings();
      } catch {
        ispToast('Invalid JSON backup file.', 'error');
      }
    };
    reader.readAsText(file);
  });

  document.getElementById('st-demo-btn').addEventListener('click', async () => {
    const ok = await ispConfirm('Load Demo Dataset?', 'This replaces current data with realistic sample subjects, topics, and 7-day study logs.', 'Load Demo', false);
    if (!ok) return;
    ISP_STATE = ispCreateSeedState();
    ispGenerateTimetable(ISP_STATE, 7);
    ispToast('Loaded A* Demo Dataset!', 'success');
    ispRenderSettings();
  });

  document.getElementById('st-reset-btn').addEventListener('click', async () => {
    const ok = await ispConfirm('Reset All Data?', 'Every subject, topic, timetable session, and study log in localStorage will be permanently erased.', 'Reset Everything', true);
    if (!ok) return;
    ISP_STATE = ispCreateEmptyState();
    ispSaveState(ISP_STATE);
    ispToast('All data cleared from localStorage.', 'warning');
    ispRenderSettings();
  });
}

/* ==========================================================================
   PAGE 10: ALGORITHM WALKTHROUGH & SIMULATOR (algorithm.html)
   ========================================================================== */
function ispRenderAlgorithm() {
  const root = document.getElementById('page-root');
  if (!root) return;

  root.innerHTML = `
    <div class="card mb-24">
      <div class="card-header">
        <div>
          <h3 class="card-title">The 5-Step Priority &amp; Scheduling Algorithm</h3>
          <p class="card-subtitle">Core technical contribution from Proposal Section 8.3 (Lead Developer: Hamiz, ID: 41990)</p>
        </div>
      </div>
      <div class="formula-box">Priority = (w1 × Urgency) + (w2 × (Difficulty × 2))</div>
      <div class="step-card"><div class="step-num">1</div><div><strong>Calculate Urgency (0–10):</strong> Measure days remaining until the subject's exam date. Fewer days remaining produces a higher urgency value (≤0 days → 10.0, ≤3 days → 8.8, ≤7 days → 6.5, >30 days → 1.0).</div></div>
      <div class="step-card"><div class="step-num">2</div><div><strong>Compute Weighted Priority Score:</strong> Normalize difficulty (1–5) onto a 2–10 scale and combine with urgency using user-adjustable weights <code>w1</code> and <code>w2</code>.</div></div>
      <div class="step-card"><div class="step-num">3</div><div><strong>Sort Incomplete Topics:</strong> Order all uncompleted topics from highest to lowest priority score, breaking ties by earliest exam date. Time complexity: <code>O(n log n)</code>.</div></div>
      <div class="step-card"><div class="step-num">4</div><div><strong>Allocate Daily Capacity:</strong> For each day in the 7-day window, fill available hours in session chunks (30–90 min), strictly enforcing <code>sessionDate &lt;= examDate</code>.</div></div>
      <div class="step-card"><div class="step-num">5</div><div><strong>Recalculate &amp; Reschedule Missed Sessions:</strong> Whenever topics are completed, edited, or marked missed, re-run Steps 1–4. Missed topics receive a <code>+0.5</code> boost so they are rescheduled immediately.</div></div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header"><h3 class="card-title">Interactive Priority Simulator</h3></div>
        <div class="form-grid">
          <div class="form-group">
            <label for="sim-days">Days Until Exam</label>
            <input id="sim-days" type="number" class="form-control" min="0" max="60" value="4">
          </div>
          <div class="form-group">
            <label for="sim-diff">Topic Difficulty (1–5)</label>
            <input id="sim-diff" type="number" class="form-control" min="1" max="5" value="5">
          </div>
          <div class="form-group">
            <label for="sim-w1">Urgency Weight (w1)</label>
            <input id="sim-w1" type="number" class="form-control" step="0.1" min="0" max="1" value="0.6">
          </div>
          <div class="form-group">
            <label for="sim-w2">Difficulty Weight (w2)</label>
            <input id="sim-w2" type="number" class="form-control" step="0.1" min="0" max="1" value="0.4">
          </div>
        </div>
        <div id="sim-output" class="mt-16"></div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Pseudocode (Viva Reference)</h3></div>
        <pre class="code-block">FUNCTION generateTimetable(topics, dailyHours, w1, w2):
  missedIds = ids of sessions where status == "missed"
  FOR EACH topic in incomplete topics:
    daysLeft = examDate(topic) - TODAY
    urgency  = mapDaysToUrgency(daysLeft)
    priority = (w1 * urgency) + (w2 * topic.difficulty * 2)
    IF topic.id IN missedIds: priority += 0.5

  SORT topics DESC by priority, ASC by daysLeft

  FOR day = 0 TO 6:
    capacity = dailyHours - completedHoursOn(day)
    WHILE capacity >= 0.5:
      t = first topic with remainingHours >= 0.5
          AND date(day) <= examDate(t)
      IF none found: BREAK
      slot = min(maxSessionLen, capacity, t.remainingHours)
      ADD session(day, t, slot)
      t.remainingHours -= slot
      capacity -= slot</pre>
      </div>
    </div>
  `;

  function runSim() {
    const days = Number(document.getElementById('sim-days').value) || 0;
    const diff = Number(document.getElementById('sim-diff').value) || 1;
    const w1 = Number(document.getElementById('sim-w1').value);
    const w2 = Number(document.getElementById('sim-w2').value);
    const res = ispCalcPriority(days, diff, w1, w2);
    const tier = ispPriorityTier(res.score);
    document.getElementById('sim-output').innerHTML = `
      <div class="alert alert-info" style="flex-direction:column;gap:4px;">
        <div><strong>Step 1 — Urgency:</strong> ${days} days left → <strong>${res.urgency} / 10</strong></div>
        <div><strong>Step 2 — Normalized Difficulty:</strong> ${diff} × 2 = <strong>${res.diffNormalized} / 10</strong></div>
        <div><strong>Step 3 — Weighted Score:</strong> (${res.nw1} × ${res.urgency}) + (${res.nw2} × ${res.diffNormalized}) = <strong style="font-size:1.15rem;">${res.score}</strong> <span class="badge ${tier.cls}">${tier.label}</span></div>
      </div>
    `;
  }

  ['sim-days', 'sim-diff', 'sim-w1', 'sim-w2'].forEach(id => {
    document.getElementById(id).addEventListener('input', runSim);
  });
  runSim();
}

/* ==========================================================================
   PAGE 11: TESTING & QA DOCUMENTATION HUB (testing.html)
   ========================================================================== */
function ispRenderTesting() {
  const root = document.getElementById('page-root');
  if (!root) return;

  const testCases = [
    { id: 'TC-01', cat: 'Validation', name: 'Past exam date rejected', expected: 'Inline error shown; subject not saved.', status: 'Pass' },
    { id: 'TC-02', cat: 'Validation', name: 'Empty required topic title', expected: 'Inline error message prevents submit.', status: 'Pass' },
    { id: 'TC-03', cat: 'Validation', name: 'Hours out of range (0 or 99)', expected: 'Range error (0.5–40 hrs) displayed.', status: 'Pass' },
    { id: 'TC-04', cat: 'Algorithm', name: 'Urgent topic ranked above distant topic', expected: 'Higher priority score & earlier slot.', status: 'Pass' },
    { id: 'TC-05', cat: 'Algorithm', name: 'No topic scheduled after exam date', expected: 'Strict date <= examDate constraint enforced.', status: 'Pass' },
    { id: 'TC-06', cat: 'Algorithm', name: 'Missed session rescheduling', expected: 'Regenerate shifts missed topic with +0.5 boost.', status: 'Pass' },
    { id: 'TC-07', cat: 'Canvas', name: 'Doughnut & Bar chart hover tooltips', expected: 'Tooltip shows exact count & percentage.', status: 'Pass' },
    { id: 'TC-08', cat: 'Canvas', name: 'Priority Matrix scatter plot rendering', expected: '4 quadrants drawn & interactive bubbles.', status: 'Pass' },
    { id: 'TC-09', cat: 'Storage', name: 'localStorage persistence across reload', expected: 'Subjects, topics & theme survive refresh.', status: 'Pass' },
    { id: 'TC-10', cat: 'Storage', name: 'Reset All Data clears state safely', expected: 'In-page confirmation modal wipes storage.', status: 'Pass' },
    { id: 'TC-11', cat: 'UI/UX', name: 'Dark & Light theme toggle', expected: 'CSS variables switch smoothly & persist.', status: 'Pass' },
    { id: 'TC-12', cat: 'UI/UX', name: 'Mobile responsive sidebar drawer', expected: 'Hamburger menu slides nav on ≤900px.', status: 'Pass' }
  ];

  const reqs = [
    ['Pure HTML5, CSS3 & ES6 JS (no frameworks)', 'All 12 HTML pages, css/style.css, js/*.js'],
    ['Add, edit, delete Subjects & Topics', 'subjects.html'],
    ['Exam countdown in days', 'index.html, exams.html'],
    ['Priority ranking formula (w1, w2)', 'js/algorithm.js, priorities.html, algorithm.html'],
    ['Auto daily/weekly timetable generation', 'timetable.html, js/algorithm.js'],
    ['Missed session auto-rescheduling', 'timetable.html'],
    ['Hand-drawn HTML5 Canvas charts + hover', 'progress.html, priorities.html, js/charts.js'],
    ['localStorage persistence + Reset all data', 'js/data.js, settings.html'],
    ['Form validation & search/filter', 'subjects.html'],
    ['Study streak & daily goal tracker', 'index.html, focus.html, progress.html'],
    ['Light/dark theme toggle (CSS vars)', 'Topbar on every page, settings.html'],
    ['Documentation, testing & help guide', 'testing.html, about.html, README.md']
  ];

  root.innerHTML = `
    <div class="card mb-24">
      <div class="card-header">
        <div>
          <h3 class="card-title">Proposal Requirements Traceability Matrix</h3>
          <p class="card-subtitle">Every requirement from the ICT Project Proposal mapped to its live implementation</p>
        </div>
        <span class="badge badge-success">12 / 12 Complete</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Proposal Requirement</th><th>Implemented In</th><th>Status</th></tr></thead>
          <tbody>
            ${reqs.map(([r, loc]) => `<tr><td>${ispEscape(r)}</td><td><code>${ispEscape(loc)}</code></td><td><span class="badge badge-success">✓ Done</span></td></tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">QA Test Plan &amp; Test Cases (Ayan — ID: 41620)</h3>
          <p class="card-subtitle">Verified edge cases: past dates, empty inputs, missed session rescheduling, responsive breakpoints</p>
        </div>
        <select id="qa-filter" class="form-control" style="width:auto;">
          <option value="all">All Categories</option>
          <option value="Validation">Validation</option>
          <option value="Algorithm">Algorithm</option>
          <option value="Canvas">Canvas</option>
          <option value="Storage">Storage</option>
          <option value="UI/UX">UI/UX</option>
        </select>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Category</th><th>Test Case</th><th>Expected Result</th><th>Status</th></tr></thead>
          <tbody id="qa-tbody"></tbody>
        </table>
      </div>
    </div>
  `;

  function drawTable(cat) {
    const rows = cat === 'all' ? testCases : testCases.filter(t => t.cat === cat);
    document.getElementById('qa-tbody').innerHTML = rows.map(t => `
      <tr>
        <td><code>${t.id}</code></td>
        <td><span class="badge badge-primary">${t.cat}</span></td>
        <td><strong>${ispEscape(t.name)}</strong></td>
        <td>${ispEscape(t.expected)}</td>
        <td><span class="badge badge-success">✓ ${t.status}</span></td>
      </tr>
    `).join('');
  }
  drawTable('all');
  document.getElementById('qa-filter').addEventListener('change', e => drawTable(e.target.value));
}

/* ==========================================================================
   PAGE 12: HELP, USER GUIDE & TEAM ABOUT PAGE (about.html)
   ========================================================================== */
function ispRenderAbout() {
  const root = document.getElementById('page-root');
  if (!root) return;

  root.innerHTML = `
    <div class="card mb-24">
      <div class="card-header">
        <div>
          <h3 class="card-title">Group Members &amp; Responsibilities</h3>
          <p class="card-subtitle">Course: Information and Communication Technology (ICT) — Intelligent Study Planner</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>No.</th><th>Name</th><th>Student ID</th><th>Primary Role</th><th>Contributions</th></tr></thead>
          <tbody>
            <tr><td>1</td><td><strong>Hamiz (Group Leader)</strong></td><td><code>41990</code></td><td>Development (Logic &amp; Structure)</td><td>Semantic HTML shell, Dashboard &amp; Subjects pages, 5-step priority scheduling algorithm, localStorage layer, form validation &amp; rescheduling.</td></tr>
            <tr><td>2</td><td><strong>Bilal</strong></td><td><code>42085</code></td><td>Development (Design &amp; Charts)</td><td>Shared CSS3 design system, Flexbox/Grid responsive layout, light/dark themes, hand-drawn HTML5 Canvas charts with hover tooltips &amp; animations.</td></tr>
            <tr><td>3</td><td><strong>Ayan</strong></td><td><code>41620</code></td><td>Documentation &amp; Testing</td><td>Proposal, user guide, Help/About page, QA test plan &amp; edge-case verification (invalid dates, empty lists, mobile viewports), viva preparation.</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header"><h3 class="card-title">Technologies Used (Zero Frameworks)</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Technology</th><th>Purpose</th></tr></thead>
            <tbody>
              <tr><td><strong>HTML5</strong></td><td>Semantic elements (<code>header</code>, <code>nav</code>, <code>main</code>, <code>section</code>, <code>footer</code>), forms, tables &amp; <code>canvas</code>.</td></tr>
              <tr><td><strong>CSS3</strong></td><td>CSS custom properties (dark mode), Flexbox &amp; Grid, media queries, transitions &amp; print styles.</td></tr>
              <tr><td><strong>JavaScript (ES6)</strong></td><td>Scheduling algorithm, DOM manipulation, events, date math &amp; validation.</td></tr>
              <tr><td><strong>HTML5 Canvas API</strong></td><td>Hand-drawn doughnut, bar, scatter matrix &amp; ring charts with tooltips.</td></tr>
              <tr><td><strong>localStorage API</strong></td><td>Persistent client-side storage with JSON backup/restore &amp; reset.</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">User Guide &amp; FAQs</h3></div>
        <details class="faq-item" open>
          <summary>How do I start using the planner?</summary>
          <p>Go to <strong>Subjects &amp; Topics</strong> to add your courses and exam dates, then add topics with a difficulty rating (1–5) and estimated study hours. Your timetable automatically updates.</p>
        </details>
        <details class="faq-item">
          <summary>What happens when I miss a study session?</summary>
          <p>Click <strong>Mark Missed</strong> on the Smart Timetable page, then click <strong>Regenerate Plan</strong>. The algorithm gives missed topics a +0.5 priority boost and shifts them into upcoming available days before their exam.</p>
        </details>
        <details class="faq-item">
          <summary>Does my data stay saved if I close the browser?</summary>
          <p>Yes! Everything is stored in your browser's <code>localStorage</code>. You can export a JSON backup or reset all data anytime on the <strong>Settings &amp; Data</strong> page.</p>
        </details>
        <details class="faq-item">
          <summary>Why are there no external libraries like Chart.js or Bootstrap?</summary>
          <p>As required by the ICT course proposal, every layout, theme, algorithm, and interactive Canvas chart is built 100% from scratch using pure HTML5, CSS3, and ES6 JavaScript.</p>
        </details>
      </div>
    </div>
  `;
}

/* Global Page Registry */
const ISP_PAGES = {
  dashboard: { title: 'Dashboard', render: ispRenderDashboard },
  subjects: { title: 'Subjects & Topics Manager', render: ispRenderSubjects },
  timetable: { title: 'Smart Weekly Timetable', render: ispRenderTimetable },
  progress: { title: 'Progress & Canvas Charts', render: ispRenderProgress },
  exams: { title: 'Exam Countdowns & Readiness', render: ispRenderExams },
  priorities: { title: 'Priority Matrix & Formula Lab', render: ispRenderPriorities },
  focus: { title: 'Focus Timer & Study Log', render: ispRenderFocus },
  calendar: { title: 'Monthly Study Calendar', render: ispRenderCalendar },
  settings: { title: 'Settings & Data Management', render: ispRenderSettings },
  algorithm: { title: 'How the Algorithm Works', render: ispRenderAlgorithm },
  testing: { title: 'Testing & QA Documentation', render: ispRenderTesting },
  about: { title: 'Help, User Guide & Team', render: ispRenderAbout }
};

function ispBootPage(pageId) {
  const page = ISP_PAGES[pageId] || ISP_PAGES.dashboard;
  ispInitShell(pageId, page.title);
  page.render();
}
