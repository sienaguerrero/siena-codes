const SPRITES = {
  sparkle: {
    hot: [4, 4],
    rows: [
      "....o...........",
      "....o...........",
      "...oyo..........",
      "..oyyyo.........",
      "ooyywyyoo.......",
      "..oyyyo.........",
      "...oyoco........",
      "....o.occo......",
      "......occco.....",
      ".......occco....",
      "........occco...",
      ".........occco..",
      "..........occco.",
      "...........occo.",
      "............oo..",
      "................",
    ],
    trail: "✦",
  },
  hearts: {
    hot: [0, 0],
    rows: [
      "o...............",
      "oo..............",
      "owo.............",
      "owwo............",
      "owwwo...........",
      "owwwwo..........",
      "owwwwwo.........",
      "owwwwwwooo.ooo..",
      "owwwwooyyyoyyyo.",
      "owwowooywyyyyyo.",
      "owo.owoyyyyyyyo.",
      "oo..owooyyyyyo..",
      "o....oo.oyyyo...",
      ".........oyo....",
      "..........o.....",
      "................",
    ],
    trail: "♥",
  },
};
const PIXEL = { o: "#05506e", y: "#fff0aa", w: "#ffffff", c: "#5fd8ee" };
const TRAIL_COLORS = ["#5fd8ee", "#fff0aa", "#0a86a8"];
let cursorMode = "plain";
let lastTrail = { t: 0, x: 0, y: 0 };

function spriteUrl(sprite) {
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 16 * scale;
  const ctx = canvas.getContext("2d");
  sprite.rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (!PIXEL[ch]) return;
      ctx.fillStyle = PIXEL[ch];
      ctx.fillRect(x * scale, y * scale, scale, scale);
    })
  );
  return `url(${canvas.toDataURL()}) ${sprite.hot[0] * scale} ${sprite.hot[1] * scale}, auto`;
}

function setCursor(mode) {
  cursorMode = SPRITES[mode] ? mode : "plain";
  document.documentElement.style.cursor = SPRITES[mode] ? spriteUrl(SPRITES[mode]) : "";
  document.querySelectorAll("[data-cursor]").forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.cursor === cursorMode))
  );
  try { localStorage.setItem("cursor", cursorMode); } catch {}
}

function dropTrail(e) {
  if (cursorMode === "plain" || reduceMotion || e.pointerType !== "mouse") return;
  const now = performance.now();
  if (now - lastTrail.t < 45 || Math.hypot(e.clientX - lastTrail.x, e.clientY - lastTrail.y) < 10) return;
  lastTrail = { t: now, x: e.clientX, y: e.clientY };
  const bit = document.createElement("span");
  bit.className = "trail";
  bit.setAttribute("aria-hidden", "true");
  bit.textContent = SPRITES[cursorMode].trail;
  bit.style.color = TRAIL_COLORS[Math.floor(Math.random() * TRAIL_COLORS.length)];
  bit.style.setProperty("--x", `${e.clientX + 8}px`);
  bit.style.setProperty("--y", `${e.clientY + 8}px`);
  bit.addEventListener("animationend", () => bit.remove());
  document.body.append(bit);
}

function wireCursor() {
  document.querySelector(".cursor-picks").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cursor]");
    if (btn) setCursor(btn.dataset.cursor);
  });
  addEventListener("pointermove", dropTrail, { passive: true });
  let saved = "plain";
  try { saved = localStorage.getItem("cursor") || "plain"; } catch {}
  setCursor(saved);
}
