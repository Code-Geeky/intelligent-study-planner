/* ==========================================================================
   Intelligent Study Planner — Data Store & localStorage Layer
   Author: Hamiz (Lead Developer, Student ID: 41990)
   Pure ES6 JavaScript — Zero external libraries.
   ========================================================================== */

const ISP_STORAGE_KEY = 'isp_study_planner_v1';

const SUBJECT_COLORS = [
  '#5b3fd6', '#0d9488', '#2563eb', '#d97706',
  '#dc2626', '#7c3aed', '#059669', '#db2777'
];

/* Date Utilities (local YYYY-MM-DD, immune to timezone drift) */
function ispTodayStr() {
  const d = new Date();
  return ispFormatDate(d);
}

function ispFormatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function ispParseDate(str) {
  if (!str) return new Date();
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function ispAddDays(dateStr, days) {
  const d = ispParseDate(dateStr);
  d.setDate(d.getDate() + days);
  return ispFormatDate(d);
}

function ispDaysUntil(dateStr) {
  const today = ispParseDate(ispTodayStr());
  const target = ispParseDate(dateStr);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function ispNiceDate(dateStr) {
  const d = ispParseDate(dateStr);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function ispDayShort(dateStr) {
  const d = ispParseDate(dateStr);
  return d.toLocaleDateString('en-GB', { weekday: 'short' });
}

function ispDayMonth(dateStr) {
  const d = ispParseDate(dateStr);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function ispUid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function ispEscape(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* Default Seed Data (relative to today so exam dates are ALWAYS in the future) */
function ispCreateSeedState() {
  const t = ispTodayStr();
  const subjects = [
    { id: 'sub_ict', name: 'ICT & Web Dev', code: 'ICT-101', examDate: ispAddDays(t, 4), color: '#5b3fd6', targetHours: 12, notes: 'HTML5, CSS3, ES6 JS, Canvas API & viva prep.' },
    { id: 'sub_math', name: 'Calculus & Linear Algebra', code: 'MTH-104', examDate: ispAddDays(t, 8), color: '#0d9488', targetHours: 14, notes: 'Focus on integration techniques and eigenvalues.' },
    { id: 'sub_phy', name: 'Applied Physics', code: 'PHY-102', examDate: ispAddDays(t, 12), color: '#2563eb', targetHours: 10, notes: 'Past papers for circuits and wave optics.' },
    { id: 'sub_eng', name: 'Technical Writing', code: 'ENG-103', examDate: ispAddDays(t, 18), color: '#d97706', targetHours: 6, notes: 'Report structure, referencing, and presentation.' }
  ];

  const topics = [
    { id: 'top_1', subjectId: 'sub_ict', title: 'JavaScript Priority Scheduling Algorithm', difficulty: 5, estimatedHours: 3, completed: false, notes: 'Explain w1/w2 formula and rescheduling in viva.' },
    { id: 'top_2', subjectId: 'sub_ict', title: 'HTML5 Canvas Charts & Hover Tooltips', difficulty: 4, estimatedHours: 2.5, completed: true, notes: 'Bar, doughnut, and scatter matrix plots.' },
    { id: 'top_3', subjectId: 'sub_ict', title: 'localStorage & Form Validation', difficulty: 3, estimatedHours: 2, completed: true, notes: 'JSON serialization & past-date validation.' },
    { id: 'top_4', subjectId: 'sub_ict', title: 'Responsive CSS Grid & Dark Mode', difficulty: 2, estimatedHours: 1.5, completed: false, notes: 'Media queries & CSS custom properties.' },
    { id: 'top_5', subjectId: 'sub_math', title: 'Integration by Parts & Substitution', difficulty: 5, estimatedHours: 3.5, completed: false, notes: 'Practice 12 past-exam problems.' },
    { id: 'top_6', subjectId: 'sub_math', title: 'Matrices, Determinants & Eigenvalues', difficulty: 4, estimatedHours: 3, completed: false, notes: 'Review 3x3 characteristic equations.' },
    { id: 'top_7', subjectId: 'sub_math', title: 'Partial Derivatives & Gradients', difficulty: 3, estimatedHours: 2, completed: true, notes: 'Chain rule examples complete.' },
    { id: 'top_8', subjectId: 'sub_phy', title: 'AC Circuits & Impedance', difficulty: 5, estimatedHours: 3, completed: false, notes: 'Phasor diagrams and resonance frequency.' },
    { id: 'top_9', subjectId: 'sub_phy', title: 'Wave Interference & Diffraction', difficulty: 4, estimatedHours: 2.5, completed: false, notes: 'Young double-slit derivation.' },
    { id: 'top_10', subjectId: 'sub_phy', title: 'Kinematics & Conservation Laws', difficulty: 2, estimatedHours: 1.5, completed: true, notes: 'Quick revision sheet ready.' },
    { id: 'top_11', subjectId: 'sub_eng', title: 'Technical Report Structure & Citations', difficulty: 2, estimatedHours: 2, completed: false, notes: 'Check IEEE/APA formatting rules.' },
    { id: 'top_12', subjectId: 'sub_eng', title: 'Presentation Slides & Viva Delivery', difficulty: 3, estimatedHours: 1.5, completed: false, notes: 'Rehearse 5-minute demo script.' }
  ];

  const studyLogs = [
    { id: 'log_1', date: ispAddDays(t, -6), topicId: 'top_10', subjectId: 'sub_phy', hours: 1.5, note: 'Completed kinematics summary.' },
    { id: 'log_2', date: ispAddDays(t, -5), topicId: 'top_3', subjectId: 'sub_ict', hours: 2.0, note: 'Built validation & storage layer.' },
    { id: 'log_3', date: ispAddDays(t, -4), topicId: 'top_7', subjectId: 'sub_math', hours: 2.0, note: 'Practiced partial derivative drills.' },
    { id: 'log_4', date: ispAddDays(t, -3), topicId: 'top_2', subjectId: 'sub_ict', hours: 2.5, note: 'Hand-coded Canvas doughnut & bar charts.' },
    { id: 'log_5', date: ispAddDays(t, -2), topicId: 'top_5', subjectId: 'sub_math', hours: 2.0, note: 'Started integration by parts set.' },
    { id: 'log_6', date: ispAddDays(t, -1), topicId: 'top_1', subjectId: 'sub_ict', hours: 3.0, note: 'Implemented scheduling & missed-session shift.' },
    { id: 'log_7', date: t, topicId: 'top_4', subjectId: 'sub_ict', hours: 1.5, note: 'Refined mobile layout and dark theme.' }
  ];

  return {
    version: 1,
    settings: {
      theme: 'light',
      dailyHours: 4,
      sessionLength: 60, // minutes
      dailyGoalHours: 3,
      w1Urgency: 0.6,
      w2Difficulty: 0.4,
      studentName: 'Student'
    },
    subjects,
    topics,
    timetable: [],
    studyLogs,
    lastGeneratedAt: null
  };
}

function ispCreateEmptyState() {
  return {
    version: 1,
    settings: {
      theme: 'light',
      dailyHours: 4,
      sessionLength: 60,
      dailyGoalHours: 3,
      w1Urgency: 0.6,
      w2Difficulty: 0.4,
      studentName: 'Student'
    },
    subjects: [],
    topics: [],
    timetable: [],
    studyLogs: [],
    lastGeneratedAt: null
  };
}

/* Safe localStorage Wrapper (gracefully handles private mode / sandbox iframes) */
function ispLoadState() {
  try {
    const raw = window.localStorage.getItem(ISP_STORAGE_KEY);
    if (!raw) {
      const seed = ispCreateSeedState();
      ispSaveState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.subjects) || !Array.isArray(parsed.topics)) {
      const seed = ispCreateSeedState();
      ispSaveState(seed);
      return seed;
    }
    parsed.settings = Object.assign({
      theme: 'light', dailyHours: 4, sessionLength: 60,
      dailyGoalHours: 3, w1Urgency: 0.6, w2Difficulty: 0.4, studentName: 'Student'
    }, parsed.settings || {});
    parsed.timetable = Array.isArray(parsed.timetable) ? parsed.timetable : [];
    parsed.studyLogs = Array.isArray(parsed.studyLogs) ? parsed.studyLogs : [];
    return parsed;
  } catch (err) {
    console.warn('localStorage unavailable, using in-memory seed state:', err);
    return ispCreateSeedState();
  }
}

function ispSaveState(state) {
  try {
    window.localStorage.setItem(ISP_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.warn('Failed to persist to localStorage:', err);
    return false;
  }
}

function ispGetStorageBytes() {
  try {
    const raw = window.localStorage.getItem(ISP_STORAGE_KEY) || '';
    return new Blob([raw]).size;
  } catch {
    return 0;
  }
}

/* Helper Queries */
function ispGetSubjectById(state, id) {
  return state.subjects.find(s => s.id === id) || null;
}

function ispGetTopicById(state, id) {
  return state.topics.find(t => t.id === id) || null;
}

function ispHoursStudiedOn(state, dateStr) {
  return state.studyLogs
    .filter(l => l.date === dateStr)
    .reduce((sum, l) => sum + (Number(l.hours) || 0), 0);
}

/* Calculate Study Streak (consecutive days meeting >= 0.5h or daily goal) */
function ispCalculateStreak(state) {
  const today = ispTodayStr();
  const minHours = Math.max(0.5, Number(state.settings.dailyGoalHours) * 0.5);
  let streak = 0;
  let offset = 0;

  // If today has no study yet, check starting from yesterday so streak isn't prematurely broken
  if (ispHoursStudiedOn(state, today) < minHours) {
    offset = 1;
  }

  while (offset < 365) {
    const dateStr = ispAddDays(today, -offset);
    if (ispHoursStudiedOn(state, dateStr) >= minHours) {
      streak++;
      offset++;
    } else {
      break;
    }
  }
  return streak;
}

function ispGetSummaryStats(state) {
  const totalTopics = state.topics.length;
  const completedTopics = state.topics.filter(t => t.completed).length;
  const pendingTopics = totalTopics - completedTopics;
  const completionPct = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  const totalEstHours = state.topics.reduce((s, t) => s + (Number(t.estimatedHours) || 0), 0);
  const completedHours = state.topics
    .filter(t => t.completed)
    .reduce((s, t) => s + (Number(t.estimatedHours) || 0), 0);
  const loggedHours = state.studyLogs.reduce((s, l) => s + (Number(l.hours) || 0), 0);

  const todayHours = ispHoursStudiedOn(state, ispTodayStr());
  const streak = ispCalculateStreak(state);

  const upcomingExams = state.subjects
    .map(s => ({ ...s, daysLeft: ispDaysUntil(s.examDate) }))
    .filter(s => s.daysLeft >= 0)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const nearestExam = upcomingExams.length > 0 ? upcomingExams[0] : null;
  const missedCount = state.timetable.filter(s => s.status === 'missed').length;

  return {
    subjectCount: state.subjects.length,
    totalTopics,
    completedTopics,
    pendingTopics,
    completionPct,
    totalEstHours: Number(totalEstHours.toFixed(1)),
    completedHours: Number(completedHours.toFixed(1)),
    loggedHours: Number(loggedHours.toFixed(1)),
    todayHours: Number(todayHours.toFixed(1)),
    streak,
    nearestExam,
    missedCount
  };
}

function ispUrgencyLabel(daysLeft) {
  if (daysLeft < 0) return { label: 'Passed', cls: 'badge-neutral' };
  if (daysLeft === 0) return { label: 'Today!', cls: 'badge-danger' };
  if (daysLeft <= 3) return { label: 'Critical', cls: 'badge-danger' };
  if (daysLeft <= 7) return { label: 'Urgent', cls: 'badge-warning' };
  if (daysLeft <= 14) return { label: 'Soon', cls: 'badge-info' };
  return { label: 'On Track', cls: 'badge-success' };
}

function ispPriorityTier(score) {
  if (score >= 7.5) return { label: 'Critical', cls: 'badge-danger' };
  if (score >= 5.5) return { label: 'High', cls: 'badge-warning' };
  if (score >= 3.5) return { label: 'Medium', cls: 'badge-info' };
  return { label: 'Low', cls: 'badge-success' };
}
