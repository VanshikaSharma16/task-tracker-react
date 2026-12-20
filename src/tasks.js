// Task data, the reducer that changes it, and helpers to filter and sort it.
// Everything here is plain JavaScript with no React, so it is easy to test.

export const MAX_LENGTH = 200;

export const PRIORITIES = ["high", "medium", "low"];
export const PRIORITY_LABEL = { high: "High", medium: "Medium", low: "Low" };
const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

export const FILTERS = ["all", "active", "completed"];
export const FILTER_LABEL = { all: "All", active: "Active", completed: "Completed" };

export const SORTS = ["newest", "due", "priority"];
export const SORT_LABEL = { newest: "Newest first", due: "Due date", priority: "Priority" };

export function newId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// Collapses whitespace and trims, so "  buy   milk " becomes "buy milk".
export function cleanText(text) {
  return String(text ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_LENGTH);
}

export function validPriority(priority) {
  return PRIORITIES.includes(priority) ? priority : "medium";
}

// Due dates are stored as "YYYY-MM-DD" strings, the format of <input type="date">.
export function validDue(due) {
  return typeof due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : null;
}

// Today's date in the user's own time zone, as "YYYY-MM-DD".
export function todayString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function tasksReducer(tasks, action) {
  switch (action.type) {
    case "add": {
      const text = cleanText(action.text);
      if (!text) return tasks;
      const task = {
        id: action.id ?? newId(),
        text,
        completed: false,
        priority: validPriority(action.priority),
        due: validDue(action.due),
        createdAt: action.now ?? Date.now(),
        completedAt: null,
      };
      return [task, ...tasks];
    }

    case "toggle":
      return tasks.map((t) =>
        t.id === action.id
          ? { ...t, completed: !t.completed, completedAt: t.completed ? null : action.now ?? Date.now() }
          : t
      );

    case "update":
      return tasks.map((t) => (t.id === action.id ? applyChanges(t, action.changes) : t));

    case "delete":
      return tasks.filter((t) => t.id !== action.id);

    case "clearCompleted":
      return tasks.filter((t) => !t.completed);

    case "clearAll":
      return [];

    // Used for undo, and to pick up changes made in another browser tab.
    case "replace":
      return Array.isArray(action.tasks) ? action.tasks : tasks;

    default:
      return tasks;
  }
}

function applyChanges(task, changes = {}) {
  const next = { ...task };
  if ("text" in changes) {
    const text = cleanText(changes.text);
    if (text) next.text = text; // an empty edit keeps the old text
  }
  if ("priority" in changes) next.priority = validPriority(changes.priority);
  if ("due" in changes) next.due = validDue(changes.due);
  return next;
}

export function countTasks(tasks) {
  const completed = tasks.filter((t) => t.completed).length;
  return { all: tasks.length, active: tasks.length - completed, completed };
}

const NO_DUE = "9999-12-31";

const COMPARE = {
  newest: (a, b) => b.createdAt - a.createdAt,
  due: (a, b) => (a.due ?? NO_DUE).localeCompare(b.due ?? NO_DUE) || b.createdAt - a.createdAt,
  priority: (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || b.createdAt - a.createdAt,
};

// The tasks to show for a filter, search text and sort order.
// Unfinished tasks always come before finished ones.
export function visibleTasks(tasks, { filter = "all", query = "", sort = "newest" } = {}) {
  const q = query.trim().toLowerCase();
  const compare = COMPARE[sort] ?? COMPARE.newest;
  return tasks
    .filter((t) => (filter === "active" ? !t.completed : filter === "completed" ? t.completed : true))
    .filter((t) => !q || t.text.toLowerCase().includes(q))
    .sort((a, b) => Number(a.completed) - Number(b.completed) || compare(a, b));
}

// "overdue", "today", "upcoming", or null when the task has no due date.
export function dueStatus(due, today = todayString()) {
  if (!due) return null;
  if (due < today) return "overdue";
  if (due === today) return "today";
  return "upcoming";
}

function toDate(day) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatDue(due, today = todayString()) {
  if (!due) return "";
  if (due === today) return "Due today";
  const tomorrow = toDate(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (todayString(tomorrow) === due) return "Due tomorrow";
  const date = toDate(due);
  const sameYear = due.slice(0, 4) === today.slice(0, 4);
  const label = date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  return due < today ? `Overdue · ${label}` : `Due ${label}`;
}
