import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { LEGACY_KEY, STORAGE_KEY } from "./storage";

function setup() {
  const user = userEvent.setup();
  const utils = render(<App />);
  const addTask = async (text) => {
    await user.type(screen.getByLabelText("New task"), `${text}{Enter}`);
  };
  const items = () =>
    screen.queryByRole("list", { name: "Tasks" })
      ? within(screen.getByRole("list", { name: "Tasks" }))
          .getAllByRole("listitem")
          .map((li) => li.querySelector(".task-text").textContent)
      : [];
  return { user, addTask, items, ...utils };
}

beforeEach(() => {
  localStorage.clear();
});

test("adds tasks with Enter, newest first, and ignores blank ones", async () => {
  const { user, addTask, items } = setup();
  expect(screen.getByText("No tasks yet. Add your first one above.")).toBeInTheDocument();

  await addTask("Buy milk");
  await addTask("Call mom");
  await user.type(screen.getByLabelText("New task"), "   {Enter}");

  expect(items()).toEqual(["Call mom", "Buy milk"]);
  expect(screen.getByText("2 tasks left · 0 done")).toBeInTheDocument();
  expect(screen.getByLabelText("New task")).toHaveValue("   ");
  expect(screen.getByRole("button", { name: "Add task" })).toBeDisabled();
});

test("adds a task with a priority and due date", async () => {
  const { user } = setup();
  await user.type(screen.getByLabelText("New task"), "File taxes");
  await user.selectOptions(screen.getByLabelText("Priority"), "high");
  await user.type(screen.getByLabelText("Due date"), "2000-01-15");
  await user.click(screen.getByRole("button", { name: "Add task" }));

  const item = screen.getByText("File taxes").closest("li");
  expect(within(item).getByText("High")).toBeInTheDocument();
  expect(within(item).getByText("Overdue · 15 Jan 2000")).toBeInTheDocument();
});

test("marks a task done and undone", async () => {
  const { user, addTask } = setup();
  await addTask("Walk the dog");

  await user.click(screen.getByLabelText('Mark "Walk the dog" as done'));
  expect(screen.getByText("All done! 🎉")).toBeInTheDocument();
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");

  await user.click(screen.getByLabelText('Mark "Walk the dog" as not done'));
  expect(screen.getByText("1 task left · 0 done")).toBeInTheDocument();
});

test("edits a task, and Escape cancels an edit", async () => {
  const { user, addTask, items } = setup();
  await addTask("Draft email");

  await user.click(screen.getByRole("button", { name: 'Edit "Draft email"' }));
  const field = screen.getByLabelText("Task text");
  await user.clear(field);
  await user.type(field, "Send email{Enter}");
  expect(items()).toEqual(["Send email"]);

  await user.dblClick(screen.getByText("Send email"));
  await user.type(screen.getByLabelText("Task text"), " later{Escape}");
  expect(items()).toEqual(["Send email"]);
});

test("deletes a task and brings it back with Undo", async () => {
  const { user, addTask, items } = setup();
  await addTask("Keep me");
  await addTask("Delete me");

  await user.click(screen.getByRole("button", { name: 'Delete "Delete me"' }));
  expect(items()).toEqual(["Keep me"]);
  expect(screen.getByText('Deleted "Delete me"')).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(items()).toEqual(["Delete me", "Keep me"]);
  expect(screen.queryByRole("button", { name: "Undo" })).not.toBeInTheDocument();
});

test("filters, searches and clears completed tasks", async () => {
  const { user, addTask, items } = setup();
  await addTask("Gym");
  await addTask("Groceries");
  await addTask("Laundry");
  await user.click(screen.getByLabelText('Mark "Gym" as done'));

  await user.click(screen.getByRole("button", { name: /^Active/ }));
  expect(items()).toEqual(["Laundry", "Groceries"]);
  await user.click(screen.getByRole("button", { name: /^Completed/ }));
  expect(items()).toEqual(["Gym"]);
  await user.click(screen.getByRole("button", { name: /^All/ }));

  await user.type(screen.getByLabelText("Search tasks"), "gr");
  expect(items()).toEqual(["Groceries"]);
  await user.clear(screen.getByLabelText("Search tasks"));
  await user.type(screen.getByLabelText("Search tasks"), "zzz");
  expect(screen.getByText('No tasks match "zzz".')).toBeInTheDocument();
  await user.clear(screen.getByLabelText("Search tasks"));

  await user.click(screen.getByRole("button", { name: "Clear completed" }));
  expect(items()).toEqual(["Laundry", "Groceries"]);
  expect(screen.getByText("Cleared 1 completed task")).toBeInTheDocument();
});

test("the undo message goes away by itself", async () => {
  jest.useFakeTimers();
  try {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<App />);
    await user.type(screen.getByLabelText("New task"), "Temp{Enter}");
    await user.click(screen.getByRole("button", { name: "Clear all" }));
    expect(screen.getByText("Cleared 1 task")).toBeInTheDocument();
    act(() => jest.advanceTimersByTime(6500));
    expect(screen.queryByText("Cleared 1 task")).not.toBeInTheDocument();
  } finally {
    jest.useRealTimers();
  }
});

test("remembers tasks after a reload", async () => {
  const { addTask, unmount } = setup();
  await addTask("Remember me");
  unmount();
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY))[0].text).toBe("Remember me");

  render(<App />);
  expect(screen.getByText("Remember me")).toBeInTheDocument();
});

test("keeps tasks saved by the old version of the app", () => {
  localStorage.setItem(LEGACY_KEY, JSON.stringify([{ id: 1, text: "From v1", completed: true }]));
  render(<App />);
  expect(screen.getByText("From v1")).toBeInTheDocument();
  expect(screen.getByLabelText('Mark "From v1" as not done')).toBeChecked();
  expect(localStorage.getItem(LEGACY_KEY)).toBeNull();
});
