# Task Tracker

[![CI](https://github.com/VanshikaSharma16/task-tracker-react/actions/workflows/ci.yml/badge.svg)](https://github.com/VanshikaSharma16/task-tracker-react/actions/workflows/ci.yml)

A clean, fast to-do app built with React. Add tasks with a priority and a due date, find them again with filters and search, and undo mistakes. Everything is saved in your browser, with no sign-up.

🔗 **Live demo:** https://task-tracker-react-kappa.vercel.app/

## Features

- **Add tasks** with Enter, each with a priority (High, Medium, Low) and an optional due date
- **Due dates in plain words:** "Due today", "Due tomorrow", and overdue tasks highlighted in red
- **Mark done or undone** with a checkbox, and a progress bar for the day
- **Edit** any task inline (double-click it or use ✎); Escape cancels
- **Delete with Undo:** deleting or clearing shows an Undo button for 6 seconds
- **Filter** by All, Active or Completed, **search** as you type, and **sort** by newest, due date or priority
- **Saved automatically** in localStorage, kept in step across open tabs, and safe against broken saved data
- **Works on phones**, keyboard-friendly, and labelled for screen readers

## Tech

React 19 (hooks, `useReducer`) · CSS · localStorage · Jest and React Testing Library · GitHub Actions

## How it's built

All the task logic lives in [`src/tasks.js`](src/tasks.js): one reducer for every change, plus helpers to filter, sort and describe due dates. It has no React in it, so it's easy to test. [`src/storage.js`](src/storage.js) loads and saves tasks, cleans up anything invalid, and moves tasks saved by the first version of the app to the new format.

```
src/
├── App.js         # Page layout, filters, undo
├── TaskForm.js    # New task form
├── TaskItem.js    # One task, with inline editing
├── tasks.js       # Reducer, filtering, sorting, due dates
├── storage.js     # localStorage load and save
├── App.css
├── App.test.js    # Tests that use the app like a person would
└── tasks.test.js  # Tests for the logic and storage
```

## Run it locally

Requires Node.js 18 or newer.

```bash
git clone https://github.com/VanshikaSharma16/task-tracker-react.git
cd task-tracker-react
npm install
npm start
```

The app opens at http://localhost:3000.

## Tests

```bash
npm test
```

25 tests cover adding, editing, completing, deleting with undo, filters, search, saving, and loading old or broken data. GitHub Actions runs them and a production build on every push.
