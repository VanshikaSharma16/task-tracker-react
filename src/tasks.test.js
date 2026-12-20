import {
  cleanText,
  countTasks,
  dueStatus,
  formatDue,
  tasksReducer,
  visibleTasks,
} from "./tasks";
import { LEGACY_KEY, STORAGE_KEY, loadTasks, parseTasks, saveTasks } from "./storage";

const task = (over) => ({
  id: "x",
  text: "Task",
  completed: false,
  priority: "medium",
  due: null,
  createdAt: 1,
  completedAt: null,
  ...over,
});

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v);
    },
    removeItem: (k) => {
      delete data[k];
    },
    data,
  };
}

describe("tasksReducer", () => {
  test("adds a cleaned-up task to the top", () => {
    const tasks = tasksReducer([task({ id: "old" })], {
      type: "add",
      id: "new",
      text: "  Buy   milk ",
      priority: "high",
      due: "2026-12-25",
      now: 5,
    });
    expect(tasks[0]).toEqual({
      id: "new",
      text: "Buy milk",
      completed: false,
      priority: "high",
      due: "2026-12-25",
      createdAt: 5,
      completedAt: null,
    });
    expect(tasks).toHaveLength(2);
  });

  test("ignores blank tasks and fixes bad priority or date", () => {
    expect(tasksReducer([], { type: "add", text: "   " })).toEqual([]);
    const [t] = tasksReducer([], { type: "add", text: "A", priority: "urgent", due: "tomorrow" });
    expect(t.priority).toBe("medium");
    expect(t.due).toBeNull();
  });

  test("toggles a task both ways", () => {
    const done = tasksReducer([task()], { type: "toggle", id: "x", now: 9 });
    expect(done[0]).toMatchObject({ completed: true, completedAt: 9 });
    const undone = tasksReducer(done, { type: "toggle", id: "x" });
    expect(undone[0]).toMatchObject({ completed: false, completedAt: null });
  });

  test("updates text, priority and due date, but never to empty text", () => {
    const [t] = tasksReducer([task()], {
      type: "update",
      id: "x",
      changes: { text: "  ", priority: "low", due: "2027-01-02" },
    });
    expect(t).toMatchObject({ text: "Task", priority: "low", due: "2027-01-02" });
    const [cleared] = tasksReducer([t], { type: "update", id: "x", changes: { due: null } });
    expect(cleared.due).toBeNull();
  });

  test("deletes and clears", () => {
    const list = [task({ id: "a" }), task({ id: "b", completed: true })];
    expect(tasksReducer(list, { type: "delete", id: "a" }).map((t) => t.id)).toEqual(["b"]);
    expect(tasksReducer(list, { type: "clearCompleted" }).map((t) => t.id)).toEqual(["a"]);
    expect(tasksReducer(list, { type: "clearAll" })).toEqual([]);
    expect(tasksReducer(list, { type: "replace", tasks: [] })).toEqual([]);
    expect(tasksReducer(list, { type: "nonsense" })).toBe(list);
  });
});

describe("visibleTasks", () => {
  const list = [
    task({ id: "a", text: "Write report", priority: "low", due: "2026-12-30", createdAt: 1 }),
    task({ id: "b", text: "Call bank", priority: "high", createdAt: 2 }),
    task({ id: "c", text: "Pay rent", priority: "medium", due: "2026-12-21", createdAt: 3 }),
    task({ id: "d", text: "Read book", completed: true, priority: "high", createdAt: 4 }),
  ];
  const ids = (opts) => visibleTasks(list, opts).map((t) => t.id);

  test("shows newest first, with finished tasks last", () => {
    expect(ids()).toEqual(["c", "b", "a", "d"]);
  });

  test("filters by status", () => {
    expect(ids({ filter: "active" })).toEqual(["c", "b", "a"]);
    expect(ids({ filter: "completed" })).toEqual(["d"]);
  });

  test("searches without caring about case", () => {
    expect(ids({ query: "  RE" })).toEqual(["c", "a", "d"]);
  });

  test("sorts by due date (no date last) and by priority", () => {
    expect(ids({ sort: "due" })).toEqual(["c", "a", "b", "d"]);
    expect(ids({ sort: "priority" })).toEqual(["b", "c", "a", "d"]);
  });

  test("counts tasks", () => {
    expect(countTasks(list)).toEqual({ all: 4, active: 3, completed: 1 });
  });
});

describe("due dates", () => {
  const today = "2026-12-20";

  test("knows overdue, today and upcoming", () => {
    expect(dueStatus(null, today)).toBeNull();
    expect(dueStatus("2026-12-19", today)).toBe("overdue");
    expect(dueStatus("2026-12-20", today)).toBe("today");
    expect(dueStatus("2027-01-01", today)).toBe("upcoming");
  });

  test("formats dates in plain words", () => {
    expect(formatDue("2026-12-20", today)).toBe("Due today");
    expect(formatDue("2026-12-21", today)).toBe("Due tomorrow");
    expect(formatDue("2026-12-24", today)).toBe("Due 24 Dec");
    expect(formatDue("2026-12-01", today)).toBe("Overdue · 1 Dec");
    expect(formatDue("2027-01-05", today)).toBe("Due 5 Jan 2027");
    expect(formatDue("2027-01-01", "2026-12-31")).toBe("Due tomorrow");
  });

  test("cleanText trims and limits length", () => {
    expect(cleanText(" a \n b ")).toBe("a b");
    expect(cleanText("x".repeat(300))).toHaveLength(200);
  });
});

describe("storage", () => {
  test("moves tasks saved by the first version of the app", () => {
    const storage = memoryStorage({
      [LEGACY_KEY]: JSON.stringify([
        { id: 1700000000000, text: "Old task", completed: true },
        { id: 1700000000001, text: "Another", completed: false },
      ]),
    });
    const tasks = loadTasks(storage);
    expect(tasks).toEqual([
      expect.objectContaining({ id: "1700000000000", text: "Old task", completed: true, priority: "medium", createdAt: 1700000000000 }),
      expect.objectContaining({ id: "1700000000001", text: "Another", completed: false }),
    ]);
    saveTasks(tasks, storage);
    expect(storage.data[LEGACY_KEY]).toBeUndefined();
    expect(JSON.parse(storage.data[STORAGE_KEY])).toHaveLength(2);
  });

  test("survives broken or odd saved data", () => {
    expect(parseTasks("not json")).toEqual([]);
    expect(parseTasks('{"a":1}')).toEqual([]);
    const tasks = parseTasks(JSON.stringify([null, { text: "" }, { id: "s", text: "Ok" }, { id: "s", text: "Dup" }]));
    expect(tasks.map((t) => t.text)).toEqual(["Ok", "Dup"]);
    expect(new Set(tasks.map((t) => t.id)).size).toBe(2);
  });

  test("keeps working when storage throws", () => {
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("full");
      },
      removeItem: () => {},
    };
    expect(loadTasks(broken)).toEqual([]);
    expect(() => saveTasks([task()], broken)).not.toThrow();
  });
});
