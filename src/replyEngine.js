// Mini Bob's rule-based reply engine.
// Pure logic: getReply(message, tasks) -> { reply, action }
// action is null, or one of:
//   { type: 'add', text }       — add a task with this text
//   { type: 'complete', text }  — mark the matching task complete
//   { type: 'list' }            — the reply already lists the tasks

const MOTIVATION = [
  "Small steps count. Do the next tiny thing, and the day starts moving.",
  "You don't need a perfect day — just one finished task. Pick the easiest one and go.",
  "Progress beats pressure. Twenty focused minutes now is worth more than worrying all evening.",
  "You've handled hard days before. This one is just the next rep.",
  "Start before you feel ready. Momentum usually shows up after minute two.",
];

const JOKES = [
  "Why did the developer go broke? Because he used up all his cache.",
  "Why do programmers prefer dark mode? Because light attracts bugs.",
  "What did the array say to the loop? 'You complete me — eventually.'",
  "Why did the function break up with the variable? Too many arguments.",
  "What do you call a fish without eyes? A fsh.",
];

const STUDY_TIPS = [
  "Study in 25-minute blocks with a 5-minute break. Short, finished blocks beat long, drifting ones.",
  "Teach what you just learned out loud in your own words — if you can explain it simply, you know it.",
  "Write questions while you read, then answer them from memory the next day. Recall beats re-reading.",
  "Start with the topic you find hardest while your energy is highest, then finish with an easy win.",
  "Keep your phone in another room for one study block. One block, fully offline, changes the whole session.",
];

const counters = { motivation: 0, joke: 0, study: 0 };

function nextFrom(list, key) {
  const item = list[counters[key] % list.length];
  counters[key] += 1;
  return item;
}

