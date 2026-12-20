// Saving tasks in the browser's localStorage.

import { cleanText, newId, validDue, validPriority } from "./tasks";

export const STORAGE_KEY = "taskTracker.tasks";
// Version 1 of the app saved { id, text, completed } objects under "tasks".
export const LEGACY_KEY = "tasks";

function defaultStorage() {
  try {
    return window.localStorage;
  } catch {
    return null; // storage can be blocked, for example in some private windows
  }
}

// Turns whatever was stored into a valid task, or null if it can't be used.
export function normalizeTask(raw, index = 0) {
  if (!raw || typeof raw !== "object") return null;
  const text = cleanText(raw.text);
  if (!text) return null;
  const legacyTime = typeof raw.id === "number" ? raw.id : null; // v1 used Date.now() as the id
  const completed = Boolean(raw.completed);
  return {
    id: typeof raw.id === "string" || typeof raw.id === "number" ? String(raw.id) : newId(),
    text,
    completed,
    priority: validPriority(raw.priority),
    due: validDue(raw.due),
    createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : legacyTime ?? Date.now() - index,
    completedAt: completed && Number.isFinite(raw.completedAt) ? raw.completedAt : null,
  };
}

export function parseTasks(json) {
  let data;
  try {
    data = JSON.parse(json);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const seen = new Set();
  const tasks = [];
  data.forEach((raw, i) => {
    const task = normalizeTask(raw, i);
    if (!task) return;
    if (seen.has(task.id)) task.id = newId();
    seen.add(task.id);
    tasks.push(task);
  });
  return tasks;
}

export function loadTasks(storage = defaultStorage()) {
  if (!storage) return [];
  try {
    const saved = storage.getItem(STORAGE_KEY) ?? storage.getItem(LEGACY_KEY);
    return saved ? parseTasks(saved) : [];
  } catch {
    return [];
  }
}

export function saveTasks(tasks, storage = defaultStorage()) {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    storage.removeItem(LEGACY_KEY);
  } catch {
    // Storage full or blocked: the app keeps working, it just won't remember.
  }
}
