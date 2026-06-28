const TASKS_KEY = "daily-tasks";
const SCHEDULES_KEY = "daily-schedules";

const $ = (sel) => document.querySelector(sel);

const todayEl = $("#today");
const summaryEl = $("#summary");
const addForm = $("#add-form");
const taskInput = $("#task-input");
const taskList = $("#task-list");
const emptyState = $("#empty-state");
const footer = $("#footer");
const clearDoneBtn = $("#clear-done");
const filterBtns = document.querySelectorAll(".filter");

const viewTabs = document.querySelectorAll(".view-tab");
const tasksView = $("#tasks-view");
const scheduleView = $("#schedule-view");

const calTitle = $("#cal-title");
const calGrid = $("#cal-grid");
const calPrev = $("#cal-prev");
const calNext = $("#cal-next");
const scheduleHeading = $("#schedule-heading");
const scheduleForm = $("#schedule-form");
const scheduleInput = $("#schedule-input");
const scheduleTime = $("#schedule-time");
const scheduleList = $("#schedule-list");
const scheduleEmpty = $("#schedule-empty");

let tasks = loadTasks();
let schedules = loadSchedules();
let filter = "all";
let activeView = "tasks";

const today = startOfDay(new Date());
let selectedDate = toDateKey(today);
let calYear = today.getFullYear();
let calMonth = today.getMonth();

init();

function init() {
  todayEl.textContent = formatLongDate(today);
  render();
  bindEvents();
}

