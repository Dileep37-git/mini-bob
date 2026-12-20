import { useEffect, useRef, useState } from 'react';
import { getReply } from './replyEngine.js';

const STORAGE_KEY = 'mini-bob-tasks-v1';
const CHIPS = ['Add a task', 'Motivate me', 'Tell me a joke', 'Study tips', 'What time is it?'];

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Corrupt storage should never break the app.
  }
  return [];
}

function Avatar() {
  return (
    <svg className="avatar" viewBox="0 0 64 64" role="img" aria-label="Mini Bob avatar">
      <circle cx="32" cy="32" r="30" fill="#f7e3c3" />
      <circle cx="32" cy="34" r="24" fill="#ffeeda" />
      <rect x="12" y="24" width="18" height="11" rx="5" fill="#1f2937" />
      <rect x="34" y="24" width="18" height="11" rx="5" fill="#1f2937" />
      <rect x="28" y="27" width="8" height="3" fill="#1f2937" />
      <path d="M24 44c3 3 13 3 16 0" stroke="#b45309" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="18" cy="41" r="3" fill="#fbcfe8" />
      <circle cx="46" cy="41" r="3" fill="#fbcfe8" />
    </svg>
  );
}

export default function App() {
  const [messages, setMessages] = useState([
    { id: 1, from: 'bob', text: 'Hi, I am Mini Bob! Ask me to add a task, do a sum, tell a joke, or share a study tip.' },
  ]);
  const [tasks, setTasks] = useState(loadTasks);
  const [input, setInput] = useState('');
  const [newTask, setNewTask] = useState('');
  const [typing, setTyping] = useState(false);
  const nextId = useRef(2);
  const chatRef = useRef(null);
  const timerRef = useRef(null);

  const today = new Date().toLocaleDateString([], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Storage may be unavailable; the app still works in memory.
    }
  }, [tasks]);

  useEffect(() => {
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  function addTask(text) {
    const clean = text.trim();
    if (!clean) return;
    setTasks((prev) => [...prev, { id: Date.now() + Math.random(), text: clean, done: false }]);
  }

  function send(rawText) {
    const text = rawText.trim();
    if (!text || typing) return;

    const userMessage = { id: nextId.current++, from: 'user', text };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setTyping(true);

    const { reply, action } = getReply(text, tasks);

    timerRef.current = setTimeout(() => {
      if (action?.type === 'add') {
        addTask(action.text);
      } else if (action?.type === 'complete') {
        setTasks((prev) =>
          prev.map((t) => (t.text === action.text && !t.done ? { ...t, done: true } : t)),
        );
      }
      setMessages((prev) => [...prev, { id: nextId.current++, from: 'bob', text: reply }]);
      setTyping(false);
    }, 600);
  }

  function handleSubmit(e) {
    e.preventDefault();
    send(input);
  }

  function handleAddTask(e) {
    e.preventDefault();
    addTask(newTask);
    setNewTask('');
  }

  const completed = tasks.filter((t) => t.done).length;
  const progress = tasks.length === 0 ? 0 : Math.round((completed / tasks.length) * 100);

  return (
    <div className="app">
      <header className="header">
        <Avatar />
        <div>
          <h1>Mini Bob</h1>
          <p>{today}</p>
        </div>
      </header>

      <main className="chat-card">
        <div className="chat" ref={chatRef} aria-live="polite">
          {messages.map((m) => (
            <div key={m.id} className={`bubble-row ${m.from}`}>
              <div className={`bubble ${m.from}`}>{m.text}</div>
            </div>
          ))}
          {typing && (
            <div className="bubble-row bob">
              <div className="bubble bob typing" aria-label="Mini Bob is typing">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
        </div>

        <div className="chips">
          {CHIPS.map((chip) => (
            <button key={chip} type="button" className="chip" onClick={() => send(chip)}>
              {chip}
            </button>
          ))}
        </div>

        <form className="composer" onSubmit={handleSubmit}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Mini Bob... try 'add task buy milk'"
            aria-label="Message Mini Bob"
          />
          <button type="submit">Send</button>
        </form>
      </main>

      <section className="tasks-card" aria-label="Tasks">
        <div className="tasks-head">
          <h2>Tasks</h2>
          <span>
            {completed}/{tasks.length} done
          </span>
        </div>
        <div className="progress" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>

        <form className="task-form" onSubmit={handleAddTask}>
          <input
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="Add a task..."
            aria-label="New task"
          />
          <button type="submit">Add</button>
        </form>

        {tasks.length === 0 ? (
          <p className="empty">No tasks yet. Add one above, or ask Mini Bob in chat.</p>
        ) : (
          <ul className="task-list">
            {tasks.map((task) => (
              <li key={task.id} className={task.done ? 'done' : ''}>
                <label>
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() =>
                      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)))
                    }
                  />
                  <span>{task.text}</span>
                </label>
                <button
                  type="button"
                  className="delete"
                  aria-label={`Delete ${task.text}`}
                  onClick={() => setTasks((prev) => prev.filter((t) => t.id !== task.id))}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        {completed > 0 && (
          <button
            type="button"
            className="clear"
            onClick={() => setTasks((prev) => prev.filter((t) => !t.done))}
          >
            Clear completed
          </button>
        )}
      </section>
    </div>
  );
}
