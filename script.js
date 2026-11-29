// script.js: attendance calculation engine, Saturday toggle, and holiday date logic
// BunkMate — Attendance & Holiday Engine
// BunkMate Attendance & Holiday Calculation Engine
// keep everything inside a local function so nothing spills onto window
(() => {
  // start fresh with empty/zero inputs and saturday off by default
  const state = {
    attendanceType: 'day', // 'day' or 'period'
    saturdayWorking: false, // false = saturday off, true = saturday counts as working day
    year: 2026,
    month: 10, // november (0-indexed)
    rangeStart: null,
    rangeEnd: null,
    selectingSecondDate: false
  };

  // month labels for calendar top bar
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // short month labels for range summary
  const shortMonths = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  // grab dom nodes once
  const btnResetApp = document.getElementById('btn-reset-app');
  const typeCards = document.querySelectorAll('.mode-card');
  const baselineModeSubtitle = document.getElementById('baseline-mode-subtitle');
  const inputConducted = document.getElementById('input-conducted');
  const inputAttended = document.getElementById('input-attended');
  const periodsWrap = document.getElementById('periods-setting-wrap');
  const inputPeriodsPerDay = document.getElementById('input-periods-per-day');
  const displayTotalPeriods = document.getElementById('display-total-periods');
  const displayTotalCalcHint = document.getElementById('display-total-calc-hint');
  const inputPeriodAttendedOverride = document.getElementById('input-period-attended-override');
  const btnSyncPeriods = document.getElementById('btn-sync-periods');
  const displayBunkedCalc = document.getElementById('display-bunked-calc');
  const displayBaselinePct = document.getElementById('display-baseline-pct');
  const inputErrorMsg = document.getElementById('input-error-msg');

  const calHelperText = document.getElementById('cal-helper-text');
  const calMonthLabel = document.getElementById('cal-month-label');
  const calGrid = document.getElementById('cal-grid');
  const calSummary = document.getElementById('cal-summary');
  const calPrev = document.getElementById('cal-prev');
  const calNext = document.getElementById('cal-next');
  const calClear = document.getElementById('cal-clear');

  const toggleSaturday = document.getElementById('toggle-saturday');
  const satModeLabel = document.getElementById('sat-mode-label');
  const satModeDesc = document.getElementById('sat-mode-desc');
  const weekdaySat = document.getElementById('weekday-sat');

  const statusBadge = document.getElementById('status-badge');
  const statusBadgeText = document.getElementById('status-badge-text');
  const currentPercentEl = document.getElementById('current-percent');
  const currentFractionEl = document.getElementById('current-fraction');
  const predictedPercentEl = document.getElementById('predicted-percent');
  const predictedFractionEl = document.getElementById('predicted-fraction');
  const metricConducted = document.getElementById('metric-conducted');
  const metricBunked = document.getElementById('metric-bunked');
  const metricAttended = document.getElementById('metric-attended');
  const metricMissed = document.getElementById('metric-missed');
  const metricLabelConducted = document.getElementById('metric-label-conducted');
  const metricLabelBunked = document.getElementById('metric-label-bunked');
  const metricLabelAttended = document.getElementById('metric-label-attended');
  const metricLabelMissed = document.getElementById('metric-label-missed');
  const progressBar = document.getElementById('progress-bar');
  const progressLabel = document.getElementById('progress-label');

  // check if two dates are on the same day
  function isSameDay(a, b) {
    return a && b &&
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();
  }

  // sunday is always off; saturday depends on the toggle switch
  function isDayOff(date) {
    const day = date.getDay();
    if (day === 0) return true;
    if (day === 6) return !state.saturdayWorking;
    return false;
  }

  // count working days between start and end inclusive (works even if user clicks end before start)
  function countWorkingDaysInRange(start, end) {
    if (!start) return 0;

    const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const e = end ? new Date(end.getFullYear(), end.getMonth(), end.getDate()) : new Date(s);

    const min = s <= e ? s : e;
    const max = s <= e ? e : s;

    let count = 0;
    const cur = new Date(min);

    while (cur <= max) {
      if (!isDayOff(cur)) {
        count++;
      }
      cur.setDate(cur.getDate() + 1);
    }

    return count;
  }

  // format date like "Nov 23"
  function formatShortDate(d) {
    return `${shortMonths[d.getMonth()]} ${d.getDate()}`;
  }

  // keep attended periods override synced to attendedDays * periodsPerDay
  function syncAttendedPeriodsDefault() {
    const conductedDays = Math.max(0, parseInt(inputConducted.value, 10) || 0);
    const attendedDays = Math.max(0, parseInt(inputAttended.value, 10) || 0);
    const ppd = Math.max(0, parseInt(inputPeriodsPerDay.value, 10) || 0);
    const validAttendedDays = Math.min(conductedDays, attendedDays);

    inputPeriodAttendedOverride.value = validAttendedDays * ppd;
    btnSyncPeriods.textContent = `Reset to ${validAttendedDays}×${ppd}`;
  }

  // update saturday switch visual state and helper labels
  function syncSaturdayUI() {
    const isOn = state.saturdayWorking;

    if (toggleSaturday) {
      toggleSaturday.classList.toggle('is-on', isOn);
      toggleSaturday.setAttribute('aria-checked', String(isOn));
    }

    if (satModeLabel) {
      satModeLabel.textContent = isOn ? 'Saturday On' : 'Saturday Off';
    }

    if (satModeDesc) {
      satModeDesc.textContent = isOn
        ? 'Saturdays count as working days when calculating missed classes'
        : 'Saturdays are treated as holidays and not counted as missed working days';
    }

    if (weekdaySat) {
      weekdaySat.classList.toggle('is-weekend', !isOn);
    }

    if (calHelperText) {
      calHelperText.textContent = isOn
        ? 'Pick start and end dates to simulate time off. Saturdays count as working days.'
        : 'Pick start and end dates to simulate time off. Saturdays and Sundays are off.';
    }
  }

  // sync day-wise vs period-wise card highlight and extra inputs
  function syncModeUI() {
    const isPeriod = state.attendanceType === 'period';

    typeCards.forEach((c) => {
      c.classList.toggle('is-active', c.dataset.type === state.attendanceType);
    });

    if (isPeriod) {
      periodsWrap.classList.remove('is-hidden');
      baselineModeSubtitle.textContent = 'Period-wise Mode';
      syncAttendedPeriodsDefault();
    } else {
      periodsWrap.classList.add('is-hidden');
      baselineModeSubtitle.textContent = 'Day-wise Mode';
    }
  }

  // reset inputs, saturday toggle, and selected range back to 0 / empty
  function resetAllToZero() {
    state.attendanceType = 'day';
    state.saturdayWorking = false;
    state.year = 2026;
    state.month = 10;
    state.rangeStart = null;
    state.rangeEnd = null;
    state.selectingSecondDate = false;

    inputConducted.value = '';
    inputAttended.value = '';
    inputPeriodsPerDay.value = '';
    inputPeriodAttendedOverride.value = '0';

    syncModeUI();
    syncSaturdayUI();
    renderCalendar();
    updateCalculations();
  }

  // compute baseline and predicted attendance and update all numbers/bars
  function updateCalculations() {
    const isPeriod = state.attendanceType === 'period';

    const conductedDays = Math.max(0, parseInt(inputConducted.value, 10) || 0);
    const attendedDays = Math.max(0, parseInt(inputAttended.value, 10) || 0);
    const ppd = Math.max(0, parseInt(inputPeriodsPerDay.value, 10) || 0);
    const totalPeriodsConducted = conductedDays * ppd;

    displayTotalPeriods.textContent = totalPeriodsConducted;
    displayTotalCalcHint.textContent = `(${conductedDays} × ${ppd})`;
    btnSyncPeriods.textContent = `Reset to ${attendedDays}×${ppd}`;

    let baseConducted = 0;
    let baseAttended = 0;
    let baseBunked = 0;
    const unit = isPeriod ? 'periods' : 'days';
    let hasError = false;

    if (!isPeriod) {
      if (attendedDays > conductedDays) {
        hasError = true;
        inputErrorMsg.textContent = 'Attended days cannot exceed conducted days.';
      }
      baseConducted = conductedDays;
      baseAttended = Math.min(attendedDays, conductedDays);
      baseBunked = Math.max(0, conductedDays - attendedDays);
      displayBunkedCalc.textContent = `${baseBunked} days`;
    } else {
      baseConducted = totalPeriodsConducted;
      const attendedPeriods = Math.max(0, parseInt(inputPeriodAttendedOverride.value, 10) || 0);

      if (attendedPeriods > totalPeriodsConducted) {
        hasError = true;
        inputErrorMsg.textContent = 'Attended periods cannot exceed total conducted periods.';
      }
      baseAttended = Math.min(attendedPeriods, totalPeriodsConducted);
      baseBunked = Math.max(0, totalPeriodsConducted - baseAttended);
      displayBunkedCalc.textContent = `${baseBunked} periods`;
    }

    inputErrorMsg.classList.toggle('is-hidden', !hasError);

    const baselinePct = baseConducted > 0 ? (baseAttended / baseConducted) * 100 : 0;
    displayBaselinePct.textContent = `${baselinePct.toFixed(1)}% baseline`;

    const missedWorkingDays = countWorkingDaysInRange(state.rangeStart, state.rangeEnd);
    const futureMissedUnits = isPeriod ? missedWorkingDays * ppd : missedWorkingDays;

    const projectedConducted = baseConducted + futureMissedUnits;
    const projectedPct = projectedConducted > 0 ? (baseAttended / projectedConducted) * 100 : 0;

    currentPercentEl.textContent = `${baselinePct.toFixed(1)}%`;
    currentFractionEl.textContent = `${baseAttended} / ${baseConducted} ${unit}`;

    predictedPercentEl.textContent = `${projectedPct.toFixed(1)}%`;
    predictedFractionEl.textContent = `${baseAttended} / ${projectedConducted} ${unit}`;

    metricLabelConducted.textContent = `Conducted (${unit})`;
    metricLabelBunked.textContent = `Bunked (${unit})`;
    metricLabelAttended.textContent = `Attended (${unit})`;
    metricLabelMissed.textContent = `Future Missed (${unit})`;

    metricConducted.textContent = `${baseConducted} ${unit}`;
    metricBunked.textContent = `${baseBunked} ${unit}`;
    metricAttended.textContent = `${baseAttended} ${unit}`;
    metricMissed.textContent = `${futureMissedUnits} ${unit}`;

    progressLabel.textContent = `${projectedPct.toFixed(1)}% / 75.0%`;
    const clampedBarWidth = Math.max(0, Math.min(100, projectedPct));
    progressBar.style.width = `${clampedBarWidth.toFixed(1)}%`;

    const isSafe = projectedPct >= 75;
    if (isSafe) {
      predictedPercentEl.className = 'summary-box-pct text-safe';
      progressBar.className = 'bar-fill fill-safe';
      progressLabel.className = 'target-value text-safe';
      statusBadge.className = 'badge-pill is-safe';
      statusBadge.querySelector('.badge-symbol').textContent = '\u2713';
      statusBadgeText.textContent = 'Safe — Above 75% target';
    } else {
      predictedPercentEl.className = 'summary-box-pct text-warning';
      progressBar.className = 'bar-fill fill-warning';
      progressLabel.className = 'target-value text-warning';
      statusBadge.className = 'badge-pill is-warning';
      statusBadge.querySelector('.badge-symbol').textContent = '!';
      statusBadgeText.textContent = 'Warning — Below 75% target';
    }

    if (!state.rangeStart) {
      calSummary.textContent = 'No dates selected (0 working days missed)';
    } else if (!state.rangeEnd || isSameDay(state.rangeStart, state.rangeEnd)) {
      calSummary.textContent = `Selected: ${formatShortDate(state.rangeStart)} (${missedWorkingDays} working ${missedWorkingDays === 1 ? 'day' : 'days'} missed)`;
    } else {
      const minD = state.rangeStart <= state.rangeEnd ? state.rangeStart : state.rangeEnd;
      const maxD = state.rangeStart <= state.rangeEnd ? state.rangeEnd : state.rangeStart;
      calSummary.textContent = `Selected: ${formatShortDate(minD)} – ${formatShortDate(maxD)} (${missedWorkingDays} working ${missedWorkingDays === 1 ? 'day' : 'days'} missed)`;
    }
  }

  // render day buttons for the active month
  function renderCalendar() {
    calMonthLabel.textContent = `${monthNames[state.month]} ${state.year}`;
    calGrid.innerHTML = '';

    const firstDay = new Date(state.year, state.month, 1);
    // monday = 0 ... sunday = 6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(state.year, state.month + 1, 0).getDate();

    for (let i = 0; i < startOffset; i++) {
      const empty = document.createElement('div');
      empty.className = 'cal-empty-slot';
      calGrid.appendChild(empty);
    }

    const minD = state.rangeStart && state.rangeEnd
      ? (state.rangeStart <= state.rangeEnd ? state.rangeStart : state.rangeEnd)
      : state.rangeStart;
    const maxD = state.rangeStart && state.rangeEnd
      ? (state.rangeStart <= state.rangeEnd ? state.rangeEnd : state.rangeStart)
      : state.rangeStart;

    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(state.year, state.month, day);
      const offDay = isDayOff(dateObj);
      const isSelected = minD && maxD && dateObj >= minD && dateObj <= maxD;
      const isEdge = isSameDay(dateObj, minD) || isSameDay(dateObj, maxD);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cal-day-btn';

      if (offDay) {
        btn.classList.add('is-weekend');
      }
      if (isSelected && !offDay) {
        btn.classList.add('is-selected');
        if (isEdge) {
          btn.classList.add('is-edge');
        }
      }

      const numSpan = document.createElement('span');
      numSpan.className = 'cal-day-num';
      numSpan.textContent = day;
      btn.appendChild(numSpan);

      if (offDay) {
        const offSpan = document.createElement('span');
        offSpan.className = 'cal-off-label';
        offSpan.textContent = 'Off';
        btn.appendChild(offSpan);
      }

      // click once for start date, click again for end date
      btn.addEventListener('click', () => {
        if (!state.rangeStart || (state.rangeStart && state.rangeEnd)) {
          state.rangeStart = dateObj;
          state.rangeEnd = null;
          state.selectingSecondDate = true;
        } else {
          state.rangeEnd = dateObj;
          state.selectingSecondDate = false;
        }
        renderCalendar();
        updateCalculations();
      });

      calGrid.appendChild(btn);
    }
  }

  // toggle saturday between off and working day
  if (toggleSaturday) {
    toggleSaturday.addEventListener('click', () => {
      state.saturdayWorking = !state.saturdayWorking;
      syncSaturdayUI();
      renderCalendar();
      updateCalculations();
    });
  }

  // reset everything from top bunkmate logo
  if (btnResetApp) {
    btnResetApp.addEventListener('click', resetAllToZero);
  }

  typeCards.forEach((card) => {
    card.addEventListener('click', () => {
      state.attendanceType = card.dataset.type;
      syncModeUI();
      updateCalculations();
    });
  });

  calPrev.addEventListener('click', () => {
    state.month--;
    if (state.month < 0) {
      state.month = 11;
      state.year--;
    }
    renderCalendar();
  });

  calNext.addEventListener('click', () => {
    state.month++;
    if (state.month > 11) {
      state.month = 0;
      state.year++;
    }
    renderCalendar();
  });

  calClear.addEventListener('click', () => {
    state.rangeStart = null;
    state.rangeEnd = null;
    state.selectingSecondDate = false;
    renderCalendar();
    updateCalculations();
  });

  inputConducted.addEventListener('input', () => {
    if (state.attendanceType === 'period') {
      syncAttendedPeriodsDefault();
    }
    updateCalculations();
  });

  inputAttended.addEventListener('input', () => {
    if (state.attendanceType === 'period') {
      syncAttendedPeriodsDefault();
    }
    updateCalculations();
  });

  inputPeriodsPerDay.addEventListener('input', () => {
    if (state.attendanceType === 'period') {
      syncAttendedPeriodsDefault();
    }
    updateCalculations();
  });

  inputPeriodAttendedOverride.addEventListener('input', updateCalculations);

  btnSyncPeriods.addEventListener('click', () => {
    syncAttendedPeriodsDefault();
    updateCalculations();
  });

  // initial setup
  syncModeUI();
  syncSaturdayUI();
  renderCalendar();
  updateCalculations();
})();