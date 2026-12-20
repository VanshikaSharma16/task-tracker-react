import { useEffect, useMemo, useReducer, useState } from "react";
import "./App.css";
import TaskForm from "./TaskForm";
import TaskItem from "./TaskItem";
import { STORAGE_KEY, loadTasks, saveTasks } from "./storage";
import {
  FILTERS,
  FILTER_LABEL,
  SORTS,
  SORT_LABEL,
  countTasks,
  tasksReducer,
  todayString,
  visibleTasks,
} from "./tasks";

const UNDO_MS = 6000;

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const shorten = (text) => (text.length > 30 ? `${text.slice(0, 29)}…` : text);

export default function App() {
  const [tasks, dispatch] = useReducer(tasksReducer, undefined, () => loadTasks());
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [undo, setUndo] = useState(null); // { message, snapshot }

  const today = todayString();
  const counts = countTasks(tasks);
  const shown = useMemo(() => visibleTasks(tasks, { filter, query, sort }), [tasks, filter, query, sort]);
  const percent = counts.all ? Math.round((counts.completed / counts.all) * 100) : 0;

  useEffect(() => saveTasks(tasks), [tasks]);

  // Keep several open tabs in step: another tab saved, so load its tasks.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) dispatch({ type: "replace", tasks: loadTasks() });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!undo) return undefined;
    const timer = setTimeout(() => setUndo(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [undo]);

  // Runs an action that removes tasks, and offers to bring them back.
  const withUndo = (message, action) => {
    setUndo({ message, snapshot: tasks });
    dispatch(action);
  };

  const restore = () => {
    dispatch({ type: "replace", tasks: undo.snapshot });
    setUndo(null);
  };

  return (
    <div className="page">
      <main className="card">
        <header className="header">
          <h1>Task Tracker</h1>
          {counts.all > 0 ? (
            <>
              <p className="summary">
                {counts.active === 0
                  ? "All done! 🎉"
                  : `${plural(counts.active, "task")} left · ${counts.completed} done`}
              </p>
              <div
                className="progress"
                role="progressbar"
                aria-label="Tasks completed"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
              >
                <div className="progress-bar" style={{ width: `${percent}%` }} />
              </div>
            </>
          ) : (
            <p className="summary">Plan your day, one task at a time.</p>
          )}
        </header>

        <TaskForm onAdd={(task) => dispatch({ type: "add", ...task })} />

        {counts.all > 0 && (
          <div className="toolbar">
            <div className="filters" role="group" aria-label="Show tasks">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`chip${filter === f ? " active" : ""}`}
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                >
                  {FILTER_LABEL[f]} <span className="count">{counts[f]}</span>
                </button>
              ))}
            </div>
            <div className="search-sort">
              <input
                type="search"
                className="text-input small"
                placeholder="Search…"
                aria-label="Search tasks"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select aria-label="Sort tasks" value={sort} onChange={(e) => setSort(e.target.value)}>
                {SORTS.map((s) => (
                  <option key={s} value={s}>
                    {SORT_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {counts.all === 0 ? (
          <p className="empty">No tasks yet. Add your first one above.</p>
        ) : shown.length === 0 ? (
          <p className="empty">
            {query ? `No tasks match "${query.trim()}".` : `No ${FILTER_LABEL[filter].toLowerCase()} tasks.`}
          </p>
        ) : (
          <ul className="task-list" aria-label="Tasks">
            {shown.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                today={today}
                onToggle={(id) => dispatch({ type: "toggle", id })}
                onUpdate={(id, changes) => dispatch({ type: "update", id, changes })}
                onDelete={(t) => withUndo(`Deleted "${shorten(t.text)}"`, { type: "delete", id: t.id })}
              />
            ))}
          </ul>
        )}

        {counts.all > 0 && (
          <footer className="footer">
            <button
              type="button"
              className="btn link"
              disabled={counts.completed === 0}
              onClick={() =>
                withUndo(`Cleared ${plural(counts.completed, "completed task")}`, { type: "clearCompleted" })
              }
            >
              Clear completed
            </button>
            <button
              type="button"
              className="btn link danger"
              onClick={() => withUndo(`Cleared ${plural(counts.all, "task")}`, { type: "clearAll" })}
            >
              Clear all
            </button>
          </footer>
        )}
      </main>

      <p className="credit">
        Saved in your browser · Built by Vanshika Sharma with React ·{" "}
        <a href="https://github.com/VanshikaSharma16/task-tracker-react">Source on GitHub</a>
      </p>

      <div className="toast-area" role="status" aria-live="polite">
        {undo && (
          <div className="toast">
            <span>{undo.message}</span>
            <button type="button" className="btn small" onClick={restore}>
              Undo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
