(() => {
  const KEY = "guestbook";
  const form = document.getElementById("gb-form");
  const list = document.getElementById("gb-entries");
  const count = document.getElementById("gb-count");
  const thanks = document.getElementById("gb-thanks");
  const pad = (n) => String(n).padStart(2, "0");

  const valid = (e) =>
    e !== null && typeof e === "object" &&
    typeof e.name === "string" && typeof e.text === "string" &&
    typeof e.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.date);

  const load = () => {
    try {
      const stored = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(stored) ? stored.filter(valid) : [];
    } catch { return []; }
  };
  const save = (entries) => {
    try { localStorage.setItem(KEY, JSON.stringify(entries)); return true; } catch { return false; }
  };

  const render = (entry) => {
    const li = document.createElement("li");
    li.className = "y2k-guestbook-entry";
    const head = document.createElement("div");
    head.className = "y2k-guestbook-head";
    const name = document.createElement("span");
    name.className = "y2k-guestbook-name";
    name.textContent = entry.name;
    head.append(name);
    if (entry.from) {
      const from = document.createElement("span");
      from.className = "y2k-guestbook-from";
      from.textContent = `from ${entry.from}`;
      head.append(from);
    }
    const date = document.createElement("time");
    date.className = "y2k-guestbook-date";
    date.dateTime = entry.date;
    const [y, m, d] = entry.date.split("-");
    date.textContent = `${m}.${d}.${y}`;
    head.append(date);
    const text = document.createElement("p");
    text.className = "y2k-guestbook-text";
    text.textContent = entry.text;
    li.append(head, text);
    list.append(li);
  };

  const tally = () => {
    const n = list.children.length;
    count.textContent = `${n} ${n === 1 ? "entry" : "entries"}`;
  };

  const entries = load();
  entries.forEach(render);
  tally();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const now = new Date();
    const entry = {
      name: String(data.get("name")).trim().slice(0, 40),
      from: String(data.get("from") || "").trim().slice(0, 40),
      text: String(data.get("text")).trim().slice(0, 280),
      date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    };
    if (!entry.name || !entry.text) return;
    entries.push(entry);
    const saved = save(entries);
    render(entry);
    tally();
    form.reset();
    thanks.textContent = saved
      ? "Thanks for signing! Your entry is saved in this browser."
      : "Thanks for signing! This browser would not save your entry, so it only lasts until you leave this page.";
    thanks.classList.toggle("y2k-msg-ok", saved);
    thanks.hidden = false;
    document.getElementById("gb-name").focus();
  });
})();
