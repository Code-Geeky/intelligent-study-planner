/* ==========================================================================
   Intelligent Study Planner — Hand-Drawn HTML5 Canvas Charts API
   Author: Bilal (Developer: Design & Charts, Student ID: 42085)
   ZERO charting libraries — Pure Canvas 2D Context with HiDPI crispness
   and interactive mouseover hover tooltips!
   ========================================================================== */

let _ispTooltipEl = null;

function ispGetTooltip() {
  if (!_ispTooltipEl) {
    _ispTooltipEl = document.createElement('div');
    _ispTooltipEl.className = 'canvas-tooltip';
    document.body.appendChild(_ispTooltipEl);
  }
  return _ispTooltipEl;
}

function ispShowTooltip(evt, html) {
  const tip = ispGetTooltip();
  tip.innerHTML = html;
  tip.classList.add('visible');
  const x = Math.min(window.innerWidth - 250, evt.clientX + 14);
  const y = Math.max(10, evt.clientY - 12);
  tip.style.left = `${x}px`;
  tip.style.top = `${y}px`;
}

function ispHideTooltip() {
  if (_ispTooltipEl) _ispTooltipEl.classList.remove('visible');
}

function ispSetupCanvas(canvas) {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(200, Math.floor(rect.width));
  const height = Math.max(180, Math.floor(rect.height));
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  return { ctx, width, height };
}

function ispChartThemeColors() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    text: isDark ? '#e2e8f0' : '#0f172a',
    muted: isDark ? '#94a3b8' : '#64748b',
    grid: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(100, 116, 139, 0.16)',
    surface: isDark ? '#131c31' : '#ffffff'
  };
}

/**
 * 1. Interactive Doughnut Chart (Overall Progress)
 */
function ispDrawDoughnutChart(canvas, segments, centerTitle, centerSub) {
  if (!canvas) return;
  const { ctx, width, height } = ispSetupCanvas(canvas);
  const theme = ispChartThemeColors();
  const cx = width * 0.42;
  const cy = height / 2;
  const radius = Math.min(cx - 20, cy - 18, 92);
  const thickness = Math.max(18, radius * 0.34);

  const total = segments.reduce((s, seg) => s + seg.value, 0);
  const arcs = [];

  ctx.clearRect(0, 0, width, height);

  if (total <= 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = thickness;
    ctx.stroke();
  } else {
    let start = -Math.PI / 2;
    segments.forEach(seg => {
      if (seg.value <= 0) return;
      const angle = (seg.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, start, start + angle);
      ctx.strokeStyle = seg.color;
      ctx.lineWidth = thickness;
      ctx.lineCap = 'butt';
      ctx.stroke();
      arcs.push({ ...seg, start, end: start + angle, pct: Math.round((seg.value / total) * 100) });
      start += angle;
    });
  }

  // Center text
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.text;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(centerTitle, cx, cy - 8);
  ctx.fillStyle = theme.muted;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(centerSub, cx, cy + 16);

  // Legend on the right
  const lx = cx + radius + 34;
  let ly = cy - (segments.length * 14);
  ctx.textAlign = 'left';
  segments.forEach(seg => {
    const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
    ctx.fillStyle = seg.color;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(lx, ly - 5, 12, 12, 3) : ctx.rect(lx, ly - 5, 12, 12);
    ctx.fill();
    ctx.fillStyle = theme.text;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(`${seg.label}`, lx + 18, ly);
    ctx.fillStyle = theme.muted;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`${seg.value} (${pct}%)`, lx + 18, ly + 15);
    ly += 34;
  });

  // Hover tooltip interaction
  canvas.onmousemove = evt => {
    const rect = canvas.getBoundingClientRect();
    const mx = evt.clientX - rect.left;
    const my = evt.clientY - rect.top;
    const dx = mx - cx;
    const dy = my - cy;
    const dist = Math.hypot(dx, dy);
    if (dist >= radius - thickness / 2 && dist <= radius + thickness / 2) {
      let angle = Math.atan2(dy, dx);
      if (angle < -Math.PI / 2) angle += Math.PI * 2;
      const hit = arcs.find(a => angle >= a.start && angle <= a.end);
      if (hit) {
        ispShowTooltip(evt, `<strong>${ispEscape(hit.label)}</strong><br>${hit.value} items/hrs (${hit.pct}%)`);
        return;
      }
    }
    ispHideTooltip();
  };
  canvas.onmouseleave = ispHideTooltip;
}

