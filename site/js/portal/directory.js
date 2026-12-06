let channel = "all";

function renderSites() {
  const list = $("#sites");
  list.replaceChildren(
    ...SITES.map((site) => {
      const li = document.createElement("li");
      li.className = "site";
      li.dataset.channel = site.channel;
      li.dataset.text = `${site.sub} ${site.title} ${site.blurb} ${site.channel} ${site.tags} ${site.opened}`.toLowerCase();
      li.innerHTML = `
        <a class="b88 ${site.button}" href="${url(site)}" aria-hidden="true" tabindex="-1">${site.sub}<br><b>.siena.codes</b></a>
        <div class="site-body">
          <h3><a href="${url(site)}">${site.title}</a></h3>
          <p class="addr">${site.sub}.siena.codes</p>
          <p>${site.blurb}</p>
          <p class="meta"><span class="y2k-chip">${site.channel}</span> opened ${site.opened}</p>
        </div>
        <a class="y2k-btn visit" href="${url(site)}">Visit &raquo;</a>`;
      return li;
    })
  );
}

function renderChannels() {
  const ul = $("#channels");
  ul.querySelector(".count").textContent = `(${SITES.length})`;
  const names = [...new Set(SITES.map((s) => s.channel))];
  for (const name of names) {
    const n = SITES.filter((s) => s.channel === name).length;
    const li = document.createElement("li");
    li.innerHTML = `<button type="button" data-channel="${name}">${name} <span class="count">(${n})</span></button>`;
    ul.append(li);
  }
  ul.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    channel = btn.dataset.channel;
    ul.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === btn));
    filter();
  });
}

function filter() {
  const words = $("#q").value.toLowerCase().split(/\s+/).filter(Boolean);
  let shown = 0;
  document.querySelectorAll(".site").forEach((li) => {
    const ok =
      (channel === "all" || li.dataset.channel === channel) &&
      words.every((w) => li.dataset.text.includes(w));
    li.hidden = !ok;
    if (ok) shown++;
  });
  $("#empty").hidden = shown > 0;
  const filtered = shown !== SITES.length;
  $("#result-note").textContent = filtered ? `${shown} of ${SITES.length} sites` : `${SITES.length} sites`;
}

function wireSearch() {
  $("#search").addEventListener("submit", (e) => {
    e.preventDefault();
    filter();
    $("#directory").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  });
  $("#q").addEventListener("input", filter);
  $("#clear").addEventListener("click", () => {
    $("#q").value = "";
    channel = "all";
    document.querySelectorAll("#channels button").forEach((b) => b.classList.toggle("on", b.dataset.channel === "all"));
    filter();
  });
}
