/* ==========================================================================
   Intelligent Study Planner — 5-Step Priority & Scheduling Algorithm
   Author: Hamiz (Lead Developer, Student ID: 41990)
   Implements Section 8.3 of the ICT Project Proposal verbatim:
     Step 1: Urgency score from days remaining until exam
     Step 2: Priority = (w1 * Urgency) + (w2 * Difficulty)
     Step 3: Sort incomplete topics highest -> lowest priority
     Step 4: Allocate daily available hours (never after exam date!)
     Step 5: Recalculate & reschedule missed sessions automatically
   ========================================================================== */

/**
 * Step 1 — Urgency calculation (normalized to a 0–10 scale)
 * Fewer days remaining => higher urgency score.
 */
function ispCalcUrgency(daysLeft) {
  if (daysLeft <= 0) return 10.0;
  if (daysLeft <= 1) return 9.5;
  if (daysLeft <= 3) return 8.8;
  if (daysLeft <= 5) return 7.6;
  if (daysLeft <= 7) return 6.5;
  if (daysLeft <= 10) return 5.2;
  if (daysLeft <= 14) return 4.0;
  if (daysLeft <= 21) return 2.8;
  if (daysLeft <= 30) return 1.8;
  return 1.0;
}

/**
 * Step 2 — Weighted Priority Score
 * Normalizes difficulty (1–5) onto the same 2–10 scale so w1 and w2 stay balanced.
 * Formula: Priority = (w1 * Urgency) + (w2 * (Difficulty * 2))
 */
function ispCalcPriority(daysLeft, difficulty, w1 = 0.6, w2 = 0.4) {
  const urgency = ispCalcUrgency(daysLeft);
  const diffNormalized = Math.max(1, Math.min(5, Number(difficulty) || 1)) * 2;
  const totalWeight = (Number(w1) + Number(w2)) || 1;
  const nw1 = Number(w1) / totalWeight;
  const nw2 = Number(w2) / totalWeight;
  const score = (nw1 * urgency) + (nw2 * diffNormalized);
  return {
    daysLeft,
    urgency: Number(urgency.toFixed(2)),
    diffNormalized,
    nw1: Number(nw1.toFixed(2)),
    nw2: Number(nw2.toFixed(2)),
    score: Number(score.toFixed(2))
  };
}

/**
 * Step 3 — Rank all topics by Priority Score (incomplete topics first).
 */
function ispGetRankedTopics(state, customW1 = null, customW2 = null) {
  const w1 = customW1 !== null ? customW1 : Number(state.settings.w1Urgency);
  const w2 = customW2 !== null ? customW2 : Number(state.settings.w2Difficulty);

  return state.topics.map(topic => {
    const subject = ispGetSubjectById(state, topic.subjectId);
    const examDate = subject ? subject.examDate : ispAddDays(ispTodayStr(), 30);
    const daysLeft = ispDaysUntil(examDate);
    const calc = ispCalcPriority(daysLeft, topic.difficulty, w1, w2);
    return {
      ...topic,
      subjectName: subject ? subject.name : 'Unassigned',
      subjectColor: subject ? subject.color : '#64748b',
      examDate,
      daysLeft,
      urgency: calc.urgency,
      diffNormalized: calc.diffNormalized,
      priorityScore: topic.completed ? 0 : calc.score,
      rawPriorityScore: calc.score,
      tier: ispPriorityTier(calc.score)
    };
  }).sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
    return a.daysLeft - b.daysLeft;
  });
}

/**
 * Step 4 & Step 5 — Generate Weekly Timetable & Reschedule Missed Sessions
 * - Preserves completed sessions already recorded for today/upcoming days.
 * - Counts and automatically re-allocates missed sessions back into upcoming days.
 * - Never schedules a topic after its subject's exam date.
 */
function ispGenerateTimetable(state, numDays = 7) {
  const today = ispTodayStr();
  const dailyCapacity = Math.max(0.5, Number(state.settings.dailyHours) || 4);
  const maxSessionHrs = Math.max(0.5, (Number(state.settings.sessionLength) || 60) / 60);

  // Track missed sessions so we can report them and re-prioritize their topics
  const previousMissed = state.timetable.filter(s => s.status === 'missed');
  const missedTopicIds = new Set(previousMissed.map(s => s.topicId));
  const rescheduledCount = previousMissed.length;

  // Keep completed sessions that fall within the upcoming window
  const keptCompleted = state.timetable.filter(
    s => s.status === 'done' && s.date >= today
  );

  // Build map of remaining capacity per day after subtracting kept completed sessions
  const dayCapacityLeft = {};
  for (let i = 0; i < numDays; i++) {
    const dStr = ispAddDays(today, i);
    const used = keptCompleted
      .filter(s => s.date === dStr)
      .reduce((sum, s) => sum + (Number(s.duration) || 0), 0);
    dayCapacityLeft[dStr] = Math.max(0, Number((dailyCapacity - used).toFixed(2)));
  }

  // Track remaining hours needed per incomplete topic
  const ranked = ispGetRankedTopics(state).filter(t => !t.completed);
  const queue = ranked.map(t => ({
    ...t,
    // Small priority boost (+0.5) if this topic had a missed session so it gets picked up promptly
    effectivePriority: missedTopicIds.has(t.id) ? t.priorityScore + 0.5 : t.priorityScore,
    remainingHours: Math.max(0.5, Number(t.estimatedHours) || 1),
    isRescheduled: missedTopicIds.has(t.id)
  })).sort((a, b) => b.effectivePriority - a.effectivePriority);

  const newSessions = [...keptCompleted];

  // Allocate day by day, respecting each topic's exam date
  for (let i = 0; i < numDays; i++) {
    const dateStr = ispAddDays(today, i);
    let safety = 0;

    while (dayCapacityLeft[dateStr] >= 0.5 && safety < 24) {
      safety++;
      // Pick highest priority topic with remaining hours whose exam has NOT passed on dateStr
      const candidate = queue.find(t => t.remainingHours >= 0.5 && dateStr <= t.examDate);
      if (!candidate) break;

      const chunk = Math.min(
        maxSessionHrs,
        dayCapacityLeft[dateStr],
        candidate.remainingHours
      );
      const duration = Math.round(chunk * 2) / 2; // round to 0.5h increments
      if (duration < 0.5) break;

      newSessions.push({
        id: ispUid('ses'),
        date: dateStr,
        topicId: candidate.id,
        subjectId: candidate.subjectId,
        topicTitle: candidate.title,
        subjectName: candidate.subjectName,
        subjectColor: candidate.subjectColor,
        duration,
        priorityScore: candidate.priorityScore,
        difficulty: candidate.difficulty,
        status: 'pending',
        rescheduled: candidate.isRescheduled
      });

      candidate.remainingHours = Number((candidate.remainingHours - duration).toFixed(2));
      dayCapacityLeft[dateStr] = Number((dayCapacityLeft[dateStr] - duration).toFixed(2));
    }
  }

  state.timetable = newSessions.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return b.priorityScore - a.priorityScore;
  });
  state.lastGeneratedAt = new Date().toISOString();
  ispSaveState(state);

  return {
    sessionsCreated: newSessions.length - keptCompleted.length,
    rescheduledCount,
    unscheduledTopics: queue.filter(t => t.remainingHours >= 0.5).length
  };
}