/**
 * 2. Interactive Vertical Bar Chart (Subject Completion % or Daily Hours)
 */
function ispDrawBarChart(canvas, bars, options = {}) {
  if (!canvas) return;
  const { ctx, width, height } = ispSetupCanvas(canvas);
  const theme = ispChartThemeColors();
  const pad = { top: 24, right: 20, bottom: 42, left: 44 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = options.maxVal || Math.max(1, ...bars.map(b => b.value), options.goalLine || 0);
  const unit = options.unit || '';

  ctx.clearRect(0, 0, width, height);

  // Horizontal grid lines
  const steps = 4;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= steps; i++) {
    const val = (maxVal / steps) * i;
    const y = pad.top + plotH - (plotH * i) / steps;
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.stroke();
    ctx.fillStyle = theme.muted;
    ctx.fillText(`${Number.isInteger(val) ? val : val.toFixed(1)}${unit}`, pad.left - 8, y);
  }

  // Optional goal dashed line
  if (options.goalLine && options.goalLine <= maxVal) {
    const gy = pad.top + plotH - (options.goalLine / maxVal) * plotH;
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad.left, gy);
    ctx.lineTo(pad.left + plotW, gy);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#d97706';
    ctx.textAlign = 'right';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(`Goal ${options.goalLine}${unit}`, pad.left + plotW, gy - 8);
  }

  const hitBoxes = [];
  if (bars.length > 0) {
    const slotW = plotW / bars.length;
    const barW = Math.min(48, slotW * 0.62);

    bars.forEach((bar, i) => {
      const h = (bar.value / maxVal) * plotH;
      const x = pad.left + i * slotW + (slotW - barW) / 2;
      const y = pad.top + plotH - h;

      ctx.fillStyle = bar.color || '#5b3fd6';
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(x, y, barW, Math.max(2, h), [6, 6, 0, 0]);
      } else {
        ctx.rect(x, y, barW, Math.max(2, h));
      }
      ctx.fill();

      // Value label on top
      ctx.fillStyle = theme.text;
      ctx.textAlign = 'center';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText(`${bar.value}${unit}`, x + barW / 2, Math.max(pad.top - 8, y - 9));

      // X-axis label
      ctx.fillStyle = theme.muted;
      ctx.font = '11px system-ui, sans-serif';
      const label = bar.label.length > 10 ? bar.label.slice(0, 9) + '…' : bar.label;
      ctx.fillText(label, x + barW / 2, height - 20);

      hitBoxes.push({ x, y: pad.top, w: barW, h: plotH, bar });
    });
  } else {
    ctx.fillStyle = theme.muted;
    ctx.textAlign = 'center';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('No data yet', width / 2, height / 2);
  }

  canvas.onmousemove = evt => {
    const rect = canvas.getBoundingClientRect();
    const mx = evt.clientX - rect.left;
    const my = evt.clientY - rect.top;
    const hit = hitBoxes.find(b => mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h);
    if (hit) {
      ispShowTooltip(evt, `<strong>${ispEscape(hit.bar.fullLabel || hit.bar.label)}</strong><br>${hit.bar.detail || `${hit.bar.value}${unit}`}`);
    } else {
      ispHideTooltip();
    }
  };
  canvas.onmouseleave = ispHideTooltip;
}

/**
 * 3. Interactive Urgency vs. Difficulty Priority Matrix (Canvas Scatter Plot)
 */
