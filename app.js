(() => {
  "use strict";

  const STORAGE_KEY = "fairtrial1";
  const DAY_MS = 24 * 60 * 60 * 1000;
  const TOTAL_DAYS = 84;
  const CHECK_IN_GAP = 28;
  const GOALS = {
    Hair: "How happy are you with your hair coverage and shedding?",
    Beard: "How happy are you with your beard density?",
    Skin: "How happy are you with your skin?",
    "Weight or fitness": "How happy are you with your weight and fitness progress?"
  };
  const RATINGS = ["Very unhappy", "Unhappy", "Okay", "Happy", "Very happy"];
  const app = document.getElementById("app");
  let state = null;
  let sampleMode = false;
  let message = "";

  function toISO(date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  }

  function todayISO() {
    return toISO(new Date());
  }

  function fromISO(value) {
    const parts = value.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function dayNumber(value) {
    return Date.UTC(...value.split("-").map((part, index) => index === 1 ? Number(part) - 1 : Number(part))) / DAY_MS;
  }

  function daysBetween(start, end) {
    return dayNumber(end) - dayNumber(start);
  }

  function addDays(value, amount) {
    const date = fromISO(value);
    date.setDate(date.getDate() + amount);
    return toISO(date);
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = fromISO(value);
    return !Number.isNaN(date.getTime()) && toISO(date) === value;
  }

  function isValidState(value) {
    return Boolean(
      value &&
      typeof value === "object" &&
      Object.hasOwn(GOALS, value.goal) &&
      validDate(value.start) &&
      value.start <= todayISO() &&
      Array.isArray(value.done) &&
      value.done.every(date => validDate(date) && daysBetween(value.start, date) >= 0 && daysBetween(value.start, date) < TOTAL_DAYS) &&
      Array.isArray(value.checks) &&
      value.checks.length > 0 &&
      value.checks.every(check => Number.isInteger(check.day) && check.day >= 1 && Number.isInteger(check.r) && check.r >= 1 && check.r <= 5) &&
      value.checks[0].day === 1
    );
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      if (!isValidState(parsed)) {
        message = "Saved tracker data could not be read. You can start a fresh tracker; the saved browser data has not been deleted.";
        return null;
      }
      return parsed;
    } catch (error) {
      message = "This browser could not read saved tracker data. You can start a fresh tracker; the saved browser data has not been deleted.";
      return null;
    }
  }

  function saveState() {
    if (sampleMode) return true;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      message = "This browser could not save your progress. Your latest changes may be lost when you close this page.";
      return false;
    }
  }

  function shell(content) {
    return `<header class="topbar">
      <div class="wordmark"><span class="wordmark-mark" aria-hidden="true">F</span> Fair Trial</div>
      <span class="privacy-pill">Private by design · no account</span>
    </header>${content}`;
  }

  function ratingOptions(id, selected = "") {
    return `<select id="${id}" required>
      <option value="">Choose a rating</option>
      ${RATINGS.map((rating, index) => `<option value="${index + 1}" ${Number(selected) === index + 1 ? "selected" : ""}>${index + 1} · ${rating}</option>`).join("")}
    </select>`;
  }

  function renderSetup() {
    app.innerHTML = shell(`
      <section class="hero">
        <p class="eyebrow">A 12-week routine companion</p>
        <h1>Give your routine a fair trial.</h1>
        <p class="hero-copy">It can be hard to know what to expect or whether a routine is working. Track the days you follow it, check in every four weeks, and use your own progress to decide what to do next.</p>
      </section>
      <section class="card">
        <div class="card-heading">
          <div><p class="eyebrow">Start here</p><h2>Make this trial yours</h2></div>
          <span class="privacy-pill">Saved on this device</span>
        </div>
        <p class="muted">No name, phone number, or account needed. Pick the area you want to track and rate how it feels today.</p>
        <div class="form-grid">
          <label>What are you tracking?
            <select id="goal">${Object.keys(GOALS).map(goal => `<option>${escapeHTML(goal)}</option>`).join("")}</select>
          </label>
          <label>Trial start date
            <input id="start-date" type="date" value="${todayISO()}" max="${todayISO()}" required>
          </label>
          <label class="full-width">Your day-one rating
            ${ratingOptions("baseline")}
            <span class="helper">Use the same 1–5 scale at each check-in. There are no right or wrong answers.</span>
          </label>
        </div>
        <div class="action-row">
          <button class="primary" id="start-trial">Start my 12 weeks</button>
          <button class="quiet-button" id="show-sample">Explore a sample</button>
        </div>
        <p class="message" role="alert">${escapeHTML(message)}</p>
      </section>
      <section class="card">
        <p class="eyebrow">What to expect</p><h2>A little time, a clearer picture</h2>
        <div class="expectation-grid">
          <article class="expectation"><span class="expectation-number">01 · DAILY</span><h3>Mark your routine</h3><p>Tap the day you followed your routine. Missed days are okay—just be honest.</p></article>
          <article class="expectation"><span class="expectation-number">02 · WEEK 4</span><h3>First check-in</h3><p>Rate how you feel again. Early changes can be subtle, so keep following product directions.</p></article>
          <article class="expectation"><span class="expectation-number">03 · WEEK 8</span><h3>Compare your ratings</h3><p>Look at your personal change alongside how consistently you followed your routine.</p></article>
          <article class="expectation"><span class="expectation-number">04 · WEEK 12</span><h3>Choose your next step</h3><p>Use your record to decide whether to continue as directed or talk with a doctor.</p></article>
        </div>
      </section>
      ${footer()}`);

    document.getElementById("start-trial").addEventListener("click", () => {
      const start = document.getElementById("start-date").value;
      const baseline = Number(document.getElementById("baseline").value);
      if (!validDate(start) || start > todayISO() || !baseline) {
        message = "Choose a start date up to today and a day-one rating to begin.";
        renderSetup();
        return;
      }
      message = "";
      sampleMode = false;
      state = { goal: document.getElementById("goal").value, start, done: [], checks: [{ day: 1, r: baseline }] };
      saveState();
      renderDashboard();
    });

    document.getElementById("show-sample").addEventListener("click", showSample);
  }

  function footer() {
    return `<footer class="footer">
      <p>Fair Trial is a student prototype built with Claude. It is not affiliated with or approved by Man Matters, and it is not medical advice.</p>
      <p>Your entries stay in this browser on this device. Avoid using a shared device if you want to keep them private.</p>
    </footer>`;
  }

  function showSample() {
    sampleMode = true;
    message = "";
    const start = addDays(todayISO(), -59);
    const done = [];
    for (let index = 0; index < 60; index += 1) {
      if (index % 6 !== 4) done.push(addDays(start, index));
    }
    state = { goal: "Hair", start, done, checks: [{ day: 1, r: 2 }, { day: 29, r: 2 }, { day: 57, r: 3 }] };
    renderDashboard();
  }

  function currentDay() {
    return daysBetween(state.start, todayISO()) + 1;
  }

  function completionStats(day) {
    const elapsed = Math.max(0, Math.min(day, TOTAL_DAYS));
    const denominator = Math.max(1, Math.min(elapsed, TOTAL_DAYS));
    const marked = state.done.filter(date => daysBetween(state.start, date) < TOTAL_DAYS).length;
    const percentage = Math.min(100, Math.round(marked / denominator * 100));
    let streak = 0;
    const streakAnchor = state.done.includes(todayISO()) ? todayISO() : addDays(todayISO(), -1);
    for (let index = 0; index < 84; index += 1) {
      const date = addDays(streakAnchor, -index);
      if (daysBetween(state.start, date) < 0 || daysBetween(state.start, date) >= TOTAL_DAYS || !state.done.includes(date)) break;
      streak += 1;
    }
    return { marked, denominator, percentage, streak };
  }

  function recommendation(day, percentage) {
    const first = state.checks[0];
    const latest = state.checks[state.checks.length - 1];
    const change = latest.r - first.r;
    if (day < 14) {
      return { title: "Build the habit first", text: "It is early to judge change. Focus on following the product directions and recording your routine. Your first check-in opens after four weeks.", consistent: false };
    }
    if (percentage < 70) {
      return { title: "Work on consistency before judging", text: `You have marked ${percentage}% of elapsed trial days. Missed days can make it harder to understand your experience. Try linking your routine to a daily habit, and follow the product label.` , consistent: false };
    }
    if (day < 56 || latest.day < 50) {
      return { title: "Keep going and check in again", text: `You have marked ${percentage}% of elapsed trial days. Your latest rating is ${change > 0 ? "higher" : change < 0 ? "lower" : "the same"} as day one. A longer observation can give you more context; follow the product label and ask a doctor if unsure.`, consistent: true };
    }
    if (change > 0) {
      return { title: "You report an improvement", text: `Your rating moved from ${first.r} to ${latest.r} out of 5, and you marked ${percentage}% of elapsed trial days. This is your personal report, not a medical measurement.`, consistent: true };
    }
    return { title: "Consider talking with a doctor", text: `You marked ${percentage}% of elapsed trial days, but your rating ${change < 0 ? "is lower" : "has not changed"} from day one. Consider discussing your experience with a doctor before deciding whether to continue or buy more.`, consistent: false };
  }

  function renderCalendar(day) {
    const weekdayLabels = ["M", "T", "W", "T", "F", "S", "S"];
    const done = new Set(state.done);
    const today = todayISO();
    const firstWeekday = (fromISO(state.start).getDay() + 6) % 7;
    let rows = "";
    for (let week = 0; week < 12; week += 1) {
      let cells = "";
      for (let weekday = 0; weekday < 7; weekday += 1) {
        const index = week * 7 + weekday;
        const date = addDays(state.start, index);
        const isFuture = date > today;
        const classes = ["day-cell", done.has(date) ? "done" : "", date === today ? "today" : "", isFuture ? "future" : ""].filter(Boolean).join(" ");
        if (week === 0 && weekday < firstWeekday) {
          cells += `<span class="day-cell outside" aria-hidden="true"></span>`;
        } else {
          cells += `<span class="${classes}" aria-label="Day ${index + 1}${done.has(date) ? ", routine marked" : ""}${date === today ? ", today" : ""}${isFuture ? ", upcoming" : ""}">${index + 1}</span>`;
        }
      }
      rows += `<div class="calendar-row"><span class="week-label">W${week + 1}</span>${cells}</div>`;
    }
    return `<div class="calendar-wrap" role="img" aria-label="84-day routine calendar, ${state.done.length} days marked">
      <div class="calendar-head"><span>WEEK</span>${weekdayLabels.map(label => `<span>${label}</span>`).join("")}</div>${rows}
      <div class="calendar-legend"><span class="legend-item"><i class="legend-dot filled"></i> Routine marked</span><span class="legend-item"><i class="legend-dot current"></i> Today</span><span class="legend-item"><i class="legend-dot"></i> Not marked</span></div>
    </div>`;
  }

  function renderMilestones(day) {
    const steps = [
      { day: 1, title: "Day 1", note: "Starting rating" },
      { day: 29, title: "Week 4", note: "First check-in" },
      { day: 57, title: "Week 8", note: "Compare progress" },
      { day: 85, title: "Week 12", note: "Review your trial" }
    ];
    return `<div class="milestone-list">${steps.map((step, index) => {
      const completed = index === 0 || state.checks.some(check => check.day >= step.day - 2 && check.day <= step.day + 7);
      const active = !completed && day >= step.day - 7 && (index === steps.length - 1 || day < steps[index + 1].day);
      return `<div class="milestone ${completed ? "done" : ""} ${active ? "active" : ""}"><strong>${step.title}</strong><span>${step.note}${completed && index > 0 ? " · done" : ""}</span></div>`;
    }).join("")}</div>`;
  }

  function reminderTimeValue() {
    try {
      return localStorage.getItem(`${STORAGE_KEY}-reminder-time`) || "21:00";
    } catch (error) {
      message = "This browser cannot save a reminder time. You can still download a calendar reminder for your selected time.";
      return "21:00";
    }
  }

  function renderCheckins(day) {
    const latest = state.checks[state.checks.length - 1];
    const due = day >= latest.day + CHECK_IN_GAP;
    const checkins = state.checks.map((check, index) => `<div class="checkin-item">
      <span><strong>${check.day === 1 ? "Day 1 · Starting point" : `Day ${check.day} · Check-in ${index}`}</strong><br><span class="muted">${RATINGS[check.r - 1]}</span></span>
      <span class="rating-stars" aria-label="${check.r} out of 5">${"★".repeat(check.r)}${"☆".repeat(5 - check.r)}</span>
    </div>`).join("");
    const form = due
      ? `<div class="checkin-form">
          <label>${escapeHTML(GOALS[state.goal])}${ratingOptions("checkin-rating")}</label>
          <button class="primary" id="save-checkin">Save check-in</button>
        </div><p class="helper">Rate how you feel today. Comparing at four-week intervals can help keep day-to-day ups and downs in perspective.</p>`
      : `<p class="notice">Your next check-in opens on day ${latest.day + CHECK_IN_GAP}. Your starting rating is ${RATINGS[state.checks[0].r - 1].toLowerCase()}.</p>`;
    return `<section class="card">
      <p class="eyebrow">Four-week check-ins</p><h2>How are you feeling about your ${escapeHTML(state.goal.toLowerCase())}?</h2>
      <div class="checkin-list">${checkins}</div>${form}
    </section>`;
  }

  function buildICS(time = reminderTimeValue()) {
    const [hour, minute] = time.split(":").map(Number);
    const start = fromISO(todayISO());
    start.setHours(hour, minute, 0, 0);
    const end = new Date(start.getTime() + 15 * 60 * 1000);
    const stamp = date => `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}T${String(date.getHours()).padStart(2, "0")}${String(date.getMinutes()).padStart(2, "0")}00`;
    const utcStamp = date => `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, "0")}${String(date.getUTCDate()).padStart(2, "0")}T${String(date.getUTCHours()).padStart(2, "0")}${String(date.getUTCMinutes()).padStart(2, "0")}${String(date.getUTCSeconds()).padStart(2, "0")}Z`;
    const until = fromISO(addDays(todayISO(), Math.max(0, TOTAL_DAYS - Math.max(0, currentDay() - 1) - 1)));
    until.setHours(23, 59, 59, 0);
    return [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Fair Trial//Routine Reminder//EN",
      "CALSCALE:GREGORIAN", "BEGIN:VEVENT", `DTSTAMP:${utcStamp(new Date())}`,
      `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `RRULE:FREQ=DAILY;UNTIL=${stamp(until)}`,
      "SUMMARY:Fair Trial: follow my routine", "DESCRIPTION:Follow the product directions and mark your Fair Trial routine.",
      "BEGIN:VALARM", "TRIGGER:-PT0M", "ACTION:DISPLAY", "DESCRIPTION:Time for your routine", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
  }

  function downloadFile(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadCSV() {
    const rows = [
      ["Fair Trial progress summary"],
      ["Routine area", state.goal],
      ["Trial start date", state.start],
      ["Days marked", state.done.length],
      ["Check-in day", "Rating out of 5"],
      ...state.checks.map(check => [check.day, check.r])
    ];
    const csv = rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    downloadFile("fair-trial-progress.csv", `\uFEFF${csv}`, "text/csv;charset=utf-8");
  }

  function renderDashboard() {
    if (!state) return renderSetup();
    const day = currentDay();
    const stats = completionStats(day);
    const verdict = recommendation(day, stats.percentage);
    const today = todayISO();
    const yesterday = addDays(today, -1);
    const todayDone = state.done.includes(today);
    const yesterdayDone = state.done.includes(yesterday);
    const activeDay = day >= 1 && day <= TOTAL_DAYS;
    const nextCheckinDay = state.checks[state.checks.length - 1].day + CHECK_IN_GAP;
    const completed = day > TOTAL_DAYS;
    const sampleNotice = sampleMode ? `<aside class="sample-banner"><p><strong>Sample data</strong> · This example will not be saved.</p><button class="button-small" id="exit-sample">Exit sample</button></aside>` : "";
    const markControls = activeDay ? `<div class="action-row" style="margin-top:20px">
      <button class="primary" id="mark-today">${todayDone ? "Undo today" : "I did my routine today"}</button>
      ${day > 1 ? `<button id="mark-yesterday">${yesterdayDone ? "Undo yesterday" : "I did it yesterday"}</button>` : ""}
    </div>` : `<p class="notice">Your 12-week calendar is complete. You can still add a final check-in and download your summary.</p>`;

    app.innerHTML = shell(`${sampleNotice}
      <section class="dashboard-hero">
        <div><p class="eyebrow">${completed ? "Your trial is complete" : "Your progress, at a glance"}</p><h1>${completed ? "Your 12 weeks are in." : `Day ${Math.max(1, day)} of 84`}</h1><p>${escapeHTML(state.goal)} routine · Started ${escapeHTML(state.start)}</p></div>
        <span class="day-chip">${completed ? "Trial complete" : `Next check-in · Day ${nextCheckinDay}`}</span>
      </section>
      <section class="stats-grid" aria-label="Routine summary">
        <div class="stat"><span class="stat-value">${stats.marked}</span><span class="stat-label">days marked</span></div>
        <div class="stat"><span class="stat-value">${stats.percentage}%</span><span class="stat-label">of elapsed trial days</span></div>
        <div class="stat"><span class="stat-value">${stats.streak}</span><span class="stat-label">day current streak</span></div>
      </section>
      <section class="card">
        <div class="card-heading"><div><p class="eyebrow">Your daily log</p><h2>Show up, one day at a time</h2><p class="helper">Mark a day if you followed your product's directions. You can correct today or yesterday.</p></div></div>
        ${renderCalendar(day)}
        ${markControls}
      </section>
      <section class="card recommendation ${verdict.consistent ? "consistent" : ""}" aria-live="polite">
        <p class="recommendation-tag">Your current read</p><h2>${escapeHTML(verdict.title)}</h2><p>${escapeHTML(verdict.text)}</p>
        <p class="helper">The 70% consistency guide is a prototype rule, not a medical cutoff. This reflection is not a diagnosis or a prediction of results. Check the product label for expected timelines.</p>
      </section>
      <section class="card">
        <p class="eyebrow">Your 12-week roadmap</p><h2>What happens when</h2>
        <p class="muted">People and products differ. Four-week check-ins are prompts, not promises about when you should see a change.</p>
        ${renderMilestones(day)}
      </section>
      ${renderCheckins(day)}
      <section class="card">
        <p class="eyebrow">Make it a daily habit</p><h2>Set a calendar reminder</h2>
        ${activeDay ? `<p class="muted">Choose a time and download a reminder you can add to your calendar. It repeats daily through the end of your 12-week trial.</p>
        <div class="reminder-box">
          <label for="reminder-time">Reminder time
            <input id="reminder-time" type="time" value="${escapeHTML(reminderTimeValue())}">
          </label>
          <p class="helper">The reminder is created on this device. Your calendar app may ask you to confirm it.</p>
          <div class="action-row"><button class="primary" id="download-reminder">Download calendar reminder</button></div>
        </div>` : `<p class="notice">Your 12-week reminder period has ended.</p>`}
      </section>
      <section class="card side-effects">
        <p class="eyebrow">Listen to your body</p><h2>Side effects or irritation?</h2>
        <p>If you notice an unwanted effect, stop using the product and contact a doctor or pharmacist for advice. Follow any safety instructions on the product label.</p>
        <p class="urgent">Get urgent medical help for trouble breathing or swelling of the face or throat.</p>
      </section>
      <section class="card">
        <p class="eyebrow">Your data, your choice</p><h2>Take your notes with you</h2>
        <p class="muted">Download a simple CSV summary to keep or discuss with a healthcare professional. It includes your routine area, dates, and ratings—no name or contact details.</p>
        <div class="action-row"><button id="export-summary">Download progress summary</button><button class="danger-button" id="delete-data">${sampleMode ? "Start my own trial" : "Delete my data"}</button></div>
        <p class="message" role="alert">${escapeHTML(message)}</p>
      </section>
      ${footer()}`);

    const mark = date => {
      const index = state.done.indexOf(date);
      if (index >= 0) state.done.splice(index, 1);
      else state.done.push(date);
      state.done.sort();
      message = "";
      saveState();
      renderDashboard();
    };

    const todayButton = document.getElementById("mark-today");
    if (todayButton) todayButton.addEventListener("click", () => mark(today));
    const yesterdayButton = document.getElementById("mark-yesterday");
    if (yesterdayButton) yesterdayButton.addEventListener("click", () => mark(yesterday));

    const checkinButton = document.getElementById("save-checkin");
    if (checkinButton) checkinButton.addEventListener("click", () => {
      const rating = Number(document.getElementById("checkin-rating").value);
      if (!rating) {
        message = "Choose a rating before saving your check-in.";
        renderDashboard();
        return;
      }
      state.checks.push({ day: Math.max(1, day), r: rating });
      message = "";
      saveState();
      renderDashboard();
    });

    const reminderButton = document.getElementById("download-reminder");
    if (reminderButton) reminderButton.addEventListener("click", () => {
      const time = document.getElementById("reminder-time").value || "21:00";
      if (!sampleMode) {
        try {
          localStorage.setItem(`${STORAGE_KEY}-reminder-time`, time);
        } catch (error) {
          message = "Your calendar reminder was downloaded, but this browser could not save the selected time.";
        }
      }
      downloadFile("fair-trial-daily-reminder.ics", buildICS(time), "text/calendar;charset=utf-8");
      renderDashboard();
    });
    document.getElementById("export-summary").addEventListener("click", downloadCSV);
    document.getElementById("delete-data").addEventListener("click", () => {
      if (sampleMode) {
        sampleMode = false;
        state = loadState();
        message = "";
        renderDashboard();
        return;
      }
      if (!window.confirm("Delete your Fair Trial data saved in this browser? This cannot be undone.")) return;
      try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(`${STORAGE_KEY}-reminder-time`);
      } catch (error) {
        message = "This browser could not delete your saved data. You can try clearing this site's storage in your browser settings.";
        renderDashboard();
        return;
      }
      state = null;
      message = "";
      renderSetup();
    });
    const exitSample = document.getElementById("exit-sample");
    if (exitSample) exitSample.addEventListener("click", () => {
      sampleMode = false;
      state = loadState();
      message = "";
      renderDashboard();
    });
  }

  state = loadState();
  renderDashboard();
})();
