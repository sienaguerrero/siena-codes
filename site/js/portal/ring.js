function wireRing() {
  let i = 0;
  const show = () => {
    const prev = SITES[(i - 1 + SITES.length) % SITES.length];
    const next = SITES[(i + 1) % SITES.length];
    $("#ring-prev").href = url(prev);
    $("#ring-next").href = url(next);
    $("#ring-here").innerHTML = `next stop: <a href="${url(next)}">${next.sub}</a>`;
  };
  $("#ring-rand").addEventListener("click", (e) => {
    e.preventDefault();
    location.href = url(SITES[Math.floor(Math.random() * SITES.length)]);
  });
  $("#ring-rand").href = url(SITES[0]);
  show();
}
