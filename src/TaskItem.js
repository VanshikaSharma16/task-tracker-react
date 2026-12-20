import { useState } from "react";
import {
  MAX_LENGTH,
  PRIORITIES,
  PRIORITY_LABEL,
  cleanText,
  dueStatus,
  formatDue,
} from "./tasks";

export default function TaskItem({ task, today, onToggle, onUpdate, onDelete }) {
  const [draft, setDraft] = useState(null); // null when not editing

  const startEdit = () => setDraft({ text: task.text, priority: task.priority, due: task.due ?? "" });
  const cancel = () => setDraft(null);
  const save = (e) => {
    e.preventDefault();
    if (!cleanText(draft.text)) return;
    onUpdate(task.id, { text: draft.text, priority: draft.priority, due: draft.due || null });
    setDraft(null);
  };

  if (draft) {
    return (
      <li className={`task priority-${task.priority} editing`}>
        <form
          className="edit-form"
          onSubmit={save}
          onKeyDown={(e) => e.key === "Escape" && cancel()}
        >
          <input
            className="text-input"
            aria-label="Task text"
            value={draft.text}
            onChange={(e) => setDraft({ ...draft, text: e.target.value })}
            maxLength={MAX_LENGTH}
            autoFocus
          />
          <div className="form-row">
            <label className="field">
              <span>Priority</span>
              <select
                value={draft.priority}
                onChange={(e) => setDraft({ ...draft, priority: e.target.value })}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABEL[p]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Due date</span>
              <input
                type="date"
                value={draft.due}
                onChange={(e) => setDraft({ ...draft, due: e.target.value })}
              />
            </label>
            <div className="edit-actions">
              <button type="submit" className="btn primary small" disabled={!cleanText(draft.text)}>
                Save
              </button>
              <button type="button" className="btn small" onClick={cancel}>
                Cancel
              </button>
            </div>
          </div>
        </form>
      </li>
    );
  }

  const status = task.completed ? null : dueStatus(task.due, today);

  return (
    <li className={`task priority-${task.priority}${task.completed ? " done" : ""}`}>
      <input
        type="checkbox"
        className="check"
        checked={task.completed}
        onChange={() => onToggle(task.id)}
        aria-label={`Mark "${task.text}" as ${task.completed ? "not done" : "done"}`}
      />
      <div className="task-body">
        <span className="task-text" onDoubleClick={startEdit} title="Double-click to edit">
          {task.text}
        </span>
        <div className="meta">
          {task.completed && <span className="badge done">✓ Done</span>}
          <span className={`badge ${task.priority}`}>{PRIORITY_LABEL[task.priority]}</span>
          {task.due && (
            <span className={`due ${status ?? ""}`}>{formatDue(task.due, today)}</span>
          )}
        </div>
      </div>
      <div className="actions">
        <button
          type="button"
          className="icon-btn"
          onClick={startEdit}
          aria-label={`Edit "${task.text}"`}
          title="Edit"
        >
          ✎
        </button>
        <button
          type="button"
          className="icon-btn danger"
          onClick={() => onDelete(task)}
          aria-label={`Delete "${task.text}"`}
          title="Delete"
        >
          ✕
        </button>
      </div>
    </li>
  );
}
