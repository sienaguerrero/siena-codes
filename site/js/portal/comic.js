function wireComic() {
  const hail = $("#hail");
  $("#search").addEventListener("submit", () => {
    if ($("#q").value.trim().toLowerCase().replace(/\s+/g, " ") !== "comic sans") return;
    const on = document.documentElement.classList.toggle("comic-sans");
    hail.hidden = !on;
    hail.textContent = on ? "all hail comic sans!!1" : "";
  });
}
