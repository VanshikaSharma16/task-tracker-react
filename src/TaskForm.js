import { useRef, useState } from "react";
import { MAX_LENGTH, PRIORITIES, PRIORITY_LABEL, cleanText } from "./tasks";

export default function TaskForm({ onAdd }) {
  const [text, setText] = useState("");
  const [priority, setPriority] = useState("medium");
  const [due, setDue] = useState("");
  const inputRef = useRef(null);
  const canAdd = cleanText(text) !== "";

  const submit = (e) => {
    e.preventDefault();
    if (canAdd) {
      onAdd({ text, priority, due: due || null });
      setText("");
      setPriority("medium");
      setDue("");
    }
    inputRef.current?.focus();
  };

  return (
    <form className="task-form" onSubmit={submit}>
      <label htmlFor="new-task" className="sr-only">
        New task
      </label>
      <input
        id="new-task"
        ref={inputRef}
        className="text-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="What needs to be done?"
        maxLength={MAX_LENGTH}
        autoComplete="off"
        autoFocus
      />
      <div className="form-row">
        <label className="field">
          <span>Priority</span>
          <select value={priority} onChange={(e) => setPriority(e.target.value)}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABEL[p]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Due date</span>
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </label>
        <button type="submit" className="btn primary" disabled={!canAdd}>
          Add task
        </button>
      </div>
    </form>
  );
}