function formatNumber(n) {
  if (!Number.isFinite(n)) return String(n);
  const rounded = Math.round(n * 1e10) / 1e10;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

// Safely evaluate a simple arithmetic expression like "12 + 8 * 3".
// Returns { ok: true, value } or { ok: false, error }.
function evaluateExpression(expr) {
  const tokens = expr.match(/-?\d+(?:\.\d+)?|[-+*/]/g);
  if (!tokens || tokens.length < 3) return { ok: false };

  const numbers = [];
  const ops = [];
  for (let i = 0; i < tokens.length; i += 1) {
    if (i % 2 === 0) {
      const value = Number(tokens[i]);
      if (Number.isNaN(value)) return { ok: false };
      numbers.push(value);
    } else {
      if (!['+', '-', '*', '/'].includes(tokens[i])) return { ok: false };
      ops.push(tokens[i]);
    }
  }
  if (numbers.length !== ops.length + 1) return { ok: false };

  // First pass: multiplication and division.
  const reducedNumbers = [numbers[0]];
  const reducedOps = [];
  for (let i = 0; i < ops.length; i += 1) {
    const op = ops[i];
    const next = numbers[i + 1];
    if (op === '*' || op === '/') {
      const prev = reducedNumbers.pop();
      if (op === '/' && next === 0) return { ok: false, error: 'divide-by-zero' };
      reducedNumbers.push(op === '*' ? prev * next : prev / next);
    } else {
      reducedOps.push(op);
      reducedNumbers.push(next);
    }
  }

  // Second pass: addition and subtraction.
  let result = reducedNumbers[0];
  for (let i = 0; i < reducedOps.length; i += 1) {
    result = reducedOps[i] === '+' ? result + reducedNumbers[i + 1] : result - reducedNumbers[i + 1];
  }
  return { ok: true, value: result };
}

function tryMaths(text) {
  const lower = text.toLowerCase();

  // Percentages: "15% of 200", "what is 20 percent of 150"
  const percent = lower.match(/(\d+(?:\.\d+)?)\s*(?:%|percent)\s*of\s*(\d+(?:\.\d+)?)/);
  if (percent) {
    const pct = Number(percent[1]);
    const base = Number(percent[2]);
    const value = (pct / 100) * base;
    return `${formatNumber(pct)}% of ${formatNumber(base)} is ${formatNumber(value)}.`;
  }

  // Word operators -> symbols.
  const symbolic = lower
    .replace(/\bmultiplied by\b/g, '*')
    .replace(/\bdivided by\b/g, '/')
    .replace(/\bplus\b/g, '+')
    .replace(/\bminus\b/g, '-')
    .replace(/\btimes\b/g, '*')
    .replace(/(\d)\s*x\s*(\d)/g, '$1 * $2');

  const exprMatch = symbolic.match(/-?\d+(?:\.\d+)?(?:\s*[-+*/]\s*-?\d+(?:\.\d+)?)+/);
  if (!exprMatch) return null;

  const expr = exprMatch[0].trim();
  const result = evaluateExpression(expr);
  if (result.ok) {
    return `${expr.replace(/\s+/g, ' ')} = ${formatNumber(result.value)}.`;
  }
  if (result.error === 'divide-by-zero') {
    return "That one divides by zero — maths says no. Try another sum?";
  }
  return null;
}

function cleanTaskText(text) {
  return text.trim().replace(/[.!?]+$/, '').trim();
}

export function getReply(message, tasks = []) {
  const raw = String(message ?? '').trim();
  const lower = raw.toLowerCase();
  const safeTasks = Array.isArray(tasks) ? tasks : [];

  if (!raw) {
    return { reply: 'Say something and I will do my best to help.', action: null };
  }

  if (/^add (a )?task$/.test(lower)) {
    return { reply: 'Sure — tell me like this: "add task buy milk".', action: null };
  }

  // Add a task: "add task buy milk", "remind me to call mom"
  const addMatch =
    lower.match(/^add (?:a )?task[:\s]+(.+)$/) ||
    lower.match(/^remind me to\s+(.+)$/) ||
    lower.match(/^add[:\s]+(.+)$/);
  if (addMatch) {
    const text = cleanTaskText(addMatch[1]);
    if (text) {
      return { reply: `Added: "${text}". It is on your task list below.`, action: { type: 'add', text } };
    }
  }
  // Complete a task: "done buy milk", "complete buy milk"
  const doneMatch = lower.match(/^(?:done|complete|finish|finished)[:\s]+(.+)$/);
  if (doneMatch) {
    const wanted = cleanTaskText(doneMatch[1]).toLowerCase();
    const match = safeTasks.find(
      (t) => !t.done && t.text.toLowerCase().includes(wanted),
    );
    if (match) {
      return { reply: `Nice work — "${match.text}" is marked done.`, action: { type: 'complete', text: match.text } };
    }
    return { reply: `I could not find an open task matching "${wanted}". Try "list tasks" to see them.`, action: null };
  }

  // List tasks
  if (/\b(list|show|what are|my)\b.*\btasks?\b/.test(lower) || lower === 'tasks') {
    const open = safeTasks.filter((t) => !t.done);
    if (open.length === 0) {
      return { reply: 'You have no open tasks right now. Add one with "add task ...".', action: { type: 'list' } };
    }
    const lines = open.map((t, i) => `${i + 1}. ${t.text}`).join('\n');
    return { reply: `Your open tasks:\n${lines}`, action: { type: 'list' } };
  }

  // Time and date
  if (/\b(time|date|day|today)\b/.test(lower) && /\b(what|current|now|today|is it)\b/.test(lower)) {
    const now = new Date();
    const time = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const date = now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return { reply: `It is ${time} on ${date}.`, action: null };
  }

  // Maths
  const maths = tryMaths(raw);
  if (maths) {
    return { reply: maths, action: null };
  }

  // Motivation, jokes, study tips
  if (/\b(motivat|inspir|encourag|give up)\w*\b/.test(lower)) {
    return { reply: nextFrom(MOTIVATION, 'motivation'), action: null };
  }
  if (/\b(joke|funny|laugh)\b/.test(lower)) {
    return { reply: nextFrom(JOKES, 'joke'), action: null };
  }
  if (/\bstudy\b/.test(lower) || /\bexam tips?\b/.test(lower)) {
    return { reply: nextFrom(STUDY_TIPS, 'study'), action: null };
  }

  // Greetings
  if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(lower)) {
    return {
      reply: 'Hello! I am Mini Bob. Ask me to add a task, do a sum, tell a joke, or share a study tip.',
      action: null,
    };
  }

  // Fallback
  return {
    reply:
      'I am a small rule-based assistant, so I might miss that one. I can: add tasks ("add task buy milk"), list tasks, mark tasks done, do maths ("15% of 200"), tell the time, share motivation, jokes, and study tips.',
    action: null,
  };
}
