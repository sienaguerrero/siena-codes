const COUNTER_URL = location.hostname === "localhost" ? "http://localhost:9298" : "https://counter.siena.codes";

async function countVisit() {
  try {
    const response = await fetch(`${COUNTER_URL}/hits`, { method: "POST" });
    if (!response.ok) return;
    const counts = await response.json();
    for (const key of ["today", "total", "viewing"]) {
      if (Number.isInteger(counts[key])) $(`#hits-${key}`).textContent = String(counts[key]);
    }
  } catch {}
}