function ispDrawPriorityMatrix(canvas, rankedTopics) {
  if (!canvas) return;
  const { ctx, width, height } = ispSetupCanvas(canvas);
  const theme = ispChartThemeColors();
  const pad = { top: 24, right: 24, bottom: 38, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  ctx.clearRect(0, 0, width, height);

  // Draw 4 quadrants
  const midX = pad.left + plotW / 2;
  const midY = pad.top + plotH / 2;
  ctx.fillStyle = 'rgba(220, 38, 38, 0.08)';
  ctx.fillRect(midX, pad.top, plotW / 2, plotH / 2); // Top-right: High Urgency & High Difficulty
  ctx.fillStyle = 'rgba(217, 119, 6, 0.07)';
  ctx.fillRect(pad.left, pad.top, plotW / 2, plotH / 2); // Top-left: High Diff, Low Urg
  ctx.fillStyle = 'rgba(37, 99, 235, 0.06)';
  ctx.fillRect(midX, midY, plotW / 2, plotH / 2); // Bottom-right: High Urg, Low Diff
  ctx.fillStyle = 'rgba(13, 148, 136, 0.06)';
  ctx.fillRect(pad.left, midY, plotW / 2, plotH / 2); // Bottom-left: Low both

  // Border & crosshairs
  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1;
  ctx.strokeRect(pad.left, pad.top, plotW, plotH);
  ctx.beginPath();
  ctx.moveTo(midX, pad.top); ctx.lineTo(midX, pad.top + plotH);
  ctx.moveTo(pad.left, midY); ctx.lineTo(pad.left + plotW, midY);
  ctx.stroke();

  // Quadrant titles
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = theme.muted;
  ctx.textAlign = 'right';
  ctx.fillText('DO NOW', pad.left + plotW - 8, pad.top + 16);
  ctx.fillText('QUICK WINS', pad.left + plotW - 8, pad.top + plotH - 10);
  ctx.textAlign = 'left';
  ctx.fillText('PLAN AHEAD', pad.left + 8, pad.top + 16);
  ctx.fillText('DEFER / REVIEW', pad.left + 8, pad.top + plotH - 10);

  // Axis labels
  ctx.textAlign = 'center';
  ctx.fillText('Urgency Score (0 → 10) →', pad.left + plotW / 2, height - 10);
  ctx.save();
  ctx.translate(15, pad.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('Difficulty (1 → 5) →', 0, 0);
  ctx.restore();

  // Plot dots
  const active = rankedTopics.filter(t => !t.completed);
  const points = [];
  active.forEach(t => {
    const px = pad.left + (Math.max(0, Math.min(10, t.urgency)) / 10) * plotW;
    const py = pad.top + plotH - ((Math.max(1, Math.min(5, t.difficulty)) - 0.5) / 5) * plotH;
    const r = Math.min(14, 6 + t.estimatedHours * 1.4);

    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = t.subjectColor;
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.surface;
    ctx.stroke();

    points.push({ px, py, r, t });
  });

  canvas.onmousemove = evt => {
    const rect = canvas.getBoundingClientRect();
    const mx = evt.clientX - rect.left;
    const my = evt.clientY - rect.top;
    const hit = points.find(p => Math.hypot(mx - p.px, my - p.py) <= p.r + 4);
    if (hit) {
      const t = hit.t;
      ispShowTooltip(evt,
        `<strong>${ispEscape(t.title)}</strong><br>` +
        `${ispEscape(t.subjectName)}<br>` +
        `Urgency: ${t.urgency}/10 | Difficulty: ${t.difficulty}/5<br>` +
        `Priority Score: <strong>${t.priorityScore}</strong>`
      );
    } else {
      ispHideTooltip();
    }
  };
  canvas.onmouseleave = ispHideTooltip;
}

/**
 * 4. Circular Progress Ring (Daily Goal & Pomodoro Timer)
 */
function ispDrawRingCanvas(canvas, progressRatio, color, label, sublabel) {
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const size = Math.min(canvas.parentElement.clientWidth || 240, canvas.parentElement.clientHeight || 240);
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const theme = ispChartThemeColors();
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 18;
  const ratio = Math.max(0, Math.min(1, progressRatio));

  ctx.clearRect(0, 0, size, size);

  // Track
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 14;
  ctx.stroke();

  // Arc
  if (ratio > 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2);
    ctx.strokeStyle = color || '#5b3fd6';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.text;
  ctx.font = `bold ${Math.round(size * 0.16)}px system-ui, sans-serif`;
  ctx.fillText(label, cx, cy - 8);
  ctx.fillStyle = theme.muted;
  ctx.font = `600 ${Math.round(size * 0.06)}px system-ui, sans-serif`;
  ctx.fillText(sublabel, cx, cy + Math.round(size * 0.1));
}
