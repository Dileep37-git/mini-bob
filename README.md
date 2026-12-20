# Mini Bob — Personal Assistant

A friendly React personal-assistant app with a chat interface, a rule-based reply engine, and a persistent task manager.

Built by [Dileep P](https://github.com/Dileep37-git).

## Features

- **Chat assistant** — message Mini Bob and get instant replies with a typing indicator
- **Rule-based reply engine** — greetings, current time/date, maths (including percentages), motivation, jokes, and study tips
- **Task commands in chat** — "add task buy milk", "remind me to call mom", "list tasks", "done buy milk"
- **Task manager** — add, tick off, and delete tasks, clear completed ones, and watch a progress bar fill up
- **Quick-action chips** — one tap for common requests
- **Persistent tasks** — saved in the browser with localStorage, no login needed
- **Mobile-first design** — warm, rounded UI with an inline SVG avatar; no external images or fonts

## Tech

- React (components and hooks: `useState`, `useEffect`, `useRef`)
- Vite build tooling
- localStorage for task persistence
- Plain CSS, responsive and mobile-first

## Run locally

```bash
npm install
npm run dev
```

Then open the local address Vite prints (usually http://localhost:5173).

## Live demo

Deployed with GitHub Pages via GitHub Actions — every push to `main` builds and publishes the app.

## What I learned

- Splitting pure logic (the reply engine) from UI components so the logic can be tested on its own
- Keeping chat and a task panel in sync through one shared state
- Parsing simple natural-language commands and maths safely without `eval`
- Persisting app state with localStorage and handling corrupt/missing data gracefully

## Résumé bullet

> Built Mini Bob, a React personal-assistant app with a chat interface, rule-based reply engine (tasks, maths, time/date), and a persistent task manager.