function bindEvents() {
  addForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = taskInput.value.trim();
    if (!text) return;

    tasks.unshift({
      id: crypto.randomUUID(),
      text,
      done: false,
      createdAt: Date.now(),
    });

    taskInput.value = "";
    saveAndRenderTasks();
    taskInput.focus();
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filter = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", active);
      });
      renderTasks();
    });
  });

  clearDoneBtn.addEventListener("click", () => {
    tasks = tasks.filter((t) => !t.done);
    saveAndRenderTasks();
  });

  viewTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeView = tab.dataset.view;
      viewTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", active);
      });
      tasksView.hidden = activeView !== "tasks";
      scheduleView.hidden = activeView !== "schedule";
      if (activeView === "schedule") renderScheduleView();
    });
  });

  calPrev.addEventListener("click", () => {
    calMonth -= 1;
    if (calMonth < 0) {
      calMonth = 11;
      calYear -= 1;
    }
    renderCalendar();
  });

  calNext.addEventListener("click", () => {
    calMonth += 1;
    if (calMonth > 11) {
      calMonth = 0;
      calYear += 1;
    }
    renderCalendar();
  });

  scheduleForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = scheduleInput.value.trim();
    if (!title) return;

    schedules.push({
      id: crypto.randomUUID(),
      title,
      date: selectedDate,
      time: scheduleTime.value || null,
      createdAt: Date.now(),
    });

    scheduleInput.value = "";
    scheduleTime.value = "";
    saveSchedules();
    renderCalendar();
    renderScheduleList();
    summaryEl.textContent = formatScheduleSummary();
    scheduleInput.focus();
  });
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(TASKS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function loadSchedules() {
  try {
    const raw = localStorage.getItem(SCHEDULES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
}

function saveSchedules() {
  localStorage.setItem(SCHEDULES_KEY, JSON.stringify(schedules));
}

function saveAndRenderTasks() {
  saveTasks();
  renderTasks();
}

function render() {
  renderTasks();
  if (activeView === "schedule") renderScheduleView();
}

function visibleTasks() {
  switch (filter) {
    case "active":
      return tasks.filter((t) => !t.done);
    case "done":
      return tasks.filter((t) => t.done);
    default:
      return tasks;
  }
}

function renderTasks() {
  const visible = visibleTasks();
  const remaining = tasks.filter((t) => !t.done).length;

  summaryEl.textContent =
    activeView === "schedule"
      ? formatScheduleSummary()
      : remaining === 0
        ? tasks.length === 0
          ? "0 tasks remaining"
          : "All done for today"
        : `${remaining} task${remaining === 1 ? "" : "s"} remaining`;

  taskList.innerHTML = "";

  visible.forEach((task) => {
    const li = document.createElement("li");
    li.className = `task-item${task.done ? " done" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.done;
    checkbox.setAttribute("aria-label", `Mark "${task.text}" as ${task.done ? "incomplete" : "complete"}`);
    checkbox.addEventListener("change", () => {
      task.done = checkbox.checked;
      saveAndRenderTasks();
    });

    const span = document.createElement("span");
    span.className = "task-text";
    span.textContent = task.text;

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "task-delete";
    deleteBtn.setAttribute("aria-label", `Delete "${task.text}"`);
    deleteBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`;
    deleteBtn.addEventListener("click", () => {
      tasks = tasks.filter((t) => t.id !== task.id);
      saveAndRenderTasks();
    });

    li.append(checkbox, span, deleteBtn);
    taskList.appendChild(li);
  });

  const showEmpty = visible.length === 0;
  emptyState.hidden = !showEmpty;
  if (showEmpty) {
    emptyState.querySelector(".empty-title").textContent =
      filter === "done" ? "No completed tasks" : filter === "active" ? "No active tasks" : "Nothing here yet";
    emptyState.querySelector(".empty-hint").textContent =
      filter === "all"
        ? "Add a task above to start your day."
        : filter === "active"
          ? "You're all caught up."
          : "Completed tasks will show up here.";
  }

  footer.hidden = tasks.filter((t) => t.done).length === 0;
}

function renderScheduleView() {
  summaryEl.textContent = formatScheduleSummary();
  renderCalendar();
  renderScheduleList();
}

function formatScheduleSummary() {
  const todayEvents = schedulesForDate(toDateKey(today)).length;
  if (todayEvents === 0) return "No events today";
  return `${todayEvents} event${todayEvents === 1 ? "" : "s"} today`;
}

function renderCalendar() {
  calTitle.textContent = new Date(calYear, calMonth, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  calGrid.innerHTML = "";

  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const todayKey = toDateKey(today);

  for (let i = 0; i < firstDay; i++) {
    calGrid.appendChild(document.createElement("span"));
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = toDateKey(new Date(calYear, calMonth, day));
    const count = schedulesForDate(dateKey).length;
    const isToday = dateKey === todayKey;
    const isSelected = dateKey === selectedDate;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-day";
    if (isToday) btn.classList.add("today");
    if (isSelected) btn.classList.add("selected");
    if (count > 0) btn.classList.add("has-events");

    btn.setAttribute("role", "gridcell");
    btn.setAttribute("aria-label", `${formatLongDate(new Date(calYear, calMonth, day))}${count ? `, ${count} event${count === 1 ? "" : "s"}` : ""}`);
    btn.dataset.date = dateKey;

    const num = document.createElement("span");
    num.className = "cal-day-num";
    num.textContent = day;
    btn.appendChild(num);

    if (count > 0) {
      const dot = document.createElement("span");
      dot.className = "cal-dot";
      dot.setAttribute("aria-hidden", "true");
      btn.appendChild(dot);
    }

    btn.addEventListener("click", () => {
      selectedDate = dateKey;
      renderCalendar();
      renderScheduleList();
    });

    calGrid.appendChild(btn);
  }
}

function renderScheduleList() {
  const date = parseDateKey(selectedDate);
  scheduleHeading.textContent = isSameDay(date, today)
    ? "Today's schedule"
    : formatLongDate(date);

  const items = schedulesForDate(selectedDate).sort((a, b) => {
    if (!a.time && !b.time) return a.createdAt - b.createdAt;
    if (!a.time) return 1;
    if (!b.time) return -1;
    return a.time.localeCompare(b.time);
  });

  scheduleList.innerHTML = "";

  items.forEach((item) => {
    const li = document.createElement("li");
    li.className = "schedule-item";

    const timeEl = document.createElement("span");
    timeEl.className = "schedule-time";
    timeEl.textContent = item.time ? formatTime(item.time) : "All day";

    const titleEl = document.createElement("span");
    titleEl.className = "schedule-title";
    titleEl.textContent = item.title;

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "task-delete";
    deleteBtn.setAttribute("aria-label", `Delete "${item.title}"`);
    deleteBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`;
    deleteBtn.addEventListener("click", () => {
      schedules = schedules.filter((s) => s.id !== item.id);
      saveSchedules();
      renderCalendar();
      renderScheduleList();
      if (activeView === "schedule") summaryEl.textContent = formatScheduleSummary();
    });

    li.append(timeEl, titleEl, deleteBtn);
    scheduleList.appendChild(li);
  });

  scheduleEmpty.hidden = items.length > 0;
}

function schedulesForDate(dateKey) {
  return schedules.filter((s) => s.date === dateKey);
}

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDateKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function formatLongDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function formatTime(time24) {
  const [h, m] = time24.split(":").map(Number);
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}
